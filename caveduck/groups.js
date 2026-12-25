/* 백업 묶음 — 공통 엔진 하나 (사이트 쪽 · 북마클릿 grab.js 의 '백업할 곳' 목록과 짝)
   묶음 = 기본(지금까지 쓰던 백업) 말고 따로 모으는 곳: white = AU (현대물AU …) · bang = 백업 카테고리
   - 색인 index.json `groups: [{ id, name, at, del? }]` · 방 `rooms[방].g = id` (g 없음 = 기본) · `rooms[방].src` = 케덕 방 uuid
   - 같은 케덕 방을 기본과 묶음에 둘 다 넣어도 안 섞이게, 묶음 방은 (묶음 id + 케덕 uuid)로 만든 방 id 를 씀 (gid) → 턴 · 하트 · 형광펜 · 에피소드 · 시온 기억이 전부 방마다라 저절로 따로
   - 지우기 = del 표시만 (목록에서만 빠짐 · 턴은 그대로) · 북마클릿과 사이트 어느 쪽에서 고쳐도 at 이 더 새 것으로 맞춤 */
export const okG = g => typeof g === 'string' && /^[a-z0-9]{1,24}$/.test(g) ? g : '';
export function gid(g, uuid) {
    const s = g + '|' + String(uuid).toLowerCase();
    let h = '';
    for (let k = 0; k < 4; k++) { let a = (0x811c9dc5 ^ Math.imul(k + 1, 0x9e3779b1)) >>> 0; for (let i = 0; i < s.length; i++) { a = Math.imul(a ^ s.charCodeAt(i), 16777619); a ^= a >>> 15; } h += (a >>> 0).toString(16).padStart(8, '0'); }
    return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}
const clean = x => { const o = { id: okG(x && x.id), name: String((x && x.name) || '').trim().slice(0, 20), at: +(x && x.at) || 0 }; if (x && x.del) o.del = 1; return o; };
// 두 목록 맞추기: 같은 id 는 at 이 더 큰 것 · 순서는 앞 목록대로
export function merge(a, b) {
    const m = new Map();
    (Array.isArray(a) ? a : []).concat(Array.isArray(b) ? b : []).map(clean).forEach(x => { if (!x.id || !x.name) return; const o = m.get(x.id); if (!o || x.at > o.at) m.set(x.id, x); });
    return [...m.values()];
}
export const nameOf = (list, g) => { if (!g) return ''; const x = (Array.isArray(list) ? list : []).find(y => y && y.id === g); return (x && x.name) || g; };
// 받은 것 중 저장할 것만: 손댄 적 있는 것(at) + 지금 쓰는 묶음
export const worth = (list, g) => (Array.isArray(list) ? list : []).filter(x => x && (+x.at > 0 || x.id === g));
