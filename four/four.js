/* ==========================================================================
   four.js — 뱅.love/four (비밀번호로 여는 캐릭터 모음)
   - 내용은 전부 잠겨 있음: data/index = 목록 · 글 · 파일 표 (json) · data/<무작위 이름> = 사진 · 파일 하나씩 (잠금 = vault-core.js · 열쇠 = vault.json · bunny 와 다른 비밀번호)
   - 사진 하나 = 세 벌: o 원본(받은 바이트 그대로 · '원본 저장' 이 이것) · d 보는 것 · t 작은 것 (webp)
   - 글은 원문 그대로 (고치거나 줄이지 말 것) · 바깥 사진 주소는 전부 여기 것으로 바꿔 둠
   - 툴바(형광펜 · 꾸미기 · 글 고치기 · 보기 설정) = tool.js (뱅.love 공통 툴바) · 칠한 것 · 고친 글 = data/marks (잠김)
   - 주소: # 첫 화면 · #g<번호> 가이드 · #a 글 · #l<번호> 목록 · #p<번호> 글 하나 · #m<번호> 사진 · #d 파일  (이름이 주소 · 창 제목에 안 나오게 = 방문 기록)
   ========================================================================== */
(async function () {
    const C = window.FOUR, V = window.VaultCore, app = document.getElementById('app'), doc = document.documentElement;
    const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)];
    const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const ls = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } };
    const fail = t => { app.innerHTML = `<div class="fail"><p>${t}</p><button class="tx" onclick="location.reload()">다시 시도</button></div>`; };
    if (!V) return fail('뱅.love 에 연결하지 못했어요');
    const SCOPE = new URL('./', location.href).pathname, RAW = `https://raw.githubusercontent.com/${C.owner}/${C.repo}/main/${C.dir}`;
    const still = matchMedia('(prefers-reduced-motion: reduce)'), touch = matchMedia('(hover: none)');
    let K = null, cfg = null, D = null, noteT;
    const note = t => { const n = $('#note'); clearTimeout(noteT); n.textContent = t; n.classList.add('on'); noteT = setTimeout(() => n.classList.remove('on'), 2200); };

    const STAR = '<i class="star" aria-hidden="true"></i>', ARR = '<i class="arr" aria-hidden="true">↘</i>', PM = '<i class="pm" aria-hidden="true"></i>';

    /* ---------------- 받기 + 풀기 ---------------- */
    const box = window.caches ? caches.open('four-data').catch(() => null) : Promise.resolve(null);   // 잠긴 채로 이 기기에 둠
    async function grab(n, keep) {
        const b = await box, at = SCOPE + 'data/' + n, hit = keep && b && await b.match(at);
        if (hit) return new Uint8Array(await hit.arrayBuffer());
        for (const u of ['data/' + n, RAW + 'data/' + n]) {
            const r = await fetch(u, /^(index|marks)$/.test(n) ? { cache: 'no-cache' } : {}).catch(() => null);
            if (!r || !r.ok) continue;
            const raw = new Uint8Array(await r.arrayBuffer()); if (!V.isSealed(raw)) continue;
            if (b && (keep || n === 'index')) b.put(at, new Response(raw)).catch(() => {});
            return raw;
        }
        if (n === 'index' && b) { const h = await b.match(at); if (h) return new Uint8Array(await h.arrayBuffer()); }
        throw new Error('받지 못했어요');
    }
    const open = async (n, keep) => V.open(K, await grab(n, keep));
    const text = async n => new TextDecoder().decode(await open(n, true));
    const MIME = { png: 'image/png', webp: 'image/webp', avif: 'image/avif', jpg: 'image/jpeg', gif: 'image/gif', zip: 'application/zip', html: 'text/html' };
    const URLS = {};
    const pic = (id, v) => { const n = D.a[id][v]; return URLS[n] = URLS[n] || open(n, true).then(b => URL.createObjectURL(new Blob([b], { type: 'image/webp' }))).catch(e => { delete URLS[n]; throw e; }); };
    // 파일로 저장: 원본 바이트 그대로 (휴대폰 사진 = 공유 창 → 이미지 저장)
    async function save(n, name, mime, img) {
        note('받는 중…');
        try {
            const blob = new Blob([await open(n)], { type: mime || 'application/octet-stream' });
            if (img && touch.matches && navigator.canShare) {
                const f = new File([blob], name, { type: blob.type });
                if (navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f] }); return $('#note').classList.remove('on'); } catch (e) { if (e.name === 'AbortError') return $('#note').classList.remove('on'); } }
            }
            const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 6e4); note('저장했어요');
        } catch (e) { note('저장하지 못했어요'); }
    }
    const oname = (id, l) => { const a = D.a[id], b = (l || a.n || 'image').replace(/[\\/:*?"<>|]/g, '_'); return /\.(png|webp|avif|jpe?g|gif)$/i.test(b) ? b.replace(/\.\w+$/, '.' + a.e) : b + '.' + a.e; };
    const saveO = (id, l) => save(D.a[id].o, oname(id, D.a[id].n || l), MIME[D.a[id].e], true);

    /* ---------------- 사진 칸 + 나타나는 움직임 (아래에서 위로 열리면서 현상되듯) ---------------- */
    // ph(사진, 't'|'d', 클래스, 속성) — ratio 를 안 주면 원래 비율
    const ph = (id, v, cls, more, ratio) => { const a = D.a[id]; return `<span class="ph ${cls || ''}" style="aspect-ratio:${ratio || a.w + '/' + a.h}"${more || ''}><span class="in"><img data-a="${id}" data-v="${v}" alt="" decoding="async"></span></span>`; };
    const got = im => im._g = im._g || pic(im.dataset.a, im.dataset.v).then(u => { im.src = u; return im.decode().catch(() => {}); });
    const fill = im => { if (im.dataset.go) return; im.dataset.go = 1; got(im).then(() => { const p = im.closest('.ph'); if (p) p.classList.add('ok'); }).catch(() => { delete im.dataset.go; delete im._g; }); };
    const near = new IntersectionObserver(L => L.forEach(x => { if (x.isIntersecting) { near.unobserve(x.target); $$('img[data-a]', x.target).forEach(fill); } }), { rootMargin: '700px 200px' });
    let wave = 0, waveT = 0;
    const seen = new IntersectionObserver(L => L.forEach(x => {
        if (!x.isIntersecting) return; seen.unobserve(x.target);
        const t = performance.now(); wave = t - waveT < 90 ? Math.min(wave + 1, 7) : 0; waveT = t;
        x.target.style.setProperty('--w', wave * 60 + 'ms'); x.target.classList.add('go');
    }), { rootMargin: '0px 0px -8% 0px' });
    // 색 그림이 쓸어 올려지며 바뀌는 때: PC = 마우스를 올렸을 때만 (css · 스크롤로는 안 바뀜 · 사용자 뜻) · 손으로 넘기는 기기 = 화면 가운데를 지날 때 · 위로 나갔다 되돌아오면 위에서 아래로(.up)
    const mid = new IntersectionObserver(L => L.forEach(x => { const o = x.target; if (!x.isIntersecting && o.classList.contains('lit')) o.classList.toggle('up', x.boundingClientRect.top < innerHeight / 2); o.classList.toggle('lit', x.isIntersecting); }), { rootMargin: matchMedia('(min-width: 640px)').matches ? '-46% 0px -46% 0px' : '-36% 0px -36% 0px' });
    const wire = r => { $$('.ph', r).forEach(p => { near.observe(p); seen.observe(p); }); $$('.rise', r).forEach(p => seen.observe(p)); $$('.op', r).forEach(p => near.observe(p)); $$('.ops', r).forEach(g => [...g.children].forEach((o, i) => o.style.setProperty('--c', i % (innerWidth < 640 ? 2 : 4) * 70 + 'ms'))); if (touch.matches) $$('.op', r).forEach(p => mid.observe(p)); };

    /* ---------------- 원문 글 그리기 ---------------- */
    const lum = c => { const m = /^#(..)(..)(..)$/.exec(c) || (/rgb\((\d+), ?(\d+), ?(\d+)/.exec(c) || []).map((x, i) => i ? (+x).toString(16) : x); return m && m[1] ? (parseInt(m[1], 16) * 3 + parseInt(m[2], 16) * 6 + parseInt(m[3], 16)) / 10 : 255; };
    const hex = c => c && typeof c === 'object' ? c.color : c;
    const colour = c => { c = hex(c); return !c ? '' : /^#CF1515$/i.test(c) ? 'color:#c8261e' : lum(c) < 110 ? 'color:rgba(255,255,255,.5)' : `color:${esc(c)}`; };   // 흰 바탕용 짙은 글자는 검은 바탕에서 보이게
    const byId = {}, gone = {};
    function href(u) {   // 글끼리 · 받아 둔 파일은 여기 것으로
        const m = /slashpage\.com\/[^/]+\/([a-z0-9]{20})/.exec(u); if (m && byId[m[1]]) return ` href="${byId[m[1]]}"`;
        for (const k in D.dl) if (u.includes(k)) return ` href="#" data-dl="${k}"`;
        return /^https?:/.test(u) ? ` href="${esc(u)}" target="_blank" rel="noopener noreferrer"` : '';
    }
    const toks = k => (k || []).map(([t, s]) => {
        let st = colour(s.color) + (s.fontWeight ? `;font-weight:${+s.fontWeight || 400}` : ''), h = esc(t);
        if (s.b) h = `<b>${h}</b>`; if (s.i) h = `<i>${h}</i>`; if (s.u) h = `<u>${h}</u>`;
        if (s.href) return `<a${href(s.href)}${st ? ` style="${st}"` : ''}>${h}</a>`;
        return st.replace(/^;/, '') ? `<span style="${st}">${h}</span>` : h;
    }).join('');
    const sty = b => { const s = [colour(b.c), b.w ? 'font-weight:' + +b.w : ''].filter(Boolean).join(';'); return s ? ` style="${s}"` : ''; };
    const plain = b => (b.k || []).map(x => x[0]).join('');
    const disc = '<span class="lp" aria-hidden="true"></span>';
    function linkH(b) {
        return `<div class="song"><a${href(b.u)}>${disc}<span><small>${esc(b.s || new URL(b.u).hostname)}</small><b>${esc(b.n || b.u)}</b>${b.a ? `<em>${esc(b.a)}</em>` : ''}</span></a>${b.x ? `<details><summary aria-label="${esc(b.n)} 정보">${PM}</summary><p>${esc(b.x)}</p></details>` : ''}</div>`;
    }
    function blk(b) {
        const kids = b.b ? b.b.map(blk).join('') : '';
        switch (b.t) {
            case 'text': return plain(b) ? `<p${sty(b)}>${toks(b.k)}</p>` + kids : '<p class="gap"></p>' + kids;
            case 'list': return `<p class="li"${sty(b)}>${toks(b.k)}</p>` + kids;
            case 'callout': return `<aside${sty(b)}><p>${toks(b.k)}</p>${kids}</aside>`;
            case 'toggle': return `<details class="tg"${b.open ? ' open' : ''}><summary><span${sty(b)}>${toks(b.k)}</span>${PM}</summary><div>${kids}</div></details>`;
            case 'image': return ph(b.a, 'd', 'z', ` data-z="${b.a}" role="button" tabindex="0" aria-label="크게 보기"`);
            case 'card': return `<a class="cardi"${href(b.u)}>${ph(b.a, 'd')}${b.n ? `<span>${esc(b.n)} ${ARR}</span>` : ''}</a>`;
            case 'link': return linkH(b);
            case 'channel': { const i = D.g.findIndex(g => g.id === b.p); return i < 0 ? '' : `<a class="row" href="${gh(i)}"><b>${esc(D.g[i].n)}</b><small>${D.g[i].p.length}</small>${ARR}</a>`; }
            case 'cols': {
                const c = b.b, n = c.map(x => (x.b || []).length);   // 이름표 칸 + 값 칸 → 한 줄씩
                if (c.length % 2 === 0 && c.every((x, i) => n[i] && n[i] === n[i - i % 2] && x.b.every(y => y.t === 'text')) && c.every((x, i) => i % 2 || x.b.every(y => y.w >= 600)))
                    return '<dl class="facts">' + c.map((x, i) => i % 2 ? '' : x.b.map((y, j) => `<div><dt>${toks(y.k)}</dt><dd${sty(c[i + 1].b[j])}>${toks(c[i + 1].b[j].k)}</dd></div>`).join('')).join('') + '</dl>';
                return `<div class="cols${c.every(x => (x.b || []).every(y => y.t === 'image')) ? ' pics' : ''}" style="--c:${b.r.map(x => `minmax(0,${x}fr)`).join(' ')}">${kids}</div>`;
            }
            case 'col': return `<div>${kids}</div>`;
        }
        return kids;
    }
    const flat = (L, o = []) => { L.forEach(b => { o.push(b); if (b.b) flat(b.b, o); }); return o; };
    const day = s => { const d = new Date(+new Date(s) + 324e5); return `${d.getUTCFullYear()}.${('0' + (d.getUTCMonth() + 1)).slice(-2)}.${('0' + d.getUTCDate()).slice(-2)}`; };
    const first = p => { const t = flat(p.b).map(plain).filter(s => s.trim()); return t[0] || ''; };
    const gh = i => D.g[i].k === 'c' ? '#c' + i : '#l' + i;

    /* ---------------- 화면 ---------------- */
    const NAV = [['', 'INDEX'], ['g', 'GUIDE'], ['a', 'ARCHIVE'], ['m', 'GALLERY'], ['d', 'DATA']];
    const wh = (t, s) => `<div class="hd rise"><h2>${esc(t)}</h2><small>${s}</small></div>`;
    // 색 그림에서 얼굴이 있는 가로 자리(%) = 글 차례대로 · 칸이 좁아도 얼굴이 안 잘리게
    const FACE = [57,43,20,57,35,53,39,48,46,63,42,80,50,37,50,57,58,58,55,38,49,33,56,58,42,45,47,50], at = i => Math.max(0, Math.min(100, Math.round(((FACE[i] == null ? 50 : FACE[i]) / 100 - .23) / .54 * 100)));
    const op = i => { const p = D.p[i]; return `<a class="op" href="#p${i}">${ph(p.rp || p.cv, 't', 'a', '', '1/1.1')}${p.cv ? `<span class="b" style="--at:${at(i)}%"><img data-a="${p.cv}" data-v="t" alt=""></span>` : ''}<b>${esc(p.t)}</b>${p.vo ? `<q>${esc(p.vo)}</q>` : ''}</a>`; };
    const lead = () => D.g[0].p[4];

    const HERO = 'a242', COVER = 'a249', OFF = [3];   // 대문 사진 · 4 글 맨 위 사진 (D.a 의 id) · 첫 화면에서 뺀 묶음 (D.g 차례 · ARCHIVE 에는 그대로)
    function home() {
        const p = D.p[lead()];
        const nm = plain(p.b[1].b[1].b[0]);
        return `<section class="hero"><a href="#p${lead()}" aria-label="${esc(p.t)}">
<span class="duo">${ph(HERO, 'd')}${STAR}</span>
<span class="ht"><span class="num rise">${esc(p.t)}</span><span class="nm rise">${esc(nm)}</span><span class="rule"></span><q class="rise">${esc(p.vo)}</q></span></a></section>` +
            D.g.map((g, i) => g.k !== 'c' || OFF.includes(i) ? '' : `<section id="c${i}">${wh(g.n, g.p.length)}<div class="ops${D.p[g.p[0]].cv ? '' : ' po'}">${g.p.map(j => D.p[j].cv ? op(j) : `<a class="poster" href="#p${j}">${ph(D.p[j].rp, 't', '', '')}<b>${esc(D.p[j].t)}</b></a>`).join('')}</div></section>`).join('') +
            `<section>${wh('Archive', D.nt.length + D.g.filter(g => g.k === 'l').reduce((n, g) => n + g.p.length, 0))}${rows()}</section>`;
    }
    const rows = () => D.nt.map(i => `<a class="row" href="#p${i}"><b>${esc(D.p[i].t)}</b><small></small>${ARR}</a>`).join('') + D.g.map((g, i) => g.k === 'l' ? `<a class="row" href="#l${i}"><b>${esc(g.n)}</b><small>${g.p.length}</small>${ARR}</a>` : '').join('');

    const item = i => { const p = D.p[i], im = flat(p.b).find(b => b.t === 'image'), f = first(p); return `<a class="it" href="#p${i}"><span><b>${esc(p.t || f)}</b>${p.t && f ? `<em>${esc(f)}</em>` : ''}<small>${esc(p.ch)} · ${day(p.c)}</small></span>${im || p.cv ? ph(p.cv || im.a, 't', '', '', '1/1') : ''}</a>`; };
    const archive = () => `<div class="hd big rise"><h1>Archive</h1><small>${D.p.length}</small></div><input id="q" type="search" placeholder="찾기" aria-label="찾기" autocomplete="off" enterkeyhint="search"><div id="res">${archRows()}</div>`;
    const archRows = () => D.nt.map(i => `<a class="row" href="#p${i}"><b>${esc(D.p[i].t)}</b><small></small>${ARR}</a>`).join('') + D.g.map((g, i) => `<a class="row" href="${gh(i)}"><b>${esc(g.n)}</b><small>${g.p.length}</small>${ARR}</a>`).join('');
    const hay = p => p._h = p._h || [p.t, p.vo, ...flat(p.b).map(b => plain(b) + ' ' + (b.n || '') + ' ' + (b.a && b.t === 'link' ? b.a : ''))].join('\n').toLowerCase();
    function find(q) {
        q = q.trim().toLowerCase(); const r = $('#res'); if (!q) { r.innerHTML = archRows(); return; }
        const L = D.p.map((p, i) => i).filter(i => q.split(/\s+/).every(w => hay(D.p[i]).includes(w)));
        r.innerHTML = L.length ? L.map(i => { const h = hay(D.p[i]), k = h.indexOf(q.split(/\s+/)[0]), src = [D.p[i].t, D.p[i].vo, ...flat(D.p[i].b).map(b => plain(b) + ' ' + (b.n || '') + ' ' + (b.a && b.t === 'link' ? b.a : ''))].join('\n'); return item(i).replace('<small>', `<em class="hit">${esc(src.slice(Math.max(0, k - 20), k + 60).replace(/\s+/g, ' '))}</em><small>`); }).join('') : '<p class="none">없어요</p>';
        wire(r);
    }
    const list = i => `<div class="hd big rise"><h1>${esc(D.g[i].n)}</h1><small>${D.g[i].p.length}</small></div>${D.g[i].p.map(item).join('')}`;

    const star = t => esc(t).replace(/\*([^*]+)\*/g, '<i>$1</i>');   // *지문* = 기울임 (티팟에서 보이는 대로)
    function post(i) {
        const p = D.p[i], g = D.g.findIndex(x => x.p.includes(i)), L = g < 0 ? D.nt : D.g[g].p, at = L.indexOf(i), a = L[at - 1], z = L[at + 1], ch = g >= 0 && D.g[g].k === 'c', cv = i === lead() ? COVER : p.cv;
        const nm = j => D.p[j].t || first(D.p[j]);
        const more = i !== lead() ? '' : `<section>${wh('Prologue', D.four.start.length)}${D.four.start.map(([n, t]) => `<details class="tg pro"><summary><span>${esc(n)}</span>${PM}</summary><div><p>${star(t)}</p></div></details>`).join('')}</section>
<section class="tongue">${D.four.one.map(([l, t]) => `<p lang="${l}"><small>${l}</small>${esc(t)}</p>`).join('')}</section>
<section>${D.pan.map((x, j) => `<a class="row" href="#g${j}"><b>${esc(x.k)}</b><small>GUIDE</small>${ARR}</a>`).join('')}${D.show.slice(0, 2).map((x, j) => `<a class="row" href="#m${j}"><b>${esc(x.n)}</b><small>${x.s.length}</small>${ARR}</a>`).join('')}</section>`;
        return (cv ? `<div class="cover">${ph(cv, 'd', 'z', ` data-z="${cv}" role="button" tabindex="0" aria-label="크게 보기"`)}${STAR}</div>` : '') +
            `<article class="post${p.cv ? ' cov' : ''}"><header>${p.ic ? `<span class="ic">${ph(p.ic, 't', '', '', '1/1')}</span>` : ''}<a class="kick" href="${g < 0 ? '#a' : gh(g)}">${esc(p.ch)} ${ARR}</a>${p.t ? `<h1 class="rise${p.t.length < 9 ? ' xl' : ''}">${esc(p.t0 || p.t)}</h1>` : ''}
${p.vo ? `<span class="rule"></span><q class="rise">${esc(p.vo)}</q>` : ''}</header>
<div class="body">${p.b.map(blk).join('')}</div>
${p.cf ? `<dl class="facts one">${p.cf.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${v.map(esc).join(', ')}</dd></div>`).join('')}</dl>` : ''}
<p class="when">작성 ${day(p.c)} · 수정 ${day(p.m)}</p>${more}</article>
<nav class="pn">${a != null ? `<a href="#p${a}"><small>↖</small><b>${esc(nm(a))}</b></a>` : '<span></span>'}${z != null ? `<a href="#p${z}"><small>↘</small><b>${esc(nm(z))}</b></a>` : ''}</nav>`;
    }

    // 가이드 = 티팟 html 네 탭 그대로 (본문은 손대지 않음 · 사진 자리만 여기 사진으로)
    const TABS = () => [...D.pan.map(x => x.k), 'CREATOR'];
    const guide = i => `<div class="tabs" role="tablist">${TABS().map((k, j) => `<a role="tab" href="#g${j}" aria-selected="${j === i}">${esc(k)}</a>`).join('')}<button class="tx all">모두 펼치기</button></div><div class="tp-panel" id="pan"></div>
<details class="tg src"><summary><span>원본 안내</span>${PM}</summary><div class="tp-note">${D.head}<p>${D.foot}</p></div></details>`;
    async function panel(i) {
        const r = $('#pan'), h = i < D.pan.length ? await text(D.pan[i].f) : D.cp; if (!r.isConnected) return;
        r.innerHTML = h;
        const bg = {}; $$('[style*="var(--a"]', r).forEach(e => { const m = /var\(--(a\d+)\)/.exec(e.getAttribute('style')); (bg[m[1]] = bg[m[1]] || []).push(e); });
        const io = new IntersectionObserver(L => L.forEach(x => {
            if (!x.isIntersecting) return; io.unobserve(x.target); const e = x.target;
            const id = e.dataset.d || /var\(--(a\d+)\)/.exec(e.getAttribute('style'))[1];
            pic(id, 'd').then(async u => { if (e.dataset.d) { e.src = u; await e.decode().catch(() => {}); } else { const im = new Image(); im.src = u; await im.decode().catch(() => {}); r.style.setProperty('--' + id, `url("${u}")`); } e.classList.add('dev'); }).catch(() => {});
        }), { rootMargin: '500px' });
        $$('img[data-d]', r).forEach(e => io.observe(e)); Object.values(bg).flat().forEach(e => io.observe(e));
        $$('.cursor-pointer.justify-center', r).forEach(b => b.addEventListener('click', () => scrollTo({ top: 0, behavior: still.matches ? 'auto' : 'smooth' })));   // 원문 맨 아래 '접기'
        $('.all').onclick = e => { const L = $$('details', r), o = L.some(d => !d.open); L.forEach(d => { d.open = o; }); e.target.textContent = o ? '모두 접기' : '모두 펼치기'; };
        $('.all').hidden = !$('details', r); shown('g:' + TABS()[i], r);
    }

    const gallery = i => `<div class="tabs" role="tablist">${D.show.map((s, j) => `<a role="tab" href="#m${j}" aria-selected="${j === i}">${esc(s.n)}<sup>${s.s.length}</sup></a>`).join('')}</div><div class="wall">${D.show[i].s.map(([a, l], j) => { const x = D.a[a], r = x.w / x.h; return `<button data-s="${i},${j}" style="--r:${r.toFixed(3)}" aria-label="${esc(l || x.n || j + 1)}">${ph(a, 't')}${l ? `<small>${esc(l)}</small>` : ''}</button>`; }).join('')}</div>`;

    const size = b => b > 1048576 ? (b / 1048576).toFixed(1) + ' MB' : b > 1024 ? Math.round(b / 1024) + ' KB' : b + ' B';
    function data() {
        const T = {}; D.f.forEach((f, i) => { const s = f.p.split('/'), d = s.slice(0, -1).join('/') || '4-claude-code-pack'; (T[d] = T[d] || []).push([i, s[s.length - 1]]); });
        return `<div class="hd big rise"><h1>Data</h1><small>${D.f.length}</small></div>` + Object.entries(T).map(([d, L], n) => `<details class="tg"${n ? '' : ' open'}><summary><span>${esc(d)}</span><small>${L.length}</small>${PM}</summary><div>${L.map(([i, nm]) => `<button class="fl" data-f="${i}"><b>${esc(nm)}</b><small>${size(D.f[i].b)}</small></button>`).join('')}</div></details>`).join('');
    }

    /* ---------------- 옮겨 가기 ---------------- */
    const pos = {}; let cur = null, idx = 0;
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    function render() {
        const h = location.hash.slice(1), k = h[0] || '', n = +h.slice(1) || 0; let html, sect = '';
        if (k === 'p' && D.p[n]) { html = post(n); sect = 'a'; } else if (k === 'l' && D.g[n]) { html = list(n); sect = 'a'; } else if (k === 'a') { html = archive(); sect = 'a'; }
        else if (k === 'g' && n < TABS().length) { html = guide(n); sect = 'g'; } else if (k === 'm' && D.show[n]) { html = gallery(n); sect = 'm'; } else if (k === 'd') { html = data(); sect = 'd'; } else html = home();
        if (k === 'p' && D.g.some(g => g.k === 'c' && g.p.includes(n))) sect = '';
        const m = $('main'); m.innerHTML = html; m.className = 'v-' + (k || 'h');
        $$('.bar nav a').forEach(a => { a.dataset.k === sect ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); });
        wire(m); if (k === 'g') { shown(); panel(n); } else if (k === 'p' && D.p[n]) shown('p:' + D.p[n].id, $('.post', m)); else shown(); if (k === 'a') $('#q').addEventListener('input', e => find(e.target.value));
        const t = $('.tabs [aria-selected=true]'); if (t) t.parentNode.scrollLeft = t.offsetLeft - 60;
        return k === 'c' ? document.getElementById(h) : null;
    }
    let from = null, back = false;
    // 툴바 (tool.js): 지금 보이는 글을 알려 줌 · 못 받아도 화면은 그대로
    let tool = null, last = []; function shown(d, r) { last = [d, r]; if (tool) tool.show(d, r); }
    const name = d => { const v = d.slice(2); if (d[0] === 'g') { const i = TABS().indexOf(v); return i < 0 ? null : [v, '#g' + i, 'GUIDE']; } const i = D.p.findIndex(p => p.id === v); return i < 0 ? null : [D.p[i].t || first(D.p[i]).slice(0, 40), '#p' + i, D.p[i].ch]; };
    const title = (d, t) => { const p = D.p.find(x => x.id === d.slice(2)); if (p) { p.t0 = p.t0 || p.t; p.t = t || p.t0; } };   // 고친 제목 = 목록에도
    const pen = () => import('./tool.js?v=5').then(m => m.start({ C, V, key: () => K, note, esc, name, title, get: () => grab('marks').catch(() => null) })).then(t => { tool = t; t.show(...last); }).catch(e => console.warn('[four]', e.message));
    async function go() {
        if (cur != null) pos[cur] = scrollY; const h = location.hash; const y = back ? pos[h] || 0 : 0; back = false; cur = h;
        const put = () => { const t = render(); if (t) t.scrollIntoView(); else scrollTo(0, y); };
        const c = from; from = null;
        if (!document.startViewTransition || still.matches) return put();
        if (c) c.style.viewTransitionName = 'pic';
        await document.startViewTransition(() => { if (c) c.style.viewTransitionName = ''; put(); const v = c && $('.cover .ph, .body .ph'); if (v) { v.classList.add('go', 'now'); v.style.viewTransitionName = 'pic'; const im = $('img', v), s = im && URLS[D.a[im.dataset.a].t]; if (s) return Promise.race([s.then(u => { if (!im.src) im.src = u; v.classList.add('ok'); }), new Promise(r => setTimeout(r, 120))]); } }).finished.catch(() => {});
        const v = $('.cover .ph, .body .ph'); if (v) v.style.viewTransitionName = '';
    }

    /* ---------------- 크게 보기 (사진 · 파일) ---------------- */
    let shut = null;
    function sheet(cls, html) {
        const w = document.createElement('div'); w.className = 'sheet ' + cls; w.innerHTML = html; w.setAttribute('role', 'dialog'); w.setAttribute('aria-modal', 'true'); w.tabIndex = -1;
        const was = document.activeElement; document.body.append(w); doc.classList.add('lock-y'); history.pushState({ v: 1 }, ''); requestAnimationFrame(() => w.classList.add('on')); w.focus({ preventScroll: true });
        shut = () => { shut = null; w.classList.remove('on'); doc.classList.remove('lock-y'); removeEventListener('keydown', key); if (was && was.focus) was.focus({ preventScroll: true }); setTimeout(() => w.remove(), 260); };
        const key = e => { if (e.key === 'Escape') history.back(); else if (/^Arrow(Left|Right)$/.test(e.key) && w._step) { e.preventDefault(); w._step(e.key === 'ArrowLeft' ? -1 : 1); } };
        addEventListener('keydown', key); w.addEventListener('click', e => { if (e.target.closest('.x')) history.back(); });
        return w;
    }
    function view(L, at) {   // L = [[사진, 이름] …]
        const w = sheet('view', `<div class="rail">${L.map(() => '<div><img alt=""></div>').join('')}</div><div class="cap"><span><b></b><small></small></span><button class="tx sv">원본 저장</button><button class="x" aria-label="닫기"></button></div>`), r = $('.rail', w);
        const load = i => { const s = r.children[i]; if (!s || s.dataset.go) return; s.dataset.go = 1; const im = s.firstChild, a = L[i][0]; let done = 0; pic(a, 't').then(u => { if (!done) im.src = u; }).catch(() => {}); pic(a, 'd').then(u => { done = 1; im.src = u; }).catch(() => { delete s.dataset.go; }); im.style.aspectRatio = D.a[a].w + '/' + D.a[a].h; im.style.setProperty('--r', D.a[a].w / D.a[a].h); im.style.setProperty('--nw', D.a[a].w + 'px'); };
        const show = i => { at = i; const [a, l] = L[i], x = D.a[a]; $('.cap b', w).textContent = l || x.n || ''; $('.cap small', w).textContent = `${i + 1} / ${L.length} · ${x.w}×${x.h} · ${x.e.toUpperCase()} ${size(x.b)}`; [i, i + 1, i - 1].forEach(load); };
        r.scrollLeft = at * r.clientWidth; show(at);
        r.addEventListener('scroll', () => { const i = Math.round(r.scrollLeft / r.clientWidth); if (i !== at && L[i]) show(i); }, { passive: true });
        w._step = d => r.scrollTo({ left: (at + d) * r.clientWidth, behavior: still.matches ? 'auto' : 'smooth' });
        new ResizeObserver(() => { r.scrollLeft = at * r.clientWidth; }).observe(r);
        $('.sv', w).onclick = () => saveO(L[at][0], L[at][1]);
        let sy = null, sx, t0, dy = 0; const S = () => r.children[at].firstChild;   // 위아래로 밀면 닫기
        r.addEventListener('pointerdown', e => { if (!e.isPrimary) { sy = null; return; } sy = e.clientY; sx = e.clientX; t0 = performance.now(); dy = 0; });
        r.addEventListener('pointermove', e => { if (sy == null || e.pointerType === 'mouse') return; dy = e.clientY - sy; if (Math.abs(e.clientX - sx) > Math.abs(dy)) { if (Math.abs(e.clientX - sx) > 8) { sy = null; S().style.transform = ''; } return; } S().style.transition = 'none'; S().style.transform = `translateY(${dy}px)`; w.style.setProperty('--o', Math.max(.35, 1 - Math.abs(dy) / 500)); });
        const up = e => { if (sy == null) return; sy = null; const im = S(), v = Math.abs(dy) / (performance.now() - t0); if (Math.abs(dy) > 110 || (v > .11 && Math.abs(dy) > 36)) { history.back(); return; } im.style.transition = ''; im.style.transform = ''; w.style.removeProperty('--o'); if (e.type === 'pointerup' && Math.abs(dy) < 6 && e.target.tagName !== 'IMG') history.back(); };
        r.addEventListener('pointerup', up); r.addEventListener('pointercancel', up);
    }
    async function file(i) {
        const f = D.f[i], nm = f.p.split('/').pop(), ext = nm.split('.').pop().toLowerCase();
        if (f.a) return view([[f.a, nm]], 0);
        if (ext === 'zip') return save(f.f, nm, MIME.zip);
        const w = sheet('doc', `<div class="cap"><span><b>${esc(nm)}</b><small>${size(f.b)}</small></span><button class="tx sv">저장</button><button class="x" aria-label="닫기"></button></div><div class="pg"><p class="none">여는 중…</p></div>`), g = $('.pg', w);
        $('.sv', w).onclick = () => save(f.f, nm, ext === 'html' ? MIME.html : 'text/plain');
        try {
            const t = await text(f.f); g.textContent = '';
            if (ext === 'html') { const o = document.createElement('iframe'); o.sandbox = 'allow-scripts allow-popups'; o.title = nm; o.srcdoc = t; g.append(o); g.classList.add('fr'); }   // 따로 떼어서 (이 화면의 열쇠를 못 만지게)
            else { const p = document.createElement('pre'); p.textContent = t; g.append(p); }
        } catch (e) { g.innerHTML = '<p class="none">받지 못했어요</p>'; }
    }

    /* ---------------- 잠금 화면 ---------------- */
    function askPw() {
        return new Promise(ok => {
            let rk = false;
            app.innerHTML = `<div class="lock">${STAR}<h1>4</h1><form><input id="pw" type="password" placeholder="비밀번호" aria-label="비밀번호" autocomplete="current-password" autocapitalize="off" spellcheck="false"><button class="enter" aria-label="열기">↘</button></form><p class="err" role="alert">${cfg.hint ? esc(cfg.hint) : ''}</p><button class="tx rk">복구 키로 열기</button></div>`;
            const i = $('#pw'), b = $('.enter'), f = $('form');
            $('.rk').onclick = e => { rk = !rk; i.value = ''; i.type = rk ? 'text' : 'password'; i.placeholder = rk ? '복구 키' : '비밀번호'; e.target.textContent = rk ? '비밀번호로 열기' : '복구 키로 열기'; i.focus(); };
            f.onsubmit = async e => {
                e.preventDefault(); if (!i.value || b.disabled) return; b.disabled = true; f.classList.add('busy'); $('.err').textContent = '';
                try {
                    const raw = rk ? V.unb64(i.value) : await V.unwrapWithPassword(cfg, i.value);
                    if (raw.length !== 32 || !await V.checkKey(cfg, await V.importDek(raw, false))) throw 0;
                    K = await V.saveKey(SCOPE, raw).catch(() => V.importDek(raw, false)); raw.fill(0);
                    $('.lock').classList.add('off'); setTimeout(ok, still.matches ? 0 : 380);
                } catch (x) {
                    await new Promise(r => setTimeout(r, 500)); b.disabled = false; f.classList.remove('busy'); $('.err').textContent = rk ? '복구 키가 맞지 않아요' : '비밀번호가 맞지 않아요';
                    if (!still.matches) f.animate([0, -7, 6, -4, 2, 0].map(x => ({ transform: `translateX(${x}px)` })), { duration: 320, easing: 'ease-out' }); i.select();
                }
            };
            if (!touch.matches) i.focus();
        });
    }

    /* ---------------- 시작 ---------------- */
    const remembered = async c => { const k = await V.loadKey(SCOPE).catch(() => null); if (k && await V.checkKey(c, k)) { K = k; return true; } return false; };
    const getCfg = async () => { for (const u of ['vault.json', RAW + 'vault.json']) { const r = await fetch(u, { cache: 'no-cache' }).catch(() => null); if (r && r.ok) return r.json(); } throw 0; };
    try { cfg = JSON.parse(ls('four_cfg') || 'null'); } catch (e) {}
    const fresh = getCfg(); fresh.then(c => ls('four_cfg', JSON.stringify(c))).catch(() => {});
    if (!(cfg && await remembered(cfg).catch(() => false))) {
        try { cfg = await fresh; } catch (e) { if (!cfg) return fail('연결을 확인하지 못했어요'); }
        if (!await remembered(cfg).catch(() => false)) await askPw();
    }
    try { D = JSON.parse(new TextDecoder().decode(await open('index'))); } catch (e) { return fail('내용을 받지 못했어요'); }
    D.p.forEach((p, i) => { byId[p.id] = '#p' + i; }); D.g.forEach((g, i) => { byId[g.id] = gh(i); });

    app.innerHTML = `<header class="bar"><a class="logo" href="#">four</a><nav aria-label="메뉴">${NAV.map(([k, n]) => `<a href="#${k}" data-k="${k}">${n}</a>`).join('')}</nav></header><main></main><footer><i class="code" aria-hidden="true"></i><span>© ↘</span></footer>`;
    app.addEventListener('click', e => {
        const t = e.target.closest('[data-dl],[data-z],[data-s],[data-f],a[href^="#"]'); if (!t) return;
        if (t.dataset.dl) { e.preventDefault(); const [n, nm] = D.dl[t.dataset.dl]; return save(n, nm, MIME.zip); }
        if (t.dataset.z) { const L = [...new Set($$('[data-z]').map(x => x.dataset.z))]; return view(L.map(a => [a, '']), L.indexOf(t.dataset.z)); }
        if (t.dataset.s) { const [i, j] = t.dataset.s.split(',').map(Number); return view(D.show[i].s, j); }
        if (t.dataset.f) return file(+t.dataset.f);
        if (e.metaKey || e.ctrlKey || e.shiftKey) return;
        if (t.getAttribute('href') === (location.hash || '#')) { e.preventDefault(); return scrollTo({ top: 0, behavior: still.matches ? 'auto' : 'smooth' }); }
        if (t.matches('.op')) from = $('.ph', t);
        if (t.getAttribute('href') === '#') { e.preventDefault(); history.pushState(null, '', SCOPE); go(); }
    });
    app.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.dataset.z) { e.preventDefault(); e.target.click(); } });
    let tap = 0; addEventListener('click', () => { tap = Date.now(); }, true);
    addEventListener('popstate', () => { if (shut) return shut(); if (Date.now() - tap > 400) back = true; if (location.hash !== cur) go(); });
    go(); pen();
})();
