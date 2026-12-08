# Atelier — 인테리어 스터디

인테리어·건축·미술 양식을 매일 섞어 보여주는 피드, 실제 제품과 브랜드, 실제 도면과 그 집의 실내 사진, 디자이너의 작품과 영상을 한곳에 모은 정적 웹앱(PWA). 앱 뼈대(피드 · 릴 · 시트 · 저장 · 설정)는 [Kiosk](https://github.com/bmarci99/kiosk)를 따릅니다.

- 빌드 없음. `index.html`을 열거나 GitHub Pages로 배포 (`.github/workflows/deploy.yml`).
- 사진·도면은 Wikimedia Commons(자유 라이선스)에서 링크. 일부 제품 이미지는 브랜드 공식 페이지의 대표 이미지(og:image)를 링크합니다.
- 영상은 YouTube 임베드(youtube-nocookie). 채널 피드는 배포 워크플로가 6시간마다 다시 만듭니다.

## 화면

| 탭 | 라우트 | 내용 |
|---|---|---|
| 피드 | `#/`, `#/feed/int|a|g` | 인테리어 스타일 + 건축 양식 + 미술 사조, 오늘의 디자이너 · 제품 · 도면 · 영상 |
| 제품 | `#/shop`, `#/shop/<cat>[/KR|DE|AT]`, `#/p/<id>`, `#/brand/<name>` | 가구 · 조명 · 오브제 · 몰딩 · 타일 · 벽지 · 바닥재 · 욕실 · 주방 · 하드웨어 |
| 레퍼런스 | `#/ref[/<type>/<size>]`, `#/project/<id>` | 도면 + 실내 사진 + 면적(㎡/평) · 위치 · 설계자 · 쓰인 제품 |
| 릴 | `#/reel[/work|move|plan|prod|vid]` | 작품 · 양식 · 도면 · 제품 · 영상을 풀스크린으로 넘겨보기 |
| 라이브러리 | `#/library` 외 | 스타일 사전, 건축 · 미술 양식, 디자이너, 영상, 역사, 공간, 색채, 재료, 시공 디테일, 설비, 계산기, 브랜드, 답사, 용어집, 저장함, 설정, 검색 |

## 파일

- `js/core.js` 공통 도우미 · 이미지 · 라우터 · 시트 · 라이트박스 → `js/model.js` 데이터 연결 → `js/p-*.js` 화면 → `js/boot.js` 이벤트
- 콘텐츠: `js/data-*.js`(인테리어), `js/data-products.js`, `js/data-projects.js`, `js/data-designers.js`, `js/refs*.js`(레퍼런스 갤러리), `js/covers.js`(피드 표지 수동 선정)
- 형제 앱 데이터: `node tools/bundle-siblings.js` → `js/x-moves.js`(../Bauwerk 건축, ../Galerie 미술), `js/x-refs-a.js` · `js/x-refs-g.js`(지연 로딩)
- 영상 피드: `tools/channels.json` → `node tools/fetch-videos.js` → `data/videos.json`
- 이미지 수집: `node tools/fetch-images.js <refs.txt> <out.js> --nopeople`, 썸네일 미리 생성: `node tools/warm-thumbs.js <refs.js…>`
