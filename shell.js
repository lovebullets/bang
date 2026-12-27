/* ==========================================================================
   shell.js — 관리 화면 껍데기 (뼈대 HTML · CSS · 스크립트 순서) 한 곳
   - bang 뱅.love/bunny 와 white(갠홈) 의 글 · 갤러리 카테고리가 같이 씀 → 여기 하나 고치면 둘 다
   - 부르는 쪽: <body> 맨 앞에서 이 파일을 (늘 새로) 부름. 미리 window.SITE (제목 · 메뉴 …) 를 정해 둠
   - 다른 사이트가 부를 때: window.BANG_SITE = { owner, repo, tokenKey, imgPre, pre, name, embed, pages }
       embed: 그 사이트 메뉴 안에 들어가는 화면 (사이드바 · 머리 숨김, 글 · 갤러리만)
       pages: 그 사이트의 고정 페이지 목록 [{ hash, name, path, active }] → 카테고리 편집에 같이 나옴
   - 버전(?v=)은 여기서만 올림 (부르는 HTML 은 안 고쳐도 됨)
   ========================================================================== */
(function () {
    var ENG = new URL('./', document.currentScript.src).href;
    var SP = window.BANG_SITE || null;
    var V = { style: 2, site: 33, cvbase: 1, cv: 51, write: 9, gallery: 18, ghdb: 26, ask: 1, text: 3, writeJs: 12, script: 130, kinds: 3, lab: 13, ooc: 31, oocCss: 17, undo: 4, hide: 2, bgm: 7, visit: 5 };
    var css = [['style.css', V.style], ['site.css', V.site], ['caveduck/base.css', V.cvbase], ['caveduck/caveduck.css', V.cv], ['write.css', V.write], ['gallery.css', V.gallery], ['ooc.css', V.oocCss], ['lab.css', V.lab]];
    var de = document.documentElement, left = css.length, show = function () { if (--left <= 0) de.style.visibility = ''; };
    de.style.visibility = 'hidden'; setTimeout(function () { left = 0; show(); }, 4000);   // CSS 다 받기 전엔 안 보이게 (깜빡임)
    css.forEach(function (c) { var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = ENG + c[0] + '?v=' + c[1]; l.onload = l.onerror = show; document.head.appendChild(l); });
    if (SP && SP.embed) document.documentElement.classList.add('bang-embed');
    var ic = function (n) { return '<i class="solar-icon" data-ic="' + n + '"></i>'; };
    var theme = '<div class="theme-wrap">' + ic('sun') + '<button class="theme-btn" type="button" aria-label="다크 모드"></button>' + ic('moon') + '</div>';
    document.body.classList.add('col--2', 'hd--all', 'layout--1');
    document.body.insertAdjacentHTML('afterbegin',
        '<header id="header-m"><div id="tab-m"><button class="hd-btn" type="button" aria-label="메뉴">' + ic('menu') + '</button>' + theme + '</div><div class="header-bg"></div></header>' +
        '<div id="wrap" class="thumb--all order--dt">' +
            '<div id="tab"><button class="sb-btn" type="button" aria-label="메뉴">' + ic('menu') + '</button>' + theme + '</div>' +
            '<header id="header"></header>' +
            '<div id="container">' +
                '<aside id="sb--1" class="sidebar"><div class="sidebar-container">' +
                    '<button class="sb-close-btn sb-close-btn--1" type="button">close</button>' +
                    // 잠금(방패) · 글쓰기 토큰(자물쇠) — vault.js · ghdb.js 가 채움 · 휴대폰에선 close 옆
                    '<div class="hd-acts sb-acts"><button id="btn-key" class="nav-icon-btn" type="button" title="글쓰기 켜기"></button></div>' +
                    '<div class="sidebar-item sb-profile element sb-content"><div class="profile-row--1"><a class="profile-avatar rect" href="#"><div id="site-avatar"></div></a><h1 class="profile-title"><a href="#" id="site-title"></a></h1></div><div class="profile-row--2 profile-desc"><span id="site-desc"></span></div></div>' +
                    '<div class="sidebar-item element"><form class="search" id="search-form"><input type="text" class="search-input" id="search-input" placeholder="search" autocomplete="off" /><button class="search-btn" type="submit" aria-label="검색">' + ic('search') + '</button></form></div>' +
                    '<menu class="sidebar-item sb-menu element"><h4 class="sb-title">MENU</h4><ul class="menu-list" id="menu-list"></ul></menu>' +
                    // 카테고리 (data/posts.json 의 boards)
                    '<div class="sidebar-item category-wrap element"><h4 class="sb-title sb-title--cats">CATEGORY<a class="cats-edit" href="#cats" aria-label="카테고리 편집" title="카테고리 편집">' + ic('edit') + '</a></h4>' +
                        '<button class="write-btn" id="btn-write" type="button">' + ic('pen') + '<span>글쓰기</span></button><div class="category" id="category"></div></div>' +
                    '<div class="sidebar-item sb-tag element"><h4 class="sb-title">TAG CLOUD</h4><ul class="sb-tag-list" id="tag-list"></ul></div>' +
                '</div><div class="sidebar-overlay"></div></aside>' +
                '<section class="profile-m"><div class="profile-row--1"><a class="profile-avatar rect" href="#"><div id="site-avatar-m"></div></a><h1 class="profile-title"><a href="#" id="site-title-m"></a></h1></div><div class="profile-row--2 profile-desc"><span id="site-desc-m"></span></div><nav class="nav-m"><ul class="nav-list" id="nav-list"></ul></nav></section>' +
                '<main id="main"><section class="section-container" id="list"><div id="page"></div></section><footer class="footer"><div class="pagination"><div class="pagination-actions" id="pagination"></div></div></footer></main>' +
            '</div>' +
            '<button class="top-btn" type="button" aria-label="맨 위로">' + ic('arrow-up') + '</button>' +
            // 다른 사이트 안: 글 카테고리 떠 있는 툴바 (white Log 툴바 모양 · script.js tbSync 가 보일 곳에서만 켬)
            (SP && SP.embed ? '<div class="emb-tb" id="emb-tb" hidden>' +
                '<button type="button" data-t="write" aria-label="글쓰기" title="글쓰기"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20h8"/><path d="M15.5 4.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4z"/></svg></button>' +
                '<button type="button" data-t="hl" aria-label="형광펜 모음" title="형광펜 모음"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 6.5h11M8 12h11M8 17.5h11"/><circle cx="4.5" cy="6.5" r="1"/><circle cx="4.5" cy="12" r="1"/><circle cx="4.5" cy="17.5" r="1"/></svg><small></small></button>' +
                '<button type="button" data-t="undo" aria-label="되돌리기" title="되돌리기" disabled><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 7L5 11l4 4"/><path d="M5 11h9a5 5 0 0 1 0 10h-2"/></svg></button>' +
                '<button type="button" data-t="redo" aria-label="다시" title="다시" disabled><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 7l4 4-4 4"/><path d="M19 11h-9a5 5 0 0 0 0 10h2"/></svg></button>' +
                '<button type="button" data-t="trash" aria-label="글 휴지통" title="글 휴지통" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9.5 7V4.5h5V7M6 7l1 13h10l1-13"/></svg><small></small></button>' +
                '<button type="button" data-t="top" aria-label="맨 위로" title="맨 위로"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 14l6-6 6 6"/><path d="M6 5h12"/></svg></button></div>' : '') +
        '</div>');
    // 스크립트: 순서대로 (ghdb 는 부르는 쪽에 없을 때만 · 다른 사이트면 그 사이트 프로필로)
    var js = [];
    js.push(['ask.js', V.ask]);   // 확인 · 입력 · 알림 창 (맨 먼저)
    if (!window.ghdb) js.push(['ghdb.js', V.ghdb]);
    js.push(['scroll-hide.js', V.hide], ['kinds.js', V.kinds], ['text.js', V.text], ['write.js', V.writeJs], ['script.js', V.script]);
    if (!(SP && SP.embed)) js.push(['bgm.js', V.bgm]);   // 브금 (다른 사이트 안에선 그 사이트 것 · 노래 목록 data/bgm.json)
    js.forEach(function (j) { var s = document.createElement('script'); s.src = ENG + j[0] + '?v=' + j[1]; s.async = false; document.body.appendChild(s); });
    window.BANG_ENGINE = ENG; window.BANG_V = V;
    // 되돌리기 · 다시 (공통 엔진 undo.js): 어디서 한 저장이든 · 사이드바 메뉴 ↔ 카테고리 사이 작은 버튼 · 다른 사이트 안(embed)에선 기록만 (버튼은 그 사이트 맨 위 창)
    import(ENG + 'undo.js?v=' + V.undo).then(function (U) { if (!(SP && SP.embed)) U.mount({ after: '#sb--1 .sb-menu', cls: 'sidebar-item element' }); }).catch(function (e) { console.warn('[undo]', e); });
})();
