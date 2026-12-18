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
    var V = { style: 1, site: 20, cvbase: 1, cv: 22, write: 6, gallery: 16, ghdb: 9, text: 1, writeJs: 4, script: 44, kinds: 1, ooc: 1, oocCss: 1 };
    var css = [['style.css', V.style], ['site.css', V.site], ['caveduck/base.css', V.cvbase], ['caveduck/caveduck.css', V.cv], ['write.css', V.write], ['gallery.css', V.gallery], ['ooc.css', V.oocCss]];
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
            (SP && SP.embed ? '<button class="emb-write" id="emb-write" type="button" aria-label="글쓰기">' + ic('pen') + '</button>' : '') +
        '</div>');
    // 스크립트: 순서대로 (ghdb 는 부르는 쪽에 없을 때만 · 다른 사이트면 그 사이트 프로필로)
    var js = [];
    if (!window.ghdb) js.push(['ghdb.js', V.ghdb]);
    js.push(['kinds.js', V.kinds], ['text.js', V.text], ['write.js', V.writeJs], ['script.js', V.script]);
    js.forEach(function (j) { var s = document.createElement('script'); s.src = ENG + j[0] + '?v=' + j[1]; s.async = false; document.body.appendChild(s); });
    window.BANG_ENGINE = ENG; window.BANG_V = V;
})();
