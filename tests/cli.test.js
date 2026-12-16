import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { execFile, spawnSync } from 'node:child_process'
import { promisify } from 'node:util'

const exec = promisify(execFile)

const root = fileURLToPath(new URL('../', import.meta.url))
const read = file => fs.readFileSync(file, 'utf8')
const exists = file => Boolean(fs.lstatSync(file, { throwIfNoEntry: false }))
const link = (src, dest) => fs.symlinkSync(src, dest, process.platform === 'win32' ? 'junction' : 'dir')
function write(file, text) {
  fs.mkdirSync(path.dirname(file), { recursive: true })
  fs.writeFileSync(file, text)
}

function setup(t) {
  const tmp = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'chan-test-')))
  t.after(() => fs.rmSync(tmp, { force: true, recursive: true }))
  const home = path.join(tmp, 'home')
  const pkg = path.join(tmp, 'package')
  const project = path.join(tmp, 'project')
  const store = path.join(home, '.chan-skills')
  const source = path.join(pkg, 'bundles/hub-document')
  const dest = path.join(home, '.agents/skills/hub-document')
  for (const dir of [home, project]) fs.mkdirSync(dir)
  for (const file of ['bin', 'lib', 'providers', 'package.json']) {
    fs.cpSync(path.join(root, file), path.join(pkg, file), { recursive: true })
  }
  write(path.join(source, 'SKILL.md'), 'version 1')
  write(path.join(source, 'data/example.txt'), 'resource')
  write(path.join(pkg, 'preferences/style/SKILL.md'), 'style')
  const env = { ...process.env, HOME: home, USERPROFILE: home, TMPDIR: tmp, TEMP: tmp, TMP: tmp }
  for (const key of Object.keys(env)) if (/^(GIT_|CHAN_SKILLS_HOME$)/i.test(key)) delete env[key]
  function cli(...args) {
    const expected = typeof args[0] === 'number' ? args.shift() : 0
    const log = path.join(tmp, 'cli.log')
    const fd = fs.openSync(log, 'w')
    try {
      const result = spawnSync(process.execPath, [path.join(pkg, 'bin/chan-skills.js'), ...args],
        { env, cwd: project, timeout: 15000, stdio: ['ignore', fd, fd] })
      if (result.error) throw result.error
      assert.equal(result.status, expected, args.join(' ') + '\n' + read(log))
      return read(log)
    } finally {
      fs.closeSync(fd)
    }
  }
  return { cli, tmp, home, project, source, pkg, store, dest, env }
}

test('catalog commands pass argv unchanged to the packaged entry point and preserve its exit code', t => {
  const { cli, pkg } = setup(t)
  const entry = path.join(pkg, 'catalog/cli.mjs')
  write(entry, `console.log(JSON.stringify(process.argv.slice(1)))
process.exitCode = 37
`)
  const help = cli('--help')
  for (const command of ['show', 'recommend', 'scan', 'workflow']) {
    assert.ok(help.includes(command))
    const args = [command, '문서 작업', '@document', '--project=project with spaces']
    assert.deepEqual(JSON.parse(cli(37, ...args)), [entry, ...args])
  }
})

test('document installation explains its prerequisite without installing it', t => {
  const { cli, pkg, dest, env } = setup(t)
  env.PATH = pkg
  fs.copyFileSync(path.join(root, 'external.json'), path.join(pkg, 'external.json'))
  assert.match(cli('--help'), /chan-humanizer.*필수/)
  assert.match(cli('install', '@document'), /chan-humanizer.*필수.*install chan-humanizer/)
  assert.ok(exists(dest))
  assert.ok(!exists(path.join(path.dirname(dest), 'chan-humanizer')))
  assert.doesNotMatch(cli('install', 'style'), /chan-humanizer/)
})

