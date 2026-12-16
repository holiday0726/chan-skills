# 일반 그룹의 스킬 목록

일반 그룹 16개의 기본·선택 후보는 중복을 빼면 106개다. 그룹별 후보와 선택 기준은 [묶음 지침](../preferences/), 실행에 필요한 스킬과 호출 조건은 [그룹 설정](../groups/)에서 확인한다. 프로젝트 전용 묶음은 집계에서 제외했다.

| 공급 방식 | 수 | 준비 방법 |
| --- | ---: | --- |
| GitHub 원본 | 18 | [외부 목록](../external.json)의 고정 커밋에서 지정한 폴더만 가져온다. |
| 저장소 지침 | 1 | [직접 작성한 지침](../preferences/git-message/SKILL.md)을 사용한다. |
| 설치 도구 관리 | 10 | 도구가 배포하는 스킬과 실행 환경을 함께 설치한다. |
| 기본 제공 | 4 | Codex의 시스템 스킬을 확인한다. |
| 플러그인 및 연결 앱 | 73 | 플러그인을 설치하거나 앱을 연결한 뒤 세션에서 스킬을 사용할 수 있는지 확인한다. |
| 제공처 미확인 | 0 | 106개 모두 제공처를 확인했다. |
| **합계** | **106** | 같은 스킬을 여러 그룹에서 사용해도 한 번만 센다. |

## GitHub 원본

링크는 설치할 커밋의 디렉터리를 가리킨다. 기존 11개는 저장소·경로·커밋을 유지했다.

