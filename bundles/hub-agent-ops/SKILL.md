---
name: hub-agent-ops
description: "사용자가 @agent-ops 또는 hub-agent-ops 묶음을 선택할 때 사용한다. 세션 관리 및 모니터링"
---

# 세션 관리 및 모니터링

대상 호스트와 세션을 확인한다. 상태 조회부터 시작하고 설정 변경은 요청 범위 안에서만 수행한다. 프로젝트별 업데이트 제한을 확인한다.

## 구성

기본 후보 — 없음
선택 후보 — paseo paseo-help paseo-plugin openrig-skills observe lanekeeper:setup lanekeeper:update

`chan-skills show @agent-ops`에서 필요한 스킬과 선행 조건을 확인한다. 요청에 해당하는 지침만 읽고 부속 파일은 해당 스킬 폴더에서 찾는다. 실행 전 도구와 계정 권한을 확인한다. 선행 조건이 빠졌다면 해당 단계와 영향을 알린다.
