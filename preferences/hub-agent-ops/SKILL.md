---
name: hub-agent-ops
description: "사용자가 @agent-ops 또는 hub-agent-ops 묶음을 선택할 때 사용한다. 세션 관리 및 모니터링"
---

# 세션 관리 및 모니터링

대상 호스트와 세션을 확인한다. 상태 조회부터 시작하고 설정 변경은 요청 범위 안에서만 수행한다. 프로젝트별 업데이트 제한을 확인한다.

## 구성

기본 후보 — 없음
선택 후보 — paseo paseo-help paseo-plugin openrig-skills observe lanekeeper:setup lanekeeper:update

요청에 필요한 스킬의 지침과 [선행 조건](../../references/dependencies.json)을 확인한다. 부속 파일은 해당 스킬 폴더에서 찾는다. 실행에 필요한 도구나 권한이 없으면 영향을 받는 단계를 알린다.
