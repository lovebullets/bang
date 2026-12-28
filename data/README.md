# data/ (암호화됨 · 이 README 만 평문)

## posts.json — 글 목록
```json
{
 "boards": [ { "id": "memory", "name": "기억", "cats": { "daily": "DAILY", "event": "EVENT", "au": "AU" } }, … ],
 "posts": [ {
   "id": "memory/260117",          // 게시판/아이디 (주소: #p=memory/260117)
   "board": "memory",              // boards 의 id
   "category": "daily",            // (선택) boards[].cats 의 키
   "tags": ["OOC"],                // (선택)
   "title": "제목",
   "summary": "목록에 보일 한두 줄",  // (선택)
   "date": "2026-01-17",           // YYYY-MM-DD (목록은 최신순)
   "img": "data/images/….jpg",     // (선택) 목록 썸네일
   "img_pos": [50, 33, 1],         // (선택) 썸네일 가로% 세로% 확대
   "au": "안드로이드",              // (선택) AU 설정
   "chars": { "민트": { "name": "하시온", "img": "프사 주소" }, "핑크": { … }, "방송": { "img": "…" } },   // (선택) 대사 이름표 → 이름 · 프사 (프사 있으면 말풍선)
   "view": { "ds": "b1" },          // (선택) 이 글만 보기 설정 (메뉴 보기 설정 = 모든 글 기본 · data/caveduck/index.json view 와 다른 것만) · 글 화면 슬라이더 버튼
   "file": "data/post/memory/260117.txt",  // 본문 (없으면 null → 목록에 안 보임)
   "n": 37                         // 고유번호 (주소 #memory/37 · 안 바뀜 · 다시 안 씀)
 } ],
 "seq": 37                         // 지금까지 준 가장 큰 고유번호
}
```

## post/<게시판>/<아이디>.txt — 본문 (글 기호 · white caveduck 과 같은 기호 + 몇 개 더)
제목 · 날짜는 posts.json 에만 (본문에 또 쓰지 않음). 빈 줄 = 문단 나누기 (빈 줄 없이 이어진 나레이션 줄은 한 문단 안 줄바꿈). 그리는 건 케덕 백업과 같은 엔진 `caveduck/caveduck.js` 의 `postRender` (보기 설정 · 소설 색 · 말풍선 1·2 같이 씀).

| 쓰는 법 | 보이는 것 |
|---|---|
| 그냥 글 | 나레이션 |
| `*나레이션*` | 기울인 나레이션 |
| `민트: 대사` `핑크: 대사` `모브: 대사` | 대사 (색) · chars 에 프사 있으면 프사+말풍선 · 같은 사람 줄 이어 쓰면 한 덩어리 |
| `방송: 대사` | chars 에 적은 다른 이름표도 대사 |
| `[민정: 내용]` `[시온: 내용]` | 메시지 말풍선 (`]` 까지 여러 줄 가능) · 민정·김민정·유이(index.html SITE.me) 는 오른쪽 |
| `@@ 글` · `@@> 글` | 가운데 작은 회색 글 (메시지 날짜 등) · 오른쪽 (읽음) |
| `# 소제목` `## ` `### ` | 소제목 |
| `---` | 구분선 |
| `> 글` (이어진 줄) | 상자 (상태창 · 포스트잇) |
| `+++ 제목` … `+++` | 접기 (복사 버튼) |
| `![설명](사진 주소)` | 사진 (설명은 아래 작은 글) |
| `♪ 제목 \| 유튜브 주소` | 노래 링크 |
| ```` ``` ```` … ```` ``` ```` | html 블록 (막힌 iframe 안에서 그대로 · 스크립트 됨) |
| `- 항목` / `* 항목` | 목록 |
| `**굵게**` `<i>기울임</i>` `++밑줄++` `~~취소~~` `==형광==` `<span style="color:…;background-color:…">` | 줄 안 꾸미기 |

사진은 `data/images/…` 로 가리키면 화면이 풀어서 보여 줌 (바깥 주소는 vault.yml 이 받아서 옮김).

