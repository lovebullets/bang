/* ==========================================================================
   share.js — 공개글 공유 (공통 엔진 · bang · white 같이)
   - 글 화면 보기 설정 옆 공유 버튼 (공개글만: 비공개 · 예약 · 케덕 화 · html 글 빼고)
   - 누르면: 공개 사본을 평문으로 pub/<번호>.json (제목 · AU 설정 · 등장인물 · 보기 설정 · 본문)
             사진은 풀어서 메타데이터 없이 새로 그린 사본 pub/img/<내용 해시>.<jpg|png>
             목록 pub/index.json { v:1, p: { "<번호>": { b: 카테고리, g: 지문, i: [사진 경로] } } }
     → 링크 bang https://뱅.love/#<카테고리>/<고유번호> · white https://hasion.love/s/#<카테고리>/<고유번호>
       (그 사이트의 공개 화면이 공통 엔진 share-view.js 로 pub/<번호>.json 만 읽어 그림 · 잠긴 data/ 는 안 읽음)
     사진 메타데이터: 새로 그린 뒤에도 JPEG APP1~15 · 주석 / PNG 글자 · 시각 · eXIf 덩어리를 바이트에서 한 번 더 뺌 (stripMeta)
   - 맞춤(sync): 저장할 때마다 · bunny 열 때 → 비공개 · 예약으로 바꾸거나 지운 글은 사본 · 사진 지움
                 글 · 보기 설정 · AU · 등장인물을 고쳤으면(지문이 다르면) 사본도 새로
   ========================================================================== */
const IDX = 'pub/index.json';
const BLANK = () => ({ v: 1, p: {} });
let C = null;          // script.js 가 넘김: { db, slugOf, charsOf, catName, loadText, needRepo, caveV, cssV, pubPath, viewIdx, vdef }
const SV = 2;          // 사본 모양 번호 · 올리면 공유된 글이 다음 맞춤 때 다 새로 올라감
let busy = null, again = false, timer = 0;

const repo = () => window.ghdb.repo();
const canWrite = () => !!(window.ghdb && window.ghdb.hasToken()) && !(window.vault && window.vault.enabled() && !window.vault.unlocked());
const now16 = () => new Date().toISOString().slice(0, 16);
export const shareable = p => !!(p && p.n && p.file && /\.txt$/.test(p.file) && !p.cave && !p.hidden && !(p.at && p.at > now16()));
const IMG = /(?<![\w\/.:-])(?:data|minjung|diary|myhome|capture)\/[A-Za-z0-9_\-\/.]+?\.(?:jpe?g|png|webp|gif|avif)/gi;

async function sha(text) {
    const b = typeof text === 'string' ? new TextEncoder().encode(text) : text;
    return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', b))).map(x => x.toString(16).padStart(2, '0')).join('');
}
const readIdx = async () => { const v = await repo().readJSON(IDX, BLANK()).catch(() => null); return v && v.p ? v : BLANK(); };

