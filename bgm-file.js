/* ==========================================================================
   bgm-file.js — 브금 파일(MP3 · 영상) 올리기 · 받기 + 공유 목록 (bgm.js 가 필요할 때만 부름 · bang · white 같이)
   - 파일은 사진 저장소(filebox.js)에 4MB 조각으로 · 파일마다 무작위 열쇠로 암호화 → 열쇠는 잠긴 목록 안에만
     그래서 공유 목록에 넣으면 그 줄만 옮겨 적어도 다른 사이트에서 바로 들림 (파일은 한 번만 올림)
     줄 = { id, type:'file', kind:'audio'|'video', title, creator, date, time, at, mime, sz, du, f: { o 계정, r 저장소, d 폴더, n 조각 수, k 열쇠, t 표지 있음 } }
   - 파일 이름 · 제목 · 형식은 저장소에 안 남음 (폴더 무작위 · 조각 0.bin 1.bin …, 표지 t.bin)
   - 공유 목록 = white 저장소 data/bgm-share.json (white 잠금) { lists: [{id, name, ids}], songs: [줄 그대로], refs: { 폴더: [따로 가져간 계정] } }
     bang 에서는 MAIN 과 같은 연결(caveduck/white.js · white 비밀번호 한 번 + white 토큰)로 읽고 씀
   ========================================================================== */
import { OWNER, tok, hex, wait, boxRepo, pickBox, fetchSealed, rawUrl, squash } from './filebox.js?v=2';
const V = () => window.VaultCore, HOME = 'usagiarchiving', CACHE = 'bang-bgm-1', PIECE = 4 * 1048576;
export const SHARE = 'data/bgm-share.json', MAX = 200 * 1048576, me = OWNER;
const b64 = u => btoa(String.fromCharCode.apply(null, u)), un64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const keyOf = k => V().importDek(un64(k), false);

