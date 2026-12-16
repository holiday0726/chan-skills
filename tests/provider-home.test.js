import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { spawnSync } from 'node:child_process'
import { scope } from '../lib/store.js'

const unix = { skip: typeof process.getuid !== 'function' }
const root = fileURLToPath(new URL('../', import.meta.url))

function fixture(t) {
  const tmp = fs.realpathSync(fs.mkdtempSync(join(os.tmpdir(), 'provider-home-')))
  t.after(() => fs.rmSync(tmp, { recursive: true, force: true }))
  const home = join(tmp, 'home')
  const project = join(tmp, 'project')
  const pkg = join(tmp, 'pkg')
  for (const dir of [home, project, join(pkg, 'preferences/sample')]) fs.mkdirSync(dir, { recursive: true })
  for (const file of ['bin', 'lib', 'providers', 'package.json']) {
    fs.cpSync(join(root, file), join(pkg, file), { recursive: true })
  }
  fs.writeFileSync(join(pkg, 'preferences/sample/SKILL.md'), 'sample')
  const env = { ...process.env, HOME: home, USERPROFILE: home, CHAN_SKILLS_HOME: join(tmp, 'store') }
  function cli(status, ...args) {
    const log = join(tmp, 'output')
    const fd = fs.openSync(log, 'w')
    try {
      const result = spawnSync(process.execPath, [join(pkg, 'bin/chan-skills.js'), ...args],
        { cwd: project, env, stdio: ['ignore', fd, fd], timeout: 15000 })
      assert.ifError(result.error)
      const output = fs.readFileSync(log, 'utf8')
      assert.equal(result.status, status, args.join(' ') + '\n' + output)
      return output
    } finally {
      fs.closeSync(fd)
    }
  }
  return { tmp, home, project, cli }
}

test('user-owned Codex and Claude homes resolve before inspection and link management', unix, t => {
  const { tmp, home, cli } = fixture(t)
  const ids = ['codex', 'claude']
  for (const id of ids) {
    fs.mkdirSync(join(tmp, id), { mode: 0o700 })
    fs.symlinkSync('../' + id, join(home, '.' + id))
  }
  assert.doesNotMatch(cli(0, 'list'), /충돌/)
  cli(0, 'doctor')
  const paths = cli(0, 'provider', 'list')
  for (const id of ids) {
    assert.ok(paths.includes(join(tmp, id, 'skills')))
    assert.deepEqual(fs.readdirSync(join(tmp, id)), [])
  }
  cli(0, 'install', 'sample', '--provider', 'codex', '--provider', 'claude')
  const list = cli(0, 'list')
  for (const id of ids) {
    assert.ok(list.includes(id + '=관리'))
    assert.ok(fs.lstatSync(join(tmp, id, 'skills/sample')).isSymbolicLink())
  }
  cli(0, 'doctor')
  cli(0, 'unlink', 'sample')
  for (const id of ids) {
    assert.deepEqual(fs.readdirSync(join(tmp, id, 'skills')), [])
    assert.equal(fs.readlinkSync(join(home, '.' + id)), '../' + id)
  }
})

test('project provider roots and nested skills directories cannot redirect writes', t => {
  const { tmp, home, project, cli } = fixture(t)
  const outside = join(tmp, 'outside')
  fs.mkdirSync(outside)
  const type = process.platform === 'win32' ? 'junction' : 'dir'
  fs.symlinkSync(outside, join(project, '.claude'), type)
  cli(1, 'install', 'sample', '--project', '--provider', 'claude')
  cli(1, 'doctor', '--project')
  const real = join(tmp, 'codex')
  fs.mkdirSync(real)
  fs.symlinkSync(real, join(home, '.codex'), type)
  fs.symlinkSync(outside, join(real, 'skills'), type)
  cli(1, 'install', 'sample', '--provider', 'codex')
  cli(1, 'doctor')
  assert.deepEqual(fs.readdirSync(outside), [])
})

test('broken, cyclic, regular file and publicly writable targets fail closed', unix, t => {
  const { tmp, home, cli } = fixture(t)
  const link = join(home, '.claude')
  const dest = join(tmp, 'target')
  fs.symlinkSync(dest, link)
  cli(1, 'install', 'sample', '--provider', 'claude')
  assert.equal(fs.existsSync(dest), false)
  fs.symlinkSync(link, dest)
  cli(1, 'doctor')
  fs.unlinkSync(dest)
  fs.writeFileSync(dest, 'keep')
  cli(1, 'install', 'sample', '--provider', 'claude')
  assert.equal(fs.readFileSync(dest, 'utf8'), 'keep')
  fs.unlinkSync(dest)
  fs.mkdirSync(dest)
  fs.chmodSync(dest, 0o777)
  cli(1, 'install', 'sample', '--provider', 'claude')
  assert.deepEqual(fs.readdirSync(dest), [])
})

test('both the provider symlink and its resolved directory must belong to the user', unix, t => {
  const { tmp, home } = fixture(t)
  const link = join(home, '.codex')
  const dest = join(tmp, 'codex')
  fs.mkdirSync(dest)
  fs.symlinkSync(dest, link)
  t.mock.method(os, 'homedir', () => home)
  const lstat = fs.lstatSync
  for (const foreign of [link, dest]) {
    const mock = t.mock.method(fs, 'lstatSync', (file, options) => {
      const info = lstat(file, options)
      if (file === foreign) info.uid = process.getuid() + 1
      return info
    })
    assert.throws(() => scope().target('codex'), /충돌/)
    mock.mock.restore()
  }
})
