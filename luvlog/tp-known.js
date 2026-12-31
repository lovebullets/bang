/* 티팟 백업: 지금 있는 턴 목록 — 북마클릿(caveduck/teapot.js)이 열리자마자 새 턴 수 · 겹치는 곳 · 전에 저장한 기록을 보여 주게 (어느 기기든 · 케덕 known.js 와 같은 방식)
   - 올리는 곳 = 코드 저장소 가지 cvd-tp · tp.txt 하나 (늘 새 커밋 하나로 덮음) · 내용 = 자리 이름 · 턴 지문 · 글 지문만 (글 없음) · 그래도 전용 열쇠로 잠금 — 평문으로 올리지 말 것
   - 열쇠 = 케덕 목록 열쇠에서 만든 딴 열쇠(known.js tpKey) · 북마크 코드에 든 것 / 저장이 끝난 답장 / '저장된 턴 확인하기' 창(give) 으로만 teapotchat.com 에 건넴
   - 목록 { v, t 만든 때, w:[{ n 경로 › 달, g 묶음, r 티팟 방, p [글 id], k [턴 지문], h [글 지문], d [p 번호], o 1 = ♥ 밖 }], x {방: [글을 지운 턴 지문 · 다시 안 넣음]}, lg {방: [[언제, 북마크, 새로, 바뀐, 가져온, 자리, 지금 방 턴 수]…] 최근부터}, rm {방: [백업할 곳, 정한 때]}, gs 채팅방 목록 }
   - 글 지문(tsig) = 내 말 + 답을 통째로 · 띄어쓰기 · {{…}} 빼고 · 20자 미만은 '' (우연히 같을 수 있음) · teapot.js tsig 와 같게 · tp.json days[].h 에 k 와 짝으로 둠 */
import { post, key, tpKey } from '../caveduck/known.js?v=4';

export const hash = s => { let h = 5381, g = 52711; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); h = (h * 33 ^ c) >>> 0; g = (g * 31 + c) >>> 0; } return h.toString(36) + g.toString(36); };
export const base = i => String(i).replace(/-q$/, ''), tkey = i => hash(base(i)).slice(0, 9);
export function tsig(ms) {   // ms = 한 턴의 조각들 · 도입부 · 화면 글자로 읽은 것(h)은 안 견줌
    if (ms.some(m => m.h || m.g)) return ''; const q = m => /-q$/.test(m.i), s = [...ms.filter(q), ...ms.filter(m => !q(m))].map(m => m.t).join('').replace(/\{\{[^{}]*\}\}/g, '').replace(/\s+/g, '');
    return ms.some(q) && ms.some(m => !q(m)) && s.length >= 20 ? hash(s) : '';
}
// 글 하나의 턴 지문 k 와 짝이 되는 글 지문
export const sigsOf = (ms, k) => { const by = new Map(); ms.forEach(m => { const i = tkey(m.i); if (!by.has(i)) by.set(i, []); by.get(i).push(m); }); return k.map(i => by.has(i) ? tsig(by.get(i)) : ''); };

