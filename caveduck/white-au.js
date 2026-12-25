/* 토끼굴(white) 케덕 백업의 AU (현대물AU …) 를 드림홈 AU ↳ 하위에 저절로 — MAIN 처럼 데이터는 white 한 곳뿐 (복사 없음)
   - 목록 = white 색인 groups (토끼굴에서 AU 를 만들거나 이름을 바꾸면 여기도 같이) · 이 기기에 이름 · 턴 수만 기억 → 사이드바는 바로 그림
   - 화면 = #wau/<묶음 id> (caveduck.js init { src: 'white', g }) · white 비밀번호를 넣어 둔 기기에서만 (MAIN 과 같음) */
import { white } from './white.js?v=3';
import { merge, live, SEED } from './groups.js?v=5';
const LS = 'bang_white_aus';
export const saved = () => { try { const a = JSON.parse(localStorage.getItem(LS) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } };
// 색인 → [{ id, name, n: 턴 수 }] (턴만 골라 옮긴 것도 셈)
export function tally(idx) {
    const n = {}, add = (g, c) => { n[g] = (n[g] || 0) + c; };
    Object.values((idx && idx.rooms) || {}).forEach(r => {
        if (!r) return; let own = r.count || 0;
        Object.entries(r.mv || {}).forEach(([k, ms]) => { const c = Object.values(ms || {}).reduce((a, b) => a + b, 0); own -= c; add(k === '_' ? '' : k, c); });
        add(r.g || '', Math.max(0, own));
    });
    return live(merge(SEED, idx && idx.groups)).map(g => ({ id: g.id, name: g.name, n: n[g.id] || 0 }));
}
export function keep(idx) {
    const t = JSON.stringify(tally(idx)); let was = null; try { was = localStorage.getItem(LS); if (was !== t) localStorage.setItem(LS, t); } catch (e) {}
    if (was !== t) window.dispatchEvent(new Event('bang-main-months'));   // 사이드바 다시
}
export async function refresh() { if (await white.ready()) keep(await white.repo.readJSON(white.base + 'index.json', { rooms: {} })); }
