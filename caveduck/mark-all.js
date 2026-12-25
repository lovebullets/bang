/* 형광펜 · 하트 모음 (bunny #hl · #hearts = 같은 화면 · #hearts 는 하트만 고른 채로 시작)
   여기저기 저장된 것을 읽어 한 목록으로 (복사해 두지 않음 → 색 바꾸기 · 빼기는 원래 파일에 바로 저장 · 되돌리기도 자동)
     글       형광펜 = 케덕 색인 hl (room 'p:<글 id>') · 드림홈 글 + 갠홈 글
     케덕     형광펜 = data/caveduck/index.json hl · 하트 = 방 파일 hearts
     MAIN     갠홈(white) minjung/caveduck/ 의 형광펜 · 하트 (AU 는 이름 붙임)
     러브로그 data/luvlog/hl.json bang (하비에르는 안 섞음)
     Log      갠홈 minjung/loghl.json (형광만 · 굵게 등 제외)
   갠홈 것은 갠홈 잠금을 푼 기기에서만 (MAIN 과 같은 열쇠 · white.js)
   상자 · 줄 모양 = kit.js hlBox · 지난번 목록은 peek.js(잠김)로 바로 그리고 뒤에서 새로 읽음 */
import { hlBox, rowTap, later } from './kit.js?v=12';
import { esc } from './common.js?v=2';
import { white } from './white.js?v=3';
import { merge, nameOf, SEED } from './groups.js?v=5';
import { get as peekGet, put as peekPut } from '../peek.js?v=1';

const SRCS = [['post', '글'], ['cave', '케덕'], ['main', 'MAIN'], ['luv', '러브로그'], ['log', 'Log']], NM = Object.fromEntries(SRCS), PAGE = 150;
const BI = 'data/caveduck/index.json', LH = 'data/luvlog/hl.json', WL = 'minjung/loghl.json', HOME = 'https://hasion.love/';
const bang = () => window.ghdb.repo(), enc = encodeURIComponent;
const day = d => /^\d{4}-\d\d-\d\d/.test(d || '') ? d.slice(0, 10).split('-').map(Number).join('. ') : '';
const iso = x => { const t = Date.parse(x || ''); return isNaN(t) ? '' : new Date(t).toISOString(); };
let ALL = null, F = '', S = '', ROW = null, N = PAGE, BAD = [], WOK = true, BUSY = false, SEQ = 0, LAST = 0, box = null, O = {};
const EDIT = new Map();   // 저장소가 따라올 때까지 화면이 먼저: 열쇠 → 'x'(뺌) | 색

