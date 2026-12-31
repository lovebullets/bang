/* ==========================================================================
   tool.js — four 툴바 (four.js 가 비밀번호를 푼 뒤에 부름)
   - 툴바는 뱅.love 것 그대로: 동그라미 · 메뉴 · 드래그 바 · 꾸미기 바 · 형광펜 모음 · 보기 설정 카드 · 되돌리기 = caveduck/kit.js · caveduck.css · 칠하기 = luvlog/marks.js (여기는 메뉴와 저장만 · 모양을 고칠 땐 kit.js 에서)
   - 원문은 안 바꿈: 칠한 자리만 따로 기억 { v:1, mk:{ 글: [칠한 것] }, x:{ 지운 id: 때 }, vw:{ at, v:{ fs lh ls gp sx ff ta nc } }, ed:{ 글: { 고친 덩어리 } } } (ed = edit.js) · 글 = 'p:<글 id>' · 'g:<탭 이름>'
   - 보기 설정은 글에만 · 가이드(티팟 html 소개글)는 html 그대로라 보기 설정이 없음 (사용자 뜻)
   - 저장: 늘 이 기기에(four 열쇠로 잠가 localStorage four_marks) + 토큰이 있는 기기는 data/marks 에도(잠김 · 잠깐 모아 커밋 하나) → 다른 기기와 맞춤 (id 마다 늦게 고친 쪽 · merge)
   ========================================================================== */
import * as K from 'https://xn--oi3b.love/caveduck/kit.js?v=14';
import { grab, put, wipe, paint, clear, isHl } from 'https://xn--oi3b.love/luvlog/marks.js?v=2';
import { units, on as editOn } from './edit.js?v=1';   // 글 고치기

const ENG = 'https://xn--oi3b.love/', LS = 'four_marks', I = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const load = (tag, o) => new Promise(ok => { const e = Object.assign(document.createElement(tag), o); e.onload = e.onerror = ok; document.head.append(e); });
const cl = o => JSON.parse(JSON.stringify(o)), same = (a, b) => JSON.stringify(a) === JSON.stringify(b), iso = () => new Date().toISOString();

const blank = () => ({ v: 1, mk: {}, x: {}, vw: { at: '', v: {} }, ed: {} });
export function merge(a, b) {
    const o = blank(), old = new Date(Date.now() - 180 * 864e5).toISOString(), all = {};
    [a, b].forEach(s => { if (!s) return; Object.entries(s.x || {}).forEach(([k, t]) => { if (t > old && t > (o.x[k] || '')) o.x[k] = t; }); if (s.vw && (s.vw.at || '') > o.vw.at) o.vw = cl(s.vw); Object.entries(s.mk || {}).forEach(([d, l]) => l.forEach(m => { const w = all[m.id]; if (!w || m.at > w[1].at) all[m.id] = [d, m]; })); });
    Object.values(all).forEach(([d, m]) => { if (m.at > (o.x[m.id] || '')) (o.mk[d] = o.mk[d] || []).push(m); });
    Object.values(o.mk).forEach(l => l.sort((p, q) => p.at < q.at ? -1 : p.at > q.at ? 1 : p.id < q.id ? -1 : 1));
    [a, b].forEach(s => Object.entries(s && s.ed || {}).forEach(([d, m]) => Object.entries(m).forEach(([k, e]) => { const w = o.ed[d] = o.ed[d] || {}; if (!w[k] || e.at > w[k].at) w[k] = e; })));   // 고친 글 = 덩어리마다 늦은 쪽
    o.ed = Object.fromEntries(Object.keys(o.ed).sort().map(d => [d, Object.fromEntries(Object.keys(o.ed[d]).sort().map(k => [k, o.ed[d][k]]))]));
    const s = {}; Object.keys(o.mk).sort().forEach(k => { s[k] = o.mk[k]; }); o.mk = s; const x = {}; Object.keys(o.x).sort().forEach(k => { x[k] = o.x[k]; }); o.x = x; return o;
}

