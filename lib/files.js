import fs from 'node:fs'
import path from 'node:path'
import { createHash } from 'node:crypto'

export const stat = file => fs.lstatSync(file, { throwIfNoEntry: false })
export const hash = data => createHash('sha256').update(data).digest('hex')

export function check(condition, message) {
  if (!condition) throw new Error(message)
}

// lstat on the leaf alone would still follow a redirected parent directory.
export function directory(dir, create = false) {
  const parent = path.dirname(dir)
  if (parent !== dir && !directory(parent, create)) return false
  const info = stat(dir)
  if (!info && !create) return false
  if (!info) fs.mkdirSync(dir, { mode: 0o700 })
  else check(info.isDirectory(), `디렉터리 경로 충돌: ${dir}`)
  return true
}

export function regular(file) {
  const info = stat(file)
  if (info) check(info.isFile(), `일반 파일만 허용합니다: ${file}`)
  return Boolean(info)
}

export function skillName(name) {
  check(typeof name === 'string' && /^[a-zA-Z0-9][a-zA-Z0-9._-]*$/.test(name),
    `잘못된 스킬 이름: ${name}`)
  safePath(name)
  return name
}

export function safePath(relative) {
  check(typeof relative === 'string' && relative.split('/').every(part =>
    part && !/[\\:\x00-\x1f<>|"?*]|[. ]$/.test(part) &&
    !/^(\.git|con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(part)),
  `허용되지 않은 경로: ${relative}`)
  return relative
}
