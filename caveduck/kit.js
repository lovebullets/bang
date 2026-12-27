/* 케덕 엔진 공통 조각 — caveduck.js(케덕 백업 · 글 · MAIN · white 케덕 백업)와 white Log 툴바가 같이 씀
   여기 하나 고치면 다 같이 바뀜: 확인 창(ask) · 줄 메뉴(rowHtml · ICB) · 드래그 바 버튼(B) · 되돌리기/다시(makeHist · undoBar) · 먼저 보이고 뒤에서 저장(later) · 형광펜 모음(hlBox) · 보기 설정 카드(viewCard) · 글꼴
   모양은 caveduck.css (.cv-ask · .cv-row · .cv-ab · .cv-sb · #cv-undo · .cv-hls · .cv-pills · .cv-hlx) */
import '../ask.js?v=1';
import { esc } from './common.js?v=2';

export const IC_UNDO = '<svg viewBox="0 0 24 24"><path d="M9 7L5 11l4 4"/><path d="M5 11h9a5 5 0 0 1 0 10h-2"/></svg>';
export const IC_REDO = '<svg viewBox="0 0 24 24"><path d="M15 7l4 4-4 4"/><path d="M19 11h-9a5 5 0 0 0 0 10h2"/></svg>';
export const KSVG = {
    go: '<svg viewBox="0 0 24 24"><path d="M5 12h13M13 7l5 5-5 5"/></svg>',
    swap: '<svg viewBox="0 0 24 24"><path d="M7 7h11l-3-3M17 17H6l3 3"/></svg>',
    trash: '<svg viewBox="0 0 24 24"><path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 12.5h9l1-12.5M10.2 10.5v6M13.8 10.5v6"/></svg>',
    copy: '<svg viewBox="0 0 24 24"><rect x="8.5" y="8.5" width="11" height="11" rx="2"/><path d="M15.5 8.5V6a1.5 1.5 0 0 0-1.5-1.5H6A1.5 1.5 0 0 0 4.5 6v8A1.5 1.5 0 0 0 6 15.5h2.5"/></svg>'
};
export const isDark = () => window.bangAsk.isDark();

// 드래그 바 · 꾸미기 툴바 버튼 (a: 'act' 바로 저장 · 's' 꾸미기)
export const B = (a, k, lbl, cls, extra) => `<button type="button" data-${a}="${k}"${cls ? ` class="${cls}"` : ''}${extra || ''}>${lbl}</button>`;
/* ---------------- 툴바 (공통 · 하나뿐) ----------------
   ✎ 동그라미 → 메뉴 → 드래그 바 · 꾸미기 바 — 케덕 백업 · MAIN · 글 본문(caveduck.js) · 러브로그(luvlog/admin.js) 가 같이 씀 → 여기 하나 고치면 다 바뀜
   새 화면에 툴바가 필요하면 이걸 부를 것 (따로 만들지 말고 · white 글 카테고리 알약 .emb-tb 를 가져다 쓰지도 말 것)
   - penHtml(메뉴 [[키, 제목, 설명]…], 바 옵션) = 통째로 (.cv 안에 넣음 · id cv-fab · cv-fabx · cv-pop · cv-menu · cv-sb) · menuHtml = 메뉴만
   - 바 옵션: turn(턴 글: 줄 종류 · 따옴표 · 하트) · clip(기억 상자) · mem(시온 기억) · more(드래그 바 뒤에 더) · hint(꾸미기 안내)
   - 버튼 값: data-act = 바로 저장 · data-s = 꾸미기 (✓ 로 저장) · data-col = 꾹 누르면 색 바꾸기 */
export const IC_Q = '<svg class="q" viewBox="0 0 24 24"><path d="M10 6H6a2 2 0 0 0-2 2v5h4v.5A3.5 3.5 0 0 1 4.5 17v2A5.5 5.5 0 0 0 10 13.5V6zM20 6h-4a2 2 0 0 0-2 2v5h4v.5a3.5 3.5 0 0 1-3.5 3.5v2a5.5 5.5 0 0 0 5.5-5.5V6z"/></svg>';
export const menuHtml = m => m.map(([k, t, s]) => `<button type="button" data-mode="${k}"><b>${t}</b><span>${s}</span></button>`).join('');
export const penHtml = (m, o) => { const h = barsHtml(o); return `<button class="cv-fabx" id="cv-fabx" type="button" aria-label="고치기 취소" hidden><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
    <button class="cv-fab" id="cv-fab" type="button" aria-label="고치기" hidden><svg class="pen" viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/></svg><svg class="ok" viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></button>
    <div class="cv-sb cv-pop" id="cv-pop" hidden>${h.pop}</div><div class="cv-menu" id="cv-menu" hidden>${menuHtml(m)}</div><div class="cv-sb" id="cv-sb" hidden>${h.sb}</div>`; };