/* ---- 올리기 ---- */
const EXT = { mp3: 'audio/mpeg', m4a: 'audio/mp4', aac: 'audio/aac', wav: 'audio/wav', flac: 'audio/flac', ogg: 'audio/ogg', opus: 'audio/ogg', mp4: 'video/mp4', m4v: 'video/mp4', mov: 'video/quicktime', webm: 'video/webm' };
const typeOf = f => { const x = (/\.([a-z0-9]+)$/i.exec(f.name || '') || [])[1]; return /^(audio|video)\//.test(f.type) ? f.type : EXT[(x || '').toLowerCase()] || ''; };
const nameOf = f => String(f.name || '').normalize('NFC').replace(/\.[a-z0-9]{2,5}$/i, '').replace(/_/g, ' ').trim();
// 이 기기에서 틀 수 있는지 · 길이 · 영상인지
function probe(url, video) {
    return new Promise((ok, no) => {
        const el = document.createElement(video ? 'video' : 'audio'), end = v => { clearTimeout(t); el.onloadeddata = el.onloadedmetadata = el.onerror = null; ok(v); };
        const t = setTimeout(() => end({ el }), 9000);
        el.preload = 'auto'; el.muted = true; el.playsInline = true;
        el.onerror = () => { clearTimeout(t); no(new Error('이 기기에서 못 트는 형식이에요')); };
        const got = () => end({ el, du: isFinite(el.duration) ? Math.round(el.duration) : 0, w: el.videoWidth || 0, h: el.videoHeight || 0 });
        if (video) el.onloadeddata = got; else el.onloadedmetadata = got;
        el.src = url; el.load();
    });
}
async function draw(src, w, h) {   // 새로 그린 작은 그림 (메타데이터 없음)
    if (!w || !h) return null;
    const s = Math.min(1, 480 / Math.max(w, h)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * s)); c.height = Math.max(1, Math.round(h * s));
    c.getContext('2d').drawImage(src, 0, 0, c.width, c.height);
    const b = await new Promise(r => c.toBlob(r, 'image/jpeg', .84)); return b ? new Uint8Array(await b.arrayBuffer()) : null;
}
async function frame(p) {   // 영상 표지 = 앞쪽 한 장면
    try {
        const el = p.el; await new Promise(r => { const t = setTimeout(r, 4000); el.onseeked = () => { clearTimeout(t); r(); }; el.currentTime = Math.min(2, (p.du || 2) / 4); });
        return await draw(el, el.videoWidth, el.videoHeight);
    } catch (e) { return null; }
}
// MP3 에 적힌 제목 · 가수 · 표지 (ID3v2.2 ~ 2.4)
export function id3(u) {
    const out = {}; if (u[0] !== 0x49 || u[1] !== 0x44 || u[2] !== 0x33) return out;
    const ver = u[3], ss = o => (u[o] & 127) << 21 | (u[o + 1] & 127) << 14 | (u[o + 2] & 127) << 7 | u[o + 3] & 127, be = (a, o, n) => { let v = 0; for (let i = 0; i < n; i++) v = v * 256 + a[o + i]; return v; };
    const end = Math.min(u.length, 10 + ss(6)), un = a => { const r = []; for (let i = 0; i < a.length; i++) { r.push(a[i]); if (a[i] === 255 && a[i + 1] === 0) i++; } return Uint8Array.from(r); };
    const text = (e, a) => {
        let t = '';
        try {
            if (e === 1 || e === 2) t = new TextDecoder(e === 2 || (a[0] === 254 && a[1] === 255) ? 'utf-16be' : 'utf-16le').decode(a);
            else if (e === 3) t = new TextDecoder().decode(a);
            else { try { t = new TextDecoder('utf-8', { fatal: true }).decode(a); } catch (x) { t = new TextDecoder(a.filter(c => c > 127).length > 2 ? 'euc-kr' : 'latin1').decode(a); } }   // 옛 한글 파일은 EUC-KR
        } catch (x) {}
        return t.replace(/^\ufeff/, '').split('\0')[0].trim();
    };
    let p = 10; if (u[5] & 64) p += ver === 4 ? ss(10) : 4 + be(u, 10, 4);
    const L = ver === 2 ? 3 : 4, H = ver === 2 ? 6 : 10;
    while (p + H < end && u[p]) {
        const id = String.fromCharCode.apply(null, u.subarray(p, p + L)), n = ver === 2 ? be(u, p + 3, 3) : ver === 4 ? ss(p + 4) : be(u, p + 4, 4);
        if (n <= 0 || p + H + n > u.length) break;
        let d = u.subarray(p + H, p + H + n); if (u[5] & 128 || (ver === 4 && u[p + 9] & 2)) d = un(d); if (ver === 4 && u[p + 9] & 1) d = d.subarray(4);
        if (id === 'TIT2' || id === 'TT2') out.t = text(d[0], d.subarray(1));
        else if (id === 'TPE1' || id === 'TP1') out.a = text(d[0], d.subarray(1));
        else if ((id === 'APIC' || id === 'PIC') && !out.pic) {
            let q = 1; if (id === 'PIC') q = 4; else { while (q < d.length && d[q]) q++; q++; }
            q++; if (d[0] === 1 || d[0] === 2) { while (q + 1 < d.length && (d[q] || d[q + 1])) q += 2; q += 2; } else { while (q < d.length && d[q]) q++; q++; }
            if (q < d.length) out.pic = d.slice(q);
        }
        p += H + n;
    }
    return out;
}
async function cover(bytes) { try { const m = await createImageBitmap(new Blob([bytes])); return await draw(m, m.width, m.height); } catch (e) { return null; } }

