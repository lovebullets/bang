# bang — 작업 규칙 (white 와 같은 규칙)

GitHub Pages 정적 사이트 (lovebullets.github.io/bang). 빌드·테스트 없음. 공개 저장소라서 **data/ 는 모두 암호화**.

## 지도
- **두 화면**: `index.html` = 뱅.love 첫 화면 (누구나 보는 공개 전시 · 비밀번호/토큰 없음 · 아직 빈 자리, 디자인은 나중) · `bunny/index.html` = 뱅.love/bunny 관리 화면 (비밀번호 → 전부 보기 · 토큰 있으면 쓰기)
  - bunny 는 `<base href="../">` 로 루트 파일(`script.js` 등)을 그대로 씀 · `href="#…"` 은 bunny 안 해시로 바꿔 주는 코드가 bunny/index.html 머리에 · 예전 주소 뱅.love/#… 는 bunny/#… 로 넘김
  - `prompt/index.html` = 뱅.love/prompt 캐릭터 프롬프트 페이지 (공개 · 파일 하나로 다 됨 · 엔진 안 씀 · 사진 `prompt/img/` = 메타데이터 없는 webp · 고치는 법은 파일 안 주석)
  - `javier/index.html` = 뱅.love/javier 하비에르 대문 (공개 · luvlinks 백업 뷰어 · 엔진 안 씀 · 기본 내용 = `javier/viewer/data.js` · 글씨 = `javier/text.json` (평문 · `javier/edit.js` 연필 = bang 토큰 있는 기기만) · 가운데 카드만 `javier/luvlog/` 로, 양옆은 링크 없음 · 사진 `javier/files/` = 메타데이터 없는 jpg · 주소는 `https://xn--oi3b.love/javier/files/…` 로 적어야 뜸)
  - **러브로그 블로그 = 공통 엔진 `luvlog/view.js` · `view.css`** (복사본 금지 · 부르는 쪽은 `window.LUV={key,base,home}` 만): `/javier/luvlog` (하비에르 · 다 됨) · `/luvlog` (bang · 다 됨 · 들어오는 화면 gate · 기본 모드 b(초록) · 밝은 테마 = view.css 아래쪽 + blog.json modes.*.v 색) · **하시온(AU) = 같은 `/luvlog` 의 세 번째 모드 h** (주소 따로 없음 · 버튼 b → a → h · blog.json `order` · `modes.h.set` = 글 · 카테고리 · 사진의 `m:'h'` 것만 · 글 id 앞 `au` · 메뉴 찢어진 · 海圖 · 조각 = 원래 카테고리를 통째로 담음(cats[].of · 원래 것은 sub:1 · 글 줄엔 원래 이름) · 옆 메뉴 lm · 첫 화면 맨 아래 GALLERY) · bunny 찾기에도 나옴(script.js `LUVS` · 하비에르는 빼고) · 폴더마다 `blog.json`(설정 · 모드 a/b · 카테고리 k = prof 카드 / memo / gal / list · 글 목록) · `p/<id>.json` 본문 · `search.json` · `img/<해시>.webp` + `.t.webp` · `user.css` (사용자가 러브로그에 쓰던 CSS 그대로) · 전부 평문 공개라 **비공개 글은 평문으로 넣지 말 것** (잠근 봉투 `luvlog/k/` 만 · 글 줄 `k:1` = 작은 잠금 아이콘) · 이웃홈 · 배너 없음 · 찾기는 그 블로그 안에서만 · 고치면 각 index.html 의 `?v=`
  - **러브로그 관리 = `luvlog/admin.js` · `marks.js`** (토큰 있는 기기에서만 view.js 가 부름 · 방문자는 안 받음 · 토큰 없는 기기 로그인 = `#login`): 툴바 = 케덕 백업 ✎ 그대로 (`kit.js` `penHtml`) · 메뉴 = 꾸미기 · 글 고치기 · 옮기기 · 비공개/공개 · 삭제 · 목록 수정(꾹 = 고르기 · 갤러리도) · 글쓰기(write.js) · 사진 올리기 · 형광펜 모음 · 되돌리기 · 휴지통 · 비공개 글 · 목록 · 형광펜 = `data/luvlog/` (잠김) · 꾸민 것 = `p/<id>.json` `mk` (모두 보임) · `use.json` = 글마다 쓴 사진 · `luvlog/lock.json` = 공개키(관리 기기가 처음 열 때 만듦 · 짝은 `data/luvlog/key.json` 잠김) → 밖에서 비공개 글 넣을 땐 이걸로 잠가 `luvlog/k/in.json` 에 → 다음에 열 때 저절로 받음 (in2.json 도 같은 봉투 · `trash` = 목록 대신 bang 휴지통으로) · 러브로그 휴지통은 따로 없음 = bang `data/trash.json` · bunny `#trash` 에서 되살리기 · 비우기 · 형식은 admin.js 머리 · 고치면 view.js 안 `admin.js?v=`
  - **러브로그 카테고리 편집 · 목록 설정 · 메모 창 · 스레드 쓰는 칸 = `luvlog/settings.js`** (admin.js 가 부름 · 방문자는 안 받음 · 줄 모양 = bang `#cats` 와 같게(이름 · ↑↓ · 하위 넣기/꺼내기 · 하위 추가 · 눈 · 지우기 + 끌기) · 바뀌면 바로 저장 · 되돌리기는 ghdb 자동): blog.json cats[] = `k`(list 글 · gal 사진 · memo · html · th 스레드 · prof 카드) `of`(하위) `sub` `dd`(하위 펼친 메뉴) `nt`(공지 {t,s,x}) `tg`(태그 줄) `ord`(손으로 정한 순서) `one` `ps` `tv` · modes.<m> = `catHide` `catImgs` `per` `sort` `memoCols` … · 글 = `pin` `ns`(목록 사진 숨김) `tp`(사진 자리) `tm` `tx` `ph` `r` `up`(스레드) · **시간 지정 = 그때까지 비공개 쪽(잠김)에 `at` 과 같이 두고, 때가 지난 뒤 토큰 있는 기기가 열려 있거나 열 때 공개**(admin.js `due`) · 타임라인 · 페어 리스트는 안 만듦(사용자 뜻) · 고치면 admin.js 안 `settings.js?v=`
  - **러브로그 중복 지우기 = `luvlog/dups.js`** (✎ 메뉴 '중복 지우기' · admin.js `dups()` 가 부름 · 세 블로그 같이): 갠홈(bunny 글 · 갤러리 · 글 속 사진 · 케덕 화)과 겹치는 러브로그 사진 · 글을 짝지어 보여 주고 체크한 것만 admin.js `remove` 로 (휴지통 · 되돌리기) · **갠홈 쪽은 읽기만** · 사진 = 그림 모양(32×48 밝기 + 8×12 색)만 보고 메타데이터 · 용량 안 봄 · 글 = 문장 95% 넘게 들어 있으면 · 러브로그에만 있는 사진이 든 글은 체크 풀어 둠 · 잰 값은 peek.js 로 기기에만(잠김) · 고치면 admin.js 안 `dups.js?v=` (재는 법 바꾸면 `VER` +1) · gallery.js 버전 올리면 dups.js 안 `gallery.js?v=` 도
