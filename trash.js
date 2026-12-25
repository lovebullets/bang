/* ==========================================================================
   공통 휴지통 (bang · white 같이 씀 — 여기 하나 고치면 두 사이트 다)
   - 지울 때 그 줄을 통째로 맡겨 둠 → 30일 동안 휴지통에서 보기 · 되살리기 · 완전히 지우기
   - 30일 지나면(휴지통 열 때 · 맡길 때) 또는 비우기 = 기록 · 같이 맡긴 파일(본문 등)까지 지움
   - 데이터: 그 사이트 저장소 data/trash.json { items: [ 항목 ] } (잠김) · 형식은 bang data/README.md
     항목 { id, del(지운 시각), kind('글' · '메시지' · '메모' · '장보기' …), title, text,
            path(되살릴 파일) · key(그 안 배열 'posts' · 'chat' · 'a.b'), item(지운 줄 그대로), files[완전히 지울 때 같이 지울 파일], box(브금 파일 자리 { o, r, d } · bgm-file.js drop), href(보기 주소) }
   - 쓰는 법: import('https://xn--oi3b.love/trash.js') → keep([{ kind, title, text, path, key, item }])
             지우는 커밋에 같이 넣으려면 part([...]) 를 json 조각으로 · 화면은 bang 엔진 #trash (white 는 board/?b=trash)
   ========================================================================== */
export const DAYS = 30, PATH = 'data/trash.json';
const R = r => r || window.ghdb.repo();
const uid = () => 't' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const fresh = cur => (cur && Array.isArray(cur.items) ? cur : { items: [] });
const cut = (s, n) => { s = String(s == null ? '' : s).replace(/<[^>]*>/g, ' ').replace(/[ \t]+/g, ' ').trim(); return s.length > n ? s.slice(0, n) + '…' : s; };
export const left = e => Math.max(0, Math.ceil((Date.parse(e.del) + DAYS * 864e5 - Date.now()) / 864e5));

// 맡길 것 → 커밋 json 조각 (지우는 커밋에 같이 넣으면 한 번에)
export function part(list) {
    const now = new Date().toISOString();
    const es = [].concat(list).filter(Boolean).map(o => Object.assign({ id: uid(), del: now }, o, { title: cut(o.title, 80), text: cut(o.text, 4000) }));
    return { [PATH]: { fallback: { items: [] }, mutate(cur) { cur = fresh(cur); const have = new Set(cur.items.map(x => x.id)); cur.items = cur.items.concat(es.filter(x => !have.has(x.id))); return cur; } } };
}
// 따로 맡기기 (지운 뒤 · 실패해도 지운 건 그대로)
export async function keep(list, r) {
    list = [].concat(list).filter(Boolean); if (!list.length) return;
    try { await R(r).commit('휴지통', {}, part(list)); window.dispatchEvent(new Event('bang-trash')); } catch (e) { console.warn('[trash]', e); }
}
export async function load(r) { return fresh(await R(r).readJSON(PATH, { items: [] }).catch(() => ({ items: [] }))).items; }

// 되살리기: 원래 파일 · 배열로 (같은 id 있으면 그대로 · 시간(at) 있으면 그 자리)
const dig = (o, key) => {
    const ks = String(key || '').split('.').filter(Boolean); let x = o;
    for (let i = 0; i < ks.length - 1; i++) x = x[ks[i]] = (x[ks[i]] && typeof x[ks[i]] === 'object') ? x[ks[i]] : {};
    const k = ks[ks.length - 1]; if (!Array.isArray(x[k])) x[k] = []; return x[k];
};
export async function restore(e, r) {
    await R(r).commit('휴지통: 되살림', {}, {
        [e.path]: { fallback: null, mutate(cur) {
            cur = cur && typeof cur === 'object' ? cur : {};
            const arr = dig(cur, e.key), it = e.item;
            if (!it || (it.id != null && arr.some(x => x && x.id === it.id))) return cur;
            if (it.at && arr.length && arr.every(x => x && x.at)) { let j = arr.findIndex(x => x.at > it.at); if (j < 0) j = arr.length; arr.splice(j, 0, it); }
            else arr.push(it);
            return cur;
        } },
        [PATH]: { fallback: { items: [] }, mutate(cur) { cur = fresh(cur); cur.items = cur.items.filter(x => x.id !== e.id); return cur; } }
    });
    window.dispatchEvent(new CustomEvent('bang-trash', { detail: { restored: e } }));
}
// 완전히 지우기 (같이 맡긴 파일까지)
export async function purge(ids, r, msg) {
    const all = await load(r), del = all.filter(e => ids.includes(e.id)), files = {};
    del.forEach(e => (e.files || []).forEach(f => { if (f) files[f] = null; }));
    await R(r).commit(msg || '휴지통 비움', files, { [PATH]: { fallback: { items: [] }, mutate(cur) { cur = fresh(cur); cur.items = cur.items.filter(x => !ids.includes(x.id)); return cur; } } });
    const box = del.map(e => e.box).filter(Boolean);   // 브금 파일: 사진 저장소에 있는 조각까지
    if (box.length) try { await (await import('./bgm-file.js?v=2')).drop(box); } catch (e) { console.warn('[trash]', e); }
    window.dispatchEvent(new Event('bang-trash'));
}
export async function autoPurge(r) {
    if (!(window.ghdb && window.ghdb.hasToken())) return 0;
    const old = (await load(r)).filter(e => !left(e)).map(e => e.id);
    if (old.length) await purge(old, r);
    return old.length;
}