/* ---------- 읽기 (항목 = { id, src, w 갠홈, c m|p|h, text, sub, at, go, ref }) ---------- */
// 케덕 색인 하나 → 형광펜 · 방 하트
async function cave(repo, base, w) {
    const idx = await repo.readJSON(base + 'index.json', { rooms: {} }) || {}, rooms = idx.rooms || {}, gs = w ? merge(SEED, idx.groups) : [], P = w ? 'w' : 'b';
    const hl = (idx.hl || []).filter(h => h.c === 'm' || h.c === 'p'), src = w ? 'main' : 'cave';
    const grp = (room, mg) => { const g = mg != null ? (mg === '_' ? '' : mg) : (rooms[room] || {}).g || ''; return w ? g : ''; };
    const name = (room, g, ch) => { const r = rooms[room] || {}; return w ? (g ? nameOf(gs, g) : '') : r.memo || r.char || ch || ''; };
    const turn = (room, tid, g) => '#cvt=' + P + (g ? '~' + g : '') + '/' + enc(room) + '/' + enc(tid);
    const posts = w && hl.some(h => /^p:/.test(h.room)) ? ((await repo.readJSON('data/posts.json', null)) || {}).posts || [] : [];
    const out = hl.map(h => {
        const it = { id: P + ':' + h.id, w, c: h.c, text: h.vis || h.text || '', at: iso(h.at), ref: { f: base + 'index.json', id: h.id } };
        if (/^p:/.test(h.room)) {
            const pid = h.room.slice(2), p = posts.find(x => x.id === pid);
            return Object.assign(it, { src: 'post', sub: [w ? '갠홈' : '', h.char || (p && p.title), day(h.d)], go: w ? p && p.n ? HOME + '#' + p.board + '/' + p.n : '' : '#p=' + enc(pid) });
        }
        const g = grp(h.room, h.mg);
        return Object.assign(it, { src, sub: [name(h.room, g, h.char), day(h.d)], go: turn(h.room, h.tid, g) });
    });
    // 하트는 방 파일마다 (한 번에 넷씩)
    const us = Object.keys(rooms).filter(u => rooms[u]), hs = [];
    await Promise.all([0, 1, 2, 3].map(async () => {
        for (let u; (u = us.shift());) {
            const d = await repo.readJSON(base + u + '.json', null), mv = {};
            Object.entries((d && d.mv) || {}).forEach(([k, ms]) => Object.values(ms || {}).flat().forEach(id => { mv[id] = k; }));
            Object.entries((d && d.hearts) || {}).forEach(([tid, h]) => { const g = grp(u, mv[tid]); hs.push({ id: P + 'h:' + u + '|' + tid, src, w, c: 'h', text: h.x || '', sub: [name(u, g), day(h.d)], at: iso((h.k || '').split('|')[0]), go: turn(u, tid, g), ref: { f: base + u + '.json', tid } }); });
        }
    }));
    return out.concat(hs);
}
async function luv() {
    const all = ((await bang().readJSON(LH, {})) || {}).bang || {}, ids = Object.keys(all); if (!ids.length) return [];
    const j = await fetch(new URL('luvlog/blog.json', document.baseURI)).then(r => { if (!r.ok) throw new Error('luvlog ' + r.status); return r.json(); });
    let ps = j.posts || []; if (ids.some(i => !ps.some(p => p.id === i))) ps = ps.concat(((await bang().readJSON('data/luvlog/bang.json', null)) || {}).posts || []);   // 비공개 글
    return ids.flatMap(pid => { const p = ps.find(x => x.id === pid); return !p ? [] : all[pid].filter(m => m.k === 'hlm' || m.k === 'hlp').map(m => ({ id: 'l:' + m.id, src: 'luv', c: m.k.slice(2), text: m.t || '', sub: [p.t, p.d], at: iso(m.at), go: '/luvlog/?hl=' + enc(m.id) + '#' + enc(pid), ref: { f: LH, pid, id: m.id } })); });
}
async function log() {
    const d = await white.repo.readJSON(WL, null);
    return ((d && d.hl) || []).filter(h => h.c === 'm' || h.c === 'p').map(h => ({ id: 'g:' + h.id, src: 'log', w: true, c: h.c, text: h.vis || h.text || '', sub: [day(h.d || h.tid)], at: iso(h.at), go: HOME + '?log=' + enc(h.tid + '~' + h.id) + '#sionlog', ref: { f: WL, id: h.id } }));
}
async function load() {
    const n = ++SEQ; BUSY = true; draw();
    WOK = await white.ready().catch(() => false);
    const jobs = [['b', '케덕 · 글', () => cave(bang(), 'data/caveduck/', false)], ['l', '러브로그', luv]].concat(WOK ? [['w', 'MAIN', () => cave(white.repo, white.base, true)], ['g', 'Log', log]] : []);
    const bad = [], got = await Promise.all(jobs.map(async ([p, name, f]) => {
        try { return await f(); } catch (e) { console.warn('[marks]', name, e); bad.push(name); return (ALL || []).filter(x => x.id[0] === p); }   // 못 읽은 곳은 지난번 것 그대로
    }));
    if (n !== SEQ) return;
    ALL = got.flat(); BAD = bad; BUSY = false; LAST = bad.length || !WOK ? 0 : Date.now(); draw();
    if (!bad.length) peekPut('marks', JSON.stringify(ALL));
}

/* ---------- 그리기 ---------- */
const list = () => (ALL || []).filter(x => EDIT.get(x.id) !== 'x').map(x => EDIT.has(x.id) ? Object.assign({}, x, { c: EDIT.get(x.id) }) : x);
function draw() {
    if (!box || !box.isConnected) return;
    if (!ALL) { box.innerHTML = '<p class="cv-empty">불러오는 중…</p>'; return; }
    const all = list(), srcs = SRCS.map(([k, n]) => [k, n, all.filter(x => x.src === k).length]).filter(x => x[2] || x[0] === S);
    box.innerHTML = hlBox({ title: '', hint: BUSY ? '새로 읽는 중…' : '누르면 그 자리로 · 색 바꾸기 · 빼기', all: all.filter(x => !S || x.src === S), f: F, heart: true, srcs, src: S, allN: all.length, max: N, open: true, rowOpen: ROW,
        sub: x => esc([S ? '' : NM[x.src], ...x.sub].filter(Boolean).join(' · ')), go: x => x.c === 'h' || x.src === 'cave' || x.src === 'main' ? '턴으로' : x.src === 'log' ? '그 날로' : '그 글로', empty: '아직 없어요' })
        + (BAD.length && !BUSY ? `<p class="cv-hint">${esc(BAD.join(' · '))} 은 새로 못 읽었어요 <button type="button" class="cv-lk" data-act="mk-re">다시</button></p>` : '')
        + (WOK ? '' : '<p class="cv-hint">MAIN · Log 는 갠홈 잠금을 푼 기기에서 같이 보여요 · <a class="cv-lk" href="#main">MAIN 에서 풀기</a></p>');
}