const LOCAL = {};   // 이번에 올린 것: 다시 안 받고 바로
export async function upload(file, prog) {
    prog = prog || (() => {});
    if (!tok()) throw new Error('올리려면 GitHub 토큰이 필요해요 (자물쇠)');
    if (window.vault && window.vault.ready) await window.vault.ready;
    if (!(window.vault && window.vault.enabled() && window.vault.unlocked())) throw new Error('잠금이 풀린 상태에서만 올릴 수 있어요');
    let mime = typeOf(file); if (!mime) throw new Error('음악 · 영상 파일만 넣을 수 있어요');
    if (file.size > MAX) throw new Error('200MB 까지 올릴 수 있어요 (이 파일은 ' + Math.round(file.size / 1048576) + 'MB)');
    if (!file.size) throw new Error('빈 파일이에요');
    const blob = new Blob([file], { type: mime }), url = URL.createObjectURL(blob);
    let p, video = /^video\//.test(mime), pic = null, tag = {};
    try {
        p = await probe(url, video);
        if (video && p.w === 0) video = false;   // 소리만 든 mp4
        if (video) pic = await frame(p);
        else { tag = id3(new Uint8Array(await file.slice(0, 6 * 1048576).arrayBuffer())); if (tag.pic) pic = await cover(tag.pic); }
    } catch (e) { URL.revokeObjectURL(url); throw e; }
    p.el.removeAttribute('src'); p.el.load();
    const raw = crypto.getRandomValues(new Uint8Array(32)), key = await V().importDek(raw, false), name = await pickBox(), repo = boxRepo(name), d = 'm-' + hex(12), n = Math.ceil(file.size / PIECE), files = {}, keep = [];
    let done = 0, at = 0; prog(1);
    const put = async (nm, bytes) => {
        const s = await V().sealBytes(key, bytes); if (!V().isSealed(s)) throw new Error('암호화가 안 돼서 멈췄어요');
        for (let k = 0; ; k++) { try { files[d + '/' + nm] = await repo.putBlob(s, null, true); break; } catch (e) { if (k > 2 || /권한|토큰/.test(e.message || '')) throw e; await wait(3000 * (k + 1)); } }
        keep.push([rawUrl(name, d + '/' + nm), s]);
    };
    const run = async () => { while (at < n) { const i = at++; await put(i + '.bin', new Uint8Array(await file.slice(i * PIECE, (i + 1) * PIECE).arrayBuffer())); prog(Math.round(++done / n * 94)); } };
    await Promise.all([run(), run()]);
    if (pic) await put('t.bin', pic);
    await repo.commit('사진: 추가 (자동)', files);   // '자동' = 되돌리기 기록에 안 남김 (목록 저장만 기록됨)
    try { const box = await caches.open(CACHE); for (const [u, s] of keep) await box.put(u, new Response(s)); } catch (e) {}
    let t = tag.t || nameOf(file) || (video ? '영상' : '음악'), a = tag.a || '';
    if (!tag.t && !a) { const m = /^(.{1,60}?) [-–] (.+)$/.exec(t); if (m) { a = m[1].trim(); t = m[2].trim(); } }   // '가수 - 제목'
    const x = { id: 'bf' + Date.now().toString(36) + hex(3), type: 'file', kind: video ? 'video' : 'audio', title: t.slice(0, 120), mime, sz: file.size, f: { o: OWNER, r: name, d, n, k: b64(raw) } };
    if (a) x.creator = a.slice(0, 80); if (p.du) x.du = p.du; if (pic) { x.f.t = 1; COV[x.id] = Promise.resolve(URL.createObjectURL(new Blob([pic], { type: 'image/jpeg' }))); }
    LOCAL[x.id] = url; prog(97);
    return x;
}