- **공통 엔진 (bang · white 같이 씀 — 여기 하나 고치면 white 글 · 갤러리 카테고리도 같이 바뀜)**
  - **규칙: 두 사이트에 같은 기능을 넣거나 고칠 땐 묻지 말고 공통 엔진(bang 파일 하나)으로 만들고 양쪽에서 불러 씀** (복사본 금지 · 예: 휴지통 trash.js · 케덕 kit.js)
  - `shell.js` = 관리 화면 뼈대 HTML · CSS 목록 · 스크립트 순서 · **버전(?v=)은 shell.js 의 `V` 에서만 올림** (bunny/index.html · white frame.html 은 shell.js 를 늘 새로 부름)
  - `kinds.js` = **카테고리 양식 한 곳** (목록 모양: 웹진 · 리스트 · 포스터(갤러리형) … · 사진 갤러리: 데일리 캡처 · 격자 · 벽돌 · 여행 지도 / 글쓰기 형식) → 새 양식은 여기 한 줄 + 그리는 곳 (파일 맨 위 설명)
  - 다른 사이트가 부를 때 `window.BANG_SITE = { owner, repo, tokenKey, imgPre, pre, name, embed, pages, onCats }` (ghdb · gallery · script 가 이걸로 저장소 · 토큰 · 사진 저장소 바꿈). white: `category/board/frame.html` 이 뱅.love/shell.js 를 부름 · 데이터는 white 저장소 (`data/posts.json` · `data/post/` · `data/gallery/` · 사진 `usagiarchiving/white-img-N`)
  - embed: 사이드바 · 머리 숨김 + 글 카테고리(글 · 웹진 …, 목록 · 글 화면)에만 떠 있는 툴바 `#emb-tb` 하나 (글 화면에선 연필 = 케덕 ✎ 메뉴, 케덕 ✎ 는 숨김 · white Log 툴바 모양: 글쓰기 · 형광펜 모음 · 되돌리기 · 다시 · 위로 · script.js tb* ↔ caveduck.js tbHls/tbHlAct/tbStep) · 카테고리 편집 맨 위 '처음 열 화면'(SP.start → onCats(rows, {start})) · `cvLocal` = 글 보기 설정 · 형광펜을 케덕 백업과 같은 곳에서 · 주소는 부모에 알림 (postMessage `bang:'hash'`) · 카테고리 편집에 부모 고정 페이지 줄(이름 · 순서 · 숨김만 · pages[].parent 있으면 그 줄 아래로 들여쓰고 묶음째 옮김) · 저장 때 `onCats` 로 white data/site.json 메뉴도 같이 · `SP.other(id)` (white 듀얼 모드) = 다른 모드 카테고리 → 편집에 안 보이고 저장해도 posts.json boards 에 그대로
  - 엔진 안 경로: 엔진 파일 = `ENG`(script 주소) · 데이터 = 화면 기준 주소(`document.baseURI`) — 엔진 안에서 상대 주소로 fetch/import 하지 말 것