// 그 글이 bunny 에서 보이는 보기 설정 그대로 (메뉴 보기 설정 ← 등장인물 이름 · 프사 ← 이 글 보기 설정) · caveduck.js postBase · viewMerge 와 같게
async function viewOf(p) {
    const idx = await repo().readJSON(C.viewIdx || 'data/caveduck/index.json', {}).catch(() => ({}));
    const v = Object.assign({}, C.vdef || {}, JSON.parse(JSON.stringify((idx && idx.view) || {}))); delete v.imgs;   // white 기본(vdef)도
    const c = C.charsOf(p);
    [['민트', 'm'], ['핑크', 'p']].forEach(([lab, w]) => {
        const x = c[lab]; if (!x) return;
        if (x.name) { v.ch = Object.assign({}, v.ch || {}); v.ch[w] = Object.assign({}, v.ch[w] || {}, { name: x.name }); }
        if (x.img) { const pre = v.pre || 'base'; v.av = Object.assign({}, v.av || {}); v.av[pre] = Object.assign({}, v.av[pre] || {}, { [w]: x.img }); }
    });
    const o = p.view || {}, out = Object.assign({}, v, o);
    ['ch', 'av'].forEach(k => { if (o[k] && v[k]) { out[k] = Object.assign({}, v[k]); Object.keys(o[k]).forEach(w => { out[k][w] = Object.assign({}, v[k][w] || {}, o[k][w]); }); } });
    return out;
}
// 공개 사본 (사진 경로는 아직 data/ 그대로) + 지문
async function draft(p) {
    const text = await C.loadText(p.file);
    const snap = { v: SV, n: p.n, b: p.board, c: C.catName ? C.catName(p) : '', d: p.date || '', title: p.title || '', au: p.au || '', chars: C.charsOf(p), view: await viewOf(p), me: (window.SITE && window.SITE.me) || [], text };
    return { snap, g: (await sha(JSON.stringify(snap))).slice(0, 16) };
}
// 잠긴 사진 → 풀어서 → 메타데이터 없이 새로 그림 → pub/img/<해시>
async function plainImage(path) {
    let blob;
    if (window.vault && window.vault.enabled() && (!window.vault.isPrivatePath || window.vault.isPrivatePath(path))) blob = await (await fetch(await window.vault.pageUrl(path))).blob();
    else { const r = await fetch(new URL(path, document.baseURI)); if (!r.ok) throw new Error(r.status); blob = await r.blob(); }
    const c = await window.ghdb.cleanImage(blob), bytes = stripMeta(c.bytes, c.ext);
    return { path: 'pub/img/' + (await sha(bytes)).slice(0, 20) + '.' + c.ext, bytes };
}
// 새로 그린 사진도 브라우저가 붙이는 덩어리가 있음 (사파리 JPEG Exif · Photoshop) → 그림에 필요한 것만 남김
export function stripMeta(b, ext) {
    if (ext === 'jpg' && b[0] === 0xFF && b[1] === 0xD8) {
        const out = [b.subarray(0, 2)]; let i = 2;
        while (i + 4 <= b.length && b[i] === 0xFF) {
            const m = b[i + 1];
            if (m === 0xDA) { out.push(b.subarray(i)); break; }   // 그림 자료부터는 그대로
            const len = (b[i + 2] << 8) | b[i + 3], seg = b.subarray(i, i + 2 + len);
            const drop = (m >= 0xE1 && m <= 0xEF) || m === 0xFE;   // APP1~15 (Exif · XMP · ICC · Photoshop …) · 주석 · APP0(JFIF)은 남김
            if (!drop) out.push(seg);
            i += 2 + len;
        }
        return join(out);
    }
    if (ext === 'png' && b[0] === 0x89 && b[1] === 0x50) {
        const KEEP = ['IHDR', 'PLTE', 'tRNS', 'IDAT', 'IEND', 'sRGB', 'gAMA'], out = [b.subarray(0, 8)]; let i = 8;
        while (i + 12 <= b.length) {
            const len = ((b[i] << 24) | (b[i + 1] << 16) | (b[i + 2] << 8) | b[i + 3]) >>> 0, type = String.fromCharCode(b[i + 4], b[i + 5], b[i + 6], b[i + 7]);
            if (KEEP.indexOf(type) > -1) out.push(b.subarray(i, i + 12 + len));
            i += 12 + len; if (type === 'IEND') break;
        }
        return join(out);
    }
    return b;
}
function join(parts) { const n = parts.reduce((a, x) => a + x.length, 0), o = new Uint8Array(n); let k = 0; parts.forEach(x => { o.set(x, k); k += x.length; }); return o; }
function swapPaths(snap, map) {
    const abs = p => new URL(map[p], document.baseURI).href;   // 공개 화면의 그림 칸은 https 주소만 사진으로 그림
    const fix = s => typeof s === 'string' ? s.replace(IMG, m => map[m] ? abs(m) : m) : s;
    snap.text = fix(snap.text);
    Object.keys(snap.chars || {}).forEach(k => { if (snap.chars[k] && snap.chars[k].img) snap.chars[k].img = fix(snap.chars[k].img); });
    const av = (snap.view || {}).av || {};
    Object.keys(av).forEach(pre => Object.keys(av[pre] || {}).forEach(w => { av[pre][w] = fix(av[pre][w]); }));
    return snap;
}
const refs = snap => {
    const all = [snap.text, JSON.stringify(snap.chars || {}), JSON.stringify((snap.view || {}).av || {})].join('\n');
    return Array.from(new Set(all.match(IMG) || []));
};
// 올리기 (같으면 안 함) → { idx, changed }
async function publish(p, d) {
    d = d || await draft(p);
    const map = {}, files = {}, imgs = [];
    for (const r of refs(d.snap)) {
        let im; try { im = await plainImage(r); } catch (e) { console.warn('[share] 사진', e); continue; }   // 못 푼 사진은 빼고 (공개 화면엔 안 보임)
        map[r] = im.path; if (imgs.indexOf(im.path) < 0) imgs.push(im.path);
        files[im.path] = await repo().putBlob(im.bytes, null, im.path);
    }
    const snap = swapPaths(JSON.parse(JSON.stringify(d.snap)), map);
    snap.cv = C.caveV; snap.css = C.cssV; snap.at = new Date().toISOString();
    let out = null;
    const text = {}; text['pub/' + p.n + '.json'] = JSON.stringify(snap) + '\n';
    const res = await repo().commit('공유: 저장', files, { [IDX]: { fallback: BLANK(), text: v => JSON.stringify(v, null, 1) + '\n', mutate: idx => {
        idx = idx && idx.p ? idx : BLANK();
        const was = (idx.p[p.n] && idx.p[p.n].i) || [];
        idx.p[p.n] = { b: p.board, g: d.g, i: imgs };
        out = was.filter(x => imgs.indexOf(x) < 0 && !used(idx, x));
        return idx;
    } } }, null, text);
    if (out && out.length) await drop([], out);   // 이 글에서 빠진 사진 (다른 공유글이 안 쓰면)
    return res[IDX];
}
const used = (idx, path) => Object.keys(idx.p).some(k => (idx.p[k].i || []).indexOf(path) > -1);
// 공유 끄기: 목록에서 빼고 → 사본 · (다른 공유글이 안 쓰는) 사진 지움
async function drop(ns, extra) {
    let gone = [];
    const keep = (idx, list) => Array.from(new Set(list)).filter(x => !used(idx, x));
    if (ns.length) {
        await repo().commit('공유: 저장', {}, { [IDX]: { fallback: BLANK(), text: v => JSON.stringify(v, null, 1) + '\n', mutate: idx => {
            idx = idx && idx.p ? idx : BLANK();
            let g = [].concat(extra || []);
            ns.forEach(n => { g = g.concat((idx.p[n] && idx.p[n].i) || []); delete idx.p[n]; });
            gone = keep(idx, g);   // 다시 시도해도 처음부터 (덧붙지 않게)
            return idx;
        } } }, null, {});
    } else gone = keep(await readIdx(), extra || []);
    const cand = ns.map(n => 'pub/' + n + '.json').concat(gone);
    const live = await Promise.all(cand.map(async f => (await repo().fetchRaw(f).catch(() => null)) ? f : null));   // 없는 파일을 지우면 커밋이 실패해서
    const del = {}; live.filter(Boolean).forEach(f => { del[f] = null; });
    if (Object.keys(del).length) await repo().commit('공유: 저장', del, {}, null, {});
}

