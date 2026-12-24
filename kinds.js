/* ==========================================================================
   kinds.js — 카테고리 양식 한 곳 (bang 뱅.love/bunny · white 갠홈 글 · 갤러리 카테고리가 같이 씀)
   - 카테고리 편집(#cats)의 '목록 모양'은 여기 목록 그대로 → 여기 한 줄 넣으면 두 사이트 다 고를 수 있음
   - 새 양식 넣는 법
       1) 아래 LIST 에 { id, name, group, desc } 한 줄
       2) 그리는 곳: 글 목록이면 script.js itemHtml(style) + site.css/style.css 의 .list-style--<id> · 사진이면 id 를 'ph-' 로 시작 + gallery.js KIND()
       3) shell.js 의 V(버전) 숫자 +1
   - 글쓰기 형식(WRITE)도 같은 곳: 새 글 → 발행 설정 → 형식
   ========================================================================== */
(function () {
    var LIST = [
        // 글 목록 (posts.json 글) — 티스토리 GRAVITY 32 스킨에 있던 모양 전부
        { id: 'webzine', name: '웹진형', group: '글 목록', desc: '제목 · 요약 · 오른쪽 작은 사진 (기본)' },
        { id: 'list', name: '리스트형', group: '글 목록', desc: '제목 · 날짜만 한 줄씩 (로그 · 기록)' },
        { id: 'list-box', name: '박스 리스트형', group: '글 목록', desc: '한 줄씩, 칸으로 묶은 목록' },
        { id: 'thumb', name: '썸네일형', group: '글 목록', desc: '큰 사진 + 제목 · 요약' },
        { id: 'thumb-2', name: '썸네일형 2', group: '글 목록', desc: '왼쪽 사진 + 오른쪽 글' },
        { id: 'gallery', name: '포스터 (갤러리형)', group: '글 목록', desc: '2열 카드 · 사진 위 제목' },
        { id: 'gallery-2', name: '포스터 2 (갤러리형 2)', group: '글 목록', desc: '세로로 긴 포스터 카드' },
        { id: 'gallery-3', name: '포스터 3 (갤러리형 3)', group: '글 목록', desc: '사진만 촘촘한 격자 · 누르면 글' },
        { id: 'lab', name: '클린룸 노트', group: '글 목록', desc: '웨이퍼별 공정 · 노트(글) · 장비 (lab.js)' },
        // 사진 갤러리 (gallery.js · 사진은 사진 저장소 bang-img-* / white-img-* 에 암호화)
        { id: 'ph-cap', name: '데일리 캡처', group: '사진 갤러리', desc: '달력 · 달 → 날짜 → 한 줄씩 (캡처 시간 순)' },
        { id: 'ph-grid', name: '사진 격자', group: '사진 갤러리', desc: '정사각형 격자 · 사진첩 · 낱장' },
        { id: 'ph-wall', name: '사진 벽돌', group: '사진 갤러리', desc: '원래 비율 그대로 벽돌 쌓기' },
        { id: 'ph-trip', name: '여행 지도', group: '사진 갤러리', desc: '지도 핀 · 여행 → 하루 → 30분 묶음 · 장소별 (사진 속 시각 · 위치)' }
    ];
    // 글쓰기 형식 (본문 그리기 = caveduck.js fmt 하나 · bang 과 white 똑같이)
    var WRITE = [
        { id: 'txt', name: '글 (기본)', desc: '나레이션 *…* · 대사 "…" · 메시지 (14:30) [김민정: 내용] · ``` 상태창/마크다운 · > 인용 · 형광펜 ==…==' },
        { id: 'html', name: 'HTML', desc: 'HTML 그대로 (스크립트 · on* 는 빠짐)' }
    ];
    window.BANG_KINDS = {
        list: LIST, write: WRITE,
        styles: LIST.map(function (k) { return [k.id, k.name]; }),   // [id, 이름] (예전 STYLES 모양)
        of: function (id) { return LIST.find(function (k) { return k.id === id; }) || null; },
        isPhoto: function (id) { return /^ph-/.test(id || ''); }
    };
})();