| 스킬 | 참조 그룹 | 고정 원본 | 구분 |
| --- | --- | --- | --- |
| `chan-humanizer` | `document`, `knowledge` | [holiday0726/chan-humanizer/skills/chan-humanizer](https://github.com/holiday0726/chan-humanizer/tree/2b78faab3b4d9d9e3bddaf6796f1d05d8e64fffa/skills/chan-humanizer) | 유지 |
| `scene-video` | `scene-video` | [holiday0726/scene-video (루트)](https://github.com/holiday0726/scene-video/tree/3529eaf127680232a7a1408bd9265bf33b5bf61b) | 유지 |
| `officecli` | `document`, `scene-video` | [iOfficeAI/OfficeCLI/skills/officecli](https://github.com/iOfficeAI/OfficeCLI/tree/b7f745c47e596795ca699e083dc23a43eed23c88/skills/officecli) | 유지 |
| `archify` | `document`, `visualization`, `web-design` | [tt-a1i/archify/archify](https://github.com/tt-a1i/archify/tree/694919b8b402137380e97b4f65f0f9ae244cf622/archify) | 유지 |
| `hyperframes` | `hyperframes` | [heygen-com/hyperframes/skills/hyperframes](https://github.com/heygen-com/hyperframes/tree/5cbd5ef030284ca0bcb43fbf746e8427b165b994/skills/hyperframes) | 유지 |
| `hyperframes-cli` | `hyperframes` | [heygen-com/hyperframes/skills/hyperframes-cli](https://github.com/heygen-com/hyperframes/tree/5cbd5ef030284ca0bcb43fbf746e8427b165b994/skills/hyperframes-cli) | 유지 |
| `hyperframes-registry` | `hyperframes` | [heygen-com/hyperframes/skills/hyperframes-registry](https://github.com/heygen-com/hyperframes/tree/5cbd5ef030284ca0bcb43fbf746e8427b165b994/skills/hyperframes-registry) | 유지 |
| `media-use` | `hyperframes` | [heygen-com/hyperframes/skills/media-use](https://github.com/heygen-com/hyperframes/tree/5cbd5ef030284ca0bcb43fbf746e8427b165b994/skills/media-use) | 유지 |
| `anatomy` | `document`, `visualization`, `web-design` | [wheresryan22/anatomy (루트)](https://github.com/wheresryan22/anatomy/tree/0e3ace91cae8249a0fe700aa0b6571087a6ebfee) | 유지 |
| `find-skills` | `skill-tools` | [vercel-labs/skills/skills/find-skills](https://github.com/vercel-labs/skills/tree/589a5553fa12fdb489a2b551c3a289f4db7ad4c4/skills/find-skills) | 유지 |
| `hallmark` | `web-design` | [nutlope/hallmark/skills/hallmark](https://github.com/nutlope/hallmark/tree/04977e15f3dfd6ee4b74c887dac3eb52665d6c92/skills/hallmark) | 유지 |
| `orchestration` | `agent-team` | [stablyai/orca/skills/orchestration](https://github.com/stablyai/orca/tree/12d744f2531e74f1d609e8259fcc58087ba6657c/skills/orchestration) | 추가 |
| `design-taste-frontend` | `web-design` | [Leonxlnx/taste-skill/skills/taste-skill](https://github.com/Leonxlnx/taste-skill/tree/12af471f627f866411b4bd785b19646d3672784c/skills/taste-skill) | 추가 |
| `slideshow` | `hyperframes` | [heygen-com/hyperframes/skills/slideshow](https://github.com/heygen-com/hyperframes/tree/5cbd5ef030284ca0bcb43fbf746e8427b165b994/skills/slideshow) | 추가 |
| `figma` | `hyperframes` | [heygen-com/hyperframes/skills/figma](https://github.com/heygen-com/hyperframes/tree/5cbd5ef030284ca0bcb43fbf746e8427b165b994/skills/figma) | 추가 |
| `remotion-to-hyperframes` | `hyperframes` | [heygen-com/hyperframes/skills/remotion-to-hyperframes](https://github.com/heygen-com/hyperframes/tree/5cbd5ef030284ca0bcb43fbf746e8427b165b994/skills/remotion-to-hyperframes) | 추가 |
| `eli5` | `document`, `knowledge`, `thinking` | [DreambigOu/ELI5/skills/eli5](https://github.com/DreambigOu/ELI5/tree/591c8590fb71174db8229a0d3a0e728eabc99fe2/skills/eli5) | 추가 |
| `kami` | `document`, `web-design` | [tw93/Kami/skills/kami](https://github.com/tw93/Kami/tree/e2e167c17a0646d49504cb030e044bc6cf659cb0/skills/kami) | 추가 |

- `orchestration`은 설치 기록의 폴더 해시와 Git 트리가 일치한다. `eli5`도 설치본과 동일한 트리다. `design-taste-frontend`는 원본 파일 39개가 설치본과 일치하며 실행 중 생성된 개인 설정은 제외했다.
- `kami`의 기존 설치 기록은 약 79MB의 저장소 루트를 가리킨다. 새 커밋에서 분리된 약 1.5MiB의 `skills/kami`만 사용한다.
- `slideshow`, `figma`, `remotion-to-hyperframes`는 기존 HyperFrames 커밋에 독립된 스킬 폴더가 있다. 아래 표의 나머지 영상 후보는 플러그인에서 확인한다.
- OfficeCLI, `orca-ide`, 영상 렌더러 등은 별도로 준비한다. [선행 조건](dependencies.json)에서 스킬별 도구와 연결 요건을 확인한다.

## 별도 설치와 환경별 제공 항목

참조 그룹에는 해당 행의 스킬을 하나 이상 쓰는 그룹을 표시했다. 버전 번호는 설치본에서 확인한 값이다. 사용할 수 있는 스킬은 플러그인과 앱의 버전, 계정 권한에 따라 달라질 수 있다.

| 구분 | 설치 또는 확인 대상 | 스킬 | 참조 그룹 |
| --- | --- | --- | --- |
| 저장소 지침 | 직접 관리 | `git-message` | `development` |
| 설치 도구 | codebase-memory-mcp 설치 시 스킬과 인덱스 구성 | `codebase-memory` | `development` |
| 설치 도구 | OpenRig 설치·갱신으로 관리 | `openrig-skills`, `rigs`, `refocusing` | `agent-ops`, `agent-team`, `thinking` |
| 설치 도구 | Paseo 설치 후 CLI 또는 MCP 연결. 자문·검토·인계에는 프로필도 필요 | `paseo`, `paseo-help`, `paseo-plugin`, `paseo-advisor`, `paseo-committee`, `paseo-handoff` | `agent-ops`, `agent-team` |
| 기본 제공 | Codex 시스템 스킬 | `imagegen`, `openai-docs`, `skill-creator`, `skill-installer` | `creative`, `openai-dev`, `skill-tools`, `web-design` |
| 플러그인 | LaneKeeper | `lanekeeper:setup`, `lanekeeper:update` | `agent-ops` |
| 플러그인 | Superpowers | `brainstorming`, `writing-plans`, `using-git-worktrees`, `executing-plans`, `test-driven-development`, `finishing-a-development-branch`, `systematic-debugging`, `verification-before-completion`, `requesting-code-review`, `receiving-code-review`, `dispatching-parallel-agents`, `subagent-driven-development`, `writing-skills`, `using-superpowers`, `diagnosing-superpowers` | `agent-team`, `development`, `quality`, `skill-tools`, `thinking` |
| 플러그인 | Ponytail | `ponytail`, `ponytail-review`, `ponytail-audit`, `ponytail-gain`, `ponytail-debt`, `ponytail-help` | `simplify` |
| 플러그인 | Frontend Design. Claude Design 연결은 별도로 확인 | `frontend-design` | `web-design` |
| 플러그인 | HyperFrames의 제작·편집 지원 기능 | `hyperframes-core`, `hyperframes-creative`, `hyperframes-animation`, `hyperframes-keyframes`, `hyperframes-studio`, `motion-graphics`, `hyperframes-audio`, `embedded-captions` | `hyperframes` |
| 플러그인 | HyperFrames의 영상 유형별 기능 | `general-video`, `product-launch-video`, `faceless-explainer`, `music-to-video`, `talking-head-recut`, `pr-to-video` | `hyperframes` |
| 플러그인 | Claude · `agents-observe` 0.9.12 | `observe` | `agent-ops` |
| 플러그인 | Claude · `addy-skills` 1.1.1 | `agent-oversight` | `agent-team` |
| 플러그인 | Claude · `addy-skills` 1.1.1 | `verification-loop`, `review-agent-output` | `quality` |
| 플러그인 | Claude · `addy-skills` 1.1.1 | `clarify-intent-before-work`, `decision-support`, `rebuild-understanding`, `capture-misses` | `thinking` |
| 플러그인 | Claude · `diagram-design` 2.6.99 | `diagram-design` | `document`, `visualization` |
| 플러그인 | Codex · `visualize` 1.1.0 (`openai-curated-remote`) | `visualize` | `visualization` |
| 앱·플러그인 | Canva 연결 | `canva-apply-brand`, `canva-instagram-post`, `canva-social-media-campaign`, `canva-thumbnail-maker` | `creative` |
| 앱·플러그인 | 영상 분석 및 Sites 기능 | `video-understanding`, `sites`, `sites-remix` | `creative`, `web-design` |
| 앱·플러그인 | ChatGPT Space의 문서·공간 권한 확인 | `write-page`, `maintain-space`, `organize-space`, `page-comments` | `knowledge` |
| 앱·플러그인 | 예약 작업 및 플러그인 관리 기능 | `manage-schedules`, `plugin-management` | `knowledge`, `skill-tools` |
| 앱·플러그인 | OpenAI 개발 도구와 플랫폼 연결 | `agents`, `openai-computer-use`, `openai-api-migration`, `openai-api-troubleshooting`, `openai-platform-api-key`, `openai-developers:setup` | `openai-dev` |
| 앱·플러그인 | 보안 점검 서비스와 대상 프로젝트 권한 확인 | `codex-security-cloud`, `security-diff-scan`, `assess-patch-risk`, `resolve-dependency-alert`, `verify-fix`, `define-security-policy` | `security` |

## 검증 기록

2026-12-16에 기준 커밋 `2106770`의 16개 묶음과 현재 후보 목록을 대조했다. 그룹 기본 설정을 유지하면서 `document`, `visualization`, `web-design`에 사용자 지침을 병합했다. 세 그룹 모두 [공통 시각 디자인 지침](visual-design.md)을 참조한다.

외부 스킬 18개의 GitHub 커밋 12개와 각 경로의 `SKILL.md`에 선언된 이름을 확인했다. Git 트리의 파일 모드와 상대 경로, 크기를 검사하고 디렉터리 242개의 트리 해시를 다시 계산해 원본과 대조했다. 경로 이탈, 심볼릭 링크, 서브모듈은 없었다.

Claude 플러그인 3개와 Codex 플러그인 1개의 설치 정보와 스킬 파일을 대조해 10개의 제공처를 확인했다. 저장소의 데이터 검증 테스트 6개가 통과했다. 외부 스킬과 설치 도구는 실행하지 않았다.