/* ---------- 고치기 (원래 파일에) ---------- */
function change(x, act) {
    const repo = x.w ? white.repo : bang(), to = act === 'x' ? 'x' : x.c === 'p' ? 'm' : 'p', r = x.ref;
    if (!(x.w ? white.hasToken() : window.ghdb.hasToken())) return O.note(x.w ? 'white 토큰이 없어요 · MAIN 에서 한 번 넣어 주세요' : '이 기기에 GitHub 토큰이 없어요');
    const fn = cur => {
        if (!cur) throw new Error('기록을 못 찾았어요');
        if (r.tid) { if (cur.hearts) delete cur.hearts[r.tid]; }
        else if (r.pid) { const a = cur.bang = cur.bang || {}, l = a[r.pid] || []; a[r.pid] = to === 'x' ? l.filter(m => m.id !== r.id) : l.map(m => m.id === r.id ? Object.assign({}, m, { k: 'hl' + to }) : m); if (!a[r.pid].length) delete a[r.pid]; }
        else cur.hl = to === 'x' ? (cur.hl || []).filter(h => h.id !== r.id) : (cur.hl || []).map(h => h.id === r.id ? Object.assign({}, h, { c: to }) : h);
        return cur;
    };
    EDIT.set(x.id, to); if (to === 'x') ROW = null; draw();
    later(async () => {
        await repo.commit(r.tid ? '하트 뺌' : to === 'x' ? '형광펜 지움' : '형광펜 색', {}, { [r.f]: { fallback: null, mutate: fn } });
        if (EDIT.get(x.id) === to) { ALL = list(); EDIT.delete(x.id); peekPut('marks', JSON.stringify(ALL)); }
        O.forget();   // 케덕 · 글 화면이 다음에 새로 읽게
    });
}
function click(e) {
    e.stopPropagation();
    const r = rowTap(box, e); if (r) { ROW = r.on ? r.id : null; return; }
    const b = e.target.closest('[data-act]'); if (!b) return;
    const a = b.dataset.act, v = b.dataset.v;
    if (a === 'mk-re') return load();
    if (a === 'hlf' || a === 'hls') { if (a === 'hlf') F = v; else S = v; N = PAGE; ROW = null; const L = [...box.querySelectorAll('.cv-pills')].map(p => p.scrollLeft); draw(); box.querySelectorAll('.cv-pills').forEach((p, i) => { p.scrollLeft = L[i] || 0; }); return; }
    if (a === 'hl-more') { N += PAGE; return draw(); }
    const x = list().find(y => y.id === v); if (!x) return;
    if (a === 'hl-swap') return change(x, 'c'); if (a === 'hl-del') return change(x, 'x');
    if (a === 'hl-go') { if (!x.go) return O.note('그 글이 지금은 없어요'); if (x.go[0] === '#') location.hash = x.go.slice(1); else if (x.go[0] === '/') location.href = x.go; else window.open(x.go, '_blank', 'noopener'); }
}
// 되돌리기 · 다시: 화면이 먼저 잡고 있던 것은 버리고 새로 (러브로그 형광펜 파일은 여기서만 그림 · 케덕 · 글은 script.js 가 화면째 다시)
window.addEventListener('ghdb-commit', () => { LAST = 0; });
window.addEventListener('ghdb-undo', e => { LAST = 0; EDIT.clear(); if (!box || !box.isConnected) return; if (((e.detail || {}).paths || []).every(p => p === LH)) e.preventDefault(); load(); });

export async function open(main, o) {
    O = o; F = o.only === 'hearts' ? 'h' : ''; S = ''; ROW = null; N = PAGE;
    box = document.createElement('div'); box.className = 'cv-marks'; box.addEventListener('click', click); main.replaceChildren(box);
    if (!ALL) { const t = await peekGet('marks'); if (t && !ALL) try { ALL = JSON.parse(t); } catch (e) {} }
    draw(); if (Date.now() - LAST > 6e4) await load();   // 1분 안에 다시 열면 그대로 (그 사이 저장한 게 있으면 새로)
}
