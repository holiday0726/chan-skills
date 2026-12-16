import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { discover, hasExecutable } from './discovery.mjs'

const root = fileURLToPath(new URL('../', import.meta.url))
const read = path => readFileSync(join(root, path), 'utf8')
const json = path => JSON.parse(read(path))
const normalize = text => text.normalize('NFC').toLowerCase().replace(/\s+/gu, '')

function loadBundles() {
  const bundles = new Map()
  for (const dir of readdirSync(join(root, 'bundles')).sort()) {
    if (!dir.startsWith('hub-')) continue
    const md = read(join('bundles', dir, 'SKILL.md')).replaceAll('\r\n', '\n')
    const [body, config] = md.slice(md.indexOf('\n# ') + 1).split('\n## 구성\n')
    const candidates = label => {
      const prefix = label + ' 후보 — '
      const line = config?.split('\n').find(line => line.startsWith(prefix))
      if (!line) throw new Error(dir + ' 구성 누락')
      return line.slice(prefix.length).trim().split(/\s+/).filter(name => name !== '없음')
    }
    bundles.set('@' + dir.slice(4), {
      title: body.split('\n')[0].slice(2), body: body.trim(),
      base: candidates('기본'), extra: candidates('선택'),
    })
  }
  return bundles
}

function recommend(query) {
  const text = normalize(query)
  if (!text) throw new Error('추천할 작업을 입력하세요.')
  const matches = Object.entries(json('routes.json'))
    .filter(([, words]) => words.some(word => text.includes(normalize(word))))
  if (!matches.length) throw new Error('일치하는 묶음이 없습니다. chan-skills list에서 선택하세요.')
  for (const [key] of matches) console.log(key)
}

function createShow(bundles, skills) {
  const rules = new Map(Object.entries(json('dependencies.json')))
  return function show(name) {
    const key = name.replace(/^hub-/, '@')
    const bundle = bundles.get(key)
    const seen = new Set()
    function describe(skill, label, condition) {
      if (seen.has(skill)) return
      seen.add(skill)
      const rule = rules.get(skill) ?? {}
      for (const prerequisite of rule.requires ?? []) describe(prerequisite, '선행')
      const item = skills.get(skill)?.[0]
      const location = item ? '[' + item.source + '] ' + item.file : '[미발견]'
      console.log(label, skill, location + (condition ? ' — ' + condition : ''))
      if (rule.check) console.log('  확인', rule.check)
      for (const tool of rule.tools ?? []) {
        if (!hasExecutable(tool)) console.log('  도구 미발견', tool)
      }
    }
    if (!bundle) {
      if (!skills.has(key)) throw new Error('찾을 수 없는 묶음 또는 스킬 ' + name)
      return describe(key, '개별')
    }
    const rule = rules.get(key) ?? {}
    console.log(bundle.body)
    if (rule.visual) console.log('시각 디자인 기준', join(root, 'catalog/visual-design.md'))
    if (rule.check) console.log('확인', rule.check)
    for (const skill of rule.requires ?? []) describe(skill, '필수')
    for (const [skill, condition] of Object.entries(rule.when ?? {})) describe(skill, '조건부', condition)
    for (const skill of bundle.base) describe(skill, '기본')
    for (const skill of bundle.extra) describe(skill, '선택')
  }
}

function main([command = 'help', ...args]) {
  if (['help', '--help', '-h'].includes(command)) {
    console.log('chan-skills recommend "작업 설명" | scan | show 이름... | workflow [이름]')
    console.log('탐색 범위는 --project 또는 --project=경로로 제한할 수 있습니다.')
    return
  }
  const flags = args.filter(arg => arg.startsWith('--'))
  const names = args.filter(arg => !arg.startsWith('--'))
  if (flags.length > 1 || (flags.length && !/^--project(=.+)?$/.test(flags[0]))) {
    throw new Error('지원하지 않는 옵션입니다.')
  }
  if (command === 'recommend') return recommend(names.join(' '))
  const recipes = new Map(Object.entries(json('workflows/recipes.json')))
  if (command === 'workflow') {
    if (!names.length) return console.log([...recipes.keys()].join('\n'))
    if (names.length !== 1 || !recipes.has(names[0])) throw new Error('알 수 없는 업무 절차입니다.')
  }
  const bundles = loadBundles()
  if (command === 'list') {
    for (const [key, bundle] of bundles) console.log(key, bundle.base.length + bundle.extra.length, bundle.title)
    return
  }
  if (!['scan', 'show', 'use', 'workflow'].includes(command)) throw new Error('지원하지 않는 명령입니다.')
  if (command === 'scan' && names.length) throw new Error('scan에는 이름을 지정하지 않습니다.')
  if (command !== 'scan' && !names.length) throw new Error('묶음 또는 스킬 이름이 필요합니다.')
  const cwd = resolve(flags[0]?.slice('--project='.length) || '.')
  if (!statSync(cwd, { throwIfNoEntry: false })?.isDirectory()) throw new Error('프로젝트 경로를 확인하세요.')
  const skills = discover(cwd, flags.length > 0)
  if (command === 'scan') {
    for (const key of [...skills.keys()].sort()) {
      if (key.includes(':')) continue
      const locations = skills.get(key).map(item => item.source + ' ' + item.file)
      console.log(key, locations.join(', '))
    }
    return
  }
  const show = createShow(bundles, skills)
  if (command === 'workflow') {
    recipes.get(names[0]).forEach((key, index) => {
      console.log(index + 1, key)
      show(key)
    })
    return
  }
  for (const name of names) show(name)
}

try {
  main(process.argv.slice(2))
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
}
