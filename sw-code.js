/* sw-code.js — 코드 파일 바로 열기 (bang · white 서비스 워커가 같이 쓰는 공통 조각 · importScripts 로 부름)
   - 버전이 붙은 코드(js · css ?v=숫자)는 한 번 받으면 이 기기에 두고 다음부터 바로 씀 → 화면이 빨리 뜸
   - 쓰면서 뒤에서 최신인지 확인 (파일마다 10분에 한 번) → ?v= 를 깜빡 안 올려도 다음 번엔 새것
   - 기록 · 사진(data/ …) · 버전 없는 파일(shell.js?t= · index.html)은 안 건드림 · 한 파일에 버전 3개까지만 둠 */
(function () {
    const BOX = 'code-1', BANG = 'https://xn--oi3b.love', KEEP = 3, EVERY = 6e5, seen = new Map();
    const mine = u => (u.origin === self.location.origin || u.origin === BANG) && /(\.js|\.css|\/caveduck\/index\.html)$/.test(u.pathname) && !(self.location.hostname !== new URL(BANG).hostname && u.origin !== BANG && /\.html$/.test(u.pathname)) && /[?&]v=[^&]/.test(u.search);
    const stamp = r => r.headers.get('etag') || r.headers.get('last-modified') || '';

    self.addEventListener('fetch', e => {
        const q = e.request;
        if (q.method !== 'GET' || q.mode === 'navigate' || /^(no-store|reload|no-cache)$/.test(q.cache)) return;
        if (!mine(new URL(q.url))) return;
        e.respondWith(serve(e, q).catch(() => fetch(q)));
    });
    async function serve(e, q) {
        const box = await caches.open(BOX), hit = await box.match(q.url);
        if (!hit) {
            const r = await get(q.url);
            if (good(r)) { seen.set(q.url, Date.now()); e.waitUntil(put(box, q.url, r.clone()).catch(() => {})); }
            return r;
        }
        if (Date.now() - (seen.get(q.url) || 0) > EVERY) {
            seen.set(q.url, Date.now());
            const old = stamp(hit);
            e.waitUntil(get(q.url).then(r => good(r) && (!old || stamp(r) !== old) ? box.put(q.url, r) : null).catch(() => seen.delete(q.url)));
        }
        return hit;
    }
    // 다른 주소(뱅.love)도 내용을 볼 수 있게 cors 로 · 브라우저가 들고 있던 옛것 말고 서버에 확인하고
    const get = url => fetch(url, { mode: 'cors', credentials: 'omit', cache: 'no-cache' });
    const good = r => r.ok && !r.redirected && r.type !== 'opaque';
    async function put(box, url, r) {
        await box.put(url, r);
        const p = new URL(url), same = (await box.keys()).filter(k => { const u = new URL(k.url); return u.origin === p.origin && u.pathname === p.pathname; });
        for (const k of same.slice(0, Math.max(0, same.length - KEEP))) await box.delete(k);
    }
})();
