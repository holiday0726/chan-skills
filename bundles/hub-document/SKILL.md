---
name: hub-document
description: "사용자가 @document 또는 hub-document 묶음을 선택할 때 사용한다. 문서 작성과 Office 파일 검수"
---

# 문서 작성과 Office 파일 검수

문서를 작성하거나 문장을 교정할 때는 반드시 chan-humanizer를 사용한다. 원문의 뜻과 수치, 고유명사를 보존한다. 텍스트만 요청하면 교정한 본문을 제공한다.

Office 파일은 officecli로 작성·수정하고 표, 줄바꿈, 페이지 경계와 편집 가능 여부를 검수한다. 시스템 구성도와 흐름도는 archify, 물리 구조도는 anatomy, 업무 도표는 diagram-design을 사용한다.

이미지, 도식, 삽화와 웹 디자인은 작업 전에 `chan-skills show @document`에 표시된 시각 디자인 기준을 읽는다. 생성 지시와 작업 인계에 같은 기준을 반영하고 최종 출력에서 35개 항목을 검수한다.

## 구성

기본 후보 — chan-humanizer
선택 후보 — officecli kami eli5 archify anatomy diagram-design

`chan-skills show @document`에서 필요한 스킬과 선행 조건을 확인한다. 요청에 해당하는 지침만 읽고 부속 파일은 해당 스킬 폴더에서 찾는다. 실행 전 도구와 계정 권한을 확인한다. 선행 조건이 빠졌다면 해당 단계와 영향을 알린다.