/* ---- 받기: 조각을 받아 풀어서 이 기기 안 주소로 (잠긴 조각은 기기에 보관 → 다음엔 바로) ---- */
const URLS = {}, ORDER = [];
export function open(x, prog) {
    if (LOCAL[x.id]) return Promise.resolve(LOCAL[x.id]);
    const f = x.f; if (URLS[x.id]) { URLS[x.id].prog = prog; return URLS[x.id].p; }
    const job = URLS[x.id] = { prog };
    job.p = (async () => {
        const key = await keyOf(f.k), parts = []; let at = 0, done = 0;
        const run = async () => { while (at < f.n) { const i = at++, b = await fetchSealed(f.r, f.d + '/' + i + '.bin', { owner: f.o, cache: CACHE }); parts[i] = new Blob([await V().open(key, b)]); done++; if (job.prog) job.prog(Math.round(done / f.n * 100)); } };
        await Promise.all([run(), run(), run()]);
        ORDER.push(x.id); while (ORDER.length > 3) { const o = ORDER.shift(), j = URLS[o]; delete URLS[o]; if (j) j.p.then(u => URL.revokeObjectURL(u)); }   // 최근 세 곡만 펴 둠
        return URL.createObjectURL(new Blob(parts, { type: x.mime }));
    })();
    job.p.catch(() => { delete URLS[x.id]; });
    return job.p;
}
const COV = {};
export function coverOf(x) {
    if (!x.f || !x.f.t) return Promise.resolve('');
    return COV[x.id] || (COV[x.id] = (async () => URL.createObjectURL(new Blob([await V().open(await keyOf(x.f.k), await fetchSealed(x.f.r, x.f.d + '/t.bin', { owner: x.f.o, cache: CACHE }))], { type: 'image/jpeg' })))().catch(() => { delete COV[x.id]; return ''; }));
}

/* ---- 공유 목록 ---- */
const fresh = d => { d = d && typeof d === 'object' ? d : {}; ['lists', 'songs'].forEach(k => { if (!Array.isArray(d[k])) d[k] = []; }); if (!d.refs || typeof d.refs !== 'object') d.refs = {}; return d; };
// { repo, here(같은 저장소 = 커밋 하나로), can(쓸 수 있음) } · 연결 안 됐으면 null
export async function link() {
    if (OWNER === HOME) return { repo: window.ghdb.repo(), here: true, can: !!tok() };
    try { const w = (await import('./caveduck/white.js?v=3')).white; return await w.ready() ? { repo: w.repo, here: false, can: w.hasToken() } : null; } catch (e) { return null; }
}
export async function readShare() { const l = await link(); return l ? Object.assign(fresh(await l.repo.readJSON(SHARE, {})), { can: l.can }) : null; }
// 바뀐 것만 얹기 (그 사이 다른 사이트에서 고친 목록은 그대로): c = { up: [목록], del: [목록 id], songs: [노래 줄], patch: { id: {title} }, take: [가져간 파일 폴더] }
export const shareJson = c => ({ [SHARE]: { fallback: {}, mutate(d) {
    d = fresh(d);
    d.lists = d.lists.filter(l => !(c.del || []).includes(l.id));
    (c.up || []).forEach(l => { const i = d.lists.findIndex(x => x.id === l.id); if (i < 0) d.lists.push(l); else d.lists[i] = l; });
    (c.songs || []).forEach(s => { if (!d.songs.some(x => x.id === s.id)) d.songs.push(s); });
    d.songs.forEach(s => { if (c.patch && c.patch[s.id]) Object.assign(s, c.patch[s.id]); });
    (c.take || []).forEach(k => { d.refs[k] = [...new Set((d.refs[k] || []).concat(OWNER))]; });
    const used = new Set(d.lists.flatMap(l => l.ids || [])); d.songs = d.songs.filter(s => used.has(s.id));
    d.updated_at = new Date().toISOString();
    return d;
} } });

/* ---- 진짜 지우기 (휴지통 비울 때 trash.js 가 부름): 이 사이트가 올린 파일 중 공유 목록 · 다른 사이트에서 안 쓰는 것만 ---- */
export async function drop(list) {
    list = (list || []).filter(b => b && b.o === OWNER && b.r && b.d); if (!list.length) return 0;
    const s = await readShare().catch(() => null); if (!s) return 0;   // 공유 목록을 못 보면 파일은 남겨 둠 (다른 쪽에서 쓰고 있을 수 있어서)
    const used = new Set(s.songs.filter(x => x.f).map(x => x.f.d)), gone = list.filter(b => !used.has(b.d) && !(s.refs[b.d] || []).some(o => o !== OWNER));
    for (const r of new Set(gone.map(b => b.r))) { const ds = new Set(gone.filter(b => b.r === r).map(b => b.d)); await squash(boxRepo(r), p => ds.has(p.split('/')[0])); }
    return gone.length;
}
