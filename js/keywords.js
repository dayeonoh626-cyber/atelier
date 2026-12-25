/* Atelier — 레퍼런스 키워드와 검색
   Every reference gets keywords worked out from its own text, materials, style, year and country,
   plus the hand-written "kw" list in tools/recent-text.json. [keyword, group, pattern in the Korean text, other words that also find it] */
"use strict";
const KW_COUNTRY = { KR: "한국 south korea", JP: "일본 japan", CN: "중국 china", TW: "대만 taiwan", TH: "태국 thailand", ID: "인도네시아 indonesia", IN: "인도 india", PH: "필리핀 philippines", US: "미국 usa america", CA: "캐나다 canada", MX: "멕시코 mexico", BR: "브라질 brazil", AR: "아르헨티나 argentina", AU: "호주 australia", GB: "영국 uk england", FR: "프랑스 france", DE: "독일 germany", AT: "오스트리아 austria", CH: "스위스 switzerland", IT: "이탈리아 italy", ES: "스페인 spain", PT: "포르투갈 portugal", NL: "네덜란드 netherlands holland", BE: "벨기에 belgium", DK: "덴마크 denmark", SE: "스웨덴 sweden", NO: "노르웨이 norway", FI: "핀란드 finland", PL: "폴란드 poland", UA: "우크라이나 ukraine", CZ: "체코 czechia", GR: "그리스 greece", GE: "조지아 georgia", SA: "사우디아라비아 saudi arabia", AE: "아랍에미리트 두바이 uae" };
const KW_RULES = [
  ["웜 미니멀", "무드", /웜 미니멀/, "warm minimal 따뜻한 미니멀"],
  ["톤온톤", "무드", /톤온톤|비슷한 (크림|베이지)색|같은 (크림|베이지)색/, "tone on tone 모노톤"],
  ["다크 무드", "무드", /다크 무드|어두운 벽|검은 벽/, "dark moody 어두운"],
  ["컬러 드렌칭", "무드", /컬러 드렌칭|한 색으로 (모두 칠|벽부터|벽과)|벽·천장·바닥을 한 색/, "color drenching 한 색 전체 칠"],
  ["포인트 컬러", "무드", /포인트 컬러|포인트를|색 하나|한 가지만 강하게/, "accent color 포인트 벽"],
  ["파스텔", "무드", /파스텔|연보라|옅은 (색|분홍|초록)/, "pastel"],
  ["레트로", "무드", /레트로|70년대풍|빈티지/, "retro vintage 빈티지"],
  ["짙은 우드", "무드", /짙은 (나무|목재|원목|우드|목가구)|월넛|호두/, "dark wood walnut 월넛 다크우드"],
  ["밝은 우드", "무드", /밝은 (나무|목재|원목|합판)|옅은 나무|오크/, "light wood oak 오크 화이트우드"],
  ["곡선·아치", "요소", /곡선|아치|둥글|둥근|휘어|휜|원형/, "curve arch 라운드 곡면"],
  ["오픈 키친", "요소", /오픈 키친|아일랜드|주방을 (열|터)|주방 벽을 (열|터|없)|닫힌 주방/, "open kitchen island 아일랜드 주방"],
  ["붙박이 벤치", "요소", /붙박이 (벤치|소파|의자)|벤치를 붙|긴 벤치/, "built in bench 윈도우 시트"],
  ["책장·선반", "요소", /책장|선반|서가/, "bookshelf shelf 수납 서재"],
  ["커튼", "요소", /커튼|드리운 천/, "curtain drape 패브릭"],
  ["조명", "요소", /조명|펜던트|천장등|큰 등|갓등|종이등|네온/, "lighting lamp pendant 등"],
  ["천창·자연광", "요소", /천창|자연광|햇빛|낮빛|빛을 (들|내|떨)/, "skylight daylight 채광"],
  ["계단", "요소", /계단/, "stairs staircase"],
  ["벽난로", "요소", /벽난로|화덕/, "fireplace"],
  ["미닫이·칸막이", "요소", /미닫이|칸막이|접이|장지|병풍|격자/, "sliding door partition 파티션 중문"],
  ["플랜테리어", "요소", /플랜테리어|식물|화분|야자|정원/, "planterior plants green 실내 식물"],
  ["네온", "요소", /네온/, "neon"],
  ["나무", "재료", /나무|목재|원목|합판|마루|오크|월넛/, "wood timber 우드"],
  ["합판", "재료", /합판/, "plywood 자작"],
  ["콘크리트", "재료", /콘크리트/, "concrete 노출 콘크리트"],
  ["타일", "재료", /타일/, "tile"],
  ["테라코타", "재료", /테라코타|흙벽돌/, "terracotta"],
  ["벽돌", "재료", /벽돌/, "brick"],
  ["대리석", "재료", /대리석/, "marble"],
  ["자연석", "재료", /자연석|돌벽|석재|바위|돌로|돌집|돌담|돌덩이/, "stone 스톤"],
  ["미장·회벽", "재료", /미장|회벽|흙벽/, "plaster microcement limewash 마이크로시멘트 라임워시"],
  ["금속", "재료", /금속|스테인리스|스틸|알루미늄|철제|구리|은빛|크롬/, "metal steel stainless 스텐"],
  ["유리블록", "재료", /유리블록/, "glass block 글라스 블록"],
  ["반투명 유리·골판", "재료", /반투명|흐린 유리|물결 유리|골판|유리 골/, "fluted reeded frosted glass 모루유리 폴리카보네이트"],
  ["라탄·짚", "재료", /라탄|등나무|짚/, "rattan wicker 위커"],
  ["가죽", "재료", /가죽/, "leather"],
  ["다다미·한지", "재료", /다다미|한지|창호/, "tatami washi paper"],
  ["화이트", "색", /흰|하얀|순백|화이트/, "white 흰색"],
  ["베이지·크림", "색", /베이지|크림/, "beige cream"],
  ["그레이", "색", /회색|잿빛/, "gray grey 회색"],
  ["블랙", "색", /검은|검게|검정|먹색/, "black 검은색"],
  ["블루", "색", /파란|파랑|파랗|남색|하늘색|하늘빛|푸른|청록/, "blue navy 네이비 하늘색"],
  ["그린", "색", /초록|녹색|세이지|올리브|민트|연두|옥색/, "green sage mint 녹색"],
  ["레드·와인", "색", /빨간|빨강|빨갛|붉은|붉게|와인색|버건디|자주/, "red burgundy 버건디 빨간색"],
  ["옐로·오렌지", "색", /노란|노랑|노랗|주황|머스터드|황토/, "yellow orange mustard 노란색 주황색"],
  ["핑크", "색", /분홍|핑크|산호|살구/, "pink coral 코랄"],
  ["로프트·복층", "공간", /로프트|복층|중간층|다락/, "loft mezzanine duplex"],
  ["리노베이션", "공간", /리노베이션|고친|고쳐|고쳤|바꾼|바꿨|되살린|되살렸|전환|개조/, "renovation remodel 리모델링"],
  ["상가·공장 전환", "공간", /상가 전환|작업실 전환|산업유산|옛 (공장|창고)|공장이던|창고였|상가를|작업장을/, "adaptive reuse conversion 공장 개조 창고 개조"],
  ["노출 구조", "공간", /노출 구조|드러난|드러낸|드러내|노출 콘크리트/, "exposed beams structure 노출 천장"],
  ["지속 가능", "공간", /지속 가능|재활용|업사이클|친환경|다시 쓴/, "sustainable upcycling 친환경 재활용"],
  ["수공예", "공간", /수공예|손으로|장인|엮은|도자기/, "craft handmade 핸드메이드"],
  ["작은 가게", "공간", /작은 가게/, "small shop 소형 매장"],
];
const KW_ALIAS = Object.fromEntries(KW_RULES.map(r => [r[0], r[3]]));
Object.assign(KW_ALIAS, { "해외 트렌드": "trend trendy overseas 요즘 트렌디 해외 사례 최신", "작은 집": "small apartment tiny 소형 20평 원룸" });
const nfc = s => norm(s).normalize("NFC").replace(/\s+/g, " ").trim(), tight = s => s.replace(/[\s·]/g, "");
const MAT_OF = Object.fromEntries((window.BOARDS || []).map(b => [b.p, b.m]));
for (const j of PROJECTS_) {
  // what the space has, not what the tip says to avoid
  const text = [j.type, j.t, ...(j.pts || []), ...(MAT_OF[j.id] || []), ...(j.kw || [])].join(" / "), y = +String(j.y).slice(0, 4);
  const auto = KW_RULES.filter(r => r[2].test(text)).map(r => r[0]), own = j.kw || [];
  if (j.cc && j.cc !== "KR" && y >= 2024) auto.unshift("해외 트렌드");
  if (j.kind === "주거" && j.area && j.area <= 66) auto.push("작은 집");
  if (j.kind === "상업" && j.area && j.area <= 66 && !auto.includes("작은 가게")) auto.push("작은 가게");
  j.tags = [...new Set([...own, ...auto])];
  const styles = (j.st || []).map(id => { const s = STYLES.find(x => x.id === id); return s ? `${s.n} ${s.en || ""}` : ""; });
  j.find = nfc([j.n, j.en, j.d, j.loc, KW_COUNTRY[j.cc], j.y, j.kind, text, ...styles, ...j.tags.map(k => `${k} ${KW_ALIAS[k] || ""}`)].join(" "));
  j.findT = tight(j.find);
}
const kwCount = k => PROJECTS_.filter(j => j.tags.includes(k)).length;
const KW_TOP = ["해외 트렌드", ...KW_RULES.filter(r => ["무드", "요소", "공간"].includes(r[1])).map(r => r[0]), "작은 집"].filter(k => kwCount(k) > 2);
// a keyword picked as is → exactly the places tagged with it; anything else → free text, all words must appear
const refMatch = q => { const f = nfc(q); if (!f) return () => true;
  if (KW_ALIAS[q.trim()]) return j => j.tags.includes(q.trim());
  const ws = f.split(" "), t = tight(f); return j => ws.every(w => j.find.includes(w)) || j.findT.includes(t); };