// 드래그 바의 글자 서식 (케덕 · 글 · 러브로그 · Log 다 같이): 누르면 바로 저장 · fb fi fu fs = 굵게 기울임 밑줄 취소선 · erase = 고른 곳의 서식 · 색 · 형광 지우기
export const fmtBtns = () => [['b', '<b>B</b>', '굵게'], ['i', '<em>I</em>', '기울임'], ['u', '<u>U</u>', '밑줄'], ['s', '<s>S</s>', '취소선']].map(x => B('act', 'f' + x[0], x[1], '', ` aria-label="${x[2]}"`)).join('');
// 바 모양 = 유리 알약 묶음 (모양은 caveduck.css .cv-g · 진짜 유리는 glassBar) · G(버튼들) = 한 묶음 · 아이콘만, 이름은 aria-label
const V = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
export const IC_HL = V('<path d="M14.5 4.5l5 5-7.5 7.5H7v-5z"/><path class="hu" d="M5 20.5h14"/>');
export const IC_ERASE = V('<path d="M9 19h10M5.5 14.500l8-8a1.500 1.500 0 0 1 2 0l3 3a1.500 1.500 0 0 1 0 2L12 18.500H9.500z"/><path d="M10 10l5 5"/>');
const IC_BOX = V('<path d="M4 8h16v11H4zM4 8l2-3h12l2 3M9.500 12h5"/>'), IC_EX = V('<path d="M4 5h16v11H11l-4 3.500V16H4z"/><path d="M8 9h8M8 12h5"/>');
const IC_QX = IC_Q.replace('</svg>', '<path class="x" d="M3.500 20.500l17-17"/></svg>');
export const G = (x, cls) => `<span class="cv-g${cls ? ' ' + cls : ''}">${x}</span>`;
export const eraseBtn = a => B(a || 'act', a === 's' ? 'clear' : 'erase', IC_ERASE, '', ' aria-label="지우개"');
export const hlBtn = (a, k, name, cls, col) => B(a, k, IC_HL, cls, ` data-col="${col}" aria-label="${esc(name)} 형광"`);
export function barsHtml(o) {
    o = o || {}; const N = o.names || ['민트', '핑크'], MP = o.names || ['M', 'P'], tx = n => n.length > 1 ? ' tx' : '';   // names = 두 색 이름 (러브로그 하비에르: 하비 · 이네스)
    // a: 'act' (드래그 바 · 바로 저장) / 's' (꾸미기 · ✓ 로 저장) · pre: 키 앞에 붙는 글자 (l = 이 줄 · t = 이 턴 대사 전부)
    const undo = a => G(B(a, a === 's' ? 'undo' : 'pundo', IC_UNDO, '', ' aria-label="되돌리기"') + B(a, a === 's' ? 'redo' : 'predo', IC_REDO, '', ' aria-label="다시하기"'));
    const sf = pre => [['b', '<b>B</b>', '굵게'], ['i', '<em>I</em>', '기울임'], ['u', '<u>U</u>', '밑줄'], ['s', '<s>S</s>', '취소선']].map(x => B('s', pre + x[0], x[1], '', ` aria-label="${x[2]}"`)).join('');
    const mp = (a, m, p) => B(a, m, MP[0], 'mi' + tx(MP[0]), ` data-col="m" aria-label="${esc(N[0])} 글자"`) + B(a, p, MP[1], 'pk' + tx(MP[1]), ` data-col="p" aria-label="${esc(N[1])} 글자"`);
    const hl = (a, pre) => hlBtn(a, pre + 'm', N[0], 'mi', 'hm') + hlBtn(a, pre + 'p', N[1], 'pk', 'hp');
    const T = (k, t, cls) => B('s', k, t, 'tx' + (cls ? ' ' + cls : '')), BR = '<b class="cv-br"></b>', L = t => `<span class="cv-sbt">${t}</span>`;
    const q = B('act', 'tplain', IC_Q, 'plc plq', ' aria-label="따옴표 없어도 대사"') + B('act', 'tplainx', IC_QX, 'plc plq', ' aria-label="대사 따옴표 빼기"');
    const pop = (o.mem ? `<div class="cv-sbr" data-ctx="mem">${G(B('act', 'selmem', '고른 글 시온 기억에 넣기', 'tx'))}</div>` : '') +
        `<div class="cv-sbr" data-ctx="turn">${undo('act')}${G(fmtBtns())}${G(eraseBtn())}${BR}${G(mp('act', 'pm', 'pp') + hl('act', 'hl'))}` +
        (o.clip ? G(B('act', 'clip', IC_BOX, '', ' data-v="mem" aria-label="기억 상자"') + B('act', 'clip', IC_EX, '', ' data-v="ex" aria-label="대사 예시"'), 'clp') : '') +
        (o.turn ? G(q + B('act', 'theart', '♥', 'hh', ' aria-label="이 턴 하트"')) : o.more ? G(o.more) : '') + '</div>';
    const sb = `<div class="cv-sbr" data-for="none">${undo('s')}${G(`<span>${o.hint || '글을 드래그하거나 줄을 눌러요 · M P · 형광은 꾹 누르면 색 바꾸기'}</span>`)}</div>
        <div class="cv-sbr" data-for="sel">${undo('s')}${G(sf(''))}${G(eraseBtn('s'))}${BR}
            ${G(mp('s', 'm', 'p') + B('s', 'hl', '<span class="cv-hb">가</span>', 'hlb', ' data-col="hl" aria-label="형광"') + hl('s', 'hl'))}
            ${G(`<label class="cv-col" aria-label="글자 색"><span class="a">A</span><input type="color" data-s="fg" value="#d04978"></label><label class="cv-col" aria-label="배경 색"><span class="bgc"></span><input type="color" data-s="bg" value="#fff3a8"></label>`)}
            ${o.clip ? G(B('s', 'clipmem', IC_BOX, '', ' aria-label="기억 상자"') + B('s', 'clipex', IC_EX, '', ' aria-label="대사 예시"'), 'clp') : ''}
        </div>
${o.turn ? `<div class="cv-sbr" data-for="line">${undo('s')}${G(T('nar', '나레') + T('mint', '민트', 'mi') + T('pink', '핑크', 'pk') + T('mob', '모브') + T('talk', '대사') + T('msg', '메시지') + T('plain', '보통'))}
            ${BR}${G(L('이 줄') + sf('l') + mp('s', 'lm', 'lp') + hl('s', 'hl'))}${G(B('s', 'del', KSVG.trash, 'del', ' aria-label="이 줄 지우기"'))}
            ${BR}${G(L('이 턴 대사 전부') + T('allmint', '민트로', 'mi') + T('allpink', '핑크로', 'pk'))}${G(q)}${G(sf('t') + mp('s', 'tm', 'tp') + hl('s', 'thl'))}
        </div>` : ''}`;
    return { pop, sb };
}
/* 진짜 유리 (vendor/liquid-glass · MIT): 바가 처음 뜰 때 엔진을 받아서 보이는 묶음(.cv-g)만 유리로 · 못 받거나 WebGL2 가 없으면 css 알약 그대로
   바를 만들고 한 번 glassBar(바) — 숨기고 보이기 · 안을 새로 그리기는 알아서 따라감 · 컴퓨터에서는 유리 대신 드래그한 글 옆으로 (nearBar) */
