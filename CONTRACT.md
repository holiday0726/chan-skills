# chan-skills 명령 계약

Node.js 20 이상에서 `npx github:holiday0726/chan-skills <명령>`으로 실행한다. 인자가 없거나 `-h`, `--help`를 주면 한국어 도움말을 표시한다. 성공은 종료 코드 0, 충돌과 진단 이상을 포함한 오류는 1이다.

| 명령 | 동작 |
| --- | --- |
| `list` | 패키지 목록과 현재 범위의 설치 및 연결 상태를 표시한다. |
| `install [name]` | 미설치 항목을 복사하고 선택한 provider에 연결한다. 기존 사본은 재사용한다. |
| `update [name]` | 현재 패키지와 고정된 외부 커밋에서 다시 읽고 변경된 사본을 연결한다. 미설치 항목도 설치한다. |
| `sync [name]` | 설치된 사본에 overlay 변경을 반영하고 링크를 복구한다. Git을 호출하지 않는다. |
| `unlink [name]` | 기록과 일치하는 링크만 해제한다. 사본은 남고 sync로 다시 연결할 수 있다. |
| `doctor` | 사본과 기록된 링크의 손상, 대상 경로 충돌을 읽기 전용으로 검사한다. |
| `provider list` | provider별 활성 상태와 대상 경로를 표시한다. |
| `provider enable <id>` / `provider disable <id>` | 현재 범위에 설정을 저장하고 해당 provider의 설치 항목을 연결하거나 관리 링크를 해제한다. |

읽기 전용 조회 명령 `recommend <작업 설명>`, `show <이름...>`, `scan`, `workflow [이름]`은 `node catalog/cli.mjs <명령> ...인수`로 실행한다. 패키지 안의 실행 파일을 사용하고 현재 작업 디렉터리, 인수, 표준 입출력과 종료 코드를 그대로 전달한다. 조회 범위는 `--project` 또는 `--project=<경로>`로 지정할 수 있다.

`@document` 사용에는 `chan-humanizer`가 필수다. `install @document`는 묶음만 설치하고 이 요구 사항을 안내한다. 필요한 경우 같은 `--project` 및 `--provider` 옵션으로 `chan-skills install chan-humanizer`를 별도 실행한다.

이름을 생략하면 범위 내 전체가 대상이다. `@document`는 `hub-document`로 해석한다. `--dry-run`은 쓰기와 외부 다운로드 없이 계획을 표시한다. `--provider <id>`는 해당 실행에만 적용하며 반복할 수 있다. 기본 연결 대상은 활성 provider, unlink와 doctor의 기본 검사 대상은 모든 provider다.

| id | 사용자 | 프로젝트 |
| --- | --- | --- |
| agents (기본 활성) | ~/.agents/skills | .agents/skills |
| codex | ~/.codex/skills | .codex/skills |
| claude | ~/.claude/skills | .claude/skills |
| antigravity | ~/.gemini/antigravity/skills | .agent/skills |

`--project`는 현재 디렉터리, `--project=<경로>`는 지정한 기존 디렉터리로 범위를 한정한다. 사용자 상태 루트는 `CHAN_SKILLS_HOME` 또는 `~/.chan-skills`다. 프로젝트는 실제 경로의 해시별로 루트 아래 `projects/`에 설정, 사본, 링크 기록을 분리한다. 링크 대상은 npx 캐시와 독립적이다. 다른 provider가 이전 사본을 사용할 수 있어 과거 사본을 자동 삭제하지 않는다.

패키지의 `bundles/hub-*/SKILL.md`, `preferences/*/SKILL.md`와 `external.json`의 `{"skills":{"name":{"repo":"https://github.com/owner/repo.git","path":"subdir","ref":"40자리 커밋 SHA"}}}`를 읽는다. 외부 설치와 갱신에는 Git이 필요하다. 저장소 루트는 `.`으로 지정한다. 상태 루트의 `overlays/<name>.md`가 패키지 overlay보다 우선한다. 사본에만 `LOCAL.md`를 추가하며 원본에 같은 파일이 있으면 충돌로 처리한다.

기존 일반 파일, 디렉터리, 기록과 다른 링크는 그대로 두고 오류를 알린다. 여러 항목 처리 중 오류가 나면 앞서 성공한 항목은 유지된다.