- 루트 `script.js` `style.css`(임시 스킨 GRAVITY 32) `site.css` — 관리 화면 (목록 · 글 보기)
  - 웹앱 아이콘: `#cats` 맨 위 '바꾸기' = 기본 (`bunny/icon.png` · 공개 파일 · data/ 밖) · **카테고리별** = 각 줄 옵션의 아이콘 · 앱 이름 → `bunny/icons/<id>-*.jpg` + posts.json boards[].app `{icon,name}` · 화면 바뀔 때 `appIdentity` 가 apple-touch-icon · 앱 이름 바꿈 (아이폰 '홈 화면에 추가' 때 그 카테고리 것) · manifest 링크는 뺌 (있으면 아이폰이 카테고리별 아이콘 무시)
  - white 에서 부를 땐 같은 줄이 white site.json categories[].icon/app 로 (setCats · `data/images/appicons/`)
  - 카테고리 숨김(👁) = posts.json boards[].hide (사이드바에서 빠짐)
  - **되돌리기 · 다시 = 공통 엔진 `undo.js`** (+ 알림 `glass-toast.js`): ghdb commit 이 끝날 때 'ghdb-commit' 이벤트(전 · 후) → 바뀐 곳만 기억 · 누르면 **화면 먼저, 저장은 뒤에서** (`ghdb.hold` 로 값 잡아 둠 → 'ghdb-undo' {base,name,paths} 이벤트를 화면이 받아 스스로 다시 그리고 preventDefault · 못 저장하면 원래대로) · ghdb 로 저장 안 하는 화면은 `attach(makeHist 기록)` (id 목록은 id 로 · 글 본문 등 파일은 그 전 커밋 것으로) · 어디서 한 저장이든 (글쓰기 · 수정 · 집안일 · 형광펜 …) · 사이트마다 따로 (맨 위 창 메모리 · 같은 사이트 iframe 은 같이 · white ↔ bang 안 섞임 · 새로고침하면 비움) · 사이드바 메뉴 ↔ 카테고리 사이 작은 줄 (`mount({after, cls, refresh})` · 화면에 띄우지 않음 · bang = shell.js `.sb-menu` 뒤 · white = index.html `.sb-tools` 뒤) · 위 유리 알림 '되돌렸어요 · 무엇'(커밋 메시지) + 다시 · **앞으로 되돌리기가 필요한 기능은 따로 만들지 말고 저장을 ghdb.commit 으로 → 자동 · 기록 빼기 = `skip(/메시지/)` · 알림 = `toast()`** · undo.js 고치면 shell.js V.undo · white index.html `undo.js?v=` · glass-toast 고치면 undo.js 안 `?v=` 올림
  - **스크롤 내리면 네 모서리 메뉴 숨김 = 공통 엔진 `scroll-hide.js`** (shell.js · white index.html 이 부름 · `html.sc-off` + 'sc-hide' 이벤트 {off} · 터치 신호 말고 움직임으로만 판단(아이폰) · 안쪽 창은 바깥 창에 알림 · 메뉴 셀렉터는 TOP / BOTTOM) · 고치면 shell.js V.hide · white index.html `scroll-hide.js?v=`
  - **휴지통 = 공통 엔진 `trash.js`** (bang · white 같이): 지운 줄을 통째로 그 사이트 `data/trash.json` 에 맡김 (형식 data/README.md) → `#trash` 에서 종류별(글 · 메시지 · 메모 · 장보기 …) 보기 · 되살리기(원래 파일 path · 배열 key 로) · 완전히 지우기 · 30일 지나면(열 때 autoPurge) 같이 맡긴 파일(files · 글 본문)까지 지움 · 글 삭제 = 지우는 커밋에 `part()` 같이 · 다른 화면은 지운 뒤 `import('https://xn--oi3b.love/trash.js?v=1').then(T => T.keep([...]))` · 사이드바 '휴지통'(있을 때만) · white = 사이드 도구 휴지통 → `board/?b=trash` · 예전 posts.json trash[] 는 열 때 옮김 · 갤러리 · OOC 는 원래 자기 휴지통
  - **데이터 저장소 = 공통 엔진 `store.js` (화면) · `store.py` (봇) · 워크플로 `store-rotate.yml` `store-clean.yml` (workflow_call)** (bang · white 같이 · 아직 아무 데서도 안 씀 — 설계: Claude Doc '토끼굴·뱅 데이터 저장소 분리 설계안'): 기록을 목적별 데이터 저장소(`<사이트>-<목적>-<번호>`, 예 white-hasion-1 · bang-ooc-1)에 둠 · 목록 = 코드 저장소 `data/stores.json`(잠김) · 파일 이름에 YYYY-MM 있으면 그 달 저장소, 없으면 지금 저장소 · 닫힌 저장소 기록 삭제 = 지금 저장소 `tombs.json` 표시만 (읽을 때 뺌 · store-clean 이 반영하고 기록 접음) · 로테이션 650MB 알림 → 750MB 다음 저장소 만듦 → 780~880MB 사이 14일 예상으로 넘어감 (900MB 천장 · 토큰 공지 해결 전이면 880 까지 기다림) · 화면에서 `(await import('https://xn--oi3b.love/store.js?v=1')).open()` · 봇은 워크플로에서 bang 의 store.py 를 받아 씀 (복사본 금지) · **봇의 옛 경로 ↔ 데이터 저장소 읽기/쓰기 = store.py `Router` 하나** (white · bang `vault.py` 는 이름만 이어 줌 · 저장소는 처음 만질 때 그것만 받음 · 내용 그대로면 다시 안 씀) → 길 바꾸기 고칠 땐 Router 만
  - 사이트 기본 설정(제목 · 소개 · 메뉴)은 `bunny/index.html` 의 `SITE` · 카테고리별 목록 모양은 `#cats` 에서 (posts.json boards[].style · 양식 목록은 `kinds.js` · 글 ↔ 갤러리 언제든 바꿈, 글·사진은 그대로)
  - 카테고리 이름은 겹치면 저장 안 됨 (하위 포함)