let GL = null, THEME = '', THT = 0; const BARS = new Set();
// 컴퓨터(마우스)에서는 유리를 안 켬: 엔진이 셰이더를 만드는 동안 그래픽카드가 잡혀서 드래그할 때마다 컴퓨터째 몇 분 멈췄음 → css 알약 (다시 켜지 말 것)
const PC = matchMedia('(hover: hover) and (pointer: fine)').matches;
const SLOW = 'cv_glass_slow', slow = () => { if (PC) return true; try { return Date.now() - (+localStorage.getItem(SLOW) || 0) < 12096e5; } catch (e) { return false; } };
let wt = 0;   // 유리가 뜬 채로 스크롤이 버벅이는 기기 → 그 자리에서 css 알약으로 (2주 뒤 다시 해 봄)
function watchSlow(L) {
    if (wt) return; wt = 1; let busy = false;
    addEventListener('scroll', () => {
        if (busy || slow() || !document.querySelector('.cv-g[data-glass-ready]')) return; busy = true; const T = []; let last = 0, end = 0;
        const f = t => { if (last) T.push(t - last); last = t; if (T.length < 14 && t - (end = end || t) < 1500) return requestAnimationFrame(f);
            busy = false; T.sort((a, b) => a - b); if (T.length > 6 && T[T.length >> 1] > 30 && document.visibilityState === 'visible') { try { localStorage.setItem(SLOW, Date.now()); } catch (e) {} L.sweep(true); } };
        requestAnimationFrame(f);
    }, { capture: true, passive: true });
}
const glassLib = () => GL || (GL = import(new URL('../vendor/liquid-glass/glass4.js?v=1', import.meta.url).href).catch(() => { setTimeout(() => { GL = null; }, 3e4); return null; }));
/* 컴퓨터: 드래그한 글 바로 위(자리가 없으면 아래)에 뜨는 바 — 고른 글은 안 가림 · 휴대폰은 화면 아래 그대로 (기기 복사 메뉴와 안 겹치게)
   따라다니는 바 = 드래그 바(.cv-pop) · 꾸미기 바에 서식 버튼이 보일 때 (안내 · 옮기기 줄은 아래 그대로) · 자리 = translate 만 · 떠 있으면 .cv-near (✎ 버튼 등을 안 밀어 올림)
   위아래 다 자리가 없으면(길게 고름) 글 옆 빈 곳 → 거기도 없으면 화면 아래 · 마우스를 누르고 끄는 동안은 숨김 · 러브로그 html 글(iframe) 안 드래그도 */
