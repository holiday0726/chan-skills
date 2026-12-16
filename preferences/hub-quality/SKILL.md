---
name: hub-quality
description: "사용자가 @quality 또는 hub-quality 묶음을 선택할 때 사용한다. 디버깅과 결과 검증"
---

# 디버깅과 결과 검증

오류를 재현하고 원인을 좁힌다. 변경 후 같은 조건으로 다시 실행해 증거를 남긴다. 리뷰 요청과 피드백 처리를 구분한다.

문체를 다듬을 때는 chan-humanizer만 사용한다.

## 구성

기본 후보 — systematic-debugging verification-before-completion
선택 후보 — requesting-code-review receiving-code-review verification-loop review-agent-output

요청에 필요한 스킬의 지침과 [선행 조건](../../references/dependencies.json)을 확인한다. 부속 파일은 해당 스킬 폴더에서 찾는다. 실행에 필요한 도구나 권한이 없으면 영향을 받는 단계를 알린다.
