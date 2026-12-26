/* ==========================================================================
   write.js — 글쓰기 · 글 수정 (화면 통째 · 흰 바탕)
   - 위: [새 글 | 갤러리] 탭 · 이름 · 한 줄 소개 · 요약 줄 + [발행 설정] (누가 · 어디 · 표시 · 태그 · 등장인물 · 목록 사진 · 형식)
   - 툴바 두 줄: ① 보면서 쓰기 ⇄ 마크다운으로 보기 · B I U S · 글자 크기 · 글자색 · 형광 · 제목 · 상자 · 목록 · 사진 · 노래 · 접기 · 링크 · 메시지 · 대사 · 발췌 · ···
                 ② 표 · 구분선 · 정렬 · 장식 · HTML | 폰 폭 · 정리 · 찾기 · ?
   - 아래 막대: 저장 상태(이 기기에 임시 저장) · 글자 수 · 수정 취소 · 발행
   - 글은 글 기호 그대로 저장 (data/README.md)
   - 보면서 쓰기(기본) = write-live.js (E) · 마크다운으로 보기 = 글칸(ta) · 고른 쪽은 기기에 기억(bang_wr_md) · 어느 쪽이든 원문은 늘 ta.value (sync)
     → 넣기 도구는 put · wrap · block · eachLine 이 두 쪽을 같이 봄 · HTML 글은 글칸만 (단추 = 미리보기)
   script.js 가 window.bangWrite.open(id, core) 로 부름 (core: DB · 저장 · 사진 등 script.js 안 기능)
   ========================================================================== */
