# chan-skills

개인적으로 쓰는 스킬과 작업 지침을 모아 둔 LaneKeeper용 데이터 저장소입니다. 새 환경에서는 먼저 Git과 LaneKeeper를 설치하고 이 저장소의 GitHub 주소만 등록하면 됩니다.

## 시작하기

아래 명령을 쓰려면 GitHub 카탈로그를 지원하는 LaneKeeper 버전이 필요합니다. LaneKeeper 0.11.1에서는 카탈로그 URL을 지정할 수 없습니다.

처음 설정할 때는 다음 명령을 실행하세요.

```sh
lk skills init --catalog https://github.com/holiday0726/chan-skills.git
```

이미 LaneKeeper 스킬 설정이 있다면 `init` 대신 다음 명령으로 카탈로그를 연결하세요.

```sh
lk skills sync --catalog https://github.com/holiday0726/chan-skills.git
```

이후에는 주소 없이 변경 사항을 동기화할 수 있습니다. 문장 교정에 어떤 스킬을 왜 쓰는지 확인하려면 `explain`에 그룹 이름과 작업 내용을 지정하세요. `explain`은 허브 디렉터리 안에서 실행하거나 `--hub`로 허브 경로를 지정하세요.

```sh
lk skills sync
lk skills explain --category document --task "문장 교정"
```

LaneKeeper는 등록한 주소에서 스크립트를 직접 실행하지 않습니다. 원격 스킬 원문을 내려받아 `~/.lanekeeper/` 아래에서 관리합니다. 스킬에 필요한 CLI와 MCP 서버는 별도로 설치하고 외부 서비스는 직접 연결하세요.

## 작업 그룹 16개

16개 그룹의 [스킬 후보 목록](references/inventory.md)에서 중복을 빼면 총 106개입니다. LaneKeeper가 GitHub에서 18개를 자동으로 내려받습니다. 이 저장소에는 `git-message` 1개가 내장돼 있습니다. 나머지 87개는 도구, 시스템, 플러그인이나 연결 앱에서 제공합니다.

| 그룹 | 역할 |
| --- | --- |
| `thinking` | 요구사항 정리와 대안 비교, 장기 작업 계획 |
| `development` | 코드 변경 범위 파악, 기능 구현과 테스트 |
| `simplify` | 기존 동작을 유지하면서 코드 단순화 |
| `quality` | 오류 재현과 원인 분석, 코드 리뷰와 수정 결과 검증 |
| `security` | 승인된 프로젝트의 보안 점검과 수정 후 재검사 |
| `openai-dev` | OpenAI 공식 문서와 SDK를 바탕으로 API 연동 |
| `web-design` | 웹사이트 시안 제작과 구현 |
| `visualization` | 시스템 구성도, 구조도, 대화형 도표 제작 |
| `creative` | 영상 분석, 이미지 생성, Canva 콘텐츠 제작 |
| `scene-video` | 스토리보드 작성과 장면별 영상 제작 및 수정 |
| `hyperframes` | HyperFrames 영상 효과 검색과 렌더링 |
| `document` | 문장 교정과 Office 문서 작성 및 검수 |
| `knowledge` | 독자와 목적에 맞춰 자료를 정리하고 Pages나 Notion에 게시 |
| `agent-ops` | 에이전트 호스트와 세션 상태 확인, 설정 관리 |
| `agent-team` | 에이전트 간 업무 분담, 공동 검토와 인계 |
| `skill-tools` | 스킬 검색과 제작, 설치 후 호출 검증 |

## 저장소 구성

- `capabilities/`는 외부 공개 스킬을 두는 곳입니다. 원문을 원격으로 가져오는 스킬은 `external.json`에 저장소 주소, 경로, 커밋을 기록합니다.
- `preferences/`에는 직접 작성한 스킬과 그룹별 작업 지침을 둡니다.
- `groups/`에는 그룹마다 사용할 모델과 실행 지침, 필수 스킬과 조건별 스킬을 설정합니다.
- `overlays/`에는 원본 스킬에 덧붙일 개인 지침을 스킬 이름별로 저장합니다.
- `references/`에는 그룹 선택 기준, 작업 순서, 스킬별 선행 조건과 시각 디자인 지침을 둡니다.

`references/project-only/`의 프로젝트 전용 템플릿은 전역에 자동으로 설치하지 않습니다. 제외 목록은 `global.json`에 있습니다. 원본을 공개할 때는 개인정보와 사내 업무 명칭을 포함하지 마세요.

그룹 구성은 [smdeveloper7/skills-hub](https://github.com/smdeveloper7/skills-hub)를 참고했습니다.
