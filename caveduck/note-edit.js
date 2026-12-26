/* ==========================================================================
   note-edit.js — 보이는 모양 그대로 고치기 (클린룸 노트 글 · caveduck.js '글 고치기'가 post.note 일 때 씀)
   원문 한 줄 = 화면 한 덩어리(.ne-l). 손댄 줄만 글 기호로 다시 쓰고, 안 건드린 줄은 원문 그대로 나감.
   - 제목 # · 목록 - · 날짜줄 @@ · 상자 > 는 기호를 숨기고 모양으로 (data-p 에 기호)
   - 사진 · 구분선 = 통째로 한 덩어리 (사진: 손잡이로 끌기 · ↑ ↓ · 빼기 · 설명 바로 고침)
   - 모양으로 못 바꾸는 줄(접기 · 메시지 · 코드 …)은 원문 글자를 보여 줌 (.raw) → 잃어버리는 것 없음
   mount(el, 원문, { runs, isRaw, paint, note }) → { el, value(), act(k), off() }
   글쓰기 화면(write-live.js '보면서 쓰기')은 더 켜서 씀 (안 주면 예전 그대로 = 클린룸 노트):
     para 1 = Enter 새 문단(빈 줄) · Shift+Enter 줄바꿈 / kind(줄, 앞 사람) → { k, p 앞 기호, z 뒤 기호, n 이름, c 색 } = 대사 · 나레이션 줄
     group(줄들, i) → n = 여기서 n줄이 카드 하나 / card(원문, 칸) = 카드 그리기 / scroll 스크롤되는 칸 · change() 바뀔 때마다
     → insert(원문, 골라 둘 글자) · lines(원문 → 원문) · hug(원문 → 원문) · css(이름, 값) · spot(찾을 글) · swap · set(원문) · keep() 마지막에 고른 자리 되살리기
   ========================================================================== */
const F = ['b', 'u', 's', 'hl', 'i'], IMG = /^!\[([^\]]*)\]\(([^)\s]+)\)$/, HR = /^(-{3,}|\*{3,}|_{3,})$/;
const OPEN = { b: '**', u: '++', s: '~~', hl: '==', i: '<i>' }, SHUT = Object.assign({}, OPEN, { i: '</i>' });
const TAG = { B: 'b', STRONG: 'b', I: 'i', EM: 'i', U: 'u', S: 's', STRIKE: 's', MARK: 'hl' };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ic = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;

