/* ==========================================================================
   되돌리기 · 다시 = 공통 엔진 (bang · white 같이 · 앞으로 '되돌리기'가 필요하면 이걸 씀)
   - 저장은 ghdb.commit 으로만 하면 자동으로 기록됨 (ghdb 가 커밋 끝날 때 'ghdb-commit' 이벤트 → 여기서 바뀐 곳만 기억)
     글쓰기 · 수정 · 삭제 · 집안일 · 형광펜 · 메시지 … 어디서 했든 맨 최근 것부터
   - 사이트마다 따로: 기록은 그 사이트 맨 위 창에만 (같은 사이트 iframe 은 같이) → white 에서 되돌려도 bang 건 안 건드림
   - 되돌리기 = 그 커밋에서 바뀐 곳만 거꾸로 (그 뒤 다른 곳이 바뀐 건 그대로 · 목록은 id 로 맞춤)
     같이 바뀐 파일(글 본문 · 사진 등)은 그 전 커밋의 파일로 · 그 행동으로 새로 생긴 JSON 파일은 지움
   - 화면이 먼저 바뀌고 저장은 뒤에서 (ghdb.hold) · 화면은 'ghdb-undo' 이벤트 { base, name, paths } 를 받아 스스로 다시 그리고 preventDefault
     (안 받으면 mount 의 refresh · 그것도 없으면 저장 뒤 새로고침)
   - 알림: 위에 유리 배너 (glass-toast.js) '되돌렸어요 · 무엇' + 다시 버튼
   - 쓰는 법
       mount({ after, cls, refresh }) : 사이드바 메뉴 ↔ 카테고리 사이 작은 되돌리기 · 다시 (화면에 띄우지 않음)
       undo() · redo() · can() → { undo, redo, label } · on(fn) 바뀔 때
       attach(기록) : ghdb 로 저장 안 하는 화면 (예: 영어 공부 = 드라이브) 의 makeHist 기록을 같은 버튼에 붙임
       skip(/메시지/) : 이 커밋 메시지는 기록 안 함 (자동 저장 같은 것) · 기본: 되돌리기 · 다시 · '자동'
       알림에 나오는 이름 = 커밋 메시지 (공개 커밋엔 safeMsg 로 줄어도 알림엔 원래 글)
   - 기록은 기기 메모리에만 (새로고침하면 비움 · 내용이 기기에 남지 않게)
   ========================================================================== */
import { toast, update } from './glass-toast.js?v=3';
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

const LAST = H.last || (H.last = {}), key = (base, p) => base + '|' + p;   // 마지막으로 저장된 모양 (되돌릴 때 화면을 먼저 바꾸려고)
H.hists = H.hists || []; H.wins = H.wins || [];
if (!H.wins.includes(window)) H.wins.push(window);   // 이 엔진을 부른 창들 (되돌리면 다 같이 새로 그림)

// 맨 최근 것: 저장 기록(ghdb) 또는 붙여 둔 기록(attach) 중 늦은 쪽
function top(back) {
    let e = (back ? H.u : H.r).slice(-1)[0] || null, t = e ? (back ? e.t : e.ut || 0) : -1;
    H.hists.forEach(h => { const x = (back ? h.back : h.fwd).slice(-1)[0]; if (x && ((back ? x.t : x.ut) || 0) > t) { t = (back ? x.t : x.ut) || 0; e = { hist: h, label: x.label }; } });
    return e;
}
const emit = () => { H.fns = H.fns.filter(f => { try { f(can()); return true; } catch (e) { return false; } }); };
export function on(fn) { H.fns.push(fn); fn(can()); return () => { H.fns = H.fns.filter(f => f !== fn); }; }
export function can() { const u = top(1), r = top(0); return { undo: !!u && !H.busy, redo: !!r && !H.busy, label: u ? u.label : '', rlabel: r ? r.label : '' }; }
export function skip(re) { H.skip.push(re); }
// ghdb 로 저장하지 않는 화면 (드라이브 · 기기에만): caveduck/kit.js makeHist 로 만든 기록을 붙이면 사이드바 되돌리기도 같이 됨
export function attach(h) { if (h && !H.hists.includes(h)) { H.hists.push(h); (h.on = h.on || []).push(emit); emit(); } }

