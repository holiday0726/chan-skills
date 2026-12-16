---
name: hub-skill-tools
description: "사용자가 @skill-tools 또는 hub-skill-tools 묶음을 선택할 때 사용한다. 스킬 탐색과 관리"
---

# 스킬 탐색과 관리

기존 목록을 검색하고 출처와 의존성을 확인한다. 신규 제작이나 설치 후 독립 호출과 묶음 호출을 따로 검증한다.

## 구성

기본 후보 — 없음
선택 후보 — find-skills skill-creator skill-installer writing-skills using-superpowers diagnosing-superpowers plugin-management

`chan-skills show @skill-tools`에서 필요한 스킬과 선행 조건을 확인한다. 요청에 해당하는 지침만 읽고 부속 파일은 해당 스킬 폴더에서 찾는다. 실행 전 도구와 계정 권한을 확인한다. 선행 조건이 빠졌다면 해당 단계와 영향을 알린다.
