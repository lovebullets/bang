/* 백업 묶음 — 공통 엔진 하나 (사이트 쪽 · 북마클릿 grab.js 의 '백업할 곳' 목록과 짝)
   묶음 = 기본(지금까지 쓰던 백업) 말고 따로 모으는 곳: white = AU (현대물AU …) · bang = 백업 카테고리
   - 색인 index.json `groups: [{ id, name, at, del?, k? }]` · 방 `rooms[방].g = id` (g 없음 = 기본) · `rooms[방].src` = 케덕 방 uuid
   - 같은 케덕 방을 기본과 묶음에 둘 다 넣어도 안 섞이게, 묶음 방은 (묶음 id + 케덕 uuid)로 만든 방 id 를 씀 (gid) → 턴 · 하트 · 형광펜 · 에피소드 · 시온 기억이 전부 방마다라 저절로 따로
   - white 메뉴 AU ↳ 이름 (site-settings.js) · 카테고리 편집(#cats)도 이 목록 하나를 같이 씀
   - 지우기 = del 표시만 (메뉴 · 목록에서만 빠짐 · 턴은 그대로 · 되살리기 = del 없이 더 새 at · 같은 이름으로 다시 만들어도 되살아남) · 북마클릿과 사이트 어느 쪽에서 고쳐도 at 이 더 새 것으로 맞춤 */
export const okG = g => typeof g === 'string' && /^[a-z0-9]{1,24}$/.test(g) ? g : '';
export function gid(g, uuid) {
    const s = g + '|' + String(uuid).toLowerCase();
    let h = '';
    for (let k = 0; k < 4; k++) { let a = (0x811c9dc5 ^ Math.imul(k + 1, 0x9e3779b1)) >>> 0; for (let i = 0; i < s.length; i++) { a = Math.imul(a ^ s.charCodeAt(i), 16777619); a ^= a >>> 15; } h += (a >>> 0).toString(16).padStart(8, '0'); }
    return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}
// white 처음 AU (grab.js SEED 와 같게 · at 0 = 손댄 적 없음)
export const SEED = [{ id: 'modern', name: '현대물AU', at: 0 }];
export const live = list => (Array.isArray(list) ? list : []).filter(x => x && !x.del);
// 드림홈(bang) 큰 칸 셋 (늘 있음 · 이름 고정 · id = k) · 하위는 k 로 어느 칸인지 (k 없음 = 따로 백업)
export const KINDS = [['event', 'EVENT'], ['ooc', 'OOC'], ['au', 'AU']];
export const SEED_BANG = KINDS.map(([id, name]) => ({ id, name, at: 0, k: id }));
// 하비에르 러브로그 ♥ (티팟 백업 · luvlog/tp.js): MAIN 둘 = 날짜별로 바로 · OOC · AU = 하위가 채팅방 (이름은 사용자가 추가)
export const KINDS_TP = [['main1', 'MAIN🃏'], ['main2', 'MAIN🌼'], ['ooc', 'OOC'], ['au', 'AU']], FLAT_TP = ['main1', 'main2'];
export const SEED_TP = KINDS_TP.map(([id, name]) => ({ id, name, at: 0, k: id }));
const ALLK = [...KINDS, ...KINDS_TP];
export const isRoot = x => !!(x && x.k && x.id === x.k);
const clean = x => { const o = { id: okG(x && x.id), name: String((x && x.name) || '').trim().slice(0, 20), at: +(x && x.at) || 0 }; if (x && x.del) o.del = 1; if (x && ALLK.some(y => y[0] === x.k)) { o.k = x.k; if (o.id === o.k) { o.name = ALLK.find(y => y[0] === o.k)[1]; delete o.del; } } return o; };
// 두 목록 맞추기: 같은 id 는 at 이 더 큰 것 · 순서는 앞 목록대로
export function merge(a, b) {
    const m = new Map();
    (Array.isArray(a) ? a : []).concat(Array.isArray(b) ? b : []).map(clean).forEach(x => { if (!x.id || !x.name) return; const o = m.get(x.id); if (o && o.k && !x.k) x.k = o.k; if (!o || x.at > o.at) m.set(x.id, x); });
    return [...m.values()];
}
export const nameOf = (list, g) => { if (!g) return ''; const x = (Array.isArray(list) ? list : []).find(y => y && y.id === g); return (x && x.name) || g; };
// 고친 줄 만들기 (merge 에 넣을 것): 시각은 지금 것보다 늘 뒤 · 새 이름이 이미 있던(지운) 묶음 이름이면 그 묶음을 되살림
export function edit(list, x) {
    const nm = s => String(s || '').replace(/\s+/g, '').toLowerCase(), all = Array.isArray(list) ? list : [];
    const o = all.find(y => y && y.id === x.id) || (x.fresh && all.find(y => y && nm(y.name) === nm(x.name))) || null;
    return clean({ id: o ? o.id : x.id, name: x.name || (o && o.name), at: Math.max(Date.now(), ((o && +o.at) || 0) + 1), del: x.del, k: x.k || (o && o.k) });
}
// 카테고리 편집에서 바뀐 것: rows [{hash: pre+id, name, was, fresh}] · gone [hash] → 넣을 줄(edits) · 지운 hash(gone) · 바뀐 게 없으면 edits 빈 칸 (줄의 hash 는 정해진 id 로 맞춰 줌)
export function plan(list, rows, gone, pre) {
    const by = {}, add = x => { const e = edit(list, x); by[e.id] = e; return e; };
    (gone || []).forEach(h => add({ id: h.slice(pre.length), del: 1 }));
    rows.forEach(r => { if (r.fresh || r.name !== r.was) r.hash = pre + add({ id: r.hash.slice(pre.length), name: r.name, fresh: r.fresh, k: r.k }).id; });
    const edits = Object.values(by);
    return { edits, gone: edits.filter(e => e.del).map(e => pre + e.id) };
}
// 목록 차례 바꾸기 (ids 에 있는 것만 그 순서로 앞에)
export const order = (list, ids) => { const p = x => { const i = ids.indexOf(x.id); return i < 0 ? 1e6 : i; }; return list.map((x, i) => [p(x), i, x]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(a => a[2]); };
// 받은 것 중 저장할 것만: 손댄 적 있는 것(at) + 지금 쓰는 묶음
export const worth = (list, g) => (Array.isArray(list) ? list : []).filter(x => x && (+x.at > 0 || x.id === g));