## trash.json — 공통 휴지통 (trash.js · #trash · white 도 같은 형식으로 자기 data/trash.json)
```json
{ "items": [ {
  "id": "t…", "del": "2026-12-19T…Z",   // 지운 시각 (30일 뒤 완전히 지움)
  "kind": "글",                          // 글 · 메시지 · 메모 · 장보기 …
  "title": "…", "text": "…",             // 목록에 보일 것 (4000자까지)
  "path": "data/posts.json", "key": "posts",   // 되살릴 파일 · 그 안 배열 ('a.b' = 안쪽)
  "item": { … },                         // 지운 줄 그대로
  "files": ["data/post/…txt"],           // (선택) 완전히 지울 때 같이 지울 파일
  "href": "#trash=t…"                    // (선택) 보기 주소
} ] }
```

## lab.json — 클린룸 노트 (lab.js · 목록 모양 `lab`)
- `{ v:1, memo(기준 조건), wafers:[{ id, no, kind:'cap'|'rs'|'', st:'on'|'done'|'bad'|''(미정), steps:[{ d:'10/6'|'', t }], memo, old:'#19 → #4'(이전 번호), img:[{ u:'data/images/…', d:'12/24' }](사진) }], tools:[{ id, name, group, model, maker, loc, use, spec, memo(내 메모), url }] }` · 노트 = posts.json 글 그대로
- 가져오기 파일: `{ memo, wafers(steps 는 글도 됨), tools, posts:[{ date, title, body }] }` → 있는 웨이퍼 번호 · 글은 건너뜀, 장비는 빈 칸만 채움 · 글은 비공개로

## bgm.json — 브금 노래 목록 (공통 엔진 bgm.js · bang 전용 목록 · white 는 자기 minjung/minjung.json)
- `{ library: [{ id, type: 'youtube', title, url, creator, date, time, at }], bgm: { lists: [{ id, name, ids: [library id 재생 순서] }], files: [올린 파일] } }` · '전체' 는 저장 안 하고 library + files 전부
- 올린 파일(MP3 · 영상) 줄 = `{ id:'bf…', type:'file', kind:'audio'|'video', title, creator, date, time, at, mime, sz, du(초), f:{ o 계정, r 저장소, d 폴더, n 조각 수, k 열쇠, t 표지 } }` · 파일 자체는 사진 저장소에 잠긴 조각으로
- 공유 목록(두 사이트 같이) = white 저장소 `data/bgm-share.json` `{ lists: [{ id, name, ids }], songs: [노래 줄 그대로], refs: { 폴더: [계정] } }`

## caveduck/index.json — ord (채팅방 카드 차례)
`ord: { "<묶음 id · _ = 기본>": ["<방 id>" 또는 "<방 id>|<옮긴 묶음>", …] }` · 안 적힌 방은 맨 위 · 화면에서 꾹 눌러 끌면 그 목록 통째로 다시 씀

## caveduck/index.json — log (작업 타임라인 · caveduck.js tlBox)
- `log: [{ t, u, f?, v, n, a, c, d, k1?, k2?, tot?, nm?, z? }]` 백업 저장 한 번에 한 줄 · 최근 100줄만 · 방 정보 커밋에 같이 (따로 커밋 없음)
- t 저장한 때 · k1/k2 받은 턴 처음/끝 (UTC `YYYY-MM-DDTHH:MM`) · u 방 · f 분기 방 · v `r|a|n` 북마크 1·2·3 · `p`(+원래 북마크) 붙여넣기 · n 받은 턴 · a 새로 · c 바뀐 · d 중복 · tot 저장 뒤 방 전체 턴 · nm 그때 방 이름 · z 이미 다 있음 (커밋 0개라 기기 localStorage `cvd_tlq:<색인>` 에 두었다가 다음 저장 때 같이)

