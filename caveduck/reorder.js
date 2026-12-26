/* 꾹 눌러 순서 바꾸기 — 공통 조각 (세로로 쌓인 카드 목록이면 어디든)
   lift(카드, 목록 카드들, 누른 곳 y, { tap, done }) : 떠오름 → 끌면 다른 카드가 비켜 줌 → 놓으면 빈자리로 스르르 → done(새 차례 카드들)
     안 끌고 떼면 tap() (원래 있던 꾹 메뉴) · Esc · 전화 같은 끼어들기 = 제자리로
   모양 = caveduck.css '꾹 눌러 순서 바꾸기' · 손가락 스크롤 막기는 부르는 쪽 touchmove 에서 lifting() 으로 */
let now = null;
export const lifting = () => !!now;
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
function scroller(el) {
    for (let p = el.parentElement; p && p !== document.body && p !== document.documentElement; p = p.parentElement) if (p.scrollHeight > p.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(p).overflowY)) return p;
    return document.scrollingElement || document.documentElement;
}
export function lift(el, items, y0, o) {
    if (now) return;
    const a = items.indexOf(el), sc = scroller(el), page = sc === document.scrollingElement || sc === document.documentElement, s0 = sc.scrollTop;
    const R = items.map(x => { const r = x.getBoundingClientRect(); return { t: r.top, h: r.height }; }), n = items.length;
    const gap = n > 1 ? Math.max(0, R[1].t - R[0].t - R[0].h) : 0, step = R[a].h + gap, last = R[n - 1];
    const lo = R[0].t - R[a].t - 14, hi = last.t + last.h - R[a].t - R[a].h + 14;
    let y = y0, moved = false, k = a, raf = 0, dy = 0;
    now = el; el.classList.add('cv-lift'); items.forEach(x => { if (x !== el) x.classList.add('cv-slide'); });
    const place = () => {
        dy = Math.max(lo, Math.min(hi, y - y0 + sc.scrollTop - s0));
        el.style.transform = `translate3d(0,${dy}px,0)`;
        const top = R[a].t + dy, bot = top + R[a].h; k = a;
        items.forEach((x, i) => {
            if (i === a) return;
            const mid = R[i].t + R[i].h / 2, d = i > a && bot > mid ? -1 : i < a && top < mid ? 1 : 0;
            k -= d; x.style.transform = d ? `translate3d(0,${d * step}px,0)` : '';
        });
    };
    const tick = () => {   // 화면 위 · 아래 끝에 대면 목록이 따라 움직임 (끝에 가까울수록 빠르게)
        raf = requestAnimationFrame(tick); if (!moved) return;
        const b = page ? { top: 0, bottom: innerHeight } : sc.getBoundingClientRect(), up = b.top + 84 - y, dn = y - (b.bottom - 84);
        const v = up > 0 && dy > lo ? -Math.min(14, up / 6) : dn > 0 && dy < hi ? Math.min(14, dn / 6) : 0;
        if (v) { sc.scrollTop += v; place(); }
    };
    const move = e => { if (!e.isPrimary) return; y = e.clientY; if (!moved && Math.abs(y - y0) < 5) return; moved = true; place(); };
    const end = ok => {
        cancelAnimationFrame(raf);
        removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', off); removeEventListener('keydown', key, true);
        if (!ok) { k = a; items.forEach(x => { if (x !== el) x.style.transform = ''; }); }
        let to = 0; for (let i = a + 1; i <= k; i++) to += R[i].h + gap; for (let i = k; i < a; i++) to -= R[i].h + gap;
        el.classList.add('cv-drop'); el.style.transform = `translate3d(0,${to}px,0)`;
        setTimeout(() => {
            items.forEach(x => { x.style.transition = 'none'; x.style.transform = ''; x.classList.remove('cv-slide', 'cv-lift', 'cv-drop'); });
            now = null;
            if (k !== a && el.isConnected) {
                const to = items.slice(); to.splice(a, 1); to.splice(k, 0, el);
                if (k > a) items[k].after(el); else items[k].before(el);
                o.done(to);
            }
            requestAnimationFrame(() => items.forEach(x => { x.style.transition = ''; }));
            if (ok && !moved && o.tap) o.tap();
        }, still() || !moved ? 0 : 260);
    };
    const up = e => { if (e.isPrimary) end(true); }, off = e => { if (e.isPrimary) end(false); }, key = e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); moved = true; end(false); } };
    addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', off); addEventListener('keydown', key, true);
    raf = requestAnimationFrame(tick);
}