test('help, catalog, invalid arguments and dry runs leave no state', t => {
  const { cli, home, dest } = setup(t)
  assert.match(cli(), /사용법/)
  assert.match(cli('list'), /hub-document.*미설치[\s\S]*style/)
  assert.match(cli('install', '@document', '--dry-run'), /dry-run.*hub-document/)
  assert.match(cli('provider', 'enable', 'claude', '--dry-run'), /claude/)
  assert.ok(!exists(dest))
  cli(1, 'install', '../bad')
  cli(1, 'install', 'style', '--provider', 'unknown')
  cli(1, 'provider', 'disable')
  cli(1, 'sync', '--unknown')
  assert.deepEqual(fs.readdirSync(home), [])
})

test('install, update, offline sync and unlink are repeatable', t => {
  const { cli, source, pkg, store, dest } = setup(t)
  cli('install')
  const first = fs.realpathSync(dest)
  assert.ok(first.startsWith(store + path.sep))
  assert.equal(read(path.join(dest, 'data/example.txt')), 'resource')
  assert.equal(read(path.join(dest, '../style/SKILL.md')), 'style')
  write(path.join(source, 'SKILL.md'), 'version 2')
  cli('install', '@document')
  assert.equal(read(path.join(dest, 'SKILL.md')), 'version 1')
  cli('update', '@document', '--dry-run')
  assert.equal(fs.realpathSync(dest), first)
  cli('update', '@document')
  const second = fs.realpathSync(dest)
  assert.notEqual(second, first)
  cli('update', 'hub-document')
  assert.equal(fs.realpathSync(dest), second)
  fs.rmSync(path.join(pkg, 'bundles'), { recursive: true })
  assert.equal(read(path.join(dest, 'SKILL.md')), 'version 2')
  cli('unlink', '@document', '--dry-run')
  assert.ok(exists(dest))
  cli('unlink', '@document')
  cli('unlink', '@document')
  assert.ok(!exists(dest) && exists(second))
  cli('sync')
  assert.equal(fs.realpathSync(dest), second)
  fs.unlinkSync(dest)
  assert.match(cli(1, 'doctor'), /없음/)
  cli('sync', '@document')
  assert.match(cli('doctor'), /정상/)
  assert.match(cli('list'), /hub-document.*설치됨.*agents=관리/)
})

test('overlays change the copy alone, with local precedence and safe removal', t => {
  const { cli, source, dest, pkg, store } = setup(t)
  const overlay = path.join(pkg, 'overlays/hub-document.md')
  const local = path.join(store, 'overlays/hub-document.md')
  write(overlay, 'package')
  cli('install', '@document')
  assert.equal(read(path.join(dest, 'LOCAL.md')), 'package')
  write(local, 'user')
  cli('sync')
  assert.equal(read(path.join(dest, 'LOCAL.md')), 'user')
  assert.ok(!exists(path.join(source, 'LOCAL.md')))
  fs.unlinkSync(local)
  fs.unlinkSync(overlay)
  cli('sync')
  assert.ok(!exists(path.join(dest, 'LOCAL.md')))
  write(path.join(source, 'LOCAL.md'), 'original')
  write(overlay, 'conflict')
  cli(1, 'update', '@document')
  assert.equal(read(path.join(source, 'LOCAL.md')), 'original')
})

test('provider settings persist per project, one-time selection stays local', t => {
  const { cli, dest, project, home, tmp, env } = setup(t)
  env.CHAN_SKILLS_HOME = path.join(tmp, 'private')
  const claude = path.join(project, '.claude/skills/hub-document')
  const agents = path.join(project, '.agents/skills/hub-document')
  const codex = path.join(home, '.codex/skills/hub-document')
  cli('install', '@document', '--provider', 'codex')
  assert.ok(exists(codex) && !exists(dest))
  cli('install', '@document', '--project')
  cli('provider', 'enable', 'claude', '--project', project)
  assert.ok(exists(claude) && exists(agents))
  assert.notEqual(fs.realpathSync(agents), fs.realpathSync(codex))
  assert.ok(fs.realpathSync(agents).startsWith(env.CHAN_SKILLS_HOME + path.sep))
  assert.match(cli('provider', 'list'), /claude 비활성/)
  assert.match(cli('provider', 'list', '--project'), /claude 활성/)
  cli('provider', 'disable', 'agents', '--project')
  cli('sync', '--project=' + project)
  assert.ok(!exists(agents) && exists(claude))
  cli('unlink', '--project')
  assert.ok(!exists(claude) && exists(codex))
  cli('sync', '--provider', 'antigravity')
  assert.ok(exists(path.join(home, '.gemini/antigravity/skills/hub-document')))
  cli('unlink', '--provider', 'codex')
  assert.ok(!exists(codex))
  assert.ok(!exists(path.join(home, '.chan-skills')))
})

