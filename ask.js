/* ==========================================================================
   ask.js — 확인 · 입력 · 알림 창 (공통 엔진 · bang · white 같이)
   브라우저 기본 창(alert · confirm · prompt) 대신 가운데 카드. 새 코드도 기본 창 쓰지 말고 이것만:
     if (!await bangAsk.yes('지울까요?\n되살릴 수 없어요')) return;        // confirm → true / false (첫 줄 = 제목)
     bangAsk.say('저장하지 못했어요: …');                                   // alert (기다릴 필요 없음 · 창이 떠 있으면 그다음에)
     var t = await bangAsk.get('링크 주소', '', { ph: 'https://…' });        // prompt → 글 / 취소 null
     await bangAsk.ask({ title, msg, fields: [{label, value, ph, hint, area, raw}], choices, extra, ok, no, danger, must })   // 케덕 kit.js ask 가 이것
   must = 바깥 톡 · Esc 로 안 닫힘 (꼭 골라야 하는 것)
   shell.js 가 맨 먼저 부름 · kit.js 도 부름 · 따로 떠 있는 것(vault · ghdb · bgm)은 import 로 (한 번만 돎)
   ========================================================================== */
(function () {
    if (window.bangAsk) return;
    var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
    var isDark = function () { var h = document.documentElement, b = document.body; return h.getAttribute('data-theme') === 'dark' || h.classList.contains('theme-dark') || !!(b && b.classList.contains('theme-dark')); };

    var st = document.createElement('style');
    st.textContent = `
.cv-ask { position: fixed; inset: 0; z-index: 10000; display: flex; align-items: center; justify-content: center; padding: 20px; background: rgba(0,0,0,.18); -webkit-backdrop-filter: blur(6px); backdrop-filter: blur(6px); animation: cvAskIn .2s ease; }
.cv-ask.top { z-index: 2147482000; overscroll-behavior: contain; }   /* 화면 머리 · 글쓰기 · 사진 · 브금 창보다 위 (유리 알림보다는 아래) */
.cv-ask.out { animation: cvAskOut .18s ease forwards; pointer-events: none; }
.cv-ask.out .cv-askc { animation: cvAskDrop .18s ease forwards; }
@keyframes cvAskIn { from { opacity: 0; } }
@keyframes cvAskOut { to { opacity: 0; } }
@keyframes cvAskPop { from { opacity: 0; transform: scale(.94) translateY(6px); } }
@keyframes cvAskDrop { to { transform: scale(.97); } }
.cv-askc { width: min(320px, 100%); word-break: keep-all; max-height: calc(100vh - 40px); overflow: auto; box-sizing: border-box; padding: 15px 14px 11px; border-radius: 18px; background: rgba(255,255,255,.86); -webkit-backdrop-filter: blur(22px) saturate(1.6); backdrop-filter: blur(22px) saturate(1.6);
    box-shadow: 0 0 0 1px rgba(0,0,0,.06), 0 14px 40px rgba(0,0,0,.18); color: #111; font-size: 13px; text-align: left; animation: cvAskPop .26s cubic-bezier(.22,1,.36,1); }
.cv-askc > b { display: block; font-size: 13.5px; line-height: 1.45; margin: 0 2px 6px; overflow-wrap: anywhere; }
.cv-askc > p { margin: 0 2px 12px; white-space: pre-line; line-height: 1.5; color: #3a3a3c; font-size: 12.5px; overflow-wrap: anywhere; }
.cv-askc label { display: block; margin: 0 0 10px; }
.cv-askc label[hidden] { display: none; }
.cv-askc label span { display: block; font-size: 11px; color: #6b6b70; margin: 0 2px 4px; }
.cv-askc input, .cv-askc select { width: calc(100% / .8125); box-sizing: border-box; padding: 9px 12px; border: 0; border-radius: 13px; background: rgba(120,120,128,.12); color: inherit; font: inherit; font-size: 16px; outline: none; transform: scale(.8125); transform-origin: 0 0; margin-bottom: -7px; }   /* 16px 아래면 아이폰이 확대해서 · 보이는 크기만 13px */
.cv-askc select { -webkit-appearance: none; appearance: none; }
.cv-askc input:focus { box-shadow: 0 0 0 2px rgba(120,120,128,.35); }
.cv-askc textarea { display: block; width: 100%; box-sizing: border-box; padding: 9px 12px; border: 0; border-radius: 13px; background: rgba(120,120,128,.12); color: inherit; font: inherit; font-size: 13px; line-height: 1.55; outline: none; resize: none; -webkit-appearance: none; }
.cv-askc textarea:focus { box-shadow: 0 0 0 2px rgba(120,120,128,.35); }
.cv-askc small { display: block; font-size: 10.5px; color: #8e8e93; margin: 4px 2px 0; line-height: 1.4; }
.cv-askc label.bad span { color: #e5484d; }
.cv-askc label.bad input, .cv-askc label.bad select { box-shadow: 0 0 0 2px #e5484d; animation: cvAskShake .3s; }
@keyframes cvAskShake { 25% { translate: -4px 0; } 75% { translate: 4px 0; } }
.cv-askch { display: flex; flex-direction: column; gap: 6px; margin: 4px 0 8px; }
.cv-askch button { padding: 10px 12px; border: 0; border-radius: 10px; font: inherit; font-size: 13.5px; text-align: left; background: rgba(120,120,128,.12); color: inherit; cursor: pointer; }
.cv-askb { display: flex; gap: 6px; margin-top: 4px; }
.cv-askb button { flex: 1; padding: 8px 0; border: 0; border-radius: 11px; font: inherit; font-size: 13px; font-weight: 600; cursor: pointer; background: rgba(120,120,128,.14); color: #111; outline: none; }
.cv-askb .ok { background: #111; color: #fff; }
.cv-askb .ok.danger { background: #e5484d; }
.cv-askb button:active { transform: scale(.97); }
.cv-askb button:focus-visible, .cv-askch button:focus-visible { box-shadow: 0 0 0 2px rgba(120,120,128,.5); }
.cv-ask.dark .cv-askc { background: rgba(36,36,38,.88); color: #f4f4f5; box-shadow: 0 0 0 1px rgba(255,255,255,.08), 0 14px 40px rgba(0,0,0,.5); }
.cv-ask.dark .cv-askc > p { color: #d1d1d6; }
.cv-ask.dark .cv-askc select option { color: #111; }
.cv-ask.dark .cv-askb button { color: #f4f4f5; }
.cv-ask.dark .cv-askb .ok { background: #f4f4f5; color: #111; }
.cv-ask.dark .cv-askb .ok.danger { background: #e5484d; color: #fff; }
@media (prefers-reduced-motion: reduce) { .cv-ask, .cv-ask .cv-askc { animation-duration: .01s !important; } }`;
    document.head.appendChild(st);

    // 묻는 말에서 버튼 이름 (따로 안 주면)
    var VERB = { 지울: '지우기', 뺄: '빼기', 버릴: '버리기', 옮길: '옮기기', 닫을: '닫기', 끌: '끄기', 잠글: '잠그기', 가져올: '가져오기' };
    var EV = ['click', 'dblclick', 'contextmenu', 'pointerdown', 'pointerup', 'mousedown', 'mouseup', 'touchstart', 'touchmove', 'touchend', 'keyup', 'keypress'];

    function open(o) {
        var f = o.fields || [], m = /(지울|뺄|버릴|옮길|닫을|끌|잠글|가져올)까요/.exec((o.title || '') + '\n' + (o.msg || '')), danger = o.danger != null ? o.danger : !!m && /지울|뺄|버릴/.test(m[1]);
        var ok = o.ok || (m ? VERB[m[1]] : '확인'), back = document.activeElement;
        return new Promise(function (res) {
            var w = document.createElement('div'); w.className = 'cv-ask top' + (isDark() ? ' dark' : '');
            w.innerHTML = '<div class="cv-askc" role="' + (o.solo ? 'alertdialog' : 'dialog') + '" aria-modal="true" aria-label="' + esc(o.title || o.msg || '') + '">' + (o.title ? '<b>' + esc(o.title) + '</b>' : '') + (o.msg ? '<p>' + esc(o.msg) + '</p>' : '') +
                f.map(function (x) {
                    var raw = x.raw ? ' autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false"' : '';
                    return '<label>' + (x.label ? '<span>' + esc(x.label) + '</span>' : '') + (x.area ? '<textarea rows="' + x.area + '" placeholder="' + esc(x.ph || '') + '">' + esc(x.value || '') + '</textarea>' : '<input value="' + esc(x.value || '') + '" placeholder="' + esc(x.ph || '') + '"' + raw + '>') + (x.hint ? '<small>' + esc(x.hint) + '</small>' : '') + '</label>';
                }).join('') +
                (o.choices ? '<div class="cv-askch">' + o.choices.map(function (c) { return '<button type="button" data-ch="' + esc(c[0]) + '">' + esc(c[1]) + '</button>'; }).join('') + '</div>' : '') +   // 고르기: 누른 것의 값으로 끝
                '<div class="cv-askb">' + (o.solo ? '' : '<button type="button" class="no">' + esc(o.no || '취소') + '</button>') + (o.extra || []).map(function (c) { return '<button type="button" class="no" data-ch="' + esc(c[0]) + '">' + esc(c[1]) + '</button>'; }).join('') +
                (o.choices ? '' : '<button type="button" class="ok' + (danger ? ' danger' : '') + '">' + esc(ok) + '</button>') + '</div></div>';
            document.body.appendChild(w);
            var val = function () { return f.length ? [].map.call(w.querySelectorAll('input, textarea'), function (i) { return i.value; }) : true; };
            var over = false;
            var done = function (v) {
                if (over) return; over = true;
                window.removeEventListener('keydown', key, true); EV.forEach(function (t) { window.removeEventListener(t, keep, true); });
                w.classList.add('out'); setTimeout(function () { w.remove(); }, 180);
                if (back && back !== document.body && back.isConnected && /^(INPUT|TEXTAREA)$/.test(back.tagName)) try { back.focus({ preventScroll: true }); } catch (e) {}   // 쓰던 칸으로
                res(v);
            };
            // 기본 창처럼: 창이 떠 있는 동안 뒤 화면은 손짓 · 글쇠를 모름 (바깥 톡 = 닫히는 판들이 같이 안 닫히게)
            var downAt = null;
            var keep = function (e) {
                if (!e.target.nodeType || !w.contains(e.target)) return;
                e.stopPropagation();
                if (e.type === 'pointerdown') downAt = e.target;
                if (e.type === 'touchmove' && !e.target.closest('.cv-askc') && e.cancelable) e.preventDefault();
                if (e.type !== 'click') return;
                var c = e.target.closest('[data-ch]');
                if (c) done(c.dataset.ch); else if (e.target.closest('.no')) done(null); else if (e.target.closest('.ok')) done(val()); else if (e.target === w && (!downAt || downAt === w) && !o.must) done(null);   // 글자 긁다가 밖에서 놓은 건 닫기 아님
            };
            var key = function (e) {
                e.stopPropagation();
                var bt = e.target.nodeType && w.contains(e.target) && e.target.closest('button');
                if (e.key === 'Escape') { e.preventDefault(); if (!o.must) done(null); }
                else if (e.key === 'Enter' && e.repeat) e.preventDefault();   // 꾹 누른 엔터로 저절로 넘어가지 않게
                else if (e.key === 'Enter' && !e.isComposing && !bt && !o.choices && e.target.tagName !== 'TEXTAREA') { e.preventDefault(); done(val()); }
                else if (e.key === 'Tab') {   // 창 안에서만
                    var L = [].slice.call(w.querySelectorAll('input, textarea, select, button')), i = L.indexOf(document.activeElement), n = L[(i + (e.shiftKey ? -1 : 1) + L.length) % L.length];
                    e.preventDefault(); if (n) n.focus();
                }
            };
            window.addEventListener('keydown', key, true); EV.forEach(function (t) { window.addEventListener(t, keep, { capture: true, passive: false }); });
            var first = w.querySelector('input, textarea');
            if (first) setTimeout(function () { if (over) return; first.focus(); if (first.select && first.tagName === 'INPUT') first.select(); }, 60);
            else { if (back && back.blur && back !== document.body) back.blur(); var b = w.querySelector('.ok') || w.querySelector('button'); if (b) b.focus({ preventScroll: true }); }
        });
    }

    var busy = function () { return document.querySelector('.cv-ask:not(.out)'); }, line = Promise.resolve(), wait = [];
    // 떠 있는 창이 닫힌 다음에 차례로 (알림 · 꼭 골라야 하는 것은 놓치지 않게)
    function next(o) {
        return line = line.catch(function () {}).then(function () {
            return new Promise(function (go) { (function look() { if (busy()) setTimeout(look, 120); else go(); })(); });
        }).then(function () { return open(o); });
    }
    function ask(o, msg) {
        if (typeof o === 'string') o = { msg: o };
        if (msg) o = Object.assign({}, o, { msg: msg });
        if (o.must) return next(o);
        if (busy()) return Promise.resolve(null);   // 여러 번 눌러도 창 하나
        return open(o);
    }
    // 첫 줄은 제목 · 나머지는 설명
    function split(t) { t = String(t == null ? '' : t); var i = t.indexOf('\n'); return i < 0 ? { msg: t } : { title: t.slice(0, i), msg: t.slice(i + 1).trim() }; }
    window.bangAsk = {
        ask: ask, isDark: isDark,
        yes: function (t, o) { return ask(Object.assign(split(t), o)).then(function (v) { return v === true; }); },
        say: function (t, o) {
            t = String(t && t.message || t); if (wait.indexOf(t) >= 0) return Promise.resolve();   // 같은 알림은 한 번
            wait.push(t);
            return next(Object.assign(split(t), { solo: true, danger: false, ok: '확인' }, o)).then(function () { wait.splice(wait.indexOf(t), 1); });
        },
        get: function (t, v, o) { var s = split(t); if (!s.title) s = { title: s.msg }; return ask(Object.assign(s, { fields: [Object.assign({ value: v || '' }, o)] }, o && o.ok ? { ok: o.ok } : null)).then(function (r) { return r ? r[0] : null; }); }
    };
})();