const NEAR = new Set(), DOCS = new WeakSet(); let held = false, selDoc = null, nq = 0;
const nearSoon = () => { if (!nq) nq = requestAnimationFrame(() => { nq = 0; NEAR.forEach(f => f()); }); };
const frames = () => [...document.querySelectorAll('iframe')].map(f => { try { return f.contentDocument; } catch (e) { return null; } }).filter(Boolean);
function nearDoc(d) {
    if (!d || DOCS.has(d)) return; DOCS.add(d);
    d.addEventListener('pointerdown', e => { if (e.button || (e.target.closest && e.target.closest('.cv-sb'))) return; held = true; NEAR.forEach(f => f()); }, true);
    ['pointerup', 'pointercancel'].forEach(n => d.addEventListener(n, () => { if (held) { held = false; nearSoon(); } }, true));
    d.addEventListener('selectionchange', () => { const s = d.getSelection(); if (s && !s.isCollapsed) selDoc = d; nearSoon(); });
    d.addEventListener('scroll', nearSoon, { capture: true, passive: true });
}
function nearRects(el) {   // 고른 글이 차지한 칸들 (화면 기준)
    for (const d of new Set([selDoc, document, ...frames()])) {
        const s = d && d.defaultView && d.getSelection(); if (!s || !s.rangeCount || s.isCollapsed || !s.toString().trim()) continue;
        const f = d.defaultView.frameElement, o = d !== document && f ? f.getBoundingClientRect() : { left: 0, top: 0 };
        const l = [...s.getRangeAt(0).getClientRects()].filter(r => r.width > 1 && r.height > 1).map(r => ({ l: r.left + o.left, r: r.right + o.left, t: r.top + o.top, b: r.bottom + o.top }));
        if (l.length) return l;
    }
    const ln = el.querySelector('[data-for="line"]:not([hidden])') && document.querySelector('.cv-x .on-l'), r = ln && ln.getBoundingClientRect();   // 꾸미기: 누른 줄
    return r && r.height ? [{ l: r.left, r: r.right, t: r.top, b: r.bottom }] : null;
}
function nearBar(el) {
    if (!el || el.cvNear || !window.MutationObserver) return; el.cvNear = 1; let tx = 0, ty = 0;
    const move = (x, y) => { tx = x; ty = y; el.style.translate = x || y ? `${x}px ${y}px` : ''; };
    const box = () => {   // 보이는 묶음 전체 자리 (offset = 뜨는 움직임에 안 흔들림)
        const g = [...el.querySelectorAll('.cv-g')].filter(x => x.offsetWidth), r = el.getBoundingClientRect(), a = g.map(x => x.offsetLeft), b = g.map(x => x.offsetTop); if (!g.length) return null;
        const l = Math.min(...a), t = Math.min(...b); return { x: r.left - tx + l, y: r.top - ty + t, w: Math.max(...g.map((x, i) => a[i] + x.offsetWidth)) - l, h: Math.max(...g.map((x, i) => b[i] + x.offsetHeight)) - t };
    };
    const home = () => { el.classList.remove('cv-near'); el.style.width = el.style.right = el.style.visibility = ''; move(0, 0); };
    const place = () => {
        if (!el.isConnected) return void NEAR.delete(place);
        if (el.hidden) return;
        const pop = el.classList.contains('cv-pop'), fmt = [...el.querySelectorAll('[data-act="fb"], [data-s="b"], [data-s="lb"]')].some(b => b.offsetWidth);
        if (!pop && !fmt) return home();
        const R = nearRects(el); if (!R) { if (pop) { el.classList.add('cv-near'); el.style.visibility = 'hidden'; } else home(); return; }
        el.classList.add('cv-near'); el.style.width = el.style.right = '';
        const W = innerWidth, H = document.documentElement.clientHeight || innerHeight, T = Math.min(...R.map(r => r.t)), B = Math.max(...R.map(r => r.b));
        el.style.visibility = held || B < 0 || T > H ? 'hidden' : ''; if (el.style.visibility) return;
        let b = box(); if (!b) return; const fit = (v, n, max) => Math.max(8, Math.min(v, max - n - 8)), to = (x, y) => move(Math.round(x - b.x), Math.round(y - b.y));
        const mid = l => (Math.min(...l.map(r => r.l)) + Math.max(...l.map(r => r.r))) / 2;
        if (T - b.h - 10 >= 6) return to(fit(mid(R.filter(r => r.t < T + 6)) - b.w / 2, b.w, W), T - b.h - 10);
        if (B + b.h + 10 <= H - 6) return to(fit(mid(R.filter(r => r.b > B - 6)) - b.w / 2, b.w, W), B + 10);
        const v = R.filter(r => r.b > 0 && r.t < H), L = Math.min(...v.map(r => r.l)), Rt = Math.max(...v.map(r => r.r)), side = Math.max(W - Rt, L) - 20; if (side < 150) return home();
        el.style.right = 'auto'; el.style.width = Math.min(side, 340) + 'px'; b = box();
        to(W - Rt >= L ? Rt + 10 : L - 10 - b.w, fit(Math.min(B, H) - b.h, b.h, H));
    };
    NEAR.add(place); nearDoc(document); frames().forEach(nearDoc);
    if (!nearBar.on) { nearBar.on = 1; addEventListener('resize', nearSoon); document.addEventListener('mouseover', e => { if (e.target.nodeName === 'IFRAME') frames().forEach(nearDoc); }, true); }
    new MutationObserver(place).observe(el, { subtree: true, childList: true, attributes: true, attributeFilter: ['hidden'] });
}
export function glassBar(el) {
    if (PC) return nearBar(el);
    if (!el || el.cvGlass || !window.ResizeObserver) return; el.cvGlass = 1;
    const go = () => {
        if (!el.isConnected) { BARS.delete(go); if (GL) GL.then(L => L && L.sweep()); return; }
        if (el.offsetHeight && !slow()) glassLib().then(L => { if (!L || !L.ok || slow()) return; watchSlow(L); L.sweep(); el.querySelectorAll('.cv-g').forEach(g => { if (g.offsetWidth) L.mount(g); }); });
    };
    new ResizeObserver(go).observe(el);
    BARS.add(go); if (!THEME) {   // 밝게 ↔ 어둡게: 떼었다가 새로 붙임 (떠 있는 채로 두면 예전 밝기로 남음)
        const dk = () => { const h = document.documentElement; return h.dataset.theme + '/' + /(^| )(theme-)?dark( |$)/.test(h.className); }; THEME = dk();
        new MutationObserver(() => { const d = dk(); if (d === THEME) return; THEME = d; if (GL) GL.then(L => { if (!L) return; L.sweep(true); clearTimeout(THT); THT = setTimeout(() => BARS.forEach(f => f()), 450); }); }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'class'] });
    }
    new MutationObserver(m => { if (m.some(x => x.type === 'attributes' || [...x.addedNodes].some(n => n.nodeType === 1 && n.nodeName !== 'CANVAS'))) go(); }).observe(el, { subtree: true, childList: true, attributes: true, attributeFilter: ['hidden'] });
}
// 줄 (누르면 아래 메뉴 열림) · 메뉴 버튼
export const ICB = (act, v, svg, lbl, cls) => `<button class="cv-ab${cls ? ' ' + cls : ''}" data-act="${act}" data-v="${esc(v)}">${svg}<span>${lbl}</span></button>`;
export const rowHtml = (id, body, menu, badge, open) => `<div class="cv-row${open ? ' open' : ''}" data-row="${esc(id)}"><div class="cv-rb">${body}${badge || ''}</div><div class="cv-rm">${menu}</div></div>`;
// 줄 누르기 → 그 줄 메뉴만 열기 (다시 누르면 닫힘) · 누른 줄이면 { id, on } (on = 열림) · 아니면 null
export function rowTap(scope, e) {
    const row = e.target.closest('[data-row]'); if (!row || e.target.closest('[data-act], p.ed')) return null;
    const on = !row.classList.contains('open');
    scope.querySelectorAll('.cv-row.open').forEach(r => r.classList.remove('open'));
    if (on) row.classList.add('open');
    return { id: row.dataset.row, on };
}