test('unmanaged files, directories and links are preserved', t => {
  const { cli, dest, source } = setup(t)
  write(dest, 'mine')
  assert.match(cli(1, 'install', '@document'), /충돌/)
  cli('unlink')
  assert.equal(read(dest), 'mine')
  fs.unlinkSync(dest)
  write(path.join(dest, 'SKILL.md'), 'mine')
  cli(1, 'update', '@document')
  assert.equal(read(path.join(dest, 'SKILL.md')), 'mine')
  fs.rmSync(dest, { recursive: true })
  link(source, dest)
  cli(1, 'install', '@document')
  cli('unlink', '@document')
  assert.equal(fs.realpathSync(dest), source)
  fs.unlinkSync(dest)
  cli('install', '@document')
  const copy = fs.realpathSync(dest)
  fs.unlinkSync(dest)
  link(source, dest)
  for (const cmd of ['sync', 'unlink', 'update']) cli(1, cmd, '@document')
  assert.equal(fs.realpathSync(dest), source)
  fs.unlinkSync(dest)
  link(copy, dest)
  cli(1, 'unlink', '@document')
  assert.ok(exists(dest))
})

test('redirected parents, symlinked sources and contaminated copies fail closed', t => {
  const { cli, dest, source, home, tmp } = setup(t)
  const outside = path.join(tmp, 'outside')
  fs.mkdirSync(outside)
  link(outside, path.join(home, '.agents'))
  cli(1, 'install', '@document')
  assert.match(cli('list'), /충돌/)
  assert.deepEqual(fs.readdirSync(outside), [])
  fs.unlinkSync(path.join(home, '.agents'))
  link(outside, path.join(source, 'ref'))
  cli(1, 'install', '@document')
  fs.unlinkSync(path.join(source, 'ref'))
  cli('install', '@document')
  const copy = fs.realpathSync(dest)
  write(path.join(copy, 'mine'), 'keep')
  cli(1, 'doctor')
  cli(1, 'sync')
  cli('update', '@document')
  assert.equal(read(path.join(copy, 'mine')), 'keep')
  assert.ok(!exists(path.join(dest, 'mine')))
  cli('doctor')
})

// Import a fixed history into a temporary bare repo, without a checkout or user config.
async function fixtureRepo(tmp, env) {
  const repo = path.join(tmp, 'local repo.git')
  const git = (...args) => exec('git', args, { cwd: tmp, env })
  await git('init', '--quiet', '--bare', repo)
  const stream = git('-C', repo, 'fast-import', '--quiet')
  stream.child.stdin.end(`commit refs/heads/main
committer Test <test@example.invalid> 1600000000 +0000
data 3
one
M 100644 inline skill/SKILL.md
data 3
one
M 100755 inline skill/scripts/run
data 3
run
M 100644 inline bad/SKILL.md
data 3
bad
M 120000 inline bad/redirect
data 5
../..
M 100644 inline other
data 3
out

commit refs/heads/main
committer Test <test@example.invalid> 1600000001 +0000
data 3
two
M 100644 inline skill/SKILL.md
data 3
two

done
`)
  await stream
  const rev = async ref => (await git('-C', repo, 'rev-parse', ref)).stdout.trim()
  return { repo, first: await rev('main~1'), second: await rev('main') }
}

