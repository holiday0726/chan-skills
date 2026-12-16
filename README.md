# chan-skills

작업에 맞는 스킬을 찾고 필요한 것만 설치해 에이전트에 연결하는 명령줄 도구입니다. 프로젝트마다 다른 스킬을 쓸 수 있습니다.

## 설치

Node.js 20 이상과 npm이 필요합니다. GitHub에서 설치하거나 외부 스킬을 갱신할 때는 Git도 필요합니다.

```sh
npm install -g github:holiday0726/chan-skills
chan-skills install chan-humanizer
chan-skills install @document
```

`@document`는 문서 작업에 쓸 스킬과 실행 조건을 안내하는 색인입니다. 묶음을 설치해도 필수 스킬이나 선택 스킬이 자동으로 설치되지 않습니다. 위 예시에서는 문장 교정에 필요한 `chan-humanizer`를 먼저 설치합니다.

전역 설치 없이 명령을 하나씩 실행할 수도 있습니다. 다음 명령은 스킬 목록과 설치 및 연결 상태를 보여 줍니다.

```sh
npx github:holiday0726/chan-skills list
```

## 작업에 맞는 스킬 찾기

문장만 다듬을 때는 개별 스킬인 `chan-humanizer`만 써도 됩니다. 시스템 구성도가 들어간 제안서라면 `@document`와 `@visualization`을 함께 참고하세요. PPTX 작성과 검수에는 `officecli`가 필요하고 시스템 구성도에는 `archify`가 필요합니다.

| 명령 | 확인할 내용 |
| --- | --- |
| `chan-skills recommend "구성도가 들어간 제안서 PPTX"` | 추천 묶음 `@document`와 `@visualization` |
| `chan-skills show @document` | 필수 스킬과 작업에 따라 필요한 스킬, 실행 조건 |
| `chan-skills scan` | 이미 설치한 스킬의 위치와 출처 |
| `chan-skills workflow create-proposal` | 제안서 작성 순서 `@thinking`, `@visualization`, `@document` |

## 프로젝트별 연결

기본 설치 범위는 사용자 계정이고 기본 연결 대상은 `agents`입니다. 연결할 경로에 `shub`가 만든 링크 등 `chan-skills`가 관리하지 않는 파일이나 디렉터리가 있으면 그대로 두고 해당 항목의 설치를 중단합니다.

기존 설정과 분리해 써 보려면 새 프로젝트 폴더에서 다음 두 명령을 실행하세요.

```sh
chan-skills install chan-humanizer --project
chan-skills install @document --project
```

Codex에만 연결하려면 두 명령 끝에 각각 `--provider codex`를 붙이세요. 설치 후 같은 폴더에서 새 에이전트 세션을 열고 이렇게 요청해 보세요.

> chan-humanizer로 다음 문장을 자연스럽게 다듬어 줘. “회의 일정에 대한 변경 사항을 안내드립니다.”

## 업데이트와 연결 해제

이름을 생략하면 해당 범위 전체에 적용됩니다. 아래는 사용자 계정에서 `@document`만 갱신하는 예입니다. 프로젝트에서 실행할 때는 각 명령에 `--project`를 붙이세요.

```sh
chan-skills doctor
chan-skills update @document --dry-run
chan-skills update @document
```

`doctor`는 파일을 바꾸지 않고 사본과 링크를 검사합니다. `--dry-run`은 파일을 쓰거나 외부 원본을 내려받지 않고 변경 계획만 보여 줍니다. `update`는 현재 CLI 패키지나 패키지가 지정한 외부 커밋에서 사본을 다시 만듭니다. 아직 설치하지 않은 항목도 설치하므로 실행 전에 대상을 확인하세요.

`chan-skills unlink @document`는 설치 기록과 일치하는 링크만 해제합니다. 사본은 남아 있어 `chan-skills sync @document`로 다시 연결할 수 있습니다.

## 원본 파일과 개인 설정

직접 만든 스킬의 원본은 별도로 보관하세요. 설치한 사본을 직접 고치면 갱신할 때 수정 내용이 사라질 수 있습니다. 개인 지침은 `~/.chan-skills/overlays/chan-humanizer.md`처럼 스킬 이름으로 저장하고 `chan-skills sync chan-humanizer`를 실행하세요. 원본은 그대로 두고 설치 사본에만 `LOCAL.md`를 추가합니다. 원본에 이미 `LOCAL.md`가 있으면 충돌로 처리합니다.

공식 외부 스킬의 원본은 이 저장소에 복제해 재배포하지 않습니다. 설치하거나 갱신할 때 `external.json`에 지정한 커밋에서 가져옵니다.

## 새 기기에 같은 버전 설치

기존 기기에서 설치한 `chan-skills`의 커밋 SHA를 기록해 두세요. 새 기기에서는 아래 `<커밋 SHA>`를 그 40자리 값으로 바꿔 실행하세요.

```sh
npm install -g "github:holiday0726/chan-skills#<커밋 SHA>"
chan-skills install chan-humanizer
chan-skills install @document
```

기존 기기의 `chan-skills list`와 `chan-skills list --project`에서 확인한 다른 스킬도 같은 범위에 설치하세요. 직접 만든 원본과 개인 지침은 따로 옮기세요. 프로젝트별 연결은 새 기기의 프로젝트 폴더에서 다시 설정하세요.

## 참고

명령별 동작과 연결 경로는 [명령 계약](CONTRACT.md)에 정리했습니다. [skills-hub](https://github.com/smdeveloper7/skills-hub)의 설계를 참고했으며 코드는 독립적으로 구현했습니다.
