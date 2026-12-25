/* 티팟(teapotchat.com) 대화방 — 북마클릿 (같은 북마크 · grab.js 가 티팟 주소면 이 파일을 불러옴)
   지금은 '구조 확인'만: 대화방 화면이 글을 어떤 모양으로 들고 있는지 모양만 뽑아 복사 → Claude 한테 붙여넣기 → 그걸 보고 백업을 만듦
   - 글은 안 나감: 한글 → 가 · 영문 → a · 숫자 → 0 으로 전부 바꾸고 60자까지만 (괄호 · 따옴표 · {{ }} 같은 기호만 그대로 = 글 모양을 보려고)
   - 쿠키 · 토큰 · 요청 머리글 · 저장소(localStorage)는 아예 안 읽음 · 주소는 번호를 가리고 물음표 뒤 값은 뺌 · 어디로도 안 보냄 (복사만) */
(function () {
    'use strict';
    var old = document.getElementById('cvd-grab'); if (old) old.remove();
    var mask = function (s, n) { s = String(s); var t = s.slice(0, n || 60).replace(/[가-힣ㄱ-ㅎㅏ-ㅣ]/g, '가').replace(/[A-Z]/g, 'A').replace(/[a-z]/g, 'a').replace(/[0-9]/g, '0').replace(/[^\x00-\x7f가…「」『』“”‘’·—–]/g, '□'); return t + (s.length > (n || 60) ? '…(' + s.length + '자)' : ''); };
    var idish = function (p) { return p.split('/').map(function (x) { return /\d|[A-Z].*[a-z].*[A-Z]|^.{24,}$/.test(x) ? ':id(' + x.length + ')' : x; }).join('/'); };
    // 값의 모양만 (키 이름은 그대로 · 글은 가림)
    function shape(v, d, seen) {
        if (v == null || typeof v === 'boolean') return v;
        if (typeof v === 'number') return '숫자(' + String(v).length + '자리)';
        if (typeof v === 'string') return /^(user|assistant|model|system|bot|ai|char|character|human|narrator|text|image|message)$/i.test(v) ? v : mask(v);   // 누구 말인지 표시만 그대로
        if (typeof v === 'function') return 'fn';
        if (typeof v !== 'object') return typeof v;
        if (v instanceof Date) return 'Date';
        if (v.nodeType || v.$$typeof || v.stateNode) return '(화면 조각)';
        if (seen.indexOf(v) >= 0) return '(위와 같음)';
        if (d > 5) return '…';
        seen = seen.concat([v]);
        if (Array.isArray(v)) return v.length ? [shape(v[0], d + 1, seen)].concat(v.length > 1 ? [shape(v[v.length - 1], d + 1, seen), '…(' + v.length + '개)'] : []) : [];
        var o = {}, ks = Object.keys(v).slice(0, 40); ks.forEach(function (k) { if (/token|cookie|secret|password|auth|email|phone/i.test(k)) { o[k] = '(안 봄)'; return; } try { o[k.length > 30 || /\d{4,}/.test(k) ? mask(k, 12) : k] = shape(v[k], d + 1, seen); } catch (e) {} }); return o;
    }
    function hasText(v, d) { if (typeof v === 'string') return v.length >= 40; if (!v || typeof v !== 'object' || v.nodeType || v.$$typeof || d > 3) return false; return Object.keys(v).slice(0, 40).some(function (k) { try { return hasText(v[k], d + 1); } catch (e) { return false; } }); }
    function tag(el) { var c = String(el.getAttribute && el.getAttribute('class') || '').split(/\s+/).slice(0, 4).join('.'), at = [].filter.call(el.attributes || [], function (a) { return /^(role|data-|aria-label$|id$)/.test(a.name); }).slice(0, 5).map(function (a) { return a.name + '=' + mask(a.value, 20); }).join(' '); return el.tagName.toLowerCase() + (c ? '.' + c : '') + (at ? ' [' + at + ']' : ''); }
    function tree(el, d) { var kids = [].slice.call(el.children, 0, 6), own = [].filter.call(el.childNodes, function (n) { return n.nodeType === 3 && n.nodeValue.trim(); }).map(function (n) { return mask(n.nodeValue.trim(), 40); }).join(' | '); var o = tag(el) + (own ? ' "' + own + '"' : ''); return d > 5 || !kids.length ? o : [o].concat(kids.map(function (k) { return tree(k, d + 1); }), el.children.length > 6 ? ['…(' + el.children.length + '개)'] : []); }
    // 글이 제일 많은 '줄줄이 있는' 상자 = 대화 목록
    function lists() {
        return [].map.call(document.querySelectorAll('main *, body *'), function (el) { return el; }).filter(function (el) { return el.children.length >= 2 && el.id !== 'cvd-grab'; }).map(function (el) {
            var ls = [].map.call(el.children, function (k) { return (k.textContent || '').length; }).filter(function (n) { return n >= 30; }); return [el, ls.length, ls.reduce(function (a, b) { return a + Math.min(b, 2000); }, 0)];
        }).filter(function (x) { return x[1] >= 2; }).sort(function (a, b) { return b[1] * b[2] - a[1] * a[2]; }).slice(0, 2).map(function (x) { return x[0]; });
    }
    function react(el) {   // 이 글 조각을 그린 값들 (위로 12단계 · 긴 글이 든 것만)
        var k = Object.keys(el).find(function (x) { return /^__reactFiber\$|^__reactInternalInstance\$/.test(x); }), f = k && el[k], out = [];
        for (var i = 0; f && i < 14 && out.length < 4; i++, f = f.return) { var p = f.memoizedProps; if (!p || typeof p !== 'object') continue; var o = {}; Object.keys(p).forEach(function (n) { if (n !== 'children' && hasText(p[n], 0)) o[n] = shape(p[n], 0, []); }); if (Object.keys(o).length) out.push({ up: i, props: o, others: Object.keys(p).slice(0, 25).join(',') }); }
        return out;
    }
    function probe() {
        var seen = {}, req = [];
        (performance.getEntriesByType('resource') || []).forEach(function (e) { if (!/fetch|xmlhttprequest/.test(e.initiatorType)) return; try { var u = new URL(e.name), k = u.host + idish(u.pathname) + (u.search ? '?' + Array.from(u.searchParams.keys()).join('&') : ''); if (!seen[k]) { seen[k] = 1; req.push(k); } } catch (er) {} });
        var L = lists();
        return JSON.stringify({ v: 1, site: 'teapot', path: idish(location.pathname), query: Array.from(new URLSearchParams(location.search).keys()), requests: req.slice(0, 40), lists: L.map(function (el) {
            var ks = [].slice.call(el.children), pick = ks.filter(function (k) { return (k.textContent || '').length >= 30; }), some = pick.length > 3 ? [pick[0], pick[pick.length - 2], pick[pick.length - 1]] : pick;
            return { box: tag(el), n: ks.length, scroll: el.scrollHeight > el.clientHeight + 20, rows: some.map(function (r) { var deep = r; for (var i = 0; i < 6 && deep.children.length === 1; i++) deep = deep.children[0]; return { tree: tree(r, 0), react: react(deep).concat(react(r)).slice(0, 4) }; }) };
        }) });
    }
    async function copy(t) { try { await navigator.clipboard.writeText(t); return true; } catch (e) {} var a = document.createElement('textarea'); a.value = t; a.style.cssText = 'position:fixed;top:0;left:0;opacity:0'; document.body.appendChild(a); a.select(); a.setSelectionRange(0, t.length); var ok = false; try { ok = document.execCommand('copy'); } catch (e) {} a.remove(); return ok; }

    var host = document.createElement('div'); host.id = 'cvd-grab'; host.style.cssText = 'position:fixed;top:10px;right:10px;z-index:2147483647;';
    var root = host.attachShadow({ mode: 'open' });
    root.innerHTML = '<style>:host{all:initial}*{box-sizing:border-box;font-family:Pretendard,-apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo",sans-serif;letter-spacing:-.01em}button{appearance:none;border:0;background:none;color:inherit;padding:0;margin:0;cursor:pointer;-webkit-tap-highlight-color:transparent}' +
        '.p{width:min(288px,calc(100vw - 20px));background:#fff;color:#111;border-radius:22px;box-shadow:0 0 0 1px rgba(0,0,0,.06),0 6px 20px rgba(0,0,0,.10);padding:14px;font-size:13px;line-height:1.45;animation:in .26s cubic-bezier(.23,1,.32,1)}@keyframes in{from{opacity:.4;transform:scale(.94)}}' +
        '.h{display:flex;align-items:center;margin-bottom:8px}.h b{flex:1;font-size:14px}.r{width:26px;height:26px;color:#8a8a8e;font-size:15px}p{margin:0 2px 12px;color:#8a8a8e;font-size:12px;word-break:keep-all}' +
        '.m{display:block;width:100%;background:#111;color:#fff;border-radius:999px;padding:11px;font-size:13px;font-weight:600}.m:active{transform:scale(.98)}</style>' +
        '<div class="p"><div class="h"><b>티팟 백업 준비</b><button class="r" data-a="x" aria-label="닫기">✕</button></div><p id="t">대화방 모양을 한 번만 알려 주면 백업을 만들 수 있어요. 글은 전부 가려지고 모양만 복사돼요.</p><button class="m" data-a="go">구조 복사</button></div>';
    document.body.appendChild(host);
    root.addEventListener('click', async function (e) {
        var b = e.target.closest('[data-a]'); if (!b) return; if (b.dataset.a === 'x') return host.remove();
        var T = root.getElementById('t'), s; try { s = probe(); } catch (er) { T.textContent = '못 읽었어요: ' + (er && er.message || er); return; }
        T.textContent = (await copy(s)) ? '복사했어요 (' + Math.ceil(s.length / 1000) + '천 자) · Claude 한테 붙여넣어 주세요' + (JSON.parse(s).lists.length ? '' : ' · 대화 글을 못 찾았어요 · 대화방을 연 채로 다시 눌러 주세요') : '복사가 안 됐어요 · 다시 눌러 주세요';
    });
})();
