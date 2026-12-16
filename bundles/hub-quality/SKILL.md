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

`chan-skills show @quality`에서 필요한 스킬과 선행 조건을 확인한다. 요청에 해당하는 지침만 읽고 부속 파일은 해당 스킬 폴더에서 찾는다. 실행 전 도구와 계정 권한을 확인한다. 선행 조건이 빠졌다면 해당 단계와 영향을 알린다.
