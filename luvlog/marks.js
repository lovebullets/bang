/* 러브로그 글에 칠한 곳 (형광 · 글자색 · 굵게 · 기울임 · 밑줄 · 취소선) — view.js(보기) · admin.js(칠하기) 가 같이 씀
   본문은 안 고치고 자리만 기억: { id, k, t 글, a 앞 24자, z 뒤 24자, n 자리 } → 그릴 때 그 글을 찾아 감쌈 (본문이 조금 바뀌어도 찾음)
   k: hlm · hlp = 민트 · 핑크 형광(나만 보임) · hl = 형광 · m · p = 민트 · 핑크 글자 · b i u s · fg:#색 · bg:#색 — 케덕 꾸미기 바(kit.js barsHtml)의 버튼 값 그대로 */
const CTX = 24;
const nodes = root => {
    const a = [], w = root.ownerDocument.createTreeWalker(root, 4, { acceptNode: n => /^(STYLE|SCRIPT|TITLE)$/.test(n.parentNode.nodeName) || !n.data ? 2 : 1 });
    let n, p = 0; while ((n = w.nextNode())) { a.push([n, p]); p += n.data.length; } return a;
};
const full = a => a.map(x => x[0].data).join('');

// 고른 글 → 자리 (없으면 null)
export function grab(root, r) {
    const a = nodes(root); let s = -1, e = -1;
    a.forEach(([n, p]) => {
        if (!r.intersectsNode(n)) return;
        const x = n === r.startContainer ? r.startOffset : 0, y = n === r.endContainer ? r.endOffset : n.data.length;
        if (y <= x) return; if (s < 0) s = p + x; e = p + y;
    });
    if (s < 0) return null;
    const T = full(a); while (s < e && /\s/.test(T[s])) s++; while (e > s && /\s/.test(T[e - 1])) e--;
    return e > s ? { t: T.slice(s, e), a: T.slice(Math.max(0, s - CTX), s), z: T.slice(e, e + CTX), n: s } : null;
}
// 자리 찾기: 그대로면 바로 · 아니면 앞뒤 글이 가장 많이 맞는 곳
function seek(T, m) {
    if (T.substr(m.n, m.t.length) === m.t) return m.n;
    let best = -1, bs = -1;
    for (let i = T.indexOf(m.t); i >= 0; i = T.indexOf(m.t, i + 1)) {
        let k = 0; const a = T.slice(Math.max(0, i - CTX), i), z = T.substr(i + m.t.length, CTX);
        while (k < CTX && a[a.length - 1 - k] && a[a.length - 1 - k] === (m.a || '')[(m.a || '').length - 1 - k]) k++;
        let j = 0; while (j < CTX && z[j] && z[j] === (m.z || '')[j]) j++;
        const sc = (k + j) * 1e6 - Math.abs(i - m.n); if (sc > bs || best < 0) { bs = sc; best = i; }
    }
    return best;
}
const CSS = (k, dark) => k.startsWith('fg:') ? 'color:' + k.slice(3) : k.startsWith('bg:') ? 'background:' + k.slice(3) + ';border-radius:3px' : ({
    hlm: dark ? 'background:rgba(14,134,94,.4);border-radius:3px' : 'background:#E1F9F1;box-shadow:0 0 0 1px #E1F9F1;border-radius:3px',
    hlp: dark ? 'background:rgba(208,73,120,.4);border-radius:3px' : 'background:#FDEDF4;box-shadow:0 0 0 1px #FDEDF4;border-radius:3px',
    hl: dark ? 'background:rgba(196,240,233,.3);border-radius:3px' : 'background:#C4F0E9;border-radius:3px',
    m: `font-weight:700;color:${dark ? '#7fd6bf' : '#1d6f60'}`, p: `font-weight:700;color:${dark ? '#f3a5c3' : '#9b3e61'}`,
    b: 'font-weight:700', i: 'font-style:italic', u: 'text-decoration:underline;text-underline-offset:3px', s: 'text-decoration:line-through'
}[k] || '');
// 칠하기 규칙 (케덕과 같게): 같은 걸 또 누르면 풀림 · 같은 종류(형광끼리 · 글자색끼리)는 새 것만 남음
const kin = k => /^(hl|bg)/.test(k) ? 'bg' : /^(m$|p$|fg)/.test(k) ? 'fg' : k, hit = (x, s) => x.n < s.n + s.t.length && x.n + x.t.length > s.n;
export const isHl = k => k === 'hlm' || k === 'hlp';
export function put(list, s, k) { const same = list.some(x => x.k === k && x.n === s.n && x.t === s.t), l = list.filter(x => !(x.n === s.n && x.t === s.t && kin(x.k) === kin(k))); return same ? l : [...l, Object.assign({ id: 'v' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), k, at: new Date().toISOString() }, s)]; }
export const wipe = (list, s) => list.filter(x => !hit(x, s));
export function clear(root) { root.querySelectorAll('span[data-lvm]').forEach(e => { const p = e.parentNode; e.replaceWith(...e.childNodes); p.normalize(); }); }
export function paint(root, list, dark) {
    clear(root);
    (list || []).forEach(m => {
        const a = nodes(root), s = seek(full(a), m); if (s < 0) return; const e = s + m.t.length;
        a.forEach(([n, p]) => {
            const x = Math.max(s, p) - p, y = Math.min(e, p + n.data.length) - p; if (y <= x) return;
            if (!n.data.slice(x, y).trim() && /\n/.test(n.data.slice(x, y))) return;   // 문단 사이 빈 줄은 안 감쌈
            const c = x ? n.splitText(x) : n; if (y - x < c.data.length) c.splitText(y - x);
            const w = root.ownerDocument.createElement('span'); w.dataset.lvm = m.id; w.style.cssText = CSS(m.k, dark); c.replaceWith(w); w.append(c);
        });
    });
}