// 예쁜 확인 · 입력 창 (기본 confirm/prompt 대신 · fields[].area = 여러 줄 칸 줄 수 · extra [[값, 글자]] = 옆 버튼 → 그 값) → 확인 true / 입력칸 있으면 [값…] · 취소 null
export const ask = (o, msg) => window.bangAsk.ask(o, msg);   // 공통 엔진 ask.js (모양 · 글쇠 · 차례 전부 거기)

// 되돌리기 · 다시하기 (바로 저장되는 것들: 반대로 한 번 더 저장) · o.note(글) · o.toast(이름표)
// H.on = [함수] 바뀔 때마다 부름 (사이드바 되돌리기 undo.js attach) · rec(…, quiet) = 아래 줄 안 띄움
export function makeHist(o) {
    const H = { back: [], fwd: [], on: [] };
    const tell = () => H.on.forEach(f => { try { f(); } catch (e) {} });
    H.rec = (label, undo, redo, quiet) => { H.back.push({ label, undo, redo, t: Date.now() }); if (H.back.length > 30) H.back.shift(); H.fwd = []; if (!quiet) o.toast(label); tell(); };
    H.step = async (dir, quiet) => {
        const from = dir ? H.fwd : H.back, to = dir ? H.back : H.fwd, h = from.pop();
        if (!h) return o.note(dir ? '다시 할 게 없어요' : '되돌릴 게 없어요');
        try { await (dir ? h.redo : h.undo)(); } catch (e) { from.push(h); throw e; }
        h.ut = Date.now(); if (dir) h.t = h.ut;
        to.push(h); if (!quiet) { o.note((dir ? '다시 했어요 · ' : '되돌렸어요 · ') + h.label); o.toast((dir ? '다시 했어요 · ' : '되돌렸어요 · ') + h.label); } tell();
    };
    return H;
}
// 아래 유리 줄: 방금 한 것 · [되돌리기] [다시하기] → 8초 뒤 사라짐 — 버튼은 data-act="pundo" · "predo" · ✕ = 아예 닫기
export function undoBar(host, H, label) {
    if (!host || !host.isConnected) return;
    let u = host.querySelector('#cv-undo'); if (!u) { u = document.createElement('div'); u.id = 'cv-undo'; host.appendChild(u); }
    const b = H.back[H.back.length - 1], f = H.fwd[H.fwd.length - 1];
    u.classList.toggle('dark', isDark());
    u.innerHTML = `<span>${esc(label)}</span><button type="button" data-act="pundo"${b ? '' : ' disabled'} title="되돌리기${b ? ' · ' + esc(b.label) : ''}">${IC_UNDO}<em>되돌리기</em></button><button type="button" data-act="predo"${f ? '' : ' disabled'} title="다시하기${f ? ' · ' + esc(f.label) : ''}">${IC_REDO}<em>다시하기</em></button><button type="button" class="x" data-act="undo-x" aria-label="닫기">✕</button>`;
    u.hidden = false; clearTimeout(undoBar.t);
    undoBar.t = setTimeout(() => { u.hidden = true; }, 8000);   // 8초 뒤 사라짐 (되돌리기는 찾기 칸 밑 줄 · 사이드바에)
}

