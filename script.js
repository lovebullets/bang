/* ==========================================================================
   script.js — bang 메인 화면 (임시 스킨: GRAVITY 32 를 정적 사이트로)
   - 글 목록: data/posts.json  { boards:[{id,name,cats}], posts:[{id,board,category,tags,title,summary,date,img,img_pos,file}] }
   - 본문:   data/post/<게시판>/<id>.txt  글 기호(text.js 가 그림 · 형식은 data/README.md) · 예전 .html 은 iframe
   - 주소(#):  (빈칸)=전체 · #memory · #memory/au · #tag=OOC · #q=검색어 · #memory/37 (카테고리/글 고유번호 n · 카테고리 · 날짜를 바꿔도 그 글) · 예전 #memory/260117-1 (카테고리/(시리즈/)날짜-번호) · #p=<id> 도 열림 · #write · #edit=<id> · 뒤에 &page=2
   - 글쓰기 · 수정 · 삭제: ghdb(토큰) 로 posts.json 과 본문을 한 커밋에
   - 화면은 window.vault.ready 가 끝난 뒤에 그림 (white 와 같은 규칙)
   ========================================================================== */
(function () {
    'use strict';
    var ENG = new URL('./', document.currentScript.src).href;   // 엔진 파일 자리 (bang · white 가 불러 써도 여기)
    var ROOT = new URL('./', document.baseURI).pathname;   // 데이터 자리 = 이 화면의 사이트 (bang /bunny 는 base ../ · white 는 그 사이트)
    var SP = window.BANG_SITE || null, LS = (SP && SP.pre) || 'bang_';   // 다른 사이트 프로필 · 이 기기 기억 이름 앞머리
    var DB = { boards: [], posts: [] };
    var $ = function (s, el) { return (el || document).querySelector(s); };
    var $$ = function (s, el) { return [].slice.call((el || document).querySelectorAll(s)); };

    function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

    /* ---------------- 아이콘 (스킨의 solar-icon 대신 바로 그리는 선 아이콘) ---------------- */
    var IC = {
        menu: '<path d="M4 7h16M4 12h16M4 17h10"/>',
        sun: '<circle cx="12" cy="12" r="3.6"/><path d="M12 3.5v1.6M12 18.9v1.6M3.5 12h1.6M18.9 12h1.6M6 6l1.1 1.1M16.9 16.9 18 18M6 18l1.1-1.1M16.9 7.1 18 6"/>',
        moon: '<path d="M19.5 14.6A7.6 7.6 0 0 1 9.4 4.5a7.6 7.6 0 1 0 10.1 10.1z"/>',
        home: '<path d="M4 10.5 12 4l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5h-5v5H5a1 1 0 0 1-1-1z"/>',
        share: '<path d="M12 15V3.5M8 7.5l4-4 4 4"/><path d="M6 11H5v9.5h14V11h-1"/>',
        sliders: '<path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/>',
        inbox: '<path d="M4 13h4l1.5 2.5h5L16 13h4"/><path d="M5.5 5.5h13L20 13v5a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18v-5z"/>',
        star: '<path d="M12 3.8l2.5 5.1 5.6.8-4 3.9.9 5.6L12 16.6l-5 2.6.9-5.6-4-3.9 5.6-.8z"/>',
        box: '<rect x="4" y="5" width="16" height="14" rx="2"/><path d="M4 10h16M9 14h6"/>',
        chat: '<path d="M5 5h14a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1h-8l-4 3.5V16H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z"/>',
        document: '<path d="M7 3.5h7l4 4V20a.5.5 0 0 1-.5.5h-10A.5.5 0 0 1 7 20z"/><path d="M14 3.5V8h4M9.5 12.5h5M9.5 16h5"/>',
        folder: '<path d="M3.5 7.5a2 2 0 0 1 2-2h4l2 2h7a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"/>',
        search: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4 4"/>',
        'arrow-up': '<path d="M12 19V5M6 11l6-6 6 6"/>',
        'arrow-right': '<path d="M5 12h14M13 6l6 6-6 6"/>',
        left: '<path d="m15 5-7 7 7 7"/>',
        down: '<path d="m6 9 6 6 6-6"/>',
        chart: '<path d="M4 20h16M7 16v-4M12 16V6M17 16v-7"/>',
        music: '<path d="M9 17.5V6.5l10-2v11"/><circle cx="6.8" cy="17.5" r="2.2"/><circle cx="16.8" cy="15.5" r="2.2"/>',
        marker: '<path d="m15 5 4 4-9 9H6v-4z"/><path d="M4 20h16"/>',
        heart: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
        right: '<path d="m9 5 7 7-7 7"/>',
        tag: '<path d="M3.5 12.2V5a1.5 1.5 0 0 1 1.5-1.5h7.2l8.3 8.3a1.5 1.5 0 0 1 0 2.1l-6.4 6.4a1.5 1.5 0 0 1-2.1 0z"/><circle cx="8.5" cy="8.5" r="1.3"/>',
        back: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
        edit: '<path d="M13.3 5.7 17 2l5 5-3.7 3.7M13.3 5.7 3 16v5h5L18.3 10.7M13.3 5.7l5 5"/>',
        trash: '<path d="M4 7h16M9.5 7V4.5h5V7M6 7l1 13h10l1-13M10 11v5M14 11v5"/>',
        pen: '<path d="M12 20h8"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>'
    };
    IC.image = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><circle cx="9" cy="10" r="1.6"/><path d="M4 17l4.5-4 3.5 3 3-2.5 5 4"/></svg>';
    /* 목록 모양 · 글쓰기 형식 = kinds.js 한 곳 (bang · white 같이 · 새 양식은 거기에) */
    var KINDS = window.BANG_KINDS || { list: [], styles: [] };
    function isPhoto(b) { return !!(b && /^ph-/.test(b.style || '')); }
    function boardStyle(b) { return (b && b.style) || (b && SITE.listStyle[b.id]) || 'webzine'; }
    var GIDX = null;   // 갤러리 색인 (data/gallery/index.json) · 사이드바 장수
    function galN(id) { var c = GIDX && GIDX.cats && GIDX.cats[id]; return c ? c.n || 0 : 0; }
    function icon(name) {
        return '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (IC[name] || '') + '</svg>';
    }
    function fillIcons(el) { $$('[data-ic]', el).forEach(function (i) { if (!i.firstChild) i.innerHTML = icon(i.dataset.ic); }); }

    /* ---------------- 잠긴 파일 읽기 ---------------- */
    async function loadBytes(path, again) {
        var r = await fetch(ROOT + path.split('/').map(encodeURIComponent).join('/') + '?t=' + Date.now(), { cache: 'no-store' });
        if ((r.status === 423 || r.status === 500) && !again && navigator.serviceWorker) {   // 예전 일꾼이 키를 못 읽음 → 새 일꾼으로 바꾸고 한 번 더
            try { var reg = await navigator.serviceWorker.getRegistration(); if (reg) await reg.update(); } catch (e) {}
            await new Promise(function (ok) { setTimeout(ok, 1500); });
            return loadBytes(path, true);
        }
        if (!r.ok) throw new Error(path + ' ' + r.status);
        var b = new Uint8Array(await r.arrayBuffer());
        return window.vault ? window.vault.open(b) : b;
    }
    var FRESH = {};   // 방금 저장한 것 (GitHub Pages 가 새로 올라오기 전까지 이걸 보여 줌)
    async function loadText(path) {
        if (FRESH[path] != null) return FRESH[path];
        // 데이터 저장소로 옮긴 파일 (data/stores.json 길 · 글 본문 · posts.json) 은 거기서
        var R0 = window.ghdb && window.ghdb.repo && window.ghdb.repo();
        if (R0 && R0.routedText) { var t = await again(function () { return R0.routedText(path); }); if (t != null) return t; if (t === null) throw new Error(path + ' 404'); }
        try { return new TextDecoder().decode(await again(function () { return loadBytes(path); })); }
        catch (e) {   // 사이트에서 못 받으면 저장소에서 바로 (방금 올린 글이라 아직 사이트에 없을 때도)
            var v = R0 && R0.readText ? await R0.readText(path).catch(function () { return null; }) : null;
            if (v == null) throw e;
            return v;
        }
    }
    // 휴대폰에서 연결이 잠깐 끊겨도 바로 포기하지 않게: 0.6초 · 1.8초 뒤 한 번씩 더 (없는 파일 404 는 바로 끝)
    async function again(fn) {
        for (var i = 0; ; i++) {
            try { return await fn(i); }
            catch (e) { if (i >= 2 || / 404$/.test(e && e.message)) throw e; await new Promise(function (ok) { setTimeout(ok, 600 + 1200 * i); }); }
        }
    }
    // 본문을 못 불러왔을 때: 까닭 한 줄 + 다시 불러오기
    function failBody(body, e, p, tr) {
        body.innerHTML = '<div class="post-loading">본문을 불러오지 못했어요.<br><small style="opacity:.6">' + esc(String(e && e.message || e).slice(0, 120)) + '</small><br><button type="button" style="margin-top:14px;padding:4px 14px;border:var(--border-solid);border-radius:var(--round-xl);background:none;color:inherit;font:inherit">다시 불러오기</button></div>';
        body.querySelector('button').addEventListener('click', function () { renderPost(p.id, tr); });
    }
    // 사진 주소: 저장소 안(data/)이면 잠금 켜졌을 때 풀어서 blob 주소로 (원래 파일 이름·주소가 화면에 안 남음)
    function imgUrl(src) {
        if (!src) return Promise.resolve('');
        if (LOCAL[src]) return Promise.resolve(LOCAL[src]);
        if (/^data\//.test(src)) {
            if (window.vault && window.vault.enabled()) return window.vault.pageUrl(src).catch(function () { return ''; });
            return Promise.resolve(ROOT + src);
        }
        return Promise.resolve(src);
    }

    /* ---------------- 공통 ---------------- */
    function boardOf(id) { return DB.boards.find(function (b) { return b.id === id; }) || { id: id, name: id }; }
    function catName(p) {
        var b = boardOf(p.board), c = p.category && b.cats ? b.cats[p.category] : '';
        var sr = p.series && (DB.series || []).find(function (x) { return x.id === p.series; });
        return b.name + (c ? ' · ' + c : '') + (sr ? ' · ' + sr.name + (p.no ? ' ' + p.no + '화' : '') : '');
    }
    // 글 주소: #카테고리/날짜-번호 (예: #memory/261215-1) · 시리즈 있으면 #카테고리/시리즈/날짜-번호 · 같은 카테고리 · 같은 날짜 글을 시간 순으로 1, 2, 3
    // 카테고리 · 날짜를 고치면 번호도 저절로 다시 매겨짐 · 저장소 속 파일 · 글 id 는 그대로 (예전 #p=<id> 주소도 열림)
    var SLUG = null, SLUG_DB = null;
    function slugs() {
        if (SLUG && SLUG_DB === DB) return SLUG;
        var g = {}; SLUG = { by: {}, of: {} }; SLUG_DB = DB;
        var sers = {}; (DB.series || []).forEach(function (x) { sers[x.id] = String(x.name || '').trim().replace(/[\s\/?#&%]+/g, '-'); });
        DB.posts.forEach(function (p) { var k = p.board + '/' + (p.series && sers[p.series] ? sers[p.series] + '/' : '') + (p.date ? p.date.replace(/-/g, '').slice(2) : 'nodate'); (g[k] = g[k] || []).push(p); });
        Object.keys(g).forEach(function (k) {
            g[k].slice().sort(function (a, b) { var x = (a.at || a.date || ''), y = (b.at || b.date || ''); return x < y ? -1 : x > y ? 1 : (a.id < b.id ? -1 : 1); })
                .forEach(function (p, i) { var s = k + '-' + (i + 1); SLUG.of[p.id] = s; SLUG.by[s] = p; });
        });
        // 고유번호 n 이 있는 글 = #카테고리/번호 (카테고리 · 날짜 · 순서를 바꿔도 번호는 그대로 → 예전 주소도 그 글로) · 날짜 주소도 그대로 열림
        DB.posts.forEach(function (p) { if (p.n) { var s = p.board + '/' + p.n; SLUG.of[p.id] = s; SLUG.by[s] = p; } });
        return SLUG;
    }
    // 글 고유번호 (공통 엔진 · bang · white 같이): posts.json posts[].n · 맨 위 seq = 지금까지 준 가장 큰 번호 (지운 글 번호는 다시 안 씀)
    // 번호 없는 글은 글쓰기가 켜진 기기에서 열 때 한 번 매김 (오래된 글부터 1, 2, 3 …) · 새 글은 write.js 가 seq + 1
    function numberAll(db) {
        var max = Math.max(db.seq || 0, db.posts.reduce(function (m, p) { return Math.max(m, +p.n || 0); }, 0));
        db.posts.filter(function (p) { return !p.n; })
            .sort(function (a, b) { var x = (a.at || a.date || ''), y = (b.at || b.date || ''); return x < y ? -1 : x > y ? 1 : (a.id < b.id ? -1 : 1); })
            .forEach(function (p) { p.n = ++max; });
        db.seq = max;
        return db;
    }
    async function numberPosts() {
        if (!(window.ghdb && window.ghdb.hasToken()) || !DB.posts.some(function (p) { return !p.n; })) return;
        if (window.vault && window.vault.enabled() && !window.vault.unlocked()) return;
        try {
            var res = await window.ghdb.repo().commit('글: 번호 저장', {}, { 'data/posts.json': { fallback: { boards: [], posts: [] }, mutate: numberAll } }, null, {});
            var d = res['data/posts.json']; if (!d) return;
            var was = parseHash().route, wp = postRoute(was);
            DB = d; DB.boards = DB.boards || []; DB.posts = DB.posts || [];
            renderSide();
            if (wp) { var np = DB.posts.find(function (x) { return x.id === wp.id; }); if (np && slugOf(np) !== was) { try { history.replaceState(null, '', location.pathname + location.search + '#' + slugOf(np)); } catch (e) {} route(); } }
        } catch (e) { console.warn('[번호]', e); }
    }
    // 주소가 글이면 그 글 (#p=id · #카테고리/(시리즈/)날짜-번호 · #카테고리/고유번호)
    function postRoute(r) {
        if (/^p=/.test(r)) return postBy(r.slice(2)) || null;
        if (/(^|\/)(\d{6}|nodate)-\d+$/.test(r)) return postBy(r) || null;
        var m = /^([^\/=&]+)\/(\d+)$/.exec(r || '');
        if (!m) return null;
        var bd = DB.boards.find(function (x) { return x.id === m[1]; });
        if (bd && (isPhoto(bd) || (bd.cats && bd.cats[m[2]] != null))) return null;   // 사진 갤러리 · 하위 카테고리 주소는 그대로
        var p = postBy(r) || DB.posts.find(function (x) { return +x.n === +m[2]; });
        return p && (p.board === m[1] || !DB.posts.some(function (x) { return x.board === m[1] && +x.n === +m[2]; })) ? p : null;
    }
    function slugOf(p) { return slugs().of[p.id] || p.id; }
    function postBy(s) {
        var p = slugs().by[s] || DB.posts.find(function (x) { return x.id === s; });
        if (p) return p;
        var m = /^[^\/=&]+\/(\d+)$/.exec(s || '');   // 카테고리를 옮긴 글: 번호만 맞으면
        return m ? DB.posts.find(function (x) { return +x.n === +m[1]; }) : undefined;
    }
    function fmtDate(d) { return d ? d.replace(/-/g, '. ') : ''; }
    function visible() {
        var me = !!(window.ghdb && window.ghdb.hasToken()), now = new Date().toISOString().slice(0, 16);
        return DB.posts.filter(function (p) { return (p.file || p.cave) && (me || (!p.hidden && !(p.at && p.at > now))); });
    }

    function parseHash() {
        var h = decodeURIComponent(location.hash.replace(/^#/, '')), parts = h.split('&'), o = { route: parts[0] || '', page: 1 };
        parts.slice(1).forEach(function (kv) { var m = /^page=(\d+)$/.exec(kv); if (m) o.page = +m[1]; });
        return o;
    }
    function link(route, page) { return '#' + route + (page > 1 ? '&page=' + page : ''); }

    /* ---------------- 사이드바 ---------------- */
    var FOLD = {}; try { FOLD = JSON.parse(localStorage.getItem(LS + 'fold') || '{}') || {}; } catch (e) {}
    function renderSide() {
        var av = SITE.avatar ? 'background-image:url(\'' + esc(SITE.avatar) + '\')' : '';
        ['', '-m'].forEach(function (s) {
            $('#site-title' + s).textContent = SITE.title;
            $('#site-desc' + s).textContent = SITE.desc || '';
            $('#site-avatar' + s).setAttribute('style', av);
        });
        document.title = SITE.title;
        $('#menu-list').innerHTML = SITE.menu.map(function (m) {
            return '<li><a class="menu-item' + (m.act ? ' ' + m.act + '-btn" role="button" data-act="' + m.act : '') + '" href="' + esc(m.href) + '"><i class="solar-icon">' + icon(m.icon) + '</i><span class="menu-label">' + esc(m.label) + '</span></a></li>';
        }).join('');
        $('#nav-list').innerHTML = SITE.menu.map(function (m) {
            return '<li><a class="nav-item' + (m.act ? ' ' + m.act + '-btn" role="button" data-act="' + m.act : '') + '" href="' + esc(m.href) + '" aria-label="' + esc(m.label) + '"><i class="solar-icon">' + icon(m.icon) + '</i></a></li>';
        }).join('');

        if (window.siteBgm) window.siteBgm.redraw();

        var posts = visible();
        var count = function (f) { return posts.filter(f).length; };
        var wrap = function (cls, ic, title, n) {
            return '<div class="cate-wrap' + cls + '">' + (ic ? '<span class="cate-icon"><i class="solar-icon">' + icon(ic) + '</i></span>' : '') +
                '<span class="cate-title">' + esc(title) + '</span><span class="cate-cnt">' + n + '</span></div>';
        };
        // MAIN: 갠홈(white) 메인 방 · 달 목록은 MAIN 을 한 번 열면 이 기기에 기억 (white 가 잠겨 있어서)
        var mons = []; try { mons = JSON.parse(localStorage.getItem(LS + 'main_months') || '[]'); } catch (e) {}
        var mainN = mons.reduce(function (a, x) { return a + (x.n || 0); }, 0);
        var mFold = '@main' in FOLD ? FOLD['@main'] : true;   // MAIN 달 목록: 기본 접힘 · 화살표로 펼침
        var html = '<ul class="tt_category"><li class="' + (mons.length ? 'has-sub' + (mFold ? ' cate-sub--fold' : '') : '') + '" data-b="@main"><a class="link_tit" href="#main" data-route="main">' + wrap(' cate--main', 'heart', 'MAIN', mainN || '') + '</a>' +
            (mons.length ? '<button type="button" class="cate-fold" aria-label="달 목록 펼치기 · 접기">' + icon('down') + '</button>' : '') +
            (mons.length ? '<ul class="sub_category_list">' + mons.map(function (x) {
                var lb = /^\d{4}-\d{2}$/.test(x.m) ? x.m.slice(0, 4) + '년 ' + (+x.m.slice(5)) + '월' : x.m;
                return '<li><a class="link_sub_item" href="#main/' + esc(x.m) + '" data-route="main/' + esc(x.m) + '">' + wrap(' cate-sub', '', lb, x.n || '') + '</a></li>';
            }).join('') + '</ul>' : '') + '</li>';
        // EVENT · OOC · AU (케덕 백업 묶음 · caveduck/groups.js): 이름 = 그 칸 전부 · 화살표 = 하위 · 늘 닫힌 채로 시작 · 하위 추가 · 이름 · 지우기 = 카테고리 편집 · 북마클릿 (OOC 서랍 #ooc 과 다름)
        if (CIDX) {
            var bn = {}; Object.keys(CIDX.rooms || {}).forEach(function (u) {
                var r = CIDX.rooms[u] || {}, own = r.count || 0;
                Object.keys(r.mv || {}).forEach(function (k) { var n = 0; Object.keys(r.mv[k]).forEach(function (m) { n += r.mv[k][m]; }); own -= n; var g = k === '_' ? '' : k; bn[g] = (bn[g] || 0) + n; });
                bn[r.g || ''] = (bn[r.g || ''] || 0) + Math.max(0, own);
            });
            var waus = []; try { waus = JSON.parse(localStorage.getItem('bang_white_aus') || '[]') || []; } catch (e) {}   // 토끼굴 AU (MAIN 처럼 white 것 그대로)
            waus.forEach(function (x) { bn['w:' + x.id] = x.n; });
            var gs0 = (CIDX.groups || []).filter(function (g) { return g && g.id; }), box = function (id, title, ic, kids) {
                var tot = kids.reduce(function (a, g) { return a + (bn[g.id] || 0); }, id === '@' ? 0 : bn[id] || 0), k = '@g-' + id, fold = k in FOLD ? FOLD[k] : true;
                html += '<li class="' + (kids.length ? 'has-sub' + (fold ? ' cate-sub--fold' : '') : '') + '" data-b="' + k + '"><a class="link_tit" href="#caveduck/' + id + '" data-route="caveduck/' + id + '">' + wrap(' cate--main', ic, title, tot || '') + '</a>' +
                    (kids.length ? '<button type="button" class="cate-fold" aria-label="하위 펼치기 · 접기">' + icon('down') + '</button><ul class="sub_category_list">' + kids.map(function (g) { var h = g.w ? 'wau/' + g.w : 'caveduck/' + g.id; return '<li><a class="link_sub_item" href="#' + esc(h) + '" data-route="' + esc(h) + '">' + wrap(' cate-sub', '', g.name, bn[g.id] || '') + '</a></li>'; }).join('') + '</ul>' : '') + '</li>';
            };
            CVK.forEach(function (k) { var own = gs0.filter(function (g) { return !g.del && g.k === k[0] && g.id !== k[0]; });
                if (k[0] === 'au') own = waus.map(function (x) { return { id: 'w:' + x.id, name: x.name, w: x.id }; }).concat(own.filter(function (g) { return bn[g.id] || !waus.some(function (x) { return x.name === g.name; }); }));   // 이름 같은 빈 하위는 안 겹쳐 보이게
                box(k[0], k[1], k[2], own);
            });
            if (gs0.some(function (g) { return !g.k; })) box('@', '따로 백업', 'box', gs0.filter(function (g) { return !g.del && !g.k; }));
        }
        // 미분류: 드림홈으로 받은 방 턴 중 아직 화로 안 묶은 것
        if (CIDX) {
            var left = 0;
            Object.keys(CIDX.rooms || {}).forEach(function (u) {
                var r = CIDX.rooms[u]; if (r.g) return;   // 백업 카테고리(묶음) 방은 미분류에 안 셈
                var used = DB.posts.reduce(function (a, p) { return a + (p.cave && p.cave.room === u && !p.cave.src ? (p.cave.n || 0) : 0); }, 0);
                Object.keys(r.mv || {}).forEach(function (k) { Object.keys(r.mv[k]).forEach(function (m) { used += r.mv[k][m]; }); });   // 카테고리를 옮긴 턴
                left += Math.max(0, (r.count || 0) - used);
            });
            html += '<li><a class="link_tit" href="#inbox" data-route="inbox">' + wrap(' cate--main', 'inbox', '미분류', left || '') + '</a></li>';
        }
        // OOC 서랍은 위 메뉴(형광펜 · 하트 아래 · bunny/index.html SITE.menu)
        if (trashOf().length) html += '<li><a class="link_tit" href="#trash" data-route="trash">' + wrap(' cate--main', 'trash', '휴지통', trashOf().length) + '</a></li>';   // 글 휴지통
        html += '<li><a class="link_tit" href="#" data-route="">' + wrap(' cate--main', 'folder', '전체', posts.length) + '</a><ul class="category_list">';
        DB.boards.forEach(function (b) {
            if (b.hide || b.page) return;   // 숨김 · 다른 사이트 고정 페이지(white)는 여기 목록에 안 나옴
            if (isPhoto(b)) {   // 사진 갤러리: 장수 · 비어 있어도 보임 (올리러 가야 하니까)
                html += '<li data-b="' + esc(b.id) + '"><a class="link_item" href="#' + esc(b.id) + '" data-route="' + esc(b.id) + '">' + wrap('', 'image', b.name, GIDX ? galN(b.id).toLocaleString() : '') + '</a></li>';
                return;
            }
            var n = count(function (p) { return p.board === b.id; }) + galN(b.id);   // 글로 바꾼 갤러리: 사진도 셈
            if (!n) return;
            var href = SITE.link && SITE.link[b.id] ? SITE.link[b.id] : '#' + b.id;
            var cats = b.cats ? Object.keys(b.cats) : [];
            var hasSub = cats.some(function (c) { return count(function (p) { return p.board === b.id && p.category === c; }); });
            var fold = b.id in FOLD ? FOLD[b.id] : !!b.fold;   // 편집에서 정한 기본값 · 사이드바 ⌄ 로 이 기기에서 바꿈
            html += '<li class="' + (hasSub ? 'has-sub' + (fold ? ' cate-sub--fold' : '') : '') + '" data-b="' + esc(b.id) + '"><a class="link_item" href="' + esc(href) + '" data-route="' + esc(b.id) + '">' + wrap('', 'document', b.name, n) + '</a>' +
                (hasSub ? '<button type="button" class="cate-fold" aria-label="하위 펼치기 · 접기">' + icon('down') + '</button>' : '');
            if (cats.length) {
                html += '<ul class="sub_category_list">' + cats.map(function (c) {
                    var m = count(function (p) { return p.board === b.id && p.category === c; });
                    return m ? '<li><a class="link_sub_item" href="#' + esc(b.id + '/' + c) + '" data-route="' + esc(b.id + '/' + c) + '">' + wrap(' cate-sub', '', b.cats[c], m) + '</a></li>' : '';
                }).join('') + '</ul>';
            }
            html += '</li>';
        });
        $('#category').innerHTML = html + '</ul></li></ul>';
        $$('#category .cate-fold').forEach(function (bt) {
            bt.addEventListener('click', function (e) {
                e.preventDefault(); var li = bt.parentNode, on = !li.classList.contains('cate-sub--fold');
                li.classList.toggle('cate-sub--fold', on); FOLD[li.dataset.b] = on;
                var keep = {}; Object.keys(FOLD).forEach(function (k) { if (!/^@g-/.test(k)) keep[k] = FOLD[k]; });   // EVENT · OOC · AU 는 늘 닫힌 채로 시작 (펼친 것 기억 안 함)
                try { localStorage.setItem(LS + 'fold', JSON.stringify(keep)); } catch (er) {}
            });
        });

        var tags = {};
        posts.forEach(function (p) { (p.tags || []).forEach(function (t) { tags[t] = (tags[t] || 0) + 1; }); });
        $('#tag-list').innerHTML = Object.keys(tags).sort(function (a, b) { return tags[b] - tags[a] || a.localeCompare(b); }).map(function (t) {
            return '<li><a class="sb-tag-item" href="#tag=' + encodeURIComponent(t) + '">' + esc(t) + '</a></li>';
        }).join('');
    }
    function markSide(route) {
        $$('#category a').forEach(function (a) { a.classList.toggle('on', a.dataset.route === route); });
    }

    /* ---------------- 목록 ---------------- */
    function itemHtml(p, style) {
        var href = '#' + slugOf(p), title = esc(p.title || '(제목 없음)'), date = esc(fmtDate(p.date)), cat = esc(catName(p));
        if (style === 'thumb' || style === 'thumb-2') {
            return '<li><div class="thumb"><a class="thumb-item" href="' + href + '"><div class="thumb-thumb-wrap"><div class="thumb-thumb" data-img="' + esc(p.img || '') + '"' + posStyle(p) + '></div></div></a>' +
                '<div class="thumb-info"><h3 class="thumb-title"><a href="' + href + '"><span class="line-clamp line--1">' + title + '</span></a></h3>' +
                '<div class="thumb-date-wrap"><time class="thumb-date' + (style === 'thumb-2' ? ' thumb-2-date' : '') + '">' + date + '</time></div></div></div></li>';
        }
        if (style === 'gallery' || style === 'gallery-2') {
            var g2 = style === 'gallery-2';
            return '<li><div class="gallery' + (g2 ? ' gallery-2' : '') + '"><a class="gallery-link' + (g2 ? ' gallery-2-link' : '') + '" href="' + href + '"><div class="gallery-item">' +
                '<div class="gallery-info"><h3 class="gallery-title"><span class="line-clamp line--1">' + title + '</span></h3>' +
                '<div class="gallery-category">' + cat + '</div><div class="gallery-date-wrap"><time class="gallery-date' + (g2 ? ' gallery-2-date' : '') + '">' + date + '</time>' +
                '<span class="gallery-icon"><i class="solar-icon">' + icon('arrow-right') + '</i></span></div></div>' +
                '<div class="gallery-thumb-wrap' + (g2 ? ' gallery-2-thumb-wrap' : '') + '"><div class="gallery-thumb' + (g2 ? ' gallery-2-thumb' : '') + '" data-img="' + esc(p.img || '') + '"' + posStyle(p) + '></div></div>' +
                '</div></a></div></li>';
        }
        if (style === 'list' || style === 'list-box') {
            return '<li><div class="list"><a class="list-wrap" href="' + href + '"><div class="list-info">' +
                '<h3 class="list-title"><span class="line-clamp line--1">' + title + '</span></h3>' +
                '<time class="list-date list-box-date">' + date + '</time></div></a></div></li>';
        }
        if (style === 'gallery-3') {
            return '<li><div class="gallery gallery-2 gallery-3"><a class="gallery-link gallery-2-link gallery-3-link" href="' + href + '"><div class="gallery-item">' +
                '<div class="gallery-info"><h3 class="gallery-title"><span class="line-clamp line--1">' + title + '</span></h3>' +
                '<div class="gallery-category">' + cat + '</div><div class="gallery-date-wrap"><time class="gallery-date gallery-2-date gallery-3-date">' + date + '</time>' +
                '<span class="gallery-icon"><i class="solar-icon">' + icon('arrow-right') + '</i></span></div></div>' +
                '<div class="gallery-thumb-wrap gallery-2-thumb-wrap gallery-3-thumb-wrap"><div class="gallery-thumb gallery-2-thumb gallery-3-thumb" data-img="' + esc(p.img || '') + '"></div></div>' +
                '</div></a></div></li>';
        }
        // webzine (기본)
        var tags = (p.tags || []).length ? ' <span class="wz-tags">' + p.tags.map(function (t) { return '#' + esc(t); }).join(' ') + '</span>' : '';
        return '<li><div class="webzine"><a class="webzine-wrap webzine-link" href="' + href + '"><div class="webzine-col--1">' +
            '<h3 class="webzine-title"><span class="line-clamp line--1">' + title + '</span></h3>' +
            (p.summary ? '<p class="webzine-summary line-clamp line--2">' + esc(p.summary) + '</p>' : '') +
            '<div class="webzine-footer"><div class="webzine-category line-clamp line---1">' + cat + tags + '</div><time class="webzine-date line-clamp line---1">' + date + '</time></div></div>' +
            (p.img ? '<div class="webzine-col--2"><div class="webzine-thumb-wrap"><div class="webzine-thumb" data-img="' + esc(p.img) + '"' + posStyle(p) + '></div></div></div>' : '') +
            '</a></div></li>';
    }
    function posStyle(p) {
        if (!p.img_pos) return '';
        return ' data-pos="' + p.img_pos[0] + '% ' + p.img_pos[1] + '%"' + (p.img_pos[2] && p.img_pos[2] !== 1 ? ' data-scale="' + p.img_pos[2] + '"' : '');
    }
    function loadThumbs(root) {
        $$('[data-img]', root).forEach(function (el) {
            var src = el.getAttribute('data-img');
            if (!src) return;
            imgUrl(src).then(function (u) {
                if (!u) return;
                el.style.backgroundImage = 'url("' + u + '")';
                if (el.dataset.pos) el.style.backgroundPosition = el.dataset.pos;
                if (el.dataset.scale) el.style.backgroundSize = (+el.dataset.scale * 100) + '%';
            });
        });
    }

    function renderList(o) {
        var r = o.route, posts = visible(), title = '전체', style = SITE.listStyle.home, m, swap = '';
        if ((m = /^tag=(.+)$/.exec(r))) {
            posts = posts.filter(function (p) { return (p.tags || []).indexOf(m[1]) > -1; });
            title = '#' + m[1]; style = SITE.listStyle.tag;
        } else if ((m = /^q=(.*)$/.exec(r))) {
            var q = m[1].toLowerCase();
            posts = posts.filter(function (p) { return [p.title, p.summary, (p.tags || []).join(' '), catName(p)].join(' ').toLowerCase().indexOf(q) > -1; });
            title = '"' + m[1] + '" 검색'; style = SITE.listStyle.search;
            $('#search-input').value = m[1];
        } else if (r) {
            r = r.replace(/\/@posts$/, '');
            var bc = r.split('/'), b = boardOf(bc[0]);
            if (!bc[1] && galN(b.id)) swap = '<a class="gl-swap" href="#' + esc(b.id) + '/@photos">' + icon('image') + '이 카테고리의 사진 ' + galN(b.id).toLocaleString() + '장 보기</a>';
            posts = posts.filter(function (p) { return p.board === bc[0] && (!bc[1] || p.category === bc[1]); });
            title = b.name + (bc[1] && b.cats ? ' · ' + (b.cats[bc[1]] || bc[1]) : '');
            style = boardStyle(b);
        }
        posts.sort(function (a, b) { return (b.pin ? 1 : 0) - (a.pin ? 1 : 0) || (b.date || '').localeCompare(a.date || ''); });   // 고정 글 먼저
        var pages = Math.max(1, Math.ceil(posts.length / SITE.perPage)), page = Math.min(Math.max(1, o.page), pages);
        var slice = posts.slice((page - 1) * SITE.perPage, page * SITE.perPage);

        var sec = $('.section-container');
        sec.id = style;
        $('#page').innerHTML =
            '<div class="searchlist"><h4 class="searchlist-title">' + esc(title) + '</h4><span class="searchlist-count">' + posts.length + ' posts</span></div>' + swap +
            (slice.length ? '<div class="article-container">' + slice.map(function (p) { return itemHtml(p, style); }).join('') + '</div>'
                : '<div class="not-found element"><div class="not-found-icon"><i class="solar-icon">' + icon('document') + '</i></div><div class="not-found-text">Post not found</div></div>');
        loadThumbs($('#page'));
        renderPaging(r, page, pages);
        markSide(r);
        if (!SP && page === 1 && /^q=./.test(r)) luvFind(r.slice(2));
    }
    /* bunny 찾기에 러브로그 글도 (공개 사본 · 하비에르는 안 섞음) — 블로그를 더 만들면 LUVS 에 한 줄 */
    var LUVS = [['luvlog', '러브로그']], luvMem = {};
    function luvFind(q) {
        var k = q.toLowerCase(), was = location.hash, j = function (u) { return fetch(new URL(u, document.baseURI)).then(function (r) { if (!r.ok) throw 0; return r.json(); }); };
        LUVS.forEach(function (L) {
            (luvMem[L[0]] = luvMem[L[0]] || Promise.all([j(L[0] + '/blog.json'), j(L[0] + '/search.json')])).then(function (d) {
                if (location.hash !== was || !$('#page .searchlist')) return;
                var hit = d[0].posts.map(function (p) {
                    var b = d[1][p.id] || '', i = b.toLowerCase().indexOf(k);
                    if (i < 0 && [p.t, p.s, (p.g || []).join(' '), p.c].join(' ').toLowerCase().indexOf(k) < 0) return '';
                    return '<a class="luv-hit" href="/' + L[0] + '/#' + esc(p.id) + '"><b>' + esc(p.t) + '</b><small>' + esc(p.c) + ' · ' + esc(p.d) + '</small>' + (i < 0 ? '' : '<span>…' + esc(b.slice(Math.max(0, i - 30), i)) + '<mark>' + esc(b.slice(i, i + k.length)) + '</mark>' + esc(b.slice(i + k.length, i + k.length + 70)) + '…</span>') + '</a>';
                }).filter(Boolean);
                if (hit.length && $('#page .not-found')) $('#page .not-found').remove();
                if (hit.length) $('#page').insertAdjacentHTML('beforeend', '<div class="searchlist luv-list"><h4 class="searchlist-title">' + esc(L[1]) + '</h4><span class="searchlist-count">' + hit.length + ' posts</span></div>' + hit.join(''));
            }).catch(function () { delete luvMem[L[0]]; });
        });
    }
    function renderPaging(route, page, pages) {
        var box = $('#pagination');
        if (pages <= 1) { box.innerHTML = ''; box.parentNode.parentNode.style.display = 'none'; return; }
        box.parentNode.parentNode.style.display = '';
        var nums = '';
        for (var i = 1; i <= pages; i++) nums += '<a href="' + link(route, i) + '" class="pagination-num">' + (i === page ? '<span class="selected">' + i + '</span>' : '<span>' + i + '</span>') + '</a>';
        box.innerHTML =
            '<a ' + (page > 1 ? 'href="' + link(route, page - 1) + '"' : '') + ' class="pagination-btn' + (page > 1 ? '' : ' no-more-prev') + '">' + icon('left') + '</a>' +
            '<span class="pagination-numbox">' + nums + '</span>' +
            '<a ' + (page < pages ? 'href="' + link(route, page + 1) + '"' : '') + ' class="pagination-btn' + (page < pages ? '' : ' no-more-next') + '">' + icon('right') + '</a>';
    }

    /* ---------------- 글 보기 ---------------- */
    var viewSeq = 0;
    async function renderPost(id, tr) {
        var seq = ++viewSeq;
        var p = tr || postBy(id); HERE = p && !tr ? p.id : null;
        if (!tr && p && slugOf(p) !== id || p && /^p=/.test(location.hash.slice(1))) { try { history.replaceState(null, '', location.pathname + location.search + '#' + slugOf(p)); } catch (e) {} }   // 예전 주소 · id 로 들어와도 새 주소로
        var sec = $('.section-container');
        sec.id = 'article';
        $('#pagination').parentNode.parentNode.style.display = 'none';
        if (!p) { $('#page').innerHTML = '<div class="not-found element"><div class="not-found-text">글을 찾지 못했어요</div></div>'; return; }
        markSide(p.board + (p.category && boardOf(p.board).cats ? '/' + p.category : ''));
        var list = tr ? '#trash' : SITE.link && SITE.link[p.board] ? SITE.link[p.board] : '#' + p.board;
        // 같은 게시판의 이전 · 다음 글
        var same = visible().filter(function (x) { return x.board === p.board; }).sort(function (a, b) { return (b.date || '').localeCompare(a.date || ''); });
        var i = same.indexOf(p), newer = same[i - 1], older = same[i + 1];
        $('#page').innerHTML =
            '<section class="section-article">' +
            '<div class="article-top"><a class="article-back" href="' + esc(list) + '">' + icon('left') + '<span>목록</span></a>' +
                '<div class="article-admin-actions"><a href="#" class="act-view" title="이 글 보기 설정" aria-label="이 글 보기 설정">' + icon('sliders') + '</a>' +
                (!tr && canShare(p) ? '<a href="#" class="act-share" title="공유 (공개글 링크)" aria-label="공유">' + icon('share') + '</a>' : '') + '<a href="#edit=' + esc(p.id) + '" class="act-edit" title="수정" aria-label="수정">' + icon('edit') + '</a>' +
                '<a href="#" class="act-del" title="삭제" aria-label="삭제">' + icon('trash') + '</a></div></div>' +
            '<article class="article article-wrap">' +
                '<header class="article-header"><div class="article-title-section">' +
                    '<div class="article-title">' + esc(p.title || '(제목 없음)') + '</div>' +
                    '<div class="article-info"><a class="article-category" href="' + esc(list) + '">' + esc(catName(p)) + '</a>' +
                    (p.date ? '<span class="divider">&bull;</span><time class="article-date">' + esc(fmtDate(p.date)) + '</time>' : '') + '</div>' +
                '</div></header>' +
                '<div class="article-content link--effect post-body"><div class="post-loading">불러오는 중…</div></div>' +
            '</article>' +
            ((p.tags || []).length ? '<div class="article-tag"><div class="article-tag-wrap"><ul class="article-tag-list">' +
                p.tags.map(function (t) { return '<li><a href="#tag=' + encodeURIComponent(t) + '">#' + esc(t) + '</a></li>'; }).join('') + '</ul></div></div>' : '') +
            '<nav class="post-nav">' +
                (older ? '<a href="#' + esc(slugOf(older)) + '">' + icon('left') + '<span>' + esc(older.title) + '</span></a>' : '<span></span>') +
                '<a class="post-nav-list" href="' + esc(list) + '">목록</a>' +
                (newer ? '<a href="#' + esc(slugOf(newer)) + '"><span>' + esc(newer.title) + '</span>' + icon('right') + '</a>' : '<span></span>') +
            '</nav></section>';
        window.scrollTo(0, 0);
        $('.act-del').addEventListener('click', function (e) { e.preventDefault(); delPost(p); });
        $('.act-view').addEventListener('click', function (e) { e.preventDefault(); postView(p); });
        if (isLab(p) && !tr) $('.act-edit').addEventListener('click', function (e) { e.preventDefault(); cave().then(function (m) { m.editNow(); }); });   // 클린룸 노트 ✎ = 그 자리에서 (제목 · 날짜 · 태그는 ✎ 메뉴)
        if ($('.act-share')) $('.act-share').addEventListener('click', function (e) { e.preventDefault(); var b = e.currentTarget; shareMod().then(function (S) { return S.press(p, b); }).catch(function (er) { bangAsk.say('공유를 못 불러왔어요: ' + (er.message || er)); }); });
        if (tr) {   // 휴지통 글: 되살리기 · 완전히 지우기만
            var acts = $('.article-admin-actions'); [].forEach.call(acts.children, function (x) { x.style.display = 'none'; });
            acts.insertAdjacentHTML('beforeend', '<span class="tr-note">휴지통</span><a href="#" class="tr-act" data-t="restore" title="되살리기" aria-label="되살리기">' + icon('back') + '</a><a href="#" class="tr-act del" data-t="purge" title="완전히 지우기" aria-label="완전히 지우기">' + icon('trash') + '</a>');
            acts.addEventListener('click', async function (e) {
                var a = e.target.closest('.tr-act'); if (!a) return; e.preventDefault();
                if (a.dataset.t === 'purge' && !await bangAsk.yes('「' + (tr.title || '') + '」 완전히 지울까요? (되살릴 수 없어요)')) return;
                try { var T = await trashMod(); if (a.dataset.t === 'restore') { await T.restore(tr._tr); DB = await window.ghdb.repo().readJSON('data/posts.json', DB); TR = await T.load(); renderSide(); location.hash = slugOf(postBy(tr.id) || tr); } else { await T.purge([tr._tr.id], null, '휴지통: 완전히 지움'); TR = await T.load(); renderSide(); location.hash = 'trash'; } } catch (er) { bangAsk.say('못 했어요: ' + er.message); }
            });
            var nav = $('.post-nav'); if (nav) nav.style.display = 'none';
        }
        var body = $('.post-body');
        if (p.cave) {   // 화 = 드림홈 케덕 방의 턴 묶음 · ✎ = 제목 · 시리즈 · 카테고리
            $('.act-view').style.display = 'none';
            $('.act-edit').addEventListener('click', async function (e) {
                e.preventDefault(); var a = e.currentTarget; if (a.classList.contains('busy')) return;
                a.classList.add('busy');
                try { if (await (await cave()).epEdit(p, DB)) renderPost(p.id); } catch (er) { bangAsk.say(er.message || er); }
                a.classList.remove('busy');
            });
            try {
                var fr = await caveFragment();
                if (seq !== viewSeq) return;
                body.innerHTML = fr;
                (await cave()).init({ ep: p, db: DB, src: p.cave.src || '' });
            } catch (e) {
                console.error('[ep]', e);
                if (seq === viewSeq) failBody(body, e, p, tr);
            }
            return;
        }
        if (!p.file) { body.innerHTML = '<div class="post-loading">본문 파일이 없어요.</div>'; return; }
        NEWER = null;
        try {
            if (/\.txt$/.test(p.file)) { await openText(body, p, seq); return; }
            var html = await loadText(p.file);
            if (seq !== viewSeq) return;
            await mountDoc(body, html);
        } catch (e) {
            console.error('[post]', e);
            if (seq === viewSeq) failBody(body, e, p, tr);
        }
    }

    // 본문 글 → 화면. 사진은 풀어서 · html 블록만 따로 막힌 iframe (스크립트는 되지만 이 사이트엔 손 못 댐)
    function charsOf(p) { return Object.assign({}, SITE.chars || {}, (p && p.chars) || {}); }
    // 그리는 건 케덕 백업과 같은 엔진 (caveduck.js postRender) · 보기 설정 = 메뉴 보기 설정(모든 글) ← 글마다 (p.view)
    // 글 화면 = 케덕 백업 틀 안에 본문 (떠 있는 ✎ · 꾸미기 · 고치기 · 드래그 형광펜 — caveduck.js 하나만 고치면 다 같이)
    async function caveFragment() {
        if (caveFrag == null) {
            caveFrag = await again(async function () {
                var r = await fetch(ENG + 'caveduck/index.html?v=' + CAVE_V);
                if (!r.ok) throw new Error('caveduck/index.html ' + r.status);
                return r.text();
            });
        }
        return caveFrag;
    }
    // 보기 설정 자리: A · B 따로 (다른 사이트가 BANG_SITE.mode 로 알려 줌 · bang 은 하나) · 클린룸 노트는 카테고리 전체가 하나 (caveduck.js vRead)
    function modeNow() { return SP && SP.mode === 'b' ? 'b' : 'a'; }
    function isLab(p) { return boardOf(p.board).style === 'lab'; }
    function vkOf(p) { return isLab(p) ? 'lab-' + modeNow() : modeNow() === 'b' ? 'b' : ''; }
    async function labView(b) { var m = await cave(); return m.noteView('lab-' + modeNow(), b.name, SP && SP.mode ? modeNow().toUpperCase() : ''); }
    function peek() { return import(ENG + 'peek.js?v=1'); }   // 한 번 본 글 · 색인을 이 기기에 잠가 둠 (빠른 첫 화면)
    function peekGet(k) { return peek().then(function (m) { return m.get(k); }).catch(function () { return null; }); }
    function peekPut(k, t) { return peek().then(function (m) { return m.put(k, t); }).catch(function () {}); }
    var NEWER = null;   // 지난번 글을 먼저 보여 주고 최신을 확인하는 중 (그동안 고치기는 기다림)
    async function openText(body, p, seq) {
        cave().catch(function () {}); caveFragment().catch(function () {});   // 그리는 코드는 본문과 같이 받기
        if (FRESH[p.file] != null) return mountText(body, FRESH[p.file], p);
        var net = loadText(p.file), live = function () { return seq === viewSeq; }; net.catch(function () {});
        var old = await Promise.race([net.then(function () { return null; }, function () { return null; }), peekGet('t:' + p.file)]);
        if (!live()) return;
        if (old == null) { old = await net; if (!live()) return; peekPut('t:' + p.file, old); return mountText(body, old, p); }
        var first = mountText(body, old, p), mine = NEWER = net.then(async function (t) {
            await first.catch(function () {});
            peekPut('t:' + p.file, t);
            if (!live() || t === old || FRESH[p.file] != null) return t;
            var y = window.scrollY; await mountText(body, t, p); if (live()) window.scrollTo(0, y);
            return t;
        });
        mine.catch(function (e) { console.warn('[post] 최신 확인', e); });
        mine.then(function () { if (NEWER === mine) NEWER = null; }, function () {});   // 못 받았으면 그대로 둠 → 옛 글 위에 고치지 못하게
        return first;
    }
    async function mountText(box, text, p) {
        var m = await cave(), frag = await caveFragment();
        await m.postMount(box, frag, text, Object.assign({}, p, { chars: charsOf(p), note: isLab(p), vk: vkOf(p) }), { me: SITE.me || [] }, {
            after: afterPaint,
            view: function () { postView(p); },
            info: function () { location.hash = 'edit=' + p.id; },
            wait: function () { return NEWER; },   // 고치기 전에: 최신 확인이 끝날 때까지
            fresh: function (val) { FRESH[p.file] = val; peekPut('t:' + p.file, val); },   // 저장 전에도 다시 열면 고친 글로
            save: async function (val) {
                var repo = await needRepo(); if (!repo) throw new Error('글쓰기를 켜 주세요');
                if (NEWER && await NEWER !== text) throw new Error('그 사이 글이 바뀌어 있어서 저장하지 않았어요 · 새 글에서 다시 해 주세요');   // 지난번 글 위에 덮어쓰지 않게
                var t = {}; t[p.file] = val;
                await repo.commit('글: 꾸미기', {}, {}, null, t);
                FRESH[p.file] = val;
            }
        });
    }
    function afterPaint(box, blocks) {
        fillMedia(box);
        $$('.tx-fold-in', box).forEach(function (f) {
            if (f.querySelector(':scope > .tx-copy')) return;
            var b = document.createElement('button'); b.type = 'button'; b.className = 'tx-copy'; b.textContent = '복사';
            b.addEventListener('click', function () {
                var t = Array.prototype.filter.call(f.children, function (c) { return c !== b; }).map(function (c) { return c.innerText; }).join('\n');
                navigator.clipboard.writeText(t).then(function () { b.textContent = '복사됨'; setTimeout(function () { b.textContent = '복사'; }, 1500); });
            });
            f.insertBefore(b, f.firstChild);
        });
        $$('.tx-html', box).forEach(function (el) { if (!el.firstChild) mountBlock(el, blocks[+el.dataset.b] || ''); });
    }
    // 이 글 보기 설정 (팝업 카드) → posts.json 의 그 글 view (모든 글 기본과 다른 것만)
    async function postView(p) {
        if (isLab(p)) return labView(boardOf(p.board));
        var m = await cave();
        m.postViewSheet(Object.assign({}, p, { chars: charsOf(p), vk: vkOf(p) }), async function (diff) {
            var repo = await needRepo(); if (!repo) throw new Error('글쓰기를 켜 주세요 (자물쇠)');
            var res = await repo.commit('글: 보기 설정', {}, { 'data/posts.json': { fallback: { boards: [], posts: [] }, mutate: function (db) {
                db.posts.forEach(function (x) { if (x.id === p.id) { if (Object.keys(diff).length) x.view = diff; else delete x.view; } });
                return db;
            } } }, null, {});
            DB = res['data/posts.json'];   // 화면은 caveduck.js 가 바로 다시 그림
            if (Object.keys(diff).length) p.view = diff; else delete p.view;   // 다시 열 때 방금 저장한 설정으로
        });
    }
    // 화면 가까이 온 것만 (위아래 1200px) · 사진 많은 글이 한꺼번에 다 받지 않게
    var NEAR = null;
    function near(el, fn) {
        if (!window.IntersectionObserver) return fn();
        if (!NEAR) {
            var cb = function (es) { es.forEach(function (e) { if (!e.isIntersecting) return; NEAR.unobserve(e.target); var f = e.target._near; e.target._near = null; if (f) f(); }); };
            try { NEAR = new IntersectionObserver(cb, { root: document, rootMargin: '1200px 0px' }); } catch (e) { NEAR = new IntersectionObserver(cb, { rootMargin: '1200px 0px' }); }
        }
        el._near = fn; NEAR.observe(el);
    }
    function fillMedia(root) {
        $$('img[src^="data/images/"]', root).forEach(function (im) { imgUrl(im.getAttribute('src')).then(function (u) { if (u) im.src = u; }); });
        $$('img[data-src]', root).forEach(function (im) {
            im.referrerPolicy = 'no-referrer'; im.loading = 'lazy';
            if (im.getAttribute('src')) return;
            near(im, function () { imgUrl(im.getAttribute('data-src')).then(function (u) { if (u) im.src = u; }); });
        });
        $$('[data-bg]', root).forEach(function (el) {
            imgUrl(el.getAttribute('data-bg')).then(function (u) { if (u) el.style.backgroundImage = 'url("' + u + '")'; });
        });
    }
    // html 블록: sandbox (allow-same-origin 없음) → 이 사이트 저장소 · 토큰에 못 닿음. 높이는 안에서 알려 줌
    var SHIM = '<meta name="referrer" content="no-referrer"><base target="_blank">' +
        '<script>try{localStorage.getItem("x")}catch(e){(function(){var m={};try{Object.defineProperty(window,"localStorage",{value:{getItem:function(k){return k in m?m[k]:null},setItem:function(k,v){m[k]=String(v)},removeItem:function(k){delete m[k]},clear:function(){m={}}}})}catch(_){}})()}' +
        '(function(){var n=0,s=function(){if(++n>60)return;parent.postMessage({bangH:Math.max(document.documentElement.scrollHeight,document.body?document.body.scrollHeight:0)},"*")};' +
        'addEventListener("load",s);setTimeout(s,60);setInterval(function(){n=0},3000);try{new ResizeObserver(s).observe(document.documentElement)}catch(e){}})()<\/script>';
    async function mountBlock(el, html) {
        var paths = {}, re = /data\/images\/[A-Za-z0-9_.-]+/g, m;
        while ((m = re.exec(html))) paths[m[0]] = 1;
        for (var pth in paths) {
            try {
                var bytes = await loadBytes(pth), bin = '';
                for (var i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
                var ext = (pth.split('.').pop() || 'png').toLowerCase();
                html = html.split(pth).join('data:image/' + (ext === 'jpg' ? 'jpeg' : ext) + ';base64,' + btoa(bin));
            } catch (e) {}
        }
        var f = document.createElement('iframe');
        f.setAttribute('sandbox', 'allow-scripts allow-popups allow-popups-to-escape-sandbox');
        f.setAttribute('title', 'html');
        if (/<(html|body)[\s>]/i.test(html)) f.style.minHeight = 'min(80vh, 820px)';   // 화면 통째(100vh) 짜리
        f.srcdoc = /<head[^>]*>/i.test(html) ? html.replace(/<head[^>]*>/i, function (h) { return h + SHIM; })
            : SHIM + '<style>body{margin:0;font-family:-apple-system,BlinkMacSystemFont,"Noto Sans KR",sans-serif;font-size:15px;line-height:1.7}</style>' + html;
        el.innerHTML = ''; el.appendChild(f);
    }
    window.addEventListener('message', function (e) {
        if (!e.data || typeof e.data.bangH !== 'number') return;
        $$('.tx-html iframe').forEach(function (f) { if (f.contentWindow === e.source) f.style.height = Math.min(e.data.bangH, 20000) + 'px'; });
    });

    // 본문(HTML 문서 통째)을 iframe 에 — 본문의 디자인이 스킨과 섞이지 않게. 사진은 풀어서 blob 주소로 바꿔 끼움
    async function mountDoc(box, html) {
        var paths = {}, re = /data\/images\/[A-Za-z0-9_.-]+/g, m;
        while ((m = re.exec(html))) paths[m[0]] = 1;
        var list = Object.keys(paths), urls = await Promise.all(list.map(imgUrl));
        list.forEach(function (pth, i) { if (urls[i]) html = html.split(pth).join(urls[i]); });
        var meta = '<meta name="referrer" content="no-referrer">';
        html = /<head[^>]*>/i.test(html) ? html.replace(/<head[^>]*>/i, function (h) { return h + meta; }) : meta + html;
        var f = document.createElement('iframe');
        f.className = 'post-frame';
        f.setAttribute('title', '본문');
        f.srcdoc = html;
        box.innerHTML = '';
        box.appendChild(f);
        f.addEventListener('load', function () {
            var d = f.contentDocument;
            if (!d) return;
            // 높이를 본문에 맞춤 (100vh 같은 본문이 끝없이 커지지 않게 몇 번만)
            var n = 0, cur = 0, obs = null;
            var fit = function () {
                var h = Math.max(d.documentElement.scrollHeight, d.body ? d.body.scrollHeight : 0);
                if (Math.abs(h - cur) < 2) return;
                if (++n > 40) { if (obs) obs.disconnect(); return; }
                cur = h; f.style.height = h + 'px';
            };
            fit();
            setInterval(function () { n = 0; }, 3000);
            if (window.ResizeObserver) { obs = new ResizeObserver(fit); obs.observe(d.documentElement); }
            $$('img', d).forEach(function (im) { im.addEventListener('load', fit); });
            // 링크: #p= · #tag= 는 이 화면에서, 바깥 주소는 새 창, 본문 안 #이름 은 본문 안에서
            d.addEventListener('click', function (e) {
                var a = e.target.closest && e.target.closest('a[href]');
                if (!a) return;
                var href = a.getAttribute('href') || '';
                if (/^#(p|tag|q)=/.test(href)) { e.preventDefault(); location.hash = href; return; }
                if (href.charAt(0) === '#') {
                    e.preventDefault();
                    var t = href.length > 1 && d.getElementById(decodeURIComponent(href.slice(1)));
                    if (t) t.scrollIntoView({ behavior: 'smooth' });
                    return;
                }
                if (/^https?:/i.test(href) && !e.defaultPrevented) { e.preventDefault(); window.open(href, '_blank', 'noopener,noreferrer'); }
            });
        });
    }

    /* ---------------- 글쓰기 · 수정 · 삭제 (ghdb · 토큰) ---------------- */
    var LOCAL = {};   // 방금 올린 사진: 저장소 경로 → 이 기기 미리보기 주소
    function today() { var d = new Date(), z = function (n) { return (n < 10 ? '0' : '') + n; }; return d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate()); }
    async function needRepo() {
        if (!window.ghdb) throw new Error('ghdb 없음');
        if (!window.ghdb.hasToken() && !await window.ghdb.askToken()) return null;
        return window.ghdb.repo();
    }
    // 글쓰기 · 수정 화면은 write.js (화면 통째 · 흰 바탕) — 여기서는 필요한 기능만 넘겨 줌
    function renderEditor(id) {
        if (!window.bangWrite) { $('#page').innerHTML = '<div class="not-found element"><div class="not-found-text">글쓰기 화면을 못 불러왔어요</div></div>'; return; }
        window.bangWrite.open(id, {
            db: function () { return DB; },
            board: function () { var b = TB.w; TB.w = null; return b; },
            today: today,
            fail: function (t) { $('#page').innerHTML = '<div class="not-found element"><div class="not-found-text">' + esc(t) + '</div></div>'; },
            repo: needRepo,
            imgUrl: imgUrl,
            local: function (path, url) { LOCAL[path] = url; },
            loadText: loadText,
            mount: function (box, text, p) { return mountText(box, text, p); },
            number: numberAll,
            saved: function (db, file, text) { DB = db; FRESH[file] = text; renderSide(); },
            back: function (h) { if (location.hash === h || (h === '#' && !location.hash)) route(); else location.hash = h; }
        });
    }
    /* ---------------- 카테고리 편집 (#cats) ----------------
       posts.json boards [{id, name, cats:{키: 이름}}] · 이름 · 순서 · 하위 · 추가 · 글 없는 것만 지우기 */
    // 카테고리 편집: 줄 하나 = 카테고리 또는 하위 · 순서 바꾸기 · 하위 ↔ 상위 · 하위 펼침/접힘 기본값 · 저장할 때 글도 같이 옮김
    function renderCats() {
        ++viewSeq;
        $('.section-container').id = 'article';
        $('#pagination').parentNode.parentNode.style.display = 'none';
        markSide('');
        window.scrollTo(0, 0);
        var uid = function (pre) { return pre + Date.now().toString(36) + Math.random().toString(36).slice(2, 4); };
        var R = [];   // {t:'b'|'c', id, name, of(하위면 위 카테고리 id), fold, x(그 밖의 설정)}
        (DB.boards || []).forEach(function (b) {
            var x = Object.assign({}, b); delete x.id; delete x.name; delete x.cats; delete x.fold;
            R.push({ t: 'b', id: b.id, name: b.name || '', fold: !!b.fold, x: x });
            Object.keys(b.cats || {}).forEach(function (c) { R.push({ t: 'c', id: c, name: b.cats[c] || '', of: b.id }); });
        });
        if (SP && SP.pages) {   // 부른 사이트(white) 메뉴 순서대로: 고정 페이지 줄(이름 · 순서 · 숨김만 · 누르면 그 페이지) + 글 · 갤러리 카테고리
            var grp = {}, cur0 = null; R.forEach(function (r) { if (r.t === 'b') { cur0 = grp[r.id] = [r]; } else if (cur0) cur0.push(r); });
            var ord = [];
            SP.pages.forEach(function (pg) {
                if (pg.hidden) return;
                var app = pg.icon || pg.app ? { icon: pg.icon || '', name: pg.app || '' } : null;   // 웹앱 사진 · 이름은 그 사이트 메뉴 설정에
                if (pg.board) { var g = grp[pg.hash]; if (!g) return; g[0].name = pg.name || g[0].name; if (pg.active === false) g[0].x.hide = true; else delete g[0].x.hide; if (app) g[0].x.app = app; else delete g[0].x.app; ord = ord.concat(g); delete grp[pg.hash]; return; }
                ord.push({ t: 'b', id: pg.hash, name: pg.name || pg.hash, was: pg.name || pg.hash, fold: false, up: pg.parent || '', x: Object.assign({ page: pg.path }, pg.kid ? { kid: pg.kid, bye: pg.bye } : {}, pg.can ? { can: 1, bye: pg.bye } : {}, pg.active === false ? { hide: true } : {}, app ? { app: app } : {}) });
            });
            Object.keys(grp).forEach(function (k) { if (SP.other && SP.other(k)) return; ord = ord.concat(grp[k]); });   // SP.other(id) = 그 사이트의 다른 모드(white 듀얼) 카테고리 → 이 편집엔 안 보이고 저장해도 그대로
            R = []; var into = function (r) { if (R.indexOf(r) >= 0) return; R.push(r); ord.forEach(function (y) { if (y.up === r.id) into(y); }); };   // 고정 페이지의 아래 페이지(up = 위 페이지 id)는 늘 위 페이지 바로 밑에
            ord.forEach(function (r) { if (!r.up || !ord.some(function (y) { return y.id === r.up; })) into(r); }); ord.forEach(into);
        }
        var CBYE = '메뉴와 목록에서만 빠지고 저장한 턴은 그대로 있어요 (그 칸 화면 아래에서 되살리기)';
        if (!SP && CIDX) {   // bang: 백업 카테고리 (케덕 백업 묶음) — 맨 아래 한 덩어리 · posts.json 이 아니라 data/caveduck/index.json groups 에
            CVK.concat((CIDX.groups || []).some(function (g) { return g && !g.k && !g.del; }) ? [['', '따로 백업']] : []).forEach(function (k) {
                R.push({ t: 'b', id: 'g@' + k[0], name: k[1], up: '', x: { page: '#caveduck/' + (k[0] || '@'), cv: 1, lock: 1, kid: 'g-', k: k[0], note: '케덕 백업 · 북마클릿 [백업할 곳]에도 같이 나와요 · + 로 하위 추가' } });
                (CIDX.groups || []).forEach(function (g) { if (g && !g.del && (g.k || '') === k[0] && g.id !== k[0]) R.push({ t: 'b', id: 'g-' + g.id, name: g.name, was: g.name, up: 'g@' + k[0], x: { page: '#caveduck/' + g.id, cv: 1, can: 1, k: k[0], bye: CBYE } }); });
            });
        } else if (!SP) (loadCidx() || Promise.resolve()).then(function () { if (CIDX && parseHash().route === 'cats' && !touched) renderCats(); });   // 아직 못 읽었으면 읽고 다시
        var touched = false;
        var START = SP && SP.pages ? SP.start || 'home' : null;   // 부른 사이트(white): 처음 열 화면도 여기서 (설정 창은 디자인만)
        var P = DB.posts.map(function (p) { return { b: p.board, c: p.category || '' }; });   // 옮긴 뒤 글 수 세기용
        var GONE = [];   // 지운 고정 페이지 줄 (can = 추가 · 지우기 되는 아래 페이지: white AU) → onCats 로 알려 줌
        var MV = [];   // 저장할 때 글 · 시리즈 옮기기 [{fb, fc, tb, tc}]
        var move = function (fb, fc, tb, tc) { MV.push({ fb: fb, fc: fc, tb: tb, tc: tc }); P.forEach(function (q) { if (q.b === fb && (fc == null || q.c === fc)) { q.b = tb; q.c = tc; } }); };
        var cnt = function (r) { return P.filter(function (q) { return r.t === 'b' ? q.b === r.id : q.b === r.of && q.c === r.id; }).length + (r.t === 'b' ? galN(r.id) : 0); };
        var photo = function (r) { return !!(r && r.t === 'b' && /^ph-/.test(r.x.style || '')); };
        var pageR = function (r) { return !!(r && r.t === 'b' && r.x.page); };   // 고정 페이지 줄
        var hidOf = function (r) { if (r.t === 'b') return !!r.x.hide; for (var j = R.indexOf(r) - 1; j >= 0; j--) if (R[j].t === 'b') return !!R[j].x.hide; return false; };
        var styleOf = function (r) { return r.x.style || SITE.listStyle[r.id] || 'webzine'; };
        // 이름 겹침 (카테고리 · 하위 전부 통틀어 · 띄어쓰기 · 대소문자 무시)
        var cvn = function (r) { return r.x && r.x.cv ? 'cv|' : ''; };   // 케덕 백업 칸 이름은 글 카테고리 이름과 겹쳐도 됨
        var norm = function (t) { return String(t || '').trim().replace(/\s+/g, ' ').toLowerCase(); };
        var dups = function () { var seen = {}, out = {}; R.forEach(function (r) { var k = norm(r.name); if (!k || hidOf(r)) return; k = cvn(r) + k; if (seen[k]) out[k] = 1; seen[k] = 1; }); return out; };   // 숨긴 줄은 안 셈
        var markDup = function () {
            var d = dups(), any = false;
            $$('.cats-row').forEach(function (el) { var rr = R[+el.dataset.i], on = !hidOf(rr) && !!d[cvn(rr) + norm(rr.name)]; el.classList.toggle('dup', on); if (on) any = true; });
            var w = $('.cats-dupw'); if (w) w.hidden = !any;
        };
        var subs = function (id) { return R.filter(function (r) { return r.t === 'c' && r.of === id; }); };
        var lv = function (r) { var n = 0, y = r; while (y && y.up && n < 4) { y = R.filter(function (z) { return z.t === 'b' && z.id === y.up; })[0]; if (y) n++; } return n; };   // 고정 페이지 깊이 (0 = 맨 위 · 1 = 아래 · 2 = 그 아래)
        var block = function (i) { var j = i + 1, d = lv(R[i]); while (j < R.length && (R[j].t === 'c' || lv(R[j]) > d)) j++; return j - i; };   // 카테고리 + 그 하위(아래 페이지) 줄 수
        var sibB = function (i) { for (var j = i - 1, d = lv(R[i]); j >= 0; j--) if (R[j].t === 'b' && lv(R[j]) <= d) return lv(R[j]) === d ? j : -1; return -1; };   // 같은 묶음 안 바로 위 줄
        var prevB = function (i) { for (var j = i - 1; j >= 0; j--) if (R[j].t === 'b') return j; return -1; };
        var IC2 = {
            up: '<path d="M7 14l5-5 5 5"/>', down: '<path d="M7 10l5 5 5-5"/>',
            inn: '<path d="M9 6v7a3 3 0 0 0 3 3h7"/><path d="M16 13l3 3-3 3"/>', out: '<path d="M15 18V11a3 3 0 0 0-3-3H5"/><path d="M8 5L5 8l3 3"/>',
            x: '<path d="M7 7l10 10M17 7L7 17"/>', plus: '<path d="M12 6v12M6 12h12"/>',
            open: '<path d="M7 10l5 5 5-5"/>', shut: '<path d="M10 7l5 5-5 5"/>',
            eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/>', eyeoff: '<path d="M4 4l16 16"/><path d="M9.9 5.8A9.6 9.6 0 0 1 12 5.5c6 0 9.5 6.5 9.5 6.5a17 17 0 0 1-3 3.8M6.6 7.2A16.6 16.6 0 0 0 2.5 12S6 18.5 12 18.5a9 9 0 0 0 4.3-1.1"/>'
        };
        var ib = function (a, ic, label, off, on) { return '<button type="button" class="cats-ib' + (on ? ' on' : '') + '" data-a="' + a + '" aria-label="' + label + '" title="' + label + '"' + (off ? ' disabled' : '') + '><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + IC2[ic] + '</svg></button>'; };
        function draw() { draw0(); if ($('.cats-dupw')) markDup(); }
        function draw0() {
            $('#page').innerHTML = '<section class="section-article cats">' +
                '<div class="article-top"><a class="article-back" href="#" aria-label="뒤로">' + icon('left') + '<span>뒤로</span></a></div>' +
                '<h2 class="cats-h">카테고리 편집</h2>' +
                '<p class="cats-hint">맨 앞 화살표: 사이드바에서 하위 펼쳐 둘지 · 접어 둘지<br>꺾인 화살표: 위 카테고리의 하위로 넣기 · 하위를 카테고리로 꺼내기 (글도 같이 옮겨져요)<br>목록 모양: 카테고리마다 · <b>사진 갤러리</b>로 고르면 글 대신 사진을 올리는 칸이 돼요</p>' +
                (SP ? '' : '<div class="cats-icon"><img id="cats-icon-img" src="bunny/icon.png?t=' + Date.now() + '" alt="" onerror="this.style.visibility=\'hidden\'"><div><b>기본 웹앱 아이콘</b><span>카테고리 사진을 안 정한 곳 · 첫 화면에서 홈 화면에 추가할 때 · 카테고리마다 따로는 아래 줄의 작은 사진</span></div><button type="button" class="cats-ib2" data-a="icon">바꾸기</button></div>') +
                (START != null ? '<label class="cats-start"><span>처음 열 화면</span><select data-s="start">' + R.filter(function (r) { return r.t === 'b' && (!r.x.hide || r.id === START); }).map(function (r) { return '<option value="' + esc(r.id) + '"' + (r.id === START ? ' selected' : '') + '>' + esc(r.name || r.id) + '</option>'; }).join('') + '</select></label>' : '') +
                '<p class="cats-hint cats-rule">⚠ 카테고리 이름은 <b>겹치면 안 돼요</b> (하위 이름 포함 · 띄어쓰기 · 대소문자 무시)</p>' +
                '<p class="cats-dupw" hidden>빨간 줄 이름이 다른 것과 겹쳐요 · 바꿔야 저장돼요</p>' +
                '<div class="cats-list">' + R.map(function (r, i) {
                    var n = cnt(r), sub = r.t === 'c', nx = sub ? null : R[i + block(i)], lk = !!(r.x && r.x.lock);
                    var first = sub ? !(R[i - 1] && R[i - 1].t === 'c') : lk || sibB(i) < 0;
                    var last = sub ? !(R[i + 1] && R[i + 1].t === 'c') : lk || !nx || lv(nx) < lv(r) || !!(nx.x && nx.x.lock);
                    var hasSub = !sub && subs(r.id).length, ph = photo(r), pb0 = prevB(i);
                    var posts = sub ? 0 : P.filter(function (q) { return q.b === r.id; }).length, pics = sub ? 0 : galN(r.id);
                    var pg = pageR(r), dp = pg ? lv(r) : 0, hid = !sub && !!r.x.hide;
                    var ap = (r.x && r.x.app) || {}, apSrc = ap.file ? ap.file.url : ap.icon ? appIconUrl(ap.icon) : (SP && SP.defIcon) || 'bunny/icon.png';
                    var appH = sub ? '' : '<div class="cats-app"><button type="button" class="cats-appic' + (ap.icon || ap.file ? ' on' : '') + '" data-a="appic" aria-label="홈 화면 사진 바꾸기" title="홈 화면 사진 (누르면 바꾸기)"><img src="' + esc(apSrc) + '" alt="" onerror="this.style.visibility=\'hidden\'"></button>' +
                        '<input class="cats-appn" data-s="app" value="' + esc(ap.name || '') + '" placeholder="홈 화면 이름 · ' + esc(r.name || '') + '">' +
                        (ap.icon || ap.file ? '<button type="button" class="cats-appx" data-a="appx" aria-label="기본 사진으로" title="기본 사진으로">기본</button>' : '') + '</div>';
                    var opt = sub ? '' : pg ? '<div class="cats-opt"><span class="cats-pg">페이지 · ' + esc(r.x.note || r.x.page) + '</span>' + (r.x.cv ? '' : appH) + '</div>' : '<div class="cats-opt"><label class="cats-sel"><span>목록 모양</span><select data-s="style">' + KINDS.list.reduce(function (acc, k) {
                        // 글 ↔ 사진 갤러리 언제든 왔다 갔다 (바꿔도 글 · 사진은 그대로 남고, 화면에서 '글 보기 · 사진 보기'로 둘 다 열림) · 양식은 kinds.js
                        var g = acc.g !== k.group ? (acc.g ? '</optgroup>' : '') + '<optgroup label="' + esc(k.group) + '">' : '';
                        acc.g = k.group; acc.h += g + '<option value="' + k.id + '" title="' + esc(k.desc || '') + '"' + (styleOf(r) === k.id ? ' selected' : '') + '>' + esc(k.name) + '</option>'; return acc;
                    }, { g: '', h: '' }).h + '</optgroup></select></label>' + (KINDS.of && KINDS.of(styleOf(r)) ? '<span class="cats-kd">' + esc(KINDS.of(styleOf(r)).desc || '') + '</span>' : '') +
                        (posts && pics ? '<span class="cats-both">글 ' + posts + ' · 사진 ' + pics + '</span>' : '') +
                        (ph ? '<label class="cats-chk"><input type="checkbox" data-s="orig"' + (r.x.orig !== false && (r.x.orig || styleOf(r) !== 'ph-cap') ? ' checked' : '') + '><span>원본 그대로 보관 (메타데이터 · AI 정보 유지)</span></label>' : '') + appH + '</div>';
                    return '<div class="cats-row' + (sub ? ' cats-sub' : '') + (ph ? ' cats-ph' : '') + (pg ? ' cats-page' : '') + (hid ? ' cats-hid' : '') + (dp ? ' cats-dp' : '') + '"' + (dp ? ' style="--dp:' + dp + '"' : '') + ' data-i="' + i + '">' +
                        (sub ? '' : hasSub ? ib('fold', r.fold ? 'shut' : 'open', r.fold ? '하위 접어 둠 (누르면 펼쳐 둠)' : '하위 펼쳐 둠 (누르면 접어 둠)') : '<i class="cats-sp"></i>') +
                        '<span class="cats-inw"><input class="cats-in" value="' + esc(r.name) + '" placeholder="' + (sub ? '하위 이름' : '카테고리 이름') + '"' + (lk ? ' readonly' : '') + '></span>' +
                        '<span class="cats-n">' + n + '</span>' +
                        ib('up', 'up', '위로', first) + ib('down', 'down', '아래로', last) +
                        (sub ? ib('out', 'out', '카테고리로 꺼내기') : dp ? '<i class="cats-sp"></i>' : ib('in', 'inn', pics ? '사진이 있으면 하위로 못 넣어요' : '위 카테고리의 하위로', pg || pb0 < 0 || hasSub || pics > 0 || photo(R[pb0]) || pageR(R[pb0]))) +
                        (sub ? '' : pg && !r.x.kid ? '<i class="cats-sp"></i>' : ib('sub', 'plus', '하위 추가')) +
                        (sub ? '' : r.x.cv ? '<i class="cats-sp"></i>' : ib('hide', hid ? 'eyeoff' : 'eye', hid ? '숨김 (누르면 메뉴에 보임)' : '메뉴에 보임 (누르면 숨김)', false, hid)) +
                        (pg ? (r.x.can ? ib('del', 'x', '지우기') : '<i class="cats-sp"></i>') : ib('del', 'x', n > 0 ? '글 · 사진이 있으면 못 지워요' : '지우기', n > 0 || hasSub)) + opt + '</div>';
                }).join('') + '</div>' +
                '<button type="button" class="cats-add" data-a="add">+ 카테고리 추가</button>' +
                '<div class="cats-bar"><a class="cats-cancel" href="#">취소</a><button type="button" class="cats-save" data-a="save">저장</button></div></section>';
        }
        draw(); markDup();
        var box = $('#page');
        box.onchange = function (e) {
            var t = e.target, row = t.closest('.cats-row');
            if (t.dataset.s === 'start') { START = t.value; return; }
            if (!row || !t.dataset.s) return;
            var r = R[+row.dataset.i];
            if (t.dataset.s === 'style') { r.x.style = t.value; if (/^ph-/.test(t.value) && r.x.orig == null) r.x.orig = t.value !== 'ph-cap'; draw(); markDup(); }
            if (t.dataset.s === 'orig') r.x.orig = t.checked;
            if (t.dataset.s === 'app') { r.x.app = Object.assign({}, r.x.app, { name: t.value.trim() }); }
        };
        var focusRow = function (i) { var el = $$('.cats-row')[i]; if (el) el.querySelector('.cats-in').focus(); };
        box.oninput = function (e) {
            touched = true;
            var t = e.target; if (!t.classList.contains('cats-in')) return;
            R[+t.closest('.cats-row').dataset.i].name = t.value;
            markDup();
        };
        box.onclick = async function (e) {
            var btn = e.target.closest('[data-a]'); if (!btn || btn.disabled || btn.classList.contains('busy')) return;
            touched = true;
            var a = btn.dataset.a, row = btn.closest('.cats-row'), i = row ? +row.dataset.i : -1, r = R[i], k, blk, pb, nb;
            if (a === 'add') { k = R.findIndex(function (y) { return y.x && y.x.lock; }); if (k < 0) k = R.length; R.splice(k, 0, { t: 'b', id: uid('b'), name: '', fold: false, x: {} }); draw(); return focusRow(k); }
            if (a === 'fold') { r.fold = !r.fold; return draw(); }
            if (a === 'hide') { if (r.x.hide) delete r.x.hide; else r.x.hide = true; return draw(); }
            if (a === 'icon') return pickIcon(btn);
            if (a === 'appic') return squareIcon(function (out) { r.x.app = Object.assign({}, r.x.app, { file: out }); draw(); });   // 카테고리 웹앱 사진 (저장할 때 올림)
            if (a === 'appx') { r.x.app = Object.assign({}, r.x.app, { icon: '' }); delete r.x.app.file; return draw(); }
            if (a === 'sub' && r.x.kid) { k = i + block(i); R.splice(k, 0, { t: 'b', id: r.x.kid + uid('n'), name: '', fresh: true, fold: false, up: r.id, x: Object.assign({ page: '저장하면 생겨요', can: 1 }, r.x.cv ? { cv: 1, k: r.x.k } : {}) }); draw(); return focusRow(k); }
            if (a === 'sub') { k = i + block(i); R.splice(k, 0, { t: 'c', id: uid('c'), name: '', of: r.id }); draw(); return focusRow(k); }
            if (a === 'up' || a === 'down') {
                if (r.t === 'c') { k = a === 'up' ? i - 1 : i + 1; R[i] = R[k]; R[k] = r; return draw(); }
                pb = sibB(i); blk = R.splice(i, block(i));   // 아래 페이지까지 묶음째
                if (a === 'up') { R.splice.apply(R, [pb, 0].concat(blk)); }
                else { nb = i + block(i); R.splice.apply(R, [nb, 0].concat(blk)); }
                return draw();
            }
            if (a === 'in') {   // 카테고리 → 바로 위 카테고리의 하위 (글: board → 위 카테고리 · category → 이 id)
                pb = prevB(i); var to = R[pb];
                var cid = subs(to.id).some(function (s) { return s.id === r.id; }) ? uid('c') : r.id;
                move(r.id, null, to.id, cid);
                R.splice(i, 1);
                var at = pb + block(pb); R.splice(at, 0, { t: 'c', id: cid, name: r.name, of: to.id });
                return draw();
            }
            if (a === 'out') {   // 하위 → 카테고리 (위 카테고리 바로 다음)
                var nid = R.some(function (y) { return y.t === 'b' && y.id === r.id; }) ? uid('b') : r.id;
                move(r.of, r.id, nid, '');
                R.splice(i, 1);
                pb = prevB(i);
                k = pb + block(pb); R.splice(k, 0, { t: 'b', id: nid, name: r.name, fold: false, x: {} });
                return draw();
            }
            if (a === 'del') { if (r.name && !await bangAsk.yes('\'' + r.name + '\' 지울까요?' + (r.x && r.x.bye ? '\n' + r.x.bye : ''))) return; if (pageR(r)) { if (!r.fresh) GONE.push(r.id); if (START === r.id) START = 'home'; } R.splice(i, 1); return draw(); }
            if (a === 'save') {
                if (R.some(function (y) { return !String(y.name || '').trim(); })) return bangAsk.say('이름이 빈 줄이 있어요');
                var dd = Object.keys(dups()); if (dd.length) { markDup(); return bangAsk.say('카테고리 이름이 겹쳐요: ' + dd.join(', ').replace(/cv\|/g, '') + '\n겹치지 않게 바꿔 주세요'); }
                R.forEach(function (y) {   // 사진 갤러리: 사진 저장소 폴더 이름 (무작위 · 카테고리 이름이 공개 저장소에 안 드러나게)
                    if (!photo(y) || y.x.gdir) return;
                    var a = crypto.getRandomValues(new Uint8Array(5)); y.x.gdir = Array.prototype.map.call(a, function (v) { return ('0' + v.toString(16)).slice(-2); }).join('');
                });
                var repo; try { repo = await needRepo(); } catch (er) { return bangAsk.say(er.message); }
                if (!repo || btn.disabled) return;
                btn.classList.add('busy'); btn.disabled = true; btn.textContent = '저장 중…';
                var FILES = {};
                try {   // 카테고리 웹앱 사진: bang 은 여기서 bunny/icons/ 에 (공개 파일 · 메타데이터 없이 새로 그린 것) · 다른 사이트는 그 사이트가 올림 (onCats)
                    if (!SP) for (var ui = 0; ui < R.length; ui++) {
                        var ya = R[ui].x && R[ui].x.app; if (!ya) continue;
                        var oldI = (DB.boards.find(function (b) { return b.id === R[ui].id; }) || {}).app;
                        oldI = oldI && oldI.icon;
                        if (ya.file) { var ip = 'bunny/icons/' + R[ui].id + '-' + Date.now().toString(36) + '.jpg'; FILES[ip] = await repo.putBlob(ya.file.bytes, null, ip); ya.icon = ip; delete ya.file; }
                        if (oldI && oldI !== ya.icon && /^bunny\/icons\//.test(oldI)) FILES[oldI] = null;
                    }
                } catch (er) { bangAsk.say('사진을 못 올렸어요: ' + (er.message || er)); btn.classList.remove('busy'); btn.disabled = false; btn.textContent = '저장'; return; }
                var B = [];
                R.forEach(function (y) {
                    if (y.t === 'b' && y.x.page) { B.push(null); return; }   // 고정 페이지 줄은 그 사이트 메뉴 설정에만 (posts.json 엔 안 넣음)
                    if (y.t === 'b') {
                        var b = Object.assign({ id: y.id, name: y.name.trim() }, y.x || {}); if (y.fold) b.fold = true;
                        if (SP || !b.app || (!b.app.icon && !b.app.name)) delete b.app; else b.app = Object.assign({}, b.app.icon ? { icon: b.app.icon } : {}, b.app.name ? { name: b.app.name } : {});
                        B.push(b);
                    }
                    else { var pbB = B[B.length - 1]; pbB.cats = pbB.cats || {}; pbB.cats[y.id] = y.name.trim(); }
                });
                try {
                    var CI = 'data/caveduck/index.json', GJ = {}, cvR = !SP ? R.filter(function (y) { return y.x && y.x.cv && y.x.can; }) : [];
                    if (cvR.length || GONE.length && !SP) {   // 백업 카테고리: 바뀐 것만 묶음 목록에
                        var GM = await import(ENG + 'caveduck/groups.js?v=5'), now0 = ((await repo.readJSON(CI, { rooms: {} })) || {}).groups || [];
                        var gr = cvR.map(function (y) { return { hash: y.id, name: y.name.trim(), was: y.was, fresh: y.fresh, k: y.x.k }; });
                        var gp = GM.plan(now0, gr, GONE, 'g-'), ids = gr.map(function (y) { return y.hash.slice(2); });
                        var after = GM.order(GM.merge(now0, gp.edits), ids);
                        if (JSON.stringify(after) !== JSON.stringify(GM.merge(now0, []))) GJ[CI] = { fallback: { rooms: {} }, mutate: function (cur) { cur = cur || { rooms: {} }; cur.groups = GM.order(GM.merge(cur.groups, gp.edits), ids); return cur; } };
                    }
                    var res = await repo.commit('글: 카테고리', FILES, Object.assign(GJ, { 'data/posts.json': { fallback: { boards: [], posts: [] }, mutate: function (db) {
                        MV.forEach(function (m) {
                            (db.posts || []).concat(db.series || []).forEach(function (p) {
                                if (p.board !== m.fb || (m.fc != null && (p.category || '') !== m.fc)) return;
                                p.board = m.tb; if (m.tc) p.category = m.tc; else delete p.category;
                            });
                        });
                        var used = {}; db.posts.forEach(function (p) { used[p.board] = 1; });
                        var keep = (db.boards || []).filter(function (b) { return (used[b.id] || (SP && SP.other && SP.other(b.id))) && !B.some(function (x) { return x && x.id === b.id; }); });   // (B 의 null = 고정 페이지 줄) 다른 기기에서 그사이 글이 생긴 카테고리는 남김
                        db.boards = B.filter(Boolean).concat(keep);
                        return db;
                    } } }), null, {});
                    DB = res['data/posts.json']; if (res[CI]) CIDX = res[CI];
                    if (SP && SP.onCats) await SP.onCats(R.filter(function (y) { return y.t === 'b'; }).map(function (y) {   // 그 사이트 메뉴(순서 · 이름 · 보임)도 같이
                        var ya2 = y.x.app || {};
                        return { hash: y.id, name: y.name.trim(), active: !y.x.hide, page: y.x.page || '', board: !y.x.page, up: y.up || '', was: y.was, fresh: !!y.fresh, photo: photo(y), icon: ya2.icon || '', app: ya2.name || '', iconBytes: ya2.file ? ya2.file.bytes : null };
                    }), START != null ? { start: START, gone: GONE } : null);
                    FOLD = {}; try { localStorage.removeItem(LS + 'fold'); } catch (er) {}   // 편집에서 정한 펼침 · 접힘이 기준
                    renderSide();
                    renderCats();   // 저장해도 이 화면 그대로
                    var ok = $('.cats-save'); if (ok) { ok.textContent = '저장됨 ✓'; setTimeout(function () { if (ok.isConnected) ok.textContent = '저장'; }, 1500); }
                } catch (er) { bangAsk.say('저장 실패: ' + (er.message || er)); btn.classList.remove('busy'); btn.disabled = false; btn.textContent = '저장'; }
            }
        };
    }

    // 웹앱 아이콘 (bang): 고른 사진을 512 정사각형 PNG 로 새로 그려서 (메타데이터 없음) bunny/icon.png 에 · 공개 파일이라 data/ 밖
    async function pickIcon(btn) {
        var repo; try { repo = await needRepo(); } catch (er) { return bangAsk.say(er.message); }
        if (!repo) return;
        var inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*';
        inp.onchange = async function () {
            var f = inp.files && inp.files[0]; if (!f) return;
            btn.disabled = true; btn.textContent = '올리는 중…';
            try {
                var bmp = await createImageBitmap(f), z = Math.min(bmp.width, bmp.height), c = document.createElement('canvas'); c.width = c.height = 512;
                c.getContext('2d').drawImage(bmp, (bmp.width - z) / 2, (bmp.height - z) / 2, z, z, 0, 0, 512, 512); ghdb.noHide(c.getContext('2d'), 512, 512);
                var blob = await new Promise(function (ok) { c.toBlob(ok, 'image/png'); });
                var sha = await repo.putBlob(ghdb.pure(new Uint8Array(await blob.arrayBuffer())), null, 'bunny/icon.png');
                await repo.commit('사이트: 웹앱 아이콘', { 'bunny/icon.png': sha }, {}, null, {});
                var im = $('#cats-icon-img'); if (im) { im.src = URL.createObjectURL(blob); im.style.visibility = ''; }
                btn.textContent = '바꿨어요 ✓';
            } catch (er) { bangAsk.say('아이콘을 못 올렸어요: ' + (er.message || er)); btn.textContent = '바꾸기'; }
            btn.disabled = false; setTimeout(function () { if (btn.isConnected) btn.textContent = '바꾸기'; }, 1800);
        };
        inp.click();
    }

    // 홈 화면 사진: 가운데 정사각형 512 · 흰 바탕 JPEG 로 새로 그림 (메타데이터 없음 · 홈 화면 아이콘은 투명 못 씀) · white 와 같게
    function squareIcon(done) {
        var inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*';
        inp.onchange = async function () {
            var f = inp.files && inp.files[0]; if (!f) return;
            try {
                var bmp = await createImageBitmap(f), z = Math.min(bmp.width, bmp.height), c = document.createElement('canvas'); c.width = c.height = 512;
                var cx = c.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, 512, 512);
                cx.drawImage(bmp, (bmp.width - z) / 2, (bmp.height - z) / 2, z, z, 0, 0, 512, 512);
                var blob = await new Promise(function (ok) { c.toBlob(ok, 'image/jpeg', 0.9); });
                done({ bytes: ghdb.pure(new Uint8Array(await blob.arrayBuffer())), url: URL.createObjectURL(blob) });
            } catch (er) { bangAsk.say('사진을 못 읽었어요'); }
        };
        inp.click();
    }
    function appIconUrl(p) { return /^https?:/.test(p) ? p : new URL(p, document.baseURI).href; }
    // 홈 화면에 추가할 때 쓰는 사진 · 이름: 지금 보는 카테고리 것 (bang · white 는 그 사이트가 직접)
    function appIdentity(route) {
        if (SP) return;
        var b = DB.boards.find(function (x) { return x.id === String(route || '').split('/')[0]; }), ap = (b && b.app) || {};
        var set = function (sel, attr, v) { var el = document.querySelector(sel); if (el) el.setAttribute(attr, v); };
        set('link[rel="apple-touch-icon"]', 'href', ap.icon ? appIconUrl(ap.icon) : 'bunny/icon.png');
        set('meta[name="apple-mobile-web-app-title"]', 'content', ap.name || (b ? b.name : SITE.title) || SITE.title);
    }

    async function delPost(p) {
        if (!await bangAsk.yes('「' + (p.title || '') + '」 휴지통으로 옮길까요?\n30일 지나면 본문까지 완전히 지워져요 (그 전엔 휴지통에서 되살리기)' + (p.cave ? '\n(턴은 미분류함으로 돌아가요)' : ''))) return;
        var repo; try { repo = await needRepo(); } catch (er) { bangAsk.say(er.message); return; }
        if (!repo) return;
        try {
            var T = await trashMod(), tid = 't' + Date.now().toString(36);
            var json = T.part([{ id: tid, kind: '글', title: p.title || '(제목 없음)', text: [boardOf(p.board).name, p.date, p.summary].filter(Boolean).join(' · '),
                path: 'data/posts.json', key: 'posts', item: p, files: p.file ? [p.file] : [], href: '#trash=' + tid }]);
            json['data/posts.json'] = { fallback: { boards: [], posts: [] }, mutate: function (db) {
                db.posts = db.posts.filter(function (x) { return x.id !== p.id; }); return db;
            } };
            var res = await repo.commit('글: 휴지통', {}, json, null, {});
            DB = res['data/posts.json']; if (p.file) delete FRESH[p.file];
            loadTrash();
            location.hash = p.cave ? (p.cave.src ? 'main' : 'inbox/' + p.cave.room) : p.board;
        } catch (er) { console.error('[del]', er); bangAsk.say('지우지 못했어요: ' + er.message); }
    }

    /* ---------------- 휴지통 = 공통 엔진 trash.js (bang · white 같이 · 데이터 그 사이트 data/trash.json) ---------------- */
    var TRASH_V = 3, TR = [];
    function trashMod() { return import(ENG + 'trash.js?v=' + TRASH_V); }
    function trashOf() { return TR; }
    async function loadTrash() {
        if (!(window.ghdb && window.ghdb.hasToken())) return;
        try {
            var T = await trashMod();
            if (DB.trash && DB.trash.length) {   // 예전 posts.json trash[] → data/trash.json
                var old = DB.trash, j = T.part(old.map(function (t) { var q = Object.assign({}, t); delete q.del; return { kind: '글', title: t.title || '(제목 없음)', text: [boardOf(t.board).name, t.date].filter(Boolean).join(' · '), path: 'data/posts.json', key: 'posts', item: q, files: t.file ? [t.file] : [], del: t.del }; }));
                j['data/posts.json'] = { fallback: { boards: [], posts: [] }, mutate: function (db) { delete db.trash; return db; } };
                var res = await window.ghdb.repo().commit('휴지통 옮김', {}, j, null, {}); DB = res['data/posts.json'];
            }
            await T.autoPurge();
            TR = await T.load();
        } catch (e) { console.warn('[trash]', e); }
        renderSide(); tbSync();
        if (parseHash().route === 'trash') renderTrash();
    }
    window.addEventListener('bang-trash', function (e) {
        if (e.detail && e.detail.restored && e.detail.restored.path === 'data/posts.json') window.ghdb.repo().readJSON('data/posts.json', DB).then(function (d) { DB = d; DB.boards = DB.boards || []; DB.posts = DB.posts || []; renderSide(); });
    });
    function renderTrash() {
        ++viewSeq;
        $('.section-container').id = 'trash';
        $('#pagination').parentNode.parentNode.style.display = 'none';
        markSide('trash');
        trashMod().then(function (T) {
            var list = TR.slice().sort(function (a, b) { return (b.del || '').localeCompare(a.del || ''); });
            var kinds = []; list.forEach(function (e) { if (kinds.indexOf(e.kind) < 0) kinds.push(e.kind); });
            var f = renderTrash.f && kinds.indexOf(renderTrash.f) >= 0 ? renderTrash.f : '';
            var show = f ? list.filter(function (e) { return e.kind === f; }) : list;
            $('#page').innerHTML = '<section class="tr">' +
                '<header class="tr-h"><div><div class="tr-k">TRASH</div><h2>휴지통</h2><p>지운 것은 ' + T.DAYS + '일 동안 여기 있어요 · 그 뒤 또는 비우면 완전히 지워져요</p></div>' +
                (list.length ? '<button type="button" class="tr-empty" data-t="empty">' + icon('trash') + '비우기</button>' : '') + '</header>' +
                (kinds.length > 1 ? '<div class="tr-f"><button type="button" data-t="f" data-v=""' + (f ? '' : ' class="on"') + '>전체 ' + list.length + '</button>' + kinds.map(function (k) { return '<button type="button" data-t="f" data-v="' + esc(k) + '"' + (f === k ? ' class="on"' : '') + '>' + esc(k) + ' ' + list.filter(function (e) { return e.kind === k; }).length + '</button>'; }).join('') + '</div>' : '') +
                (show.length ? show.map(function (e) {
                    var d = T.left(e), sub = '<span><i class="tr-kind">' + esc(e.kind || '') + '</i>' + (e.text && e.href ? esc(e.text) + ' · ' : '') + '<em class="' + (d <= 3 ? 'soon' : '') + '">' + d + '일 남음</em></span>';
                    var main = e.href ? '<a class="tr-main" href="' + esc(e.href) + '"><b>' + esc(e.title || '(제목 없음)') + '</b>' + sub + '</a>'
                        : '<div class="tr-main" data-t="open"><b>' + esc(e.title || '(내용 없음)') + '</b>' + sub + (e.text && e.text !== e.title ? '<p class="tr-tx">' + esc(e.text) + '</p>' : '') + '</div>';
                    return '<div class="tr-row" data-id="' + esc(e.id) + '">' + main +
                        '<button type="button" data-t="restore" title="되살리기" aria-label="되살리기">' + icon('back') + '</button>' +
                        '<button type="button" class="del" data-t="purge" title="완전히 지우기" aria-label="완전히 지우기">' + icon('trash') + '</button></div>';
                }).join('') : '<p class="tr-none">휴지통이 비어 있어요</p>') + '</section>';
            $('.tr').addEventListener('click', async function (ev) {
                var btn = ev.target.closest('[data-t]'); if (!btn || btn.disabled) return;
                var row = btn.closest('.tr-row'), id = row && row.dataset.id, t = btn.dataset.t;
                var item = id && TR.find(function (x) { return x.id === id; });
                if (t === 'f') { renderTrash.f = btn.dataset.v; return renderTrash(); }
                if (t === 'open') { row.classList.toggle('open'); return; }
                if (t === 'empty' && !await bangAsk.yes('휴지통 ' + TR.length + '개를 완전히 지울까요? (되살릴 수 없어요)')) return;
                if (t === 'purge' && !await bangAsk.yes('「' + ((item && item.title) || '') + '」 완전히 지울까요? (되살릴 수 없어요)')) return;
                btn.disabled = true;
                try {
                    if (t === 'restore') await T.restore(item);
                    else if (t === 'purge') await T.purge([id], null, '휴지통: 완전히 지움');
                    else if (t === 'empty') await T.purge(TR.map(function (x) { return x.id; }));
                    TR = await T.load();
                } catch (er) { bangAsk.say('못 했어요: ' + er.message); }
                renderSide(); tbSync(); renderTrash();
            });
        });
    }

    /* ---------------- 사진 갤러리 (gallery.js · 필요할 때만 불러옴) ---------------- */
    var GAL_V = 20;
    function gal() { return import(ENG + 'gallery.js?v=' + GAL_V); }
    function loadGidx() {
        gal().then(function (g) { return g.loadIndex(); }).then(function (x) { GIDX = x; renderSide(); markSide(parseHash().route); }).catch(function (e) { console.warn('[gallery]', e); });
    }
    window.addEventListener('bang-ooc', function () { renderSide(); markSide(parseHash().route); });   // OOC 서랍 수
    window.addEventListener('bang-gallery', function (e) { if (e.detail) GIDX = e.detail; renderSide(); markSide(parseHash().route); });
    async function renderGallery(b, sub, up) {
        var seq = ++viewSeq;
        $('.section-container').id = 'photo';
        $('#pagination').parentNode.parentNode.style.display = 'none';
        markSide(b.id);
        window.scrollTo(0, 0);
        $('#page').innerHTML = '<div class="gl-loading">불러오는 중…</div>';
        if (!/^ph-/.test(b.style || '')) b = Object.assign({}, b, { style: 'ph-grid' });   // 글 목록 카테고리의 사진 보기
        try {
            var g = await gal();
            if (seq !== viewSeq) return;
            await g.mount($('#page'), { board: b, sub: sub, up: !!up, db: function () { return DB; }, setDb: function (d) { DB = d; renderSide(); }, alive: function () { return seq === viewSeq; } });
        } catch (e) {
            console.error('[gallery]', e);
            if (seq === viewSeq) $('#page').innerHTML = '<div class="not-found element"><div class="not-found-text">갤러리를 못 열었어요 · ' + esc(e.message || e) + '</div></div>';
        }
    }

    /* ---------------- 클린룸 노트 (lab.js · 목록 모양 'lab' · 필요할 때만 불러옴) ---------------- */
    async function renderLab(b) {
        var seq = ++viewSeq;
        $('.section-container').id = 'lab';
        $('#pagination').parentNode.parentNode.style.display = 'none';
        markSide(b.id);
        window.scrollTo(0, 0);
        $('#page').innerHTML = '<div class="gl-loading">불러오는 중…</div>';
        try {
            var m = await import(ENG + 'lab.js?v=' + ((window.BANG_V || {}).lab || 1));
            if (seq !== viewSeq) return;
            await m.mount($('#page'), { board: b, slug: slugOf, number: numberAll, db: function () { return DB; },
                posts: function () { return visible().filter(function (p) { return p.board === b.id; }); },
                setDb: function (d, text) { DB = d; Object.keys(text || {}).forEach(function (f) { FRESH[f] = text[f]; }); renderSide(); },
                view: function () { return labView(b); }, imgUrl: imgUrl, text: function (f) { return loadText(f).then(function (t) { peekPut('t:' + f, t); return t; }); }, local: function (p, u) { LOCAL[p] = u; },
                write: function () { TB.w = b.id; location.hash = 'write'; }, alive: function () { return seq === viewSeq; } });
        } catch (e) {
            console.error('[lab]', e);
            if (seq === viewSeq) $('#page').innerHTML = '<div class="not-found element"><div class="not-found-text">클린룸 노트를 못 열었어요 · ' + esc(e.message || e) + '</div></div>';
        }
    }

    /* ---------------- OOC 서랍 (ooc.js · 필요할 때만 불러옴) ---------------- */
    async function renderOoc() {
        var seq = ++viewSeq;
        $('.section-container').id = 'ooc';
        $('#pagination').parentNode.parentNode.style.display = 'none';
        markSide('ooc');
        window.scrollTo(0, 0);
        try {
            var m = await import(ENG + 'ooc.js?v=' + ((window.BANG_V || {}).ooc || 1));
            if (seq !== viewSeq) return;
            await m.mount($('#page'), { alive: function () { return seq === viewSeq; } });
            renderSide(); markSide('ooc');
        } catch (e) {
            console.error('[ooc]', e);
            if (seq === viewSeq) $('#page').innerHTML = '<div class="not-found element"><div class="not-found-text">OOC 서랍을 못 열었어요 · ' + esc(e.message || e) + '</div></div>';
        }
    }

    /* ---------------- 방문 기록 (visit.js · 필요할 때만 불러옴 · 보내는 쪽은 hit.js) ---------------- */
    async function renderVisit() {
        var seq = ++viewSeq;
        $('.section-container').id = 'visit';
        $('#pagination').parentNode.parentNode.style.display = 'none';
        markSide('visit');
        window.scrollTo(0, 0);
        try {
            var m = await import(ENG + 'visit.js?v=' + ((window.BANG_V || {}).visit || 1));
            if (seq === viewSeq) await m.mount($('#page'), { alive: function () { return seq === viewSeq; } });
        } catch (e) {
            console.error('[visit]', e);
            if (seq === viewSeq) $('#page').innerHTML = '<div class="not-found element"><div class="not-found-text">방문 기록을 못 열었어요 · ' + esc(e.message || e) + '</div></div>';
        }
    }

    /* ---------------- 길 찾기 ---------------- */
    /* ---------------- 케덕 백업 (white category/caveduck 복사본 · caveduck/) ---------------- */
    var CVK = [['event', 'EVENT', 'star'], ['ooc', 'OOC', 'chat'], ['au', 'AU', 'box']];   // 케덕 백업 큰 칸 셋 (groups.js KINDS 와 같게 · 아이콘)
    var CAVE_V = 98, caveFrag = null, CIDX = null;
    function loadCidx() {
        if (!window.ghdb) return;
        return window.ghdb.repo().readJSON('data/caveduck/index.json', { rooms: {} }).then(function (x) { CIDX = x || { rooms: {} }; renderSide(); markSide(parseHash().route); }).catch(function () {});
    }
    // 되돌리기 · 다시 (undo.js): 새로고침 없이 그 자리에서 바뀐 것만 다시 읽어 그림 (저장이 끝나기 전엔 ghdb.hold 값이 읽힘)
    window.addEventListener('ghdb-undo', function (e) {
        var d = e.detail || {}, R0 = window.ghdb && window.ghdb.repo(), r = parseHash().route;
        if (!R0 || /^(write$|edit=)/.test(r)) return;
        var fs = d.paths || [], db = 'data/posts.json';
        var hit = fs.filter(function (f) { return f === db || /^data\/post\//.test(f) || /(^|\/)caveduck\/(index\.json|[0-9a-f]{8}-.*\.json)$/.test(f); });   // 케덕 방 턴 파일도
        if (hit.length !== fs.length || !fs.length) return;   // 갤러리 · OOC 등은 저장 뒤 새로고침
        e.preventDefault();
        var y = window.scrollY;
        Promise.all(fs.filter(function (f) { return /^data\/post\//.test(f); }).map(function (f) {   // 글 본문: 저장소 최신본으로 (사이트 배포본은 늦음)
            return Promise.resolve(R0.routedText ? R0.routedText(f) : undefined).then(function (t) { return t === undefined ? R0.readText(f) : t; }).then(function (t) { if (t == null) delete FRESH[f]; else FRESH[f] = t; });
        })).then(function () { return fs.indexOf(db) < 0 ? null : R0.readJSON(db, null); }).then(function (x) {
            if (x) { DB = x; DB.boards = DB.boards || []; DB.posts = DB.posts || []; renderSide(); markSide(parseHash().route); }
            return cave();
        }).then(function (m) { if (m.forget) m.forget(); route(); setTimeout(function () { window.scrollTo(0, y); }, 60); tbSync(); }).catch(function (er) { console.warn('[undo]', er); });
    });
    var CAVEP = null;   // 한 번 받으면 그대로 · 못 받았으면 다시 (사파리는 실패한 주소를 기억해서 주소를 조금 바꿔 부름)
    function cave() {
        return CAVEP || (CAVEP = again(function (i) { return import(ENG + 'caveduck/caveduck.js?v=' + CAVE_V + (i ? '&r=' + Date.now() : '')); }).catch(function (e) { CAVEP = null; throw e; }));
    }
    // 공개글 공유 (공통 엔진 share.js · 공개 화면 share-view.js): 글 화면 보기 설정 옆 버튼
    //   bang → 뱅.love/#카테고리/고유번호 · 다른 사이트(white) → 그 사이트 s/#카테고리/고유번호 (BANG_SITE.share.path 로 바꿈)
    var SHARE_V = 6, SHARE = null;
    function shareMod() {
        return SHARE || (SHARE = import(ENG + 'share.js?v=' + SHARE_V).then(function (S) {
            var BV = window.BANG_V || {};
            var cl = SP && (SP.cave || SP.cvLocal);
            S.boot({ db: function () { return DB; }, slugOf: slugOf, charsOf: charsOf, catName: catName, loadText: loadText, needRepo: needRepo, caveV: CAVE_V, cssV: { base: BV.cvbase || 1, cv: BV.cv || 1 },
                pubPath: SP ? ((SP.share && SP.share.path) || 's/') : '', viewIdx: cl ? cl.base + 'index.json' : 'data/caveduck/index.json', vdef: (cl && cl.vdef) || null });
            return S;
        }).catch(function (e) { SHARE = null; throw e; }));
    }
    function canShare(p) { return !!(p && p.n && p.file && /\.txt$/.test(p.file) && !p.cave && !p.hidden && !(p.at && p.at > new Date().toISOString().slice(0, 16))); }
    async function renderCave(only, opt) {
        var seq = ++viewSeq;
        $('.section-container').id = 'cave';
        $('#pagination').parentNode.parentNode.style.display = 'none';
        markSide((opt && opt.mark) || only || 'caveduck');
        window.scrollTo(0, 0);
        try {
            await caveFragment();
            if (seq !== viewSeq) return;
            $('#page').innerHTML = caveFrag;
            (await cave()).init(Object.assign({ only: only }, opt || {}));
        } catch (e) {
            console.error('[caveduck]', e);
            if (seq === viewSeq) $('#page').innerHTML = '<div class="not-found element"><div class="not-found-text">케덕 백업을 못 열었어요 · ' + esc(e.message || e) + '</div></div>';
        }
    }

    function route() {
        var o = parseHash();
        appIdentity(o.route);
        var lp = postRoute(o.route), lb = DB.boards.find(function (b) { return b.id === (lp ? lp.board : o.route.split('/')[0]); });
        document.documentElement.classList.toggle('lab-on', !!lb && lb.style === 'lab');   // 클린룸 노트 색 (lab.css)
        if (window.bangWrite && window.bangWrite.isOpen() && !/^(write$|edit=)/.test(o.route)) window.bangWrite.shut();
        document.body.classList.remove('sb-open');
        $('#sb--1').classList.remove('active');
        if (o.route === 'cats') return renderCats();
        var cg = /^caveduck(?:\/(@|[a-z0-9]{1,24}))?$/.exec(o.route);   // 케덕 백업 · 케덕 백업/묶음 (AU 하나) · /@ (AU 전부)
        if (cg) return renderCave('', { g: cg[1] || '', mark: o.route });
        if (o.route === 'ooc') return renderOoc();
        if (o.route === 'visit' && !(SP && SP.embed)) return renderVisit();
        if (o.route === 'trash') return renderTrash();
        var tj = /^trash=(.+)$/.exec(o.route);   // 휴지통 글 보기
        if (tj) { var te = TR.find(function (x) { return x.id === tj[1]; }); if (te && te.item) return renderPost(te.item.id, Object.assign({}, te.item, { _tr: te })); location.hash = 'trash'; return; }
        var cj = /^cvt=([bw])(?:~([a-z0-9]{1,24}))?\/([^/]+)\/(.+)$/.exec(o.route);   // OOC 서랍 · 형광펜 모음 → 그 턴 (b 드림홈 방 · w MAIN · w~묶음 = 토끼굴 AU)
        if (cj) return renderCave('', cj[1] === 'w' ? { src: 'white', g: cj[2] || '', jump: { room: cj[3], tid: cj[4] }, mark: cj[2] ? 'wau/' + cj[2] : 'main' } : { jump: { room: cj[3], tid: cj[4] }, mark: 'caveduck' });
        var wa = /^wau\/([a-z0-9]{1,24})$/.exec(o.route);   // AU ↳ 토끼굴 AU 하나 (데이터는 white 한 곳 · caveduck/white-au.js)
        if (wa) return renderCave('', { src: 'white', g: wa[1], mark: o.route });
        var mm = /^main(?:\/(.+))?$/.exec(o.route);   // MAIN · MAIN/달
        if (mm) return renderCave('', { src: 'white', mon: mm[1] || '', mark: o.route });
        var se = /^sendep=(.+\/.+)$/.exec(o.route);   // white 케덕 백업 에피소드 → 화 (방/에피소드 id)
        if (se) return renderCave('', { src: 'white', sendEp: se[1], mark: 'main' });
        if (o.route === 'view' || o.route === 'skins' || o.route === 'hl' || o.route === 'hearts') return renderCave(o.route);
        var ib = /^inbox(?:\/(.+))?$/.exec(o.route);   // 미분류함 · 미분류함/방
        if (ib) return renderCave('', { inbox: true, room: ib[1] || null, db: DB, mark: 'inbox' });
        if (/^p=/.test(o.route)) return renderPost(o.route.slice(2));   // 예전 주소 · 글 id
        if (/(^|\/)(\d{6}|nodate)-\d+$/.test(o.route)) return renderPost(o.route);   // #카테고리/(시리즈/)날짜-번호
        if (/^[^\/=&]+\/\d+$/.test(o.route) && postRoute(o.route)) return renderPost(o.route);   // #카테고리/고유번호
        if (o.route === 'write') return renderEditor(null);
        if (/^edit=/.test(o.route)) return renderEditor(o.route.slice(5));
        if (o.route === 'upload') {   // 글쓰기 → 갤러리 탭: 마지막에 본 사진 갤러리에서 올리기 화면
            var phs = DB.boards.filter(isPhoto), last = localStorage.getItem('gl-last');
            var ub = phs.find(function (b) { return b.id === last; }) || phs[0];
            if (!ub) { $('#page').innerHTML = '<div class="not-found element"><div class="not-found-text">사진 갤러리 카테고리가 아직 없어요 · <a href="#cats">카테고리 편집</a>에서 목록 모양을 \'사진 갤러리\'로 골라 만들어 주세요</div></div>'; return; }
            return renderGallery(ub, '', true);
        }
        var gb = DB.boards.find(function (b) { return b.id === o.route.split('/')[0]; }), rest = o.route.split('/').slice(1).join('/');
        if (gb && (rest === '@photos' || (isPhoto(gb) && rest !== '@posts'))) return renderGallery(gb, rest);
        if (gb && gb.style === 'lab' && !rest) return renderLab(gb);   // 클린룸 노트 (웨이퍼 · 노트 · 장비)
        renderList(o);
        if (o.page > 1 || o.route) window.scrollTo(0, 0);
    }

    /* ---------------- 화면 넘어가기 (목록 ↔ 글 · 카테고리) ----------------
       앞 화면에서 다음 화면으로 스르르 · 누른 글 제목은 그 자리에서 글 제목 자리로 이어짐 (모양은 site.css '화면 넘어가기')
       화면 통째로(보이는 만큼만) 찍어서 넘기니 떠 있는 버튼 · 브금 창은 제자리 · 안 되는 기기는 그냥 옅게 나타남
       본문이 금방 오면(한 번 본 글) 다 그린 다음에 넘기고, 늦으면 0.16초만 기다렸다 넘긴 뒤 본문이 옅게 나타남 */
    var SWIPED = false, MOVE = 0, HERE = null;   // SWIPED = 옆으로 밀어 뒤로 가기 (기기가 이미 넘겨 줌) · HERE = 지금 글 id (renderPost)
    function inView(el) { if (!el) return null; var r = el.getBoundingClientRect(); return r.width && r.bottom > 42 && r.top < innerHeight ? el : null; }
    function titleOf(p) {   // 그 글 제목: 글 화면이면 큰 제목 · 목록이면 그 줄
        if (!p) return null;
        var a = $('#page .section-article .article-title'); if (a) return HERE === p.id ? inView(a) : null;
        var l = $$('#page .article-container a').filter(function (x) { return x.getAttribute('href') === '#' + slugOf(p) && x.querySelector('.line-clamp'); })[0];
        return inView(l && l.querySelector('.line-clamp'));
    }
    function go() {
        var swiped = SWIPED, r = parseHash().route, p = postRoute(r), was = HERE && postBy(HERE), mine = ++MOVE, root = document.documentElement;
        SWIPED = false;
        var show = function () { HERE = null; return route(); };
        if (swiped || document.hidden || (window.bangWrite && window.bangWrite.isOpen()) || /^(write$|edit=)/.test(r) || matchMedia('(prefers-reduced-motion: reduce)').matches) return show();
        if (!document.startViewTransition) { var d0 = show(), pg = $('#page'); if (pg.animate) pg.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: 'ease-out' }); return d0; }
        var name = function (el) { if (el) el.style.viewTransitionName = 'bang-title'; return el; }, from = name(titleOf(p || was)), to = null, t;
        try {
            t = document.startViewTransition(function () {
                if (from) from.style.viewTransitionName = '';
                if (mine !== MOVE) return;   // 그 사이 또 눌렀음 → 마지막 것만
                var late = true, d = Promise.resolve(show()).catch(function (e) { console.error('[route]', e); }).then(function () { late = false; });
                return Promise.race([d, new Promise(function (ok) { setTimeout(ok, 160); })]).then(function () {
                    if (mine !== MOVE) return;
                    if (from) to = name(titleOf(p || was));
                    root.classList.toggle('pg-late', late);
                    if (late) d.then(function () { setTimeout(function () { if (mine === MOVE) root.classList.remove('pg-late'); }, 320); });
                });
            });
        } catch (e) { if (from) from.style.viewTransitionName = ''; return show(); }
        t.ready.catch(function () {});   // 또 눌러서 건너뛴 것
        var end = function () { if (to) to.style.viewTransitionName = ''; };
        t.finished.then(end, end);
    }

    /* ---------------- 스킨 동작 (테마 · 사이드바 · 맨 위로) ---------------- */
    function wire() {
        fillIcons(document);
        $$('.theme-btn').forEach(function (b) {
            b.addEventListener('click', function () {
                var t = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
                document.documentElement.setAttribute('data-theme', t);
                try { localStorage.setItem(LS + 'theme', t); } catch (e) {}
            });
        });
        var sb = $('#sb--1');
        $$('.hd-btn, .sb-btn').forEach(function (b) { b.addEventListener('click', function () { sb.classList.toggle('active'); }); });
        $$('.sb-close-btn, .sidebar-overlay').forEach(function (b) { b.addEventListener('click', function () { sb.classList.remove('active'); }); });
        var top = $('.top-btn');
        top.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: 'smooth' }); });
        // 스크롤 내리면 위 메뉴 막대 · 떠 있는 버튼(✎ · 맨 위로)이 스르르 숨고, 올리면 다시 (html.scroll-down)
        var lastY = window.scrollY, rootEl = document.documentElement;
        var onScroll = function () {
            var y = window.scrollY;
            top.style.display = y > 150 ? 'flex' : 'none';
            if (y < 60 || sb.classList.contains('active')) rootEl.classList.remove('scroll-down');
            else if (y > lastY + 6) rootEl.classList.add('scroll-down');
            else if (y < lastY - 6) rootEl.classList.remove('scroll-down');
            if (Math.abs(y - lastY) > 6 || y < 60) lastY = y;
        };
        document.addEventListener('scroll', onScroll); onScroll();
        $('#search-form').addEventListener('submit', function (e) {
            e.preventDefault();
            var q = $('#search-input').value.trim();
            location.hash = q ? 'q=' + encodeURIComponent(q) : '';
        });
        $('#btn-write').addEventListener('click', function () { location.hash = 'write'; });
        // 메뉴 ♪ (SITE.menu 의 act:'bgm') = 화면 이동 없이 브금 켜기 · 접기 ↔ 펼치기 (bgm.js)
        document.addEventListener('click', function (e) { if (!e.target.closest || !e.target.closest('.bgm-btn')) return; e.preventDefault(); e.stopPropagation(); if (window.siteBgm) window.siteBgm.button(); }, true);
        tbWire();   // 다른 사이트 안 (사이드바 없음): 글 카테고리 떠 있는 툴바
        if (SP && SP.embed && window.parent !== window) {   // 부른 사이트 주소도 같이 (글 주소로 바꿔 적는 것까지)
            var tell = function () { try { window.parent.postMessage({ bang: 'hash', hash: location.hash.slice(1) }, location.origin); } catch (e) {} };
            window.addEventListener('hashchange', tell);
            var rs0 = history.replaceState; history.replaceState = function () { var r = rs0.apply(history, arguments); tell(); return r; };
        }
        window.addEventListener('popstate', function (e) { SWIPED = !!e.hasUAVisualTransition; });
        window.addEventListener('hashchange', go);
    }

    /* ---------------- 다른 사이트(white) 안 글 카테고리 툴바 ----------------
       white Log 툴바 모양 그대로 (세로 알약): 글쓰기 · 형광펜 모음(이 카테고리 글) · 되돌리기 · 다시 · 위로
       글 · 웹진 같은 글 카테고리(목록 · 글 화면)에만 · 카테고리 편집 · 사진 갤러리 · 글쓰기 화면엔 없음
       형광펜 · 되돌리기는 케덕 엔진 것 그대로 (caveduck.js tbHls · tbHlAct · tbStep · tbHist) */
    var TB = { b: null, w: null, f: '', row: null, sheet: null, hl: [], m: null };
    function tbBoard() {
        var r = parseHash().route; if (!r || r === 'cats') return null;
        var p = postRoute(r);
        var b = DB.boards.find(function (x) { return x.id === (p ? p.board : r.split('/')[0]); });
        return b && !isPhoto(b) ? b : null;
    }
    function tbMod() { return cave().then(function (m) { TB.m = m; return m; }); }
    function tbBtns() {
        var el = $('#emb-tb'); if (!el) return;
        var h = TB.m ? TB.m.tbHist() : [0, 0];
        el.querySelector('[data-t=undo]').disabled = !h[0];
        el.querySelector('[data-t=redo]').disabled = !h[1];
        el.querySelector('[data-t=hl] small').textContent = TB.hl.length || '';
        var tb = el.querySelector('[data-t=trash]'); if (tb) { tb.hidden = !trashOf().length; tb.querySelector('small').textContent = trashOf().length || ''; }
    }
    function tbSync() {
        var el = $('#emb-tb'); if (!el) return;
        TB.b = tbBoard(); el.hidden = !TB.b;
        TB.p = TB.b && postRoute(parseHash().route); var wb = el.querySelector('[data-t=write]'); wb.title = TB.p ? '고치기 · 꾸미기' : '글쓰기'; wb.setAttribute('aria-label', wb.title);   // 글 화면에선 연필 = 케덕 ✎ 메뉴 (버튼 하나로)
        if (!TB.b) { tbClose(); return; }
        tbBtns();
        var bid = TB.b.id;
        tbMod().then(function (m) { return m.tbHls(); }).then(function (all) {
            if (!TB.b || TB.b.id !== bid) return;
            TB.hl = all.filter(function (h) { var p = /^p:/.test(h.room || '') && postBy(h.room.slice(2)); return p && p.board === bid; });
            tbBtns(); if (TB.sheet) tbDraw();
        }).catch(function (e) { console.warn('[tb]', e); });
    }
    function tbClose() { if (TB.sheet) { TB.sheet.remove(); TB.sheet = null; } }
    function tbDraw() {
        if (!TB.sheet) return;
        import(ENG + 'caveduck/kit.js?v=14').then(function (K) {
            if (!TB.sheet) return;
            TB.sheet.querySelector('.emb-shc').innerHTML = K.hlBox({ all: TB.hl, f: TB.f, open: true, rowOpen: TB.row, go: '그 글로', hint: (TB.b ? TB.b.name + ' · ' : '') + '글에서 드래그해서 칠한 부분', empty: '글에서 드래그 → 민트/핑크 형광',
                sub: function (h) { var p = postBy(String(h.room).slice(2)); return esc((p && p.title) || h.char || '') + (p && p.date ? ' · ' + esc(fmtDate(p.date)) : ''); } });
        });
    }
    function tbSheet() {
        if (TB.sheet) return tbClose();
        var sh = TB.sheet = document.createElement('div'); sh.className = 'emb-sheet';
        sh.innerHTML = '<div class="emb-sh" role="dialog" aria-label="형광펜 모음"><header><b>형광펜 모음</b><button type="button" class="emb-shx" aria-label="닫기"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></header><div class="cv emb-shc"></div></div>';
        document.body.appendChild(sh);
        sh.addEventListener('click', async function (e) {
            if (e.target === sh || e.target.closest('.emb-shx')) return tbClose();
            var K = await import(ENG + 'caveduck/kit.js?v=14');
            var r = K.rowTap(sh, e); if (r) { TB.row = r.on ? r.id : null; return; }
            var b = e.target.closest('[data-act]'); if (!b) return;
            e.preventDefault();
            var a = b.dataset.act, id = b.dataset.v, h = TB.hl.find(function (y) { return y.id === id; });
            if (a === 'hlf') { TB.f = id; return tbDraw(); }
            if (a === 'hl-go' && h) { tbClose(); return tbGo(h); }
            if ((a === 'hl-swap' || a === 'hl-del') && h) {
                if (a === 'hl-del') TB.row = null;
                try { await (await tbMod()).tbHlAct(a, id); } catch (er) { bangAsk.say(er.message || er); }
                tbSync();
            }
        });
        tbDraw();
    }
    function tbGo(h) {   // 그 글로 → 칠한 곳 가운데 · 깜빡
        var p = postBy(String(h.room).slice(2)); if (!p) return;
        var to = slugOf(p);
        if (parseHash().route !== to) location.hash = to;
        var t0 = Date.now();
        (function find() {
            var m = document.querySelector('#page [data-h="' + CSS.escape(h.id) + '"]');
            if (!m) { if (Date.now() - t0 < 4000) setTimeout(find, 150); return; }
            m.scrollIntoView({ block: 'center', behavior: 'smooth' });
            m.classList.remove('emb-flash'); void m.offsetWidth; m.classList.add('emb-flash');
        })();
    }
    function tbWire() {
        var el = $('#emb-tb'); if (!el) return;
        el.addEventListener('click', function (e) {
            var b = e.target.closest('[data-t]'); if (!b || b.disabled) return;
            var t = b.dataset.t;
            if (t === 'write' && TB.p && $('#cv.cv-pm #cv-fab:not([hidden])')) $('#cv-fab').click();
            else if (t === 'write') { TB.w = TB.b ? TB.b.id : null; location.hash = 'write'; }
            else if (t === 'hl') tbSheet();
            else if (t === 'undo' || t === 'redo') tbMod().then(function (m) { return m.tbStep(t === 'redo'); }).catch(function (er) { bangAsk.say(er.message || er); }).then(tbSync);
            else if (t === 'top') window.scrollTo({ top: 0, behavior: 'smooth' });
            else if (t === 'trash') location.hash = 'trash';
        });
        window.addEventListener('hashchange', tbSync);
        window.addEventListener('bang-hist', function () { tbBtns(); setTimeout(tbSync, 50); });
    }

    async function readDb() {
        var got = null;
        if (!SP && window.ghdb && window.ghdb.hasToken()) try { got = await window.ghdb.repo().readJSON('data/posts.json', null); } catch (e) { console.warn('[posts]', e); }   // 토큰 있는 기기: 방금 저장한 것도 바로 (사이트 배포본은 1~2분 늦음)
        if (!got) try { got = SP && window.ghdb && window.ghdb.hasToken() ? await window.ghdb.repo().readJSON('data/posts.json', { boards: [], posts: [] }) : JSON.parse(await loadText('data/posts.json')); }   // 다른 사이트 안: 화면을 새로 열 때마다라 저장소에서 바로 (사이트 반영 기다림 없이)
        catch (e) {
            if (/ 404$/.test(e.message || '')) got = { boards: [], posts: [] };   // 처음 (white 처럼 아직 글이 없는 사이트)
            else console.error('[posts]', e);
        }
        if (got) peekPut('db', JSON.stringify(got));
        return got;
    }
    // 목록을 받을 때까지 다시 (4초부터 조금씩 뜸하게 · 인터넷이 돌아오면 바로)
    function dbAgain() {
        return new Promise(function (ok) {
            var n = 0, t = 0, busy = false;
            function go() {
                if (busy) return;
                busy = true; clearTimeout(t);
                readDb().catch(function () { return null; }).then(function (g) {
                    busy = false;
                    if (g) { window.removeEventListener('online', go); ok(g); } else t = setTimeout(go, Math.min(60000, 5000 * ++n));
                });
            }
            window.addEventListener('online', go); t = setTimeout(go, 4000);
        });
    }
    async function start() {
        wire();
        var direct = /\//.test(location.hash) || /^#p=/.test(location.hash);   // 글로 바로 들어옴
        if (SP && SP.embed || direct) { cave().catch(function () {}); caveFragment().catch(function () {}); peek().catch(function () {}); }
        if (window.vault) await window.vault.ready;
        try { localStorage.setItem('me_bang', '1'); } catch (e) {}   // 잠금을 푼 기기 = 주인 → 방문자로 안 셈 (hit.js)
        if (direct) cave().then(function (m) { m.warm(); }).catch(function () {});   // 보기 설정 · 형광펜 색인도 미리
        var net = readDb(), early = null;
        if (direct) {   // 글로 바로: 지난번 목록으로 먼저 열고 새 목록은 뒤에서
            var od = await Promise.race([net.then(function () { return null; }, function () { return null; }), peekGet('db')]);
            try { od = od && JSON.parse(od); } catch (e) { od = null; }
            if (od && od.posts && od.boards) { DB = od; if (postRoute(parseHash().route)) { renderSide(); early = Promise.resolve(route()); tbSync(); } }
        }
        var got = await net;
        if (!got) {   // 연결이 잠깐 안 됨: 이 기기에 있는 지난번 목록으로 열어 두고 뒤에서 다시 받음 (저장은 늘 최신을 다시 읽고 하니 안 덮음)
            if (!early) {
                try { od = JSON.parse(await peekGet('db') || 'null'); } catch (e) { od = null; }
                if (od && od.posts && od.boards) { DB = od; renderSide(); early = Promise.resolve(route()); tbSync(); }
                else { od = null; renderSide(); $('#page').innerHTML = '<div class="not-found element"><div class="not-found-text">글 목록을 불러오지 못했어요 · 다시 받는 중…</div></div>'; }
            }
            if (early) import(ENG + 'glass-toast.js?v=3').then(function (T) { T.toast('연결이 잠깐 안 돼요', { description: '지난번 목록을 보여 주고 있어요' }); }).catch(function () {});
            got = await dbAgain();
        }
        if (early && DB !== od) got = DB;   // 그 사이 저장함 → 저장한 것이 최신
        var was = DB, ep = early && postRoute(parseHash().route), wr = early && (/^(write$|edit=|cats$)/.test(parseHash().route) || JSON.stringify(od) === JSON.stringify(got));   // 쓰는 중이거나 목록이 그대로면 화면은 그대로
        DB = got; DB.boards = DB.boards || []; DB.posts = DB.posts || [];
        renderSide();
        // 먼저 연 글: 그 카테고리 목록이 그대로면(또는 고치는 중이면) 다시 안 그림
        var part = function (d) { return JSON.stringify([d.boards.filter(function (b) { return b.id === ep.board; }), d.posts.filter(function (q) { return q.board === ep.board; })]); };
        var done = wr || ep && (part(was) === part(DB) || document.querySelector('.cv-editing, .cv-styling')) ? early : Promise.resolve(route());
        tbSync();
        // 안 급한 것 (휴지통 · 갤러리 장수 · 번호 · 공유 맞춤)은 글이 뜬 뒤에 · 늦어도 6초
        var rt0 = parseHash().route; if (rt0 === 'trash' || /^trash=/.test(rt0) || rt0 === 'cats' || !postRoute(rt0)) done = null;
        await Promise.race([done, new Promise(function (ok) { setTimeout(ok, 6000); })]).catch(function () {});
        loadTrash();
        if (!SP) import(ENG + 'caveduck/white-au.js?v=1').then(function (W) { return W.refresh(); }).catch(function (e) { console.warn('[wau]', e); });
        if (!(SP && SP.embed)) loadCidx();   // 사이드바 것 (다른 사이트 안에선 사이드바가 없음)
        loadGidx();
        numberPosts();
        shareMod().catch(function (e) { console.warn('[share]', e); });   // 공유 사본 맞춤 (bang · white)
    }
    window.addEventListener('bang-main-months', function () { renderSide(); markSide(parseHash().route); });   // MAIN 달 목록 바뀜
    window.addEventListener('bang-db', function (e) { if (e.detail) DB = e.detail; renderSide(); markSide(parseHash().route); });   // 화 묶음 · 고침
    window.addEventListener('bang-cave', loadCidx);   // 방 받음 · 중복 정리
    document.addEventListener('touchstart', function () {}, { passive: true });
    start();
})();
