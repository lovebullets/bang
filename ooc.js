/* ==========================================================================
   OOC 서랍 (#ooc) — 김민정 인풋 중 'OOC:' 로 시작하는 지시만 모아 두는 곳
   - 모으기: 케덕 백업 저장할 때 자동 (caveduck.js saveIn → addTurns) · 서랍 열 때 바뀐 달만 훑기 (드림홈 방 + MAIN)
             '다시 모으기' = 전부 다시 훑기 (MAIN 은 이번 달 + 지난번과 달라진 달만) · [OOC: …] (OOC: …) 괄호 안 / 줄 첫머리 OOC: … (대소문자 무시)
   - 같은 글(대소문자 · 띄어쓰기 무시) = 한 줄 (몇 번 · 어느 턴) · 고친 글은 원본이 또 나와도 고친 쪽 +1
     {{char}} ↔ {{user}} (NPC ↔ PC) 자리만 바뀌고 거의 같은 글(pairSim)도 한 세트 · 이미 있던 짝은 목록 위 줄에서 '묶기' 눌러야 묶임
     묶은 글(하나로 묶기)도 묶인 쪽 +1 · 지운 건 다시 안 들어옴 (지운 것 탭에서 되살리기)
   - 분류(AI 가 이름 짓기 · 미분류) · 키워드(여러 낱말 하나로 · 대소문자 무시 · 글에 들어 있으면 자동) · 시리즈
   - 삭제 후보: 짧음 · 날짜 · AI 가 일회성이라고 본 것 → 확인하고 지우기 · 남기기
   - 한 번 톡 = 펼치기 · 두 번 톡 = 정보 줄 (수정 · 삭제 · 분류 · 키워드 · 시리즈 · 나온 턴) · 꾹 = 여러 개 고르기
   - 되돌리기 · 다시 (이 화면에서 한 것) · 바꾸면 1.2초 모아서 한 번에 저장
   - 데이터 data/caveduck/ooc.json (잠김) · 형식은 data/README.md
   ========================================================================== */
const PATH = 'data/caveduck/ooc.json', AIREQ = 'data/caveduck/ai/req.json', AIOUT = 'data/caveduck/ai/ooc.json', CLOUT = 'data/caveduck/ai/ooc-claude.json';
const ENG = window.BANG_ENGINE || new URL('./', import.meta.url).href;
const LS = ((window.BANG_SITE || {}).pre || 'bang_');
const repo = () => window.ghdb.repo();
const canW = () => !!(window.ghdb && window.ghdb.hasToken());
const EASE = 'cubic-bezier(.22,1,.36,1)';
const TRASH_DAYS = 30;   // 휴지통: 이만큼 지나면 글은 비우고 표시(1)만 남김 (다시 안 들어오게)