export async function start(F) {   // F = four.js 가 넘기는 것 { C, V, key, note, esc, get(최신 data/marks 바이트), name(글) → [제목, 주소, 어디], title(글, 고친 제목 | null) }
    const { C, V, key, note, esc } = F, FILE = C.dir + 'data/marks', tok = () => { try { return localStorage.getItem('bang_gh_token') || ''; } catch (e) { return ''; } };
    document.documentElement.dataset.theme = 'dark';
    await Promise.all(['caveduck/base.css?v=1', 'caveduck/caveduck.css?v=54'].map(h => load('link', { rel: 'stylesheet', href: ENG + h })));
    load('script', { src: ENG + 'scroll-hide.js?v=2' });
    const box = document.createElement('div'); box.className = 'cv'; box.id = 'ft'; document.body.append(box);
    box.innerHTML = K.penHtml([], { hint: '글을 드래그하면 글자 서식이 나와요 · 다 하면 ✓', more: K.B('act', 'copy', K.KSVG.copy, '', ' aria-label="복사"') });
    let ED = null;   // 고치는 중 { d, h(edit.js), old 잠깐 저장하기 전 값 }
    const id = k => box.querySelector('#' + k), FAB = id('cv-fab'), FABX = id('cv-fabx'), MENU = id('cv-menu'), POP = id('cv-pop'), SB = id('cv-sb'), bars = [POP, SB]; FAB.hidden = false;
    const fit = () => { const b = bars.find(x => !x.hidden), v = window.visualViewport, kb = ED && v ? Math.max(0, Math.round(innerHeight - v.height - v.offsetTop)) : 0; box.style.setProperty('--cv-sbh', (b ? b.offsetHeight : kb) + 'px'); box.classList.toggle('ft-bar', !!(b || ED)); };   // 고치는 중 = ✓ 가 키보드 위로
    if (window.visualViewport) ['resize', 'scroll'].forEach(n => visualViewport.addEventListener(n, () => ED && fit()));
    bars.forEach(b => { K.glassBar(b); new ResizeObserver(fit).observe(b); new MutationObserver(fit).observe(b, { attributes: true, attributeFilter: ['hidden'] }); ['pointerdown', 'mousedown'].forEach(n => b.addEventListener(n, e => { if (e.target.closest('button')) e.preventDefault(); })); });
    document.addEventListener('sc-hide', e => box.classList.toggle('cv-sdown', e.detail.off && !box.classList.contains('ft-bar')));

    /* ---------- 저장 ---------- */
    let S = blank(), CUR = null, SEL = null, ST = null, timer = 0, sent = '';   // CUR 지금 글 { d, root } · SEL 고른 곳 · ST 꾸미는 중 { l, was, back, fwd }
    const td = new TextDecoder(), unseal = async b => JSON.parse(td.decode(await V.open(key(), b))), of = d => S.mk[d] || [];
    try { const t = localStorage.getItem(LS); if (t) S = merge(await unseal(V.unb64(t)), null); } catch (e) {}
    let wr = Promise.resolve(); const keep = () => { wr = wr.then(async () => { const b = await V.sealBytes(key(), new TextEncoder().encode(JSON.stringify(S))); try { localStorage.setItem(LS, V.b64(b)); } catch (e) { note('이 기기에 저장할 자리가 없어요'); } }).catch(() => note('저장하지 못했어요')); return wr; };
    let REPO = null; async function repo() {
        if (!window.ghdb) await load('script', { src: ENG + 'ghdb.js?v=27' });
        if (!window.ghdb) throw new Error('저장 엔진을 못 불러왔어요');
        return REPO = REPO || window.ghdb.makeRepo({ owner: C.owner, name: C.repo, label: C.repo, noStore: true, token: tok, onBadToken: () => window.ghdb.setToken(''), openText: async b => td.decode(await V.open(key(), b)),
            seal: (p, t) => V.sealText(key(), t), sealBytes: (p, b) => V.sealBytes(key(), b), guard() { if (!tok()) throw new Error('토큰이 없어요'); } });   // 무엇이든 늘 four 열쇠로 잠가서만
    }
    async function push() {
        clearTimeout(timer); timer = 0; if (!tok()) return; const now = JSON.stringify(S); if (now === sent) return;
        const r = await repo(), out = await r.commit('four: 저장', {}, { [FILE]: { fallback: null, mutate: o => merge(o, S) } });
        take(out[FILE]); sent = JSON.stringify(out[FILE]);
    }
    const save = () => { keep(); clearTimeout(timer); if (tok()) timer = setTimeout(() => K.later(push), 2500); };
    document.addEventListener('visibilitychange', () => { if (!document.hidden) return; if (ED) draft(); if (timer) K.later(push); });
    function take(o) { const n = merge(S, o); if (same(n, S)) return; const v = !same(n.vw, S.vw); S = n; keep(); titles(); repaint(); if (v) wear(); if (sheet) drawSheet(); }
    // 글 하나의 칠한 목록을 통째로 바꿈 (빠진 것 = 지운 표시)
    function set(d, l) {
        const t = iso(), was = of(d); was.forEach(m => { if (!l.some(x => x.id === m.id)) S.x[m.id] = t; });
        l = l.map(m => { const w = was.find(x => x.id === m.id); if (w && same(w, m)) return m; return Object.assign({}, m, w || S.x[m.id] ? { at: t } : {}); });
        l.forEach(m => { if (S.x[m.id] >= m.at) m.at = new Date(+new Date(S.x[m.id]) + 1).toISOString(); }); if (l.length) S.mk[d] = l; else delete S.mk[d];
        repaint(); if (sheet) drawSheet(); save();
    }
    const H = K.makeHist({ note: t => /어요 · /.test(t) || note(t), toast: t => K.undoBar(box, H, t) });
    function change(d, l, label) { const a = cl(of(d)), b = cl(l); if (same(a, b)) return; set(d, l); H.rec(label, () => set(d, cl(a)), () => set(d, cl(b))); }

    /* ---------- 칠하기 ---------- */
    const repaint = () => { if (ED || !CUR || !CUR.root.isConnected) return; dressEd(); paint(CUR.root, ST ? ST.l : of(CUR.d), true); };
    const mode = m => { SB.hidden = !m; SB.querySelectorAll('.cv-sbr').forEach(r => { r.hidden = r.dataset.for !== m; }); };
    const on = v => { FAB.classList.toggle('on', v); FABX.hidden = !v; }, unsel = () => { try { getSelection().removeAllRanges(); } catch (e) {} SEL = null; POP.hidden = true; if (ST) mode('none'); };
    let st = 0; document.addEventListener('selectionchange', () => { clearTimeout(st); st = setTimeout(() => {
        if (!CUR || !CUR.root.isConnected) return; const s = getSelection(), r = s.rangeCount && !s.isCollapsed ? s.getRangeAt(0) : null;
        if (ED) return void (POP.hidden = true); SEL = r && r.intersectsNode(CUR.root) ? grab(CUR.root, r) : null; if (ST) mode(SEL ? 'sel' : 'none'); else POP.hidden = !SEL;
    }, 200); });
    POP.addEventListener('click', e => {
        const b = e.target.closest('[data-act]'); if (!b) return; const a = b.dataset.act, k = { pm: 'm', pp: 'p', fb: 'b', fi: 'i', fu: 'u', fs: 's' }[a] || a;
        if (a === 'pundo' || a === 'predo') { H.step(a === 'predo'); return unsel(); } if (!SEL || !CUR) return;
        if (a === 'copy') navigator.clipboard.writeText(SEL.t).then(() => note('복사했어요'), () => note('복사하지 못했어요')); else if (a === 'erase') change(CUR.d, wipe(of(CUR.d), SEL), '지움'); else change(CUR.d, put(of(CUR.d), SEL, k), isHl(k) ? '형광펜' : '꾸미기');
        unsel();
    });
    box.addEventListener('click', e => { const b = e.target.closest('#cv-undo [data-act]'); if (!b) return; if (b.dataset.act === 'undo-x') id('cv-undo').hidden = true; else H.step(b.dataset.act === 'predo'); });
    // 형광펜 누르기 = 지울까요
    document.addEventListener('click', async e => {
        const m = e.target.closest && e.target.closest('[data-lvm]'); if (!m || ST || ED || !CUR || !CUR.root.contains(m) || !getSelection().isCollapsed) return; const h = of(CUR.d).find(x => x.id === m.dataset.lvm); if (!h || !isHl(h.k)) return;
        e.preventDefault(); e.stopPropagation(); const d = CUR.d; if (await K.ask('이 형광펜을 지울까요?')) change(d, of(d).filter(x => x.id !== h.id), '형광펜 지움');
    }, true);
    // 꾸미기: ✓ 로 한꺼번에 · ✕ 버리기
    function style() { const u = id('cv-undo'); if (u) u.hidden = true; ST = { l: cl(of(CUR.d)), back: [], fwd: [] }; ST.was = JSON.stringify(ST.l); POP.hidden = true; on(true); mode('none'); }
    async function done(ok) { if (!ST) return; const s = ST, dirty = JSON.stringify(s.l) !== s.was; if (!ok && dirty && !await K.ask('꾸민 것을 버릴까요?')) return; ST = null; on(false); mode(''); if (ok && dirty) change(CUR.d, s.l, '꾸미기'); else repaint(); }
    function op(k, v) {
        if (!ST) return; if (k === 'undo' || k === 'redo') { const [a, b] = k === 'undo' ? [ST.back, ST.fwd] : [ST.fwd, ST.back]; if (a.length) { b.push(ST.l); ST.l = a.pop(); repaint(); } return; }
        if (!SEL) return; ST.back.push(ST.l); ST.fwd = []; ST.l = k === 'clear' ? wipe(ST.l, SEL) : put(ST.l, SEL, k === 'fg' || k === 'bg' ? k + ':' + v : k); repaint();
    }
    SB.addEventListener('click', e => { const b = e.target.closest('button[data-s]'); if (b) op(b.dataset.s); }); SB.addEventListener('change', e => { if (e.target.dataset.s) op(e.target.dataset.s, e.target.value); });

    /* ---------- 글 고치기 (그 자리에서 · edit.js) ---------- */
    const edOf = d => S.ed[d] || {}, edN = d => Object.values(edOf(d)).filter(e => e.h != null).length;
    function dressEd() { const m = edOf(CUR.d); CUR.u.forEach(u => { const e = m[u.k], h = e && e.h != null ? e.h : u.html; if (h === u.cur) return; u.el.innerHTML = h; u.cur = h; u.el.classList.toggle('ft-nil', !h); }); }
    const plain = h => { const t = document.createElement('template'); t.innerHTML = h.replace(/<br[^>]*>/g, ' '); return t.content.textContent.trim(); };
    const titles = () => Object.entries(S.ed).forEach(([d, m]) => Object.values(m).forEach(e => { if (e.w === 't') F.title(d, e.h == null ? null : plain(e.h)); }));
    function putEd(d, ch) { const t = iso(), m = S.ed[d] = S.ed[d] || {}; Object.entries(ch).forEach(([k, e]) => { m[k] = Object.assign({}, e, { at: m[k] && m[k].at >= t ? new Date(+new Date(m[k].at) + 1).toISOString() : t }); }); titles(); repaint(); save(); }
    const edWas = (d, ch) => Object.fromEntries(Object.entries(ch).map(([k, e]) => { const o = edOf(d)[k]; return [k, Object.assign({ h: o ? o.h : null }, e.w ? { w: e.w } : {})]; }));
    function changeEd(d, ch, label, was) { const n = Object.keys(ch).length; if (!n) return; was = was || edWas(d, ch); putEd(d, ch); H.rec(label, () => putEd(d, was), () => putEd(d, ch)); }
    const collect = () => Object.fromEntries(ED.h.diff().map(([u, h]) => [u.k, Object.assign({ h: h === u.html ? null : h }, u.el.tagName === 'H1' ? { w: 't' } : {})]));
    function edit() { const u = id('cv-undo'); if (u) u.hidden = true; unsel(); clear(CUR.root); if (!CUR.u.length) return note('고칠 글이 없어요'); ED = { d: CUR.d, h: editOn(CUR.root, CUR.u) }; on(true); fit(); note('글을 눌러서 바로 고치고 ✓'); }
    function draft() { const ch = collect(); if (!Object.keys(ch).length) return; ED.old = Object.assign(edWas(ED.d, ch), ED.old); putEd(ED.d, ch); }   // 앱을 내리면 그때까지 고친 것도 저장
    async function edDone(ok, quiet) {
        if (!ED) return; const ch = collect(), n = Object.keys(ch).length; if (!ok && n && !await K.ask('고친 것을 버릴까요?')) return; if (!ED) return;
        const e = ED; e.h.off(); ED = null; on(false); fit();
        if (ok) { const all = Object.assign({}, e.old ? Object.fromEntries(Object.keys(e.old).map(k => [k, edOf(e.d)[k]])) : {}, ch); changeEd(e.d, all, '글 고침', e.old && Object.assign(edWas(e.d, ch), e.old)); if (n && !quiet) note('고쳤어요 · ' + n + '곳'); } else if (e.old) putEd(e.d, e.old);
        repaint();
    }
    async function orig() { const d = CUR.d, m = edOf(d), ch = {}; if (!await K.ask('이 글에서 고친 ' + edN(d) + '곳을 전부 원문으로 되돌릴까요?')) return; Object.keys(m).forEach(k => { if (m[k].h != null) ch[k] = Object.assign({ h: null }, m[k].w ? { w: m[k].w } : {}); }); changeEd(d, ch, '원문으로'); }

    /* ---------- 형광펜 모음 ---------- */
    let sheet = null, hf = '', row = null;
    const all = () => Object.entries(S.mk).flatMap(([d, l]) => F.name(d) ? l.filter(m => isHl(m.k)).map(m => ({ id: m.id, c: m.k.slice(2), text: m.t, vis: m.t, at: m.at, d })) : []);
    const drawSheet = () => { sheet.querySelector('.emb-shc').innerHTML = K.hlBox({ all: all(), f: hf, open: true, rowOpen: row, go: '그 글로', empty: '글에서 드래그 → 민트/핑크', sub: h => { const [t, , w] = F.name(h.d); return esc(t) + (w ? ' · ' + esc(w) : ''); } }); };
    function hls() {
        if (sheet) { sheet.remove(); sheet = null; return; }
        sheet = document.createElement('div'); sheet.className = 'emb-sheet'; sheet.innerHTML = `<div class="emb-sh" role="dialog" aria-label="형광펜 모음"><header><b>형광펜 모음</b><button type="button" class="emb-shx" aria-label="닫기">${I('<path d="M6 6l12 12M18 6L6 18"/>')}</button></header><div class="cv emb-shc"></div></div>`; document.body.append(sheet); drawSheet();
        sheet.addEventListener('click', e => {
            if (e.target === sheet || e.target.closest('.emb-shx')) return hls(); const r = K.rowTap(sheet, e); if (r) { row = r.on ? r.id : null; return; }
            const b = e.target.closest('[data-act]'); if (!b) return; e.preventDefault(); const a = b.dataset.act, h = all().find(x => x.id === b.dataset.v); if (a === 'hlf') { hf = b.dataset.v; return drawSheet(); } if (!h) return;
            if (a === 'hl-swap') change(h.d, of(h.d).map(m => m.id === h.id ? Object.assign({}, m, { k: h.c === 'm' ? 'hlp' : 'hlm' }) : m), '형광펜 색'); if (a === 'hl-del') change(h.d, of(h.d).filter(m => m.id !== h.id), '형광펜 지움');
            if (a === 'hl-go') { hls(); location.hash = F.name(h.d)[1]; goto(h); }
        });
    }
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && sheet) hls(); });
    function goto(h) {   // 글이 열릴 때까지 기다렸다가 그 자리로 (접힌 칸은 폄)
        const t0 = Date.now(); (function f() {
            const m = CUR && CUR.d === h.d && CUR.root.isConnected && CUR.root.querySelector(`[data-lvm="${h.id}"]`); if (!m) return void (Date.now() - t0 < 8000 && setTimeout(f, 150));
            for (let p = m.parentElement; p; p = p.parentElement) if (p.tagName === 'DETAILS') p.open = true;
            setTimeout(() => { m.scrollIntoView({ block: 'center' }); m.classList.add('ft-flash'); setTimeout(() => m.classList.remove('ft-flash'), 1800); }, 350);
        })();
    }

    /* ---------- 보기 설정 ---------- */
    const wide = matchMedia('(min-width: 900px)'), def = () => ({ fs: wide.matches ? 14.5 : 13.5, lh: 1.8, ls: -.01, gp: 1, sx: 0, ff: 'sans', ta: 'left', nc: '' });
    function dress(e, v) {   // 글 (값이 있는 칸만)
        const s = (k, x) => x == null || x === '' ? e.style.removeProperty(k) : e.style.setProperty(k, x), u = (k, t) => v[k] == null || v[k] === '' ? '' : v[k] + t;
        s('--r-fs', u('fs', 'px')); s('--r-lh', u('lh', '')); s('--r-ls', u('ls', 'em')); s('--r-gp', u('gp', 'em')); s('--r-sx', u('sx', 'px')); s('--r-ta', v.ta); s('--r-nc', v.nc); const f = v.ff && v.ff !== 'sans' && K.FONTS[v.ff]; if (f) K.fontLoad(v.ff); s('--r-ff', f ? f[1] : '');
    }
    const wear = () => { const m = document.querySelector('main'), v = S.vw.v || {}; if (!m) return; dress(m, v); };
    function setV(v) { S.vw = { at: iso(), v }; wear(); save(); }
    function view() {
        const was = cl(S.vw.v || {});
        const p = CUR && ([...CUR.root.querySelectorAll('.body p:not(.gap), .pro p')].find(x => x.textContent.trim().length > 20 && !x.closest('.song')) || CUR.root.querySelector('header q')), t = ((p && p.textContent.trim()) || 'four').slice(0, 90);
        K.viewCard({ title: '보기 설정', sub: '글 전부 · 저장 눌러야 반영', v: was, def: def(), prevCls: 'ft-prev', prev: `<div class="body"><p>${esc(t)}</p><p>${esc(t)}</p></div>`, apply: dress,
            rows: [['h', '글자'], ['rng', 'fs', '크기', 11, 21, .5, 'px'], ['seg', 'ff', '글꼴', Object.entries(K.FONTS).map(([k, x]) => [k, x[0]])], ['seg', 'ta', '정렬', [['left', '왼쪽'], ['justify', '양쪽']]], ['sw', 'nc', '색', ['#ffffff', '#d6d6d6', '#a8a8ad', '#4ccfc4', '#ffd9a0']], ['h', '간격'], ['rng', 'lh', '행간', 1.2, 2.4, .05], ['rng', 'ls', '자간', -.08, .12, .01, 'em'], ['rng', 'gp', '문단 사이', 0, 3, .05, 'em'], ['rng', 'sx', '양옆 여백', 0, 36, 1, 'px']],
            save: x => { const n = cl(x); if (same(n, was)) return; setV(n); H.rec('보기 설정', () => setV(cl(was)), () => setV(cl(n))); } });
    }

    /* ---------- ✎ 메뉴 ---------- */
    const menu = () => K.menuHtml([...(CUR ? [['style', '꾸미기', '드래그 → 색 · 형광 · 굵게'], ['edit', '글 고치기', '키보드로 직접'], ...(edN(CUR.d) ? [['orig', '원문으로', '고친 ' + edN(CUR.d) + '곳 되돌리기']] : [])] : []), ['hls', '형광펜 모음', all().length + '개'], ...(CUR && CUR.d[0] === 'g' ? [] : [['view', '보기 설정', '글자 · 행간 · 간격 · 미리보기']]), ...(H.back.length ? [['undo', '되돌리기', esc(H.back[H.back.length - 1].label)]] : []), ...(H.fwd.length ? [['redo', '다시하기', esc(H.fwd[H.fwd.length - 1].label)]] : []), ...(tok() ? [] : [['tok', '다른 기기와 맞추기', '지금은 이 기기에만 저장돼요']])]);
    FAB.addEventListener('click', () => { if (ED) return edDone(true); if (ST) return done(true); if (MENU.hidden) MENU.innerHTML = menu(); MENU.hidden = !MENU.hidden; }); FABX.addEventListener('click', () => ED ? edDone(false) : done(false));
    MENU.addEventListener('click', e => {
        const b = e.target.closest('[data-mode]'), k = b && b.dataset.mode; if (!k) return; MENU.hidden = true;
        if (k === 'style' && CUR) style(); if (k === 'edit' && CUR) edit(); if (k === 'orig' && CUR) orig(); if (k === 'hls') hls(); if (k === 'view') view(); if (k === 'undo') H.step(0); if (k === 'redo') H.step(1);
        if (k === 'tok') repo().then(() => window.ghdb.askToken()).then(t => { if (t) K.later(sync); }).catch(x => note(x.message));
    });
    document.addEventListener('click', e => { if (!MENU.hidden && !e.target.closest('#ft')) MENU.hidden = true; }, true);

    async function sync() {   // 저장소 것 받아 맞추고 · 여기에만 있는 것은 올림
        let o = null; if (tok()) o = await (await repo()).readJSON(FILE, null); else { const b = await F.get(); if (b) o = await unseal(b); }
        if (o) take(o); if (tok() && !same(merge(o, null), S)) await push();
    }
    sync().catch(e => console.warn('[four]', e.message)); wide.addEventListener('change', wear);
    titles();
    return { show(d, root) { if (ED) edDone(true, true); if (ST) { ST = null; mode(''); on(false); } SEL = null; POP.hidden = MENU.hidden = true; CUR = d ? { d, root, u: units(root) } : null; wear(); repaint(); } };
}
