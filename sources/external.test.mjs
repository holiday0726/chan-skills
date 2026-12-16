import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import test from 'node:test'
import { promisify } from 'node:util'
import { externalFiles } from '../lib/sources.js'

const exec = promisify(execFile)
async function fixture(t) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'chan-fetch-'))
  const repo = path.join(tmp, 'origin.git')
  const env = process.env
  t.after(() => {
    process.env = env
    fs.rmSync(tmp, { recursive: true, force: true })
  })
  const git = async (...args) => (await exec('git', args, { cwd: tmp })).stdout.trim()
  process.env = {
    ...env, HOME: tmp, TMPDIR: tmp, GIT_CONFIG_NOSYSTEM: '1',
    GIT_CONFIG_GLOBAL: path.join(tmp, 'no-global.gitconfig'),
  }
  for (const key of Object.keys(env)) {
    if (/^GIT_/i.test(key) && !['GIT_CONFIG_NOSYSTEM', 'GIT_CONFIG_GLOBAL'].includes(key)) delete process.env[key]
  }
  // Reading the simulated user's global config would make Git fail.
  fs.writeFileSync(path.join(tmp, '.gitconfig'), '[invalid')
  await git('init', '--quiet', '--bare', repo)
  assert.equal(fs.existsSync(process.env.GIT_CONFIG_GLOBAL), false)
  await git('-C', repo, 'config', 'uploadpack.allowFilter', 'true')
  await git('-C', repo, 'config', 'uploadpack.allowAnySHA1InWant', 'true')
  const task = exec('git', ['-C', repo, 'fast-import', '--quiet'])
  task.child.stdin.end(
    'commit refs/heads/main\ncommitter Test <test@example.org> 1 +0000\ndata 4\ntest\n' +
      'M 100644 inline skill/SKILL.md\ndata 4\ntext\n' +
      'M 100755 inline skill/bin/run\ndata 4\na\0\nb\n' +
      'M 100644 inline skill/copy\ndata 4\ntext\n' +
      'M 100644 inline skill-extra/unrelated\ndata 6\nignore\n' +
      'M 100644 inline bad/first\ndata 4\ntext\n' +
      'M 120000 inline bad/link\ndata 6\ntarget\n\n',
  )
  await task
  const ref = await git('-C', repo, 'rev-parse', 'refs/heads/main')
  return { tmp, repo, ref }
}

test('local source keeps binary contents, executable bits and path boundaries', async t => {
  const { repo, ref } = await fixture(t)
  const files = await externalFiles({ repo, ref, path: 'skill' })
  assert.deepEqual([...files.keys()], ['SKILL.md', 'bin/run', 'copy'])
  assert.deepEqual(files.get('bin/run'), { data: Buffer.from('a\0\nb'), exec: true })
  assert.deepEqual(files.get('copy'), { data: Buffer.from('text'), exec: false })
  await assert.rejects(externalFiles({ repo, ref, path: '.' }), /외부 링크/)
})

test('HTTPS fetches only selected blobs in one batch and rejects links before fetching', {
  skip: process.platform === 'win32',
}, async t => {
  const { tmp, ref } = await fixture(t)
  // Substitute a local upload-pack only at the transport boundary.
  fs.writeFileSync(path.join(tmp, 'git'), `#!/bin/sh
set -eu
export PATH="$ORIGINAL_PATH"
test "$(dirname "$GIT_CONFIG_GLOBAL")" -ef .
test ! -e "$GIT_CONFIG_GLOBAL"
test "$GIT_CONFIG_NOSYSTEM" = 1
test "$GIT_ALLOW_PROTOCOL" = https
if printenv GIT_DIR >/dev/null; then exit 1; fi
export GIT_ALLOW_PROTOCOL=file
echo "$*" >> "$HOME/calls"
git -c "url.file://$HOME/origin.git.insteadOf=https://example.invalid/repo.git" "$@"
if [ "$1" = fetch ]; then
  git cat-file --batch-all-objects --batch-check='%(objecttype)' 2>/dev/null | grep -c '^blob$' >> "$HOME/counts" || :
fi
`, { mode: 0o755 })
  process.env.ORIGINAL_PATH = process.env.PATH
  process.env.PATH = tmp + path.delimiter + process.env.PATH
  process.env.GIT_DIR = 'invalid'
  process.env.GIT_CONFIG_GLOBAL = 'invalid'
  const spec = { repo: 'https://example.invalid/repo.git', ref, path: 'skill' }
  const read = name => fs.readFileSync(path.join(tmp, name), 'utf8')
  const files = await externalFiles(spec)
  assert.equal(files.get('SKILL.md').data.toString(), 'text')
  assert.equal(files.size, 3)
  assert.deepEqual(read('calls').match(/^fetch .+$/gm), [
    `fetch --quiet --no-tags --no-write-fetch-head --depth=1 --filter=blob:none origin ${ref}`,
    'fetch --quiet --no-tags --no-write-fetch-head --stdin origin',
  ])
  assert.equal(read('counts'), '0\n2\n')
  assert.match(read('calls'), /^cat-file --batch$/m)
  assert.equal((await externalFiles({ ...spec, path: 'absent' })).size, 0)
  await assert.rejects(externalFiles({ ...spec, path: 'bad' }), /외부 링크/)
  assert.equal(read('counts'), '0\n2\n0\n0\n')
  assert.ok(!fs.readdirSync(tmp).some(name => name.startsWith('chan-skills-git-')))
})
