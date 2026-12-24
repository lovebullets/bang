/* 빠른 첫 화면 (공통 엔진 · bang · white 같이): 한 번 받은 글 · 색인을 이 기기에 '잠가서' 두고 다음에 바로 보여 줌
   - get(k) → 지난번 글자 (없으면 null) · put(k, 글자) · 부른 쪽은 늘 뒤에서 최신을 받아 다르면 바꿔 그림
   - IndexedDB 'bang-peek' 에는 vault 로 잠근 바이트만 (잠금이 꺼져 있거나 안 풀렸으면 이 창 메모리에만)
   - 200개 넘으면 오래된 것부터 지움 · 저장소에는 아무것도 안 올림 */
const DB = 'bang-peek', MAX = 200, MEM = new Map();
const name = k => (window.BANG_SITE && window.BANG_SITE.repo || 'bang') + '|' + k;
const vlt = () => window.vault && window.vault.enabled() && window.vault.unlocked() ? window.vault : null;
let dbp = null;
function idb() {
    return dbp || (dbp = new Promise((ok, no) => {
        const r = indexedDB.open(DB, 1);
        r.onupgradeneeded = () => r.result.createObjectStore('t').createIndex('at', 'at');
        r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
    }).catch(e => { dbp = null; throw e; }));
}
const req = q => new Promise((ok, no) => { q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); });
export async function get(k) {
    const n = name(k); if (MEM.has(n)) return MEM.get(n);
    const V = vlt(); if (!V) return null;
    try {   // 기기 보관함이 늦으면 기다리지 않음 (0.4초)
        const x = await Promise.race([idb().then(d => req(d.transaction('t').objectStore('t').get(n))), new Promise(ok => setTimeout(ok, 400))]);
        if (!x || !window.vault.isSealed(x.b)) return null;
        return new TextDecoder().decode(await V.open(x.b));
    } catch (e) { return null; }
}
export async function put(k, text) {
    const n = name(k); if (text == null || MEM.get(n) === text) return;
    MEM.set(n, text);
    const V = vlt(); if (!V) return;
    try {
        const b = await V.sealBytes('data/peek.bin', new TextEncoder().encode(text));
        if (!V.isSealed(b)) return;   // 평문은 기기에 안 남김
        const d = await idb(), s = d.transaction('t', 'readwrite').objectStore('t');
        await req(s.put({ b, at: Date.now() }, n));
        const c = await req(d.transaction('t').objectStore('t').count());
        if (c > MAX) { let left = c - MAX; const q = d.transaction('t', 'readwrite').objectStore('t').index('at').openCursor(); q.onsuccess = () => { const u = q.result; if (u && left-- > 0) { u.delete(); u.continue(); } }; }
    } catch (e) { console.warn('[peek]', e); }
}
