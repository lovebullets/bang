/* ==========================================================================
   script.js — bang 메인 화면 (임시 스킨: GRAVITY 32 를 정적 사이트로)
   - 글 목록: data/posts.json  { boards:[{id,name,cats}], posts:[{id,board,category,tags,title,summary,date,img,img_pos,file}] }
   - 본문:   data/post/<게시판>/<id>.txt  글 기호(text.js 가 그림 · 형식은 data/README.md) · 예전 .html 은 iframe
   - 주소(#):  (빈칸)=전체 · #memory · #memory/au · #tag=OOC · #q=검색어 · #p=memory/260117 · #write · #edit=<id> · 뒤에 &page=2
   - 글쓰기 · 수정 · 삭제: ghdb(토큰) 로 posts.json 과 본문을 한 커밋에
   - 화면은 window.vault.ready 가 끝난 뒤에 그림 (white 와 같은 규칙)
   ========================================================================== */
(function () {
    'use strict';
    var ROOT = new URL('./', document.currentScript.src).pathname;   // /bang/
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
        right: '<path d="m9 5 7 7-7 7"/>',
        tag: '<path d="M3.5 12.2V5a1.5 1.5 0 0 1 1.5-1.5h7.2l8.3 8.3a1.5 1.5 0 0 1 0 2.1l-6.4 6.4a1.5 1.5 0 0 1-2.1 0z"/><circle cx="8.5" cy="8.5" r="1.3"/>',
        back: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
        edit: '<path d="M13.3 5.7 17 2l5 5-3.7 3.7M13.3 5.7 3 16v5h5L18.3 10.7M13.3 5.7l5 5"/>',
        trash: '<path d="M4 7h16M9.5 7V4.5h5V7M6 7l1 13h10l1-13M10 11v5M14 11v5"/>',
        pen: '<path d="M12 20h8"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>'
    };
    function icon(name) {
        return '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (IC[name] || '') + '</svg>';
    }
    function fillIcons(el) { $$('[data-ic]', el).forEach(function (i) { if (!i.firstChild) i.innerHTML = icon(i.dataset.ic); }); }

    /* ---------------- 잠긴 파일 읽기 ---------------- */
    async function loadBytes(path) {
        var r = await fetch(ROOT + path.split('/').map(encodeURIComponent).join('/') + '?t=' + Date.now(), { cache: 'no-store' });
        if (!r.ok) throw new Error(path + ' ' + r.status);
        var b = new Uint8Array(await r.arrayBuffer());
        return window.vault ? window.vault.open(b) : b;
    }
    var FRESH = {};   // 방금 저장한 것 (GitHub Pages 가 새로 올라오기 전까지 이걸 보여 줌)
    async function loadText(path) {
        if (FRESH[path] != null) return FRESH[path];
        return new TextDecoder().decode(await loadBytes(path));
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
    function renderSide() {
        var av = SITE.avatar ? 'background-image:url(\'' + esc(SITE.avatar) + '\')' : '';
        ['', '-m'].forEach(function (s) {
            $('#site-title' + s).textContent = SITE.title;
            $('#site-desc' + s).textContent = SITE.desc || '';
            $('#site-avatar' + s).setAttribute('style', av);
        });
        document.title = SITE.title;
        $('#menu-list').innerHTML = SITE.menu.map(function (m) {
            return '<li><a class="menu-item" href="' + esc(m.href) + '"><i class="solar-icon">' + icon(m.icon) + '</i><span class="menu-label">' + esc(m.label) + '</span></a></li>';
        }).join('');
        $('#nav-list').innerHTML = SITE.menu.map(function (m) {
            return '<li><a class="nav-item" href="' + esc(m.href) + '" aria-label="' + esc(m.label) + '"><i class="solar-icon">' + icon(m.icon) + '</i></a></li>';
        }).join('');

        var posts = visible();
        var count = function (f) { return posts.filter(f).length; };
        var wrap = function (cls, ic, title, n) {
            return '<div class="cate-wrap' + cls + '">' + (ic ? '<span class="cate-icon"><i class="solar-icon">' + icon(ic) + '</i></span>' : '') +
                '<span class="cate-title">' + esc(title) + '</span><span class="cate-cnt">' + n + '</span></div>';
        };
        // MAIN: 갠홈(white) 메인 방 · 달 목록은 MAIN 을 한 번 열면 이 기기에 기억 (white 가 잠겨 있어서)
        var mons = []; try { mons = JSON.parse(localStorage.getItem('bang_main_months') || '[]'); } catch (e) {}
        var mainN = mons.reduce(function (a, x) { return a + (x.n || 0); }, 0);
        var html = '<ul class="tt_category"><li><a class="link_tit" href="#main" data-route="main">' + wrap(' cate--main', 'star', 'MAIN', mainN || '') + '</a>' +
            (mons.length ? '<ul class="sub_category_list">' + mons.map(function (x) {
                var lb = /^\d{4}-\d{2}$/.test(x.m) ? x.m.slice(0, 4) + '년 ' + (+x.m.slice(5)) + '월' : x.m;
                return '<li><a class="link_sub_item" href="#main/' + esc(x.m) + '" data-route="main/' + esc(x.m) + '">' + wrap(' cate-sub', '', lb, x.n || '') + '</a></li>';
            }).join('') + '</ul>' : '') + '</li>';
        // 미분류: 드림홈으로 받은 방 턴 중 아직 화로 안 묶은 것
        if (CIDX) {
            var left = 0;
            Object.keys(CIDX.rooms || {}).forEach(function (u) {
                var r = CIDX.rooms[u], used = DB.posts.reduce(function (a, p) { return a + (p.cave && p.cave.room === u ? (p.cave.n || 0) : 0); }, 0);
                left += Math.max(0, (r.count || 0) - used);
            });
            html += '<li><a class="link_tit" href="#inbox" data-route="inbox">' + wrap(' cate--main', 'inbox', '미분류', left || '') + '</a></li>';
        }
        html += '<li><a class="link_tit" href="#" data-route="">' + wrap(' cate--main', 'folder', '전체', posts.length) + '</a><ul class="category_list">';
        DB.boards.forEach(function (b) {
            var n = count(function (p) { return p.board === b.id; });
            if (!n) return;
            var href = SITE.link && SITE.link[b.id] ? SITE.link[b.id] : '#' + b.id;
            html += '<li><a class="link_item" href="' + esc(href) + '" data-route="' + esc(b.id) + '">' + wrap('', 'document', b.name, n) + '</a>';
            var cats = b.cats ? Object.keys(b.cats) : [];
            if (cats.length) {
                html += '<ul class="sub_category_list">' + cats.map(function (c) {
                    var m = count(function (p) { return p.board === b.id && p.category === c; });
                    return m ? '<li><a class="link_sub_item" href="#' + esc(b.id + '/' + c) + '" data-route="' + esc(b.id + '/' + c) + '">' + wrap(' cate-sub', '', b.cats[c], m) + '</a></li>' : '';
                }).join('') + '</ul>';
            }
            html += '</li>';
        });
        $('#category').innerHTML = html + '</ul></li></ul>';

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
        var href = '#p=' + p.id, title = esc(p.title || '(제목 없음)'), date = esc(fmtDate(p.date)), cat = esc(catName(p));
        if (style === 'list') {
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
        var r = o.route, posts = visible(), title = '전체', style = SITE.listStyle.home, m;
        if ((m = /^tag=(.+)$/.exec(r))) {
            posts = posts.filter(function (p) { return (p.tags || []).indexOf(m[1]) > -1; });
            title = '#' + m[1]; style = SITE.listStyle.tag;
        } else if ((m = /^q=(.*)$/.exec(r))) {
            var q = m[1].toLowerCase();
            posts = posts.filter(function (p) { return [p.title, p.summary, (p.tags || []).join(' '), catName(p)].join(' ').toLowerCase().indexOf(q) > -1; });
            title = '"' + m[1] + '" 검색'; style = SITE.listStyle.search;
            $('#search-input').value = m[1];
        } else if (r) {
            var bc = r.split('/'), b = boardOf(bc[0]);
            posts = posts.filter(function (p) { return p.board === bc[0] && (!bc[1] || p.category === bc[1]); });
            title = b.name + (bc[1] && b.cats ? ' · ' + (b.cats[bc[1]] || bc[1]) : '');
            style = SITE.listStyle[bc[0]] || 'webzine';
        }
        posts.sort(function (a, b) { return (b.pin ? 1 : 0) - (a.pin ? 1 : 0) || (b.date || '').localeCompare(a.date || ''); });   // 고정 글 먼저
        var pages = Math.max(1, Math.ceil(posts.length / SITE.perPage)), page = Math.min(Math.max(1, o.page), pages);
        var slice = posts.slice((page - 1) * SITE.perPage, page * SITE.perPage);

        var sec = $('.section-container');
        sec.id = style;
        $('#page').innerHTML =
            '<div class="searchlist"><h4 class="searchlist-title">' + esc(title) + '</h4><span class="searchlist-count">' + posts.length + ' posts</span></div>' +
            (slice.length ? '<div class="article-container">' + slice.map(function (p) { return itemHtml(p, style); }).join('') + '</div>'
                : '<div class="not-found element"><div class="not-found-icon"><i class="solar-icon">' + icon('document') + '</i></div><div class="not-found-text">Post not found</div></div>');
        loadThumbs($('#page'));
        renderPaging(r, page, pages);
        markSide(r);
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
    async function renderPost(id) {
        var seq = ++viewSeq;
        var p = DB.posts.find(function (x) { return x.id === id; });
        var sec = $('.section-container');
        sec.id = 'article';
        $('#pagination').parentNode.parentNode.style.display = 'none';
        if (!p) { $('#page').innerHTML = '<div class="not-found element"><div class="not-found-text">글을 찾지 못했어요</div></div>'; return; }
        markSide(p.board + (p.category && boardOf(p.board).cats ? '/' + p.category : ''));
        var list = SITE.link && SITE.link[p.board] ? SITE.link[p.board] : '#' + p.board;
        // 같은 게시판의 이전 · 다음 글
        var same = visible().filter(function (x) { return x.board === p.board; }).sort(function (a, b) { return (b.date || '').localeCompare(a.date || ''); });
        var i = same.indexOf(p), newer = same[i - 1], older = same[i + 1];
        $('#page').innerHTML =
            '<section class="section-article">' +
            '<div class="article-top"><a class="article-back" href="' + esc(list) + '">' + icon('left') + '<span>목록</span></a>' +
                '<div class="article-admin-actions"><a href="#" class="act-view" title="이 글 보기 설정" aria-label="이 글 보기 설정">' + icon('sliders') + '</a><a href="#edit=' + esc(p.id) + '" class="act-edit" title="수정" aria-label="수정">' + icon('edit') + '</a>' +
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
                (older ? '<a href="#p=' + esc(older.id) + '">' + icon('left') + '<span>' + esc(older.title) + '</span></a>' : '<span></span>') +
                '<a class="post-nav-list" href="' + esc(list) + '">목록</a>' +
                (newer ? '<a href="#p=' + esc(newer.id) + '"><span>' + esc(newer.title) + '</span>' + icon('right') + '</a>' : '<span></span>') +
            '</nav></section>';
        window.scrollTo(0, 0);
        $('.act-del').addEventListener('click', function (e) { e.preventDefault(); delPost(p); });
        $('.act-view').addEventListener('click', function (e) { e.preventDefault(); postView(p); });
        var body = $('.post-body');
        if (p.cave) {   // 화 = 드림홈 케덕 방의 턴 묶음 · ✎ = 제목 · 시리즈 · 카테고리
            $('.act-view').hidden = true;
            $('.act-edit').addEventListener('click', async function (e) {
                e.preventDefault(); var a = e.currentTarget; if (a.classList.contains('busy')) return;
                a.classList.add('busy');
                try { if (await (await cave()).epEdit(p, DB)) renderPost(p.id); } catch (er) { alert(er.message || er); }
                a.classList.remove('busy');
            });
            try {
                var fr = await caveFragment();
                if (seq !== viewSeq) return;
                body.innerHTML = fr;
                (await cave()).init({ ep: p, db: DB });
            } catch (e) {
                console.error('[ep]', e);
                if (seq === viewSeq) body.innerHTML = '<div class="post-loading">본문을 불러오지 못했어요.</div>';
            }
            return;
        }
        if (!p.file) { body.innerHTML = '<div class="post-loading">본문 파일이 없어요.</div>'; return; }
        try {
            var html = await loadText(p.file);
            if (seq !== viewSeq) return;
            if (/\.txt$/.test(p.file)) await mountText(body, html, p);
            else await mountDoc(body, html);
        } catch (e) {
            console.error('[post]', e);
            if (seq === viewSeq) body.innerHTML = '<div class="post-loading">본문을 불러오지 못했어요.</div>';
        }
    }

    // 본문 글 → 화면. 사진은 풀어서 · html 블록만 따로 막힌 iframe (스크립트는 되지만 이 사이트엔 손 못 댐)
    function charsOf(p) { return Object.assign({}, SITE.chars || {}, (p && p.chars) || {}); }
    // 그리는 건 케덕 백업과 같은 엔진 (caveduck.js postRender) · 보기 설정 = 메뉴 보기 설정(모든 글) ← 글마다 (p.view)
    // 글 화면 = 케덕 백업 틀 안에 본문 (떠 있는 ✎ · 꾸미기 · 고치기 · 드래그 형광펜 — caveduck.js 하나만 고치면 다 같이)
    async function caveFragment() {
        if (caveFrag == null) {
            var r = await fetch('caveduck/index.html?v=' + CAVE_V);
            if (!r.ok) throw new Error('caveduck/index.html ' + r.status);
            caveFrag = await r.text();
        }
        return caveFrag;
    }
    async function mountText(box, text, p) {
        var m = await cave(), frag = await caveFragment();
        await m.postMount(box, frag, text, Object.assign({}, p, { chars: charsOf(p) }), { me: SITE.me || [] }, {
            after: afterPaint,
            view: function () { postView(p); },
            save: async function (val) {
                var repo = needRepo(); if (!repo) throw new Error('글쓰기를 켜 주세요');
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
        var m = await cave();
        m.postViewSheet(Object.assign({}, p, { chars: charsOf(p) }), async function (diff) {
            var repo = needRepo(); if (!repo) throw new Error('글쓰기를 켜 주세요 (자물쇠)');
            var res = await repo.commit('글: 보기 설정', {}, { 'data/posts.json': { fallback: { boards: [], posts: [] }, mutate: function (db) {
                db.posts.forEach(function (x) { if (x.id === p.id) { if (Object.keys(diff).length) x.view = diff; else delete x.view; } });
                return db;
            } } }, null, {});
            DB = res['data/posts.json'];   // 화면은 caveduck.js 가 바로 다시 그림
        });
    }
    function fillMedia(root) {
        $$('img[src^="data/images/"]', root).forEach(function (im) { imgUrl(im.getAttribute('src')).then(function (u) { if (u) im.src = u; }); });
        $$('img[data-src]', root).forEach(function (im) {
            im.referrerPolicy = 'no-referrer'; im.loading = 'lazy';
            imgUrl(im.getAttribute('data-src')).then(function (u) { if (u) im.src = u; });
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
    function charsText(c) {
        return Object.keys(c || {}).map(function (k) { return [k, c[k].name || '', c[k].img || ''].join(' | ').replace(/( \| )+$/, ''); }).join('\n');
    }
    function parseChars(t) {
        var o = {};
        String(t || '').split('\n').forEach(function (l) {
            var a = l.split('|').map(function (x) { return x.trim(); });
            if (!a[0]) return;
            o[a[0]] = {}; if (a[1]) o[a[0]].name = a[1]; if (a[2]) o[a[0]].img = a[2];
        });
        return o;
    }
    function needRepo() {
        if (!window.ghdb) throw new Error('ghdb 없음');
        if (!window.ghdb.hasToken() && !window.ghdb.askToken()) return null;
        return window.ghdb.repo();
    }
    // 글쓰기 · 수정 화면은 write.js (화면 통째 · 흰 바탕) — 여기서는 필요한 기능만 넘겨 줌
    function renderEditor(id) {
        if (!window.bangWrite) { $('#page').innerHTML = '<div class="not-found element"><div class="not-found-text">글쓰기 화면을 못 불러왔어요</div></div>'; return; }
        window.bangWrite.open(id, {
            db: function () { return DB; },
            today: today,
            fail: function (t) { $('#page').innerHTML = '<div class="not-found element"><div class="not-found-text">' + esc(t) + '</div></div>'; },
            repo: needRepo,
            imgUrl: imgUrl,
            local: function (path, url) { LOCAL[path] = url; },
            loadText: loadText,
            mount: function (box, text, p) { return mountText(box, text, p); },
            saved: function (db, file, text) { DB = db; FRESH[file] = text; renderSide(); },
            back: function (h) { if (location.hash === h || (h === '#' && !location.hash)) route(); else location.hash = h; }
        });
    }
    /* ---------------- 카테고리 편집 (#cats) ----------------
       posts.json boards [{id, name, cats:{키: 이름}}] · 이름 · 순서 · 하위 · 추가 · 글 없는 것만 지우기 */
    function renderCats() {
        ++viewSeq;
        $('.section-container').id = 'article';
        $('#pagination').parentNode.parentNode.style.display = 'none';
        markSide('');
        window.scrollTo(0, 0);
        var B = JSON.parse(JSON.stringify(DB.boards || []));
        var n = function (b, c) { return DB.posts.filter(function (p) { return p.board === b && (c == null || p.category === c); }).length; };
        var uid = function (pre) { return pre + Date.now().toString(36) + Math.random().toString(36).slice(2, 4); };
        function draw() {
            $('#page').innerHTML = '<section class="section-article cats">' +
                '<div class="article-top"><a class="article-back" href="#" aria-label="뒤로">' + icon('left') + '<span>뒤로</span></a></div>' +
                '<h2 class="cats-h">카테고리 편집</h2><p class="cats-hint">이름은 바로 고치고 · 화살표로 순서 · 글이 들어 있는 건 못 지워요 · 다 하면 저장</p>' +
                B.map(function (b, i) {
                    var cs = b.cats ? Object.keys(b.cats) : [];
                    return '<div class="cats-b" data-i="' + i + '"><div class="cats-row">' +
                        '<input class="cats-in" data-f="b" value="' + esc(b.name || '') + '" placeholder="카테고리 이름"><span class="cats-n">' + n(b.id) + '</span>' +
                        '<button type="button" data-a="up" aria-label="위로"' + (i ? '' : ' disabled') + '>↑</button><button type="button" data-a="down" aria-label="아래로"' + (i < B.length - 1 ? '' : ' disabled') + '>↓</button>' +
                        '<button type="button" data-a="sub">+ 하위</button><button type="button" data-a="del" aria-label="지우기"' + (n(b.id) ? ' disabled' : '') + '>×</button></div>' +
                        cs.map(function (c) {
                            return '<div class="cats-row cats-sub" data-c="' + esc(c) + '"><input class="cats-in" data-f="c" value="' + esc(b.cats[c]) + '" placeholder="하위 이름"><span class="cats-n">' + n(b.id, c) + '</span>' +
                                '<button type="button" data-a="cdel" aria-label="지우기"' + (n(b.id, c) ? ' disabled' : '') + '>×</button></div>';
                        }).join('') + '</div>';
                }).join('') +
                '<button type="button" class="cats-add" data-a="add">+ 카테고리 추가</button>' +
                '<div class="cats-bar"><a class="cats-cancel" href="#">취소</a><button type="button" class="cats-save" data-a="save">저장</button></div></section>';
        }
        draw();
        var box = $('#page');
        box.oninput = function (e) {
            var t = e.target; if (!t.classList.contains('cats-in')) return;
            var b = B[+t.closest('.cats-b').dataset.i];
            if (t.dataset.f === 'b') b.name = t.value; else b.cats[t.closest('.cats-sub').dataset.c] = t.value;
        };
        box.onclick = async function (e) {
            var btn = e.target.closest('[data-a]'); if (!btn || btn.disabled || btn.classList.contains('busy')) return;
            var a = btn.dataset.a, w = btn.closest('.cats-b'), i = w ? +w.dataset.i : -1;
            if (a === 'up' || a === 'down') { var j = a === 'up' ? i - 1 : i + 1; var x = B[i]; B[i] = B[j]; B[j] = x; return draw(); }
            if (a === 'add') { B.push({ id: uid('b'), name: '' }); draw(); var ins = $$('.cats-b .cats-in[data-f="b"]'); ins[ins.length - 1].focus(); return; }
            if (a === 'sub') { B[i].cats = B[i].cats || {}; B[i].cats[uid('c')] = ''; draw(); var si = $$('.cats-b')[i].querySelectorAll('.cats-sub .cats-in'); si[si.length - 1].focus(); return; }
            if (a === 'del') { if (!confirm('\'' + (B[i].name || '이름 없음') + '\' 카테고리를 지울까요?')) return; B.splice(i, 1); return draw(); }
            if (a === 'cdel') { var c = e.target.closest('.cats-sub').dataset.c; delete B[i].cats[c]; if (!Object.keys(B[i].cats).length) delete B[i].cats; return draw(); }
            if (a === 'save') {
                if (B.some(function (b) { return !String(b.name || '').trim(); })) return alert('이름이 빈 카테고리가 있어요');
                B.forEach(function (b) { b.name = b.name.trim(); if (b.cats) Object.keys(b.cats).forEach(function (c) { b.cats[c] = String(b.cats[c] || '').trim() || '이름 없음'; }); });
                var repo; try { repo = needRepo(); } catch (er) { return alert(er.message); }
                if (!repo) return;
                btn.classList.add('busy'); btn.disabled = true; btn.textContent = '저장 중…';
                try {
                    var res = await repo.commit('글: 카테고리', {}, { 'data/posts.json': { fallback: { boards: [], posts: [] }, mutate: function (db) {
                        var used = {}; db.posts.forEach(function (p) { used[p.board] = 1; });
                        var keep = (db.boards || []).filter(function (b) { return used[b.id] && !B.some(function (x) { return x.id === b.id; }); });   // 다른 기기에서 그사이 글이 생긴 카테고리는 남김
                        db.boards = B.concat(keep);
                        return db;
                    } } }, null, {});
                    DB = res['data/posts.json'];
                    renderSide();
                    location.hash = '';
                } catch (er) { alert('저장 실패: ' + (er.message || er)); btn.classList.remove('busy'); btn.disabled = false; btn.textContent = '저장'; }
            }
        };
    }

    async function delPost(p) {
        if (!confirm('「' + (p.title || '') + '」 지울까요?\n' + (p.cave ? '(턴은 미분류함으로 돌아가요)' : '(GitHub 기록에는 남아서 나중에 되살릴 수 있어요)'))) return;
        var repo; try { repo = needRepo(); } catch (er) { alert(er.message); return; }
        if (!repo) return;
        var files = {}; if (p.file) files[p.file] = null;
        try {
            var res = await repo.commit('글: 삭제', files, { 'data/posts.json': { fallback: { boards: [], posts: [] }, mutate: function (db) {
                db.posts = db.posts.filter(function (x) { return x.id !== p.id; }); return db;
            } } }, null, {});
            DB = res['data/posts.json'];
            if (p.file) delete FRESH[p.file];
            renderSide();
            location.hash = p.cave ? 'inbox/' + p.cave.room : p.board;
        } catch (er) { console.error('[del]', er); alert('지우지 못했어요: ' + er.message); }
    }

    /* ---------------- 길 찾기 ---------------- */
    /* ---------------- 케덕 백업 (white category/caveduck 복사본 · caveduck/) ---------------- */
    var CAVE_V = 11, caveFrag = null, CIDX = null;
    function loadCidx() {
        if (!window.ghdb) return;
        window.ghdb.repo().readJSON('data/caveduck/index.json', { rooms: {} }).then(function (x) { CIDX = x || { rooms: {} }; renderSide(); markSide(parseHash().route); }).catch(function () {});
    }
    function cave() { return import('./caveduck/caveduck.js?v=' + CAVE_V); }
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
        if (window.bangWrite && window.bangWrite.isOpen() && !/^(write$|edit=)/.test(o.route)) window.bangWrite.shut();
        document.body.classList.remove('sb-open');
        $('#sb--1').classList.remove('active');
        if (o.route === 'cats') return renderCats();
        if (o.route === 'caveduck') return renderCave('');
        var mm = /^main(?:\/(.+))?$/.exec(o.route);   // MAIN · MAIN/달
        if (mm) return renderCave('', { src: 'white', mon: mm[1] || '', mark: o.route });
        if (o.route === 'view' || o.route === 'skins') return renderCave(o.route);
        var ib = /^inbox(?:\/(.+))?$/.exec(o.route);   // 미분류함 · 미분류함/방
        if (ib) return renderCave('', { inbox: true, room: ib[1] || null, db: DB, mark: 'inbox' });
        if (/^p=/.test(o.route)) return renderPost(o.route.slice(2));
        if (o.route === 'write') return renderEditor(null);
        if (/^edit=/.test(o.route)) return renderEditor(o.route.slice(5));
        renderList(o);
        if (o.page > 1 || o.route) window.scrollTo(0, 0);
    }

    /* ---------------- 스킨 동작 (테마 · 사이드바 · 맨 위로) ---------------- */
    function wire() {
        fillIcons(document);
        $$('.theme-btn').forEach(function (b) {
            b.addEventListener('click', function () {
                var t = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
                document.documentElement.setAttribute('data-theme', t);
                try { localStorage.setItem('bang_theme', t); } catch (e) {}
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
        window.addEventListener('hashchange', route);
    }

    async function start() {
        wire();
        if (window.vault) await window.vault.ready;
        try { DB = JSON.parse(await loadText('data/posts.json')); }
        catch (e) {
            console.error('[posts]', e);
            $('#page').innerHTML = '<div class="not-found element"><div class="not-found-text">글 목록을 불러오지 못했어요.</div></div>';
            return;
        }
        renderSide();
        route();
        loadCidx();
    }
    window.addEventListener('bang-main-months', function () { renderSide(); markSide(parseHash().route); });   // MAIN 달 목록 바뀜
    window.addEventListener('bang-db', function (e) { if (e.detail) DB = e.detail; renderSide(); markSide(parseHash().route); });   // 화 묶음 · 고침
    window.addEventListener('bang-cave', loadCidx);   // 방 받음 · 중복 정리
    document.addEventListener('touchstart', function () {}, { passive: true });
    start();
})();
