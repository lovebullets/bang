/* ==========================================================================
   되돌리기 · 다시 = 공통 엔진 (bang · white 같이 · 앞으로 '되돌리기'가 필요하면 이걸 씀)
   - 저장은 ghdb.commit 으로만 하면 자동으로 기록됨 (ghdb 가 커밋 끝날 때 'ghdb-commit' 이벤트 → 여기서 바뀐 곳만 기억)
     글쓰기 · 수정 · 삭제 · 집안일 · 형광펜 · 메시지 … 어디서 했든 맨 최근 것부터
   - 사이트마다 따로: 기록은 그 사이트 맨 위 창에만 (같은 사이트 iframe 은 같이) → white 에서 되돌려도 bang 건 안 건드림
   - 되돌리기 = 그 커밋에서 바뀐 곳만 거꾸로 (그 뒤 다른 곳이 바뀐 건 그대로 · 목록은 id 로 맞춤)
     같이 바뀐 파일(글 본문 · 사진 등)은 그 전 커밋의 파일로 · 그 행동으로 새로 생긴 JSON 파일은 지움
   - 알림: 위에 유리 배너 (glass-toast.js) '되돌렸어요 · 무엇' + 다시 버튼
   - 쓰는 법
       mount({ anchors: ['메뉴 버튼 셀렉터', …], refresh }) : 메뉴 아이콘 밑 작은 되돌리기 · 다시 (보이는 첫 메뉴 버튼 따라감)
       undo() · redo() · can() → { undo, redo, label } · on(fn) 바뀔 때
       skip(/메시지/) : 이 커밋 메시지는 기록 안 함 (자동 저장 같은 것) · 기본: 되돌리기 · 다시 · '자동'
       알림에 나오는 이름 = 커밋 메시지 (공개 커밋엔 safeMsg 로 줄어도 알림엔 원래 글)
   - 기록은 기기 메모리에만 (새로고침하면 비움 · 내용이 기기에 남지 않게)
   ========================================================================== */
import { toast } from './glass-toast.js?v=1';
const MAX = 30, JOIN = [/^휴지통$/];   // 휴지통 맡기기는 바로 앞 행동(지우기)과 한 묶음
const W = (() => { try { if (window.top !== window && window.top.location.origin === location.origin) return window.top; } catch (e) {} return window; })();
const H = W.__bangUndo || (W.__bangUndo = { u: [], r: [], fns: [], skip: [/^(되돌리기|다시 하기)/, /자동/], busy: 0, refresh: null });

const isObj = x => !!x && typeof x === 'object' && !Array.isArray(x);
const eq = (a, b) => a === b || JSON.stringify(a) === JSON.stringify(b);
const cl = x => x === undefined ? undefined : JSON.parse(JSON.stringify(x));
const idOf = x => isObj(x) && (typeof x.id === 'string' || typeof x.id === 'number') ? String(x.id) : null;
const idArr = a => Array.isArray(a) && a.every(x => idOf(x) != null) && new Set(a.map(idOf)).size === a.length;
const IDA = '\u0000ida';

