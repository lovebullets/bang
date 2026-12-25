/* ==========================================================================
   scroll-hide.js — 공통 엔진 (white · bang 같이): 아래로 스크롤하면 네 모서리 메뉴가 스르륵 사라지고 위로 올리면 다시
   --------------------------------------------------------------------------
   · 부르는 곳: bang shell.js (관리 화면 · white 안 글/케덕 창) · white index.html (사이트 전체) · luvlog/view.js (글 화면 아래 줄 #dock · ✎) — <script src> 하나면 끝
   · 하는 일: 스크롤 방향만 보고 <html class="sc-off"> 를 켜고 끔 + 'sc-hide' 이벤트 {off} (케덕 ✎ · 영어 공부 툴바는 이걸 받아 열려 있을 때만 남김)
   · 어느 스크롤이든: 화면 전체 · 화면만큼 큰 안쪽 칸 · 같은 사이트 iframe (안쪽 창이 바깥 창에 알림) · 사이드바 · 창(dialog) 안은 빼고
   · 터치 신호로 판단하지 않음: 아이폰은 미끄러지는 중에 다시 대면 터치 신호를 안 줘서, 올렸다 내리면 안 숨는 버그가 있었음
     → 움직임만 봄 · 한 번에 확 뛰는 것(자리 이동)과 누른 직후 저절로 움직이는 것은 안 셈
   · 새 모서리 메뉴는 아래 TOP / BOTTOM 에 셀렉터만 더하면 됨
   ========================================================================== */
(function () {
    if (window.ScrollHide) return;
    var TOP = '.hd-menu, .bk-top .bk-nav', BOTTOM = '.bk-bar, .emb-tb, .slt, #dock';
    var root = document.documentElement, off = false, tapAt = 0, at = new WeakMap();
    var css = document.createElement('style');
    css.textContent =
        'html.sc :is(' + TOP + ', ' + BOTTOM + ') { transition: opacity .42s cubic-bezier(.22, 1, .36, 1), translate .42s cubic-bezier(.22, 1, .36, 1), transform .16s ease, filter .16s ease; }' +
        'html.sc-off :is(' + TOP + ', ' + BOTTOM + '):not(:focus-visible):not(:has(:focus-visible)) { opacity: 0; pointer-events: none; }' +
        'html.sc-off :is(' + TOP + ') { translate: 0 -16px; } html.sc-off :is(' + BOTTOM + ') { translate: 0 16px; }' +
        '@media (prefers-reduced-motion: reduce) { html.sc-off :is(' + TOP + ', ' + BOTTOM + ') { translate: none; } }';
    document.head.appendChild(css); root.classList.add('sc');

    function set(v) {
        if (v === off) return; off = v; root.classList.toggle('sc-off', v);
        document.dispatchEvent(new CustomEvent('sc-hide', { detail: { off: v } }));
        try { if (parent !== window && parent.ScrollHide) parent.ScrollHide.set(v); } catch (e) {}   // 같은 사이트 안쪽 창 → 바깥 창 메뉴도
    }
    function box(t) {   // 어떤 칸이 움직였는지: [칸, 지금 자리, 끝 자리] · 세지 않을 칸이면 null
        if (t === document || t === root || t === document.body) { var s = document.scrollingElement || root; return [s, s.scrollTop, s.scrollHeight - innerHeight]; }
        if (!t.closest || t.clientHeight < innerHeight * .55 || t.clientWidth < innerWidth * .6 || t.closest('[role=dialog], [aria-modal=true], .side, .sidebar')) return null;
        return [t, t.scrollTop, t.scrollHeight - t.clientHeight];
    }
    document.addEventListener('scroll', function (e) {
        var b = box(e.target); if (!b) return;
        var y = Math.max(0, Math.min(b[1], b[2])), a = at.get(b[0]), now = Date.now();   // 끝에서 튕기는 건 빼고
        if (!a) { a = { y: 0, sum: 0, n: 0, t: 0 }; at.set(b[0], a); }
        var d = y - a.y; a.y = y;
        if (y < 24) { a.sum = a.n = 0; return set(false); }
        if (!d) return;
        if (now - tapAt < 900) tapAt = now;   // 눌러서 부드럽게 움직이는 동안은 끝까지
        if (Math.abs(d) > innerHeight * .6 || tapAt === now) { a.sum = a.n = 0; a.t = now; return; }   // 확 뛴 것 · 눌러서 움직이는 것
        if (d > 0 !== a.sum > 0) { a.sum = 0; a.n = 0; }
        a.sum += d; a.n++; a.t = now;
        if (a.sum > 14 && a.n > 1) set(true); else if (a.sum < -8) set(false);
    }, { capture: true, passive: true });
    document.addEventListener('click', function (e) { if (e.isTrusted) tapAt = Date.now(); }, true);
    ['touchmove', 'wheel'].forEach(function (n) { window.addEventListener(n, function () { tapAt = 0; }, { capture: true, passive: true }); });   // 다시 손으로 움직이면 바로 셈
    ['hashchange', 'popstate', 'pageshow'].forEach(function (n) { window.addEventListener(n, function () { set(false); }); });
    window.ScrollHide = { set: set, off: function () { return off; } };
})();