/* ---------- 글자 조각 [{ f:'b|hl', css, t }] ---------- */
const join = L => L.reduce((o, x) => { const p = o[o.length - 1]; if (!x.t) return o; if (p && p.f === x.f && p.css === x.css) p.t += x.t; else o.push(Object.assign({}, x)); return o; }, []);
const cssJoin = (a, b) => { const m = {}; (a + ';' + b).split(';').forEach(x => { const i = x.indexOf(':'); if (i > 0) m[x.slice(0, i).trim()] = x.slice(i + 1).trim(); }); return Object.keys(m).filter(k => m[k]).map(k => k + ':' + m[k]).join(';'); };
function segsOf(box) {
    const out = [];
    (function walk(n, f, css) {
        for (const c of n.childNodes) {
            if (c.nodeType === 3) { out.push({ f: F.filter(k => f[k]).join('|'), css, t: c.data.replace(/\u00a0/g, ' ').replace(/[\n\u200b]/g, '') }); continue; }
            if (c.nodeType !== 1 || c.nodeName === 'BR') continue;
            const g = Object.assign({}, f); if (TAG[c.nodeName]) g[TAG[c.nodeName]] = 1;
            if (c.classList.contains('r')) F.forEach(k => { if (c.classList.contains(k)) g[k] = 1; });
            const st = c.nodeName === 'SPAN' && c.getAttribute('style') || ''; walk(c, g, c.classList.contains('r') ? st : st ? cssJoin(css, st) : css);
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
    const SC = o.scroll || document.scrollingElement, ZED = { 'k-nar': '*', 'k-tr': ')' };
    const kindOf = b => ['h1', 'h2', 'h3', 'li', 'tx-meta', 'tx-box', 'raw', 'k-nar', 'k-say', 'k-dl', 'k-tr'].find(k => b.classList.contains(k)) || '';
    const sigOf = b => kindOf(b) + '\n' + (b.dataset.p || '') + '\n' + (b.dataset.z || '') + JSON.stringify(segsOf(b));
    const isA = b => !!b && b.classList.contains('ne-a');
    const txt = b => segsOf(b).map(x => x.t).join('');
    const blank = b => !!b && !isA(b) && !kindOf(b) && !txt(b);
    const blocks = () => [...el.children].filter(x => x.classList.contains('ne-l'));
    const dress = (d, z, K) => { if (z) d.dataset.z = z; if (K && K.n) d.dataset.n = K.n; if (K && K.who) d.dataset.who = K.who; if (K && K.c) d.style.setProperty('--c', K.c); };
    const mk = (k, p, inner) => { const d = document.createElement('div'); d.className = 'ne-l' + (k ? ' ' + k : ''); if (p) d.dataset.p = p; d.innerHTML = inner || '<br>'; d.classList.toggle('bl', blank(d)); return d; };

    const bar = (l, ed) => '<span class="ne-bar">' + (ed ? [['ed', '원문 고치기', '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.500l4 4"/>']] : []).concat([['grip', '끌어서 옮기기', '<path d="M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01" stroke-width="3"/>'], ['up', '위로', '<path d="M12 19V5M6 11l6-6 6 6"/>'], ['down', '아래로', '<path d="M12 5v14M6 13l6 6 6-6"/>'], ['x', l, '<path d="M7 7l10 10M17 7L7 17"/>']]).map(([a, l, p]) => `<button type="button" data-n="${a}" aria-label="${l}" title="${l}">${ic(p)}</button>`).join('') + '</span>';
    // 여러 줄 덩어리(메시지 · 접기 · HTML · 상태창 …) = 카드 하나 · 원문은 data-src 에 그대로
    function card(src) {
        const d = document.createElement('div'); d.className = 'ne-l ne-a ne-card'; d.contentEditable = 'false'; d.dataset.src = src;
        d.innerHTML = '<div class="ne-cv"></div>' + bar('글에서 빼기', 1); o.card(src, d.firstChild); return d;
    }
    function many(v, who) {   // 원문 여러 줄 → 덩어리들 · who = 앞 대사의 사람 (번역 줄 색)
        const L = v.split('\n'), out = []; let f = false, i = 0; who = who || '';
        while (i < L.length) {
            const n = o.group ? o.group(L, i) : 0; if (n) { out.push(card(L.slice(i, i + n).join('\n'))); i += n; who = ''; continue; }
            const s = L[i++], fn = !o.group && /^\s*```/.test(s), d = block(s, f || fn, who); if (fn) f = !f; out.push(d);
            if (o.kind && !blank(d)) who = d.dataset.who || '';
        }
        return out;
    }
    const whoAt = b => { let p = b && b.previousElementSibling; while (p && blank(p)) p = p.previousElementSibling; return p && p.dataset.who || ''; };
    function block(src, fence, who) {
        const t = src.trim(); let m, d;
        if (!fence && HR.test(t)) { d = mk('ne-a ne-hr', '', '<hr>'); d.contentEditable = 'false'; d.dataset.src = src; return d; }
        if (!fence && (m = IMG.exec(t))) {
            d = document.createElement('figure'); d.className = 'ne-l ne-a tx-fig'; d.contentEditable = 'false'; d.dataset.u = m[2];
            d.innerHTML = `${/^(https?:\/\/|data\/images\/)/.test(m[2]) ? `<img data-src="${esc(m[2])}" alt="" draggable="false">` : `<span>${esc(m[2])}</span>`}<figcaption contenteditable="true" data-ph="설명">${esc(m[1])}</figcaption>` + bar('사진 빼기');
            KEEP.set(d, { src, sig: m[1] }); return d;
        }
        let k = '', p = '', z = '', body = t, K = null;
        if (fence || o.isRaw(t)) { k = 'raw'; body = src; }
        else if (o.kind && (K = o.kind(t, who))) { k = K.k; p = K.p || ''; z = K.z || ''; }
        else if ((m = /^#{1,3}(?!#)\s*(?=\S)/.exec(t))) { k = 'h' + m[0].trim().length; p = m[0]; }
        else if ((m = /^[*\-•]\s+(?=\S)/.exec(t))) { k = 'li'; p = m[0]; }
        else if ((m = /^@@>?\s*/.exec(t))) { k = 'tx-meta'; p = m[0]; }
        else if ((m = /^>\s?/.exec(t))) { k = 'tx-box'; p = m[0]; }
        if (k !== 'raw') {
            const L = parse(body = t.slice(p.length, t.length - z.length));
            if (same(parse(srcOf(L)), L) && (L.length || !body)) { d = mk(k, p, html(L)); dress(d, z, K); KEEP.set(d, { src, sig: sigOf(d) }); return d; }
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
        const L = segsOf(b); return L.length ? (b.dataset.p || '') + srcOf(L) + (b.dataset.z || '') : '';
    }
    function value() {
        const out = [...el.childNodes].map(n => n.nodeType === 3 ? n.data.trim() || null : n.classList.contains('ne-mark') ? null : n.classList.contains('ne-l') ? lineOf(n) : srcOf(segsOf(n))).filter(x => x != null);
        while (out.length && !out[out.length - 1].trim()) out.pop();
        return out.join('\n') + (tail && out.length ? '\n' : '');
    }
    function load(v) {
        el.textContent = ''; el.append(...many(v.replace(/\n$/, '') || ''));
        if (o.para) fix(1); o.paint(el);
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
    const rec = () => { clearTimeout(timer); timer = 0; if (o.change) o.change(); const x = snap(); if (H[at] && H[at].v === x.v) { if (x.n >= 0) H[at] = x; return; } H.length = at + 1; H.push(x); if (H.length > 200) H.shift(); at = H.length - 1; };
    const recSoon = () => { if (o.change) o.change(); clearTimeout(timer); timer = setTimeout(rec, 500); };
    function go(d) { if (timer) rec(); const x = H[at + d]; if (!x) return; at += d; const y = SC.scrollTop; load(x.v); SC.scrollTop = y; const b = blocks()[x.n]; if (b && !isA(b)) caret(b, x.k); if (o.change) o.change(); }

    /* ---------- 줄 나누기 · 합치기 ---------- */
    const put = (b, L, k, p) => { const d = mk(k, p, html(join(L))); if (k && k === kindOf(b)) { ['z', 'n', 'who'].forEach(q => { if (b.dataset[q]) d.dataset[q] = b.dataset[q]; }); if (b.getAttribute('style')) d.setAttribute('style', b.getAttribute('style')); } else if (ZED[k]) d.dataset.z = ZED[k]; b.replaceWith(d); return d; };
    const again = b => { if (!o.para || isA(b) || !b.isConnected || !lineOf(b).trim()) return b; const s = lineOf(b), k = o.group && o.group([s], 0), d = k ? card(s) : block(s, false, whoAt(b)); if (!k && !isA(d) && sigOf(d) === sigOf(b)) return b; b.replaceWith(d); o.paint(d); return d; };   // 다 친 줄의 기호를 모양으로 (**굵게** · 이름 | "대사" · --- …)
    const cut = (L, k) => { const a = [], z = []; L.forEach(x => { if (k >= x.t.length) a.push(x); else if (k <= 0) z.push(x); else { a.push(Object.assign({}, x, { t: x.t.slice(0, k) })); z.push(Object.assign({}, x, { t: x.t.slice(k) })); } k -= x.t.length; }); return [a, z]; };
    const gap = d => { if (o.para) d.before(mk('', '', '')); };
    function split(soft) {
        let s = sel(); if (!s) return;
        if (!s.flat) { document.execCommand('delete'); fix(); s = sel(); if (!s) return; }
        const b = s.b, k = kindOf(b), G = !soft && !blank(b) && !/^(li|tx-box|raw)$/.test(k); if (isA(b)) return;
        if (k === 'li' && !txt(b)) { const d = put(b, [], '', ''); if (o.para) d.before(mk('', '', '')); return caret(d, 0); }   // 빈 목록 줄에서 Enter = 목록 끝
        if (k === 'raw') { const t = b.textContent, d = mk('raw', '', esc(t.slice(s.i)) || '<br>'), a = mk('raw', '', esc(t.slice(0, s.i)) || '<br>'); b.replaceWith(a); a.after(d); return caret(d, 0); }
        const [x, z] = cut(segsOf(b), s.i), kk = /^(li|tx-box)$/.test(k) || z.length && /^k-(nar|say)$/.test(k) ? k : '';
        if (!z.length) { const d = mk(kk, kk ? b.dataset.p : '', ''); b.after(d); if (G) gap(d); again(b); return caret(d, 0); }   // 줄 끝: 앞줄은 손 안 댐
        if (!x.length) { b.before(mk('', '', '')); if (G) gap(b); return; }
        const a = put(b, x, k, b.dataset.p || ''), d = mk(kk, kk ? a.dataset.p : '', html(join(z))); if (kk) { ['z', 'n'].forEach(q => { if (a.dataset[q]) d.dataset[q] = a.dataset[q]; }); if (a.getAttribute('style')) d.setAttribute('style', a.getAttribute('style')); } a.after(d); if (G) gap(d); again(a); caret(d, 0);
    }
    function merge(a, b) {   // b 를 a 뒤에
        if (blank(a)) { a.remove(); return caret(b, 0); }
        const n = txt(a).length; if (blank(b)) { b.remove(); return caret(a, n); }
        if (kindOf(a) === 'raw' || kindOf(b) === 'raw') { const t = a.textContent.length, d = mk('raw', '', esc((kindOf(a) === 'raw' ? a.textContent : lineOf(a)) + (kindOf(b) === 'raw' ? b.textContent : lineOf(b)))); a.replaceWith(d); b.remove(); return caret(d, t); }
        const d = put(a, segsOf(a).concat(segsOf(b)), kindOf(a), a.dataset.p || ''); b.remove(); caret(d, n);
    }
    function fix(quiet) {   // 브라우저가 지우면서 남긴 맨몸 글자 · 빈 상태 정리
        [...el.childNodes].forEach(n => { if (n.nodeType === 1 && (n.classList.contains('ne-l') || n.classList.contains('ne-mark'))) return; if (n.nodeType === 3 && !n.data.trim()) return n.remove(); const s = getSelection(), k = s.rangeCount && n.contains(s.anchorNode) ? offIn(n, s.anchorNode, s.anchorOffset) : -1, d = mk('', '', html(segsOf(n.nodeType === 3 ? Object.assign(document.createElement('p'), { textContent: n.data }) : n))); n.replaceWith(d); if (k >= 0) caret(d, k); });
        if (!blocks().length) { const d = mk('', '', ''); el.appendChild(d); if (!quiet) caret(d, 0); }
        if (o.para && isA(el.lastElementChild)) el.append(mk('', '', ''), mk('', '', ''));   // 맨 끝이 사진 · 카드면 이어 쓸 줄 (한 줄 띄고)
        blocks().forEach(b => { if (!isA(b)) b.classList.toggle('bl', blank(b)); });
    }

    /* ---------- 키보드 · 붙여넣기 ---------- */
    const own = e => e.target.nodeName === 'TEXTAREA';   // 카드 '원문 고치기' 칸
    const onBefore = e => {
        if (own(e)) return;
        const y = e.inputType;
        const s = sel(); if (!s) return;
        if (isA(s.a) && s.a === s.b) { if (/^insert(Paragraph|LineBreak)$/.test(y)) e.preventDefault(); return; }
        if (y === 'insertParagraph' || y === 'insertLineBreak') { e.preventDefault(); split(y === 'insertLineBreak'); return rec(); }
        if (y === 'historyUndo' || y === 'historyRedo') { e.preventDefault(); return go(y === 'historyUndo' ? -1 : 1); }
        if (/^format(Bold|Underline|StrikeThrough|Italic)$/.test(y)) { e.preventDefault(); return act({ formatBold: 'b', formatUnderline: 'u', formatStrikeThrough: 's', formatItalic: 'i' }[y]); }
        if (!s.flat) return;
        const B = blocks(), n = B.indexOf(s.b);
        if (/^delete(Content|Word|SoftLine|HardLine)Backward$/.test(y) && s.i === 0) {
            e.preventDefault(); const k = kindOf(s.b), pv = B[n - 1];
            if (/^k-(say|dl|tr)$/.test(k)) { const p = s.b.dataset.p.replace(/^<br>/, ''); caret(put(s.b, [{ f: '', css: '', t: p }].concat(segsOf(s.b), [{ f: '', css: '', t: s.b.dataset.z || '' }]), '', ''), p.length); }   // 대사 = 이름표를 글자로 꺼냄
            else if (k && k !== 'raw') caret(put(s.b, segsOf(s.b), '', ''), 0);   // 줄 맨 앞에서 지우기 = 목록 · 제목 풀기
            else if (!pv) return; else if (pv.classList.contains('ne-hr')) pv.remove();
            else if (isA(pv)) { if (blank(s.b) && B[n + 1] && !isA(B[n + 1])) { s.b.remove(); caret(B[n + 1], 0); } }   // 사진은 지우기 키로 안 지워짐 (빼기 버튼)
            else if (o.para && blank(pv) && B[n - 2] && !isA(B[n - 2]) && !blank(B[n - 2])) { pv.remove(); merge(B[n - 2], s.b); }   // 문단 사이 빈 줄째 붙이기
            else merge(pv, s.b);
            fix(); return rec();
        }
        if (/^delete(Content|Word|SoftLine|HardLine)Forward$/.test(y) && s.i >= s.b.textContent.length) {
            e.preventDefault(); const nx = B[n + 1]; if (!nx) return; if (nx.classList.contains('ne-hr')) nx.remove(); else if (!isA(nx)) merge(s.b, nx); fix(); rec();
        }
    };
    const onInput = e => {
        if (own(e)) { e.target.closest('.ne-l').dataset.src = e.target.value; if (o.change) o.change(); return; }
        if (e.isComposing) return recSoon();
        fix(); const s = sel();
        if (s && s.flat && !kindOf(s.b) && !isA(s.b) && /^[-•]\s/.test(txt(s.b)) && s.i === 2) caret(put(s.b, cut(segsOf(s.b), 2)[1], 'li', '- '), 0);   // '- ' 치면 바로 목록
        else if (o.para && s && s.flat && !kindOf(s.b) && !isA(s.b)) { const m = /^(#{1,3}|>)\s/.exec(txt(s.b)); if (m && s.i === m[0].length) caret(put(s.b, cut(segsOf(s.b), s.i)[1], m[1] === '>' ? 'tx-box' : 'h' + m[1].length, m[1] + ' '), 0); }
        recSoon();
    };
    const onPaste = e => {
        if (own(e)) return; if (o.files && e.clipboardData && [...e.clipboardData.files].some(f => /^image\//.test(f.type))) return;   // 사진 붙여넣기는 바깥에서
        e.preventDefault(); const t = ((e.clipboardData && e.clipboardData.getData('text/plain')) || '').replace(/\r/g, ''); if (!t) return;
        const s0 = sel(); if (!s0) return; if (isA(s0.a) || isA(s0.b)) { document.execCommand('insertText', false, t.replace(/\n/g, ' ')); return rec(); }
        if (!s0.flat) { document.execCommand('delete'); fix(); }
        if (o.para && blank(s0.b)) { const s = sel(), l = many(t.replace(/\n+$/, ''), whoAt(s.b)); s.b.replaceWith(...l); fix(); l.forEach(x => o.paint(x)); const d = l[l.length - 1]; if (!isA(d)) caret(d, txt(d).length); else if (d.nextElementSibling) caret(d.nextElementSibling, 0); return rec(); }   // 빈 줄에 붙여넣기 = 원문 그대로 읽기 (카드 · 대사)
        const L = t.split('\n'); if (L.length === 1) { document.execCommand('insertText', false, t); fix(); return rec(); }
        const s = sel(); if (!s) return; const raw1 = kindOf(s.b) === 'raw', src = lineOf(s.b), k = raw1 ? s.i : 0;
        const [x, z] = raw1 ? [0, 0] : cut(segsOf(s.b), s.i), pre = raw1 ? src.slice(0, k) : (s.b.dataset.p || '') + srcOf(x), post = raw1 ? src.slice(k) : srcOf(z);
        L[0] = (x && !x.length && !s.b.dataset.p ? '' : pre) + L[0]; const end = L.length - 1, lastLen = L[end].length; L[end] += post;
        let ref = s.b, d; if (o.group && !raw1) many(L.join('\n'), whoAt(s.b)).forEach(x => { ref.after(x); ref = d = x; }); else L.forEach(q => { d = block(q, raw1); ref.after(d); ref = d; }); s.b.remove(); fix(); o.paint(el); if (!isA(d)) caret(d, Math.min(lastLen, txt(d).length)); rec();
    };

    /* ---------- 툴바 ---------- */
    // 고른 글자 조각에만 바꿈: make(고른 조각 전부) → 조각마다 바꾸는 함수
    function dye(s, Q, make) {
        const P = Q.filter(b => kindOf(b) !== 'raw').map(b => { const L = segsOf(b), a = b === s.a ? s.i : 0, z = b === s.b ? s.j : 1e9, [x, r] = cut(L, a), [m, y] = cut(r, z - a); return { b, x, m, y }; });
        const fn = make(P.flatMap(p => p.m)), N = P.map(p => ({ was: p.b, d: put(p.b, p.x.concat(p.m.map(fn), p.y), kindOf(p.b), p.b.dataset.p || '') }));
        const f = b => (N.find(q => q.was === b) || { d: b }).d; caret(f(s.a), s.i, f(s.b), s.j); return rec();
    }
    const picked = () => { const s = sel(); if (!s) return null; const B = blocks(), i = B.indexOf(s.a), j = B.indexOf(s.b); if (timer) rec(); return { s, B, Q: B.slice(i, j + 1).filter(b => !isA(b)) }; };
    function css(name, val) {   // 글자색 · 형광 · 크기 (val 없으면 그 색 빼기 · name 없으면 서식 전부 지우기)
        const p = picked(); if (!p || !p.Q.length) return; if (p.s.flat) return o.note('모양을 바꿀 글을 먼저 골라 주세요');
        return dye(p.s, p.Q, all => { const off = val && all.every(g => cssJoin('', g.css).split(';').includes(name + ':' + val)); return g => name ? Object.assign({}, g, { css: cssJoin(g.css, name + ':' + (off ? '' : val || '')) }) : Object.assign({}, g, { f: '', css: '' }); });
    }
    /* 고른 줄들의 원문을 fn 으로 바꿈 (제목 · 상자 · 목록 · 대사 …) · 빈 줄은 '가'를 넣어 본 다음 그 글자만 빼서 모양만 입힘 */
    function lines(fn) {
        const g = picked(); if (!g) return; const R = g.Q.filter(b => kindOf(b) !== 'raw' && (!blank(b) || g.Q.length === 1)); if (!R.length) return; let hole = -1;
        const N = R.map(b => { const e = !lineOf(b).trim(); let d = block(fn(e ? (b.dataset.p || '') + '가' + (b.dataset.z || '') : lineOf(b)), false, whoAt(b)); b.replaceWith(d); if (e && !isA(d)) { hole = Math.max(0, txt(d).indexOf('가')); d = put(d, segsOf(d).map(x => Object.assign({}, x, { t: x.t.replace('가', '') })), kindOf(d), d.dataset.p || ''); } return { was: b, d }; });
        const f = b => (N.find(q => q.was === b) || { d: b }).d, a = f(g.s.a), b = f(g.s.b); fix(1); if (isA(a) || isA(b)) return rec();
        if (hole > -1) caret(a, hole); else { const mv = N[0].was === g.s.a ? txt(a).length - txt(N[0].was).length : 0; caret(a, Math.max(0, Math.min(g.s.i + (mv === 2 ? 1 : 0), txt(a).length)), b, Math.max(0, Math.min(g.s.j + (mv === 2 && a === b ? 1 : 0), txt(b).length))); } rec();
    }
    function hug(fn) {   // 고른 줄들을 통째로 한 덩어리 원문으로 감싸기 (접기)
        const s = sel(); if (!s || s.flat) return null; const B = blocks(), Q = B.slice(B.indexOf(s.a), B.indexOf(s.b) + 1), l = many(fn(Q.map(lineOf).join('\n'))); if (timer) rec(); Q[0].before(...l); Q.forEach(b => b.remove()); fix(1); l.forEach(x => o.paint(x)); rec(); return l;
    }
    function insert(t, at) {   // 원문 덩어리 넣기: 빈 줄이면 그 자리, 아니면 다음 줄에 (앞뒤 빈 줄 맞춤) · at = 넣은 뒤 골라 둘 글자
        const s = sel(), b = s ? s.b : blocks()[blocks().length - 1], l = many(t, whoAt(b)); if (timer) rec();
        if (b && blank(b)) { const pv = b.previousElementSibling; b.replaceWith(...l); if (pv && !blank(pv)) l[0].before(mk('', '', '')); } else if (b) { b.after(...l); l[0].before(mk('', '', '')); } else el.append(...l);
        const e = l[l.length - 1]; if (e.nextElementSibling && !blank(e.nextElementSibling)) e.after(mk('', '', '')); fix(1); l.forEach(x => o.paint(x));
        const q = at && l.find(x => !isA(x) && txt(x).includes(at)), n = l.filter(x => !isA(x)).pop(); el.focus({ preventScroll: true });
        if (q) { const i = txt(q).indexOf(at); caret(q, i, q, i + at.length); } else if (n && !isA(e)) caret(n, txt(n).length); else if (e.nextElementSibling) { const x = e.nextElementSibling; caret(blank(x.nextElementSibling) ? x.nextElementSibling : x, 0); }
        e.scrollIntoView({ block: 'nearest' }); rec(); return l;
    }
    /* 찾기: 보이는 글자에서 · 자리 = [덩어리, 글자] */
    const spot = q => blocks().flatMap(b => { if (isA(b)) return []; const t = b.textContent, r = []; for (let i = t.indexOf(q); i > -1; i = t.indexOf(q, i + q.length)) r.push([b, i]); return r; });
    const rangeOf = (b, i, n) => { const r = document.createRange(), p = pt(b, i), z = pt(b, i + n); r.setStart(p[0], p[1]); r.setEnd(z[0], z[1]); return r; };
    function swap(b, i, n, t) { if (kindOf(b) === 'raw') { const x = b.textContent, d = mk('raw', '', esc(x.slice(0, i) + t + x.slice(i + n)) || '<br>'); b.replaceWith(d); return rec(); } const [x, r] = cut(segsOf(b), i), [m, y] = cut(r, n); put(b, x.concat([Object.assign({}, m[0], { t })], y), kindOf(b), b.dataset.p || ''); rec(); }
    /* 커서가 밖(툴바 · 창)에 가 있어도 마지막에 고른 자리 */
    let last = null; const note1 = () => { const s = sel(); if (s) last = s; };
    function keep() { if (sel()) return true; if (!last || !last.a.isConnected || !last.b.isConnected) return false; el.focus({ preventScroll: true }); caret(last.a, last.i, last.b, last.j); return true; }

    function act(k) {
        if (k === 'undo') return go(-1); if (k === 'redo') return go(1);
        const s = sel(); if (!s) return; const B = blocks(), i = B.indexOf(s.a), j = B.indexOf(s.b); if (i < 0 || j < 0) return;
        if (timer) rec();
        const Q = B.slice(i, j + 1).filter(b => !isA(b)); if (!Q.length) return;
        if (F.includes(k)) {
            if (s.flat) return o.note('모양을 바꿀 글을 먼저 골라 주세요');
            return dye(s, Q, all => { const off = all.every(g => g.f.split('|').includes(k)); return g => { const f = g.f.split('|').filter(q => q && q !== k); if (!off) f.push(k); return Object.assign({}, g, { f: F.filter(q => f.includes(q)).join('|') }); }; });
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
    function move(f, before) { const nx = f.nextElementSibling; if (before === f || before === nx) return; el.insertBefore(f, before); if (nx) tidy(nx); if (o.para) { if (before && !blank(before)) f.after(mk('', '', '')); const pv = f.previousElementSibling; if (pv && !blank(pv)) f.before(mk('', '', '')); fix(1); } rec(); }
    const onClick = e => {
        const b = e.target.closest('[data-n]'); if (!b) return; e.preventDefault(); e.stopPropagation();
        const f = b.closest('.ne-l'), n = b.dataset.n; if (timer) rec();
        if (n === 'ed') {   // 카드 원문 고치기 ↔ 다 고쳤어요
            const t = f.querySelector('textarea'); if (!t) { const a = document.createElement('textarea'), fit = () => { a.style.height = 'auto'; a.style.height = a.scrollHeight + 4 + 'px'; }; a.value = f.dataset.src; a.spellcheck = false; a.addEventListener('input', fit); f.classList.add('ed'); f.prepend(a); fit(); a.focus({ preventScroll: true }); return; }
            const l = many(t.value.replace(/\n+$/, ''), whoAt(f)); f.replaceWith(...l); fix(1); l.forEach(x => o.paint(x)); return rec();
        }
        if (n === 'x') { const nx = f.nextElementSibling; f.remove(); if (nx) tidy(nx); fix(); rec(); return o.note((f.classList.contains('ne-card') ? '글에서 뺐어요' : '사진을 뺐어요') + ' · 되돌리기로 살릴 수 있어요'); }
        if (n === 'up') { let p = f.previousElementSibling; while (blank(p) && p.previousElementSibling) p = p.previousElementSibling; if (p) move(f, p); }
        if (n === 'down') { let p = f.nextElementSibling; while (blank(p) && p.nextElementSibling) p = p.nextElementSibling; if (p) move(f, p.nextElementSibling); }
        if (n === 'up' || n === 'down') f.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    };
    const onDown = e => {
        const g = e.target.closest('[data-n=grip]') || o.para && e.pointerType === 'mouse' && e.button === 0 && e.target.closest('.ne-a.tx-fig>img'); if (!g) return; e.preventDefault(); if (timer) rec();
        const f = g.closest('.ne-l'), far = g.dataset.n ? 0 : 6, mark = document.createElement('div'); mark.className = 'ne-mark'; mark.contentEditable = 'false';
        const y0 = e.clientY; let y = y0, to = f, live = true; f.classList.add('drag'); try { g.setPointerCapture(e.pointerId); } catch (er) {}
        const place = () => { const B = blocks(); to = B.find(b => { const r = b.getBoundingClientRect(); return y < r.top + r.height / 2; }) || null; if (mark.nextElementSibling !== to || !mark.isConnected) el.insertBefore(mark, to); };
        const tick = () => { if (!live) return; const m = 70, d = y < m && y < y0 - 8 ? y - m : y > innerHeight - m && y > y0 + 8 ? y - innerHeight + m : 0;   // 끌던 쪽 끝에서만 (잡기만 해도 밀리지 않게)
            if (d) { SC.scrollTop += d / 5; place(); } requestAnimationFrame(tick); };
        const mv = ev => { y = ev.clientY; if (far && !mark.isConnected && Math.abs(y - y0) < far) return; place(); };
        const up = ev => { live = false; g.removeEventListener('pointermove', mv); g.removeEventListener('pointerup', up); g.removeEventListener('pointercancel', up); const was = mark.isConnected; mark.remove(); f.classList.remove('drag'); if (was && ev.type === 'pointerup') move(f, to); };
        g.addEventListener('pointermove', mv); g.addEventListener('pointerup', up); g.addEventListener('pointercancel', up); requestAnimationFrame(tick);
    };

    const EV = [['beforeinput', onBefore], ['input', onInput], ['compositionend', onInput], ['paste', onPaste], ['click', onClick], ['pointerdown', onDown], ['drop', e => e.preventDefault()]];
    el.classList.add('ne'); el.contentEditable = 'true'; el.spellcheck = false;
    load(raw); const V0 = value(); if (o.para) document.addEventListener('selectionchange', note1); { const c = o.change; o.change = null; rec(); o.change = c; } EV.forEach(([k, f]) => el.addEventListener(k, f));
    return { el, value: () => { const v = value(); return v === V0 ? raw : v; }, act, css, lines, hug, insert, value1: b => lineOf(b), swap, keep, spot, rangeOf, sel, txt, kindOf, blank, rec, blocks, set(v) { rec(); load(v); rec(); }, off() { clearTimeout(timer); document.removeEventListener('selectionchange', note1); EV.forEach(([k, f]) => el.removeEventListener(k, f)); el.classList.remove('ne'); } };
}