/* ---------------- 글에서 OOC 뽑기 ---------------- */
const OPEN = { '[': ']', '(': ')', '【': '】', '（': '）', '{': '}' }, SENT = /[.!?。…~"”’'」』*]/;
const PULLV = 2;   // 뽑는 규칙 바뀌면 +1 → 서랍 열 때 한 번 전부 다시 훑음
export function pull(q) {
    const s = String(q || ''), re = /ooc\s*[:：]/gi, st = []; let m;
    while ((m = re.exec(s))) {
        let i = m.index, j = i - 1;
        while (j >= 0 && (s[j] === '*' || s[j] === '_')) { i = j; j--; }   // **OOC:** 처럼 마크다운으로 감싼 것
        const sp = j >= 0 && /\s/.test(s[j]);
        while (j >= 0 && (s[j] === ' ' || s[j] === '\t')) j--;
        let open = '';
        if (j >= 0 && OPEN[s[j]]) { open = s[j]; i = j; }
        else if (j >= 0 && s[j] !== '\n' && !(SENT.test(s[j]) && (sp || /\s/.test(s[j + 1] || '')))) continue;   // 글 속에 섞인 'ooc:' 는 빼고 · 줄 첫머리 · 괄호 안 · 문장 끝난 뒤만
        const last = st[st.length - 1];
        if (last && last.e > 0 && i < last.e) continue;   // 앞 OOC 괄호 안
        let e = -1;
        if (open) { let d = 0; for (let k = i; k < s.length; k++) { if (s[k] === open) d++; else if (s[k] === OPEN[open] && !--d) { e = k + 1; break; } } }
        st.push({ i, e });
        if (e > 0) re.lastIndex = e;
    }
    return st.map((x, n) => s.slice(x.i, x.e > 0 ? x.e : (st[n + 1] ? st[n + 1].i : s.length)).trim()).filter(t => core(t).length >= 2);
}
export const core = t => String(t || '').trim().replace(/^[\[(【（{]\s*/, '').replace(/[\])】）}]\s*$/, '').replace(/^[*_]+\s*/, '').replace(/^ooc\s*[:：]\s*/i, '').replace(/^[*_]+\s*/, '').replace(/\s*[*_]+$/, '').trim();
const key = t => core(t).toLowerCase().replace(/\s+/g, '');   // 같은 글 = 대소문자 · 띄어쓰기 전부 무시 (OOC: 짧 음 = OOC:짧음)
function hsh(s) { let a = 0x811c9dc5, b = 0x9747b28c; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 16777619); b = Math.imul(b ^ c, 0x5bd1e995); b ^= b >>> 13; } return (a >>> 0).toString(36) + (b >>> 0).toString(36); }
// NPC ↔ PC · {{char}} ↔ {{user}} 자리만 바뀐 글 = 한 세트 (같은 줄 · '바꿔 복사'로 반대쪽)
const SWAP = /(?<![A-Za-z])(npc|pc)(?=s?(?![A-Za-z]))|\{\{\s*(char|user)\s*\}\}/gi;
export const swap = t => String(t || '').replace(SWAP, (m, p, c) => {
    if (c) return /^\{\{\s*char/i.test(m) ? m.replace(/char/i, x => x === 'CHAR' ? 'USER' : x[0] === 'C' ? 'User' : 'user') : m.replace(/user/i, x => x === 'USER' ? 'CHAR' : x[0] === 'U' ? 'Char' : 'char');
    const up = p[0] === p[0].toUpperCase();
    if (p.length === 3) { const r = p.slice(1); return up && r[0] === r[0].toLowerCase() ? r[0].toUpperCase() + r.slice(1) : r; }   // NPC → PC · Npc → Pc
    return (up ? 'N' : 'n') + (up && p[1] === p[1].toLowerCase() ? p[0].toLowerCase() + p[1] : p);   // PC → NPC · Pc → Npc
});
const canSwap = t => { SWAP.lastIndex = 0; const r = SWAP.test(String(t || '')); SWAP.lastIndex = 0; return r; };
/* 거의 같은 짝: 자리(NPC·{{char}} ↔ PC·{{user}})가 뒤집혔고 나머지가 거의 같은 두 글 (낱말 몇 개 달라도) → 비슷한 정도 0~1, 짝이 아니면 0
   첫 자리가 서로 반대 + 뒤집힌 자리가 반 넘거나, 자리 수가 같거나, 뒤집어 봐도 그만큼 잘 맞을 것 → '이어서 PC와 NPC의 …' 같은 틀만 비슷한 글은 안 묶임 */
const PAIR = .85, skC = new Map();
function skel(t) {
    let x = skC.get(t); if (x) return x;
    const s = core(t).toLowerCase().replace(SWAP, m => /npc|char/.test(m) ? '\x01' : '\x02').replace(/\s+/g, '').replace(/[‘’]/g, "'").replace(/[“”]/g, '"');
    const b = s.replace(/[\x01\x02]/g, '\x03'), g = new Set(); for (let i = 0; i + 4 <= b.length; i++) g.add(b.slice(i, i + 4));
    skC.set(t, x = { s, b, r: s.replace(/[^\x01\x02]/g, ''), g }); return x;
}
function lcs(a, b) {   // 순서대로 이어 맞는 글자 수
    let p = new Uint16Array(b.length + 1), c = new Uint16Array(b.length + 1);
    for (let i = 0; i < a.length; i++) { for (let j = 0; j < b.length; j++) c[j + 1] = a[i] === b[j] ? p[j] + 1 : Math.max(p[j + 1], c[j]); [p, c] = [c, p]; }
    return p[b.length];
}
export function pairSim(ta, tb) {
    const x = skel(ta), y = skel(tb), n = x.b.length, m = y.b.length;
    if (!x.r || !y.r || x.r[0] === y.r[0] || Math.min(n, m) < 15 || Math.min(n, m) < Math.max(n, m) * .74 || n * m > 2.5e7) return 0;
    let c = 0; const [p, q] = x.g.size < y.g.size ? [x.g, y.g] : [y.g, x.g]; p.forEach(k => { if (q.has(k)) c++; });
    if (2 * c < .5 * (p.size + q.size)) return 0;
    const l = lcs(x.b, y.b), sim = 2 * l / (n + m); if (sim < PAIR) return 0;
    const flip = l - lcs(x.s, y.s);   // 자리 이름까지 맞추면 덜 맞는 만큼 = 진짜로 뒤집힌 자리 수
    if (flip <= 0) return 0;
    if (x.r.length === y.r.length || 2 * flip >= Math.min(x.r.length, y.r.length)) return sim;
    return l - lcs(x.s, y.s.replace(/[\x01\x02]/g, z => z === '\x01' ? '\x02' : '\x01')) <= flip ? sim : 0;   // 뒤집어 봐도 그만큼 잘 맞음
}
// 가장 비슷한 짝 (list 의 글 중) → [자리, 비슷한 정도]
const bestPair = (t, list) => list.reduce((a, x, i) => { const v = pairSim(t, x); return v > a[1] ? [i, v] : a; }, [-1, 0]);
const mate = it => { const l = (it.v || []).concat(it.o || []), i = bestPair(it.t, l)[0]; return i < 0 ? '' : l[i]; };   // 세트의 반대쪽 원래 글
function pairs(db) {
    const ids = Object.keys(db.items).filter(id => skel(db.items[id].t).r), par = {}, f = x => par[x] === x ? x : (par[x] = f(par[x]));
    ids.forEach(id => { par[id] = id; });
    ids.forEach((a, i) => { for (let j = i + 1; j < ids.length; j++) if (pairSim(db.items[a].t, db.items[ids[j]].t)) par[f(ids[j])] = f(a); });
    const g = {}; ids.forEach(id => { (g[f(id)] = g[f(id)] || []).push(id); });
    return Object.values(g).filter(l => l.length > 1).map(l => l.sort((x, y) => db.items[y].n - db.items[x].n));
}
const hid = t => { const a = key(t), b = canSwap(t) ? key(swap(t)) : a; return 'o' + hsh(a < b ? a : b); };

// 턴 → 내 입력 · 답 (caveduck.js textOf 와 같게 · 드림홈에서 고친 글이면 고친 글)
function pick(obj, prefer) {
    if (!obj) return '';
    if (typeof obj === 'string') return obj;
    for (const l of prefer) if (l && typeof obj[l] === 'string' && obj[l].trim()) return obj[l];
    return Object.values(obj).find(v => typeof v === 'string' && v.trim()) || '';
}
const qOf = t => { const d = t.data || {}; if (t.edit && t.edit.q != null) return t.edit.q; return d.greeting ? '' : pick(d.query, [d.lang_llm_in, d.user_lang, d.lang_llm_out, 'ko']); };
const aOf = t => { const d = t.data || {}; if (t.edit && t.edit.a != null) return t.edit.a; return pick(d.answer, [d.fixed_by_user && d.fixed_lang, d.lang_llm_out, d.user_lang, d.lang_llm_in, 'ko']); };
const snip = s => String(s || '').replace(/[*#>`~=]|<[^>]*>/g, '').replace(/\s+/g, ' ').trim().slice(0, 80);
const iso = t => { if (!t) return ''; const n = typeof t === 'number' ? (t < 1e12 ? t * 1000 : t) : Date.parse(/Z|[+-]\d\d:?\d\d$/.test(t) ? t : t + 'Z'); return isFinite(n) ? new Date(n).toISOString() : ''; };
function hitsOf(s, room, turns) {
    const out = [];
    for (const t of turns || []) {
        if (!t || t.id == null) continue;
        const ts = pull(qOf(t)); if (!ts.length) continue;
        const at = iso(t.at), sn = snip(aOf(t));
        ts.forEach((x, i) => out.push({ t: x, ref: s + ':' + room + ':' + t.id + (i ? '#' + i : ''), at, sn }));
    }
    return out;
}
const blank = () => ({ v: 1, pv: 0, opt: {}, items: {}, alias: {}, gone: {}, done: {}, rooms: {}, cats: [], kws: [], sers: [], scan: {} });
const fix = d => { const b = blank(); d = d && typeof d === 'object' ? d : {}; for (const k in b) if (d[k] && typeof d[k] === typeof b[k]) b[k] = d[k]; return b; };
// 휴지통에서 완전히 지운 글: 글은 없고 해시 → 지운 때만 done 에 남음 → 그때까지 있던 턴은 다시 모아도 안 들어옴 (그 뒤 새 턴에서 또 쓰면 새 줄)
// ※ done 은 해시만 있어서 key() · hid() 규칙을 바꾸면 못 알아봄 = 지운 글이 전부 되살아남 → 바꾸지 말 것
const dead = (db, k, at) => !!db.done[k] && !(at && at > db.done[k]);
const tidOf = ref => String(ref).split(':').slice(2).join(':');
function addHits(db, hits) {
    let n = 0; const now = new Date().toISOString();
    for (const h of hits) {
        const k = hid(h.t); if (db.gone[k] || dead(db, k, h.at)) continue;
        const id = db.alias[k] || k; if (db.gone[id] || dead(db, id, h.at)) continue;
        let it = db.items[id];
        if (!it) {   // 처음 보는 글인데 거의 같은 짝이 이미 있으면 새 줄 말고 그 세트로 (글은 '같이 묶은 글'에 그대로)
            const all = Object.keys(db.items), i = bestPair(h.t, all.map(x => db.items[x].t))[0];
            if (i >= 0) { it = db.items[all[i]]; it.v = (it.v || []).concat(h.t); db.alias[k] = all[i]; }
        }
        if (!it) { it = db.items[id] = { t: h.t, n: 0, src: [], a: h.at || now, z: h.at || now, add: now }; n++; }
        if (it.src.some(x => x[0] === h.ref || (h.g && x[0][0] === h.ref[0] && tidOf(x[0]) === tidOf(h.ref)))) continue;   // 카테고리만 옮긴 같은 턴은 두 번 안 셈
        it.src.push([h.ref, h.at || '', h.sn || '']);
        it.n = it.src.length;
        if (h.at && (!it.a || h.at < it.a)) it.a = h.at;
        if (h.at && (!it.z || h.at > it.z)) it.z = h.at;
    }
    return n;
}
// 케덕 백업 저장할 때 (caveduck.js) · 새로 들어온 턴만 · OOC 없으면 커밋 안 함
export async function addTurns(s, room, name, turns, g) {
    const hits = hitsOf(s, room, turns).map(h => g ? Object.assign(h, { g: 1 }) : h); if (!hits.length) return 0;
    let n = 0;
    await repo().commit('OOC 서랍', {}, { [PATH]: { fallback: null, mutate(cur) { cur = fix(cur); if (name) cur.rooms[s + ':' + room] = name; n = addHits(cur, hits); return cur; } } });
    return n;
}
// 방들 훑기: 지난번과 턴 수가 달라진 달만 (force = 전부)
async function scan(force, prog, grp, past) {   // grp = EVENT · OOC · AU 방도 · past = MAIN 지난 달은 다시 안 셈 (이번 달 + 지난번과 달라진 달만)
    const srcs = [['b', repo(), 'data/caveduck/']];
    S.mainLocked = false;
    try { const w = (await import(ENG + 'caveduck/white.js?v=3')).white; if (await w.ready()) srcs.push(['w', w.repo, w.base]); else S.mainLocked = true; } catch (e) { S.mainLocked = true; }
    const hits = [], sig = {}, names = {};
    for (const [s, r, b] of srcs) {
        const idx = await r.readJSON(b + 'index.json', { rooms: {} }).catch(() => ({ rooms: {} }));
        const rooms = Object.entries((idx && idx.rooms) || {}), off = new Set(((idx && idx.groups) || []).filter(g => g && g.del).map(g => g.id));
        const top = s === 'w' ? rooms.filter(x => !x[1].g).sort((x, y) => (y[1].count || 0) - (x[1].count || 0))[0] : null;
        for (let ri = 0; ri < rooms.length; ri++) {
            const [u, rr] = rooms[ri], rk = s + ':' + u; if (rr.g && (s === 'w' || !grp || off.has(rr.g))) continue;   // EVENT · OOC · AU 방은 '다시 모으기'(또는 새로 백업할 때 addTurns)에서만 · 토끼굴 AU 는 메인과 겹쳐서 뺌
            names[rk] = top && top[0] === u ? 'MAIN' : (rr.memo || rr.char || u.slice(0, 8));
            const info = await r.readJSON(b + u + '.json', null).catch(() => null); if (!info) continue;
            const keep = past && !!top && top[0] === u, cm = kmon(new Date().toISOString());
            const old = ((!force || keep) && S.db.scan[rk]) || {}, now = {};
            let turns = [];
            if (Array.isArray(info.turns) && info.turns.length) { now._ = info.turns.length; if (old._ !== now._) turns = turns.concat(info.turns); }
            const ms = Object.keys(info.months || {}).sort();
            for (let mi = 0; mi < ms.length; mi++) {
                const m = ms[mi], c = JSON.stringify(info.months[m]); now[m] = c;
                if (old[m] === c && !(keep && force && m === cm)) continue;
                if (prog) prog(`${names[rk]} ${m} 훑는 중…`);
                const d = await r.readJSON(b + u + '/' + m + '.json', { turns: [] }).catch(() => null);
                turns = turns.concat((d && d.turns) || []);
            }
            sig[rk] = now;
            hits.push(...hitsOf(s, u, turns).map(h => rr.g ? Object.assign(h, { g: 1 }) : h));
        }
    }
    return { hits, sig, names };
}

// 세트로 옮기기: 자리만 바뀐 두 줄은 하나로 묶고 (많이 쓴 쪽이 남음) · 새로 들어올 이름(세트 이름) → 지금 줄
function sets(db) {
    let n = 0; const by = {};
    for (const [id, it] of Object.entries(db.items)) { const k = hid(it.t); (by[k] = by[k] || []).push(id); }   // 같은 글(띄어쓰기 · 자리 바꿈만 다름) = 한 줄로 (예전 것도 열 때 묶음)
    for (const [k, l] of Object.entries(by)) {
        l.sort((x, y) => db.items[y].n - db.items[x].n);
        if (l.length > 1) { merge(db, l[0], l.slice(1)); n++; }
        if (k !== l[0] && db.alias[k] !== l[0] && !db.items[k]) { db.alias[k] = l[0]; n++; }
        const it = db.items[l[0]]; if (it) (it.v || []).concat(it.o || []).forEach(t => { const c = hid(t); if (c !== l[0] && !db.items[c] && db.alias[c] !== l[0]) { db.alias[c] = l[0]; n++; } });   // 묶은 글도 새 기준으로
    }
    for (const [k, g] of Object.entries(db.gone)) if (g && g.t) { const c = hid(g.t); if (c !== k && !db.gone[c] && !db.items[c] && !db.alias[c]) { db.gone[c] = { t: g.t, d: g.d, al: k }; n++; } }
    return n;
}

const kmon = s => { const n = Date.parse(s); return isFinite(n) ? new Date(n + 9 * 3600e3).toISOString().slice(0, 7) : ''; };

/* ---------------- 화면 ---------------- */
const S = { db: blank(), el: null, tab: 'all', kw: '', q: '', sort: 'z', lim: 200, open: new Set(), info: new Set(), sel: new Set(), selOrder: [], selecting: false, undo: [], redo: [], marks: new Set(), dirty: false, saveT: null, edit: null, sim: null, pair: [], ai: null, busy: '', mainLocked: false };
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const $ = (s, el) => (el || document).querySelector(s), $$ = (s, el) => [...(el || document).querySelectorAll(s)];
const P = {
    copy: '<rect x="8.5" y="8.5" width="11" height="11" rx="2"/><path d="M15.5 8.5V6a1.5 1.5 0 0 0-1.5-1.5H6A1.5 1.5 0 0 0 4.5 6v8A1.5 1.5 0 0 0 6 15.5h2.5"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4 4"/>',
    sort: '<path d="M7 5v14M4 16l3 3 3-3M17 19V5M14 8l3-3 3 3"/>',
    undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
    redo: '<path d="m15 14 5-5-5-5"/><path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13"/>',
    tag: '<path d="M3.5 12.2V5a1.5 1.5 0 0 1 1.5-1.5h7.2l8.3 8.3a1.5 1.5 0 0 1 0 2.1l-6.4 6.4a1.5 1.5 0 0 1-2.1 0z"/><circle cx="8.5" cy="8.5" r="1.4"/>',
    folder: '<path d="M3.5 7.5a2 2 0 0 1 2-2h4l2 2h7a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"/>',
    sim: '<rect x="3.5" y="5" width="11" height="11" rx="2"/><rect x="9.5" y="9" width="11" height="11" rx="2"/>',
    ai: '<path d="M12 3.5l1.9 5.1 5.1 1.9-5.1 1.9L12 17.5l-1.9-5.1L5 10.5l5.1-1.9z"/><path d="M18.5 15.5l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z"/>',
    refresh: '<path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3"/><path d="M19.5 4.5v4h-4"/>',
    trash: '<path d="M4.5 7h15M9.5 7V5h5v2M6.5 7l1 12.5h9l1-12.5"/>',
    edit: '<path d="m15 5 4 4-9.5 9.5H5.5v-4z"/>',
    keep: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    stack: '<path d="M12 4 3.5 8.5 12 13l8.5-4.5z"/><path d="m3.5 12.5 8.5 4.5 8.5-4.5"/><path d="m3.5 16.5 8.5 4.5 8.5-4.5"/>',
    merge: '<path d="M6 4v5a4 4 0 0 0 4 4h8M14 9l4 4-4 4M6 20v-4"/>',
    up: '<path d="m6 15 6-6 6 6"/>',
    swap: '<path d="M7 4 3.5 7.5 7 11"/><path d="M3.5 7.5H16"/><path d="m17 13 3.5 3.5L17 20"/><path d="M20.5 16.5H8"/>',
    eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/>',
    eyeoff: '<path d="M4 4l16 16"/><path d="M9.9 5.8A9.6 9.6 0 0 1 12 5.5c6 0 9.5 6.5 9.5 6.5a16 16 0 0 1-2.9 3.6M6.4 7.4A16 16 0 0 0 2.5 12s3.5 6.5 9.5 6.5a9 9 0 0 0 4-.9"/>',
    gear: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
    checks: '<path d="m2.5 12.5 4 4 8-9"/><path d="m11.5 16 .5.5 9-9"/>',
    none: '<circle cx="12" cy="12" r="8.5"/><path d="M8.5 12h7"/>',
    unfold: '<path d="m7.5 9.5 4.5-4.5 4.5 4.5M7.5 14.5l4.5 4.5 4.5-4.5"/>',
    fold: '<path d="m7.5 4.5 4.5 4.5 4.5-4.5M7.5 19.5 12 15l4.5 4.5"/>',
    go: '<path d="M7 17 17 7"/><path d="M8.5 7H17v8.5"/>',
    heart: '<path d="M12 19.5s-7.5-4.6-7.5-10A4.2 4.2 0 0 1 12 7a4.2 4.2 0 0 1 7.5 2.5c0 5.4-7.5 10-7.5 10z"/>',
    bm: '<path d="M7 4.5h10v15l-5-3.6-5 3.6z"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    check: '<circle cx="12" cy="12" r="9"/><path d="m8 12.3 2.8 2.8L16.3 9.5"/>'
};
const ic = n => `<svg class="oc-i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${P[n] || ''}</svg>`;
const low = s => String(s || '').toLowerCase();
const uid = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
const kd = s => { if (!s) return ''; const d = new Date(Date.parse(s) + 9 * 3600e3); return isFinite(d) ? `${String(d.getUTCFullYear()).slice(2)}.${String(d.getUTCMonth() + 1).padStart(2, '0')}.${String(d.getUTCDate()).padStart(2, '0')}` : ''; };
const kdt = s => { if (!s) return ''; const d = new Date(Date.parse(s) + 9 * 3600e3); return isFinite(d) ? kd(s) + ' ' + String(d.getUTCHours()).padStart(2, '0') + ':' + String(d.getUTCMinutes()).padStart(2, '0') : ''; };

const words = k => [k.name].concat(k.w || []).map(low).map(x => x.trim()).filter(Boolean);
const kwOf = it => S.db.kws.filter(k => (it.kw || []).includes(k.id) || words(k).some(w => low(it.t).includes(w)));
const catOf = id => S.db.cats.find(c => c.id === id);
const outOf = it => { const c = catOf(it.c); return !!(c && c.out); };
const serOf = it => it.se && S.db.sers.find(s => s.id === it.se);
const DATE = /\d{4}\s*[.\-/년]\s*\d{1,2}\s*[.\-/월]\s*\d{1,2}|\d{1,2}\s*월\s*\d{1,2}\s*일|[월화수목금토일]요일/;
// 설정 (db.opt · 기기 사이 같이): min = 이 글자 수 이하면 삭제 후보 · words = 이 글이 들어가면 삭제 후보
const MIN0 = 43;
const opt = () => Object.assign({ min: MIN0, words: [], sim: 20 }, S.db.opt || {});
function why(it) {
    if (it.keep || it.m) return ''; const c = core(it.t), r = [], o = opt(), lc = low(c);
    if (it.j) r.push('AI'); if (o.min > 0 && c.length <= o.min) r.push('짧음'); if (DATE.test(c)) r.push('날짜');
    const w = (o.words || []).find(x => x && lc.includes(low(x))); if (w) r.push(`'${w}'`);
    return r.join(' · ');
}

function ids() {
    const db = S.db, q = low(S.q).trim();
    let a = Object.keys(db.items);
    const t = S.tab;
    if (t === 'all') a = a.filter(id => !outOf(db.items[id]));   // '전체에서 빼기' 분류는 그 탭에서만
    if (t === 'h' || t === 'b') a = a.filter(id => db.items[id][t]);   // 하트 · 북마크
    if (t === 'pair') return pairNow().flat();
    if (t === 'cand') a = a.filter(id => why(db.items[id]));
    else if (/^c:/.test(t)) { const c = t.slice(2); a = a.filter(id => c ? db.items[id].c === c : !catOf(db.items[id].c)); }
    else if (/^s:/.test(t)) { const s = db.sers.find(x => x.id === t.slice(2)); return s ? s.ids.filter(id => db.items[id]) : []; }
    if (S.kw) { const k = db.kws.find(x => x.id === S.kw); if (k) a = a.filter(id => kwOf(db.items[id]).includes(k)); }
    if (q) {
        const tags = (q.match(/#\S+/g) || []).map(x => x.slice(1)), rest = q.replace(/#\S+/g, ' ').trim();
        a = a.filter(id => { const it = db.items[id]; if (rest && !low(it.t).includes(rest) && !low(it.o).includes(rest)) return false; return tags.every(g => kwOf(it).some(k => words(k).some(w => w.includes(g)))); });
    }
    const it = id => db.items[id], s = S.sort;
    a.sort(s === 'n' ? (x, y) => it(y).n - it(x).n || (it(y).z > it(x).z ? 1 : -1)
        : s === 'f' ? (x, y) => it(x).n - it(y).n || (it(y).z > it(x).z ? 1 : -1)
        : s === 'a' ? (x, y) => (it(x).a < it(y).a ? -1 : 1)
        : s === 'k' ? (x, y) => core(it(x).t).localeCompare(core(it(y).t), 'ko')
        : (x, y) => (it(y).z > it(x).z ? 1 : it(y).z < it(x).z ? -1 : 0));
    const top = id => it(id).h ? 2 : it(id).b ? 1 : 0;   // 하트 → 북마크 → 나머지 (그 안에선 고른 정렬 그대로 · 시리즈는 정한 순서)
    return a.sort((x, y) => top(y) - top(x));
}

// 아직 안 묶은 짝 (S.pair 는 열 때 · 모은 뒤 한 번 찾음 · 묶거나 지운 것 · '따로 두기' 한 것은 빠짐)
const pairKey = g => g.slice().sort().join('|');
const pairNow = () => { const no = opt().np || []; return S.pair.filter(g => !no.includes(pairKey(g))).map(g => g.filter(id => S.db.items[id])).filter(g => g.length > 1); };
function pairLook() {
    const el = S.el;
    setTimeout(() => { if (S.el !== el || !el.isConnected) return; const had = pairNow().length; S.pair = pairs(S.db); if ((had || S.pair.length) && !S.edit) render(); }, 60);
}
function pairHtml() {
    const l = pairNow(); if (!l.length || S.tab === 'pair') return '';
    return `<div class="oc-ai">${ic('swap')}<span>{{char}} ↔ {{user}} 짝 ${l.length}세트 (${l.flat().length}개 글)<small>자리만 바뀌고 거의 같은 글 · 묶어도 글은 둘 다 남아요</small></span><button type="button" data-a="tab" data-v="pair">보기</button><button type="button" class="on" data-a="pair-all">전부 묶기</button></div>`;
}

/* 비슷한 것: 띄어쓰기 빼고 같은 글 · 또는 같은 글자가 N자(설정 · 기본 20자) 넘게 이어서 겹치면 한 무리 */
const SIM0 = 20;
function similar() {
    const db = S.db, all = Object.keys(db.items), N = Math.max(4, opt().sim || SIM0), G = new Map();
    all.forEach(id => { const s = key(db.items[id].t).replace(/\s/g, ''), seen = new Set(['=' + s]);   // 띄어쓰기만 다르고 같은 글 = 길이 상관없이 한 무리
        if (!G.has('=' + s)) G.set('=' + s, []); G.get('=' + s).push(id); for (let i = 0; i + N <= s.length; i++) { const g = s.slice(i, i + N); if (seen.has(g)) continue; seen.add(g); if (!G.has(g)) G.set(g, []); G.get(g).push(id); } });
    const par = {}; const f = x => par[x] == null || par[x] === x ? x : (par[x] = f(par[x]));
    G.forEach(l => { if (l.length < 2 || l.length > 300) return; const r = f(l[0]); par[r] = r; l.slice(1).forEach(o => { const ro = f(o); if (ro !== f(l[0])) par[ro] = f(l[0]); }); });
    const grp = {};
    all.forEach(id => { if (par[id] == null) return; const r = f(id); (grp[r] = grp[r] || new Set()).add(id).add(r); });
    return Object.values(grp).map(s => [...s].sort((x, y) => db.items[y].n - db.items[x].n)).filter(g => g.length > 1).sort((a, b) => b.length - a.length);
}

function itemHtml(id, no) {
    const it = S.db.items[id]; if (!it) return '';
    const c = catOf(it.c), se = serOf(it), w = why(it), ks = kwOf(it);
    const sub = [it.m && !it.n ? '<b>직접</b>' : `<b>${it.n}번</b>`, kd(it.z), `<span class="oc-cat">${esc(c ? c.name : '미분류')}</span>`]
        .concat(se && !/^s:/.test(S.tab) ? [`<span class="oc-ser">${ic('stack')}${esc(se.name)}</span>`] : [])
        .concat(ks.map(k => `<span class="oc-kw">#${esc(k.name)}</span>`))
        .concat(it.o ? ['<span>고친 글</span>'] : []).concat(it.v && it.v.length ? [`<span>묶음 ${it.v.length + 1}</span>`] : [])
        .concat(w && (S.tab === 'cand') ? [`<em class="oc-why">${esc(w)}</em>`] : []);
    const ed = S.edit === id;
    return `<div class="oc-it${S.open.has(id) || ed ? ' open' : ''}${S.sel.has(id) ? ' sel' : ''}" data-id="${id}">
        <div class="oc-row"><i class="oc-ck">${ic('check')}</i>${no ? `<i class="oc-no">${no}</i>` : ''}${ed ? `<textarea class="oc-ta" rows="1">${esc(it.t)}</textarea>` : `<p class="oc-tx">${mark(esc(it.t))}</p>`}
        <span class="oc-rb"><button type="button" class="oc-cp" data-a="copy" data-v="${id}" aria-label="복사">${ic('copy')}</button>${S.open.has(id) && !ed ? `<button type="button" class="oc-cp oc-cpx" data-a="del" data-v="${id}" aria-label="삭제">${ic('trash')}</button>` : ''}</span></div>
        ${ed ? `<div class="oc-eb"><button type="button" data-a="edit-save" data-v="${id}">저장</button><button type="button" data-a="edit-x">취소</button></div>` : ''}
        <div class="oc-sub">${sub.join('<i class="oc-dot">·</i>')}</div></div>` + (S.info.has(id) && !ed ? infoHtml(id) : '');
}
function mark(h) {
    const q = S.q.replace(/#\S+/g, ' ').trim(); if (!q) return h;
    const r = new RegExp(esc(q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
    return h.replace(r, m => `<mark>${m}</mark>`);
}
function refLink(x) {
    const [ref, at, sn] = x, p = ref.split(':'), s = p[0], room = p[1], tid = p.slice(2).join(':').replace(/#\d+$/, '');
    const nm = S.db.rooms[s + ':' + room] || (s === 'w' ? 'MAIN' : room.slice(0, 8));
    return `<a class="oc-ref" data-ref="${esc(ref)}" data-at="${esc(at || '')}" href="#cvt=${s}/${encodeURIComponent(room)}/${encodeURIComponent(tid)}"><i>${esc(nm)} · ${esc(kdt(at))}</i><span>${esc(sn || '(답 없음)')}</span></a>`;
}
function infoHtml(id) {
    const it = S.db.items[id], db = S.db, w = why(it);
    const opt = (v, l, on) => `<option value="${esc(v)}"${on ? ' selected' : ''}>${esc(l)}</option>`;
    const src = it.src.slice().sort((a, b) => (b[1] > a[1] ? 1 : -1)), more = S.info.more === id;
    return `<div class="oc-info" data-id="${id}">
        <div class="oc-acts"><button type="button" data-a="edit" data-v="${id}">${ic('edit')}수정</button><button type="button" class="oc-ib" data-a="copy" data-v="${id}" aria-label="복사" title="복사">${ic('copy')}</button>${canSwap(it.t) ? `<button type="button" class="oc-ib" data-a="copy-swap" data-v="${id}" aria-label="바꿔 복사" title="NPC ↔ PC · {{char}} ↔ {{user}} 바꿔서 복사">${ic('swap')}</button>` : ''}<button type="button" class="oc-ib oc-del" data-a="del" data-v="${id}" aria-label="삭제" title="삭제">${ic('trash')}</button>${w ? `<button type="button" data-a="keep" data-v="${id}">${ic('keep')}남기기</button>` : ''}<span class="oc-asp"></span><button type="button" class="oc-ib oc-cph${it.h ? ' on' : ''}" data-a="hrt" data-v="${id}" aria-label="하트" title="하트">${ic('heart')}</button><button type="button" class="oc-ib oc-cpb${it.b ? ' on' : ''}" data-a="bmk" data-v="${id}" aria-label="북마크" title="북마크">${ic('bm')}</button></div>
        <label class="oc-f"><span>분류</span><select data-f="cat">${opt('', '미분류', !catOf(it.c))}${db.cats.map(c => opt(c.id, c.name, it.c === c.id)).join('')}${opt('+', '+ 새 분류…')}</select></label>
        <label class="oc-f"><span>시리즈</span><select data-f="ser">${opt('', '없음', !serOf(it))}${db.sers.map(s => opt(s.id, s.name, it.se === s.id)).join('')}${opt('+', '+ 새 시리즈…')}</select></label>
        <div class="oc-f"><span>키워드</span><div class="oc-kc">${kwOf(it).map(k => `<span class="oc-chip${(it.kw || []).includes(k.id) ? '' : ' auto'}">#${esc(k.name)}${(it.kw || []).includes(k.id) ? `<button type="button" data-a="kwx" data-v="${k.id}" aria-label="빼기">${ic('x')}</button>` : ''}</span>`).join('')}<input data-f="kw" placeholder="+ 키워드" enterkeyhint="done" autocomplete="off" list="oc-kwl"></div></div>
        <div class="oc-f"><span>나온 곳</span><div class="oc-cnt"><b>${it.n}번</b> · 처음 ${esc(kdt(it.a))} · 마지막 ${esc(kdt(it.z))}${w ? ` · <em class="oc-why">삭제 후보: ${esc(w)}</em>` : ''}</div></div>
        <div class="oc-refs">${(more ? src : src.slice(0, 8)).map(refLink).join('')}${!more && src.length > 8 ? `<button type="button" class="oc-more" data-a="refs" data-v="${id}">${src.length - 8}개 더 보기</button>` : ''}</div>
        ${it.o ? `<details class="oc-orig"><summary>원본 (고치기 전)</summary><p>${esc(it.o)}</p></details>` : ''}
        ${it.v && it.v.length ? `<details class="oc-orig"><summary>같이 묶은 글 ${it.v.length}</summary>${it.v.map(t => `<p>${esc(t)}</p>`).join('')}</details>` : ''}
    </div>`;
}
function counts() {
    const db = S.db, all = Object.values(db.items), c = { all: all.filter(it => !outOf(it)).length, cand: all.filter(why).length, un: all.filter(it => !catOf(it.c)).length };
    db.cats.forEach(x => { c['c:' + x.id] = all.filter(it => it.c === x.id).length; });
    return c;
}
function tabsHtml() {
    const c = counts(), db = S.db, t = S.tab;
    const tb = (v, l, n, cls) => `<button type="button" class="oc-tab${t === v ? ' on' : ''}${cls ? ' ' + cls : ''}" data-a="tab" data-v="${esc(v)}">${esc(l)}${n != null ? `<i>${n}</i>` : ''}</button>`;
    return tb('all', '전체', c.all) + db.cats.filter(x => !x.hrt).map(x => tb('c:' + x.id, x.name, c['c:' + x.id], x.out ? 'oc-tab-out' : '')).join('') + tb('c:', '미분류', c.un) +
        tb('ser', '시리즈', db.sers.length) + tb('sim', '비슷한 것') + tb('cand', '삭제 후보', c.cand, 'oc-tab-cand') + tb('gone', '휴지통', Object.keys(db.gone).filter(k => db.gone[k] && db.gone[k].t != null && !db.gone[k].al).length) +
        `<button type="button" class="oc-tab oc-tab-ed" data-a="cats" aria-label="분류 편집">${ic('folder')}편집</button>`;
}
// 첫 줄: 하트 · 북마크 · 분류 편집에서 하트한 분류
function favHtml() {
    const c = counts(), db = S.db, t = S.tab, all = Object.values(db.items);
    const ib = (v, i, n, l) => `<button type="button" class="oc-tab oc-tab-ic${t === v ? ' on' : ''}" data-a="tab" data-v="${v}" aria-label="${l}">${ic(i)}<i>${n}</i></button>`;
    return ib('h', 'heart', all.filter(it => it.h).length, '하트') + ib('b', 'bm', all.filter(it => it.b).length, '북마크') +
        db.cats.filter(x => x.hrt).map(x => `<button type="button" class="oc-tab${t === 'c:' + x.id ? ' on' : ''}${x.out ? ' oc-tab-out' : ''}" data-a="tab" data-v="c:${esc(x.id)}">${esc(x.name)}<i>${c['c:' + x.id]}</i></button>`).join('');
}
function kwsHtml() {
    const db = S.db;
    return db.kws.map(k => `<button type="button" class="oc-kf${S.kw === k.id ? ' on' : ''}" data-a="kwf" data-v="${k.id}" title="${esc(words(k).join(', '))}">#${esc(k.name)}</button>`).join('') +
        `<button type="button" class="oc-kf-ed" data-a="kws" aria-label="키워드 ${db.kws.length ? '편집' : '추가'}">${ic('tag')}</button>`;
}
function bodyHtml() {
    const db = S.db, t = S.tab;
    if (t === 'ser') {
        if (!db.sers.length) return '<p class="oc-empty">시리즈가 없어요 · 꾹 눌러 여러 개 고른 뒤 아래 \'시리즈\'로 묶어요</p>';
        return db.sers.map(s => `<button type="button" class="oc-sr" data-a="tab" data-v="s:${s.id}"><b>${esc(s.name)}</b><i>${s.ids.filter(id => db.items[id]).length}개</i></button>`).join('');
    }
    if (t === 'gone') {
        const g = Object.entries(db.gone).filter(([, v]) => v && v.t != null && !v.al).sort((a, b) => (b[1].d > a[1].d ? 1 : -1));
        if (!g.length) return '<p class="oc-empty">휴지통이 비었어요</p>';
        const left = d => Math.max(0, Math.ceil((Date.parse(d) + TRASH_DAYS * 864e5 - Date.now()) / 864e5));
        return `<p class="oc-hint">휴지통에 있는 동안은 다시 모아도 안 들어와요 · ${TRASH_DAYS}일 지나거나 비우면 글은 완전히 지워요 (지운 글이라는 표시만 남아서 다시 모아도 안 들어와요)<br><button type="button" class="oc-selall oc-del" data-a="trash-empty">${ic('trash')}휴지통 비우기</button></p>` + g.map(([k, v]) => `<div class="oc-gn"><p>${esc(v.t)}</p><i>${left(v.d)}일 남음</i><button type="button" data-a="restore" data-v="${k}">되살리기</button></div>`).join('');
    }
    if (t === 'sim') {
        S.sim = S.sim || similar();
        if (!S.sim.length) return '<p class="oc-empty">비슷한 것끼리 묶을 게 없어요</p>';
        return '<p class="oc-hint">띄어쓰기만 다른 같은 글 · 같은 글이 ' + Math.max(4, opt().sim || SIM0) + '자 넘게 이어서 겹치는 것끼리 (설정에서 바꿈) · 하나로 묶으면 위(많이 쓴 것)가 남고 나머지는 그 아래 \'같이 묶은 글\'로 · 횟수는 합쳐요</p>' +
            S.sim.map((g, i) => `<section class="oc-sg"><header><b>비슷한 것 ${g.length}개</b><button type="button" data-a="sim-merge" data-v="${i}">${ic('merge')}하나로 묶기</button></header>${g.map(id => itemHtml(id)).join('')}</section>`).join('');
    }
    if (t === 'pair') {
        const l = pairNow(); if (!l.length) return '<p class="oc-empty">묶을 짝이 없어요</p>';
        return `<p class="oc-hint">NPC · {{char}} ↔ PC · {{user}} 자리만 바뀌고 거의 같은 글끼리 · 묶으면 위(많이 쓴 것)가 남고 나머지는 '같이 묶은 글'로 그대로 · 횟수는 합쳐요 · 정보 줄 바꿔 복사 = 반대쪽 원래 글<br><button type="button" class="oc-selall" data-a="pair-all">${ic('merge')}${l.length}세트 전부 묶기</button></p>` +
            l.map((g, i) => `<section class="oc-sg"><header><b>짝 ${g.length}개</b><span class="oc-pb"><button type="button" data-a="pair-no" data-v="${i}">따로 두기</button><button type="button" data-a="pair-ok" data-v="${i}">${ic('merge')}묶기</button></span></header>${g.map(id => itemHtml(id)).join('')}</section>`).join('');
    }
    const a = ids();
    let head = '';
    if (/^s:/.test(t)) { const s = db.sers.find(x => x.id === t.slice(2)); if (s) head = `<div class="oc-sh"><b>${ic('stack')}${esc(s.name)}</b><button type="button" data-a="ser-ren" data-v="${s.id}">이름</button><button type="button" data-a="ser-un" data-v="${s.id}">풀기</button></div>`; }
    if (t === 'cand') head = `<p class="oc-hint">짧은 것(${opt().min}자 이하) · 날짜 들어간 것${opt().words.length ? ' · 정한 글 들어간 것' : ''} · AI 가 그 장면에서만 쓴 것 같다고 본 것 · 확인하고 지우거나 '남기기' (남기면 여기서 빠짐)<br><button type="button" class="oc-selall" data-a="sel-all">${ic('check')}여기 전부 고르기</button> <button type="button" class="oc-selall" data-a="sel-30">${ic('check')}30개씩</button></p>`;
    if ((S.q || '').trim() || S.kw) head += `<p class="oc-cnt-q"><b>${a.length}</b>개</p>`;   // 찾기 · 키워드 결과 수
    if (!a.length) return head + `<p class="oc-empty">${S.q || S.kw ? '찾는 게 없어요' : t === 'all' ? '아직 OOC 가 없어요 · 케덕 백업을 저장하면 자동으로 모여요' : '비어 있어요'}</p>`;
    return head + a.slice(0, S.lim).map((id, i) => itemHtml(id, /^s:/.test(t) ? i + 1 : 0)).join('') + (a.length > S.lim ? `<button type="button" class="oc-more" data-a="lim">${a.length - S.lim}개 더 보기</button>` : '');
}
function aiHtml() {
    const a = S.ai; if (!a) return '';
    if (a.wait) return `<div class="oc-ai">${ic('ai')}<span>AI 가 분류하는 중… (1~3분)</span></div>`;
    if (a.err) return `<div class="oc-ai err">${ic('ai')}<span>AI 분류 실패 · ${esc(a.err)}</span><button type="button" data-a="ai-x">닫기</button></div>`;
    const n = (a.cats || []).reduce((s, c) => s + (c.ids || []).length, 0);
    if ((a.del || []).length && !n && !(a.junk || []).length) return `<div class="oc-ai">${ic('trash')}<span>예전에 지웠다가 다시 들어온 글 ${a.del.length}개<small>누르면 휴지통으로 가요 · 정리해 둔 글은 그대로 · ${TRASH_DAYS}일 안엔 되살릴 수 있어요</small></span><button type="button" class="on" data-a="ai-ok">한 번에 빼기</button><button type="button" data-a="ai-x">닫기</button></div>`;
    return `<div class="oc-ai">${ic('ai')}<span>${a.by === 'claude' ? 'Claude' : 'AI'} 제안 · 분류 ${(a.cats || []).length}개 (${n}개 글)${(a.junk || []).length ? ` · 삭제 후보 ${a.junk.length}개` : ''}${(a.del || []).length ? ` · 휴지통으로 ${a.del.length}개` : ''}<small>${(a.cats || []).map(c => S.db.cats.some(x => low(x.name) === low(c.name)) ? esc(c.name) : `<b class="oc-new">새</b>${esc(c.name)}`).join(' · ')}</small></span><button type="button" class="on" data-a="ai-ok">적용</button><button type="button" data-a="ai-x">버리기</button></div>`;
}
function render() {
    const el = S.el; if (!el || !el.isConnected) return;
    const n = Object.keys(S.db.items).length, uses = Object.values(S.db.items).reduce((s, it) => s + it.n, 0);
    try { if (localStorage.getItem(LS + 'ooc_n') !== String(n || '')) { localStorage.setItem(LS + 'ooc_n', String(n || '')); window.dispatchEvent(new Event('bang-ooc')); } } catch (e) {}
    const y = window.scrollY, keep = $('.oc-toast', el), xs = $$('.oc-tabs, .oc-kws', el).map(x => x.scrollLeft);
    const open = $('.oc-sheet:not([hidden])', el), html = `<div class="oc${S.selecting ? ' oc-selecting' : ''}">
      <div class="oc-head"><div class="oc-kicker">OOC</div><h2 class="oc-title">OOC 서랍</h2><div class="oc-meta"><b>${n}</b>개<i class="oc-dot">·</i>${uses}번 씀${S.busy ? `<i class="oc-dot">·</i><span class="oc-busy">${esc(S.busy)}</span>` : ''}${S.mainLocked ? '<i class="oc-dot">·</i><a href="#main">MAIN 잠김 (열면 같이 모아요)</a>' : ''}</div></div>
      <div class="oc-bar">
        <button type="button" data-a="find" class="${S.findOn ? 'on' : ''}" aria-label="찾기" title="찾기">${ic('search')}</button>
        <button type="button" data-a="sort" aria-label="정렬" title="정렬">${ic('sort')}<small>${{ z: '최근', n: '많이', f: '적게', a: '처음', k: '가나다' }[S.sort]}</small></button>
        <button type="button" data-a="ai" aria-label="AI 분류" title="AI 분류 (미분류 · 삭제 후보)">${ic('ai')}</button>
        <button type="button" data-a="opt" aria-label="설정" title="설정 (삭제 후보 글자 수 · 글)">${ic('gear')}</button>
        <button type="button" data-a="collect" aria-label="다시 모으기" title="다시 모으기 (드림홈 방 · MAIN 은 이번 달)">${ic('refresh')}</button>
        <button type="button" data-a="add" aria-label="OOC 추가" title="OOC 직접 추가 (삭제 후보 · AI 분류 안 함)">${ic('plus')}</button>
        <span class="oc-sp"></span>
        <button type="button" data-a="undo" aria-label="되돌리기" title="되돌리기"${S.undo.length ? '' : ' disabled'}>${ic('undo')}</button>
        <button type="button" data-a="redo" aria-label="다시" title="다시"${S.redo.length ? '' : ' disabled'}>${ic('redo')}</button>
      </div>
      <div class="oc-search"${S.findOn || S.q ? '' : ' hidden'}><input id="oc-q" type="search" placeholder="찾기 · #키워드" value="${esc(S.q)}" autocomplete="off" enterkeyhint="search"></div>
      <div class="oc-tabs oc-fav">${favHtml()}</div>
      <div class="oc-kws">${kwsHtml()}</div>
      <div class="oc-tabs">${tabsHtml()}</div>
      ${aiHtml()}${pairHtml()}
      <div class="oc-list">${bodyHtml()}</div>
      <datalist id="oc-kwl">${S.db.kws.map(k => `<option value="${esc(k.name)}">`).join('')}</datalist>
    </div>
    <div class="oc-selbar"${S.selecting ? '' : ' hidden'}><div class="oc-sbh"><b>${S.sel.size}개 골랐어요</b><button type="button" data-a="sel-all">전부</button><button type="button" data-a="sel-30">30개씩</button><button type="button" data-a="sel-none">해제</button><button type="button" class="oc-sbo" data-a="openall" aria-label="${allOpen() ? '전부 접기' : '전부 펼치기'}" title="${allOpen() ? '전부 접기' : '전부 펼치기'}">${ic(allOpen() ? 'fold' : 'unfold')}</button><button type="button" class="oc-sbx" data-a="sel-close" aria-label="닫기">${ic('x')}</button></div>
      <div class="oc-sbb">${[['sel-copy', 'copy', '복사'], ['sel-cat', 'folder', '분류'], ['sel-kw', 'tag', '키워드'], ['sel-ser', 'stack', '시리즈'], ['sel-merge', 'merge', '묶기']].concat(S.tab === 'cand' ? [['sel-keep', 'keep', '남기기']] : []).concat([['sel-del', 'trash', '삭제']]).map(([a, i, l]) => `<button type="button" data-a="${a}"${S.sel.size ? '' : ' disabled'}${a === 'sel-del' ? ' class="oc-del"' : ''}>${ic(i)}<span>${l}</span></button>`).join('')}</div></div>
    <div class="oc-sheet" hidden></div><div class="oc-toast" hidden></div>`;
    if (open) {   // 열어 둔 창(설정 · 분류 · 키워드 …)은 건드리지 않고 나머지만 다시 그림 (저장 · 모으기가 끝날 때마다 창이 꺼지던 것 · 치던 글 · 자판도 그대로)
        const t = document.createElement('template'); t.innerHTML = html; t.content.querySelector('.oc-sheet').remove();
        [...el.childNodes].forEach(x => { if (x !== open) x.remove(); }); el.insertBefore(t.content, open);
    } else el.innerHTML = html;
    if (keep) $('.oc-toast', el).replaceWith(keep);   // 알림은 다시 그려도 그대로
    $$('.oc-tabs, .oc-kws', el).forEach((x, i) => { if (xs[i]) x.scrollLeft = xs[i]; });   // 탭 줄 옆으로 넘긴 자리 그대로
    window.scrollTo(0, y);
}
let toastT = null;
function toast(msg, undo) {
    const t = S.el && $('.oc-toast', S.el); if (!t) return;
    t.innerHTML = esc(msg) + (undo ? `<button type="button" data-a="undo">되돌리기</button>` : '');
    t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { t.hidden = true; }, 3500);
}

/* ---------------- 바꾸기 · 되돌리기 · 저장 ---------------- */
function act(label, fn) {
    if (!canW()) { toast('이 기기에 GitHub 토큰이 없어서 못 바꿔요'); return false; }
    const before = JSON.stringify(S.db);
    if (fn(S.db) === false) return false;
    S.undo.push(before); if (S.undo.length > 40) S.undo.shift(); S.redo = [];
    S.sim = null; S.dirty = true; clearTimeout(S.saveT); S.saveT = setTimeout(flush, 1200);
    render(); if (label) toast(label, true);
    return true;
}
function undoRedo(back) {
    const from = back ? S.undo : S.redo, to = back ? S.redo : S.undo; if (!from.length) return;
    to.push(JSON.stringify(S.db)); S.db = JSON.parse(from.pop());
    S.sim = null; S.dirty = true; clearTimeout(S.saveT); S.saveT = setTimeout(flush, 1200);
    for (const id of [...S.sel]) if (!S.db.items[id]) S.sel.delete(id);
    render(); sheetAgain(); toast(back ? '되돌렸어요' : '다시 했어요');
}
// 저장: 그 사이 백업으로 새로 들어온 것(다른 기기 · 백업)은 살려서 합침
const marks = db => new Set(Object.keys(db.gone).concat(Object.keys(db.done)));
function mergeIn(cur) {
    const db = S.db;
    // 이 화면을 연 뒤 다른 기기에서 지우거나 비운 것 → 여기 옛 목록으로 되살리지 않게 그대로 따름
    [['gone', 'done'], ['done', 'gone']].forEach(([a, b]) => { for (const k in cur[a]) if (!S.marks.has(k) && !db[a][k]) {
        db[a][k] = cur[a][k]; if (a === 'done') delete db[b][k]; delete db.alias[k];
        if (db.items[k] && !cur.items[k]) { delete db.items[k]; db.sers.forEach(s => { s.ids = s.ids.filter(x => x !== k); }); S.sel.delete(k); S.info.delete(k); }
    } });
    for (const [id, it] of Object.entries(cur.items)) {
        if (db.gone[id] || db.alias[id]) continue;
        const mine = db.items[id];
        if (!mine) { if (!S.seen.has(id)) db.items[id] = it; continue; }
        const have = new Set(mine.src.map(x => x[0]));
        (it.src || []).forEach(x => { if (!have.has(x[0])) { mine.src.push(x); if (x[1] && x[1] > mine.z) mine.z = x[1]; if (x[1] && x[1] < mine.a) mine.a = x[1]; } });
        mine.n = mine.src.length;
    }
    db.rooms = Object.assign({}, cur.rooms, db.rooms);
    db.scan = Object.assign({}, cur.scan, db.scan);
    db.pv = Math.max(db.pv || 0, cur.pv || 0);
    return db;
}
async function flush() {
    if (!S.dirty) return; S.dirty = false;
    setBusy('저장 중…');
    const n0 = Object.keys(S.db.items).length;
    try { await repo().commit('OOC 서랍', {}, { [PATH]: { fallback: null, mutate: cur => JSON.parse(JSON.stringify(mergeIn(fix(cur)))) } }); Object.keys(S.db.items).forEach(id => S.seen.add(id)); S.marks = marks(S.db); S.busy = ''; if (!S.edit && Object.keys(S.db.items).length !== n0) render(); else setBusy(''); }
    catch (e) { S.dirty = true; setBusy(''); toast('저장 실패: ' + (e.message || e)); }
}
function setBusy(t) { S.busy = t; const m = S.el && $('.oc-meta', S.el); if (!m) return; const b = $('.oc-busy', m); if (b && t) b.textContent = t; else if (b && S.edit) b.remove(); else if (t || b) render(); }

// 지우기 · 묶기 (지운 건 묘비: 다시 모아도 안 들어옴)
function kill(db, id) {
    const it = db.items[id]; if (!it) return;
    const d = new Date().toISOString();
    db.gone[id] = { t: it.t.slice(0, 300), d };
    Object.keys(db.alias).forEach(k => { if (db.alias[k] === id) { db.gone[k] = { t: db.gone[id].t, d, al: id }; delete db.alias[k]; } });
    db.sers.forEach(s => { s.ids = s.ids.filter(x => x !== id); });
    delete db.items[id]; S.sel.delete(id); S.info.delete(id); S.open.delete(id);
}
const serIn = (db, it) => it.se && db.sers.some(s => s.id === it.se);
function merge(db, main, others) {
    const m = db.items[main]; if (!m) return;
    for (const id of others) {
        const b = db.items[id]; if (!b || id === main) continue;
        const have = new Set(m.src.map(x => x[0]));
        b.src.forEach(x => { if (!have.has(x[0])) m.src.push(x); });
        m.v = [...new Set((m.v || []).concat([b.o || b.t, b.o ? b.t : null], b.v || []).filter(Boolean))].filter(t => t !== m.t && key(t) !== key(m.t));   // 띄어쓰기만 다른 건 따로 안 남김
        m.kw = [...new Set((m.kw || []).concat(b.kw || []))]; if (!m.kw.length) delete m.kw;
        if (!m.c && b.c) m.c = b.c;
        if (b.h) m.h = 1; if (b.b) m.b = 1; if (b.keep) m.keep = 1;
        if (b.se && !serIn(db, m)) { const s = db.sers.find(x => x.id === b.se); if (s && s.ids.includes(id)) { s.ids = s.ids.map(x => x === id ? main : x); m.se = s.id; } }   // 시리즈 자리도 이어받음
        if (b.a < m.a) m.a = b.a; if (b.z > m.z) m.z = b.z;
        db.alias[id] = main; Object.keys(db.alias).forEach(k => { if (db.alias[k] === id) db.alias[k] = main; });
        db.sers.forEach(s => { s.ids = s.ids.filter(x => x !== id); });
        delete db.items[id]; S.sel.delete(id); S.info.delete(id);
    }
    m.n = m.src.length;
}
function addKw(db, name) {
    name = String(name || '').trim().replace(/^#/, ''); if (!name) return null;
    let k = db.kws.find(x => low(x.name) === low(name) || (x.w || []).some(w => low(w) === low(name)));
    if (!k) { k = { id: uid('k'), name, w: [] }; db.kws.push(k); }
    return k;
}
function addCat(db, name) {
    name = String(name || '').trim(); if (!name) return null;
    let c = db.cats.find(x => low(x.name) === low(name));
    if (!c) { c = { id: uid('c'), name }; db.cats.push(c); }
    return c;
}
function addSer(db, name) {
    name = String(name || '').trim(); if (!name) return null;
    let s = db.sers.find(x => low(x.name) === low(name));
    if (!s) { s = { id: uid('s'), name, ids: [] }; db.sers.push(s); }
    return s;
}
function setSer(db, id, sid) {
    db.sers.forEach(s => { s.ids = s.ids.filter(x => x !== id); });
    const it = db.items[id]; if (!it) return;
    if (sid) { const s = db.sers.find(x => x.id === sid); if (s) { s.ids.push(id); it.se = sid; } } else delete it.se;
}
async function copy(t) {
    try { await navigator.clipboard.writeText(t); return true; } catch (e) {}
    const ta = document.createElement('textarea'); ta.value = t; ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
    document.body.appendChild(ta); ta.select(); ta.setSelectionRange(0, t.length);
    let ok = false; try { ok = document.execCommand('copy'); } catch (e) {}
    ta.remove(); return ok;
}
const selList = () => { const order = ids(); const s = S.selOrder.filter(id => S.sel.has(id) && S.db.items[id]); order.forEach(id => { if (S.sel.has(id) && !s.includes(id)) s.push(id); }); return s; };
// 지금 보이는 줄 전부 펼침/접힘
const shown = () => S.tab === 'sim' ? (S.sim || []).flat() : /^(ser|gone)$/.test(S.tab) ? [] : ids().slice(0, S.lim);
const allOpen = () => { const l = shown(); return l.length > 0 && l.every(id => S.open.has(id)); };
function setSelecting(on) { S.selecting = on; if (!on) { S.sel.clear(); S.selOrder = []; } render(); }
function toggleSel(id) { if (S.sel.has(id)) S.sel.delete(id); else { S.sel.add(id); S.selOrder.push(id); } const c = S.el && $(`.oc-it[data-id="${CSS.escape(id)}"]`, S.el); if (c) c.classList.toggle('sel', S.sel.has(id)); const h = S.el && $('.oc-sbh b', S.el); if (h) h.textContent = S.sel.size + '개 골랐어요'; $$('.oc-sbb button', S.el).forEach(b => { b.disabled = !S.sel.size; }); }

/* ---------------- 묻는 창 (이름 넣기 · 확인) — 브라우저 prompt/confirm 대신 ---------------- */
function pop(o) {
    return new Promise(res => {
        const old = document.querySelector('.oc-pop'); if (old) old.remove();
        const w = document.createElement('div'); w.className = 'oc-pop';
        const chips = (o.list || []).filter(Boolean);
        w.innerHTML = `<div class="oc-popc" role="dialog" aria-modal="true">${o.icon ? `<span class="oc-popi${o.danger ? ' danger' : ''}">${ic(o.icon)}</span>` : ''}<b class="oc-popt">${esc(o.title)}</b>${o.msg ? `<p class="oc-popm">${esc(o.msg)}</p>` : ''}`
            + (o.area ? `<textarea class="oc-popin oc-popta" rows="5" placeholder="${esc(o.ph || '')}">${esc(o.value || '')}</textarea>` : o.input ? `<input class="oc-popin" value="${esc(o.value || '')}" placeholder="${esc(o.ph || '')}" maxlength="30" enterkeyhint="done" autocomplete="off">` : '')
            + (chips.length ? `<div class="oc-popl"><small>${esc(o.listLabel || '이미 있는 것 · 누르면 거기로')}</small><div>${chips.map(x => `<button type="button" data-pick="${esc(x)}">${esc(x)}</button>`).join('')}</div></div>` : '')
            + `<div class="oc-popb"><button type="button" class="no">${esc(o.no || '취소')}</button><button type="button" class="ok${o.danger ? ' danger' : ''}">${esc(o.ok || '확인')}</button></div></div>`;
        document.body.appendChild(w);
        const inp = $('.oc-popin', w), okB = $('.ok', w), val = () => inp ? inp.value.trim() : true;
        const sync = () => { if (inp) okB.disabled = !inp.value.trim(); }; sync();
        const done = v => { document.removeEventListener('keydown', key, true); w.classList.add('out'); setTimeout(() => w.remove(), 220); res(v); };
        const key = e => { if (e.key === 'Escape') { e.preventDefault(); done(null); } else if (e.key === 'Enter' && !e.isComposing && !(o.area && !(e.metaKey || e.ctrlKey))) { e.preventDefault(); if (val()) done(val()); } };
        document.addEventListener('keydown', key, true);
        if (inp) inp.addEventListener('input', sync);
        w.addEventListener('click', e => { const p = e.target.closest('[data-pick]'); if (p) return done(p.dataset.pick); if (e.target === w || e.target.closest('.no')) done(null); else if (e.target.closest('.ok') && !okB.disabled) done(val()); });
        if (inp) setTimeout(() => { inp.focus(); inp.select(); }, 80);
    });
}
const askName = (title, ph, list, value) => pop({ title, ph, input: true, value, list, icon: 'folder', ok: value ? '바꾸기' : '만들기' });
const askOk = (title, msg, ok, danger) => pop({ title, msg, ok, danger, icon: danger ? 'trash' : 'check' });
// 휴지통: 오래된 것(또는 전부) 글은 비우고 표시만 (다시 모아도 안 들어오게)
function purge(db, all) {
    let n = 0; const lim = Date.now() - TRASH_DAYS * 864e5;
    for (const k in db.gone) { const g = db.gone[k]; if (!g || g.t == null || all || !(Date.parse(g.d) > lim)) { delete db.gone[k]; db.done[k] = new Date().toISOString(); n++; } }   // 글은 완전히 지우고 '지운 글' 표시(done)만 남김 → 다시 모아도 안 들어옴
    return n;
}
// 손으로 분류를 정하면 = 남길 글 (삭제 후보에서 빠짐)
const keepIt = it => { if (it && why(it)) { it.keep = 1; delete it.j; return 1; } return 0; };

/* ---------------- 시트 (분류 · 키워드 · 정렬 · 고르기) ---------------- */
function sheet(html, quiet, again) {   // again = 되돌리기 뒤 새 값으로 다시 그리는 함수
    const sh = $('.oc-sheet', S.el); if (!sh) return; const top = quiet && sh.firstChild ? sh.firstChild.scrollTop : 0; S.shf = again || null;
    sh.innerHTML = `<div class="oc-shb">${html}</div>`; sh.hidden = false;
    const b = $('.oc-shb', sh); if (top) b.scrollTop = top; if (!quiet) b.animate([{ transform: 'translateY(30px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 320, easing: EASE });
    const i = $('input:not([type=hidden])', sh); if (i && !('ontouchstart' in window)) i.focus();
}
const closeSheet = () => { const sh = S.el && $('.oc-sheet', S.el); if (sh) { sh.hidden = true; sh.innerHTML = ''; } };
const sheetAgain = () => { const sh = S.el && $('.oc-sheet', S.el); if (sh && !sh.hidden && S.shf) S.shf(1); };
function catsSheet(q) {
    sheet(`<h3>분류 편집</h3><p class="oc-hint">이름 바꾸면 바로 · 지우면 그 분류 글은 미분류로 · 눈 끄면 '전체'에 안 나오고 그 분류 탭에서만 보여요</p>` +
        S.db.cats.map((c, i) => `<div class="oc-er oc-cr"><input data-f="cat-name" data-v="${c.id}" value="${esc(c.name)}"><button type="button" class="oc-out${c.out ? ' off' : ''}" data-a="cat-out" data-v="${c.id}" aria-label="${c.out ? '전체에 넣기' : '전체에서 빼기'}" title="${c.out ? '전체에 안 나옴 · 누르면 넣기' : '전체에 나옴 · 누르면 빼기'}">${ic(c.out ? 'eyeoff' : 'eye')}</button><button type="button" class="oc-hr${c.hrt ? ' on' : ''}" data-a="cat-hrt" data-v="${c.id}" aria-label="${c.hrt ? '하트 줄에서 빼기' : '하트 줄로'}" title="${c.hrt ? '하트 줄에 나옴 · 누르면 아래 줄로' : '누르면 하트 · 북마크 줄로'}">${ic('heart')}</button>${i ? `<button type="button" data-a="cat-up" data-v="${c.id}" aria-label="위로">${ic('up')}</button>` : ''}<button type="button" class="oc-del" data-a="cat-del" data-v="${c.id}" aria-label="지우기">${ic('trash')}</button></div>`).join('') +
        `<form class="oc-er oc-cr" data-f="cat-add"><input placeholder="새 분류 이름" enterkeyhint="done"><button type="submit">추가</button></form><button type="button" class="oc-shx" data-a="sheet-x">닫기</button>`, q, catsSheet);
}
function optSheet(q) {
    const o = opt();
    sheet(`<h3>설정</h3><p class="oc-hint">삭제 후보는 확인만 하는 곳이에요 (자동으로 안 지워요) · '남기기' 한 건 빠져요</p>
        <form class="oc-er oc-cr" data-f="opt-min"><span class="oc-ol">글자 수</span><input type="number" inputmode="numeric" min="0" max="500" value="${o.min}"><span class="oc-ol">자 이하 = 삭제 후보</span><button type="submit">저장</button></form>
        <p class="oc-hint" style="margin-top:14px">비슷한 것: 띄어쓰기만 다르면 늘 한 무리 · 그 밖엔 같은 글이 이만큼 이어서 겹치면</p>
        <form class="oc-er oc-cr" data-f="opt-sim"><span class="oc-ol">글자 수</span><input type="number" inputmode="numeric" min="4" max="500" value="${o.sim}"><span class="oc-ol">자 넘게 겹침</span><button type="submit">저장</button></form>
        <p class="oc-hint" style="margin-top:14px">이 글이 들어가면 삭제 후보 (대소문자 같게)</p>` +
        o.words.map((w, i) => `<div class="oc-er oc-cr"><input value="${esc(w)}" readonly><button type="button" class="oc-del" data-a="opt-wdel" data-v="${i}" aria-label="지우기">${ic('trash')}</button></div>`).join('') +
        `<form class="oc-er oc-cr" data-f="opt-word"><input placeholder="예: 날씨, 오늘은" enterkeyhint="done"><button type="submit">추가</button></form><button type="button" class="oc-shx" data-a="sheet-x">닫기</button>`, q, optSheet);
}
function kwsSheet(q) {
    sheet(`<h3>키워드</h3><p class="oc-hint">글에 낱말이 들어 있으면 자동으로 붙어요 (대소문자 같게) · 여러 낱말을 쉼표로 = 한 키워드 (예: 룩북, 이미지, 프롬프트)</p>` +
        S.db.kws.map(k => `<div class="oc-er oc-kr"><input data-f="kw-name" data-v="${k.id}" value="${esc(k.name)}" placeholder="이름"><input data-f="kw-w" data-v="${k.id}" value="${esc((k.w || []).join(', '))}" placeholder="같이 볼 낱말 (쉼표)"><button type="button" class="oc-del" data-a="kw-del" data-v="${k.id}" aria-label="지우기">${ic('trash')}</button></div>`).join('') +
        `<form class="oc-er oc-kr" data-f="kw-add"><input name="n" placeholder="새 키워드 (예: NSFW)"><input name="w" placeholder="같이 볼 낱말 (쉼표)"><button type="submit">추가</button></form><button type="button" class="oc-shx" data-a="sheet-x">닫기</button>`, q, kwsSheet);
}
function pickSheet(kind) {
    const db = S.db, L = { cat: ['분류로 옮기기', db.cats, '새 분류 이름'], kw: ['키워드 붙이기', db.kws, '새 키워드'], ser: ['시리즈에 넣기 (고른 순서대로)', db.sers, '새 시리즈 이름'] }[kind];
    sheet(`<h3>${L[0]} · ${S.sel.size}개</h3><div class="oc-pk">` + (kind === 'cat' ? `<button type="button" data-a="pick" data-k="cat" data-v="">미분류</button>` : '') + (kind === 'ser' ? `<button type="button" data-a="pick" data-k="ser" data-v="">시리즈에서 빼기</button>` : '') +
        L[1].map(x => `<button type="button" data-a="pick" data-k="${kind}" data-v="${x.id}">${kind === 'kw' ? '#' : ''}${esc(x.name)}</button>`).join('') + `</div>` +
        `<form class="oc-er" data-f="pick-new" data-k="${kind}"><input placeholder="${L[2]}" enterkeyhint="done"><button type="submit">추가</button></form><button type="button" class="oc-shx" data-a="sheet-x">닫기</button>`);
}
function doPick(kind, v, name) {
    const list = selList(); if (!list.length) return;
    act(`${list.length}개 ${{ cat: '분류 옮겼어요', kw: '키워드 붙였어요', ser: '시리즈에 넣었어요' }[kind]}`, db => {
        if (kind === 'cat') { const c = name ? addCat(db, name) : null; list.forEach(id => { if (c || v) { db.items[id].c = c ? c.id : v; keepIt(db.items[id]); } else delete db.items[id].c; }); }
        if (kind === 'kw') { const k = name ? addKw(db, name) : db.kws.find(x => x.id === v); if (!k) return false; list.forEach(id => { const it = db.items[id]; it.kw = [...new Set((it.kw || []).concat(k.id))]; }); }
        if (kind === 'ser') { const s = name ? addSer(db, name) : null; list.forEach(id => setSer(db, id, s ? s.id : v)); }
    });
    closeSheet(); setSelecting(false);
}

// 직접 추가: 삭제 후보 · AI 분류 안 함 (분류는 내가) · 키워드 · 찾기엔 잡힘 → 넣고 바로 정보 줄 열림
// 추가 카드 (툴바 + · 글 드래그 둘 다 이것 하나): 글 · 분류 · 시리즈 · 키워드 (정보 줄과 같은 모양)
function addCard(t0) {
    return new Promise(res => {
        const old = document.querySelector('.oc-pop'); if (old) old.remove();
        const db = S.db, kws = [];
        const opt = (v, l) => `<option value="${esc(v)}">${esc(l)}</option>`;
        const w = document.createElement('div'); w.className = 'oc-pop';
        w.innerHTML = `<div class="oc-popc oc-addc" role="dialog" aria-modal="true">
            <textarea class="oc-popin oc-popta" rows="5">${esc(t0 || '')}</textarea>
            <div class="oc-addf">
              <label class="oc-f"><span>분류</span><select data-k="c">${opt('', '미분류')}${db.cats.map(c => opt(c.id, c.name)).join('')}${opt('+', '+ 새 분류…')}</select><input class="oc-addn" data-k="cn" placeholder="새 분류 이름" hidden autocomplete="off"></label>
              <label class="oc-f"><span>시리즈</span><select data-k="se">${opt('', '없음')}${db.sers.map(x => opt(x.id, x.name)).join('')}${opt('+', '+ 새 시리즈…')}</select><input class="oc-addn" data-k="sn" placeholder="새 시리즈 이름" hidden autocomplete="off"></label>
              <div class="oc-f"><span>키워드</span><div class="oc-kc"><input data-k="kw" placeholder="+ 키워드" enterkeyhint="done" autocomplete="off" list="oc-kwl"></div></div>
            </div>
            <div class="oc-popb"><button type="button" class="no">취소</button><button type="button" class="ok">넣기</button></div></div>`;
        document.body.appendChild(w);
        const ta = $('textarea', w), okB = $('.ok', w), kc = $('.oc-kc', w), kin = $('[data-k=kw]', w), g = k => $(`[data-k=${k}]`, w);
        const sync = () => { okB.disabled = !ta.value.trim(); }; sync(); ta.addEventListener('input', sync);
        const chips = () => { $$('.oc-chip', kc).forEach(x => x.remove()); kin.insertAdjacentHTML('beforebegin', kws.map((n, i) => `<span class="oc-chip">#${esc(n)}<button type="button" data-x="${i}" aria-label="빼기">${ic('x')}</button></span>`).join('')); };
        const addK = () => { const n = kin.value.trim().replace(/^#/, ''); kin.value = ''; if (n && !kws.some(x => low(x) === low(n))) { kws.push(n); chips(); } };
        kin.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); addK(); } });
        kin.addEventListener('change', addK);
        ['c', 'se'].forEach(k => g(k).addEventListener('change', e => { const n = g(k === 'c' ? 'cn' : 'sn'); n.hidden = e.target.value !== '+'; if (!n.hidden) n.focus(); }));
        const done = v => { document.removeEventListener('keydown', esc1, true); w.classList.add('out'); setTimeout(() => w.remove(), 220); res(v); };
        const esc1 = e => { if (e.key === 'Escape') { e.preventDefault(); done(null); } };
        document.addEventListener('keydown', esc1, true);
        w.addEventListener('click', e => {
            const x = e.target.closest('[data-x]'); if (x) { kws.splice(+x.dataset.x, 1); return chips(); }
            if (e.target === w || e.target.closest('.no')) return done(null);
            if (e.target.closest('.ok') && !okB.disabled) { addK(); const c = g('c').value, se = g('se').value; done({ t: ta.value.trim(), c: c === '+' ? '' : c, cn: c === '+' ? g('cn').value.trim() : '', se: se === '+' ? '' : se, sn: se === '+' ? g('sn').value.trim() : '', kw: kws }); }
        });
        setTimeout(() => { ta.focus(); if (!t0) return; ta.setSelectionRange(ta.value.length, ta.value.length); }, 80);
    });
}
async function addOne(given) {
    if (!canW()) return toast('이 기기에 GitHub 토큰이 없어서 못 넣어요');
    const r = await addCard(given); if (!r || !r.t) return;
    const t = r.t, k = hid(t), db = S.db, ex = db.alias[k] || k;
    if (db.items[ex]) { S.tab = 'all'; S.open.add(ex); S.info.add(ex); render(); return toast('이미 있어요 · 그 줄을 열었어요'); }
    const now = new Date().toISOString();
    act('넣었어요', d => {
        delete d.gone[k];
        const it = d.items[k] = { t, n: 0, src: [], a: now, z: now, add: now, m: 1 };
        const c = r.cn ? addCat(d, r.cn) : d.cats.find(x => x.id === r.c); if (c) it.c = c.id;
        const sr = r.sn ? addSer(d, r.sn) : d.sers.find(x => x.id === r.se); if (sr) setSer(d, k, sr.id);
        const ks = r.kw.map(n => addKw(d, n)).filter(Boolean).map(x => x.id); if (ks.length) it.kw = [...new Set(ks)];
    });
    S.tab = 'all'; S.kw = '';
    S.open.add(k); S.info.add(k); render();
}

// 글 드래그(꾹 눌러 고르기) → 고른 곳 밑에 작은 'OOC 추가' → 바로 직접 추가
let selBtn = null, selTxt = '';
function selWatch() {
    if (selWatch.on) return; selWatch.on = 1;
    let t = 0;
    document.addEventListener('selectionchange', () => { clearTimeout(t); t = setTimeout(selPlace, 120); });
    addEventListener('scroll', () => { if (selBtn && !selBtn.hidden) selPlace(); }, true);
}
function selPlace() {
    const sel = getSelection(), hide = () => { if (selBtn) selBtn.hidden = true; selTxt = ''; };
    if (!S.el || !S.el.isConnected || !sel || sel.isCollapsed || !sel.rangeCount) return hide();
    const a = sel.anchorNode, f = sel.focusNode, inTx = n => { const e = n && (n.nodeType === 1 ? n : n.parentElement); return !!(e && S.el.contains(e) && e.closest('.oc-tx, .oc-info p, .oc-orig p')); };
    if (!inTx(a) || !inTx(f)) return hide();
    const txt = sel.toString().replace(/\u00a0/g, ' ').trim(); if (txt.length < 2) return hide();
    if (!selBtn) {
        selBtn = document.createElement('button'); selBtn.type = 'button'; selBtn.className = 'oc-selp'; selBtn.hidden = true;
        selBtn.innerHTML = ic('plus') + '<span>OOC 추가</span>';
        selBtn.addEventListener('pointerdown', e => e.preventDefault());   // 누르는 순간 고른 글이 풀리지 않게
        selBtn.addEventListener('mousedown', e => e.preventDefault());
        selBtn.addEventListener('click', () => { const v = selTxt; selBtn.hidden = true; try { getSelection().removeAllRanges(); } catch (e) {} if (v) addOne(v); });
        document.body.appendChild(selBtn);
    }
    selTxt = txt;
    const rs = sel.getRangeAt(0).getClientRects(), last = rs[rs.length - 1] || sel.getRangeAt(0).getBoundingClientRect(), first = rs[0] || last;
    selBtn.hidden = false;
    const w = selBtn.offsetWidth, h = selBtn.offsetHeight, bar = $('.oc-selbar:not([hidden])', S.el), lim = bar ? bar.getBoundingClientRect().top - 8 : innerHeight - 10;
    let y = last.bottom + 30;   // 끝 손잡이 밑 (아이폰 기본 메뉴는 위)
    if (y + h > lim) y = Math.max(8, first.top - h - 44);
    const x = Math.min(innerWidth - w - 8, Math.max(8, last.right - w / 2));
    selBtn.style.left = x + 'px'; selBtn.style.top = y + 'px';
}

/* ---------------- AI 분류 (cave-ai.yml · 사람이 '적용'해야 바뀜) ---------------- */
async function aiAsk() {
    if (!canW()) return toast('이 기기에 GitHub 토큰이 없어요');
    const db = S.db, un = Object.keys(db.items).filter(id => !catOf(db.items[id].c) && !db.items[id].m);   // 직접 넣은 건 내가 분류
    let send = un;
    if (!un.length) send = Object.keys(db.items).filter(id => !db.items[id].m);
    if (!send.length) return toast('분류할 OOC 가 없어요');
    // 누르면 바로 시작하지 않고 한 번 물어봄 (사용자 뜻) · 닫으면 아무것도 안 함
    if (!await askOk('AI 분류 할까요?', (un.length ? `미분류 ${un.length}개` : `미분류가 없어서 전부(${send.length}개) 다시`) + ` 분류해요${send.length > 700 ? ' · 한 번에 700개까지' : ''} · 적용하기 전엔 안 바뀌어요`, '돌리기')) return;
    if (S.ai && S.ai.wait) return;
    const at = new Date().toISOString();
    S.ai = { wait: true, req: at, all: !un.length }; render();
    try {
        await repo().commit('AI 제안: 요청', {}, { [AIREQ]: { fallback: null, mutate: () => ({ kind: 'ooc', at, ids: send.slice(0, 700), cats: db.cats.map(c => ({ name: c.name, ex: Object.keys(db.items).filter(id => db.items[id].c === c.id).sort((x, y) => db.items[y].n - db.items[x].n).slice(0, 6) })) }) } });
        try { localStorage.setItem(LS + 'ooc_ai', JSON.stringify({ req: at, all: !un.length })); } catch (e) {}
        aiPoll(at, Date.now());
    } catch (e) { S.ai = { err: e.message || String(e) }; render(); }
}
async function aiPoll(at, t0) {
    if (!S.el || !S.el.isConnected || !S.ai || S.ai.req !== at) return;
    const r = await repo().readJSON(AIOUT, null).catch(() => null);
    if (r && r.req === at) { S.ai = Object.assign({ req: at, all: S.ai.all }, r, { wait: false }); try { localStorage.removeItem(LS + 'ooc_ai'); } catch (e) {} render(); return; }
    if (Date.now() - t0 > 12 * 60e3) { S.ai = { err: '너무 오래 걸려요 · 나중에 다시' }; render(); return; }
    setTimeout(() => aiPoll(at, t0), 15000);
}
// Claude 가 다리(.ooc/README.md)로 넣어 둔 제안: 아직 바꿀 게 남아 있고 이 기기에서 닫은 적 없으면 보여 줌
async function aiLook() {
    const el = S.el; if (S.ai) return; const r = await repo().readJSON(CLOUT, null).catch(() => null);
    if (!r || r.by !== 'claude' || r.err || S.ai || S.el !== el || !el.isConnected) return;
    try { if (localStorage.getItem(LS + 'ooc_ai_x') === r.req) return; } catch (e) {}
    const it = id => { const x = S.db.items[id]; return x && !x.m ? x : null; };
    const cats = (r.cats || []).map(c => ({ name: c.name, ids: (c.ids || []).filter(id => it(id) && !catOf(it(id).c)) })).filter(c => c.ids.length);
    const junk = (r.junk || []).filter(id => it(id) && !it(id).j && !it(id).keep);
    const del = (r.del || []).filter(id => { const x = it(id); return x && !x.h && !x.b && !x.keep && !catOf(x.c) && !x.se; });   // 그 사이 손댄 글은 안 지움
    if (!cats.length && !junk.length && !del.length) return;
    S.ai = { req: r.req, by: 'claude', cats, junk, del }; if (!S.edit) render();
}
const aiClose = a => { if (a && a.by === 'claude') try { localStorage.setItem(LS + 'ooc_ai_x', a.req); } catch (e) {} };   // 적용 · 버리기 → 이 기기에선 다시 안 보임
function aiApply() {
    const a = S.ai; if (!a || a.wait) return;
    const done = act((a.del || []).length ? `${a.del.length}개를 휴지통으로 보냈어요` : a.by === 'claude' ? 'Claude 분류를 적용했어요' : 'AI 분류를 적용했어요', db => {
        (a.cats || []).forEach(c => { const got = (c.ids || []).map(id => db.items[id]).filter(it => it && !it.m && (a.all || !catOf(it.c))); if (!got.length) return; const cc = addCat(db, c.name); got.forEach(it => { it.c = cc.id; }); });
        (a.junk || []).forEach(id => { const it = db.items[id]; if (it && !it.keep && !it.m) it.j = 1; });
        (a.del || []).forEach(id => kill(db, id));
    });
    if (!done && a.by === 'claude') return;   // 토큰 없는 기기: 제안은 그대로 둠
    aiClose(a); S.ai = null; render(); if (a.by !== 'claude') aiLook();
}

/* ---------------- 모으기 ---------------- */
async function collect(force) {
    if (S.collecting) return; S.collecting = true;
    setBusy(force ? '다시 모으는 중…' : '새 OOC 확인 중…');
    try {
        const full = force || S.db.pv !== PULLV;
        const r = await scan(full, t => setBusy(t), force, S.db.pv === PULLV);
        const changed = r.hits.length || S.db.pv !== PULLV || JSON.stringify(Object.assign({}, S.db.scan, r.sig)) !== JSON.stringify(S.db.scan);
        let n = 0;
        const apply = db => { Object.assign(db.rooms, r.names); n = addHits(db, r.hits); db.scan = Object.assign({}, db.scan, r.sig); db.pv = PULLV; };
        const before = force ? JSON.stringify(S.db) : '', had = Object.keys(S.db.items).length;
        apply(S.db);
        if (force && canW() && Object.keys(S.db.items).length !== had) { const b = JSON.parse(before); b.scan = S.db.scan; b.rooms = S.db.rooms; b.pv = S.db.pv; S.undo.push(JSON.stringify(b)); S.redo = []; }   // 다시 모으기도 되돌리기로 (훑은 기록은 그대로 둬서 바로 또 안 들어오게)
        if (changed && canW()) await repo().commit('OOC 서랍', {}, { [PATH]: { fallback: null, mutate(cur) { cur = fix(cur); apply(cur); return cur; } } });
        Object.keys(S.db.items).forEach(id => S.seen.add(id));
        setBusy(''); S.sim = null; if (!S.edit) render(); if (r.hits.length) pairLook();
        if (force || n) toast(n ? `새 OOC ${n}개 모았어요` : '새로 모을 OOC 가 없어요', !!(force && n));
    } catch (e) { setBusy(''); toast('모으기 실패: ' + (e.message || e)); }
    S.collecting = false;
}

/* ---------------- 턴 미리보기 (턴 가기 꾹) ---------------- */
let refT = null, refHeld = false;
const monC = new Map();
async function srcRepo(s) {
    if (s === 'b') return [repo(), 'data/caveduck/'];
    const w = (await import(ENG + 'caveduck/white.js?v=3')).white;
    if (!(await w.ready())) throw new Error('MAIN 이 잠겨 있어요 (MAIN 을 한 번 열면 돼요)');
    return [w.repo, w.base];
}
async function findTurn(s, room, tid, at) {
    const [r, b] = await srcRepo(s);
    const get = async m => { const k = s + room + m; if (!monC.has(k)) monC.set(k, r.readJSON(b + room + '/' + m + '.json', null).catch(() => null)); const d = await monC.get(k); return ((d && d.turns) || []).find(t => String(t.id) === tid); };
    const m0 = at ? kmon(at) : 'none'; let t = await get(m0); if (t) return t;
    const info = await r.readJSON(b + room + '.json', null).catch(() => null); if (!info) return null;
    if (Array.isArray(info.turns)) return info.turns.find(x => String(x.id) === tid) || null;
    for (const m of Object.keys(info.months || {}).sort().reverse()) { if (m === m0) continue; t = await get(m); if (t) return t; }
    return null;
}
// 글 → 화면 (별표 = 기울임 · 굵게 · 그 OOC 는 형광)
function rich(txt, hl) {
    let h = esc(txt);
    if (hl) { const c = esc(core(hl)); if (c) { const i = h.toLowerCase().indexOf(c.toLowerCase()); if (i >= 0) h = h.slice(0, i) + '<mark>' + h.slice(i, i + c.length) + '</mark>' + h.slice(i + c.length); } }
    return h.replace(/\*\*([^*\n]+)\*\*/g, '<b>$1</b>').replace(/\*([^*\n]+)\*/g, '<em>$1</em>').replace(/\n/g, '<br>');
}
async function preview(a) {
    const ref = a.dataset.ref, p = ref.split(':'), s = p[0], room = p[1], tid = p.slice(2).join(':').replace(/#\d+$/, '');
    const inf = a.closest('.oc-info'), it = inf && S.db.items[inf.dataset.id];
    const nm = S.db.rooms[s + ':' + room] || (s === 'w' ? 'MAIN' : room.slice(0, 8));
    const old = document.querySelector('.oc-pv'); if (old) old.remove();
    const w = document.createElement('div'); w.className = 'oc-pv';
    w.innerHTML = `<div class="oc-pvc" role="dialog" aria-modal="true"><div class="oc-pvh"><div><b>${esc(nm)}</b><i>${esc(kdt(a.dataset.at))}</i></div><button type="button" class="x" aria-label="닫기">${ic('x')}</button></div><div class="oc-pvb"><p class="oc-loading">불러오는 중…</p></div><a href="${a.getAttribute('href')}" class="go" aria-label="그 턴으로 가기" title="그 턴으로 가기">${ic('go')}</a></div>`;
    document.body.appendChild(w);
    const done = () => { document.removeEventListener('keydown', key, true); w.classList.add('out'); setTimeout(() => w.remove(), 220); };
    const key = e => { if (e.key === 'Escape') { e.preventDefault(); done(); } };
    document.addEventListener('keydown', key, true);
    w.addEventListener('click', e => { if (e.target === w || e.target.closest('.x') || e.target.closest('.go')) done(); });
    const body = $('.oc-pvb', w);
    try {
        const t = await findTurn(s, room, tid, a.dataset.at);
        if (!t) { body.innerHTML = '<p class="oc-empty">그 턴을 못 찾았어요 (지워졌을 수 있어요)</p>'; $('.go', w).remove(); return; }
        const q = qOf(t), an = aOf(t);
        body.innerHTML = (q ? `<p class="oc-pvq">${rich(q, it && it.t)}</p>` : '') + `<p class="oc-pva">${an ? rich(an) : '(답 없음)'}</p>`;
        const mk = $('mark', body); if (mk) mk.scrollIntoView({ block: 'center' });
    } catch (e) { body.innerHTML = `<p class="oc-empty">${esc(e.message || e)}</p>`; }
}

/* ---------------- 누르기 (한 번 = 펼치기 · 두 번 = 정보 · 꾹 = 고르기) ---------------- */
let tapT = null, tapId = null, pressT = null, pressed = false, pressXY = [0, 0];
const unpress = () => clearTimeout(pressT);
function wire(el) {
    el.addEventListener('pointerdown', e => {
        const c = e.target.closest('.oc-it'); if (!c || e.target.closest('button, a, input, textarea, select, .oc-info') || S.edit) return;
        unpress(); pressed = false; pressXY = [e.clientX, e.clientY];
        pressT = setTimeout(() => {
            pressed = true;
            if (S.selecting) return;   // 고르는 중엔 톡 = 고르기 · 타닥 = 펼치기 (onClick)
            S.selecting = true; render();
            toggleSel(c.dataset.id);
            const c2 = $(`.oc-it[data-id="${CSS.escape(c.dataset.id)}"]`, el); if (c2 && c2.animate) c2.animate([{ transform: 'scale(1)' }, { transform: 'scale(.97)', offset: .4 }, { transform: 'scale(1)' }], { duration: 420, easing: EASE });
            if (navigator.vibrate) navigator.vibrate(15);
        }, 480);
    });
    ['pointerup', 'pointercancel', 'pointermove'].forEach(t => el.addEventListener(t, e => { if (t !== 'pointermove' || Math.abs(e.clientX - pressXY[0]) + Math.abs(e.clientY - pressXY[1]) > 8) unpress(); }));
    el.addEventListener('contextmenu', e => { if ((e.target.closest('.oc-it') || e.target.closest('.oc-ref')) && !e.target.closest('textarea, input')) e.preventDefault(); });
    // 턴 가기 꾹 = 그 턴만 미리보기 카드
    el.addEventListener('pointerdown', e => {
        const r = e.target.closest('.oc-ref'); if (!r) return;
        clearTimeout(refT); refHeld = false; const xy = [e.clientX, e.clientY];
        refT = setTimeout(() => { refHeld = true; if (navigator.vibrate) navigator.vibrate(12); preview(r); }, 450);
        const stop = ev => { if (ev.type !== 'pointermove' || Math.abs(ev.clientX - xy[0]) + Math.abs(ev.clientY - xy[1]) > 8) { clearTimeout(refT); ['pointerup', 'pointercancel', 'pointermove'].forEach(t => r.removeEventListener(t, stop)); } };
        ['pointerup', 'pointercancel', 'pointermove'].forEach(t => r.addEventListener(t, stop));
    });
    el.addEventListener('click', e => { if (refHeld && e.target.closest('.oc-ref')) { e.preventDefault(); e.stopPropagation(); refHeld = false; } }, true);
    el.addEventListener('pointerdown', () => { const a = document.activeElement; typing = 'ontouchstart' in window && !!a && a.matches('input:not([readonly]), textarea') && !!a.closest('.oc-sheet'); }, true);
    el.addEventListener('click', onClick);
    el.addEventListener('input', e => { if (e.target.classList.contains('oc-ta')) { e.target.style.height = 'auto'; e.target.style.height = e.target.scrollHeight + 'px'; } });   // 수정 칸 = 글 길이만큼
    selWatch();
    el.addEventListener('change', onChange);
    el.addEventListener('submit', onSubmit);
    el.addEventListener('input', e => { if (e.target.id === 'oc-q') { S.q = e.target.value; S.lim = 200; clearTimeout(S.qT); S.qT = setTimeout(() => { const l = $('.oc-list', el); if (l) l.innerHTML = bodyHtml(); }, 160); } });
    el.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('[data-f="kw"]')) { e.preventDefault(); onChange({ target: e.target }); } });
}
let typing = false;   // 바깥을 누르는 순간 창 안 칸에 글을 치고 있었나 (누르고 나면 이미 풀려 있어서 미리 봄)
function onClick(e) {
    const b = e.target.closest('[data-a]');
    if (b) return onAct(b.dataset.a, b, e);
    if (e.target.closest('.oc-sheet') && !e.target.closest('.oc-shb')) { if (typing) { typing = false; if (document.activeElement) document.activeElement.blur(); return; } return closeSheet(); }   // 글 치던 중 바깥 톡 = 자판만 내림 · 한 번 더 = 닫기
    const c = e.target.closest('.oc-it'); if (!c || e.target.closest('a, input, textarea, select, details')) return;
    if (pressed) { pressed = false; return; }
    const id = c.dataset.id;
    if (S.selecting) {   // 톡 = 바로 고르기 · 타닥(두 번째 톡) = 고르기는 되돌리고 펼치기
        if (tapId === id && tapT) { clearTimeout(tapT); tapT = null; tapId = null; toggleSel(id); return toggleOpen(id); }
        toggleSel(id); clearTimeout(tapT); tapId = id; tapT = setTimeout(() => { tapT = null; tapId = null; }, 300); return;
    }
    const s = getSelection();
    if (tapId === id && tapT) { clearTimeout(tapT); tapT = null; tapId = null; if (s) s.removeAllRanges(); if (S.info.has(id)) S.info.delete(id); else { S.info.add(id); S.open.add(id); } return redraw(id, true); }
    clearTimeout(tapT); tapId = id;
    tapT = setTimeout(() => { tapT = null; tapId = null; const s2 = getSelection(); if (s2 && !s2.isCollapsed && c.contains(s2.anchorNode)) return; toggleOpen(id); }, 260);
}
function toggleOpen(id) { if (S.open.has(id)) { S.open.delete(id); S.info.delete(id); } else S.open.add(id); redraw(id, true); }
// 높이 부드럽게 (펼치기 · 접기 · 정보 줄)
function slide(el, h0, h1, done) {
    if (!el.animate || h0 === h1) { if (done) done(); return; }
    el.style.overflow = 'hidden';
    const a = el.animate([{ height: h0 + 'px' }, { height: h1 + 'px' }], { duration: Math.min(520, 300 + Math.abs(h1 - h0) * .4), easing: EASE });
    a.onfinish = a.oncancel = () => { el.style.overflow = ''; if (done) done(); };
}
// 한 줄만 다시 그리기 (스크롤 그대로) · anim = 높이 움직임
function redraw(id, anim) {
    const c = $(`.oc-it[data-id="${CSS.escape(id)}"]`, S.el); if (!c) return render();
    const h0 = c.offsetHeight, nx = c.nextElementSibling, oldInf = nx && nx.classList.contains('oc-info') ? nx : null;
    const no = $('.oc-no', c), t = document.createElement('div'); t.innerHTML = itemHtml(id, no ? +no.textContent : 0);
    const nw = [...t.children], inf = nw[1];
    if (oldInf) { if (anim && !inf) slide(oldInf, oldInf.offsetHeight, 0, () => oldInf.remove()); else oldInf.remove(); }
    c.replaceWith(nw[0]); if (inf) nw[0].after(inf);
    if (!anim) return;
    const h1 = nw[0].offsetHeight;
    if (h1 < h0) { nw[0].replaceWith(c); slide(c, h0, h1, () => { if (c.isConnected) c.replaceWith(nw[0]); }); }   // 접기: 글 그대로 줄어든 뒤 바꿈
    else slide(nw[0], h0, h1);
    if (inf && !oldInf) { slide(inf, 0, inf.offsetHeight); inf.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 360, easing: EASE }); }
}
async function onAct(a, b, e) {
    const v = b.dataset.v, db = S.db;
    if (a === 'copy-swap') { const it = db.items[v]; if (!it) return; const m = mate(it), ok = await copy(m || swap(it.t)); b.classList.add(ok ? 'ok' : 'no'); setTimeout(() => b.classList.remove('ok', 'no'), 900); return toast(ok ? m ? '반대쪽 원래 글을 복사했어요 ({{char}} ↔ {{user}})' : '자리 바꿔서 복사했어요 (NPC ↔ PC · {{char}} ↔ {{user}})' : '복사가 안 됐어요'); }
    if (a === 'copy') { const it = db.items[v]; if (!it) return; const ok = await copy(it.t); b.classList.add(ok ? 'ok' : 'no'); setTimeout(() => b.classList.remove('ok', 'no'), 900); return toast(ok ? '복사했어요' : '복사가 안 됐어요'); }
    if (a === 'tab') { S.tab = v; S.lim = 200; S.info.clear(); if (S.selecting) setSelecting(false); render(); window.scrollTo(0, 0); return; }
    if (a === 'kwf') { S.kw = S.kw === v ? '' : v; return render(); }
    if (a === 'find') { S.findOn = !S.findOn; if (!S.findOn) S.q = ''; render(); const i = $('#oc-q', S.el); if (i && S.findOn) i.focus(); return; }
    if (a === 'sort') { const o = ['z', 'n', 'f', 'a', 'k']; S.sort = o[(o.indexOf(S.sort) + 1) % o.length]; try { localStorage.setItem(LS + 'ooc_sort', S.sort); } catch (er) {} return render(); }
    if (a === 'undo') return undoRedo(true);
    if (a === 'redo') return undoRedo(false);
    if (a === 'collect') return collect(true);
    if (a === 'add') return addOne();
    if (a === 'ai') return S.ai && S.ai.wait ? toast('AI 가 분류하는 중이에요') : aiAsk();
    if (a === 'ai-ok') return aiApply();
    if (a === 'ai-x') { aiClose(S.ai); S.ai = null; try { localStorage.removeItem(LS + 'ooc_ai'); } catch (er) {} render(); return aiLook(); }
    if (a === 'lim') { S.lim += 300; return render(); }
    if (a === 'refs') { S.info.more = v; return redraw(v); }
    if (a === 'cats') return catsSheet();
    if (a === 'kws') return kwsSheet();
    if (a === 'opt') return optSheet();
    if (a === 'openall') { const l = shown(); if (!l.length) return; if (allOpen()) { l.forEach(id => { S.open.delete(id); S.info.delete(id); }); toast('전부 접었어요'); } else { l.forEach(id => S.open.add(id)); toast(`${l.length}개 펼쳤어요`); } return render(); }
    if (a === 'opt-wdel') { act('삭제 후보 글을 뺐어요', d => { const o = d.opt = Object.assign({ min: MIN0, words: [] }, d.opt); o.words = o.words.filter((x, i) => i !== +v); }); return optSheet(1); }
    if (a === 'sheet-x') return closeSheet();
    if (a === 'edit') { S.edit = v; S.open.add(v); redraw(v); const t = $('.oc-ta', S.el); if (t) { t.style.height = t.scrollHeight + 'px'; t.focus({ preventScroll: true }); t.setSelectionRange(t.value.length, t.value.length); } return; }
    if (a === 'edit-x') { const id = S.edit; S.edit = null; return id ? redraw(id) : render(); }
    if (a === 'edit-save') {
        const t = $('.oc-ta', S.el), nt = t ? t.value.trim() : ''; if (!nt) return;
        S.edit = null;
        return act('고쳤어요', d => { const it = d.items[v]; if (!it || it.t === nt) return false; if (!it.o) it.o = it.t; it.t = nt; if (it.o === nt) delete it.o; const k = hid(nt); if (k !== v && !d.items[k] && !d.gone[k]) d.alias[k] = v; });
    }
    if (a === 'del') { const it = db.items[v]; if (!it) return; return act('지웠어요', d => kill(d, v)); }
    if (a === 'hrt' || a === 'bmk') { const k = a === 'hrt' ? 'h' : 'b'; if (!db.items[v]) return; return act('', d => { const it = d.items[v]; if (it[k]) delete it[k]; else it[k] = 1; }); }
    if (a === 'keep') return act('남겼어요 (삭제 후보에서 빠짐)', d => { const it = d.items[v]; if (it) { it.keep = 1; delete it.j; } });
    if (a === 'kwx') { const id = b.closest('.oc-info').dataset.id; return act('키워드 뺐어요', d => { const it = d.items[id]; it.kw = (it.kw || []).filter(x => x !== v); if (!it.kw.length) delete it.kw; }); }
    if (a === 'trash-empty') { const n = Object.values(db.gone).filter(g => g && g.t != null && !g.al).length; if (!Object.keys(db.gone).length || !await askOk('휴지통을 비울까요?', `${n}개 · 글은 완전히 지워요 (되살릴 수 없고, 다시 모아도 안 들어와요)`, '비우기', 1)) return; return act(`휴지통을 비웠어요 (${n}개)`, d => { purge(d, true); }); }
    if (a === 'restore') return act('되살렸어요 (다시 모을 때 들어와요)', d => { [v].concat(Object.keys(d.gone).filter(k => d.gone[k] && d.gone[k].al === v)).forEach(k => { delete d.gone[k]; delete d.done[k]; }); });
    if (a === 'pair-all') { const l = pairNow(); if (!l.length) return; if (S.tab === 'pair') S.tab = 'all'; return act(`${l.length}세트로 묶었어요`, d => l.forEach(g => merge(d, g[0], g.slice(1)))); }
    if (a === 'pair-ok') { const g = pairNow()[+v]; if (!g) return; return act('한 세트로 묶었어요', d => merge(d, g[0], g.slice(1))); }
    if (a === 'pair-no') { const g = pairNow()[+v]; if (!g) return; const k = pairKey(S.pair.find(x => g.every(id => x.includes(id)))); return act('따로 둘게요', d => { d.opt = Object.assign({}, d.opt, { np: ((d.opt || {}).np || []).concat(k).slice(-200) }); }); }
    if (a === 'sim-merge') { const g = S.sim && S.sim[+v]; if (!g) return; return act(`${g.length}개를 하나로 묶었어요`, d => merge(d, g[0], g.slice(1))); }
    if (a === 'ser-ren') { const s = db.sers.find(x => x.id === v); const n = s && await askName('시리즈 이름 바꾸기', '시리즈 이름', null, s.name); if (!n) return; return act('시리즈 이름 바꿨어요', d => { d.sers.find(x => x.id === v).name = n.trim(); }); }
    if (a === 'ser-un') { if (!await askOk('시리즈를 풀까요?', '글은 그대로 남아요', '풀기')) return; S.tab = 'ser'; return act('시리즈를 풀었어요', d => { const s = d.sers.find(x => x.id === v); if (s) s.ids.forEach(id => { if (d.items[id]) delete d.items[id].se; }); d.sers = d.sers.filter(x => x.id !== v); }); }
    if (a === 'cat-out') { const c = db.cats.find(x => x.id === v); if (!c) return; act(c.out ? `'${c.name}' 전체에 다시 나와요` : `'${c.name}' 전체에서 뺐어요 (그 탭에서만)`, d => { const x = d.cats.find(y => y.id === v); if (x.out) delete x.out; else x.out = 1; }); return catsSheet(1); }
    if (a === 'cat-up') return act('', d => { const i = d.cats.findIndex(x => x.id === v); if (i > 0) d.cats.splice(i - 1, 0, d.cats.splice(i, 1)[0]); }) && catsSheet(1);
    if (a === 'cat-hrt') { const c = db.cats.find(x => x.id === v); if (!c) return; act('', d => { const x = d.cats.find(y => y.id === v); if (x.hrt) delete x.hrt; else x.hrt = 1; }); return catsSheet(1); }
    if (a === 'cat-del') { const c = db.cats.find(x => x.id === v); if (!c || !await askOk(`'${c.name}' 분류를 지울까요?`, '그 분류 글은 미분류로 가요', '지우기', 1)) return; act(`'${c.name}' 분류를 지웠어요`, d => { d.cats = d.cats.filter(x => x.id !== v); Object.values(d.items).forEach(it => { if (it.c === v) delete it.c; }); if (S.tab === 'c:' + v) S.tab = 'all'; }); return catsSheet(1); }
    if (a === 'kw-del') { const k = db.kws.find(x => x.id === v); if (!k || !await askOk(`#${k.name} 키워드를 지울까요?`, '글은 그대로예요', '지우기', 1)) return; act('키워드를 지웠어요', d => { d.kws = d.kws.filter(x => x.id !== v); Object.values(d.items).forEach(it => { if (it.kw) { it.kw = it.kw.filter(x => x !== v); if (!it.kw.length) delete it.kw; } }); if (S.kw === v) S.kw = ''; }); return kwsSheet(1); }
    if (a === 'pick') return doPick(b.dataset.k, v);
    // 고르기
    if (a === 'sel-30') { if (!S.selecting) S.selecting = true; const all = S.tab === 'sim' ? (S.sim || []).flat() : ids(); let n = 0; for (const id of all) { if (n >= 30) break; if (!S.sel.has(id)) { S.sel.add(id); S.selOrder.push(id); n++; } } if (!n) toast('더 고를 게 없어요'); if (S.lim < all.indexOf(S.selOrder[S.selOrder.length - 1]) + 1) S.lim = all.indexOf(S.selOrder[S.selOrder.length - 1]) + 1; return render(); }
    if (a === 'sel-all') { if (!S.selecting) S.selecting = true; const all = S.tab === 'sim' ? (S.sim || []).flat() : ids(); all.forEach(id => { if (!S.sel.has(id)) { S.sel.add(id); S.selOrder.push(id); } }); return render(); }
    if (a === 'sel-none') { S.sel.clear(); S.selOrder = []; return render(); }
    if (a === 'sel-close') return setSelecting(false);
    if (a === 'sel-copy') { const l = selList(); const ok = await copy(l.map(id => db.items[id].t).join('\n\n')); return toast(ok ? `${l.length}개 복사했어요` : '복사가 안 됐어요'); }
    if (a === 'sel-cat') return pickSheet('cat');
    if (a === 'sel-kw') return pickSheet('kw');
    if (a === 'sel-ser') return pickSheet('ser');
    if (a === 'sel-merge') { const l = selList(); if (l.length < 2) return toast('두 개 넘게 골라 주세요'); if (!await askOk(`${l.length}개를 하나로 묶을까요?`, '먼저 고른 글이 남고 나머지는 그 아래로 · 횟수는 합쳐요', '묶기')) return; act(`${l.length}개를 하나로 묶었어요`, d => merge(d, l[0], l.slice(1))); return setSelecting(false); }
    if (a === 'sel-keep') { const l = selList(); act(`${l.length}개 남겼어요`, d => l.forEach(id => { const it = d.items[id]; if (it) { it.keep = 1; delete it.j; } })); return setSelecting(false); }
    if (a === 'sel-del') { const l = selList(); if (!await askOk(`${l.length}개를 지울까요?`, `휴지통으로 가요 · ${TRASH_DAYS}일 안엔 되살릴 수 있어요`, '지우기', 1)) return; act(`${l.length}개 지웠어요`, d => l.forEach(id => kill(d, id))); return setSelecting(false); }
}
async function onChange(e) {
    const t = e.target, f = t.dataset && t.dataset.f; if (!f) return;
    const inf = t.closest('.oc-info'), id = inf && inf.dataset.id, v = t.value;
    if (f === 'cat') {
        let n = '';
        if (v === '+') { n = await askName('새 분류', '새 분류 이름 (예: 문체 · 서술)', S.db.cats.map(c => c.name)); if (!n) { t.value = S.db.items[id].c || ''; return; } }
        return act((n ? `'${n}' 분류로 옮겼어요` : '분류 옮겼어요') + (why(S.db.items[id]) && (n || v) ? ' · 남기기' : ''), d => { const it = d.items[id]; if (n) it.c = addCat(d, n).id; else if (v) it.c = v; else delete it.c; if (it.c) keepIt(it); });
    }
    if (f === 'ser') {
        if (v === '+') { const n = await askName('새 시리즈', '새 시리즈 이름', S.db.sers.map(x => x.name)); if (!n) { t.value = S.db.items[id].se || ''; return; } return act(`'${n}' 시리즈에 넣었어요`, d => setSer(d, id, addSer(d, n).id)); }
        return act(v ? '시리즈에 넣었어요' : '시리즈에서 뺐어요', d => setSer(d, id, v));
    }
    if (f === 'kw') { const n = v.trim(); if (!n) return; return act(`#${n.replace(/^#/, '')} 붙였어요`, d => { const k = addKw(d, n), it = d.items[id]; it.kw = [...new Set((it.kw || []).concat(k.id))]; }); }
    if (f === 'cat-name') { const n = v.trim(); if (!n) return; if (S.db.cats.some(c => c.id !== t.dataset.v && low(c.name) === low(n))) { toast('같은 이름 분류가 있어요'); return catsSheet(1); } return act('분류 이름 바꿨어요', d => { d.cats.find(c => c.id === t.dataset.v).name = n; }) && catsSheet(1); }
    if (f === 'kw-name' || f === 'kw-w') {
        const k0 = S.db.kws.find(x => x.id === t.dataset.v); if (!k0) return;
        if (f === 'kw-name' && (!v.trim() || S.db.kws.some(x => x.id !== k0.id && low(x.name) === low(v.trim())))) { toast(v.trim() ? '같은 키워드가 있어요' : '이름을 넣어 주세요'); return kwsSheet(1); }
        return act('키워드 바꿨어요', d => { const k = d.kws.find(x => x.id === t.dataset.v); if (f === 'kw-name') k.name = v.trim(); else k.w = [...new Set(v.split(/[,，、]/).map(x => x.trim()).filter(Boolean))]; }) && kwsSheet(1);
    }
}
function onSubmit(e) {
    const f = e.target.dataset.f; if (!f) return; e.preventDefault();
    if (f === 'cat-add') { const n = $('input', e.target).value.trim(); if (!n) return; if (S.db.cats.some(c => low(c.name) === low(n))) return toast('같은 이름 분류가 있어요'); act(`'${n}' 분류를 만들었어요`, d => { addCat(d, n); }); return catsSheet(1); }
    if (f === 'kw-add') {
        const n = e.target.n.value.trim().replace(/^#/, ''), w = e.target.w.value; if (!n) return;
        if (S.db.kws.some(k => low(k.name) === low(n))) return toast('같은 키워드가 있어요');
        act(`#${n} 키워드를 만들었어요`, d => { d.kws.push({ id: uid('k'), name: n, w: [...new Set(w.split(/[,，、]/).map(x => x.trim()).filter(Boolean))] }); }); return kwsSheet();
    }
    if (f === 'opt-sim') { const n = Math.max(4, Math.min(500, parseInt($('input', e.target).value, 10) || SIM0)); act(`${n}자 넘게 겹치면 비슷한 것`, d => { d.opt = Object.assign({ min: MIN0, words: [] }, d.opt, { sim: n }); }); S.sim = null; return optSheet(1); }
    if (f === 'opt-min') { const n = Math.max(0, Math.min(500, parseInt($('input', e.target).value, 10) || 0)); act(`${n}자 이하를 삭제 후보로`, d => { d.opt = Object.assign({ min: MIN0, words: [] }, d.opt, { min: n }); }); return optSheet(1); }
    if (f === 'opt-word') { const w = $('input', e.target).value.trim(); if (!w) return; if (opt().words.some(x => low(x) === low(w))) return toast('이미 있어요'); act(`'${w}' 들어간 것 삭제 후보로`, d => { const o = d.opt = Object.assign({ min: MIN0, words: [] }, d.opt); o.words = o.words.concat(w); }); return optSheet(1); }
    if (f === 'pick-new') { const n = $('input', e.target).value.trim(); if (n) doPick(e.target.dataset.k, '', n); }
}

/* ---------------- 열기 ---------------- */
let wired = false;
export async function mount(el, opt) {
    S.el = el; S.edit = null; S.info.clear(); S.sel.clear(); S.selOrder = []; S.selecting = false; S.ai = null; S.lim = 200;
    try { S.sort = localStorage.getItem(LS + 'ooc_sort') || 'z'; } catch (e) {}
    el.innerHTML = '<div class="oc-root"><div class="oc-loading">불러오는 중…</div></div>';
    el = S.el = el.firstChild;   // 화면마다 새 칸 (다른 화면 버튼 누름은 안 받음)
    if (S.dirty) await flush();
    S.db = fix(await repo().readJSON(PATH, null).catch(() => null));
    S.marks = marks(S.db);
    const moved = sets(S.db);
    S.seen = new Set(Object.keys(S.db.items));
    S.undo = []; S.redo = [];
    if (opt && opt.alive && !opt.alive()) return;
    if (canW() && (purge(S.db) + moved)) { S.dirty = true; clearTimeout(S.saveT); S.saveT = setTimeout(flush, 1200); }   // 휴지통 30일 지난 것 비움
    wire(el);
    if (!wired) { wired = true;
        // 사이드바 되돌리기 · 다시 (undo.js): 서랍이 열려 있으면 바뀐 걸 바로 다시 읽어 그림
        window.addEventListener('ghdb-undo', e => {
            const d = e.detail || {}, p = d.paths || [];
            if (!S.el || !S.el.isConnected || !p.length || p.some(x => x !== PATH) || d.base !== repo().base) return;
            e.preventDefault(); clearTimeout(S.saveT); S.dirty = false;
            repo().readJSON(PATH, null).then(x => { S.db = fix(x); S.marks = marks(S.db); S.seen = new Set(Object.keys(S.db.items)); S.undo = []; S.redo = []; S.sim = null; render(); sheetAgain(); }).catch(() => {});
        });
        window.addEventListener('scroll', () => { if (!pressed) unpress(); }, true); window.addEventListener('beforeunload', () => { if (S.dirty) flush(); }); }
    render();
    try { const p = JSON.parse(localStorage.getItem(LS + 'ooc_ai') || 'null'); if (p && p.req) { S.ai = { wait: true, req: p.req, all: p.all }; render(); aiPoll(p.req, Date.parse(p.req) || Date.now()); } } catch (e) {}
    if (!S.ai) aiLook();
    S.pair = []; pairLook();
    collect(false);   // 바뀐 달만 훑어서 새 OOC (MAIN 포함)
}