/* 먼저 보이고 뒤에서 저장: 화면을 바꾼 다음 later(저장하는 함수) → 위에 유리 알약 '저장 중…' → ✓ '저장했어요' (다른 버튼은 안 막힘)
   실패하면 화면은 그대로 두고 '저장 못 했어요 · 다시' (누르면 못 한 것만 차례로 다시) · o.done(결과, 다 끝났는지) */
const SV = { n: 0, bad: [], err: '', el: null, t: 0 };
const run1 = x => Promise.resolve().then(x.job).then(r => { SV.n--; try { if (x.o.done) x.o.done(r, !SV.n && !SV.bad.length); } catch (e) { console.warn(e); } savePill(); return r; },
    e => { SV.n--; SV.err = (e && e.message) || String(e); SV.bad.push(x); savePill(); });
export function later(job, o) { SV.n++; savePill(); return run1({ job, o: o || {} }); }
export const saving = () => SV.n > 0;
function savePill() {
    clearTimeout(SV.t);
    let el = SV.el;
    if (!el || !el.isConnected) {
        el = SV.el = document.createElement('div'); el.setAttribute('role', 'status'); document.body.appendChild(el);
        el.addEventListener('click', e => { if (e.target.closest('button')) { const xs = SV.bad.splice(0); SV.n += xs.length; savePill(); xs.forEach(run1); } });
    }
    el.className = 'cv-load cv-soft' + (isDark() ? ' dark' : '') + (SV.n ? '' : SV.bad.length ? ' bad' : ' ok');
    el.innerHTML = SV.n ? '<i></i><span>저장 중…</span>' : SV.bad.length ? `<span>저장 못 했어요 · ${esc(SV.err)}</span><button type="button">다시</button>` : '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg><span>저장했어요</span>';
    if (!SV.n && !SV.bad.length) SV.t = setTimeout(() => { el.classList.add('out'); SV.t = setTimeout(() => el.remove(), 260); }, 1100);
}
window.addEventListener('beforeunload', e => { if (SV.n || SV.bad.length) { e.preventDefault(); e.returnValue = ''; } });

