import { accessSync, constants, readFileSync, readdirSync, realpathSync, statSync } from 'node:fs'
import { homedir } from 'node:os'
import { delimiter, isAbsolute, join, relative, sep } from 'node:path'

function directories(path) {
  try {
    return readdirSync(path, { withFileTypes: true })
      .filter(entry => entry.isDirectory() || entry.isSymbolicLink())
      .map(entry => entry.name).sort()
  } catch (error) {
    if (['ENOENT', 'ENOTDIR', 'EACCES', 'ELOOP'].includes(error.code)) return []
    throw error
  }
}

function accessible(path, mode) {
  try {
    accessSync(path, mode)
    return statSync(path).isFile()
  } catch {
    return false
  }
}

export function hasExecutable(name) {
  const suffixes = process.platform === 'win32'
    ? (process.env.PATHEXT || '.EXE;.CMD;.BAT').split(';') : ['']
  return (process.env.PATH || '').split(delimiter)
    .some(dir => dir && suffixes.some(ext => accessible(join(dir, name + ext), constants.X_OK)))
}

function inScope(entry, realCwd) {
  if (entry.scope === 'user') return true
  if (typeof entry.projectPath !== 'string' || !isAbsolute(entry.projectPath)) return false
  let project
  try {
    project = realpathSync(entry.projectPath)
  } catch {
    // Stale or inaccessible registry entries cannot establish project scope.
    return false
  }
  const path = relative(project, realCwd)
  return path !== '..' && !path.startsWith('..' + sep) && !isAbsolute(path)
}

function registeredPlugins(home) {
  const file = join(home, '.claude/plugins/installed_plugins.json')
  try {
    return JSON.parse(readFileSync(file, 'utf8'))?.plugins ?? {}
  } catch (error) {
    if (error.code !== 'ENOENT') console.error('플러그인 목록을 읽을 수 없어 건너뜁니다.')
    return {}
  }
}

// Record locations only. Plugin presence does not imply account or tool access.
export function discover(cwd, projectOnly) {
  const skills = new Map()
  function collect(dir, source, plugin) {
    for (const name of directories(dir)) {
      if (name.startsWith('hub-') || name === 'humanizer' || name.includes(':')) continue
      const file = join(dir, name, 'SKILL.md')
      if (!accessible(file, constants.R_OK)) continue
      const item = { file, source: plugin ? source + '/' + plugin : source }
      for (const key of plugin ? [name, plugin + ':' + name] : [name]) {
        if (!skills.has(key)) skills.set(key, [])
        const found = skills.get(key)
        if (!found.some(other => other.file === file)) found.push(item)
      }
    }
  }

  const common = ['.agents/skills', '.codex/skills', '.claude/skills']
  for (const dir of [...common, '.agent/skills']) collect(join(cwd, dir), 'project/' + dir)
  if (projectOnly) return skills

  const home = homedir()
  for (const dir of [...common, '.gemini/antigravity/skills', '.codex/skills/.system']) {
    collect(join(home, dir), dir)
  }
  const realCwd = realpathSync(cwd)
  for (const [id, entries] of Object.entries(registeredPlugins(home))) {
    if (!Array.isArray(entries)) continue
    for (const entry of entries) {
      if (typeof entry?.installPath !== 'string' || !isAbsolute(entry.installPath)) continue
      if (inScope(entry, realCwd)) collect(join(entry.installPath, 'skills'), 'claude-plugin', id.split('@')[0])
    }
  }
  const synced = join(home, '.claude/skills/synced')
  for (const dir of directories(synced)) collect(join(synced, dir), 'claude-synced', 'synced')
  const cache = join(home, '.codex/plugins/cache')
  for (const market of directories(cache)) {
    for (const plugin of directories(join(cache, market))) {
      const base = join(cache, market, plugin)
      for (const version of directories(base).reverse()) {
        collect(join(base, version, 'skills'), 'codex-cache', plugin)
      }
    }
  }
  return skills
}