- **글 고유번호 (공통 엔진 · bang · white 같이)**: posts.json `posts[].n` + 맨 위 `seq`(지금까지 준 가장 큰 번호 · 지운 번호 다시 안 씀) · 글 주소 `#카테고리/번호` (script.js slugs · postRoute) → 카테고리 · 날짜 · 순서를 바꿔도 같은 글 · 카테고리 옮긴 뒤 예전 `#옛카테고리/번호` 도 그 글로 · 예전 `#카테고리/날짜-번호` · `#p=id` 도 열려서 새 주소로 바꿔 적음 · 번호 없는 글은 토큰 있는 기기에서 열 때 한 번 매김(`numberPosts` · 오래된 순) · 새 글은 write.js 저장 때(`C.number`)
- **빨리 열기 = 공통 엔진 `peek.js`** (bang · white 같이): 한 번 본 글 본문(`t:`) · 글 목록(`db`) · 보기 설정 색인(`idx:`)을 이 기기 IndexedDB `bang-peek` 에 **vault 로 잠가서** 둠 → 다음엔 그걸로 바로 그리고 뒤에서 최신을 받아 다를 때만 다시 그림 (script.js `openText` · `start` · caveduck.js `postIdx`) · 최신 확인 중엔 고치기 · 저장이 기다림 (`NEWER` · `waitNew`) · 색인은 `idxNet` 으로만 받기 (동시에 불러도 한 번) · 글 사진은 화면 가까이 올 때 (`near`) · 안 급한 일(휴지통 · 갤러리 장수 · 번호 · 공유 맞춤)은 `start` 에서 글이 뜬 뒤 · peek.js 고치면 script.js · caveduck.js 안 `peek.js?v=` 둘 다 올림
- **공개글 공유 = 공통 엔진 `share.js` (올리기 · 맞춤) + `share-view.js` (공개 화면)** (bang · white 같이): 글 화면 보기 설정 옆 공유 버튼 (공개글만 · 비공개 · 예약 · 케덕 화 · html 글은 없음) → 그 사이트 저장소에 평문 공개 사본 `pub/<번호>.json` (제목 · 카테고리 이름 · 날짜 · AU · 등장인물 · 보기 설정 · 본문) + 사진 사본 `pub/img/<해시>` (풀어서 새로 그리고 `stripMeta` 로 Exif · XMP · ICC · Photoshop · 주석 / PNG 글자 덩어리까지 뺌) · 목록 `pub/index.json` · 링크 bang `https://뱅.love/#카테고리/번호` (루트 index.html) · white `https://hasion.love/s/#카테고리/번호` (white `s/index.html` · `BANG_SITE.share.path` 로 바꿈) · 공개 화면은 사이트에 반영 전이면 저장소 원본(raw)에서 사본 · 사진 · 보이는 것: 보기 설정(그 기기에만) · 제목 · 카테고리 · 날짜 · 설정(AU) · 본문 · 저장할 때마다 · 관리 화면 열 때 맞춤(sync): 비공개 · 예약 · 지운 글은 사본 지움, 고친 글은 새로 (`SV` 올리면 전부 새로) · 토스트 '공유 끄기'
- `gallery.js` `gallery.css` — 사진 갤러리 카테고리 (style `ph-cap` 캡처 달력 · `ph-grid` 격자 · `ph-wall` 벽돌) · 목록 `data/gallery/` (형식은 data/README.md) · 사진 파일은 **따로 둔 공개 저장소 `lovebullets/bang-img-1`**(900MB 차면 -2, -3 … 사용자가 README 넣어 만들어야 함)
  - 올리기: 흰 올리기 화면 · 끌어다 놓기/붙여넣기 · 20장씩 묶어 커밋 · 썸네일은 묶음 파일 하나로 · 진행 수 표시 · **똑같은 사진(내용 해시)은 무조건 빼고** 거의 같은 사진(지문)은 표시 · `중복 정리` 버튼
  - 하트(두 번 톡) · 태그 · 휴지통은 화면 먼저, 1.2초 모아서 한 번에 저장 · 휴지통 30일 뒤(또는 비우기) 진짜 지움 → 사진 저장소 기록을 부모 없는 커밋 하나로 접어서 용량 돌려받음 (사진 저장소만 · bang 은 강제 push 금지 그대로)
  - 데일리 캡처 기본 보기 = '접기' (케덕 백업처럼): 달 목록(옅은 회색 장수 · 최신/오래된 순은 달만 · 날짜는 늘 1, 2, 3 …) → 날짜 목록 (접혀 있어도 그 날 하트 사진은 보임) → 날짜 누르면 그 날 캡처가 한 줄씩 (한 날 안은 늘 시간 순) · 달력(오늘 달로 시작 · PC 가운데 · 민트 동그라미): 날짜 = 그 날만 열고 거기로 · 머리(달 년도) = 다 닫기 · 한 번 톡 = 크게 보기 · 두 번 톡 = 정보 줄 (북마크 · 제목 · 글 · 날짜 · 태그 바로 입력 · 수정 · 복사 · 휴지통) · 꾹 = 여러 장 고르기 · 캡처는 누를 때 안 줄어듦 · 크게 보기 확대/축소 움직임 없음 (그냥 나타남/사라짐)
  - 하트 = 사진 오른쪽 위 모서리 톡만 (어두운 사진 흰 하트 · 밝은 사진 회색) · 북마크(bm) = 두 번째 · 목록엔 하트만 보임 · 캡처는 손 대거나 스크롤해도 사진 그대로 (site.css 버튼 눌림 효과를 gallery.css 에서 뺌) · 꾹 눌러 고르는 순간에만 한 번 줄었다 돌아옴 (gallery.js pointerdown) · 격자·벽돌 갤러리는 버튼 눌림 효과 그대로 · 툴바는 아이콘만
  - 사진첩 열면 글처럼 세로로 (#gl-alb · PC 기본 2열 · 꾹 눌러 끌기 = 옆(2열)/위아래(1열) 배치 → 대표 사진 lay 에 저장 · 안 끌고 떼면 메뉴: 대표로 · 빼기 …) · 원본 보기: 옆 검은 곳 톡 · 위/아래로 밀기 = 닫기 · 모션은 cubic-bezier(.22,1,.36,1)
  - 낱장 · 사진첩 둘 다 (white '빛이 꺾이는 각도'처럼): 올릴 때 '사진첩 하나로 묶기' + 대표 고르기 · 고르기 → 묶기(먼저 고른 게 대표)/풀기 · 보기 방식 전체/일별/월별/월별 앨범 · 찾기(제목·글·#태그·날짜) · 수정(제목·글·태그·날짜, 여러 장은 한꺼번에)
  - **찾기 = 사진 속 글자도** (공통 엔진 `ocr.js`): 찾기 칸 열면 그 카테고리 사진을 최신 것부터 브라우저 Worker 에서 읽음 (한국어 PP-OCRv5 mobile det + korean rec · onnxruntime-web jsDelivr · 모델은 Hugging Face snowfluke/ppu-paddle-ocr-models → 안 되면 GitHub 미러 · 기기 Cache Storage) · **저장소엔 아무것도 안 올림** · 읽은 글자는 vault 로 잠가서 기기 IndexedDB `bang-ocr` (카테고리마다 한 덩어리 · `OCR_V` 올리면 다시 읽음) · 띄어쓰기 무시하고 맞춤 · ocr.js 고치면 gallery.js 안 `ocr.js?v=` 올림
  - 크게 보기 오른쪽 아래 ⓘ = NovelAI inspect 같은 정보 (PNG 글자 칸 · 없으면 투명도 숨은 정보) · AI 정보 있는 원본만 보임 (올릴 때 ai:1) · 원본 저장(공유 시트) · 복사
- `trip.js` `trip.css` — **여행 지도 양식** (공통 엔진 · 카테고리 목록 모양 `ph-trip` · gallery.js 가 그 카테고리 열 때만 불러옴): 백업 · 올리기 · 휴지통 · 고르기는 gallery.js 그대로, 보는 방법만 다름
  - 지도(MapLibre `vendor/maplibre/` 4.7.1 · 조각 = OpenFreeMap positron/dark · 키 없음 · 이름은 한국어 먼저): 지도 아래 유리 카드(`card` · white 브금 큰 카드 모양 · 왼쪽 메인 사진 = **하트한 사진** · 하트 여러 장이면 뒤로 겹침 · ‹ › 넘기기 · 가운데 = 크게 · 밑 줄 = 하트 먼저 그다음 시간 순) = 고른 핀 → 없으면 펼친 여행 → 전부 · 핀 톡 = 그 자리로 확대 · 여행/장소 표지 = 하트 여러 장이면 모자이크(`tiles` · 여행 5장 · 장소 3장) · 하트 누르면 `faved` 로 바로 · 크게(`html.tv-fullon`) · 여행 펼치면 그 여행으로 + 묶음 순서 점선
  - 날짜별 = 여행(사진 없는 날 2일 넘으면 새 여행 · ⋯ = 이름 · 나누기 · 합치기) → N일차 → 시간 묶음 = 타임라인(점 · 시간 · 장소 → 선 → 다음 점 · `.tv-m` ::before/::after) (`moments` · 30분 넘게 쉬거나 자리 옮기면 새 묶음 · 잠깐 옮긴 건 안 나눔 · 보기 방식 메뉴에서 30분/1시간/2시간 기기 `gl-gap`) · 장소별 = 지역 → 장소 → 날짜 · 위치 없는 사진은 같은 묶음 장소로 · 이 두 보기에선 사진첩을 안 묶고 낱장으로
  - 위치 = EXIF GPS (`gpsOf` · JPEG · PNG · WEBP · HEIC) → 올릴 때 모든 사진 갤러리가 ll 로 저장 (보기용으로 줄여도 남게) · 이미 올린 원본은 '위치 읽기' 버튼 · 원본이 없으면 같은 사진을 다시 고르면 위치만 채움(st.fill) · 직접 = 고르기 → 장소
  - 장소 이름 = OSM Nominatim 에 **약 1km 로 뭉갠 좌표만** 1초에 하나 · 찾은 건 `trip.json` geo 에 두고 다시 안 물음 (정확한 좌표 · 사진 · 시각은 보내지 말 것)
  - 카드 · 시트 = 유리 (`.tv-glass` · `#gl-sheet.tv-gs` · 위 알림 glass-toast 와 같은 재질) · 클래스는 `tv-` (`tr-` 은 휴지통 것) · trip.js 고치면 gallery.js 안 `trip.js?v=` · script.js GAL_V, trip.css 는 trip.js `CSS_V` 올림
- `lab.js` `lab.css` — **클린룸 노트 양식** (공통 엔진 · 목록 모양 `lab` · script.js `renderLab`): 웨이퍼(공정은 한 줄에 하나 '10/6 열처리' → 타임라인) · 노트(그 카테고리 글 그대로) · 장비 · 데이터 `data/lab.json` · 가져오기 = JSON 파일 (형식 data/README.md) · 지금은 white 카테고리 `lab` 이 씀 · 고치면 shell.js V.lab
  - 색 = 옅은 민트(lab.css 맨 위 · `html.lab-on`) · 노트 글 모양 = lab.css '노트 글 본문' (굵은 소제목 밑에 줄이 붙고 빈 줄마다 띄움)
  - 웨이퍼 사진 = 카드 + 옆 사진 버튼 (`addPics` · `big` · wafers[].img `{u,d}` · 파일 `data/images/`) · **카드 맨 위 = 가장 최신 사진** (`shots` = 카드 사진 + 최근 노트 40개 본문 사진 `notePics` · 사진 설명이나 바로 위 제목이 `12번 …` 이면 그 웨이퍼 것 · 저절로 갱신) · 번호 바꾸면 이전 번호는 `old`
  - **보기 설정 = 노트 전부 한꺼번에** (첫 화면 · 글 화면의 조절 아이콘 → `caveduck.js noteView` · 양옆 여백 = `sx`) · A · B 따로 = 색인 index.json `viewM['lab-a'|'lab-b']` (기본값 `NDEF`) · 다른 글의 보기 설정도 A = `view` · B = `viewM.b` (사이트가 `BANG_SITE.mode` · `listMode` 로 알려 줌 · `vRead` `vWrite`)
  - **글 고치기 = 보이는 모양 그대로** `caveduck/note-edit.js` (post.note 일 때만 · 줄마다 원문을 기억해서 손댄 줄만 다시 씀 · 모양으로 못 바꾸는 줄은 원문 글자 `.raw` · 사진 = 손잡이로 끌기 · ↑ ↓ · 빼기 · 설명) · 머리 ✎ = 바로 고치기, 제목 · 날짜 · 태그 · 사진 넣기 = ✎ 메뉴 → `#edit=` · 고치면 caveduck.js 안 `note-edit.js?v=` · script.js CAVE_V 올림
- `ooc.js` `ooc.css` — **OOC 서랍** (`#ooc` · 위 메뉴 형광펜 · 하트 아래 = bunny/index.html SITE.menu): 김민정 인풋 중 OOC: 지시 모음 · 데이터 `data/caveduck/ooc.json` (형식 data/README.md)
  - 모으기: 케덕 백업 저장 때 자동 (`caveduck.js saveIn → addTurns`) · 서랍 열면 바뀐 달만 훑기 (드림홈 방 + MAIN · MAIN 잠겨 있으면 건너뜀) · 새로고침 아이콘 = 전부 다시
  - 같은 글(대소문자 · 띄어쓰기 전부 무시 · key() · 예전 것도 열 때 sets() 로 묶음) 한 줄 · 몇 번 · 나온 턴 (`#cvt=b|w/<방>/<턴>` → 그 턴으로) · 고친 글 · 묶은 글은 원본이 또 나와도 그 글 +1 · 지운 건 묘비(gone)
  - 한 번 톡 = 펼치기(높이 움직임 · 펼치면 복사 아래 삭제 아이콘) · 두 번 톡 = 정보 줄(수정 · 복사 · 삭제 · 분류 · 시리즈 · 키워드 · 나온 턴) · 꾹 = 고르기(한 번 줄었다 돌아옴) → 고르는 중엔 톡 = 고르기 · 타닥 = 펼치기 → 복사 · 분류 · 키워드 · 시리즈 · 묶기 · 삭제
  - 이름 넣기 · 확인은 브라우저 prompt 대신 `pop()` 창 · 휴지통(gone) 30일 지나거나 비우기 = 흔적 없이 삭제 (그 뒤 같은 OOC 가 새로 들어오면 새 줄로) · 손으로 분류 정하면 삭제 후보에서 자동 남기기 · 뽑는 규칙 바꾸면 `PULLV` +1 (한 번 전부 다시 훑음) · 줄 첫머리 · 괄호 · **마크다운** · 문장 끝 뒤 OOC: 다 잡음
  - NPC ↔ PC · {{char}} ↔ {{user}} 자리만 바뀐 글 = 한 세트 (`hid` 가 둘 중 작은 키 · 열 때 `sets()` 로 예전 것 묶음) · 정보 줄 '바꿔 복사' (`swap`) · 고르기 '30개씩'
  - 케덕 방 찾기 칸 밑 작은 되돌리기 · 다시하기 (`hbarHtml` · POPH 기록 전부 · 언제든) · 따옴표 없어도 대사 누른 턴 옆 `취소` (PLAST · 그 기록만)
  - 설정(db.opt · 툴바 슬라이더 아이콘): min = n자 이하 삭제 후보 (기본 43) · words = 이 글 들어가면 삭제 후보 · 정렬 '적게'(횟수 적은 순)
  - 전부 펼치기·접기 = 고르기 줄 위칸 해제 옆 아이콘 (보이는 줄 · 위 툴바 · 고르기 줄 모양은 그대로 둠)
  - 백업 저장 때 OOC 는 중복 거른 뒤 남은 턴만 (caveduck.js keptM) · 방에서 턴을 지워도 OOC · 나온 곳은 그대로 (사용자 뜻) · 휴지통에 있는 동안만 다시 안 들어옴
  - 나온 곳(턴 가기) 꾹 = 그 턴 미리보기 카드 (`preview` · 제목 · 작은 날짜 · 내 입력 · 답 · 글자 13px · 그 OOC 형광 · 오른쪽 아래 ↗ = 그 턴으로)
  - 하트 · 북마크 (items[].h · .b): 정보 줄 버튼 줄 오른쪽 끝 (수정만 글자 · 복사 · 바꿔 복사 · 삭제는 아이콘 `.oc-ib`) · 탭 줄 = ① 하트 · 북마크 · 하트한 분류(cats[].hrt · 분류 편집 눈 옆 하트) ② 키워드(편집은 태그 아이콘만) ③ 전체 · 나머지 분류 …
  - 펼친 글을 드래그(꾹 눌러 고르기)하면 고른 곳 밑에 작은 'OOC 추가' 알약 (`selPlace` · 누르면 추가 카드)
  - 추가 카드 `addCard` 하나 (툴바 + · 드래그 공통): 글 · 분류 · 시리즈 · 키워드 (정보 줄 .oc-f 모양 · 새 분류/시리즈는 칸 옆 입력) → `addOne`
  - 직접 추가 (툴바 다시 모으기 옆 +): items[].m = 1 · 삭제 후보 · AI 분류(요청 · 적용 · junk) 전부 빠짐 · 분류는 손으로 · 키워드 · 찾기는 그대로 · 횟수 자리 '직접' · 넣으면 정보 줄 열림
  - 분류 cats[].out = '전체'에서 빼기 (분류 편집 눈 아이콘 · 그 분류 탭에서만 보임)
  - 턴으로 가기 = caveduck.js `jump` (가운데로 · 0.7초 뒤 한 번 더 맞춤 · 3초 깜빡)
  - 분류(AI = cave-ai.yml `kind:'ooc'` · 있는 분류 + 예시를 보내서 비슷하면 거기 먼저, 없을 때만 새 분류 · 이름 거의 같으면 있는 걸로 · 미분류 · 편집) · 키워드(여러 낱말 = 한 키워드 · 대소문자 무시 · 글에 들어 있으면 자동) · 시리즈 · 비슷한 것(띄어쓰기만 다른 같은 글 · 또는 같은 글이 opt.sim 자(기본 20) 넘게 이어서 겹침 · 설정에서 바꿈) · 삭제 후보(30자 아래 · 날짜 · AI) · 지운 것 · 되돌리기/다시
  - Claude 가 채팅에서 읽고 분류 제안 = OOC 다리 `.ooc/` (`ooc-bridge.yml` · `ooc_bridge.py` · 읽기 + 제안만 · 순서는 `.ooc/README.md` · 사용자가 시킬 때만) → 서랍 열 때 `aiLook` 이 제안 줄로 보여 줌 · '적용' 눌러야 바뀜
- `text.js` — 본문 글(.txt) 그리기 · 글쓰기/수정/삭제는 `script.js` (#write · #edit=)
- `vault-core.js` `vault.js` `sw.js` — 잠금(암호화) · `ghdb.js` — GitHub 토큰으로 커밋 (저장소 틀 `Repo` 하나 · MAIN 의 `caveduck/white.js` 도 `ghdb.makeRepo` 로 같은 틀 씀 · 데이터 JSON 은 들여쓰기 없이 저장)
- `data/posts.json` — 글 목록 (형식은 `data/README.md`) · `data/post/<게시판>/<id>.txt` — 본문 (글 기호, 형식은 README) · `data/images/` — 사진
- `caveduck/` — 케덕 백업 (white 에서 복사 · `#caveduck` · 데이터 `data/caveduck/`) · 보기 설정 `#view` (말풍선 너비 bw · 상태창 sg · 내 인풋 ig · 마크다운 mg 여백(위=아래) · 글별은 바뀐 칸만 posts.json view, 나머지는 메뉴 설정 따름) · 상태창 `#skins`
  - **bang 만** (white = HOST 는 예전 달 카드 · 제목 달 그대로): 케덕 백업 첫 화면 카드 = 채팅방마다 하나 (오른쪽 위 돋보기 = 이름 · 날짜 찾기 · 방 안 제목도 채팅방 이름 · 기본 오래된 순) (`homeCards`): 제목 = 채팅방 이름(index.json rooms[].memo · 북마클릿 '채팅방 이름' 칸 · 그 방은 기기에 기억해서 다음에 자동으로 채움 · 없으면 캐릭터 이름) · 밑 = 만든 날짜(first) · 턴 수 · 꾹(`roomPress`) = 이름 바꾸기 · 목록에서 빼기(rooms[].hide · 턴 · 글 그대로 · 다시 보내면 돌아옴)
  - **글 화면도 같은 틀**: `.txt` 본문은 `caveduck.js postMount` 로 케덕 틀(#cv) 안에 그림 → 떠 있는 ✎ · 꾸미기 · 고치기 · 드래그 형광펜 · 되돌리기 공유 (한 곳 고치면 다 같이). 형광펜은 `data/caveduck/index.json` hl (room `p:<글id>`).
  - 카테고리 편집 `#cats` (posts.json boards · 순서 · 하위↔카테고리 · fold) · 메뉴 형광펜 `#hl` · 하트 `#hearts` (케덕 백업 첫 화면에서 뺌)
  - **북마클릿 = 공통 엔진 `caveduck/grab.js` 하나** (드림홈 · 갠홈 같이 · 사이트만 다름: `window.__cvdSite='white'` → 갠홈 주소 · 창 이름 · 보낸 기억 키 · 채팅방 이름 칸 없음 · 북마크 1(최근) · 2(전부) · 3(새 턴만)은 읽는 고리 `readOlder(enough, label)` 하나에 멈출 때만 다름 · white 북마크 코드는 caveduck.js `siteJs` 가 붙임 · white `category/caveduck/grab.js` = 예전 북마크용 다리) · **북마크 3 = 이미 있는 글이 3턴(`STOP_RUN`) 연속이면 멈춤 · 방(uuid) 말고 글 지문으로만** (분기 방 · 메인방 · 다른 기기 것도): 열 때는 이 기기 기억으로 60턴(`LOAD_CAP`)까지만 → 보내기 누르면 사이트를 열어 hello `{ask:'known'}` 로 '이미 있는 턴' 지문(`knownH` · hsh · 그 방(분기면 묶일 방) + 드림홈은 메인 · sigs.json 다른 방 전부)을 먼저 받고(답은 `cvd-progress {kh:1, h}` · white 바깥 창 중계가 아는 형식만 씀) 거기서 멈출 때까지 읽은 뒤 보냄 (`pk.kh` → 저장 뒤 예전 `knownOf` 안 함) · 턴 id(`ids` · 메인은 `MAINI`)도 같이 → 케덕이 저장 뒤 답을 다듬어 지문이 달라진 최신 턴도 '있는 턴'으로 셈 (안 보냄 · 고친 건 북마크 1) · 드림홈 창은 늘 `?t=` 로 새로 엶 (열어 둔 창은 # 만 바뀌어 예전 코드가 남았음) · 예전 화면이면(물어봐도 ready 만) 한 번 새로 엶 · **중복은 맨 처음에**: 북마클릿이 이 기기에서 보낸 적 있는 글(지문)은 빼고 보냄 (1·2·3 같이 · 다 빠지면 '그래도 다시 보내기') → 사이트 `saveIn` 도 쓰기 전에 달 파일과 견줘서 새 턴 · 바뀐 턴 없는 달은 안 씀 · 하나도 없고 방 이름도 같으면 커밋 0개 (`res.none`) — 잠근 파일은 같은 내용도 다시 쓰면 저장소가 커짐 · 보내기 번호 `rid` (사이트 `JOBS` = 같은 것 한 번만 저장 · hello 에 진행/결과 다시 알려 줌 · 못 받았으면 ready → 다시 보냄) · 받는 화면 진행 카드 `recvCard` (`.cv-recv` · 받은 턴 수 · 단계 · 막대 · 걸린 시간 = `onProg(msg, 0~1)`) + 북마클릿 패널 막대
  - **백업 묶음 (AU · 백업 카테고리) = 공통 엔진 `caveduck/groups.js`** (+ grab.js '백업할 곳' 창 `PICK` · 지금은 white 만 켬): 색인 `groups [{id,name,at,del?}]` · 방 `rooms[].g`(없으면 기본) · 묶음 방 id = `gid(묶음, 케덕 uuid)` 라 같은 케덕 방도 기본과 안 섞임 (기본과 겹치는 턴도 묶음엔 전부) · 분기 합치기는 같은 묶음 안에서만 (`branchOf`) · 메인 방 = `topRoom` (묶음 방 제외 · ooc.js 도) · 보낸 기억 · 이미 있는 턴도 묶음마다 따로 · 지우기 = `del` 표시만 (턴 그대로) · 이름은 어느 쪽에서 고치든 at 새 것 · 묶음을 모르는 예전 화면이면(ready 에 g 없음) 북마클릿이 안 보냄
  - **목록 카드 (달 · 채팅방 · 미분류 · 방 안 달 막대) = 공통 엔진 `caveduck/cards.js` 하나** (모양은 caveduck.css '목록 카드' · 이름표 `.cv-gt`) → 목록 디자인은 여기만 고치면 bang · white · 묶음 전부 같이 · 고치면 caveduck.js 안 `cards.js?v=` · CAVE_V
  - **작업 타임라인** (홈 · 붙여넣기 밑 · bang · white 같이 · `tlBox` · `tlOpen`): 백업 저장(북마클릿 · 붙여넣기)마다 색인 index.json `log` 한 줄 (형식 data/README.md · 방 정보 커밋에 같이 · 최근 100줄) · 탭 = 전체 · 북마크 1 · 2 · 3 · 붙여넣기 · 정렬 아이콘 · 톡/꾹 = 자세히(이 방 열기 · 이 방만 보기) · 포인트 색 = 스킨 `--color-primary`
  - **툴바(✎ 동그라미 → 메뉴 → 드래그 바 · 꾸미기 바) = 공통 `kit.js` `penHtml` · `barsHtml` · `menuHtml` 하나** (케덕 백업 bang · white · MAIN · 글 본문 · 러브로그) · 새 화면에 툴바가 필요하면 이것 · white 글 화면 세로 알약 `.emb-tb` 는 공통 툴바가 아님 (가져다 쓰지 말 것)
  - `caveduck/kit.js` = 케덕 엔진 **공통 조각** (확인 창 ask · 줄 메뉴 rowHtml/ICB/rowTap · 드래그 바 버튼 B · 되돌리기 makeHist/undoBar · 형광펜 상자 hlBox · 보기 설정 카드 viewCard · **`later(저장)` = 화면 먼저 바꾸고 뒤에서 저장 + 위 유리 알약 '저장 중…' → ✓** · 케덕은 caveduck.js `quick` · `keep` 으로 씀 · 앞으로 저장도 이렇게) — caveduck.js 와 white Log 툴바(sionlog/sltool.js)가 같이 import → 여기 고치면 둘 다
  - **white 케덕 백업도 이 엔진** (`BANG_SITE.cave` = `HOST` · 데이터 white `minjung/caveduck/` 직접 · 보기 설정은 그 index.json view): white 전용 시온 기억(letters.json cave_mem · mem.json) · 모은 글 상자(clips.json) · 턴 골라 넣기 · AI 에피소드(letter.yml caveep) 는 `BAR.mem/clip` · `HOST` 일 때만 (bang 화면엔 안 나옴) · 미분류함 · sigs · OOC 는 white 에선 끔. 북마클릿은 white 바깥 창 → `__cv` 메시지로 안쪽에
  - **MAIN** (`#main` · `#main/YYYY-MM`) = white 저장소 `minjung/caveduck/` 메인 방을 직접 읽고 씀 (`caveduck/white.js` · white 비밀번호로 푼 키는 기기 IndexedDB · white 토큰 `white_gh_token`). 복사본 없음 → 양쪽 동기화. 보기 설정 · 색은 bang 색인.
  - **미분류함** (`#inbox` · `#inbox/<방>`): 북마클릿 → 드림홈 보내기 (메모 · 메인/다른 방과 같은 턴은 안 받음, `data/caveduck/sigs.json`) → 남은 턴 오래된 순 → ✎ 화로 묶기 (시작 턴 → 끝 턴 · 제목 · 시리즈 · 카테고리). 화 = posts.json 글 `{cave:{room,k1,k2,from,to,n}, series, no}` (본문 파일 없음 · `#p=` 에서 같은 틀로 그 턴만). 시리즈 = posts.json `series`. 카테고리 ⊃ 시리즈 ⊃ 화 · 태그 따로. 글 주소 `#카테고리/(시리즈/)YYMMDD-번호` = 같은 카테고리·시리즈·날짜 안 시간 순 (예전 #p=<id> 도 열림) (script.js slugs · id 는 그대로).
- `.github/workflows/vault.yml` + `.github/scripts/vault.py` — 외부 사진 옮기기 · 메타데이터 제거 · 암호화
- `cave-ai.yml` (AI 제안) 도 VAULT_KEY 로 잠긴 방 파일을 풀어 읽고 결과도 잠가서 씀 (vault.py 사용).

## 디자인 규칙
- **글 넣는 칸(input · textarea · 수정 칸) 글자 크기 = 그 화면 기본 글자 크기 그대로** (OOC 13px · 정보 줄 12px …). 16px 처럼 크게 키우지 말 것 · 아이폰 확대가 걱정되면 화면의 maximum-scale(bunny 는 이미 있음) 이나 scale 트릭으로 보이는 크기만 맞춤 · 수정은 보던 모양 그대로 그 자리에서 (칸 테두리 · 크기 바뀌지 않게, 밑에 저장 · 취소만)

## 보안 규칙 (반드시)
1. **data/ 는 README.md 빼고 전부 암호화.** 잠금이 켜진 뒤(`vault.json` 있음)에는 data/ 를 git 으로 평문 커밋하지 말 것 → 기록(history)에 평문이 남음. 글·사진 추가/수정은 사이트(토큰 + 잠금 풀린 상태)에서 하거나, 사용자에게 방법을 물을 것.
2. 글 속 사진(`data/images/`)은 저장 전에 항상 새로 그려서 **메타데이터(EXIF·GPS·기기·시각·색 프로필·주석·원래 파일 이름) 제거**, 이름은 무작위 (`ghdb.js` `putImage` · `vault.py clean_image`).
   - **예외 = 사진 갤러리 '원본 보관'**: 비밀번호로만 보는 bunny 용이라 원본 바이트 그대로 (AI 정보 · 메타데이터 유지) — 대신 파일 통째로 암호화(`gallery.js seal`, 잠금 안 풀렸으면 안 올림) · 이름 · 폴더 무작위. 공개 홈에 낼 때는 메타데이터 지운 사본만.
   - 사진 저장소(`bang-img-*`)도 평문 금지: 사진 · 썸네일 묶음 전부 암호화. 목록(무엇이 어디)은 bang `data/gallery/` 에 잠김.
3. 외부 이미지 링크도 그대로 두지 말 것: `vault.yml` 이 받아서 메타데이터 버리고 `data/images/` 로 옮겨 잠금.
4. 커밋 메시지 · Actions 기록에 글 내용 · 주소 · 파일 이름을 남기지 말 것 (공개).
5. 복구 키 · 비밀번호 · 토큰은 코드 · 커밋 · 대화에 쓰지 말 것.
6. 공개 홈(`index.html`)에는 잠긴 data/ 를 읽는 코드나 비밀번호 · 토큰 칸을 넣지 말 것. 공개할 글 · 사진은 평문 폴더 `pub/` 로 (share.js · 공개글만 · 사진은 메타데이터 지운 사본).

## 토큰 규칙
1. 큰 파일 통째로 Read 금지 (`style.css` 120KB · `vendor/`). `Grep`(-n)으로 위치 찾고 offset/limit 으로.
2. 데이터 · 이미지 · `vendor/` 는 읽지 말 것 (`.ignore`). 형식은 `data/README.md` 만.
3. 수정은 `Edit` 으로 작은 단위.
4. 탐색용 서브에이전트 쓰지 말고 직접 Grep.
5. `.js`/`.css` 고치면 불러오는 HTML 의 `?v=` 숫자 +1 (캐시).
6. 답변은 짧게: 바꾼 것만 한두 줄.
7. git: **수정이 끝나면 묻지 말고 바로 main 에도 올림** (white 와 같음). 작업 브랜치 커밋·push → `git fetch origin main && git merge --no-edit FETCH_HEAD` (사이트·암호화 봇이 쌓은 커밋 합치기) → 브랜치 push → `git push origin <브랜치>:main`. 강제 push 금지.

## AI (Gemini)
- 무료 키: Actions secrets `GEMINI_API_KEY_5` → `_4` → `_3` → `_2` 순서로 씀 (한도 차거나 실패하면 다음 키). 다른 키 이름 쓰지 말 것.
- AI 는 분류 · 제목 제안만. 대화 원문은 절대 안 바꿈.
- 미분류함 'AI 제안' 버튼 → `data/caveduck/ai/req.json` 커밋 → `.github/workflows/cave-ai.yml` (`.github/scripts/cave_ai.py`) → `data/caveduck/ai/<방>.json` · 사이트가 15초마다 확인 · 사람이 '묶기' 눌러야 카드에 채워짐.
