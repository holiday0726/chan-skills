import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { fileURLToPath } from 'node:url'
import { createHash } from 'node:crypto'
import { check, directory, regular, safePath, skillName, stat } from './files.js'

const root = fileURLToPath(new URL('../', import.meta.url))

export function catalog() {
  const result = new Map()
  const names = new Set()
  function add(name, source) {
    const key = skillName(name).toLowerCase()
    check(!names.has(key), `중복 스킬: ${name}`)
    names.add(key)
    result.set(name, source)
  }
  for (const kind of ['bundles', 'preferences']) {
    const base = path.join(root, kind)
    if (!directory(base)) continue
    for (const name of fs.readdirSync(base)) {
      if (kind === 'bundles' && !name.startsWith('hub-')) continue
      const dir = path.join(base, name)
      if (stat(dir).isFile()) continue
      if (directory(dir) && regular(path.join(dir, 'SKILL.md'))) add(name, { kind, dir })
    }
  }
  const manifest = path.join(root, 'external.json')
  if (regular(manifest)) {
    const { skills } = JSON.parse(fs.readFileSync(manifest, 'utf8'))
    check(skills && typeof skills === 'object' && !Array.isArray(skills), 'external.json의 skills를 확인하세요.')
    for (const [name, spec] of Object.entries(skills)) add(name, { kind: 'external', spec })
  }
  return result
}

export function localFiles(dir, prefix = '', files = new Map()) {
  check(directory(dir), `사본을 찾을 수 없습니다: ${dir}`)
  for (const name of fs.readdirSync(dir)) {
    const key = safePath(prefix + name)
    const file = path.join(dir, name)
    const info = stat(file)
    if (info.isDirectory()) localFiles(file, key + '/', files)
    else {
      check(info.isFile(), `심볼릭 링크 또는 특수 파일은 허용되지 않습니다: ${file}`)
      files.set(key, { data: fs.readFileSync(file), exec: Boolean(info.mode & 0o111) })
    }
  }
  return files
}

export function validateExternal(spec) {
  const { repo, ref, path: subdir } = spec ?? {}
  check(typeof repo === 'string' && !/[\r\n\0]/.test(repo) &&
    (/^https:\/\/[^/]+\//.test(repo) || path.isAbsolute(repo) || repo.startsWith('file:///')),
  '외부 repo는 HTTPS 또는 로컬 절대 경로여야 합니다.')
  check(typeof ref === 'string' && /^[\da-f]{40}$/i.test(ref), 'ref에는 40자리 커밋 SHA가 필요합니다.')
  if (subdir !== '.') safePath(subdir)
}

// Never check out untrusted trees. Only read blobs beneath the requested prefix.
export async function externalFiles(spec) {
  validateExternal(spec)
  const { repo, ref } = spec
  const prefix = spec.path === '.' ? '' : spec.path + '/'
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'chan-skills-git-'))
  const https = repo.startsWith('https:')
  const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^GIT_/i.test(k)))
  env.GIT_CONFIG_NOSYSTEM = '1'
  env.GIT_CONFIG_GLOBAL = path.join(cwd, 'no-global.gitconfig')
  env.GIT_TERMINAL_PROMPT = '0'
  env.GIT_ALLOW_PROTOCOL = https ? 'https' : 'file'
  env.GIT_LITERAL_PATHSPECS = '1'
  const git = async (args, input) => {
    const task = promisify(execFile)('git', args, {
      cwd, env, encoding: 'buffer', timeout: 120_000, maxBuffer: 64 * 1024 * 1024,
    })
    task.child.stdin.on('error', () => {}) // Git may exit before reading the pipe.
    task.child.stdin.end(input)
    return (await task).stdout
  }
  try {
    await git(['init', '--bare', '--quiet'])
    const fetch = ['fetch', '--quiet', '--no-tags', '--no-write-fetch-head']
    if (https) {
      await git(['config', 'remote.origin.url', repo])
      await git(['config', 'remote.origin.promisor', 'true'])
      await git([...fetch, '--depth=1', '--filter=blob:none', 'origin', ref])
    } else {
      await git([...fetch, '--depth=1', '--', repo, ref])
    }
    check((await git(['cat-file', '-t', ref])).toString().trim() === 'commit', '커밋을 찾을 수 없습니다.')
    const entries = new Map()
    const tree = await git(['ls-tree', '-rz', ref, '--', ...(prefix ? [spec.path] : [])])
    for (const row of tree.toString().split('\0')) {
      if (!row) continue
      const tab = row.indexOf('\t')
      const name = row.slice(tab + 1)
      if (!name.startsWith(prefix)) continue
      const [mode, type, oid] = row.slice(0, tab).split(' ')
      check(type === 'blob' && ['100644', '100755'].includes(mode), `외부 링크 또는 특수 파일: ${name}`)
      const key = safePath(name.slice(prefix.length))
      check(!entries.has(key), `중복 파일: ${key}`)
      entries.set(key, { oid, exec: mode === '100755' })
    }
    const files = new Map()
    if (!entries.size) return files
    const ids = [...new Set(Array.from(entries.values(), entry => entry.oid))]
    const input = ids.join('\n') + '\n'
    if (https) await git([...fetch, '--stdin', 'origin'], input)

    // Parse byte lengths, since blobs may contain newlines and NUL bytes.
    const blobs = new Map()
    let output
    try {
      output = await git(['cat-file', '--batch'], input)
    } catch (error) {
      if (error.code !== 'ERR_CHILD_PROCESS_STDIO_MAXBUFFER') throw error
      // Keep the original per-file limit for unusually large selections.
      for (const id of ids) blobs.set(id, await git(['cat-file', 'blob', id]))
    }
    if (output) {
      let offset = 0
      for (const id of ids) {
        const end = output.indexOf(10, offset)
        const [oid, type, size] = output.toString('ascii', offset, end).split(' ')
        const next = end + 1 + Number(size)
        check(end >= offset && oid === id && type === 'blob' && output[next] === 10, '잘못된 Git blob 응답입니다.')
        blobs.set(id, output.subarray(end + 1, next))
        offset = next + 1
      }
    }
    for (const [key, { oid, exec }] of entries) files.set(key, { data: blobs.get(oid), exec })
    return files
  } finally {
    fs.rmSync(cwd, { recursive: true, force: true })
  }
}

export function applyOverlay(files, home, name) {
  for (const base of [home, root]) {
    const dir = path.join(base, 'overlays')
    const overlay = path.join(dir, name + '.md')
    if (!directory(dir) || !regular(overlay)) continue
    check(!files.has('LOCAL.md'), `원본 LOCAL.md와 overlay가 충돌합니다: ${name}`)
    files.set('LOCAL.md', { data: fs.readFileSync(overlay), exec: false })
    return true
  }
  return false
}

export function digest(files) {
  const sum = createHash('sha256')
  for (const key of [...files.keys()].sort()) {
    const { data, exec } = files.get(key)
    sum.update(JSON.stringify([key, process.platform !== 'win32' && exec, data.length])).update(data)
  }
  return sum.digest('hex')
}