const CF = 'data/luvlog/tp.json';
// 글 지문이 없는 예전 글: 원문을 한 번 읽어서 채워 둠 (한 번만)
export async function ensure(T, c, say) {
    const l = Object.keys(c.days).filter(i => c.days[i].f && (c.days[i].k || []).length && (c.days[i].h || []).length !== c.days[i].k.length), all = l.length, got = {}; if (!all) return 0; let n = 0;
    await Promise.all([...Array(8)].map(async () => { for (let i; (i = l.shift());) { const d = c.days[i]; try { d.h = got[i] = sigsOf((await T.repo.readJSON(d.f, null)).ms || [], d.k); } catch (e) { console.warn('[tp] 지문', e && e.name); } if (say) say(++n, all); } }));
    if (Object.keys(got).length) await T.repo.commit('자동: 티팟 글 지문', {}, { [CF]: { fallback: {}, mutate: x => { x = x || {}; Object.entries(got).forEach(([i, h]) => { const d = (x.days || {})[i]; if (d && d.k.length === h.length && !d.k.some((k, j) => k !== c.days[i].k[j])) d.h = h; }); return x; } } }, () => { }, {});
    return all;
}
export const pathOf = (gs, g) => { const x = gs.find(y => y.id === g), up = x && x.k && x.k !== x.id && gs.find(y => y.id === x.k); return x ? (up ? up.name + ' › ' : '') + x.name : '아직 안 나눈 방'; };
export function listOf(T, c, gs) {
    const P = new Map(T.A.D.posts.map(p => [p.id, p])), bk = (T.A.D.cats.find(x => x.k === 'bk') || {}).n, W = new Map(), x = {}, sum = {}, last = {};
    Object.entries(c.days).forEach(([id, d]) => {
        const p = P.get(id); if (!p) { (x[d.r] = x[d.r] || []).push(...d.k); return; } sum[d.r] = (sum[d.r] || 0) + (d.n == null ? d.k.length : d.n); last[d.r] = pathOf(gs, d.g || '');
        const o = !(p.k && p.c === bk), n = (o ? p.c : pathOf(gs, d.g || '')) + ' › ' + p.d.slice(0, 7), K = [o ? 1 : 0, d.r, d.g || '', n].join('|'); if (!W.has(K)) W.set(K, Object.assign({ n, g: d.g || '', r: d.r, p: [], k: [], h: [], d: [] }, o ? { o: 1 } : {}));
        const w = W.get(K), j = w.p.push(id) - 1; d.k.forEach((k, i) => { w.k.push(k); w.h.push((d.h || [])[i] || ''); w.d.push(j); });
    });
    const lg = {}; Object.keys(sum).forEach(r => { const l = ((c.rooms[r] || {}).lg || []).map(y => [y[0], y[1], y[2], y[3], y[4], pathOf(gs, y[5] || ''), sum[r]]); lg[r] = l.length ? l : [['', '', 0, 0, 0, last[r], sum[r]]]; });
    // rm 의 '' = 비워서 백업할 곳을 다시 고르게
    const rm = {}; Object.entries(c.rooms).forEach(([r, y]) => { if (y && (y.g || y.at)) rm[r] = [y.g || '', y.at || 0]; });
    return { w: [...W.values()], x, lg, rm, gs: gs.filter(y => y.at > 0) };
}
const myKey = async T => tpKey(await key(T.repo));
// 북마클릿에 건넬 것 { k 열쇠, t, w, x, lg }
export const forTp = async (T, c, gs) => Object.assign({ k: await myKey(T), t: Date.now() }, listOf(T, c, gs));
export const pub = async (T, c, gs) => post(T.repo, { ref: 'cvd-tp', file: 'tp.txt', mark: 'bang_tp_pub', k: await myKey(T) }, listOf(T, c, gs));

/* '저장된 턴 확인하기': 북마클릿이 연 창(?tpk=번호&o=티팟 주소) → 목록 + 열쇠를 그 티팟 창에만 건네고 닫힘 (주소가 teapotchat.com 일 때만 · 받는 창 주소를 못 박아 보냄) */
export async function give(T, c, gs) {
    const q = new URLSearchParams(location.search), rid = q.get('tpk'), org = q.get('o') || '', op = window.opener, box = document.createElement('div'); q.delete('tpk'); q.delete('o'); history.replaceState(null, '', location.pathname + (String(q) ? '?' + q : '') + location.hash.replace(/^#tpk$/, ''));
    box.style.cssText = 'position:fixed;left:50%;top:calc(12px + env(safe-area-inset-top));translate:-50% 0;z-index:9600;box-sizing:border-box;width:min(340px,calc(100vw - 24px));padding:12px 14px;border-radius:16px;background:#fff;color:#111;box-shadow:0 0 0 1px rgba(0,0,0,.06),0 10px 34px rgba(0,0,0,.22);font:400 13px/1.5 Pretendard,sans-serif'; const say = t => { box.textContent = t; }; document.body.append(box);
    if (!/^https:\/\/([\w-]+\.)?teapotchat\.com$/.test(org) || !rid || !op) return say('티팟 창을 못 찾았어요 · 티팟에서 북마크를 다시 눌러 주세요'); say('저장된 턴 확인하는 중…');
    try { await ensure(T, c, (n, all) => say(`저장된 턴 확인하는 중… ${n}/${all}`)); const d = Object.assign({ type: 'tp-key', rid }, await forTp(T, c, gs)); let ok = false; addEventListener('message', e => { if (e.origin === org && e.data && e.data.rid === rid && e.data.type === 'tp-got') ok = true; });
        for (let i = 0; i < 6 && !ok; i++) { op.postMessage(d, org); await new Promise(r => setTimeout(r, 300)); } say('됐어요 · 티팟으로 돌아가면 새 턴만 나와요'); setTimeout(() => window.close(), 300);
    } catch (e) { say('못 읽었어요 · 이 화면을 닫고 다시 눌러 주세요'); throw e; }
}