(function () {
    var C = null, W = null, ENG = new URL('./', document.currentScript.src).href, LIVE = null;   // LIVE = 열려 있는 '보면서 쓰기' 닫기
    function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
    function $(s, el) { return (el || W).querySelector(s); }
    function $$(s, el) { return Array.prototype.slice.call((el || W).querySelectorAll(s)); }
    var I = {
        pen: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',
        size: '<path d="M4 18 9 6l5 12M5.8 14h6.4"/><path d="M18 5v14M15.5 7.5 18 5l2.5 2.5M15.5 16.5 18 19l2.5-2.5"/>',
        down: '<path d="m7 10 5 5 5-5"/>',
        h: '<path d="M6 5v14M18 5v14M6 12h12"/>',
        quote: '<path d="M6 5v14"/><path d="M10 8h9M10 12h9M10 16h6"/>',
        list: '<circle cx="5" cy="7" r="1"/><circle cx="5" cy="12" r="1"/><circle cx="5" cy="17" r="1"/><path d="M9 7h11M9 12h11M9 17h11"/>',
        img: '<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="m4 17 5-4.5 4 3.5 3-2.5 4 3.5"/>',
        play: '<rect x="3.5" y="4.5" width="17" height="15" rx="3"/><path d="m10 9 5 3-5 3z"/>',
        fold: '<path d="M7 4h10v16l-5-4-5 4z"/>',
        link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
        msg: '<path d="M5 5h14a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1h-8l-4 3.5V16H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z"/>',
        talk: '<path d="m9 6 6 6-6 6"/>',
        cut: '<path d="M6 6h12M8 10h8M6 14h12M8 18h8"/>',
        more: '<circle cx="6" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="18" cy="12" r="1"/>',
        table: '<rect x="3.5" y="5" width="17" height="14" rx="1.5"/><path d="M3.5 10h17M3.5 14.5h17M9.5 5v14"/>',
        hr: '<path d="M4 12h16M8 7h8M8 17h8"/>',
        align: '<path d="M4 6h16M7 10h10M4 14h16M7 18h10"/>',
        spark: '<path d="M12 3v5M12 16v5M3 12h5M16 12h5M12 8l1.5 2.5L16 12l-2.5 1.5L12 16l-1.5-2.5L8 12l2.5-1.5z"/>',
        code: '<path d="m8 8-4 4 4 4M16 8l4 4-4 4M14 5l-4 14"/>',
        phone: '<rect x="7" y="3" width="10" height="18" rx="2"/><path d="M11 18h2"/>',
        clear: '<path d="M4 6h12M4 10h9M4 14h6"/><path d="m15 14 5 5M20 14l-5 5"/>',
        find: '<circle cx="11" cy="11" r="6"/><path d="m20 20-4.5-4.5"/>',
        set: '<path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/>',
        undo: '<path d="M9 7 5 11l4 4"/><path d="M5 11h9a5 5 0 0 1 0 10h-2"/>', redo: '<path d="m15 7 4 4-4 4"/><path d="M19 11h-9a5 5 0 0 0 0 10h2"/>',
        x: '<path d="M6 6l12 12M18 6 6 18"/>',
        plus: '<path d="M12 5v14M5 12h14"/>'
    };
    function ic(n) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + (I[n] || '') + '</svg>'; }
    var COLORS = ['#d04978', '#e0607e', '#c2577f', '#237768', '#2f7fb8', '#7a5bb5', '#d27a2c', '#8a8a8e', '#111111'];
    var HLS = ['#fff1b8', '#fdedf4', '#e1f9f1', '#e3eefc', '#efe6fb', '#ffe1cc'];
    var SIZES = [['작게', '.85em'], ['보통', ''], ['크게', '1.15em'], ['아주 크게', '1.35em']];

    function open(id, core) {
        C = core;
        var DB = C.db(), old = id ? DB.posts.find(function (x) { return x.id === id; }) : null;
        if (id && !old) return C.fail('글을 찾지 못했어요');
        var p = JSON.parse(JSON.stringify(old || { board: (C.board && C.board()) || (DB.boards[0] || {}).id, date: C.today() }));   // 새 글: 보던 카테고리 (툴바 글쓰기)
        var S = {   // 지금 고르고 있는 값
            board: p.board, category: p.category || '', date: p.date || C.today(), hidden: old ? !!p.hidden : true, pin: !!p.pin, at: p.at || '',
            tags: (p.tags || []).slice(), chars: JSON.parse(JSON.stringify(p.chars || {})), img: p.img || '', au: p.au || '',
            html: !!(old && old.file && /\.html$/.test(old.file)), newBoard: null, ns: !!p.ns, tp: p.tp || null
        };
        var newFiles = {}, dirty = false, saving = false, live = false, phone = false;
        var draftKey = 'bang_draft_' + (C.draft || '') + (old ? old.id : 'new');   // C.draft: 다른 곳(러브로그)에서 부를 때 임시 저장이 안 섞이게

        if (LIVE) LIVE();
        if (W) W.remove();
        W = document.createElement('div');
        W.className = 'wr';
        W.innerHTML =
            '<button type="button" class="wr-x" data-a="close" aria-label="닫기">' + ic('x') + '</button>' +
            '<div class="wr-in">' +
            '<nav class="wr-tabs"><button type="button" class="on" data-tab="write">' + (old ? '글 수정' : '새 글') + '</button><button type="button" data-tab="galup">갤러리</button><button type="button" data-tab="gal">글 사진</button></nav>' +
            '<div class="wr-pane" data-pane="write">' +
                '<input class="wr-title" placeholder="이름" value="' + esc(p.title || '') + '" autocomplete="off">' +
                '<input class="wr-sum" placeholder="한 줄 소개 (선택) — 목록에 보여요" value="' + esc(p.summary || '') + '" autocomplete="off">' +
                '<div class="wr-meta"><span class="wr-line"></span><button type="button" class="wr-setbtn" data-a="set">' + ic('set') + '<span>발행 설정</span><i>▾</i></button></div>' +
                '<div class="wr-set" hidden></div>' +
                '<div class="wr-tb">' +
                    '<div class="wr-tb1">' +
                        '<button type="button" class="wr-live" data-a="live"><i></i><span></span></button>' +
                        '<button type="button" data-a="undo" class="wr-un" title="되돌리기">' + ic('undo') + '</button><button type="button" data-a="redo" class="wr-un" title="다시">' + ic('redo') + '</button>' +
                        '<button type="button" data-a="b" title="굵게"><b>B</b></button><button type="button" data-a="i" title="기울임"><i class="ser">I</i></button>' +
                        '<button type="button" data-a="u" title="밑줄"><u>U</u></button><button type="button" data-a="s" title="취소선"><s>S</s></button><b class="sep"></b>' +
                        '<button type="button" data-a="size" title="글자 크기">' + ic('size') + '</button><button type="button" data-a="size" class="wr-dd" title="글자 크기">' + ic('down') + '</button>' +
                        '<button type="button" data-a="color" title="글자색"><span class="ca">A</span><i class="bar" style="background:' + COLORS[0] + '"></i></button>' +
                        '<button type="button" data-a="hl" title="형광펜"><i class="hlb"></i></button><b class="sep"></b>' +
                        '<button type="button" data-a="h" title="소제목">' + ic('h') + '</button><button type="button" data-a="quote" title="상자 (상태창 · 포스트잇)">' + ic('quote') + '</button>' +
                        '<button type="button" data-a="list" title="목록">' + ic('list') + '</button><b class="sep"></b>' +
                        '<button type="button" data-a="img" title="사진">' + ic('img') + '</button><button type="button" data-a="bgm" title="노래 · 영상 링크">' + ic('play') + '</button>' +
                        '<button type="button" data-a="fold" title="접기">' + ic('fold') + '</button><button type="button" data-a="link" title="링크">' + ic('link') + '</button>' +
                        '<button type="button" data-a="msg" title="메시지 [이름: …]">' + ic('msg') + '</button>' +
                        '<button type="button" data-a="talk" class="txt" title="대사 줄 (나레 · 민트 · 핑크 · 모브)">' + ic('talk') + '<span>대사</span></button>' +
                        '<button type="button" data-a="cut" class="txt" title="고른 글 → 한 줄 소개">' + ic('cut') + '<span>발췌</span></button>' +
                        '<button type="button" data-a="more" class="wr-more" title="툴바 더 보기">' + ic('more') + '</button>' +
                    '</div>' +
                    '<div class="wr-tb2">' +
                        '<button type="button" data-a="table" class="txt">' + ic('table') + '<span>표</span></button>' +
                        '<button type="button" data-a="hr" class="txt">' + ic('hr') + '<span>구분선</span></button>' +
                        '<button type="button" data-a="align" class="txt">' + ic('align') + '<span>정렬</span></button>' +
                        '<button type="button" data-a="deco" class="txt">' + ic('spark') + '<span>장식</span></button>' +
                        '<button type="button" data-a="html" class="txt">' + ic('code') + '<span>HTML</span></button><b class="sep"></b>' +
                        '<button type="button" data-a="phone" class="txt">' + ic('phone') + '<span>폰 폭</span></button>' +
                        '<button type="button" data-a="clear" class="txt">' + ic('clear') + '<span>정리</span></button>' +
                        '<button type="button" data-a="find" class="txt">' + ic('find') + '<span>찾기</span></button>' +
                        '<button type="button" data-a="help" class="wr-help" title="글 기호">?</button>' +
                    '</div>' +
                    '<div class="wr-find" hidden><input class="wr-fq" placeholder="찾기"><input class="wr-fr" placeholder="바꾸기"><button type="button" data-a="fnext">다음</button><button type="button" data-a="frep">바꾸기</button><button type="button" data-a="fall">모두</button><span class="wr-fn"></span></div>' +
                '</div>' +
                '<div class="wr-body"><textarea class="wr-ta" spellcheck="false" placeholder="불러오는 중…"></textarea><div class="wr-rich" hidden></div><div class="wr-prev" hidden></div></div>' +
            '</div>' +
            '<div class="wr-pane" data-pane="gal" hidden><div class="wr-galtop"><span>저장소에 올린 사진 · 누르면 글에 넣어요</span><button type="button" data-a="galup">' + ic('plus') + '<span>올리기</span></button></div><div class="wr-gal"></div></div>' +
            '</div>' +
            '<div class="wr-bar"><span class="wr-state"><i></i><b>저장 전</b></span><span class="wr-cnt"></span><button type="button" class="wr-cancel" data-a="close">' + (old ? '수정 취소' : '취소') + '</button><button type="button" class="wr-pub" data-a="pub">발행</button></div>' +
            '<div class="wr-pop" hidden></div>';
        document.body.appendChild(W);
        document.documentElement.classList.add('wr-open');
        var ta = $('.wr-ta'), prev = $('.wr-prev'), rich = $('.wr-rich'), E = null, tp = null, syncT = 0;   // E = 보면서 쓰기 편집기 (없으면 글칸)

        /* ---------- 요약 줄 · 발행 설정 ---------- */
        var boards = function () { return DB.boards.concat(S.newBoard ? [S.newBoard] : []); };
        var boardName = function (b) { var x = boards().find(function (y) { return y.id === b; }); return x ? x.name : b; };
        var fmtD = function (d) { return d ? d.replace(/-/g, '.') : ''; };
        function line() {
            var b = boards().find(function (y) { return y.id === S.board; }) || {}, cat = S.category && b.cats ? b.cats[S.category] : '';
            $('.wr-line').innerHTML = '<b>' + esc(boardName(S.board) + (cat ? ' / ' + cat : '')) + '</b> · ' + (S.hidden ? '비공개' : '공개') + (S.pin ? ' · 고정' : '') +
                ' · ' + esc(fmtD(S.date)) + (S.at ? ' ' + esc(S.at.slice(11, 16)) + ' 예약' : '') + ' · ' +
                (S.tags.length ? esc(S.tags.map(function (t) { return '#' + t; }).join(' ')) : '<span class="mute">태그 없음</span>') + (S.html ? ' · HTML' : '');
        }
        function setPanel() {
            var b = boards().find(function (y) { return y.id === S.board; }) || {}, cats = b.cats || {};
            var chRows = Object.keys(S.chars).map(function (k) {
                var c = S.chars[k] || {};
                return '<div class="wr-ch" data-k="' + esc(k) + '"><button type="button" class="wr-chav" data-a="chimg"' + (c.img ? ' data-bg="' + esc(c.img) + '"' : '') + ' aria-label="프사">' + (c.img ? '' : ic('plus')) + '</button>' +
                    '<input class="wr-chk" value="' + esc(k) + '" placeholder="이름표 (민트)"><input class="wr-chn" value="' + esc(c.name || '') + '" placeholder="보이는 이름"><button type="button" class="wr-chx" data-a="chdel" aria-label="빼기">' + ic('x') + '</button></div>';
            }).join('');
            $('.wr-set').innerHTML =
                '<div class="wr-sr"><label>누가</label><div class="wr-seg"><button type="button" data-a="pub0"' + (!S.hidden ? ' class="on"' : '') + '>공개</button><button type="button" data-a="pub1"' + (S.hidden ? ' class="on"' : '') + '>비공개</button></div><small>비공개는 글쓰기가 켜진 기기에서만 보여요</small></div>' +
                '<div class="wr-sr"><label>어디</label><div class="wr-where"><select class="wr-board">' + boards().map(function (x) { return '<option value="' + esc(x.id) + '"' + (x.id === S.board ? ' selected' : '') + '>' + esc(x.name) + '</option>'; }).join('') + '</select>' +
                    (Object.keys(cats).length ? '<select class="wr-cat"><option value="">분류 없음</option>' + Object.keys(cats).map(function (c) { return '<option value="' + esc(c) + '"' + (c === S.category ? ' selected' : '') + '>' + esc(cats[c]) + '</option>'; }).join('') + '</select>' : '') +
                    '<button type="button" class="wr-sq" data-a="newboard" title="게시판 추가">' + ic('plus') + '</button><input type="date" class="wr-date" value="' + esc(S.date) + '"></div></div>' +
                '<div class="wr-sr"><label>표시</label><div class="wr-chips"><button type="button" data-a="pin"' + (S.pin ? ' class="on"' : '') + '>고정</button><button type="button" data-a="sched"' + (S.at ? ' class="on"' : '') + '>시간 지정</button>' +
                    (S.at ? '<input type="datetime-local" class="wr-at" value="' + esc(S.at.slice(0, 16)) + '">' : '') + '</div></div>' +
                '<div class="wr-sr"><label>태그</label><div class="wr-tags">' + S.tags.map(function (t, i) { return '<span class="wr-tag">#' + esc(t) + '<button type="button" data-a="tagdel" data-i="' + i + '">×</button></span>'; }).join('') +
                    '<input class="wr-tagin" placeholder="태그 (선택) — 쉼표나 엔터로 추가" autocomplete="off"><div class="wr-tagsg" hidden></div></div></div>' +
                '<div class="wr-sr top"><label>등장인물</label><div class="wr-chs">' + chRows + '<button type="button" class="wr-chadd" data-a="chadd">' + ic('plus') + '<span>추가</span></button>' +
                    '<small>이름표(민트 · 핑크 · 모브 · 방송…) → 보이는 이름 · 프사 · 프사가 있으면 말풍선 모드에서 말풍선</small></div></div>' +
                '<div class="wr-sr"><label>목록 사진</label><div class="wr-thumb"><button type="button" class="wr-thumbb" data-a="thumb"' + (S.img ? ' data-bg="' + esc(S.img) + '"' : '') + '>' + (S.img ? '' : ic('img')) + '</button>' +
                    '<input class="wr-img" value="' + esc(S.img) + '" placeholder="주소 붙여넣기 또는 눌러서 올리기">' + (S.img ? '<button type="button" class="wr-sq" data-a="thumbdel">' + ic('x') + '</button>' : '') + '</div>' + (C.thumbOpt ? '<div class="wr-chips wr-tho"><button type="button" data-a="ns"' + (S.ns ? ' class="on"' : '') + '>목록에서 숨기기</button>' + (S.img && !S.ns ? '<label>가로 <input type="range" class="wr-tp" data-i="0" value="' + (S.tp ? S.tp[0] : 50) + '"></label><label>세로 <input type="range" class="wr-tp" data-i="1" value="' + (S.tp ? S.tp[1] : 50) + '"></label>' : '') + '</div>' : '') + '</div>' +
                '<div class="wr-sr"><label>AU</label><input class="wr-au" value="' + esc(S.au) + '" placeholder="(선택) AU 설정 이름"></div>' +
                '<div class="wr-sr"><label>형식</label><div class="wr-chips"><button type="button" data-a="fmt"' + (S.html ? ' class="on"' : '') + '>HTML로 쓰기</button><button type="button" data-a="htmlfile">↥ HTML 파일</button></div></div>';
            fill($('.wr-set')); if (C.thumbOpt && S.tp) $('.wr-thumbb').style.backgroundPosition = S.tp[0] + '% ' + S.tp[1] + '%';
        }
        /* 태그 추천: 쓰던 태그 (많이 쓴 순) · 치는 글자가 들어 있는 것만 */
        function tagHint() {
            var ti = $('.wr-tagin'), bx = $('.wr-tagsg'); if (!ti || !bx) return; var q = ti.value.trim().replace(/^#/, '').toLowerCase(), n = {};
            C.db().posts.forEach(function (p) { (p.tags || []).forEach(function (t) { n[t] = (n[t] || 0) + 1; }); });
            var l = Object.keys(n).filter(function (t) { return S.tags.indexOf(t) < 0 && t.toLowerCase().indexOf(q) > -1; }).sort(function (a, b) { return n[b] - n[a]; }).slice(0, 10);
            bx.hidden = !l.length; bx.innerHTML = l.map(function (t) { return '<button type="button" data-a="tagadd" data-t="' + esc(t) + '">#' + esc(t) + '</button>'; }).join('');
        }
        W.addEventListener('focusin', function (e) { if (e.target.classList.contains('wr-tagin')) tagHint(); });
        W.addEventListener('pointerdown', function (e) { if (e.target.closest('.wr-tagsg')) e.preventDefault(); });
        W.addEventListener('mousedown', function (e) { if (e.target.closest('.wr-tagsg')) e.preventDefault(); });
        function fill(el) { $$('[data-bg]', el).forEach(function (x) { C.imgUrl(x.getAttribute('data-bg')).then(function (u) { if (u) x.style.backgroundImage = 'url("' + u + '")'; }); }); }

        /* ---------- 상태 · 임시 저장 ---------- */
        var st = $('.wr-state');
        function state(t, cls) { st.className = 'wr-state' + (cls ? ' ' + cls : ''); st.querySelector('b').textContent = t; }
        var draftT = 0;
        function saveDraft() { try { localStorage.setItem(draftKey, JSON.stringify({ t: $('.wr-title').value, s: $('.wr-sum').value, b: ta.value, S: S, at: Date.now() })); } catch (e) {} }
        function changed() {
            dirty = true; state('저장 전', 'dirty');
            $('.wr-cnt').textContent = ta.value.replace(/\s/g, '').length.toLocaleString() + '자';
            clearTimeout(draftT);
            draftT = setTimeout(function () {
                saveDraft(); var d = new Date(); state('이 기기에 임시 저장 ' + d.getHours() + ':' + ('0' + d.getMinutes()).slice(-2), 'draft');
            }, 800);
            if (live) livePrev();
        }
        function sync() { clearTimeout(syncT); syncT = 0; if (!E) return; var v = E.value(); if (v !== ta.value) { ta.value = v; changed(); } }   // 보면서 쓴 것 → 원문
        function grow() { if (E) return; ta.style.height = 'auto'; ta.style.height = Math.max(ta.scrollHeight + 2, window.innerHeight * .45) + 'px'; }

        /* ---------- 본문 넣기 도구 ---------- */
        function sel() { return { a: ta.selectionStart, b: ta.selectionEnd, v: ta.value }; }
        function put(text, a, b, selA, selB) {
            if (E) { E.type(text); return; }
            ta.focus(); ta.setSelectionRange(a, b);
            if (!document.execCommand || !document.execCommand('insertText', false, text)) ta.setRangeText(text, a, b, 'end');   // execCommand: 되돌리기(⌘Z)가 됨
            if (selA != null) ta.setSelectionRange(selA, selB);
            grow(); changed();
        }
        function wrap(l, r, ph) {
            if (E) { E.keep(); var sp = /^<span style="([\w-]+):([^"]*)">$/.exec(l), k = { '**': 'b', '<i>': 'i', '++': 'u', '~~': 's', '==': 'hl' }[l]; if (sp) E.css(sp[1], sp[2]); else if (k) E.act(k); return; }
            var x = sel(), t = x.v.slice(x.a, x.b) || ph || '';
            if (x.v.slice(x.a - l.length, x.a) === l && x.v.slice(x.b, x.b + r.length) === r) return put(t, x.a - l.length, x.b + r.length, x.a - l.length, x.a - l.length + t.length);   // 이미 감싸져 있으면 벗기기
            put(l + t + r, x.a, x.b, x.a + l.length, x.a + l.length + t.length);
        }
        function lineRange() { var x = sel(), a = x.v.lastIndexOf('\n', x.a - 1) + 1, e = x.v.indexOf('\n', x.b); if (e < 0) e = x.v.length; return { a: a, b: e, t: x.v.slice(a, e) }; }
        function eachLine(fn) { if (E) { E.keep(); return E.lines(fn); } var r = lineRange(), out = r.t.split('\n').map(fn).join('\n'); put(out, r.a, r.b, r.a, r.a + out.length); }
        function block(t, edit) {   // 줄 단위 덩어리: 앞뒤 빈 줄 맞춰서 · edit = 넣고 바로 원문 고치기 (카드)
            if (E) { E.keep(); var bl = E.insert(t); if (edit) E.edit(bl); return; }
            var x = sel(), pre = x.a > 0 && x.v[x.a - 1] !== '\n' ? '\n\n' : (x.a > 1 && x.v[x.a - 2] !== '\n' ? '\n' : ''), post = x.v[x.b] && x.v[x.b] !== '\n' ? '\n\n' : '\n';
            put(pre + t + post, x.a, x.b, x.a + pre.length + t.length, x.a + pre.length + t.length);
        }
        function role(k) {
            eachLine(function (l) {
                if (!l.trim()) return l;
                var lead = (/^\s*/.exec(l) || [''])[0], body = l.trim().replace(/^(#{1,3}|>|[-•])\s+/, '').replace(/^(민트|핑크|모브)\s*[:：]\s*/, '');
                if (/^\*[^*]+\*$/.test(body)) body = body.slice(1, -1);
                if (tp) body = body.replace(/^(?:\*\*[^*|]+\*\*|[^*|"“”]{1,40}?)\s*\|\s*(?=["“])/, '');
                if (k.slice(0, 3) === 'dl:') return lead + k.slice(3) + ' | ' + (/^["“]/.test(body) ? body : '"' + body + '"');   // 하비에르: 이름 | "대사"
                if (k === 'nar') return lead + '*' + body + '*';
                if (k === 'plain') return lead + body.replace(/^["“「『]([\s\S]*)["”」』]$/, '$1');
                if (k === 'talk') return lead + (/^["“「『]/.test(body) ? body : '"' + body + '"');   // 기본 대사 = 따옴표 (이름 없이)
                return lead + k + ': ' + body;
            });
        }
        function pop(btn, html, onPick) {
            var pp = $('.wr-pop'); pp.innerHTML = html; pp.hidden = false;
            var r = btn.getBoundingClientRect(), w = Math.min(pp.offsetWidth || 200, window.innerWidth - 16);
            pp.style.left = Math.max(8, Math.min(r.left, window.innerWidth - w - 8)) + 'px'; pp.style.top = (r.bottom + 6) + 'px';
            pp.onclick = function (e) { var b = e.target.closest('[data-v]'); if (!b) return; pp.hidden = true; onPick(b.getAttribute('data-v'), b); };
        }
        function closePop() { $('.wr-pop').hidden = true; }
        var lastColor = COLORS[0];
        function pickFiles(accept, multi, cb) { var inp = document.createElement('input'); inp.type = 'file'; inp.accept = accept; inp.multiple = !!multi; inp.onchange = function () { cb([].slice.call(inp.files)); }; inp.click(); }
        async function upload(files) {
            var repo = await C.repo(); if (!repo) return [];
            var out = [];
            for (var i = 0; i < files.length; i++) {
                state('사진 정리해서 올리는 중… (' + (i + 1) + '/' + files.length + ')', 'busy');
                var r = await repo.putImage(files[i], function (s) { state('GitHub 대기 ' + s + '초…', 'busy'); });
                newFiles[r.path] = r.sha; C.local(r.path, URL.createObjectURL(files[i])); out.push(r.path);
            }
            state('사진은 발행할 때 같이 올라가요', 'dirty');
            return out;
        }
        var livePrevT = 0;
        function livePrev() { clearTimeout(livePrevT); livePrevT = setTimeout(function () { C.mount(prev, S.html ? '```\n' + ta.value + '\n```' : ta.value, { chars: S.chars, view: p.view }); }, 250); }
        function setLive(on) {   // HTML 글 미리보기
            live = on; W.classList.toggle('live', on); prev.hidden = !on; if (on) livePrev(); face();
        }
        /* ---------- 보면서 쓰기 ⇄ 마크다운으로 보기 ---------- */
        function face() {
            var b = $('.wr-live'), t = S.html ? ['pen', '미리보기'] : E ? ['code', '마크다운으로 보기'] : ['pen', '보면서 쓰기로'];
            b.innerHTML = ic(t[0]) + '<span>' + t[1] + '</span>'; b.classList.toggle('on', live); W.classList.toggle('rich', !!E);
        }
        function shutLive() { clearTimeout(syncT); if (E) { E.close(); E = null; } rich.hidden = true; LIVE = null; }
        async function setRich(on) {
            var me = W; if (on === !!E) return face();
            if (!on) { sync(); shutLive(); ta.hidden = false; face(); grow(); return; }
            var M; try { var z = await Promise.all([import(ENG + 'write-live.js?v=1'), C.live && !tp ? C.live() : tp]); M = z[0]; tp = z[1] || null; } catch (er) { console.error('[write]', er); if (W === me) { face(); grow(); state('보면서 쓰기를 못 불러왔어요 · 마크다운으로 써 주세요', 'err'); } return; }
            if (W !== me || E || S.html) return;
            if (live) setLive(false);
            rich.hidden = false; ta.hidden = true;
            E = M.open({ box: rich, wr: W, src: ta.value, chars: function () { return S.chars; }, img: C.imgUrl, tp: tp, note: function (t) { state(t, 'dirty'); }, change: function () { clearTimeout(syncT); syncT = setTimeout(sync, 120); }, items: ITEMS, pick: pickItem,
                color: function (b, k) { run(k === 'h' ? 'hl' : 'color', b); }, link: function () { run('link'); } });
            LIVE = shutLive; face();
        }
        var ITEMS = [['img', '사진', 'image'], ['msg', '메시지 [이름: …]', '대화 카톡 문자 chat'], ['role:talk', '대사 "…"', '따옴표'], ['role:nar', '나레이션 (기울임)', '지문'], ['role:민트', '민트 대사', ''], ['role:핑크', '핑크 대사', ''], ['role:모브', '모브 대사', ''],
            ['line:# ', '제목 크게', 'h1'], ['line:## ', '제목 중간', 'h2'], ['line:### ', '제목 작게', 'h3'], ['line:> ', '상자 · 인용', 'quote 상태창 포스트잇'], ['line:- ', '목록', 'list'], ['hr', '구분선', 'line'], ['fold', '접기', 'fold 더보기'], ['table', '표', 'table'],
            ['line:@@ ', '가운데 작은 글', '캡션 caption 정렬'], ['line:@@> ', '오른쪽 작은 글', '읽음 정렬'], ['bgm', '노래 · 영상', 'music youtube bgm'], ['html', 'HTML', 'code']];
        function pickItem(k, at) {   // '/' 메뉴에서 고른 것
            if (k.slice(0, 3) === 'dl:') return role(k); if (k.slice(0, 5) === 'role:') return role(k.slice(5));
            if (k.slice(0, 5) === 'line:') return eachLine(function (l) { return k.slice(5) + l; });
            run(k, { getBoundingClientRect: at.getBoundingClientRect, getAttribute: function () { return null; }, classList: { toggle: function () {} } });
        }
        // 찾기
        function find(dir) {
            var q = $('.wr-fq').value; if (!q) return;
            if (E) { var en = E.find(q, 1); $('.wr-fn').textContent = en ? en + '개' : '없어요'; return; }
            var v = ta.value, from = ta.selectionEnd, i = v.indexOf(q, from); if (i < 0) i = v.indexOf(q);
            var n = v.split(q).length - 1; $('.wr-fn').textContent = n ? n + '개' : '없어요';
            if (i > -1) { ta.focus(); ta.setSelectionRange(i, i + q.length); }
        }

        /* ---------- 갤러리 ---------- */
        async function gallery() {
            var g = $('.wr-gal'); g.innerHTML = '<p class="wr-mute">불러오는 중…</p>';
            var repo = await C.repo(); if (!repo) { g.innerHTML = '<p class="wr-mute">글쓰기(자물쇠)를 켜면 보여요</p>'; return; }
            try {
                var list = await repo.api('/contents/data/images', { allow404: true }) || [];
                var used = {}; C.db().posts.forEach(function (x) { if (x.img) used[x.img] = 1; });
                var files = list.filter(function (f) { return f.type === 'file' && /\.(jpe?g|png|gif|webp)$/i.test(f.name); }).map(function (f) { return f.path; });
                Object.keys(newFiles).forEach(function (k) { if (files.indexOf(k) < 0) files.unshift(k); });
                g.innerHTML = files.length ? files.map(function (f) { return '<button type="button" class="wr-gi" data-a="galpick" data-p="' + esc(f) + '" data-bg="' + esc(f) + '"></button>'; }).join('') : '<p class="wr-mute">아직 올린 사진이 없어요</p>';
                fill(g);
            } catch (e) { g.innerHTML = '<p class="wr-mute">못 불러왔어요 · ' + esc(e.message) + '</p>'; }
        }
        function tab(t) {
            $$('.wr-tabs button').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-tab') === t); });
            $$('.wr-pane').forEach(function (x) { x.hidden = x.getAttribute('data-pane') !== t; });
            if (t === 'gal') gallery();
        }

        /* ---------- 닫기 · 발행 ---------- */
        async function close(force) {
            if (!force && dirty && !await bangAsk.yes('쓰던 글을 닫을까요?\n(이 기기에 임시 저장돼 있어서 다음에 열면 이어 쓸 수 있어요)')) return;
            if (!W) return;
            if (syncT) { sync(); if (dirty) { clearTimeout(draftT); saveDraft(); } }
            shutLive(); W.remove(); W = null; document.documentElement.classList.remove('wr-open');
            window.removeEventListener('beforeunload', guard);
            C.back(old ? '#p=' + old.id : '#');
        }
        function guard(e) { if (dirty) { e.preventDefault(); e.returnValue = ''; } }
        window.addEventListener('beforeunload', guard);
        async function publish() {
            if (saving) return;
            var repo; try { repo = await C.repo(); } catch (er) { return bangAsk.say(er.message); }
            if (!repo || saving || !W) return;
            sync(); saving = true; W.classList.add('busy'); state('발행 중…', 'busy');
            try {
                var title = $('.wr-title').value.trim() || '(제목 없음)', board = S.board, date = S.date || C.today();
                var nid = old ? old.id : (function () {
                    var base = board + '/' + date.replace(/-/g, '').slice(2), n = base, k = 2;
                    while (C.db().posts.some(function (x) { return x.id === n; })) n = base + '_' + (k++);
                    return n;
                })();
                var ext = S.html ? '.html' : '.txt', file = old && old.file && new RegExp('\\' + ext + '$').test(old.file) && old.board === board ? old.file : 'data/post/' + board + '/' + nid.split('/').pop() + ext;
                var files = Object.assign({}, newFiles), text = {};
                text[file] = S.html ? ta.value : ta.value.replace(/\r/g, '').replace(/\s+$/, '') + '\n';
                if (old && old.file && old.file !== file) files[old.file] = null;
                var chars = {}; Object.keys(S.chars).forEach(function (k) { var c = S.chars[k] || {}; if (!k.trim()) return; var o = {}; if (c.name) o.name = c.name; if (c.img) o.img = c.img; chars[k.trim()] = o; });
                var entry = { id: nid, board: board, category: S.category, tags: S.tags, title: title, summary: $('.wr-sum').value.trim(), date: date, img: S.img, au: S.au.trim(), chars: chars, file: file, hidden: S.hidden, pin: S.pin, at: S.at };
                if (C.thumbOpt) { entry.ns = S.ns; entry.tp = S.img && S.tp && (S.tp[0] !== 50 || S.tp[1] !== 50) ? S.tp : null; }
                var nb = S.newBoard;
                var res = await repo.commit((old ? '글' : '새 글') + ': 저장', files, { 'data/posts.json': { fallback: { boards: [], posts: [] }, mutate: function (db) {
                    if (nb && !db.boards.some(function (x) { return x.id === nb.id; })) db.boards.push(nb);
                    var i = db.posts.findIndex(function (x) { return x.id === nid; });
                    var next = Object.assign({}, i > -1 ? db.posts[i] : {}, entry);
                    ['category', 'summary', 'img', 'au', 'at'].forEach(function (k) { if (!next[k]) delete next[k]; });
                    ['hidden', 'pin'].forEach(function (k) { if (!next[k]) delete next[k]; });
                    if (!next.tags.length) delete next.tags;
                    if (!Object.keys(next.chars).length) delete next.chars;
                    if (next.img !== (old && old.img)) delete next.img_pos;
                    if (!next.img) delete next.img_pos;
                    if (i > -1) db.posts[i] = next; else db.posts.unshift(next);
                    if (C.number) C.number(db);   // 고유번호 (새 글 · 아직 번호 없는 글)
                    return db;
                } } }, function (s) { state('GitHub 대기 ' + s + '초…', 'busy'); }, text);
                C.saved(res['data/posts.json'], file, text[file]);
                try { localStorage.removeItem(draftKey); } catch (e) {}
                dirty = false; saving = false; clearTimeout(draftT); shutLive();
                W.remove(); W = null; document.documentElement.classList.remove('wr-open'); window.removeEventListener('beforeunload', guard);
                C.back('#p=' + nid);
            } catch (er) {
                console.error('[write]', er); saving = false; W.classList.remove('busy');
                state('발행 못 했어요 · ' + er.message, 'err');
            }
        }

        /* ---------- 눌렀을 때 ---------- */
        W.addEventListener('click', async function (e) {
            if (!e.target.closest('.wr-pop') && !e.target.closest('[data-a="size"],[data-a="color"],[data-a="hl"],[data-a="talk"],[data-a="align"],[data-a="deco"],[data-a="help"]')) closePop();
            var t = e.target.closest('[data-tab]');
            if (t && t.getAttribute('data-tab') === 'galup') {   // 갤러리 = 사진 갤러리에 올리기 화면 (쓰던 글은 이 기기에 임시 저장)
                if (dirty && !await bangAsk.yes('갤러리 올리기로 갈까요?\n(쓰던 글은 이 기기에 임시 저장돼서 다음에 이어 쓸 수 있어요)')) return;
                close(true); location.hash = 'upload'; return;
            }
            if (t) return tab(t.getAttribute('data-tab'));
            var b = e.target.closest('[data-a]'); if (!b) return;
            return run(b.getAttribute('data-a'), b);
        });
        async function run(a, b) {
            var x;
            b = b || $('.wr-live');
            if (a === 'close') return close();
            if (a === 'pub') return publish();
            if (a === 'set') { var sp = $('.wr-set'); sp.hidden = !sp.hidden; b.classList.toggle('on', !sp.hidden); if (!sp.hidden) setPanel(); return; }
            // 발행 설정
            if (a === 'pub0' || a === 'pub1') { S.hidden = a === 'pub1'; setPanel(); line(); return changed(); }
            if (a === 'pin') { S.pin = !S.pin; setPanel(); line(); return changed(); }
            if (a === 'sched') { if (S.at) S.at = ''; else { var d = new Date(Date.now() + 3600e3), z = function (n) { return ('0' + n).slice(-2); }; S.at = d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate()) + 'T' + z(d.getHours()) + ':00'; } setPanel(); line(); return changed(); }
            if (a === 'tagdel') { S.tags.splice(+b.getAttribute('data-i'), 1); setPanel(); line(); return changed(); }
            if (a === 'tagadd') { var tn = b.getAttribute('data-t'); $('.wr-tagin').value = ''; if (S.tags.indexOf(tn) < 0) S.tags.push(tn); setPanel(); line(); changed(); $('.wr-tagin').focus(); return; }
            if (a === 'ns') { S.ns = !S.ns; setPanel(); return changed(); }
            if (a === 'newboard') {
                var nb = await bangAsk.ask({ title: '새 게시판', fields: [{ label: '이름' }, { label: '주소에 쓸 영어 이름', ph: '예: au, ooc', raw: 1 }], ok: '만들기' }); if (!nb || !nb[0].trim()) return;
                var nm = nb[0], idv = nb[1].trim().toLowerCase().replace(/[^a-z0-9_-]/g, '');
                if (!idv || boards().some(function (y) { return y.id === idv; })) return bangAsk.say('영어 이름이 없거나 이미 있어요');
                S.newBoard = { id: idv, name: nm.trim() }; S.board = idv; S.category = ''; setPanel(); line(); return changed();
            }
            if (a === 'chadd') { var k = '이름표' + (Object.keys(S.chars).length + 1); S.chars[k] = {}; setPanel(); return changed(); }
            if (a === 'chdel') { delete S.chars[b.closest('.wr-ch').getAttribute('data-k')]; setPanel(); return changed(); }
            if (a === 'chimg') { var ck = b.closest('.wr-ch').getAttribute('data-k'); return pickFiles('image/*', false, function (fs) { upload(fs.slice(0, 1)).then(function (ps) { if (ps[0]) { S.chars[ck] = Object.assign({}, S.chars[ck], { img: ps[0] }); setPanel(); changed(); } }).catch(function (er) { state('사진 실패: ' + er.message, 'err'); }); }); }
            if (a === 'thumb') return pickFiles('image/*', false, function (fs) { upload(fs.slice(0, 1)).then(function (ps) { if (ps[0]) { S.img = ps[0]; setPanel(); changed(); } }).catch(function (er) { state('사진 실패: ' + er.message, 'err'); }); });
            if (a === 'thumbdel') { S.img = ''; setPanel(); return changed(); }
            if (a === 'fmt') { S.html = !S.html; W.classList.toggle('html', S.html); setPanel(); line(); if (live) setLive(false); await setRich(!S.html && !MD()); return changed(); }
            if (a === 'htmlfile') return pickFiles('.html,.htm,text/html', false, function (fs) { if (!fs[0]) return; fs[0].text().then(async function (t) { S.html = true; await setRich(false); W.classList.add('html'); ta.value = t; grow(); setPanel(); line(); changed(); }); });
            // 툴바 ①
            if (a === 'live') { if (S.html) return setLive(!live); try { if (E) localStorage.setItem('bang_wr_md', '1'); else localStorage.removeItem('bang_wr_md'); } catch (er) {} await setRich(!E); if (E) E.focus(); else ta.focus({ preventScroll: true }); return; }
            if (a === 'undo' || a === 'redo') { if (E) return E.act(a); ta.focus(); document.execCommand(a); return; }
            if (a === 'b') return wrap('**', '**', '굵게');
            if (a === 'i') return wrap('<i>', '</i>', '기울임');
            if (a === 'u') return wrap('++', '++', '밑줄');
            if (a === 's') return wrap('~~', '~~', '취소선');
            if (a === 'size') return pop(b, '<div class="wr-menu">' + SIZES.map(function (z) { return '<button type="button" data-v="' + z[1] + '" style="font-size:' + (z[1] || '1em') + '">' + z[0] + '</button>'; }).join('') + '</div>', function (v) { if (v || E) wrap('<span style="font-size:' + v + '">', '</span>', '글자'); });
            if (a === 'color') return pop(b, '<div class="wr-sw">' + COLORS.map(function (c) { return '<button type="button" data-v="' + c + '" style="background:' + c + '"></button>'; }).join('') + '<label class="wr-swc"><input type="color" value="' + lastColor + '"><span>직접</span></label></div>', function (v) {
                lastColor = v; $('.wr-tb1 .bar').style.background = v; wrap('<span style="color:' + v + '">', '</span>', '글자');
            }) || setTimeout(function () { var ci = $('.wr-swc input'); if (ci) ci.onchange = function () { closePop(); lastColor = ci.value; $('.wr-tb1 .bar').style.background = ci.value; wrap('<span style="color:' + ci.value + '">', '</span>', '글자'); }; }, 0);
            if (a === 'hl') return pop(b, '<div class="wr-sw">' + '<button type="button" data-v="==" class="wr-swhl">==</button>' + HLS.map(function (c) { return '<button type="button" data-v="' + c + '" style="background:' + c + '"></button>'; }).join('') + '</div>', function (v) {
                if (v === '==') wrap('==', '==', '형광'); else wrap('<span style="background-color:' + v + '">', '</span>', '형광');
            });
            if (a === 'h' && E) { E.keep(); return E.act('h'); }
            if (a === 'list' && E) { E.keep(); return E.act('l'); }
            if (a === 'h') return eachLine(function (l) { var m = /^(#{1,3})\s+/.exec(l); if (!m) return '# ' + l; if (m[1].length >= 3) return l.slice(m[0].length); return '#' + l; });
            if (a === 'quote') return eachLine(function (l) { return /^>\s?/.test(l) ? l.replace(/^>\s?/, '') : '> ' + l; });
            if (a === 'list') return eachLine(function (l) { return /^[-•]\s+/.test(l) ? l.replace(/^[-•]\s+/, '') : (l.trim() ? '- ' + l : l); });
            if (a === 'img') return pickFiles('image/*', true, function (fs) { upload(fs).then(function (ps) { if (ps.length) block(ps.map(function (y) { return '![](' + y + ')'; }).join('\n')); }).catch(function (er) { state('사진 실패: ' + er.message, 'err'); }); });
            if (a === 'bgm') { var bg = await bangAsk.ask({ title: '노래 · 영상 넣기', fields: [{ label: '주소 (유튜브 등)', ph: 'https://', raw: 1 }, { label: '제목', ph: 'BGM' }], ok: '넣기' }), u = bg && bg[0]; if (!u || !/^https?:\/\//.test(u.trim())) return; var tt = bg[1].trim() || 'BGM'; return block('♪ ' + tt + ' | ' + u.trim()); }
            if (a === 'fold' && E) { var ft = await bangAsk.get('접기 제목', '더 보기', { ok: '넣기' }); if (ft == null) return; E.keep(); var fw = function (t) { return '+++ ' + (ft.trim() || '더 보기') + '\n' + t + '\n+++'; }; if (!E.say().trim() || !E.hug(fw)) block(fw('접힌 글'), 1); return; }
            if (a === 'fold') { x = sel(); var inner = x.v.slice(x.a, x.b) || '접힌 글'; var ttl = await bangAsk.get('접기 제목', '더 보기', { ok: '넣기' }); if (ttl == null) return; return put('+++ ' + (ttl || '더 보기') + '\n' + inner + '\n+++', x.a, x.b); }
            if (a === 'link') { var lu = await bangAsk.get('링크 주소', '', { ph: 'https://', raw: 1, ok: '넣기' }); if (!lu || !/^https?:\/\//.test(lu.trim())) return; if (E) { var lt = E.say(); return E.type((lt && !/\s$/.test(lt) ? ' ' : '') + lu.trim()); } x = sel(); return put((x.v.slice(x.a, x.b) ? x.v.slice(x.a, x.b) + ' ' : '') + lu.trim(), x.a, x.b); }
            if (a === 'msg') {
                var names = ['민트', '핑크'].map(function (k) { return (S.chars[k] && S.chars[k].name) || ({ 민트: '하시온', 핑크: '김민정' })[k]; });
                return pop(b, '<div class="wr-menu">' + names.map(function (n) { return '<button type="button" data-v="' + esc(n) + '">[' + esc(n) + ': …]</button>'; }).join('') + '</div>', function (n) {
                    if (E) { var mw = function (t) { return '[' + n + ': ' + t + ']'; }; if (!E.say().trim() || !E.hug(mw)) block(mw('메시지'), 1); return; }
                    x = sel(); var body = x.v.slice(x.a, x.b) || '메시지'; var tx = '[' + n + ': ' + body + ']'; var pre = x.a > 0 && x.v[x.a - 1] !== '\n' ? '\n' : '';
                    put(pre + tx, x.a, x.b, x.a + pre.length + n.length + 3, x.a + pre.length + n.length + 3 + body.length);
                });
            }
            if (a === 'talk') return pop(b, '<div class="wr-menu">' + [['talk', '대사 "…" (기본)'], ['nar', '나레이션 *…*'], ['민트', '민트: 대사'], ['핑크', '핑크: 대사'], ['모브', '모브: 대사']].concat(Object.keys(S.chars).filter(function (k) { return !/^(민트|핑크|모브)$/.test(k); }).map(function (k) { return [k, k + ': 대사']; })).concat([['plain', '보통 줄로']], tp ? tp.names.map(function (n) { return ['dl:' + n, n + ' | "대사"']; }) : []).map(function (r) { return '<button type="button" data-v="' + esc(r[0]) + '">' + esc(r[1]) + '</button>'; }).join('') + '</div>', function (v) { role(v); });
            if (a === 'cut') { x = sel(); var c = (E ? E.say() : x.v.slice(x.a, x.b)).replace(/\s+/g, ' ').trim(); if (!c) return state('본문에서 글을 고르고 눌러요 → 한 줄 소개로', 'dirty'); $('.wr-sum').value = c.slice(0, 120); return changed(); }
            if (a === 'more') { W.classList.toggle('tb2', !W.classList.contains('tb2')); return; }
            // 툴바 ②
            if (a === 'table') return block('```\n<table style="width:100%;border-collapse:collapse">\n<tr><th style="border:1px solid #ddd;padding:6px">제목</th><th style="border:1px solid #ddd;padding:6px">제목</th></tr>\n<tr><td style="border:1px solid #ddd;padding:6px">내용</td><td style="border:1px solid #ddd;padding:6px">내용</td></tr>\n</table>\n```');
            if (a === 'hr') return block('---');
            if (a === 'align') return pop(b, '<div class="wr-menu"><button type="button" data-v="c">가운데 작은 글 @@</button><button type="button" data-v="r">오른쪽 작은 글 @@&gt;</button><button type="button" data-v="n">보통 줄로</button></div>', function (v) {
                eachLine(function (l) { var bd = l.replace(/^@@>?\s*/, ''); return v === 'c' ? '@@ ' + bd : v === 'r' ? '@@> ' + bd : bd; });
            });
            if (a === 'deco') return pop(b, '<div class="wr-menu"><button type="button" data-v="box">상자 (상태창 · 포스트잇)</button><button type="button" data-v="fold">접기</button><button type="button" data-v="meta">메시지 날짜 · 읽음</button><button type="button" data-v="hr">구분선</button></div>', function (v) {
                if (v === 'box') return eachLine(function (l) { return /^>\s?/.test(l) ? l : '> ' + l; });
                if (v === 'fold') return W.querySelector('[data-a="fold"]').click();
                if (v === 'meta') return block('@@ 2026년 1월 1일\n@@> 읽음');
                if (v === 'hr') return block('---');
            });
            if (a === 'html') return block('```\n<div>\n\n</div>\n```', 1);
            if (a === 'phone') { phone = !phone; W.classList.toggle('phone', phone); b.classList.toggle('on', phone); grow(); return; }
            if (a === 'clear' && E) { E.keep(); return E.css(); }
            if (a === 'clear') { x = sel(); if (x.a === x.b) return state('지울 글을 고르고 눌러요', 'dirty'); var cl = x.v.slice(x.a, x.b).replace(/<\/?(span|i|b|u|s|strong|em)[^>]*>/gi, '').replace(/\*\*|\+\+|~~|==/g, ''); return put(cl, x.a, x.b, x.a, x.a + cl.length); }
            if (a === 'find') { var fb = $('.wr-find'); fb.hidden = !fb.hidden; b.classList.toggle('on', !fb.hidden); if (!fb.hidden) $('.wr-fq').focus(); else if (E) E.unmark(); return; }
            if (a === 'fnext') return find();
            if (a === 'frep' && E) { if ($('.wr-fq').value) $('.wr-fn').textContent = (E.swap1($('.wr-fq').value, $('.wr-fr').value) || 0) + '개 남음'; return; }
            if (a === 'frep') { var q = $('.wr-fq').value; x = sel(); if (q && x.v.slice(x.a, x.b) === q) put($('.wr-fr').value, x.a, x.b); return find(); }
            if (a === 'fall') { var q2 = $('.wr-fq').value; if (!q2) return; sync(); var n = ta.value.split(q2).length - 1; if (!n) return; if (E) { E.set(ta.value.split(q2).join($('.wr-fr').value)); E.unmark(); $('.wr-fn').textContent = n + '개 바꿈'; return; } put(ta.value.split(q2).join($('.wr-fr').value), 0, ta.value.length, 0, 0); $('.wr-fn').textContent = n + '개 바꿈'; return; }
            if (a === 'help') return pop(b, '<div class="wr-helpbox">' +
                '<p><b>그냥 글</b> 나레이션 · <code>*나레이션*</code> 기울인 나레이션</p><p><code>민트: 대사</code> <code>핑크: 대사</code> <code>모브: 대사</code> · 등장인물 이름표도</p>' +
                '<p><code>"대사"</code> 따옴표 대사 · <code>[이름: 내용]</code> 메시지 (] 까지 여러 줄)</p><p><code>**굵게**</code> <code>&lt;i&gt;기울임&lt;/i&gt;</code> <code>++밑줄++</code> <code>~~취소~~</code> <code>==형광==</code></p>' +
                '<p><code># 소제목</code> <code>---</code> <code>&gt; 상자</code> <code>- 목록</code> <code>@@ 가운데</code> <code>@@&gt; 오른쪽</code></p><p><code>+++ 제목</code> … <code>+++</code> 접기 · <code>![설명](사진)</code> · <code>♪ 제목 | 주소</code></p><p><code>```</code> 사이는 HTML (그대로 그려짐)</p></div>', function () {});
            if (a === 'galup') return pickFiles('image/*', true, function (fs) { upload(fs).then(gallery).catch(function (er) { state('사진 실패: ' + er.message, 'err'); }); });
            if (a === 'galpick') { tab('write'); if (!E) ta.focus(); return block('![](' + b.getAttribute('data-p') + ')'); }
        }
        W.addEventListener('mousedown', function (e) { if (E && e.target.closest('.wr-tb button, .wr-pop button')) e.preventDefault(); });   // 툴바를 눌러도 고른 글이 안 풀리게
        // 사진 붙여넣기 · 끌어다 놓기
        function photos(l) { return Array.prototype.filter.call(l || [], function (f) { return /^image\//.test(f.type); }); }
        function drop(e, fs) { if (!fs.length || !e.target.closest('.wr-body') || S.html) return; e.preventDefault(); upload(fs).then(function (ps) { if (ps.length) block(ps.map(function (y) { return '![](' + y + ')'; }).join('\n')); }).catch(function (er) { state('사진 실패: ' + er.message, 'err'); }); }
        W.addEventListener('paste', function (e) { var d = e.clipboardData; if (d && !d.getData('text/plain')) drop(e, photos(d.files)); });
        W.addEventListener('dragover', function (e) { if (e.dataTransfer && Array.prototype.indexOf.call(e.dataTransfer.types, 'Files') > -1) e.preventDefault(); });
        W.addEventListener('drop', function (e) { if (e.dataTransfer && e.dataTransfer.files.length) { e.preventDefault(); drop(e, photos(e.dataTransfer.files)); } });
        W.addEventListener('input', function (e) {
            var t = e.target;
            if (t === ta) { grow(); return changed(); }
            if (t.classList.contains('wr-title') || t.classList.contains('wr-sum')) return changed();
            if (t.classList.contains('wr-img')) { S.img = t.value.trim(); return changed(); }
            if (t.classList.contains('wr-tagin')) return tagHint();
            if (t.classList.contains('wr-tp')) { S.tp = S.tp || [50, 50]; S.tp[+t.getAttribute('data-i')] = +t.value; $('.wr-thumbb').style.backgroundPosition = S.tp[0] + '% ' + S.tp[1] + '%'; return changed(); }
            if (t.classList.contains('wr-au')) { S.au = t.value; return changed(); }
            if (t.classList.contains('wr-chn')) { var k = t.closest('.wr-ch').getAttribute('data-k'); S.chars[k] = Object.assign({}, S.chars[k], { name: t.value }); return changed(); }
            if (t.classList.contains('wr-fq')) { if (E) { var en = E.find(t.value); $('.wr-fn').textContent = t.value ? (en ? en + '개' : '없어요') : ''; return; } var n = t.value ? ta.value.split(t.value).length - 1 : 0; $('.wr-fn').textContent = t.value ? (n ? n + '개' : '없어요') : ''; }
        });
        W.addEventListener('change', function (e) {
            var t = e.target;
            if (t.classList.contains('wr-board')) { S.board = t.value; S.category = ''; setPanel(); line(); return changed(); }
            if (t.classList.contains('wr-cat')) { S.category = t.value; line(); return changed(); }
            if (t.classList.contains('wr-date')) { S.date = t.value; line(); return changed(); }
            if (t.classList.contains('wr-at')) { S.at = t.value; line(); return changed(); }
            if (t.classList.contains('wr-chk')) {   // 이름표 바꿈
                var ok = t.closest('.wr-ch').getAttribute('data-k'), nk = t.value.trim();
                if (!nk || (nk !== ok && S.chars[nk])) { t.value = ok; return; }
                var nx = {}; Object.keys(S.chars).forEach(function (k) { nx[k === ok ? nk : k] = S.chars[k]; }); S.chars = nx; setPanel(); return changed();
            }
        });
        W.addEventListener('keydown', function (e) {
            if (e.target.classList.contains('wr-tagin') && (e.key === 'Enter' || e.key === ',')) {
                e.preventDefault(); var v = e.target.value.trim().replace(/^#/, ''); if (v && S.tags.indexOf(v) < 0) S.tags.push(v);
                setPanel(); line(); changed(); var ti = $('.wr-tagin'); if (ti) ti.focus(); return;
            }
            if (e.target.classList.contains('wr-fq') && e.key === 'Enter') { e.preventDefault(); return find(); }
            if ((e.metaKey || e.ctrlKey) && E && rich.contains(e.target) && e.key.toLowerCase() === 's') { e.preventDefault(); return publish(); }
            if ((e.metaKey || e.ctrlKey) && e.target === ta) {
                var k = e.key.toLowerCase();
                if (k === 'b') { e.preventDefault(); return wrap('**', '**', '굵게'); }
                if (k === 'i') { e.preventDefault(); return wrap('<i>', '</i>', '기울임'); }
                if (k === 'u') { e.preventDefault(); return wrap('++', '++', '밑줄'); }
                if (k === 's') { e.preventDefault(); return publish(); }
            }
            if (e.key === 'Escape') closePop();
        });
        W.addEventListener('focusout', function (e) { if (e.target.classList.contains('wr-tagin') && e.target.value.trim()) { var v = e.target.value.trim().replace(/^#/, ''); if (S.tags.indexOf(v) < 0) S.tags.push(v); setTimeout(function () { setPanel(); line(); changed(); }, 0); } });

        /* ---------- 본문 불러오기 · 임시 저장 이어쓰기 ---------- */
        var MD = function () { try { return localStorage.getItem('bang_wr_md') === '1'; } catch (e) { return false; } };
        line(); face();
        W.classList.toggle('html', S.html);
        if (window.matchMedia('(min-width: 900px)').matches) W.classList.add('tb2');
        (async function () {
            var body = '', me = W;
            if (old && old.file) { try { body = await C.loadText(old.file); } catch (e) { state('본문을 불러오지 못했어요', 'err'); } }
            var dr = null; try { dr = JSON.parse(localStorage.getItem(draftKey) || 'null'); } catch (e) {}
            if (dr && dr.b != null && dr.b !== body && await bangAsk.yes('이 기기에 임시 저장된 글이 있어요 (' + new Date(dr.at).toLocaleString() + ').\n이어서 쓸까요?', { must: 1, ok: '이어 쓰기', no: '새로 쓰기' })) {
                body = dr.b; $('.wr-title').value = dr.t || ''; $('.wr-sum').value = dr.s || ''; if (dr.S) Object.assign(S, dr.S); line(); W.classList.toggle('html', S.html); dirty = true; state('임시 저장한 글 불러옴', 'draft');
            } else if (dr) { try { localStorage.removeItem(draftKey); } catch (e) {} }
            if (W !== me) return;   // 그 사이 닫음
            ta.value = body; ta.placeholder = '본문 — 그냥 쓰면 나레이션 · 민트: 대사 · **굵게** ++밑줄++ ~~취소~~ ==형광== (? 에 다 있어요)';
            grow(); $('.wr-cnt').textContent = ta.value.replace(/\s/g, '').length.toLocaleString() + '자';
            if (!S.html && !MD()) await setRich(true); if (W !== me) return; face();
            if (!old) $('.wr-title').focus();
        })();
    }
    // 뒤로 가기 등으로 다른 화면이 되면 그냥 닫음 (임시 저장은 남아 있음)
    function shut() { if (!W) return; if (LIVE) LIVE(); W.remove(); W = null; document.documentElement.classList.remove('wr-open'); }
    window.bangWrite = { open: open, shut: shut, isOpen: function () { return !!W; } };
})();
