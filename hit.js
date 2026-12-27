/* ==========================================================================
   hit.js — 방문 기록 보내기 (공통 엔진 · 공개 화면만: 뱅.love 첫 화면 · 공유 글 · /prompt · /javier · 러브로그 둘 · hasion.love/s/)
   - 받는 곳 = GoatCounter (쿠키 없음 · 통계는 주인만) · 사이트 이름 = 루트 visit.json {code} (비어 있으면 아무것도 안 보냄)
   - 보는 곳 = 뱅.love/bunny#visit (visit.js)
   - 보내는 것 두 가지: 방문 '/visit-bang' '/visit-white' (들어온 주소 같이 · 같은 사람은 받는 쪽이 8시간 동안 한 번만 셈)
                       화면 '/bang/luvlog#글' '/white/s#카테고리/번호' (제목 같이)
   - 안 세는 것: 주인 기기(토큰이 있거나 bunny 를 연 적 있음) · 봇 · 다른 화면 안(iframe) · 관리 화면으로 넘기는 예전 주소
   - 주소의 ? 뒤 · 긴 # (티팟 백업이 글을 실어 나름)은 절대 안 보냄
   ========================================================================== */
(function () {
    if (window.__bangHit) return; window.__bangHit = 1;
    var OWN = /(^|\.)(xn--oi3b\.love|hasion\.love)$/, white = /(^|\.)hasion\.love$/.test(location.hostname), site = white ? 'white' : 'bang';
    if (!OWN.test(location.hostname) || navigator.webdriver || window.top !== window) return;
    try { if (['me_bang', 'bang_gh_token', 'gh_token', 'white_gh_token'].some(function (k) { return localStorage.getItem(k); })) return; } catch (e) {}
    if (/[?&]tp=/.test(location.search)) return;

    var from = '';   // 밖에서 들어온 주소 (우리 사이트끼리는 뺌)
    try { if (document.referrer && !OWN.test(new URL(document.referrer).hostname)) from = document.referrer; } catch (e) {}
    // 주소를 안 넘겨주는 앱(카톡 …)은 앱 안 브라우저가 적어 둔 앱 이름으로 → 'app-kakaotalk' (이름은 visit.js APPS)
    if (!document.referrer) [[/KAKAOTALK/i, 'kakaotalk'], [/Twitter for|TwitterAndroid/i, 'x'], [/Barcelona/i, 'threads'], [/Instagram/i, 'instagram'], [/FBAN|FBAV/, 'facebook'], [/NAVER\(inapp/i, 'naver'], [/DaumApps/i, 'daum'], [/\bLine\//, 'line']]
        .some(function (a) { return a[0].test(navigator.userAgent) && (from = 'app-' + a[1]); });

    var url = '', wait = null, last = '';
    function page() {
        var h = location.hash.slice(1); try { h = decodeURIComponent(h); } catch (e) {}
        var p = location.pathname.replace(/index\.html$/, '').replace(/^\/|\/$/g, '');
        if ((!p || (white && p === 's')) && h && !/^[^\/=&]+\/\d+$/.test(h)) return null;   // bunny 로 넘어가는 예전 주소
        if (/^tp=/.test(h) || h === 'login') return null;
        return '/' + site + '/' + (p || 'home') + (h && h.length <= 80 ? '#' + h : '');
    }
    function send(o) {
        var q = Object.keys(o).filter(function (k) { return o[k]; }).map(function (k) { return k + '=' + encodeURIComponent(o[k]); }).join('&') + '&rnd=' + Math.random().toString(36).slice(2, 7);
        var u = url + '?' + q;
        if (!navigator.sendBeacon || !navigator.sendBeacon(u)) new Image().src = u;
    }
    function flush() { if (!wait) return; clearTimeout(wait.t); var p = wait.p; wait = null; last = p; send({ p: p, t: document.title.slice(0, 200), r: from }); from = ''; }
    // 제목이 그려진 다음에 보내려고 조금 기다림 (그 전에 나가면 그때 바로)
    function see() { var p = page(); if (!p || p === last || (wait && wait.p === p)) return; if (wait) clearTimeout(wait.t); wait = { p: p, t: setTimeout(flush, 1500) }; }

    fetch('https://xn--oi3b.love/visit.json').then(function (r) { return r.json(); }).then(function (c) {
        if (!/^[a-z0-9-]{2,60}$/.test(c.code || '') || !page()) return;
        url = 'https://' + c.code + '.goatcounter.com/count';
        send({ p: '/visit-' + site, t: site, r: from });
        see(); addEventListener('hashchange', see); addEventListener('pagehide', flush);
    }).catch(function () {});
})();
