# Atelier — 인테리어 스터디

인테리어 스타일링 중에 바로 찾아보고 영감을 얻기 위한 정보 앱. 인테리어·건축·미술 양식 피드, 실제 제품과 브랜드, 실제 도면과 그 집의 실내 사진, 디자이너의 작품과 영상을 한곳에 모은 정적 웹앱(PWA). 앱 뼈대(피드 · 시트 · 저장 · 설정)는 [Kiosk](https://github.com/bmarci99/kiosk)를 따릅니다.

- 빌드 없음. `index.html`을 열거나 GitHub Pages로 배포 (`.github/workflows/deploy.yml`).
- 사진·도면은 Wikimedia Commons(자유 라이선스)에서 링크. 일부 제품 이미지는 브랜드 공식 페이지의 대표 이미지(og:image)를 링크합니다.
- 영상은 YouTube 임베드(youtube-nocookie). 채널 피드는 배포 워크플로가 6시간마다 다시 만듭니다.

## 화면

| 탭 | 라우트 | 내용 |
|---|---|---|
| 피드 | `#/`, `#/feed/int|a|g` | 인테리어 스타일 + 건축 양식 + 미술 사조, 오늘의 디자이너 · 제품 · 도면 · 영상 |
| 제품 | `#/shop`, `#/shop/<cat>[/KR|DE|AT]`, `#/p/<id>`, `#/brand/<name>` | 가구 · 조명 · 오브제 · 몰딩 · 타일 · 벽지 · 바닥재 · 욕실 · 주방 · 하드웨어 |
| 레퍼런스 | `#/ref[/<type>/<size>]`, `#/project/<id>` | 도면 + 실내 사진 + 면적(㎡/평) · 위치 · 설계자 · 쓰인 제품 |
| 무드보드 | `#/mood[/ref/<분류>]`, `#/mood/mine`, `#/mood/<id>` | 참고 무드보드(실제 공간의 재료·컬러 보드 + 완성 사진) · 내 무드보드 · 편집기 |
| 이번 주 업데이트 | `#/weekly[/<날짜>]` | 트렌드 · 새 레퍼런스 · 새 참고 무드보드 · 새 자재와 사이트. 피드·레퍼런스·무드보드 위쪽에서 연결 |
| 라이브러리 | `#/library` 외 | 스타일 사전, 건축 · 미술 양식, 디자이너, 영상, 역사, 공간, 색채, 재료, 시공 디테일, 설비, 계산기, 브랜드, 답사, 용어집, 저장함, 설정, 검색 |

## 파일

- `js/core.js` 공통 도우미 · 이미지 · 라우터 · 시트 · 라이트박스 → `js/model.js` 데이터 연결 → `js/p-*.js` 화면 → `js/boot.js` 이벤트
- 콘텐츠: `js/data-*.js`(인테리어), `js/data-products.js`, `js/data-projects.js`, `js/data-designers.js`, `js/refs*.js`(레퍼런스 갤러리), `js/covers.js`(피드 표지 수동 선정)
- 형제 앱 데이터: `node tools/bundle-siblings.js` → `js/x-moves.js`(../Bauwerk 건축, ../Galerie 미술), `js/x-refs-a.js` · `js/x-refs-g.js`(지연 로딩)
- 영상 피드: `tools/channels.json` → `node tools/fetch-videos.js` → `data/videos.json`
- 최근 레퍼런스: `node tools/fetch-more.js`(후보 수집) → `tools/recent-text.json`(글) → `node tools/build-recent.js` → `js/data-recent.js`. `mat`이 있는 프로젝트는 `python3 tools/build-boards.py <캐시 폴더>` → `js/data-boards.js`(참고 무드보드)
- 무드보드 재질 샘플: `python tools/build-textures.py <캐시 폴더>` → `data/tx/*.jpg` + `js/data-textures.js` (Poly Haven · ambientCG의 CC0 표면 스캔을 Blender로 렌더링. `bpy` 필요, 설치법은 파일 맨 위). 콜라주 조각은 `tools/build-cutouts.py` → `data/cut/*.webp` + `js/data-cutouts.js`
- 주간 업데이트: 매주 자동으로 진행. 절차는 `tools/WEEKLY.md`, 내용은 `js/data-weekly.js`, 검사는 `node tools/check-site.js`
- 이미지 수집: `node tools/fetch-images.js <refs.txt> <out.js> --nopeople`, 썸네일 미리 생성: `node tools/warm-thumbs.js <refs.js…>`

## 무드보드 → 인테리어 이미지 (로컬 오픈소스 모델)

`#/mood`에서 제품·마감재·컬러·실제 공간 사진으로 보드를 만들고, `#/render`에서 도면과 함께 이미지를 만듭니다. 생성은 이 노트북의 GPU에서만 돌아가요(무료, 이미지가 외부로 나가지 않음).

- 모델: Stable Diffusion XL base 1.0 · ControlNet canny SDXL small(도면 선 따라가기) · IP-Adapter Plus SDXL(무드보드 분위기) · SDXL VAE fp16 fix. 모두 오픈소스.
- 처음 한 번: `tools/render-server/start.bat` 실행 → 가상환경 만들고 패키지 설치(시스템의 CUDA PyTorch 재사용). 모델(약 11 GB)은 `python tools/render-server/fetch_models.py`로 미리 받거나 첫 생성 때 자동으로 받아요.
- 이후: `start.bat`만 켜 두면 사이트(GitHub Pages든 로컬 파일이든)가 `http://127.0.0.1:7861`에 붙어요.
- 평면 렌더: 도면에서 글자·치수선·도면 테두리를 지우고 벽·개구부 선만 남겨(ControlNet) 위에서 본 3D 이미지로. 방 이미지: 도면은 방 종류·비율 참고, 무드보드 분위기로 눈높이 사진.
- RTX 4070 Laptop(8 GB) 기준: 첫 장 약 40초(모델 로딩 포함), 이후 15–40초.