test('external Git reads pinned blobs only, cleans up and works offline after install', async t => {
  const { tmp, env, pkg, home, cli } = setup(t)
  const { repo, first, second } = await fixtureRepo(tmp, env)
  const manifest = path.join(pkg, 'external.json')
  const dest = path.join(home, '.agents/skills/remote')
  const select = (ref, folder) => write(manifest, JSON.stringify({
    skills: { remote: { repo, ref, path: folder } },
  }))
  select(first, 'skill')
  cli('install', 'remote')
  assert.equal(read(path.join(dest, 'SKILL.md')), 'one')
  assert.equal(read(path.join(dest, 'scripts/run')), 'run')
  assert.ok(!exists(path.join(dest, 'other')))
  if (process.platform !== 'win32') assert.ok(fs.statSync(path.join(dest, 'scripts/run')).mode & 0o111)
  select(second, 'skill')
  cli('update', 'remote')
  assert.equal(read(path.join(dest, 'SKILL.md')), 'two')
  select(second, 'bad')
  assert.match(cli(1, 'update', 'remote'), /외부 링크/)
  assert.equal(read(path.join(dest, 'SKILL.md')), 'two')
  select(first, 'missing')
  assert.match(cli(1, 'update', 'remote'), /SKILL.md/)
  assert.ok(!fs.readdirSync(tmp).some(name => name.startsWith('chan-skills-git-')))
  fs.rmSync(repo, { recursive: true })
  select(second, 'skill')
  cli('update', 'remote', '--dry-run')
  cli('unlink')
  cli('sync')
  assert.equal(read(path.join(dest, 'SKILL.md')), 'two')
})

test('invalid external paths, protocols and floating refs never reach Git', t => {
  const { pkg, cli, home } = setup(t)
  const valid = { repo: 'https://example.invalid/repo.git', path: 'skill', ref: 'a'.repeat(40) }
  for (const patch of [{ path: '../outside' }, { path: '/absolute' }, { path: 'a/../../b' },
    { path: 'C:\\escape' }, { path: '.git/config' }, { ref: 'main' }, { repo: 'ext::command' }]) {
    write(path.join(pkg, 'external.json'), JSON.stringify({ skills: { remote: { ...valid, ...patch } } }))
    cli(1, 'install', 'remote', '--dry-run')
  }
  assert.deepEqual(fs.readdirSync(home), [])
})

test('two projects keep independent copies and provider settings', t => {
  const { cli, tmp, project, source, dest } = setup(t)
  const second = path.join(tmp, 'second')
  fs.mkdirSync(second)
  cli('install', '--project', 'style')
  cli('install', '@document', '--project')
  cli('provider', 'disable', 'agents', '--project')
  write(path.join(source, 'SKILL.md'), 'version 2')
  cli('install', '@document', '--project', second)
  const other = path.join(second, '.agents/skills/hub-document')
  assert.equal(read(path.join(other, 'SKILL.md')), 'version 2')
  cli('provider', 'enable', 'agents', '--project')
  assert.equal(read(path.join(project, '.agents/skills/hub-document/SKILL.md')), 'version 1')
  cli('unlink', '--project')
  assert.ok(exists(other) && !exists(dest))
})

test('a foreign state file or a redirected state root is never replaced', t => {
  const { cli, store, tmp, dest } = setup(t)
  const state = path.join(store, 'state.json')
  write(state, '{"mine":true}')
  cli(1, 'install', '@document')
  assert.equal(read(state), '{"mine":true}')
  assert.ok(!exists(dest))
  const foreign = path.join(tmp, 'foreign')
  fs.renameSync(store, foreign)
  link(foreign, store)
  cli(1, 'install', '@document')
  assert.deepEqual(fs.readdirSync(foreign), ['state.json'])
  assert.equal(fs.realpathSync(store), foreign)
})
