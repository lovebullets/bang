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
   "file": "data/post/memory/260117.html"   // 본문 (없으면 null → 목록에 안 보임)
 } ]
}
```

## post/<게시판>/<아이디>.html — 본문
HTML 문서 통째. 화면에서는 iframe 안에 그대로 보여서 본문 디자인이 스킨과 안 섞임.
사진은 `data/images/…` 로 가리키면 화면이 풀어서 보여 줌.

## images/ — 사진
메타데이터 없이 새로 그린 사진 · 무작위 이름 · 암호화.