// 바뀐 곳만 남김 → [전, 후] (객체는 다른 칸만 · id 있는 목록은 생긴 것 · 없어진 것(앞 id) · 고친 것 · 순서)
export function prune(b, a) {
    if (isObj(b) && isObj(a)) {
        const ob = {}, oa = {};
        new Set([...Object.keys(b), ...Object.keys(a)]).forEach(k => {
            if (eq(b[k], a[k])) return;
            if (k in b && k in a) { const [x, y] = prune(b[k], a[k]); ob[k] = x; oa[k] = y; }
            else if (k in b) ob[k] = b[k]; else oa[k] = a[k];
        });
        return [ob, oa];
    }
    if (Array.isArray(b) && Array.isArray(a) && (b.length || a.length) && idArr(b) && idArr(a)) {
        const mb = new Map(b.map(x => [idOf(x), x])), ma = new Map(a.map(x => [idOf(x), x]));
        const ob = { [IDA]: 1, l: [] }, oa = { [IDA]: 1, l: [] };
        b.forEach((x, i) => {
            const id = idOf(x);
            if (!ma.has(id)) ob.l.push({ id, v: x, prev: i ? idOf(b[i - 1]) : null });
            else if (!eq(x, ma.get(id))) { const [p, q] = prune(x, ma.get(id)); ob.l.push({ id, v: p, ch: 1 }); oa.l.push({ id, v: q, ch: 1 }); }
        });
        a.forEach((x, i) => { const id = idOf(x); if (!mb.has(id)) oa.l.push({ id, v: x, prev: i ? idOf(a[i - 1]) : null }); });
        const kb = b.map(idOf).filter(id => ma.has(id)), ka = a.map(idOf).filter(id => mb.has(id));
        if (!eq(kb, ka)) { ob.o = b.map(idOf); oa.o = a.map(idOf); }
        return [ob, oa];
    }
    return [b, a];
}
// 지금 값(cur)에서 from 상태로 바뀐 곳을 to 상태로 (되돌리기: to=전 from=후 · 다시: 반대)
export function apply(cur, to, from) {
    if (isObj(to) && to[IDA] && isObj(from) && from[IDA]) {
        const tm = new Map(to.l.map(x => [x.id, x])), fm = new Map(from.l.map(x => [x.id, x]));
        let arr = Array.isArray(cur) ? cl(cur) : [];
        arr = arr.filter(x => { const f = fm.get(idOf(x)); return !(f && !f.ch); });   // 그 행동으로 생긴 것 → 빼기
        arr = arr.map(x => { const id = idOf(x), t = tm.get(id), f = fm.get(id); return t && t.ch && f && f.ch ? apply(x, t.v, f.v) : x; });   // 고친 것
        to.l.forEach(t => {   // 그 행동으로 없어진 것 → 제자리 (앞 id 뒤 · 못 찾으면 끝)
            if (t.ch || arr.some(x => idOf(x) === t.id)) return;
            let j = 0; if (t.prev != null) { j = arr.findIndex(x => idOf(x) === t.prev) + 1; if (j <= 0) j = arr.length; }
            arr.splice(j, 0, cl(t.v));
        });
        if (to.o) { const pos = new Map(to.o.map((id, i) => [id, i])); const inn = arr.filter(x => pos.has(idOf(x))).sort((x, y) => pos.get(idOf(x)) - pos.get(idOf(y))); let k = 0; arr = arr.map(x => pos.has(idOf(x)) ? inn[k++] : x); }
        return arr;
    }
    if (isObj(to) && isObj(from) && !to[IDA] && !from[IDA]) {
        const res = isObj(cur) ? cl(cur) : {};
        new Set([...Object.keys(to), ...Object.keys(from)]).forEach(k => {
            if (k in to && k in from) { const v = apply(res[k], to[k], from[k]); if (v === undefined) delete res[k]; else res[k] = v; }
            else if (k in to) res[k] = cl(to[k]); else delete res[k];
        });
        return res;
    }
    return cl(to);
}

const emit = () => { H.fns = H.fns.filter(f => { try { f(can()); return true; } catch (e) { return false; } }); };
export function on(fn) { H.fns.push(fn); fn(can()); return () => { H.fns = H.fns.filter(f => f !== fn); }; }
export function can() { const u = H.u[H.u.length - 1], r = H.r[H.r.length - 1]; return { undo: !!u && !H.busy, redo: !!r && !H.busy, label: u ? u.label : '', rlabel: r ? r.label : '' }; }
export function skip(re) { H.skip.push(re); }

// ghdb 가 커밋을 마칠 때마다
function record(d) {
    const msg = String(d.message || '');
    if (H.skip.some(re => re.test(msg))) return;
    const part = { from: d.head, to: d.sha, raw: (d.raw || []).slice(), json: {} };
    Object.keys(d.after || {}).forEach(p => {
        const b = d.before ? d.before[p] : undefined, a = d.after[p];
        if (eq(b, a)) return;
        const [x, y] = prune(b, a);
        part.json[p] = { b: cl(x), a: cl(y), nb: b == null };
    });
    if (!part.raw.length && !Object.keys(part.json).length) return;
    const last = H.u[H.u.length - 1];
    if (last && last.base === d.base && JOIN.some(re => re.test(msg)) && Date.now() - last.t < 30000) { last.parts.push(part); return emit(); }
    H.u.push({ label: msg.replace(/^[a-z]+:\s*/i, ''), base: d.base, name: String(d.base || '').split('/').pop(), repo: d.repo, parts: [part], t: Date.now() });
    if (H.u.length > MAX) H.u.shift();
    H.r = []; emit();
}
window.addEventListener('ghdb-commit', e => { try { record(e.detail || {}); } catch (er) { console.warn('[undo]', er); } });