// 형광펜 모음 상자: 전체 · 민트 · 핑크 + 줄 (누르면 [가기] [색 바꾸기] [삭제]) — 줄 메뉴 data-act: hl-go · hl-swap · hl-del · 거르기 hlf
// o = { all:[{id,c:'m'|'p',vis|text,…}], f:'' | 'm' | 'p', open, rowOpen, sub(h) → 줄 아래 작은 글, hint, empty, go:'턴으로' }
//   (모아 보기 mark-all.js 만: heart = 하트 칸(c 'h') · title '' = 제목 없이(화면 머리에 있을 때) · srcs [[값, 이름, 수]] + src = 위에 어디 것인지 칸 · max = 처음 몇 줄 + 더 보기 · go 는 줄마다 다르면 함수)
export function hlBox(o) {
    const N = o.names || ['민트', '핑크'], all = (o.all || []).slice().sort((a, b) => (b.at || '') < (a.at || '') ? -1 : 1);
    const f = o.f || '', hs = f ? all.filter(h => h.c === f) : all, n = c => all.filter(h => h.c === c).length, show = o.max ? hs.slice(0, o.max) : hs;
    const cut = (s, k) => { s = String(s || '').replace(/\s+/g, ' ').trim(); return s.length > k ? s.slice(0, k) + '…' : s; };
    const pill = (act, v, on, t, c) => `<button class="${on ? 'on' : ''}${c ? ' ' + c : ''}" data-act="${act}" data-v="${esc(v)}">${esc(t)}</button>`, go = h => typeof o.go === 'function' ? o.go(h) : o.go || '턴으로';
    return `<details class="cv-box cv-hls"${o.open ? ' open' : ''}><summary>${o.title === '' ? '' : '형광펜 '}<span class="cv-hint">${o.title === '' ? '' : '· '}${esc(o.hint || '턴 글을 드래그해서 칠한 좋았던 부분')}</span></summary>
        ${o.srcs ? `<div class="cv-pills">${pill('hls', '', !o.src, '전체 ' + o.allN)}${o.srcs.map(x => pill('hls', x[0], o.src === x[0], x[1] + ' ' + x[2])).join('')}</div>` : ''}
        <div class="cv-pills">${pill('hlf', '', !f, o.srcs ? '모든 색' : '전체 ' + all.length)}${pill('hlf', 'm', f === 'm', N[0] + ' ' + n('m'), 'mi')}${pill('hlf', 'p', f === 'p', N[1] + ' ' + n('p'), 'pk')}${o.heart ? pill('hlf', 'h', f === 'h', '♥ 하트 ' + n('h'), 'pk') : ''}</div>
        ${show.length ? show.map(h => rowHtml('hl:' + h.id, `<p>${h.c === 'h' ? `<i class="cv-hh">♥</i> <span class="cv-hlx">${esc(cut(h.vis || h.text, 140))}</span>` : `<span class="cv-hlx ${h.c === 'p' ? 'hp' : 'hm'}">${esc(cut(h.vis || h.text, 140))}</span>`}${o.sub ? `<br><small>${o.sub(h)}</small>` : ''}</p>`,
            ICB('hl-go', h.id, KSVG.go, go(h)) + (h.c === 'h' ? '' : ICB('hl-swap', h.id, KSVG.swap, (h.c === 'p' ? N[0] : N[1]) + (o.names ? ' 색으로' : '로'))) + ICB('hl-del', h.id, KSVG.trash, h.c === 'h' ? '하트 빼기' : '삭제', 'del'), '', o.rowOpen === 'hl:' + h.id)).join('') : `<p class="cv-hint">${esc(o.empty || '방에 들어가서 글을 꾹 눌러 드래그 → ' + N.join('/') + ' 형광')}</p>`}
        ${hs.length > show.length ? `<button type="button" class="cv-lk cv-more" data-act="hl-more">더 보기 · ${hs.length - show.length}개</button>` : ''}
    </details>`;
}

// 글꼴 (보기 설정 공통): 고르면 그때 글꼴 파일을 불러옴
export const FONTS = { sans: ['고딕', ''], serif: ['명조', "'Noto Serif KR', 'Nanum Myeongjo', serif"], gowun: ['고운바탕', "'Gowun Batang', serif"], dodum: ['고운돋움', "'Gowun Dodum', sans-serif"], ridi: ['리디바탕', "'RIDIBatang', serif"], maru: ['마루부리', "'MaruBuri', serif"] };
const FONT_CSS = { serif: 'https://fonts.googleapis.com/css2?family=Noto+Serif+KR:wght@400;600&display=swap', gowun: 'https://fonts.googleapis.com/css2?family=Gowun+Batang:wght@400;700&display=swap', dodum: 'https://fonts.googleapis.com/css2?family=Gowun+Dodum&display=swap', maru: 'https://hangeul.pstatic.net/hangeul_static/css/maru-buri.css' };
export function fontLoad(k) {
    if (k === 'ridi') { if (!document.getElementById('cv-font-ridi')) { const x = document.createElement('style'); x.id = 'cv-font-ridi'; x.textContent = "@font-face{font-family:'RIDIBatang';src:url('https://cdn.jsdelivr.net/gh/projectnoonnu/noonfonts_twelve@1.0/RIDIBatang.woff') format('woff');font-weight:normal;font-display:swap}"; document.head.appendChild(x); } return; }
    const u = FONT_CSS[k]; if (!u || document.querySelector(`link[data-cvf="${k}"]`)) return;
    const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = u; l.dataset.cvf = k; document.head.appendChild(l);
}
/* 보기 설정 카드 (케덕 보기 설정과 같은 모양 · 줄만 넘겨서 씀 — 영어 공부 툴바 등)
   o = { title, sub, v: 지금 값, def: 기본값, rows: [['h', 제목] · ['rng', 키, 이름, 최소, 최대, 간격, 단위] · ['seg', 키, 이름, [[값, 글자]…]] · ['sw', 키, 이름, [색…]] (첫 칸 = 기본) · ['hint', 글]], prev: 미리보기 HTML, prevCls, apply(미리보기 칸, 값), save(값) } — 저장 눌러야 반영 */
