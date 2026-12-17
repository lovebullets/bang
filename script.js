/* ==========================================================================
   script.js — bang 메인 화면 (임시 스킨: GRAVITY 32 를 정적 사이트로)
   - 글 목록: data/posts.json  { boards:[{id,name,cats}], posts:[{id,board,category,tags,title,summary,date,img,img_pos,file}] }
   - 본문:   data/post/<게시판>/<id>.html  (잠겨 있으면 vault 로 풀어서 iframe 에)
   - 주소(#):  (빈칸)=전체 · #memory · #memory/au · #tag=OOC · #q=검색어 · #p=memory/260117 · 뒤에 &page=2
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
        document: '<path d="M7 3.5h7l4 4V20a.5.5 0 0 1-.5.5h-10A.5.5 0 0 1 7 20z"/><path d="M14 3.5V8h4M9.5 12.5h5M9.5 16h5"/>',
        folder: '<path d="M3.5 7.5a2 2 0 0 1 2-2h4l2 2h7a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"/>',
        search: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4 4"/>',
        'arrow-up': '<path d="M12 19V5M6 11l6-6 6 6"/>',
        'arrow-right': '<path d="M5 12h14M13 6l6 6-6 6"/>',
        left: '<path d="m15 5-7 7 7 7"/>',
        right: '<path d="m9 5 7 7-7 7"/>',
        tag: '<path d="M3.5 12.2V5a1.5 1.5 0 0 1 1.5-1.5h7.2l8.3 8.3a1.5 1.5 0 0 1 0 2.1l-6.4 6.4a1.5 1.5 0 0 1-2.1 0z"/><circle cx="8.5" cy="8.5" r="1.3"/>',
        back: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>'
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
    async function loadText(path) { return new TextDecoder().decode(await loadBytes(path)); }
    // 사진 주소: 저장소 안(data/)이면 잠금 켜졌을 때 풀어서 blob 주소로 (원래 파일 이름·주소가 화면에 안 남음)
    function imgUrl(src) {
        if (!src) return Promise.resolve('');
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
        return b.name + (c ? ' · ' + c : '');
    }
    function fmtDate(d) { return d ? d.replace(/-/g, '. ') : ''; }
    function visible() { return DB.posts.filter(function (p) { return p.file; }); }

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
        var html = '<ul class="tt_category"><li><a class="link_tit" href="#" data-route="">' + wrap(' cate--main', 'folder', '전체', posts.length) + '</a><ul class="category_list">';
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
        posts.sort(function (a, b) { return (b.date || '').localeCompare(a.date || ''); });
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
            '<section class="section-article"><article class="article article-wrap">' +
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
        var body = $('.post-body');
        if (!p.file) { body.innerHTML = '<div class="post-loading">본문 파일이 없어요.</div>'; return; }
        try {
            var html = await loadText(p.file);
            if (seq !== viewSeq) return;
            await mountDoc(body, html);
        } catch (e) {
            console.error('[post]', e);
            if (seq === viewSeq) body.innerHTML = '<div class="post-loading">본문을 불러오지 못했어요.</div>';
        }
    }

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

    /* ---------------- 길 찾기 ---------------- */
    function route() {
        var o = parseHash();
        document.body.classList.remove('sb-open');
        $('#sb--1').classList.remove('active');
        if (/^p=/.test(o.route)) return renderPost(o.route.slice(2));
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
        // 방패 · 자물쇠: 휴대폰(900px 이하)에서는 사이드바가 숨어 있으니 위쪽 프로필 아래로 옮김
        var acts = $('.hd-acts'), actsHome = acts.parentNode, mq = window.matchMedia('(max-width: 900px)');
        var placeActs = function () { (mq.matches ? $('.profile-m') : actsHome).appendChild(acts); };
        if (mq.addEventListener) mq.addEventListener('change', placeActs); placeActs();
        var top = $('.top-btn');
        top.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: 'smooth' }); });
        var onScroll = function () { top.style.display = window.scrollY > 150 ? 'flex' : 'none'; };
        document.addEventListener('scroll', onScroll); onScroll();
        $('#search-form').addEventListener('submit', function (e) {
            e.preventDefault();
            var q = $('#search-input').value.trim();
            location.hash = q ? 'q=' + encodeURIComponent(q) : '';
        });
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
    }
    start();
})();
