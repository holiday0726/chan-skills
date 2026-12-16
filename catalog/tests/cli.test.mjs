import test from 'node:test'
import assert from 'node:assert/strict'
import { closeSync, mkdtempSync, mkdirSync, openSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../../', import.meta.url))
const json = name => JSON.parse(readFileSync(join(root, name), 'utf8'))

function fixture(t) {
  const home = mkdtempSync(join(tmpdir(), 'catalog-'))
  t.after(() => rmSync(home, { recursive: true, force: true }))
  const cwd = join(home, 'project')
  mkdirSync(cwd)
  function write(path, content = 'private skill content') {
    const file = join(home, path)
    mkdirSync(dirname(file), { recursive: true })
    writeFileSync(file, content)
  }
  function run(...args) {
    const out = join(home, 'stdout')
    const err = join(home, 'stderr')
    const stdout = openSync(out, 'w')
    const stderr = openSync(err, 'w')
    try {
      const result = spawnSync(process.execPath, [join(root, 'catalog/cli.mjs'), ...args], {
        stdio: ['ignore', stdout, stderr], cwd,
        env: { HOME: home, USERPROFILE: home, PATH: cwd },
      })
      assert.ifError(result.error)
      return { status: result.status, stdout: readFileSync(out, 'utf8'), stderr: readFileSync(err, 'utf8') }
    } finally {
      closeSync(stdout)
      closeSync(stderr)
    }
  }
  function output(...args) {
    const { status, stdout, stderr } = run(...args)
    assert.equal(status, 0, stderr)
    assert.equal(stderr, '')
    return stdout.trim()
  }
  return { output, run, write, home }
}

test('all 16 bundles have matching routes, instructions and conditions', t => {
  const { output } = fixture(t)
  const routes = json('routes.json')
  const deps = json('dependencies.json')
  const names = output('list').split('\n').map(line => line.split(' ')[0])
  assert.equal(names.length, 16)
  assert.deepEqual(names, Object.keys(routes).sort())
  const descriptions = output('show', ...names)
  for (const name of names) {
    const dir = 'hub-' + name.slice(1)
    const md = readFileSync(join(root, 'bundles', dir, 'SKILL.md'), 'utf8')
    assert.ok(md.includes('name: ' + dir))
    assert.ok(md.includes('chan-skills show ' + name))
    assert.ok(descriptions.includes(md.match(/^# .+$/m)[0]))
    assert.ok(routes[name].length)
    const members = [...md.matchAll(/^(?:기본|선택) 후보 — (.+)$/gm)]
      .flatMap(match => match[1].split(' ')).filter(item => item !== '없음')
    assert.equal(new Set(members).size, members.length)
    for (const key of [...(deps[name]?.requires ?? []), ...Object.keys(deps[name]?.when ?? {})]) {
      assert.ok(members.includes(key), name + ' ' + key)
    }
  }
})

test('Korean and English recommendations accept split input and preserve multiple matches', t => {
  const { output } = fixture(t)
  assert.equal(output('recommend', '문장 교정'), '@document')
  assert.equal(output('recommend', '문장', '교정'), '@document')
  assert.equal(output('recommend', '씬비디오 PPSX'), '@scene-video')
  assert.equal(output('recommend', '구성도와 PPTX 제안서'), '@document\n@visualization')
  assert.equal(output('recommend', '코드리뷰'), '@quality')
})

test('show distinguishes mandatory, conditional and independent skills', t => {
  const { output, write } = fixture(t)
  const doc = output('show', '@document')
  assert.match(doc, /필수 chan-humanizer \[미발견\]/)
  assert.match(doc, /조건부 officecli .*Office/)
  assert.match(doc, /조건부 archify .*구성도/)
  assert.match(doc, /도구 미발견 officecli/)
  write('project/.agents/skills/chan-humanizer/SKILL.md')
  assert.match(output('show', 'hub-document'), /필수 chan-humanizer \[project/)
  write('.codex/skills/scene-video/SKILL.md')
  assert.doesNotMatch(output('show', 'scene-video'), /officecli/)
  assert.match(output('show', '@scene-video'), /조건부 officecli .*PPTX/)
  assert.match(output('show', '@agent-team'), /선행 paseo .*\n[\s\S]*선택 paseo-advisor/)
})

test('all seven workflows resolve their ordered steps, including repeated bundles', t => {
  const { output } = fixture(t)
  const recipes = json('workflows/recipes.json')
  assert.equal(Object.keys(recipes).length, 7)
  assert.deepEqual(output('workflow').split('\n').sort(), Object.keys(recipes).sort())
  assert.deepEqual(recipes['create-proposal'], ['@thinking', '@visualization', '@document'])
  for (const [recipe, steps] of Object.entries(recipes)) {
    const lines = output('workflow', recipe).split('\n').filter(line => /^\d+ @/.test(line))
    assert.deepEqual(lines, steps.map((key, i) => (i + 1) + ' ' + key))
  }
})

test('visual guidance is packaged with the catalog and has 35 checks', t => {
  const { output } = fixture(t)
  const instructions = output('show', '@web-design')
  assert.match(instructions, /무드보드 3안/)
  assert.match(instructions, /시각 디자인 기준 .*visual-design.md/)
  const guide = readFileSync(join(root, 'catalog/visual-design.md'), 'utf8')
  assert.equal(guide.match(/^- \[ \]/gm).length, 35)
})

test('scan keeps duplicate sources, prefers project skills, and respects plugin scope', t => {
  const { home, output, write } = fixture(t)
  write('project/.agent/skills/explain/SKILL.md')
  write('.codex/skills/explain/SKILL.md')
  write('.agents/skills/hub-document/SKILL.md')
  write('.agents/skills/humanizer/SKILL.md')
  write('plugin/skills/explain/SKILL.md')
  write('unrelated/skills/private/SKILL.md')
  mkdirSync(join(home, 'proj'))
  write('.claude/plugins/installed_plugins.json', JSON.stringify({ plugins: {
    'example@local': [{ scope: 'project', projectPath: join(home, 'project'), installPath: join(home, 'plugin') }],
    'other@local': [{ scope: 'project', projectPath: join(home, 'proj'), installPath: join(home, 'unrelated') }],
  } }))
  const scan = output('scan')
  assert.match(scan, /^explain project.*codex.*example/m)
  assert.ok(scan.includes(join(home, 'plugin/skills/explain/SKILL.md')))
  assert.doesNotMatch(scan, /^(?:private|hub-document|humanizer) /m)
  assert.match(output('show', 'explain'), /project.*\.agent/)
  assert.match(output('show', 'example:explain'), /plugin.*example/)
  assert.doesNotMatch(output('scan', '--project'), /codex|example/)
})

test('scan resolves project aliases and skips missing project roots', t => {
  const { home, output, write } = fixture(t)
  const alias = join(home, 'alias')
  symlinkSync(join(home, 'project'), alias, process.platform === 'win32' ? 'junction' : 'dir')
  write('plugin/skills/visible/SKILL.md')
  write('stale/skills/hidden/SKILL.md')
  write('.claude/plugins/installed_plugins.json', JSON.stringify({ plugins: {
    'stale@local': [{ scope: 'project', projectPath: join(home, 'missing'), installPath: join(home, 'stale') }],
    'linked@local': [{ scope: 'project', projectPath: alias, installPath: join(home, 'plugin') }],
  } }))
  assert.match(output('scan'), /^visible claude-plugin\/linked [^\n]+$/)
})

test('bad requests fail without an exception trace', t => {
  const { run } = fixture(t)
  for (const args of [['show'], ['show', '@missing'], ['workflow', 'constructor'],
    ['recommend', 'xyzzy'], ['recommend'], ['scan', '--unknown'], ['unknown']]) {
    const result = run(...args)
    assert.equal(result.status, 1)
    assert.ok(result.stderr.trim())
    assert.doesNotMatch(result.stderr, /\n\s+at /)
  }
})
