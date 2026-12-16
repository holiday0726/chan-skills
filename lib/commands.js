import { check } from './files.js'
import { applyOverlay, catalog, digest, externalFiles, localFiles, validateExternal } from './sources.js'
import { linkStatus, providerIds, readCopy, scope, setLink, withState, writeCopy } from './store.js'

function inspect(ctx, data, sources, ids, doctor) {
  const names = new Set([...sources.keys(), ...Object.keys(data.skills)])
  const problems = []
  for (const name of [...names].sort()) {
    const entry = Object.hasOwn(data.skills, name) && data.skills[name]
    if (doctor && entry) {
      try { readCopy(ctx, entry) } catch (error) { problems.push(`${name}: ${error.message}`) }
    }
    const links = []
    for (const id of ids) {
      const record = entry && entry.links[id]
      let status
      try { status = linkStatus(ctx, name, id, record) } catch (error) {
        links.push(`${id}=충돌`)
        problems.push(error.message)
        continue
      }
      if (status === '없음' && !record) continue
      links.push(`${id}=${status}`)
      if (status !== '관리' || record.dir !== entry.dir) {
        problems.push(`${ctx.target(id, name)}: ${status === '관리' ? '이전 사본' : status}`)
      }
    }
    if (!doctor) console.log(name, sources.get(name)?.kind ?? '저장됨', entry ? '설치됨' : '미설치', ...links)
  }
  if (doctor) {
    check(!problems.length, [...new Set(problems)].join('\n'))
    console.log('정상: 사본 및 링크 검사 완료')
  } else if (!names.size) console.log('등록된 스킬이 없습니다.')
}

async function prepare(ctx, name, source, previous, refresh, dry) {
  let files
  if (refresh || !previous) {
    check(source, `등록되지 않은 스킬: ${name}`)
    if (source.kind === 'external') {
      validateExternal(source.spec)
      if (dry) return
      files = await externalFiles(source.spec)
    } else files = localFiles(source.dir)
  } else {
    files = readCopy(ctx, previous)
    if (previous.overlay) files.delete('LOCAL.md')
  }
  check(files.has('SKILL.md'), `SKILL.md가 없습니다: ${name}`)
  const overlay = applyOverlay(files, ctx.home, name)
  const hash = digest(files)
  if (dry) return
  if (previous?.hash === hash) {
    // update also repairs a missing or locally modified copy.
    try {
      if (refresh) readCopy(ctx, previous)
      return { ...previous, overlay }
    } catch { /* Keep the damaged copy intact and allocate a new one. */ }
  }
  return { dir: writeCopy(ctx, files), hash, overlay, links: previous?.links ?? {} }
}

export function run({ command, name, selected, project, dry, action }) {
  const ctx = scope(project)
  const readOnly = ['list', 'doctor'].includes(command) || action === 'list'
  const sources = ['list', 'doctor', 'install', 'update'].includes(command) ? catalog() : new Map()
  return withState(ctx, !dry && !readOnly, async (data, save) => {
    if (action === 'list') {
      for (const id of providerIds) console.log(id, data.enabled.includes(id) ? '활성' : '비활성', ctx.target(id))
      return
    }
    const remove = command === 'unlink' || action === 'disable'
    const ids = selected.length ? selected : readOnly || remove ? providerIds : data.enabled
    if (readOnly) return inspect(ctx, data, sources, ids, command === 'doctor')

    const log = (...args) => console.log(...(dry ? ['[dry-run]'] : []), ...args)
    const all = ['install', 'update'].includes(command) ? [...sources.keys()] : Object.keys(data.skills)
    const names = name ? [name] : all.sort()
    for (const key of names) {
      const previous = Object.hasOwn(data.skills, key) ? data.skills[key] : undefined
      if (!previous && !sources.has(key)) {
        if (remove) continue
        throw new Error(`등록 또는 설치되지 않은 스킬: ${key}`)
      }
      const targets = ids.filter(id => !remove || previous.links[id])
      for (const id of targets) {
        check(linkStatus(ctx, key, id, previous?.links[id]) !== '충돌',
          `관리하지 않는 경로와 충돌: ${ctx.target(id, key)}`)
      }
      const entry = remove ? previous : await prepare(ctx, key, sources.get(key), previous, command === 'update', dry)
      if (!dry) {
        data.skills[key] = entry
        for (const id of targets) {
          setLink(ctx, key, id, entry, remove)
          save()
        }
        if (!targets.length && !remove) save()
      }
      log(remove ? '해제' : command, key, ...targets.map(id => ctx.target(id, key)))
      if (command === 'install' && key === 'hub-document') {
        log('@document 사용에는 chan-humanizer가 필수입니다. 미설치 시 같은 범위에서 chan-skills install chan-humanizer를 실행하세요.')
      }
    }
    if (action) {
      const enabled = new Set(data.enabled)
      if (remove) enabled.delete(selected[0])
      else enabled.add(selected[0])
      data.enabled = [...enabled]
      save()
      log('provider', action, selected[0])
    } else if (!names.length) log('대상 스킬이 없습니다.')
  })
}
