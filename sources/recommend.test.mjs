import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { closeSync, mkdtempSync, openSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

const cli = fileURLToPath(new URL('../bin/chan-skills.js', import.meta.url))
function recommend(t, query) {
  const dir = mkdtempSync(join(tmpdir(), 'chan-recommend-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const file = join(dir, 'output')
  const fd = openSync(file, 'w')
  try {
    const result = spawnSync(process.execPath, [cli, 'recommend', query], {
      stdio: ['ignore', fd, fd], timeout: 10_000,
    })
    assert.ifError(result.error)
    return { status: result.status, output: readFileSync(file, 'utf8').trim() }
  } finally {
    closeSync(fd)
  }
}

const cases = [
  ['물수리 입수음 바꿔줘', '@scene-video'],
  ['마지막 장면의 효과음을 교체해줘', '@scene-video'],
  ['인트로에 자막 애니메이션을 넣어줘', '@hyperframes'],
  ['모바일 웹 화면을 다시 설계해줘', '@web-design'],
  ['다음 주 발표 자료를 만들어줘', '@document'],
  ['전시회 포스터 디자인을 잡아줘', '@creative'],
  ['주문 처리 과정을 흐름도로 그려줘', '@visualization'],
  ['결제 모듈의 함수 호출 관계를 확인해줘', '@development'],
  ['로그인 실패 케이스도 테스트해줘', '@quality'],
  ['두 가지 배포 방식의 장단점 비교해줘', '@thinking'],
  ['결제 모듈에서 중복 코드 제거해줘', '@simplify'],
  ['에이전트 팀을 꾸려서 작업을 나눠줘', '@agent-team'],
  ['실행 중인 세션 목록을 보여줘', '@agent-ops'],
  ['캐시 무효화 개념을 쉽게 풀어서 알려줘', '@knowledge'],
  ['번역에 쓸 스킬을 찾아줘', '@skill-tools'],
  ['챗GPT API를 앱에 연결해줘', '@openai-dev'],
  ['배포 전에 취약점 검사해줘', '@security'],
  ['코드 수정하고 테스트해줘', '@development', '@quality'],
]

for (const [query, ...expected] of cases) {
  test(query, t => {
    const { status, output } = recommend(t, query)
    assert.equal(status, 0, output)
    assert.deepEqual(output.split(/\r?\n/), expected)
  })
}

test('일반적인 수정 요청만으로 묶음을 추천하지 않는다', t => {
  const { status, output } = recommend(t, '예약 시간을 수정하고 날짜도 바꿔줘')
  assert.equal(status, 1)
  assert.match(output, /일치하는 묶음이 없습니다/)
})
