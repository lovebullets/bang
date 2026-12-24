/* ==========================================================================
   note-edit.js — 보이는 모양 그대로 고치기 (클린룸 노트 글 · caveduck.js '글 고치기'가 post.note 일 때 씀)
   원문 한 줄 = 화면 한 덩어리(.ne-l). 손댄 줄만 글 기호로 다시 쓰고, 안 건드린 줄은 원문 그대로 나감.
   - 제목 # · 목록 - · 날짜줄 @@ · 상자 > 는 기호를 숨기고 모양으로 (data-p 에 기호)
   - 사진 · 구분선 = 통째로 한 덩어리 (사진: 손잡이로 끌기 · ↑ ↓ · 빼기 · 설명 바로 고침)
   - 모양으로 못 바꾸는 줄(접기 · 메시지 · 코드 …)은 원문 글자를 보여 줌 (.raw) → 잃어버리는 것 없음
   mount(el, 원문, { runs, isRaw, paint, note }) → { el, value(), act(k), off() }
   ========================================================================== */
const F = ['b', 'u', 's', 'hl', 'i'], IMG = /^!\[([^\]]*)\]\(([^)\s]+)\)$/, HR = /^(-{3,}|\*{3,}|_{3,})$/;
const OPEN = { b: '**', u: '++', s: '~~', hl: '==', i: '<i>' }, SHUT = Object.assign({}, OPEN, { i: '</i>' });
const TAG = { B: 'b', STRONG: 'b', I: 'i', EM: 'i', U: 'u', S: 's', STRIKE: 's', MARK: 'hl' };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ic = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;

/* ---------- 글자 조각 [{ f:'b|hl', css, t }] ---------- */
const join = L => L.reduce((o, x) => { const p = o[o.length - 1]; if (!x.t) return o; if (p && p.f === x.f && p.css === x.css) p.t += x.t; else o.push(Object.assign({}, x)); return o; }, []);
function segsOf(box) {
    const out = [];
    (function walk(n, f, css) {
        for (const c of n.childNodes) {
            if (c.nodeType === 3) { out.push({ f: F.filter(k => f[k]).join('|'), css, t: c.data.replace(/\u00a0/g, ' ').replace(/[\n\u200b]/g, '') }); continue; }
            if (c.nodeType !== 1 || c.nodeName === 'BR') continue;
            const g = Object.assign({}, f); if (TAG[c.nodeName]) g[TAG[c.nodeName]] = 1;
            if (c.classList.contains('r')) F.forEach(k => { if (c.classList.contains(k)) g[k] = 1; });
            walk(c, g, c.classList.contains('r') ? c.getAttribute('style') || '' : css);
        }
    })(box, {}, '');
    return join(out);
}
function srcOf(L) {   // 켜고 끄는 기호라 바뀐 것만 넣으면 됨
    let s = '', on = '', css = '';
    const step = (f, c) => {
        const a = on.split('|').filter(Boolean), b = f.split('|').filter(Boolean);
        if (css !== c && css) s += '</span>';
        a.filter(k => !b.includes(k)).reverse().forEach(k => { s += SHUT[k]; }); b.filter(k => !a.includes(k)).forEach(k => { s += OPEN[k]; });
        if (css !== c && c) s += `<span style="${c}">`;
        on = f; css = c;
    };
    L.forEach(x => { step(x.f, x.css); s += x.t; }); step('', '');
    return s;
}
const html = L => L.map(x => `<span class="r${x.f ? ' ' + x.f.split('|').join(' ') : ''}"${x.css ? ` style="${esc(x.css)}"` : ''}>${esc(x.t)}</span>`).join('') || '<br>';

