/* 턴 · 채팅방 카테고리 옮기기 — 공통 조각 (케덕 백업 caveduck.js · 러브로그 티팟 백업 luvlog/tp.js 가 같이 씀)
   고르기: 시작 턴 → 끝 턴 = 그 사이 전부 (여러 번 = 구간 여러 개 · 고른 턴을 다시 누르면 그 구간이 빠짐)
     S = start() · tap(S, 누른 턴, 보이는 턴 차례) · label(S) = 아래 막대 글 · ready(S)
   어디로: dest(ask, o) → null(취소) | { id, add }   id = 묶음 · '_' 기본 · '=' 원래 자리 · add = 같이 저장할 묶음 줄(새로 만든 것 · 지금 이름) */
import { edit, worth } from './groups.js?v=5';
export const start = () => ({ a: null, ids: new Set() });
export function tap(S, id, list) {
    const i = list.indexOf(id);
    if (!S.a) {
        if (!S.ids.has(id)) { S.a = id; S.ids.add(id); return; }
        let a = i, b = i; while (a > 0 && S.ids.has(list[a - 1])) a--; while (b + 1 < list.length && S.ids.has(list[b + 1])) b++;
        list.slice(a, b + 1).forEach(x => S.ids.delete(x)); return;
    }
    const k = list.indexOf(S.a); if (i >= 0 && k >= 0) list.slice(Math.min(i, k), Math.max(i, k) + 1).forEach(x => S.ids.add(x));
    S.a = null;
}
export const label = S => S.a ? '끝 턴을 눌러요 (한 턴이면 한 번 더)' : S.ids.size ? `${S.ids.size}턴 골랐어요 · 더 고르려면 시작 턴` : '시작 턴을 눌러요';
export const ready = S => !!S && S.ids.size > 0 && !S.a;
/* o = { title, msg, groups, kinds [[id, 이름]], flat [하위 없는 칸 id], deep(큰 칸 자체로는 못 감 · 하위 이름으로만), cur 지금 자리(뺌), skip [뺄 것], base 기본 이름(있으면), back(원래 자리로), fresh {t 줄 글, title}(칸 없이 새로 만들기) } */
export async function dest(ask, o) {
    const gs = o.groups.filter(x => !x.del), flat = o.flat || [], ch = [], no = new Set([o.cur, ...(o.skip || [])]), put = (x, pre) => { if (x && !no.has(x.id)) ch.push([x.id, pre + x.name]); };
    if (o.back) ch.push(['=', '원래 자리로']);
    if (o.base) ch.push(['_', o.base]);
    (o.kinds || []).forEach(([k, n]) => {
        const subs = gs.filter(x => x.k === k && x.id !== k); if (flat.includes(k) || !o.deep) put(gs.find(x => x.id === k), '');
        if (flat.includes(k)) return; subs.forEach(x => put(x, o.deep ? n + ' › ' : '↳ ')); ch.push(['+' + k, o.deep ? `+ ${n}에 새 채팅방` : `+ ${n} 하위 새로`]);
    });
    gs.filter(x => !x.k).forEach(x => put(x, ''));
    if (o.fresh) ch.push(['+', o.fresh.t]);
    const v = await ask({ title: o.title, msg: o.msg, choices: ch }); if (v == null) return null;
    if (v[0] !== '+') return { id: v, add: v === '_' || v === '=' ? [] : worth(o.groups, v).filter(x => x.id === v) };
    const k = v.slice(1), kn = ((o.kinds || []).find(x => x[0] === k) || [])[1], r = await ask({ title: k ? (o.deep ? kn + ' 채팅방 이름' : kn + ' 하위 이름') : o.fresh.title, fields: [{ value: o.name || '', ph: k === 'event' ? '예: 크리스마스' : '이름' }], ok: '만들고 옮기기' });
    const n = r && String(r[0] || '').trim(); if (!n) return null;
    const e = edit(o.groups, Object.assign({ id: 'g' + Date.now().toString(36), name: n, fresh: true }, k ? { k } : {})); return { id: e.id, add: [e] };
}
