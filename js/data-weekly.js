/* 이번 주 업데이트: 매주 한 호씩, 최신 호를 맨 위에 추가. 만드는 순서와 기준은 tools/WEEKLY.md
   d 날짜 · t 제목 · s 소개 · trends [{ k 분류(컬러·자재·스타일·디자인·전시), t 제목, d 내용, use 써먹는 법, src [[이름, URL]…] }]
   ref 새 레퍼런스 id · more 호와 별도로 더한 레퍼런스 id(목록 앞에만 놓임, 선택) · boards 새 참고 무드보드 id · sites 새 사이트 이름(data-sites.js) · brands 새 브랜드 이름(data-brands.js) */
window.WEEKLY = [
  { d: "2026-12-24", t: "2027년은 초록에서 시작해요", s: "주요 브랜드의 올해의 컬러가 나왔어요. 회색이 물러난 자리에 초록과 흙빛, 짙은 나무가 들어오고, 1월에는 뮌헨과 프랑크푸르트에서 큰 자재 박람회가 열려요.",
    more: ["ad1017046","ad1148723","ad1183236","ad1029144","ad1034076","ad1029940","ad1188937","ad1031694","ad1184621","ad1186299","ad1041731","ad1030387","ad1148756","ad1181897","ad1186572","ad1035223","ad1188496","ad1031106","ad1185816","ad1032649","ad1042441","ad1040033","ad1023625","ad1023468","ad1038365","ad1153300","ad1025798","ad1153354","ad1181627","ad1013043","ad1029674","ad1022110","ad1037373","ad991066","ad1021289","ad1027902","ad1018223","ad1006132","ad1029222","ad1027412","ad1008937","ad1173883","ad1011005","ad1029480","ad1017296","ad1037162","ad1019988","ad985229","ad1034049","ad1032720","ad1188597","ad1031806","ad1030339","ad1186945","ad1031496","ad1029233","ad1149796","ad1149097","ad1040620","ad1190102","ad1026321","ad1034445","ad1189479","ad1020166","ad1187683","ad1187773","ad1182512","ad1092361","ad1185622","ad1188511","ad1148866","ad1189339","ad1188445","ad1029380","ad984380","ad1004543","ad1018537","ad987169","ad999251","ad963751","ad1024100","ad1035615","ad1016151","ad1016464","ad994562","ad979795","ad970165","ad977081","ad1187278","ad964198","ad977557","ad993024","ad1188141","ad1039270","ad981549","ad1023558","ad1031933","ad1031477","ad1029771","ad1029882","ad1187560"],
    trends: [
      { k: "컬러", t: "팬톤 2027 올해의 컬러, 아쿠아 스플래시", d: "12월 1일 발표된 14-4812 Aqua Splash는 맑은 청록색이에요. 몇 년간 이어진 흰색과 흙빛 뉴트럴에서 벗어난 선택이라는 평가가 많아요.", use: "욕실이나 주방 타일 한 면에 쓰고, 테라코타나 원목을 곁들여 차가움을 덜어 보세요.",
        src: [["Builder", "https://www.builderonline.com/design/consumer-trends/meet-aqua-splash-pantones-2027-color-of-the-year/"], ["Country & Town House", "https://www.countryandtownhouse.com/interiors/pantone-colour-of-the-year-2027/"]] },
      { k: "컬러", t: "페인트 브랜드가 나란히 고른 초록", d: "벤자민무어는 짙은 Webster Green, 셔윈윌리엄스는 노란 기가 도는 Celery, 듀럭스는 세이지 계열 Soulful Sage를 골랐어요.", use: "옅은 초록은 흰 벽 대신, 짙은 초록은 서재나 주방 가구에 어울려요.",
        src: [["Homes & Gardens", "https://www.homesandgardens.com/decor/paint/colors-of-the-year-2027"], ["Benjamin Moore", "https://www.benjaminmoore.com/en-us/press/benjamin-moore-announces-color-of-the-year-2027"]] },
      { k: "스타일", t: "옅은 북유럽 나무에서 월넛과 다크 오크로", d: "여러 2027년 전망이 짙은 나무, 질감 있는 벽, 은은한 금속 마감을 함께 꼽아요. 차가운 회색은 줄어드는 흐름이에요.", use: "바닥까지 어둡게 하기보다 가구나 벽 한 면만 짙은 나무로 바꾸는 편이 부담이 적어요.",
        src: [["Bontempi", "https://www.bontempi.it/en/interior-design-trends-2027-colours-materials-and-finishes-for-the-home/"], ["We and the Color", "https://weandthecolor.com/the-interior-design-trends-of-2027-point-to-green-walls-dark-wood-and-rooms-that-look-lived-in/213097"]] },
      { k: "자재", t: "재활용 마감재, 벽과 패널로", d: "미국 건축지 AN이 12월에 재활용 원료로 만든 마감재를 모아 소개했어요. 재활용 플라스틱 패널 Polygood처럼 색과 무늬 자체가 장식이 되는 제품이 눈에 띄어요.", use: "카운터 앞면이나 세면대 상판처럼 작은 면적에 포인트로 써 보세요.",
        src: [["The Architect's Newspaper", "https://www.archpaper.com/2026/12/recycled-materials/"], ["German Design Council", "https://www.german-design-council.de/en/design-perspectives/article-detail/new-materials-for-a-circular-economy"]] },
      { k: "전시", t: "BAU 2027, 뮌헨 1월 11–15일", d: "건축자재 박람회 BAU가 열려요. 주제 중 하나는 ‘내일의 원료는 이미 건물 안에 있을까’로, 재사용 자재를 크게 다뤄요.", use: "독일·오스트리아에서 자재를 고른다면 직접 만져 볼 좋은 기회예요.",
        src: [["BAU 주제", "https://bau-muenchen.com/en/supporting-program/key-themes/"], ["BAU 보도자료", "https://bau-muenchen.com/en/trade-fair/press/press-releases/detail/key-theme-material-and-resources-are-the-raw-materials-of-tomorrow-already-in-use.html"]] },
      { k: "전시", t: "하임텍스틸 2027, 프랑크푸르트 1월 12–15일", d: "밀라노의 Alcova와 만든 트렌드 주제는 ‘Home-Maxxing’이에요. 원단의 기능 정보를 무늬처럼 드러내는 방향과, 파트리시아 우르키올라의 새 소재 작업이 소개돼요.", use: "커튼과 러그를 바꿀 계획이라면 1월 발표 이후에 고르는 것도 방법이에요.",
        src: [["Heimtextil", "https://heimtextil.messefrankfurt.com/frankfurt/en/press/press-releases/heimtextil/heimtextil-2027-trends-home-maxxing.html"], ["COVER", "https://www.cover-magazine.com/2026/12/10/heimtextil-2027-preview-part-1-overview-and-trends-27-28/"]] },
    ],
    ref: ["ad1190111", "ad1189824", "ad1190184", "ad1187774", "ad1189403", "ad1188603", "ad1186877", "ad1187432", "ad1187695"],
    boards: ["ad1190111", "ad1189824", "ad1190184", "ad1187774", "ad1188603", "ad1186877", "ad1187432", "ad1187695"],
    sites: ["BAU Insights", "FRONT®", "Heimtextil", "COVER"], brands: [] },
];
