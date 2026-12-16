import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8')
const registry = JSON.parse(read('external.json'))
const { skills } = registry

test('public sources use pinned GitHub commits and safe relative paths', () => {
  assert.deepEqual(Object.keys(registry), ['skills'])
  for (const [name, spec] of Object.entries(skills)) {
    assert.match(name, /^[a-z0-9]+(?:-[a-z0-9]+)*$/)
    assert.deepEqual(Object.keys(spec).sort(), ['path', 'ref', 'repo'], name)
    assert.match(spec.repo, /^https:\/\/github\.com\/[\w-]+\/[\w-]+\.git$/, name)
    assert.match(spec.ref, /^[0-9a-f]{40}$/, name)
    assert.notEqual(spec.ref, '0'.repeat(40), name)
    if (spec.path === '.') assert.ok(['scene-video', 'anatomy'].includes(name), name)
    else assert.match(spec.path, /^[\w-]+(?:\/[\w-]+)*$/, name)
  }
})

test('reviewed skill directories remain scoped to their upstream sources', () => {
  const expected = {
    'chan-humanizer': ['holiday0726/chan-humanizer', 'skills/chan-humanizer'],
    'scene-video': ['holiday0726/scene-video', '.'],
    officecli: ['iOfficeAI/OfficeCLI', 'skills/officecli'],
    archify: ['tt-a1i/archify', 'archify'],
    anatomy: ['wheresryan22/anatomy', '.'],
    'find-skills': ['vercel-labs/skills', 'skills/find-skills'],
    hallmark: ['nutlope/hallmark', 'skills/hallmark'],
  }
  for (const name of ['hyperframes', 'hyperframes-cli', 'hyperframes-registry', 'media-use']) {
    expected[name] = ['heygen-com/hyperframes', 'skills/' + name]
    assert.equal(skills[name].ref, skills.hyperframes.ref, name)
  }
  for (const [name, [repo, path]] of Object.entries(expected)) {
    assert.equal(skills[name]?.repo, 'https://github.com/' + repo + '.git', name)
    assert.equal(skills[name].path, path, name)
  }
})

test('git-message and the Archify overlay are portable', () => {
  const preference = read('preferences/git-message/SKILL.md')
  const overlay = read('overlays/archify.md')
  assert.match(preference, /^---\r?\nname: git-message\r?\ndescription: .+\r?\n---/)
  assert.ok(!Object.hasOwn(skills, 'git-message'))
  assert.equal(overlay.match(/^- \[ \] /gm)?.length, 35)
  assert.match(overlay, /무드보드 세 가지/)
  assert.doesNotMatch(preference + overlay, /(?:~\/|\/(?:home|Users|data)\/|file:\/\/|\.claude\/hooks)/)
})
