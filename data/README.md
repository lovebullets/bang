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
   "file": "data/post/memory/260117.txt"   // 본문 (없으면 null → 목록에 안 보임)
 } ]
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

## gallery/ — 사진 갤러리 목록 (gallery.js)
- `gallery/index.json` `{ "cats": { "<카테고리id>": { "n": 보이는 장수, "t": 휴지통 장수, "months": { "YYYY-MM": [보임, 휴지통] } } }, "repos": { "bang-img-1": 쓴 바이트 } }`
- `gallery/<카테고리id>/<YYYY-MM>.json` `{ "items": [ 사진 ] }` · 찍은 달로 나눔 · id 는 내용 해시 앞 12자리 (같은 사진 두 번 없음)
- 사진: `{ id, at:"YYYY-MM-DDTHH:MM:SS"(찍은 시각), ds(시각 출처 exif·xmp·name·file·manual), r:"bang-img-1", f:"<폴더>/<무작위>.bin", ft(종류), o(1=원본 그대로), tp·to·tl·tt(썸네일 묶음 파일·위치·길이·종류), w, h, sz, name(원래 이름), ai(1=AI 정보), ph(거의 같음 지문), title, memo(글), al(사진첩 id · 같은 값 = 한 칸), ac(1=사진첩 대표), lay(대표에만: 사진첩 배치 [[id],[id,id]…]), bm(북마크), pos(썸네일 세로 위치 %), fav, tags, del(휴지통 넣은 시각), add }`
- 사진 파일은 bang 이 아니라 공개 저장소 `lovebullets/bang-img-N` 의 `<폴더>/` (폴더 = posts.json boards[].gdir 무작위) · 전부 암호화

## images/ — 사진
메타데이터 없이 새로 그린 사진 · 무작위 이름 · 암호화.
