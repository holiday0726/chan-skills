import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { randomUUID } from 'node:crypto'
import { providers } from '../providers/index.js'
import { check, directory, hash, regular, skillName, stat } from './files.js'
import { digest, localFiles } from './sources.js'

export const providerIds = Object.keys(providers)

function userSkills(user, id) {
  const skills = path.join(user, providers[id][0])
  if (id !== 'codex' && id !== 'claude') return skills

  // Resolve only the provider home. The usual directory checks still inspect skills/.
  const root = path.dirname(skills)
  const link = stat(root)
  if (!link?.isSymbolicLink()) return skills
  const uid = process.getuid?.()
  const conflict = `디렉터리 경로 충돌: ${root}`
  check(uid !== undefined && link.uid === uid, conflict)
  const resolved = fs.realpathSync(root)
  const info = stat(resolved)
  check(info?.isDirectory() && info.uid === uid && !(info.mode & 0o002) &&
    resolved !== user && resolved !== path.parse(resolved).root, conflict)
  return path.join(resolved, path.basename(skills))
}

export function scope(project) {
  const user = fs.realpathSync(os.homedir())
  const home = path.resolve(process.env.CHAN_SKILLS_HOME || path.join(user, '.chan-skills'))
  const base = project ? fs.realpathSync(project) : user
  check(directory(base), `프로젝트 디렉터리가 없습니다: ${base}`)
  const dir = project ? path.join(home, 'projects', hash(base)) : home
  // Pin each selected location for the duration of this command.
  const locations = new Map()
  function target(id, name = '') {
    if (!locations.has(id)) {
      locations.set(id, project ? path.join(base, providers[id][1]) : userSkills(user, id))
    }
    return path.join(locations.get(id), name)
  }
  return { dir, home, target }
}

function readState(file) {
  if (!regular(file)) return { format: 'chan-skills/1', enabled: ['agents'], skills: {} }
  const data = JSON.parse(fs.readFileSync(file, 'utf8'))
  const valid = value => check(value, `잘못된 상태 파일: ${file}`)
  valid(data.format === 'chan-skills/1' && Array.isArray(data.enabled) &&
    data.enabled.every(id => providerIds.includes(id)) && data.skills && Object.getPrototypeOf(data.skills) === Object.prototype)
  for (const [name, entry] of Object.entries(data.skills)) {
    skillName(name)
    valid(/^copy-[a-zA-Z0-9]{6}$/.test(entry.dir) && typeof entry.hash === 'string' &&
      entry.links?.constructor === Object)
    for (const [id, link] of Object.entries(entry.links)) {
      valid(providerIds.includes(id) && /^copy-[a-zA-Z0-9]{6}$/.test(link.dir))
    }
  }
  return data
}

export async function withState(ctx, write, run) {
  const file = path.join(ctx.dir, 'state.json')
  const lock = path.join(ctx.dir, '.lock')
  directory(ctx.dir, write)
  if (write) fs.mkdirSync(lock)
  try {
    const data = readState(file)
    let saved = JSON.stringify(data, null, 2)
    let expected = regular(file) ? identity(file) : null
    const save = () => {
      if (!write) return
      const json = JSON.stringify(data, null, 2)
      if (json === saved) return
      // A Git download can take long enough for another process to replace the file.
      const current = regular(file) ? identity(file) : null
      check(current === expected, `작업 중 상태 파일이 변경되었습니다: ${file}`)
      const temp = path.join(lock, randomUUID())
      fs.writeFileSync(temp, json + '\n', { flag: 'wx', mode: 0o600 })
      fs.renameSync(temp, file)
      expected = identity(file)
      saved = json
    }
    return await run(data, save)
  } finally {
    if (write) fs.rmSync(lock, { recursive: true, force: true })
  }
}

export function readCopy(ctx, entry) {
  const files = localFiles(path.join(ctx.dir, entry.dir))
  check(files.has('SKILL.md') && digest(files) === entry.hash, '관리 사본이 변경되었습니다. update로 복구하세요.')
  return files
}

export function writeCopy(ctx, files) {
  const dir = fs.mkdtempSync(path.join(ctx.dir, 'copy-'))
  try {
    for (const [key, { data, exec }] of files) {
      const file = path.join(dir, key)
      fs.mkdirSync(path.dirname(file), { recursive: true })
      fs.writeFileSync(file, data, { flag: 'wx', mode: exec ? 0o755 : 0o644 })
    }
    return path.basename(dir)
  } catch (error) {
    fs.rmSync(dir, { recursive: true, force: true })
    throw error
  }
}

// A replacement link can have exactly the same target as our previous link.
function identity(file) {
  const info = fs.lstatSync(file, { bigint: true })
  return [info.dev, info.ino, info.birthtimeNs].join('-')
}

export function linkStatus(ctx, name, id, record) {
  const file = ctx.target(id, name)
  if (!directory(path.dirname(file))) return '없음'
  const info = stat(file)
  if (!info) return '없음'
  if (record && info.isSymbolicLink() && identity(file) === record.identity &&
    path.toNamespacedPath(fs.readlinkSync(file)) === path.toNamespacedPath(path.join(ctx.dir, record.dir))) {
    return '관리'
  }
  return '충돌'
}

export function setLink(ctx, name, id, entry, remove) {
  const file = ctx.target(id, name)
  const record = entry.links[id]
  const status = linkStatus(ctx, name, id, record)
  check(status !== '충돌', `관리하지 않는 경로와 충돌: ${file}`)
  if (status === '관리') {
    if (!remove && record.dir === entry.dir) return
    fs.unlinkSync(file)
  }
  delete entry.links[id]
  if (!remove) {
    directory(path.dirname(file), true)
    fs.symlinkSync(path.join(ctx.dir, entry.dir), file, process.platform === 'win32' ? 'junction' : 'dir')
    entry.links[id] = { dir: entry.dir, identity: identity(file) }
  }
}