export function mount(el, raw, o) {
    const KEEP = new WeakMap(), tail = /\n$/.test(raw);   // KEEP: 덩어리 → { src 원문 줄, sig 그릴 때 모양 }
    const T = document.createElement('template');
    const parse = s => { T.innerHTML = o.runs(s, 0, s.length); return segsOf(T.content); };
    const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
    const kindOf = b => ['h1', 'h2', 'h3', 'li', 'tx-meta', 'tx-box', 'raw'].find(k => b.classList.contains(k)) || '';
    const sigOf = b => kindOf(b) + '\n' + (b.dataset.p || '') + '\n' + JSON.stringify(segsOf(b));
    const isA = b => !!b && b.classList.contains('ne-a');
    const txt = b => segsOf(b).map(x => x.t).join('');
    const blank = b => !!b && !isA(b) && !kindOf(b) && !txt(b);
    const blocks = () => [...el.children].filter(x => x.classList.contains('ne-l'));
    const mk = (k, p, inner) => { const d = document.createElement('div'); d.className = 'ne-l' + (k ? ' ' + k : ''); if (p) d.dataset.p = p; d.innerHTML = inner || '<br>'; d.classList.toggle('bl', blank(d)); return d; };

    function block(src, fence) {
        const t = src.trim(); let m, d;
        if (!fence && HR.test(t)) { d = mk('ne-a ne-hr', '', '<hr>'); d.contentEditable = 'false'; d.dataset.src = src; return d; }
        if (!fence && (m = IMG.exec(t))) {
            d = document.createElement('figure'); d.className = 'ne-l ne-a tx-fig'; d.contentEditable = 'false'; d.dataset.u = m[2];
            d.innerHTML = `${/^(https?:\/\/|data\/images\/)/.test(m[2]) ? `<img data-src="${esc(m[2])}" alt="" draggable="false">` : `<span>${esc(m[2])}</span>`}<figcaption contenteditable="true" data-ph="설명">${esc(m[1])}</figcaption><span class="ne-bar">` +
                [['grip', '끌어서 옮기기', '<path d="M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01" stroke-width="3"/>'], ['up', '위로', '<path d="M12 19V5M6 11l6-6 6 6"/>'], ['down', '아래로', '<path d="M12 5v14M6 13l6 6 6-6"/>'], ['x', '사진 빼기', '<path d="M7 7l10 10M17 7L7 17"/>']].map(([a, l, p]) => `<button type="button" data-n="${a}" aria-label="${l}" title="${l}">${ic(p)}</button>`).join('') + '</span>';
            KEEP.set(d, { src, sig: m[1] }); return d;
        }
        let k = '', p = '', body = t;
        if (fence || o.isRaw(t)) { k = 'raw'; body = src; }
        else if ((m = /^#{1,3}(?!#)\s*(?=\S)/.exec(t))) { k = 'h' + m[0].trim().length; p = m[0]; }
        else if ((m = /^[*\-•]\s+(?=\S)/.exec(t))) { k = 'li'; p = m[0]; }
        else if ((m = /^@@>?\s*/.exec(t))) { k = 'tx-meta'; p = m[0]; }
        else if ((m = /^>\s?/.exec(t))) { k = 'tx-box'; p = m[0]; }
        if (k !== 'raw') {
            const L = parse(body = t.slice(p.length));
            if (same(parse(srcOf(L)), L) && (L.length || !body)) { d = mk(k, p, html(L)); KEEP.set(d, { src, sig: sigOf(d) }); return d; }
            k = 'raw'; p = ''; body = src;   // 되돌려 써서 똑같지 않은 줄 → 원문 글자로
        }
        d = mk('raw', '', body ? esc(body) : '<br>'); KEEP.set(d, { src, sig: sigOf(d) }); return d;
    }
    function lineOf(b) {
        const K = KEEP.get(b);
        if (b.dataset.src != null) return b.dataset.src;
        if (b.dataset.u) { const cap = b.querySelector('figcaption').textContent.replace(/[\[\]\n]/g, ' ').trim(); return K && K.sig === cap ? K.src : `![${cap}](${b.dataset.u})`; }
        if (K && K.sig === sigOf(b)) return K.src;
        if (kindOf(b) === 'raw') return b.textContent.replace(/\u00a0/g, ' ');
        const L = segsOf(b); return L.length ? (b.dataset.p || '') + srcOf(L) : '';
    }
    function value() {
        const out = [...el.childNodes].map(n => n.nodeType === 3 ? n.data.trim() || null : n.classList.contains('ne-mark') ? null : n.classList.contains('ne-l') ? lineOf(n) : srcOf(segsOf(n))).filter(x => x != null);
        while (out.length && !out[out.length - 1].trim()) out.pop();
        return out.join('\n') + (tail && out.length ? '\n' : '');
    }
    function load(v) {
        let f = false; el.textContent = '';
        (v.replace(/\n$/, '') || '').split('\n').forEach(s => { const fn = /^\s*```/.test(s); el.appendChild(block(s, f || fn)); if (fn) f = !f; });
        o.paint(el);
    }

    /* ---------- 커서 (덩어리 번호 · 글자 자리) ---------- */
    const bOf = n => { const e = n && (n.nodeType === 1 ? n : n.parentElement), b = e && e.closest('.ne-l'); return b && el.contains(b) ? b : null; };
    const offIn = (b, n, k) => { const r = document.createRange(); r.selectNodeContents(b); try { r.setEnd(n, k); } catch (e) { return 0; } return r.toString().length; };
    function pt(b, k) {
        const w = document.createTreeWalker(b, 4); let n, last = null;
        while ((n = w.nextNode())) { last = n; if (k <= n.data.length) return [n, k]; k -= n.data.length; }
        return last ? [last, last.data.length] : [b, 0];
    }
    function caret(b, k, b2, k2) {
        if (!b) return; const s = getSelection(), r = document.createRange(), p = pt(b, k), q = b2 ? pt(b2, k2) : p;
        r.setStart(p[0], p[1]); r.setEnd(q[0], q[1]); s.removeAllRanges(); s.addRange(r);
    }
    function sel() {
        const s = getSelection(); if (!s.rangeCount) return null; const r = s.getRangeAt(0);
        const a = bOf(r.startContainer), b = bOf(r.endContainer); if (!a || !b) return null;
        return { a, i: offIn(a, r.startContainer, r.startOffset), b, j: offIn(b, r.endContainer, r.endOffset), flat: r.collapsed };
    }

    /* ---------- 되돌리기 (글 전체 + 커서) ---------- */
    const H = []; let at = -1, timer = 0;
    const snap = () => { const s = sel(), B = blocks(); return { v: value(), n: s ? B.indexOf(s.b) : -1, k: s ? s.j : 0 }; };
    const rec = () => { clearTimeout(timer); timer = 0; const x = snap(); if (H[at] && H[at].v === x.v) { if (x.n >= 0) H[at] = x; return; } H.length = at + 1; H.push(x); if (H.length > 200) H.shift(); at = H.length - 1; };
    const recSoon = () => { clearTimeout(timer); timer = setTimeout(rec, 500); };
    function go(d) { if (timer) rec(); const x = H[at + d]; if (!x) return; at += d; const y = scrollY; load(x.v); scrollTo(0, y); const b = blocks()[x.n]; if (b && !isA(b)) caret(b, x.k); }

    /* ---------- 줄 나누기 · 합치기 ---------- */
    const put = (b, L, k, p) => { const d = mk(k, p, html(join(L))); b.replaceWith(d); return d; };
    const cut = (L, k) => { const a = [], z = []; L.forEach(x => { if (k >= x.t.length) a.push(x); else if (k <= 0) z.push(x); else { a.push(Object.assign({}, x, { t: x.t.slice(0, k) })); z.push(Object.assign({}, x, { t: x.t.slice(k) })); } k -= x.t.length; }); return [a, z]; };
    function split() {
        let s = sel(); if (!s) return;
        if (!s.flat) { document.execCommand('delete'); fix(); s = sel(); if (!s) return; }
        const b = s.b, k = kindOf(b); if (isA(b)) return;
        if (k === 'li' && !txt(b)) return caret(put(b, [], '', ''), 0);   // 빈 목록 줄에서 Enter = 목록 끝
        if (k === 'raw') { const t = b.textContent, d = mk('raw', '', esc(t.slice(s.i)) || '<br>'), a = mk('raw', '', esc(t.slice(0, s.i)) || '<br>'); b.replaceWith(a); a.after(d); return caret(d, 0); }
        const [x, z] = cut(segsOf(b), s.i), kk = /^(li|tx-box)$/.test(k) ? k : '';
        if (!z.length) { const d = mk(kk, kk ? b.dataset.p : '', ''); b.after(d); return caret(d, 0); }   // 줄 끝: 앞줄은 손 안 댐
        if (!x.length) { b.before(mk('', '', '')); return; }
        const a = put(b, x, k, b.dataset.p || ''), d = mk(kk, kk ? a.dataset.p : '', html(join(z))); a.after(d); caret(d, 0);
    }
    function merge(a, b) {   // b 를 a 뒤에
        if (blank(a)) { a.remove(); return caret(b, 0); }
        const n = txt(a).length; if (blank(b)) { b.remove(); return caret(a, n); }
        if (kindOf(a) === 'raw' || kindOf(b) === 'raw') { const t = a.textContent.length, d = mk('raw', '', esc((kindOf(a) === 'raw' ? a.textContent : lineOf(a)) + (kindOf(b) === 'raw' ? b.textContent : lineOf(b)))); a.replaceWith(d); b.remove(); return caret(d, t); }
        const d = put(a, segsOf(a).concat(segsOf(b)), kindOf(a), a.dataset.p || ''); b.remove(); caret(d, n);
    }
    function fix() {   // 브라우저가 지우면서 남긴 맨몸 글자 · 빈 상태 정리
        [...el.childNodes].forEach(n => { if (n.nodeType === 1 && (n.classList.contains('ne-l') || n.classList.contains('ne-mark'))) return; if (n.nodeType === 3 && !n.data.trim()) return n.remove(); const s = getSelection(), k = s.rangeCount && n.contains(s.anchorNode) ? offIn(n, s.anchorNode, s.anchorOffset) : -1, d = mk('', '', html(segsOf(n.nodeType === 3 ? Object.assign(document.createElement('p'), { textContent: n.data }) : n))); n.replaceWith(d); if (k >= 0) caret(d, k); });
        if (!blocks().length) { const d = mk('', '', ''); el.appendChild(d); caret(d, 0); }
        blocks().forEach(b => { if (!isA(b)) b.classList.toggle('bl', blank(b)); });
    }

    /* ---------- 키보드 · 붙여넣기 ---------- */
    const onBefore = e => {
        const y = e.inputType;
        const s = sel(); if (!s) return;
        if (isA(s.a) && s.a === s.b) { if (/^insert(Paragraph|LineBreak)$/.test(y)) e.preventDefault(); return; }
        if (y === 'insertParagraph' || y === 'insertLineBreak') { e.preventDefault(); split(); return rec(); }
        if (y === 'historyUndo' || y === 'historyRedo') { e.preventDefault(); return go(y === 'historyUndo' ? -1 : 1); }
        if (/^format(Bold|Underline|StrikeThrough|Italic)$/.test(y)) { e.preventDefault(); return act({ formatBold: 'b', formatUnderline: 'u', formatStrikeThrough: 's', formatItalic: 'i' }[y]); }
        if (!s.flat) return;
        const B = blocks(), n = B.indexOf(s.b);
        if (/^delete(Content|Word|SoftLine|HardLine)Backward$/.test(y) && s.i === 0) {
            e.preventDefault(); const k = kindOf(s.b), pv = B[n - 1];
            if (k && k !== 'raw') caret(put(s.b, segsOf(s.b), '', ''), 0);   // 줄 맨 앞에서 지우기 = 목록 · 제목 풀기
            else if (!pv) return; else if (pv.classList.contains('ne-hr')) pv.remove();
            else if (isA(pv)) { if (blank(s.b) && B[n + 1] && !isA(B[n + 1])) { s.b.remove(); caret(B[n + 1], 0); } }   // 사진은 지우기 키로 안 지워짐 (빼기 버튼)
            else merge(pv, s.b);
            fix(); return rec();
        }
        if (/^delete(Content|Word|SoftLine|HardLine)Forward$/.test(y) && s.i >= s.b.textContent.length) {
            e.preventDefault(); const nx = B[n + 1]; if (!nx) return; if (nx.classList.contains('ne-hr')) nx.remove(); else if (!isA(nx)) merge(s.b, nx); fix(); rec();
        }
    };
    const onInput = e => {
        if (e.isComposing) return recSoon();
        fix(); const s = sel();
        if (s && s.flat && !kindOf(s.b) && !isA(s.b) && /^[-•]\s/.test(txt(s.b)) && s.i === 2) caret(put(s.b, cut(segsOf(s.b), 2)[1], 'li', '- '), 0);   // '- ' 치면 바로 목록
        recSoon();
    };
    const onPaste = e => {
        e.preventDefault(); const t = ((e.clipboardData && e.clipboardData.getData('text/plain')) || '').replace(/\r/g, ''); if (!t) return;
        const s0 = sel(); if (!s0) return; if (isA(s0.a) || isA(s0.b)) { document.execCommand('insertText', false, t.replace(/\n/g, ' ')); return rec(); }
        if (!s0.flat) { document.execCommand('delete'); fix(); }
        const L = t.split('\n'); if (L.length === 1) { document.execCommand('insertText', false, t); fix(); return rec(); }
        const s = sel(); if (!s) return; const raw1 = kindOf(s.b) === 'raw', src = lineOf(s.b), k = raw1 ? s.i : 0;
        const [x, z] = raw1 ? [0, 0] : cut(segsOf(s.b), s.i), pre = raw1 ? src.slice(0, k) : (s.b.dataset.p || '') + srcOf(x), post = raw1 ? src.slice(k) : srcOf(z);
        L[0] = (x && !x.length && !s.b.dataset.p ? '' : pre) + L[0]; const end = L.length - 1, lastLen = L[end].length; L[end] += post;
        let ref = s.b, d; L.forEach(q => { d = block(q, raw1); ref.after(d); ref = d; }); s.b.remove(); fix(); o.paint(el); if (!isA(d)) caret(d, Math.min(lastLen, txt(d).length)); rec();
    };

    /* ---------- 툴바 ---------- */
    function act(k) {
        if (k === 'undo') return go(-1); if (k === 'redo') return go(1);
        const s = sel(); if (!s) return; const B = blocks(), i = B.indexOf(s.a), j = B.indexOf(s.b); if (i < 0 || j < 0) return;
        if (timer) rec();
        const Q = B.slice(i, j + 1).filter(b => !isA(b)); if (!Q.length) return;
        if (F.includes(k)) {
            if (s.flat) return o.note('모양을 바꿀 글을 먼저 골라 주세요');
            const P = Q.filter(b => kindOf(b) !== 'raw').map(b => { const L = segsOf(b), a = b === s.a ? s.i : 0, z = b === s.b ? s.j : 1e9, [x, r] = cut(L, a), [m, y] = cut(r, z - a); return { b, x, m, y }; });
            const off = P.every(p => p.m.every(g => g.f.split('|').includes(k)));
            const N = P.map(p => { const m = p.m.map(g => { const f = g.f.split('|').filter(q => q && q !== k); if (!off) f.push(k); return Object.assign({}, g, { f: F.filter(q => f.includes(q)).join('|') }); }); return { was: p.b, d: put(p.b, p.x.concat(m, p.y), kindOf(p.b), p.b.dataset.p || '') }; });
            const f = b => (N.find(q => q.was === b) || { d: b }).d; caret(f(s.a), s.i, f(s.b), s.j); return rec();
        }
        if (k === 'del') { const nx = B[j + 1] || B[i - 1]; Q.forEach(b => b.remove()); fix(); if (nx && nx.isConnected && !isA(nx)) caret(nx, 0); return rec(); }
        if (k === 'h' || k === 'l') {
            const R = Q.filter(b => kindOf(b) !== 'raw' && !blank(b)); if (!R.length) return;
            const lv = +(/^h(\d)$/.exec(kindOf(R[0])) || [0, 0])[1], to = k === 'h' ? (lv >= 3 ? '' : 'h' + (lv + 1)) : R.every(b => kindOf(b) === 'li') ? '' : 'li';
            const N = R.map(b => ({ was: b, d: put(b, segsOf(b), to, to === 'li' ? '- ' : to ? '#'.repeat(+to[1]) + ' ' : '') }));
            const f = b => (N.find(q => q.was === b) || { d: b }).d; caret(f(s.a), s.i, f(s.b), s.j); return rec();
        }
    }

    /* ---------- 사진 옮기기 ---------- */
    const tidy = b => { if (blank(b) && blank(b.previousElementSibling)) b.remove(); };   // 사진이 빠진 자리에 빈 줄 두 개 안 남게
    function move(f, before) { const nx = f.nextElementSibling; if (before === f || before === nx) return; el.insertBefore(f, before); if (nx) tidy(nx); rec(); }
    const onClick = e => {
        const b = e.target.closest('[data-n]'); if (!b) return; e.preventDefault(); e.stopPropagation();
        const f = b.closest('.ne-l'), n = b.dataset.n; if (timer) rec();
        if (n === 'x') { const nx = f.nextElementSibling; f.remove(); if (nx) tidy(nx); fix(); rec(); return o.note('사진을 뺐어요 · 되돌리기로 살릴 수 있어요'); }
        if (n === 'up') { let p = f.previousElementSibling; while (blank(p) && p.previousElementSibling) p = p.previousElementSibling; if (p) move(f, p); }
        if (n === 'down') { let p = f.nextElementSibling; while (blank(p) && p.nextElementSibling) p = p.nextElementSibling; if (p) move(f, p.nextElementSibling); }
        if (n === 'up' || n === 'down') f.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    };
    const onDown = e => {
        const g = e.target.closest('[data-n=grip]'); if (!g) return; e.preventDefault(); if (timer) rec();
        const f = g.closest('.ne-l'), mark = document.createElement('div'); mark.className = 'ne-mark'; mark.contentEditable = 'false';
        const y0 = e.clientY; let y = y0, to = f, live = true; f.classList.add('drag'); try { g.setPointerCapture(e.pointerId); } catch (er) {}
        const place = () => { const B = blocks(); to = B.find(b => { const r = b.getBoundingClientRect(); return y < r.top + r.height / 2; }) || null; if (mark.nextElementSibling !== to || !mark.isConnected) el.insertBefore(mark, to); };
        const tick = () => { if (!live) return; const m = 70, d = y < m && y < y0 - 8 ? y - m : y > innerHeight - m && y > y0 + 8 ? y - innerHeight + m : 0;   // 끌던 쪽 끝에서만 (잡기만 해도 밀리지 않게)
            if (d) { scrollBy(0, d / 5); place(); } requestAnimationFrame(tick); };
        const mv = ev => { y = ev.clientY; place(); };
        const up = ev => { live = false; g.removeEventListener('pointermove', mv); g.removeEventListener('pointerup', up); g.removeEventListener('pointercancel', up); const was = mark.isConnected; mark.remove(); f.classList.remove('drag'); if (was && ev.type === 'pointerup') move(f, to); };
        g.addEventListener('pointermove', mv); g.addEventListener('pointerup', up); g.addEventListener('pointercancel', up); requestAnimationFrame(tick);
    };

    const EV = [['beforeinput', onBefore], ['input', onInput], ['compositionend', onInput], ['paste', onPaste], ['click', onClick], ['pointerdown', onDown], ['drop', e => e.preventDefault()]];
    el.classList.add('ne'); el.contentEditable = 'true'; el.spellcheck = false;
    load(raw); const V0 = value(); rec(); EV.forEach(([k, f]) => el.addEventListener(k, f));
    return { el, value: () => { const v = value(); return v === V0 ? raw : v; }, act, off() { clearTimeout(timer); EV.forEach(([k, f]) => el.removeEventListener(k, f)); el.classList.remove('ne'); } };
}