## caveduck/ooc.json — OOC 서랍 (ooc.js · #ooc)
김민정 인풋 중 `OOC:` 로 시작하는 지시 (`[OOC: …]` `(ooc: …)` 괄호 안 · 줄 첫머리 `OOC: …` · 대소문자 무시)
- `{ v:1, items:{ <id>: 글 }, alias:{ <id>: 묶인 id }, gone:{ <id>: {t, d} 또는 1 }, rooms:{ "b:<방>" | "w:<MAIN 방>": 이름 }, cats:[{id, name}], kws:[{id, name, w:[같이 볼 낱말]}], sers:[{id, name, ids:[순서]}], scan:{ "b:<방>": {<YYYY-MM>: 달 요약} } }`
- 글: `{ t(지금 글 · 괄호 · OOC: 포함), o(고치기 전 원본), v:[같이 묶은 글], n(나온 수), a(처음) , z(마지막), src:[[ "b|w:<방>:<턴>", 시각, 답 앞부분 ]], c(분류 id · 없으면 미분류), kw:[직접 붙인 키워드 id], se(시리즈 id), j(1 = AI 가 일회성이라고 봄), keep(1 = 삭제 후보에서 뺌), add }`
- id = 'o' + 글 해시 (대소문자 · 띄어쓰기 · 괄호 · OOC: 빼고) · 고친 글 · 묶은 글은 원본 해시가 그대로 그 글을 가리킴 (alias) → 원본이 또 나오면 그 글 +1
- opt: `{ min, words, sim, np:["id|id"] }` · np = '따로 두기' 한 {{char}} ↔ {{user}} 짝 (다시 안 물음)
- gone = 지운 글 (다시 모아도 안 들어옴 · 지운 것 탭에서 되살리기)
- done: `{ <id 해시>: 지운 때 }` = 휴지통에서 완전히 지운 글 표시 (글 없음 · 그때까지 있던 턴은 다시 모아도 안 들어옴 · 그 뒤 새 턴에서 쓰면 새 줄)
- AI 분류: `caveduck/ai/req.json {kind:'ooc', at, ids, cats}` → `caveduck/ai/ooc.json {req, at, cats:[{name, ids}], junk:[ids], err}` (사이트에서 '적용' 눌러야 바뀜) · Claude 제안(.ooc/README.md)은 같은 모양으로 `caveduck/ai/ooc-claude.json`

## gallery/ — 사진 갤러리 목록 (gallery.js)
- `gallery/index.json` `{ "cats": { "<카테고리id>": { "n": 보이는 장수, "t": 휴지통 장수, "months": { "YYYY-MM": [보임, 휴지통] } } }, "repos": { "bang-img-1": 쓴 바이트 } }`
- `gallery/<카테고리id>/<YYYY-MM>.json` `{ "items": [ 사진 ] }` · 찍은 달로 나눔 · id 는 내용 해시 앞 12자리 (같은 사진 두 번 없음)
- 사진: `{ id, at:"YYYY-MM-DDTHH:MM:SS"(찍은 시각), ds(시각 출처 exif·xmp·name·file·manual), r:"bang-img-1", f:"<폴더>/<무작위>.bin", ft(종류), o(1=원본 그대로), tp·to·tl·tt(썸네일 묶음 파일·위치·길이·종류), w, h, sz, name(원래 이름), ai(1=AI 정보), ll([위도,경도] 찍은 곳), pl(직접 쓴 장소 이름), gx(1=원본에 위치 없음), ph(거의 같음 지문), title, memo(글), al(사진첩 id · 같은 값 = 한 칸), ac(1=사진첩 대표), lay(대표에만: 사진첩 배치 [[id],[id,id]…]), bm(북마크), pos(썸네일 세로 위치 %), fav, tags, del(휴지통 넣은 시각), add }`
- `gallery/<카테고리id>/trip.json` (여행 지도 양식 trip.js) `{ names:{ 날짜: 여행 이름 }, cut:{ 날짜:1 여기서 나눔 }, join:{ 날짜:1 앞과 합침 }, geo:{ "위도,경도"(소수 둘째 자리): { c 나라, cc, r 지역, p 장소 } } }`
- 사진 파일은 bang 이 아니라 공개 저장소 `lovebullets/bang-img-N` 의 `<폴더>/` (폴더 = posts.json boards[].gdir 무작위) · 전부 암호화

## images/ — 사진
메타데이터 없이 새로 그린 사진 · 무작위 이름 · 암호화.

## pics.json — 같은 사진 표
`{ <올린 파일 SHA-256 앞 24자>: "data/images/….jpg" }` · 같은 사진을 다시 올리면 새로 안 만들고 이 주소 그대로 (ghdb.js `putImage` · 커밋이 저절로 적음). 러브로그는 `data/luvlog/<블로그>.json` 의 `ph {지문: 사진 이름}` (admin.js `sameAs`).

## visit.json — 방문 기록 읽기 토큰
`{ "key": "GoatCounter API 토큰 (Read statistics)" }` · 사이트 이름은 루트 `visit.json {code}` (평문) · 숫자는 여기 안 둠 (GoatCounter 에서 바로 읽음 · visit.js)
