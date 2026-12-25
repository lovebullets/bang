/* 잠긴 파일 풀기 일꾼 — 저장소의 data/ 는 모두 암호화돼 있어서, 이 기기에 기억한 키로 풀어서 화면에 넘겨 줌
   (키가 없으면 못 품 → 비밀번호를 넣기 전에는 아무것도 안 보임) */
importScripts('vault-core.js?v=3');
try { importScripts('sw-code.js?v=1'); } catch (e) {}   // 코드 파일 바로 열기 (white 와 같이 쓰는 공통 조각)

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

/* ---------------- 잠긴 파일 풀기 ---------------- */
const SCOPE = new URL(self.registration.scope);
const SCOPE_PATH = SCOPE.pathname;
// <계정>.github.io/<저장소>/ → 원본 주소(raw.githubusercontent.com/계정/저장소/…)도 같이 풀어 줌
const OWNER = (/^([a-z0-9-]+)\.github\.io$/i.exec(SCOPE.hostname) || [])[1] || 'lovebullets';
const REPO = SCOPE_PATH.split('/').filter(Boolean)[0] || (/\.github\.io$/i.test(SCOPE.hostname) ? OWNER + '.github.io' : 'bang');   // 개인 도메인(뱅.love)이면 bang
const PREFIXES = ['data/'];
const TYPES = { json: 'application/json; charset=utf-8', html: 'text/html; charset=utf-8', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif', svg: 'image/svg+xml', heic: 'image/heic', avif: 'image/avif', txt: 'text/plain; charset=utf-8' };

let keyC = null;
async function getKey() {
    if (!keyC) keyC = await VaultCore.loadKey(SCOPE_PATH).catch(() => null);   // 없으면 기억하지 않고 다음에 다시 봄
    return keyC;
}
self.addEventListener('message', e => { if (e.data && e.data.vault) keyC = null; });   // 잠금·풀림이 바뀌면 다시 읽음

function repoPath(url) {
    if (url.origin === SCOPE.origin && url.pathname.startsWith(SCOPE_PATH)) return url.pathname.slice(SCOPE_PATH.length);
    if (url.hostname === 'raw.githubusercontent.com') {
        const p = url.pathname.split('/');           // ['', 계정, 저장소, 브랜치, ...경로]
        if ((p[1] || '').toLowerCase() === OWNER.toLowerCase() && p[2] === REPO) return p.slice(4).join('/');
    }
    return null;
}

self.addEventListener('fetch', e => {
    const req = e.request;
    if (req.method !== 'GET') return;
    const url = new URL(req.url);
    let p = repoPath(url);
    if (p == null) return;
    try { p = decodeURIComponent(p); } catch (err) {}
    if (!PREFIXES.some(x => p.startsWith(x))) return;
    e.respondWith(unseal(req, url, p));
});

async function unseal(req, url, p) {
    const same = url.origin === SCOPE.origin;
    // 다른 주소(원본 저장소)는 내용을 읽을 수 있게 cors 로 다시 요청
    const res = same ? await fetch(req) : await fetch(req.url, { mode: 'cors', credentials: 'omit', cache: 'no-store' });
    if (!res.ok || res.type === 'opaque') return res;
    const buf = new Uint8Array(await res.clone().arrayBuffer());
    if (!VaultCore.isSealed(buf)) return res;
    // 키를 못 읽으면(아이폰 · 아이패드 사파리는 일꾼이 기억한 키를 못 읽을 때가 있음) 잠긴 그대로 넘김 → 화면(vault.js)이 직접 풂
    const key = await getKey();
    if (!key) { keyC = null; return res; }
    let out;
    try { out = await VaultCore.open(key, buf); }
    catch (err) { keyC = null; return res; }
    const ext = (p.split('?')[0].split('.').pop() || '').toLowerCase();
    return new Response(out, { status: 200, headers: { 'Content-Type': TYPES[ext] || res.headers.get('Content-Type') || 'application/octet-stream', 'Cache-Control': 'no-store' } });
}