// 맞춤: 공유된 글마다 → 이제 공유하면 안 되면 지움 · 바뀌었으면 새로
export async function sync() {
    if (!C || !canWrite()) return;
    if (busy) { again = true; return busy; }
    busy = (async () => {
        try {
            const idx = await readIdx(), posts = C.db().posts, off = [];
            for (const k of Object.keys(idx.p)) {
                const p = posts.find(x => String(x.n) === k);
                if (!shareable(p)) { off.push(k); continue; }
                const d = await draft(p);
                if (d.g !== idx.p[k].g || p.board !== idx.p[k].b) await publish(p, d);
            }
            if (off.length) await drop(off);
        } catch (e) { console.warn('[share] sync', e); }
    })();
    try { await busy; } finally { busy = null; if (again) { again = false; later(); } }
}
function later() { clearTimeout(timer); timer = setTimeout(sync, 2500); }

export function link(p) {
    const root = new URL('./', document.baseURI).href.replace('://xn--oi3b.love/', '://뱅.love/');
    return root + (C.pubPath || '') + '#' + C.slugOf(p);
}
async function toast(t, o) { try { (await import(window.BANG_ENGINE + 'glass-toast.js?v=3')).toast(t, o); } catch (e) { bangAsk.say(t); } }

// 공유 버튼
export async function press(p, btn) {
    if (!shareable(p)) return bangAsk.say('공개글만 공유할 수 있어요');
    const r = await C.needRepo(); if (!r) return;
    if (!canWrite()) return bangAsk.say('잠금을 먼저 풀어 주세요 (방패)');
    if (btn.classList.contains('busy')) return;
    btn.classList.add('busy');
    try {
        const idx = await readIdx(), d = await draft(p), cur = idx.p[p.n];
        if (!cur || cur.g !== d.g || cur.b !== p.board) await publish(p, d);
        const url = link(p);
        let shown = false;
        if (navigator.share && matchMedia('(pointer: coarse)').matches) {
            try { await navigator.share({ title: p.title || '', url }); shown = true; } catch (e) { if (e && e.name === 'AbortError') shown = true; }
        }
        if (!shown) { try { await navigator.clipboard.writeText(url); } catch (e) { await bangAsk.get('공유 링크', url, { raw: 1 }); } }
        toast(shown ? '공유 링크 준비됐어요' : '공유 링크를 복사했어요', { description: url + ' · 사이트 반영까지 1~2분', ms: 8000,
            action: { label: '공유 끄기', onClick: () => unshare(p) } });
    } catch (e) { console.error('[share]', e); bangAsk.say('공유하지 못했어요: ' + (e.message || e)); }
    btn.classList.remove('busy');
}
export async function unshare(p) {
    if (!await bangAsk.yes('「' + (p.title || '') + '」 공유를 끌까요?\n링크로 들어와도 글이 안 보여요 (다시 공유하면 같은 링크가 살아나요)')) return;
    try { await drop([String(p.n)]); toast('공유를 껐어요'); } catch (e) { bangAsk.say('못 했어요: ' + (e.message || e)); }
}

export function boot(ctx) {
    if (ctx) C = ctx;
    if (boot.on) return;
    boot.on = true;
    // 어디서 저장하든 (글쓰기 · 보기 설정 · 꾸미기 · 휴지통 · 카테고리 …) 끝나면 맞춤 · 공유 커밋 자신은 빼고
    window.addEventListener('ghdb-commit', e => { const m = (e.detail && e.detail.message) || ''; if (!/^공유/.test(m)) later(); });
    import(window.BANG_ENGINE + 'undo.js?v=' + ((window.BANG_V || {}).undo || 2)).then(U => { U.skip(/^공유/); U.skip(/^글: 번호/); }).catch(() => {});
    later();
}
