#!/usr/bin/env node
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
import { check, skillName } from '../lib/files.js'
import { run } from '../lib/commands.js'
import { providerIds } from '../lib/store.js'

const help = `사용법: chan-skills <명령> [이름] [옵션]

  list                     스킬 목록과 연결 상태 표시
  install [이름]            미설치 스킬 복사 및 연결
  update [이름]             패키지 또는 지정한 Git 커밋에서 갱신
  sync [이름]               설치 사본의 overlay와 링크 동기화
  unlink [이름]             관리 링크만 해제
  doctor                   사본과 링크 검사
  provider list            대상 경로와 활성 상태 표시
  provider enable <id>     대상 활성화 및 연결
  provider disable <id>    대상 비활성화 및 관리 링크 해제

  recommend <작업 설명>     작업에 맞는 묶음 추천
  show <이름...>            묶음과 실행 조건 확인
  scan                     설치된 스킬 위치 표시
  workflow [이름]           업무 절차 목록 또는 상세 보기

  --provider <id>          이번 실행의 대상만 선택 (반복 가능)
  --project[=<경로>]        현재 또는 지정한 프로젝트로 한정
  --dry-run                변경 및 다운로드 없이 계획 표시
  -h, --help               도움말 표시

대상: ${providerIds.join(', ')} (기본 agents)
이름 생략 시 전체 선택. 예: chan-skills install @document --project
@document 사용에는 chan-humanizer가 필수입니다. 같은 범위에 별도로 설치하세요.`

function main(args) {
  if (['recommend', 'show', 'scan', 'workflow'].includes(args[0])) {
    const entry = fileURLToPath(new URL('../catalog/cli.mjs', import.meta.url))
    const child = spawnSync(process.execPath, [entry, ...args], { stdio: 'inherit' })
    if (child.error) throw child.error
    if (child.signal) return process.kill(process.pid, child.signal)
    process.exitCode = child.status
    return
  }
  const projectAt = args.findIndex(arg => arg === '--project' || arg.startsWith('--project='))
  if (projectAt >= 0 && args[projectAt] === '--project') {
    const next = args[projectAt + 1]
    // Keep "install --project style" unambiguous. Use --project=dir for a bare directory name.
    const hasPath = next && !next.startsWith('-') && (/[/\\]/.test(next) || ['.', '..'].includes(next))
    args.splice(projectAt, hasPath ? 2 : 1, '--project=' + (hasPath ? next : '.'))
  }
  const { positionals, values } = parseArgs({ args, allowPositionals: true, options: {
    help: { type: 'boolean', short: 'h' },
    project: { type: 'string' },
    provider: { type: 'string', multiple: true },
    'dry-run': { type: 'boolean' },
  } })
  const [command, arg, id] = positionals
  if (values.help || !command) return console.log(help)
  check(values.project !== '', '프로젝트 경로가 비어 있습니다.')
  const selected = [...new Set(values.provider)]
  const options = { command, selected, project: values.project, dry: values['dry-run'] }
  if (command === 'provider') {
    check(!selected.length && (arg === 'list' ? positionals.length === 2 :
      ['enable', 'disable'].includes(arg) && positionals.length === 3),
    '사용법: chan-skills provider list | enable <id> | disable <id>')
    if (id) selected.push(id)
    options.action = arg
  } else if (['install', 'update', 'sync', 'unlink'].includes(command)) {
    check(positionals.length <= 2, '스킬 이름은 하나만 지정하세요.')
    if (arg !== undefined) options.name = skillName(arg.startsWith('@') ? 'hub-' + skillName(arg.slice(1)) : arg)
  } else {
    check(['list', 'doctor'].includes(command) && positionals.length === 1, '명령을 확인하세요. chan-skills --help')
  }
  for (const id of selected) check(providerIds.includes(id), `알 수 없는 provider: ${id}`)
  return run(options)
}

try {
  await main(process.argv.slice(2))
} catch (error) {
  console.error('오류:', error.message)
  process.exitCode = 1
}
