/* ==========================================================================
   edit.js — four '글 고치기' (tool.js 가 부름 · 보이는 모양 그대로 그 자리에서 · 케덕 ✎ '글 고치기' 와 같은 손짓: 누르고 고치고 ✓ / ✕)
   원문(data/<글>)은 안 바꿈: 고친 덩어리만 data/marks 의 ed 에 { 글: { 열쇠: { at, h 고친 html | null 원문으로, w 't' 글 제목 } } }
   덩어리 = 글자를 담은 가장 작은 칸 · 열쇠 = 원문 글자의 지문 + 같은 글자 중 몇 번째 → 화면 크기나 차례가 바뀌어도 그 칸
   units(글 칸) → [{ el, k, html 원문, cur 지금 화면 }] · on(글 칸, 덩어리들) → { diff(), off() } · clean(html) = 글자 서식만 남김
   ========================================================================== */
const SKIP = 'svg,style,.kick,.when,.row,.hd,.cursor-pointer';   // 글이 아닌 것 (저절로 나오는 줄 · 메뉴 · '접기')
const hash = s => { let a = 0xdeadbeef, b = 0x41c6ce57; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); } a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909); return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36); };

export function units(root) {
    const T = [], w = document.createTreeWalker(root, 4), at = new Map(); let t;
    while ((t = w.nextNode())) {
        if (!t.data.trim() || t.parentElement.closest(SKIP)) continue;
        let e = t.parentElement, top = null; while (e !== root && getComputedStyle(e).display === 'inline') { top = e; e = e.parentElement; }
        T.push([e, top]); at.set(e, 1);
    }
    const box = [...at.keys()], mix = new Set(box.filter(e => box.some(o => o !== e && e.contains(o)))), L = new Set();
    T.forEach(([e, top]) => { e = mix.has(e) && top ? top : e; if (e !== root) L.add(e); });
    const n = {}; return [...L].filter(e => { for (let p = e.parentElement; p && p !== root; p = p.parentElement) if (L.has(p)) return false; return true; })
        .map(el => { const o = hash(el.textContent.replace(/\s+/g, ' ').trim()); n[o] = (n[o] || 0) + 1; return { el, k: o + '.' + n[o], html: el.innerHTML, cur: el.innerHTML }; });
}

const OK = /^(B|I|U|S|EM|STRONG|SMALL|SPAN|A|BR|MARK|SUP|SUB|FONT)$/, ATT = /^(class|style|href|target|rel|lang|color|data-dl|aria-hidden)$/;
export function clean(h) {
    const t = document.createElement('template'); t.innerHTML = h;
    (function walk(n) {
        [...n.childNodes].forEach(c => {
            if (c.nodeType === 3) { c.data = c.data.replace(/\u200b/g, '').replace(/([^\s])\u00a0(?=\S|$)/g, '$1 '); return; }
            if (c.nodeType !== 1 || /^(SCRIPT|STYLE|IFRAME|OBJECT|TEMPLATE)$/.test(c.nodeName)) return c.remove();
            walk(c);
            if (!OK.test(c.nodeName) || c.dataset.lvm) { if (/^(DIV|P|LI)$/.test(c.nodeName) && c.previousSibling) c.before(document.createElement('br')); return c.replaceWith(...c.childNodes); }
            [...c.attributes].forEach(a => { if (!ATT.test(a.name) || (a.name === 'style' && /url\(|expression/i.test(a.value)) || (a.name === 'href' && !/^(https?:|#)/i.test(a.value))) c.removeAttribute(a.name); });
            if (c.nodeName !== 'BR' && !c.childNodes.length && !c.className && !c.getAttribute('style')) c.remove();
        });
    })(t.content);
    const l = t.content.lastChild; if (l && l.nodeName === 'BR') l.remove();
    return t.content.textContent.trim() ? t.innerHTML : '';
}

export function on(root, U) {
    const was = U.map(u => u.el.innerHTML), A = new AbortController(), o = { capture: true, signal: A.signal }, ed = e => e.target.closest && e.target.closest('[contenteditable]');
    U.forEach(u => { u.el.contentEditable = 'true'; u.el.spellcheck = false; }); root.classList.add('ft-ed');
    const meta = document.querySelector('meta[name=viewport]'), mv = meta && meta.content; if (meta) meta.content = mv + ', maximum-scale=1';   // 고칠 때만: 아이폰이 화면을 확대하지 않게
    root.addEventListener('click', e => { if (ed(e)) { e.preventDefault(); e.stopPropagation(); } }, o);   // 링크 · 접는 줄 위의 글도 그냥 글로
    root.addEventListener('keyup', e => { if (e.key === ' ' && ed(e)) e.preventDefault(); }, o);
    root.addEventListener('beforeinput', e => { if (e.inputType === 'insertParagraph') { e.preventDefault(); document.execCommand('insertLineBreak'); } }, o);   // Enter = 줄바꿈
    root.addEventListener('paste', e => { e.preventDefault(); document.execCommand('insertText', false, e.clipboardData.getData('text/plain')); }, o);   // 붙여넣기 = 글자만
    root.addEventListener('drop', e => e.preventDefault(), o);
    return {
        diff: () => U.map((u, i) => [u, u.el.innerHTML === was[i] ? null : clean(u.el.innerHTML)]).filter(x => x[1] != null && x[1] !== x[0].cur),
        off() { A.abort(); if (meta) meta.content = mv; root.classList.remove('ft-ed'); U.forEach((u, i) => { u.el.removeAttribute('contenteditable'); u.el.removeAttribute('spellcheck'); if (u.el.innerHTML !== was[i]) u.el.innerHTML = was[i]; }); }
    };
}