// ghdb 가 커밋을 마칠 때마다
function record(d) {
    const msg = String(d.message || '');
    Object.keys(d.after || {}).forEach(p => { const k = key(d.base, p); if (!(H.held || {})[k]) LAST[k] = d.after[p]; });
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
// 열려 있는 화면들에 '이 파일들 바뀌었어요' → 스스로 다시 그린 화면이 있으면 true ('ghdb-undo' 이벤트에 preventDefault)
function show(e, paths) {
    let ok = false;
    H.wins = H.wins.filter(w => { try { return !w.closed && !!w.document; } catch (er) { return false; } });
    H.wins.forEach(w => { try { if (!w.dispatchEvent(new w.CustomEvent('ghdb-undo', { detail: { base: e.base, name: e.name, paths }, cancelable: true }))) ok = true; } catch (er) {} });
    return ok;
}
// 데이터 저장소 안 파일 이름 → 화면이 아는 옛 경로
async function olds(e, paths) { const g = [W.ghdb, window.ghdb].find(x => x && x.oldPath); return g ? Promise.all(paths.map(p => g.oldPath(e.name, p).catch(() => p))) : paths; }
const again = back => ({ label: back ? '다시' : '되돌리기', onClick: () => run(!back) });
/* 되돌리기 · 다시: 화면 먼저 → 알림 '저장 중…' → 저장되면 '되돌렸어요'
   - 마지막 저장된 모양(LAST)에 거꾸로 적용한 값을 ghdb.hold 로 잡아 두고 화면을 다시 그림 → 화면은 그 값을 읽음 · 저장이 끝나면 놓음
   - 글 본문 · 사진 같은 파일이 같이 바뀐 것은 예전 파일을 찾아야 해서 저장 뒤에 그림 */
async function run(back) {
    const e = top(back);
    if (!e || H.busy) return;
    if (e.hist) {
        try { await e.hist.step(!back, true); toast(back ? '되돌렸어요' : '다시 했어요', { description: e.label, action: again(back) }); }
        catch (er) { toast(back ? '되돌리지 못했어요' : '다시 하지 못했어요', { description: (er && er.message) || String(er) }); }
        return emit();
    }
    const from = back ? H.u : H.r, to = back ? H.r : H.u, done = back ? '되돌렸어요' : '다시 했어요';
    const parts = back ? e.parts.slice().reverse() : e.parts, by = {}, raw = parts.some(p => p.raw.length), was = {}, now = {}, rel = [];
    parts.forEach(p => Object.entries(p.json).forEach(([path, d]) => (by[path] = by[path] || []).push(d)));
    const step = (ds, cur) => ds.reduce((c, d) => back ? apply(c, d.b, d.a) : apply(c, d.a, d.b), cur);
    const paths = Object.keys(by), g = W.ghdb && W.ghdb.hold ? W.ghdb : window.ghdb;
    const soft = !raw && !!(g && g.hold) && paths.every(p => key(e.base, p) in LAST);
    H.busy = 1; const seen = await olds(e, paths.concat(...parts.map(p => p.raw))).catch(() => paths), sj = seen.slice(0, paths.length); H.busy = 0;   // 화면이 아는 경로
    from.pop(); to.push(e); e.ut = Date.now(); if (!back) e.t = Date.now();
    let shown = false;
    const free = () => { rel.splice(0).forEach(f => f()); paths.forEach(p => { const k = key(e.base, p); if (H.held && --H.held[k] <= 0) delete H.held[k]; }); };
    if (soft) {
        H.held = H.held || {};
        paths.forEach(p => {
            const k = key(e.base, p); was[p] = LAST[k];
            now[p] = back && by[p][0].nb ? null : step(by[p], cl(was[p]));
            LAST[k] = now[p]; H.held[k] = (H.held[k] || 0) + 1; rel.push(g.hold(e.base, p, now[p]));
        });
        shown = show(e, sj);
        if (!shown && H.refresh && !H.refresh.hard) try { H.refresh(); shown = true; } catch (er) {}
    } else H.busy = 1;
    emit();
    const id = toast(shown ? done : back ? '되돌리는 중…' : '다시 하는 중…', { description: e.label + (shown ? ' · 저장 중…' : ''), action: soft ? again(back) : null, ms: 0 });
    try {
        const repo = pick(e), files = {}, json = {};
        for (const p of parts) for (const f of p.raw) files[f] = await shaAt(repo, f, back ? p.from : p.to);
        for (const [path, ds] of Object.entries(by)) {
            if (back && ds[0].nb) { files[path] = null; continue; }   // 그 행동으로 생긴 파일 → 지움
            json[path] = { fallback: null, mutate: cur => step(ds, cur) };
        }
        const out = await repo.commit(back ? '되돌리기' : '다시 하기', files, json) || {};
        const same = soft && paths.every(p => !(p in out) || eq(out[p], now[p]));
        if (soft) free(); H.busy = 0;
        paths.forEach(p => { const k = key(e.base, p); if (p in out && !(H.held || {})[k]) LAST[k] = out[p]; });
        emit(); update(id, done, { description: e.label, action: again(back), quiet: soft });
        if (shown && same) return;
        if (!show(e, seen) && !shown && H.refresh) try { H.refresh(); } catch (er) {}
    } catch (er) {   // 못 했으면 화면도 원래대로
        if (soft) { free(); paths.forEach(p => { LAST[key(e.base, p)] = was[p]; }); }
        H.busy = 0;
        const i = to.lastIndexOf(e); if (i >= 0) to.splice(i, 1); from.push(e); emit();
        update(id, back ? '되돌리지 못했어요' : '다시 하지 못했어요', { description: (er && er.message) || String(er) });
        if (shown && !show(e, sj) && H.refresh) try { H.refresh(); } catch (er2) {}
    }
}
export const undo = () => run(true), redo = () => run(false);

// 사이드바 안 작은 줄 (메뉴 ↔ 카테고리 사이 · 화면에 떠 있지 않음)
//   mount({ after: '그 뒤에 넣을 칸 셀렉터', cls: '그 사이트 사이드바 칸 클래스', refresh })
const SV = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const BCSS = `.bu-row{display:flex;align-items:center;gap:6px}
.bu-row button{width:28px;height:28px;padding:0;border:1px solid rgba(127,127,127,.22);border-radius:8px;display:grid;place-items:center;color:inherit;background:transparent;cursor:pointer;-webkit-tap-highlight-color:transparent;transition:opacity .2s ease,transform .15s ease}
.bu-row button:active{transform:scale(.92)}
.bu-row button:disabled{opacity:.3;cursor:default}
.bu-row svg{width:14px;height:14px}`;
export function mount(o) {
    o = o || {}; if (W !== window) return;   // iframe 안은 기록만 (버튼 · 알림은 맨 위 창)
    H.refresh = o.refresh || Object.assign(() => location.reload(), { hard: 1 });   // hard: 저장이 끝난 뒤에만 (새로고침하면 저장이 끊기니까)
    const put = () => {
        if (document.querySelector('.bu-side')) return true;
        const at = document.querySelector(o.after); if (!at) return false;
        if (!document.getElementById('bu-css')) { const st = document.createElement('style'); st.id = 'bu-css'; st.textContent = BCSS; document.head.appendChild(st); }
        const box = document.createElement('div'); box.className = ((o.cls || '') + ' bu-side').trim();
        box.innerHTML = `<div class="bu-row"><button type="button" data-u="1" aria-label="되돌리기" title="되돌리기">${SV('<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>')}</button>` +
            `<button type="button" data-u="0" aria-label="다시" title="다시">${SV('<path d="m15 14 5-5-5-5"/><path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13"/>')}</button></div>`;
        at.after(box);
        box.addEventListener('click', e => { const b = e.target.closest('[data-u]'); if (b && !b.disabled) run(b.dataset.u === '1'); });
        const [bu, br] = box.querySelectorAll('button');
        on(c => { bu.disabled = !c.undo; br.disabled = !c.redo; bu.title = c.label ? '되돌리기: ' + c.label : '되돌리기'; br.title = c.rlabel ? '다시: ' + c.rlabel : '다시'; });
        return true;
    };
    if (!put()) { const t = setInterval(() => { if (put()) clearInterval(t); }, 300); setTimeout(() => clearInterval(t), 20000); }
}