export function viewCard(o) {
    document.querySelectorAll('.cv-vw').forEach(x => x.remove());
    let v = Object.assign({}, o.v || {});
    const w = document.createElement('div'); w.className = 'cv-vw' + (isDark() ? ' dark' : '');
    const val = k => v[k] != null ? v[k] : o.def[k], num = (x, n) => (+n).toFixed(x[5] < .1 ? 2 : x[5] < 1 ? 1 : 0) + (x[6] || '');
    const row = x => x[0] === 'h' ? `<h4>${esc(x[1])}</h4>` : x[0] === 'hint' ? `<p class="cv-hint" style="margin:2px 2px 0;font-size:10.5px">${esc(x[1])}</p>`
        : x[0] === 'sw' ? `<div class="cv-vr"><span>${esc(x[2])}</span><div class="cv-vsw"><button type="button" class="cv-csw none${val(x[1]) ? '' : ' on'}" data-k="${x[1]}" data-v="" aria-label="기본"></button>${x[3].map(c => `<button type="button" class="cv-csw${String(val(x[1]) || '').toLowerCase() === c.toLowerCase() ? ' on' : ''}" data-k="${x[1]}" data-v="${c}" aria-label="${c}" style="background:${c}"></button>`).join('')}<label class="cv-csw add${val(x[1]) && !x[3].some(c => c.toLowerCase() === String(val(x[1])).toLowerCase()) ? ' on' : ''}"><input type="color" data-k="${x[1]}" value="${/^#[0-9a-f]{6}$/i.test(val(x[1]) || '') ? val(x[1]) : '#6b6b70'}"></label></div></div>`
        : x[0] === 'rng' ? `<label class="cv-vr"><span>${esc(x[2])}</span><input type="range" data-k="${x[1]}" min="${x[3]}" max="${x[4]}" step="${x[5]}" value="${val(x[1])}"><em data-o="${x[1]}">${num(x, val(x[1]))}</em></label>`
        : `<div class="cv-vr"><span>${esc(x[2])}</span><div class="cv-vseg">${x[3].map(([a, t]) => `<button type="button" data-k="${x[1]}" data-v="${esc(a)}"${String(val(x[1])) === String(a) ? ' class="on"' : ''}>${esc(t)}</button>`).join('')}</div></div>`;
    const prev = () => o.apply(w.querySelector('.cv-vprev'), v);
    const draw = () => {
        const y = (w.querySelector('.cv-vbody') || {}).scrollTop || 0;
        w.innerHTML = `<div class="cv-vwh"><b>${esc(o.title || '보기 설정')}</b><span>${esc(o.sub || '저장 눌러야 반영')}</span></div><div class="cv-vprev ${o.prevCls || ''}">${o.prev}</div><div class="cv-vbody">${o.rows.map(row).join('')}</div>` +
            '<div class="cv-csb"><button type="button" class="cancel">취소</button><button type="button" class="reset">기본으로</button><button type="button" class="ok">저장</button></div>';
        prev(); w.querySelector('.cv-vbody').scrollTop = y;
    };
    const shut = () => { w.classList.add('out'); setTimeout(() => w.remove(), 170); document.removeEventListener('pointerdown', away, true); };
    const away = e => { if (!w.contains(e.target)) shut(); };
    w.addEventListener('click', e => {
        const b = e.target.closest('button'); if (!b) return;
        if (b.dataset.k) { v[b.dataset.k] = b.dataset.v; return draw(); }
        if (b.matches('.reset')) { v = {}; return draw(); }
        if (b.matches('.ok')) { Object.keys(v).forEach(k => { if (v[k] === '' || v[k] == null || String(v[k]) === String(o.def[k])) delete v[k]; }); shut(); return o.save(v); }
        if (b.matches('.cancel')) shut();
    });
    w.addEventListener('input', e => { const k = e.target.dataset.k; if (!k) return; if (e.target.type === 'color') { v[k] = e.target.value; return prev(); } v[k] = +e.target.value; prev(); w.querySelector(`[data-o="${k}"]`).textContent = num(o.rows.find(x => x[1] === k && x[0] === 'rng'), v[k]); });
    draw(); document.body.appendChild(w);
    setTimeout(() => document.addEventListener('pointerdown', away, true), 0);
}