// 되돌릴 저장소: 맨 위 창의 같은 저장소가 있으면 그걸로 (iframe 이 닫혀도)
function pick(e) {
    try { const g = W.ghdb, r = g && g.repo(e.name); if (r && r.base === e.base) return r; } catch (er) {}
    try { const r = window.ghdb && window.ghdb.repo(e.name); if (r && r.base === e.base) return r; } catch (er) {}
    return e.repo;
}
async function shaAt(repo, path, ref) {
    const m = await repo.api('/contents/' + path.split('/').map(encodeURIComponent).join('/') + '?ref=' + ref, { allow404: true });
    return m && !Array.isArray(m) && m.sha ? m.sha : null;
}
async function run(back) {
    const from = back ? H.u : H.r, to = back ? H.r : H.u, e = from[from.length - 1];
    if (!e || H.busy) return;
    H.busy = 1; emit();
    try {
        const repo = pick(e), parts = back ? e.parts.slice().reverse() : e.parts, files = {}, json = {}, by = {};
        for (const p of parts) for (const f of p.raw) files[f] = await shaAt(repo, f, back ? p.from : p.to);
        parts.forEach(p => Object.entries(p.json).forEach(([path, d]) => (by[path] = by[path] || []).push(d)));
        for (const [path, ds] of Object.entries(by)) {
            if (back && ds[0].nb) { files[path] = null; continue; }   // 그 행동으로 생긴 파일 → 지움
            json[path] = { fallback: null, mutate: cur => ds.reduce((c, d) => back ? apply(c, d.b, d.a) : apply(c, d.a, d.b), cur) };
        }
        await repo.commit(back ? '되돌리기' : '다시 하기', files, json);
        from.pop(); to.push(e);
        H.busy = 0; emit();
        toast(back ? '되돌렸어요' : '다시 했어요', { description: e.label, action: { label: back ? '다시' : '되돌리기', onClick: () => run(!back) } });
        if (H.refresh) try { H.refresh(); } catch (er) {}
    } catch (er) {
        H.busy = 0; emit();
        toast(back ? '되돌리지 못했어요' : '다시 하지 못했어요', { description: (er && er.message) || String(er) });
    }
}
export const undo = () => run(true), redo = () => run(false);

// 메뉴 아이콘 밑 작은 버튼 (보이는 첫 메뉴 버튼을 따라감 · 없으면 숨김)
const SV = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const BCSS = `.bu-bar{position:fixed;z-index:998;display:flex;flex-direction:column;gap:4px;transform:translateX(-50%);transition:opacity .2s ease}
.bu-bar[hidden]{display:none}
.bu-bar button{width:26px;height:26px;padding:0;border:0;border-radius:8px;display:grid;place-items:center;color:inherit;background:rgba(127,127,127,.13);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);cursor:pointer;-webkit-tap-highlight-color:transparent;transition:opacity .2s ease,transform .15s ease}
.bu-bar button:active{transform:scale(.92)}
.bu-bar button:disabled{opacity:.3;cursor:default}
.bu-bar svg{width:14px;height:14px}`;
export function mount(o) {
    o = o || {}; if (W !== window) return;   // iframe 안은 기록만 (버튼 · 알림은 맨 위 창)
    H.refresh = o.refresh || (() => location.reload());
    if (document.querySelector('.bu-bar')) return;
    const st = document.createElement('style'); st.textContent = BCSS; document.head.appendChild(st);
    const bar = document.createElement('div'); bar.className = 'bu-bar'; bar.hidden = true;
    bar.innerHTML = `<button type="button" data-u="1" aria-label="되돌리기" title="되돌리기">${SV('<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>')}</button>` +
        `<button type="button" data-u="0" aria-label="다시" title="다시">${SV('<path d="m15 14 5-5-5-5"/><path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13"/>')}</button>`;
    document.body.appendChild(bar);
    bar.addEventListener('click', e => { const b = e.target.closest('[data-u]'); if (b && !b.disabled) run(b.dataset.u === '1'); });
    const [bu, br] = bar.querySelectorAll('button');
    on(c => { bu.disabled = !c.undo; br.disabled = !c.redo; bu.title = c.label ? '되돌리기: ' + c.label : '되돌리기'; br.title = c.rlabel ? '다시: ' + c.rlabel : '다시'; });
    const vis = el => {
        const r = el.getBoundingClientRect(); if (!r.width || !r.height || r.bottom < 0 || r.top > innerHeight) return null;
        for (let x = el; x && x !== document.documentElement; x = x.parentElement) { const s = getComputedStyle(x); if (s.display === 'none' || s.visibility === 'hidden' || +s.opacity < 0.1) return null; }
        return r;
    };
    const place = () => {
        let r = null; for (const s of o.anchors || []) { for (const el of document.querySelectorAll(s)) if ((r = vis(el))) break; if (r) break; }
        if (!r) { bar.hidden = true; return; }
        bar.hidden = false; bar.style.left = (r.left + r.width / 2) + 'px'; bar.style.top = (r.bottom + 6) + 'px';
    };
    place(); setInterval(place, 400); addEventListener('scroll', place, true); addEventListener('resize', place);
}
