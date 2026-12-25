/* ==========================================================================
   gallery.js — 사진 갤러리 카테고리 (bunny · 카테고리 편집에서 목록 모양 '사진 갤러리 …')
   - 목록(무엇이 어디 있나): bang 저장소 data/gallery/ (잠김)
       index.json            { cats: { <카테고리id>: { n, t, months: { 'YYYY-MM': [보임, 휴지통] } } }, repos: { 'bang-img-1': 바이트 } }
       <카테고리id>/<YYYY-MM>.json   { items: [ 사진 ] }   ← 케덕 백업처럼 달마다 나눠서 (몇 천 장도 가볍게)
   - 사진 파일: 따로 둔 공개 저장소 lovebullets/bang-img-1 (· -2 · -3 … 900MB 차면 다음)
       <폴더>/<무작위>.bin    사진 (원본 그대로 or 보기용) — 늘 통째로 암호화 (메타데이터까지 안 보임)
       <폴더>/t/<무작위>.bin  썸네일 묶음 (한 번 올릴 때 나온 것들을 하나로 · 요청 수 줄이기)
       폴더 = 카테고리마다 무작위 이름 (posts.json boards[].gdir) · 카테고리 이름은 공개 저장소에 안 드러남
   - 지우기: 휴지통 → 30일 뒤 또는 '비우기' 때 진짜로 지우고 사진 저장소 기록을 한 장으로 접음(용량 돌려받음)
   - 사진 하나: { id(내용 해시 12), at(찍은 시각), ds(시각 출처), r(저장소), f(파일), ft(종류), o(1=원본), tp·to·tl·tt(썸네일 묶음·위치·길이·종류),
                 w, h, sz, name, ai(1=AI 정보 있음), ll([위도,경도] 찍은 곳), pl(직접 쓴 장소), gx(1=원본에 위치 없음), fav, tags, memo, del(휴지통에 넣은 시각), add }
   ========================================================================== */
const SP = window.BANG_SITE || {};   // white 처럼 다른 사이트가 불러 쓰면 그 사이트 계정 · 사진 저장소 (usagiarchiving/white-img-1 …)
const OWNER = SP.owner || 'lovebullets', IMG_PRE = SP.imgPre || 'bang-img-', REPO_MAX = 900 * 1024 * 1024;
const GIDX = 'data/gallery/index.json';
const BATCH = 20, PAR = 3, TRASH_DAYS = 30, CACHE = 'bang-gal-1';
const monthPath = (bid, m) => 'data/gallery/' + bid + '/' + m + '.json';
const $ = (s, el) => (el || document).querySelector(s);
const $$ = (s, el) => Array.from((el || document).querySelectorAll(s));
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = n => String(n).padStart(2, '0');
const wait = ms => new Promise(r => setTimeout(r, ms));
const num = n => (n || 0).toLocaleString('ko-KR');
const WEEK = ['일', '월', '화', '수', '목', '금', '토'];
function localISO(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + 'T' + pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds()); }
function hex(n) { return Array.from(crypto.getRandomValues(new Uint8Array(n)), v => pad(v.toString(16))).join(''); }
function tok() { try { return localStorage.getItem(SP.tokenKey || 'bang_gh_token') || ''; } catch (e) { return ''; } }
function lsGet(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : v; } catch (e) { return d; } }
function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
const ICON = {
    cal: '<rect x="4" y="5" width="16" height="15" rx="2.5"/><path d="M4 10h16M9 3v4M15 3v4"/>',
    heart: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
    tag: '<path d="M4 12.5V5a1 1 0 0 1 1-1h7.5l8 8-8.5 8.5z"/><circle cx="8.5" cy="8.5" r="1.3"/>',
    check: '<circle cx="12" cy="12" r="8.5"/><path d="M8.5 12.2l2.4 2.4 4.6-4.8"/>',
    up: '<path d="M12 16V5M7.5 9.5L12 5l4.5 4.5"/><path d="M5 15v3a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-3"/>',
    trash: '<path d="M5 7h14M10 4h4M7 7l1 12.5a1.5 1.5 0 0 0 1.5 1.5h5a1.5 1.5 0 0 0 1.5-1.5L17 7"/>',
    sort: '<path d="M8 5v14M4.5 15.5L8 19l3.5-3.5M16 19V5M12.5 8.5L16 5l3.5 3.5"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    left: '<path d="M15 5l-7 7 7 7"/>', right: '<path d="M9 5l7 7-7 7"/>',
    info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5M12 7.6v.4"/>',
    save: '<path d="M12 4v11M7.5 10.5L12 15l4.5-4.5"/><path d="M5 19h14"/>',
    copy: '<rect x="8.5" y="8.5" width="11" height="11" rx="2"/><path d="M15.5 8.5V6a1.5 1.5 0 0 0-1.5-1.5H6A1.5 1.5 0 0 0 4.5 6v8A1.5 1.5 0 0 0 6 15.5h2.5"/>',
    more: '<circle cx="6" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="18" cy="12" r="1.2"/>',
    bm: '<path d="M7.5 4h9a1 1 0 0 1 1 1v15l-5.5-3.8L6.5 20V5a1 1 0 0 1 1-1z"/>',
    stack: '<rect x="4" y="8" width="12" height="12" rx="2"/><path d="M8 5h10a2 2 0 0 1 2 2v10"/>',
    search: '<circle cx="11" cy="11" r="6"/><path d="M20 20l-4.5-4.5"/>',
    view: '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>',
    pen: '<path d="M5 19l1.2-4.2L15.5 5.5l3 3-9.3 9.3z"/><path d="M13.5 7.5l3 3"/>',
    restore: '<path d="M5 12a7 7 0 1 0 2.1-5"/><path d="M5 4.5V8h3.5"/>',
    move: '<path d="M4 7.5h11M11.5 4L15 7.5 11.5 11"/><path d="M20 16.5H9M12.5 13L9 16.5l3.5 3.5"/>',
    dup: '<rect x="3.5" y="7.5" width="11" height="13" rx="2"/><path d="M8.5 4.5h10a2 2 0 0 1 2 2v10"/><path d="M6.5 14h5"/>',
    pin: '<path d="M12 21s-6.5-5.8-6.5-11a6.5 6.5 0 0 1 13 0c0 5.2-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>',
    doc: '<path d="M7 3.5h7l4 4V19a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 6 19V5a1.5 1.5 0 0 1 1-1.5z"/><path d="M9 12h6M9 15.5h6"/>'
};
const ic = (k, cls) => '<svg class="gl-i' + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' + ICON[k] + '</svg>';

/* ---------------- 저장소 ---------------- */
const bang = () => window.ghdb.repo();
const IMGR = {};
function imgRepo(name) {
    return IMGR[name] || (IMGR[name] = window.ghdb.makeRepo({
        name, owner: OWNER, label: '사진 저장소(' + name + ')', token: tok,
        sealBytes: (p, b) => b,   // 여기 오기 전에 이미 잠금 (아래 seal)
        denyMsg: '이 토큰엔 사진 저장소(' + name + ') 쓰기 권한이 없어요. GitHub 토큰 설정에서 ' + name + ' 에 Contents 읽기/쓰기를 넣어 주세요.'
    }));
}
function unlocked() { return !!(window.vault && window.vault.enabled() && window.vault.unlocked()); }
// 사진은 무조건 암호화해서만 올림 (잠금이 안 풀려 있으면 아예 안 올림)
async function seal(bytes) {
    if (!unlocked()) throw new Error('잠금이 풀린 상태에서만 올릴 수 있어요 (암호화 없이는 안 올려요)');
    const out = await window.vault.sealBytes('data/gallery.bin', bytes);
    if (!window.vault.isSealed(out)) throw new Error('암호화가 안 돼서 멈췄어요');
    return out;
}
const unseal = b => window.vault.open(b);

// 동시에 몇 개만 (휴대폰 · GitHub 배려)
function limiter(n) {
    let run = 0; const q = [];
    const next = () => { if (run >= n || !q.length) return; run++; const [fn, ok, no] = q.shift(); fn().then(ok, no).finally(() => { run--; next(); }); };
    return fn => new Promise((ok, no) => { q.push([fn, ok, no]); next(); });
}
const netLim = limiter(6);

// 잠긴 파일 바이트: 기기 보관함(잠긴 그대로) → 원본 주소 → (토큰 있으면) API · 방금 올린 건 몇 번 기다렸다 다시
async function fetchSealed(repo, path, noKeep) {
    const url = 'https://raw.githubusercontent.com/' + OWNER + '/' + repo + '/main/' + path;
    let box = null;
    try { box = await caches.open(CACHE); const hit = await box.match(url); if (hit) return new Uint8Array(await hit.arrayBuffer()); } catch (e) {}
    for (const w of [0, 2500, 6000, 12000]) {
        if (w) await wait(w);
        let b = null;
        try { const r = await fetch(url, { cache: w ? 'no-store' : 'default' }); if (r.ok) b = new Uint8Array(await r.arrayBuffer()); } catch (e) {}
        if (!b && tok()) { try { b = await imgRepo(repo).fetchRaw(path); } catch (e) {} }
        if (b && window.vault.isSealed(b)) {
            if (box && !noKeep) box.put(url, new Response(b)).catch(() => {});   // 잠긴 그대로만 기기에 둠
            return b;
        }
    }
    throw new Error('사진을 못 받았어요');
}

/* ---------------- 목록 읽고 쓰기 ---------------- */
let IDX = null;
export async function loadIndex() {
    IDX = await bang().readJSON(GIDX, { cats: {}, repos: {} });
    IDX.cats = IDX.cats || {}; IDX.repos = IDX.repos || {};
    return IDX;
}
function announce() { window.dispatchEvent(new CustomEvent('bang-gallery', { detail: IDX })); }
// 달 파일 고치기 · 여러 카테고리 · 여러 달을 커밋 하나로 + 색인(장수) 같이
// ops = [{ bid, m, fn(items) → items }] · repoBytes = { 저장소: 더할 바이트 }
let WQ = Promise.resolve();
function saveMonths(msg, ops, repoBytes) {
    const job = WQ.then(async () => {
        const json = {}, counts = {};
        const byPath = {};
        ops.forEach(op => { const p = monthPath(op.bid, op.m); (byPath[p] = byPath[p] || { bid: op.bid, m: op.m, fns: [] }).fns.push(op.fn); });
        Object.keys(byPath).forEach(p => {
            const x = byPath[p];
            json[p] = { fallback: { items: [] }, mutate(cur) {
                let items = (cur && cur.items) || [];
                x.fns.forEach(fn => { items = fn(items) || items; });
                const ids = new Set(); items = items.filter(i => !ids.has(i.id) && ids.add(i.id));   // 같은 사진 두 번은 절대 없게
                items.sort((a, b) => a.at < b.at ? -1 : a.at > b.at ? 1 : 0);
                counts[x.bid + '|' + x.m] = [items.filter(i => !i.del).length, items.filter(i => i.del).length];
                return { items };
            } };
        });
        json[GIDX] = { fallback: { cats: {}, repos: {} }, mutate(cur) {
            cur = cur || {}; cur.cats = cur.cats || {}; cur.repos = cur.repos || {};
            Object.keys(counts).forEach(k => {
                const [bid, m] = k.split('|'), c = cur.cats[bid] = cur.cats[bid] || { months: {} };
                c.months = c.months || {};
                if (counts[k][0] + counts[k][1]) c.months[m] = counts[k]; else delete c.months[m];
                c.n = 0; c.t = 0; Object.values(c.months).forEach(v => { c.n += v[0]; c.t += v[1]; });
            });
            Object.keys(repoBytes || {}).forEach(r => { cur.repos[r] = Math.max(0, (cur.repos[r] || 0) + repoBytes[r]); });
            return cur;
        } };
        const res = await bang().commit('갤러리: 저장', {}, json, onWaitGlobal);
        IDX = res[GIDX]; announce();
        return res;
    });
    WQ = job.catch(() => {});
    return job;
}
let onWaitGlobal = null;

/* ---------------- 상태 ---------------- */
let ROOT = null, CTX = null, B = null;
let ITEMS = [], BYID = {};
const S = { trash: false, fav: false, tag: null, sel: new Set(), selecting: false, cal: true, tags: false, q: '', view: 'all', mon: null };
let ALB = {};   // 사진첩 id → 사진들 (대표 먼저) · 지금 보이는 것 기준
const VIEWS = { fold: '접기', all: '전체', day: '일별', month: '월별', malb: '월별 앨범' };
const albN = it => (it.al && ALB[it.al] ? ALB[it.al].length : 1);
const hay = i => ((i.title || '') + ' ' + (i.memo || '') + ' ' + (i.tags || []).map(t => '#' + t).join(' ') + ' ' + i.at.slice(0, 10) + ' ' + i.at.slice(0, 10).replace(/-/g, '.') + ' ' + (i.name || '')).toLowerCase();
const LOCALT = {}, LOCALF = {};   // 방금 올린 것: 이 기기 파일로 바로 보임
const THUMB = {}, PACK = {}, FULL = {};
const KIND = () => (B.style === 'ph-cap' ? 'cap' : B.style === 'ph-wall' ? 'wall' : B.style === 'ph-trip' ? 'trip' : 'grid');
// 여행 지도 양식 (trip.js · 그 카테고리 열 때만 불러옴): 지도 · 날짜별 · 장소별
let TR = null;
const tripOn = () => !!(TR && KIND() === 'trip' && !S.trash);
const viewsOf = () => (KIND() === 'trip' ? Object.assign({}, TR.VIEWS, { day: VIEWS.day, month: VIEWS.month, malb: VIEWS.malb }) : VIEWS);
const styleTag = x => (x.style === 'ph-cap' ? '캡처' : x.style === 'ph-wall' ? '벽돌' : x.style === 'ph-trip' ? '여행' : '격자');
const keepOrig = b => b.orig !== false && (b.orig || b.style !== 'ph-cap');
const live = () => ITEMS.filter(i => S.trash ? i.del : !i.del);

export async function mount(root, ctx) {
    if (DIRTY.size && B) { clearTimeout(flushT); flush(); }   // 다른 카테고리로 넘어가기 전에 아직 안 올린 고침부터
    if (TR) TR.close();
    ROOT = root; CTX = ctx; B = ctx.board;
    if (KIND() === 'trip') { TR = await import(new URL('./trip.js?v=2', import.meta.url).href); if (!ctx.alive()) return; }
    S.trash = false; S.fav = false; S.tag = null; S.sel.clear(); S.selecting = false; S.q = ''; S.mon = null; S.search = false;
    S.view = lsGet('gl-v-' + B.id, B.style === 'ph-cap' ? 'fold' : KIND() === 'trip' ? 'trip' : 'all'); if (!viewsOf()[S.view]) S.view = KIND() === 'trip' ? 'trip' : 'all';
    S.openM = null; S.openD = new Set(); S.calSel = null;
    S.order = lsGet('gl-order-' + B.id, 'desc');
    S.cal = lsGet('gl-cal', '1') === '1';
    if (!IDX) await loadIndex();
    const months = Object.keys(((IDX.cats || {})[B.id] || {}).months || {}).sort();
    root.innerHTML = '<div class="gl-loading">사진 목록 불러오는 중… (' + months.length + '달)</div>';
    const got = await Promise.all(months.map(m => netLim(() => bang().readJSON(monthPath(B.id, m), { items: [] }))));
    if (!ctx.alive()) return;
    ITEMS = []; BYID = {};
    got.forEach(x => (x.items || []).forEach(it => { ITEMS.push(it); BYID[it.id] = it; }));
    // 방금 올리는 중인 것 (다른 화면 갔다 와도)
    if (UP && UP.bid === B.id) UP.added.forEach(it => { if (!BYID[it.id]) { ITEMS.push(it); BYID[it.id] = it; } });
    const cur = ITEMS.filter(i => !i.del).map(i => i.at).sort();
    const last = cur[cur.length - 1];
    S.calY = new Date().getFullYear(); S.calM = new Date().getMonth() + 1;   // 처음엔 오늘 달 (last: 안 씀)
    void last; S.info = new Set(); S.bm = false;
    if (KIND() === 'trip') {
        await TR.open({ root, board: B, S, feed, ic, esc, num, WEEK, cell, sheet, closeSheet, toast, showView, thumbOf, fullUrl, patch, flush, draw, refreshSel, gpsOf, tok, ls: lsGet, lsSet,
            alive: ctx.alive, repo: bang, items: () => ITEMS, byId: () => BYID, reset: () => { if (ctx.alive() && $('#gl-feed', ROOT)) { const y = window.scrollY; feed.reset(); headMeta(); window.scrollTo(0, y); } }, done: redraw,
            bytes: it => (LOCALF[it.id] ? fullBytes(it) : fetchSealed(it.r, it.f, true).then(unseal)) });   // 위치만 읽을 땐 기기에 안 쌓음
        if (!ctx.alive()) return;
    }
    draw();
    lsSet('gl-last', B.id);
    autoPurge();
    if (ctx.up) { try { history.replaceState(null, '', location.pathname + location.search + '#' + B.id); } catch (e) {} startPick(); }
}

/* ---------------- 그리기 ---------------- */
function postsN() { return ((CTX && CTX.db().posts) || []).filter(p => p.board === B.id && (p.file || p.cave)).length; }
function counts() { const t = ITEMS.filter(i => i.del).length; return { n: ITEMS.length - t, t }; }
function filtered() {
    let a = live();
    if (S.fav) a = a.filter(i => i.fav);
    if (S.bm) a = a.filter(i => i.bm);
    if (S.tag) a = a.filter(i => (i.tags || []).includes(S.tag));
    if (S.q) { const q2 = S.q.replace(/\s+/g, ''); a = a.filter(i => hay(i).includes(S.q) || (q2 && (OCR.txt[i.id] || '').includes(q2))); }   // 사진 속 글자도
    if (S.view === 'malb' && S.mon) a = a.filter(i => i.at.slice(0, 7) === S.mon);
    a.sort((x, y) => (x.at < y.at ? -1 : x.at > y.at ? 1 : 0) * (S.order === 'asc' ? 1 : -1));
    // 사진첩: 한 칸 (대표 사진) · 누르면 그 안 사진들 (여행 날짜별 · 장소별은 낱장 그대로 시간 · 장소로 묶음)
    ALB = {};
    if (tripOn() && TR.isGroup()) return a;
    a.forEach(i => { if (i.al) (ALB[i.al] = ALB[i.al] || []).push(i); });
    Object.keys(ALB).forEach(k => ALB[k].sort((x, y) => (y.ac ? 1 : 0) - (x.ac ? 1 : 0) || (x.at < y.at ? -1 : x.at > y.at ? 1 : 0)));
    return a.filter(i => !i.al || ALB[i.al][0] === i);
}
function draw() {
    const c = counts(), kind = KIND(), all = ITEMS.filter(i => !i.del).map(i => i.at).sort();
    const range = all.length ? all[0].slice(0, 10).replace(/-/g, '. ') + ' – ' + all[all.length - 1].slice(0, 10).replace(/-/g, '. ') : '';
    const tb = (k, act, label, on, extra) => '<button type="button" class="gl-tb' + (on ? ' on' : '') + '" data-a="' + act + '" title="' + label + '" aria-label="' + label + '">' + ic(k) + (extra || '') + '</button>';
    ROOT.innerHTML =
        '<section class="gl gl--' + kind + '">' +
          '<header class="gl-head">' +
            '<div class="gl-kicker">' + (kind === 'cap' ? 'DAILY CAPTURE' : kind === 'trip' ? 'TRAVEL' : 'GALLERY') + '</div>' +
            '<h2 class="gl-title">' + esc(B.name) + '</h2>' +
            '<div class="gl-meta"><b class="gl-count">' + num(c.n) + '</b>장' + (range ? '<span class="gl-dot">·</span><span>' + range + '</span>' : '') +
              (keepOrig(B) ? '<span class="gl-dot">·</span><span class="gl-badge">원본 보관</span>' : '') + (kind === 'trip' ? '<span class="gl-dot">·</span><span id="tv-meta"></span>' : '') + '</div>' +
          '</header>' +
          '<div class="gl-up" id="gl-up" hidden></div>' +
          (postsN() ? '<a class="gl-swap" href="#' + esc(B.id) + '/@posts">' + ic('doc') + '이 카테고리의 글 ' + num(postsN()) + '개 보기</a>' : '') +
          (tripOn() ? TR.head() : '') +
          '<nav class="gl-bar">' +
            (kind === 'cap' ? tb('cal', 'cal', '달력', S.cal) : '') +
            tb('view', 'view', '보기 방식 · ' + viewsOf()[S.view], false) + tb('search', 'search', '찾기', S.search || S.q) +
            tb('heart', 'fav', '하트만', S.fav) + tb('bm', 'bmf', '북마크만', S.bm) + tb('tag', 'tags', '태그', S.tags || S.tag) + tb('sort', 'order', S.order === 'asc' ? '오래된 순 (달)' : '최신 순 (달)', S.order === 'asc') +
            '<span class="gl-sp"></span>' +
            tb('dup', 'dups', '중복 정리', false) + tb('check', 'select', '여러 장 고르기', S.selecting) + tb('trash', 'trash', '휴지통', S.trash, c.t ? '<i class="gl-tbn">' + num(c.t) + '</i>' : '') +
            '<button type="button" class="gl-upbtn" data-a="upload" title="올리기" aria-label="올리기">' + ic('up') + '</button>' +
            '<div class="gl-vmenu" hidden>' + Object.keys(viewsOf()).map(k => '<button type="button" data-a="vset" data-v="' + k + '"' + (k === S.view ? ' class="on"' : '') + '>' + viewsOf()[k] + '</button>').join('') + (tripOn() ? TR.gapMenu() : '') + '</div>' +
          '</nav>' +
          '<div class="gl-search"' + (S.search || S.q ? '' : ' hidden') + '>' + ic('search') + '<input id="gl-q" type="search" placeholder="제목 · 글 · #태그 · 날짜 (2025.03) · 사진 속 글자" autocomplete="off" value="' + esc(S.q) + '"><span class="gl-qn"></span><span class="gl-ocr" hidden></span></div>' +
          (kind === 'cap' && S.cal && !S.trash ? '<div class="gl-cal" id="gl-cal"></div>' : '') +
          '<div class="gl-tags" id="gl-tags"' + (S.tags || S.tag ? '' : ' hidden') + '></div>' +
          (S.trash ? '<div class="gl-trashnote">휴지통 · ' + TRASH_DAYS + '일 지나면 저절로 지워져요 (그때 사진 저장소 용량도 돌아와요)' +
              (c.t ? '<button type="button" data-a="purge">지금 비우기</button>' : '') + '</div>' : '') +
          (S.fav || S.bm || S.tag ? '<div class="gl-filter">' + (S.fav ? '♡ 하트' : '') + (S.bm ? ' 북마크' : '') + (S.tag ? ' #' + esc(S.tag) : '') + ' · ' + num(filtered().length) + '장<button type="button" data-a="clear">' + ic('x') + '</button></div>' : '') +
          '<div class="gl-feed" id="gl-feed"></div>' +
          '<div class="gl-more" id="gl-more"></div>' +
        '</section>';
    ROOT.onclick = onClick;
    const q = $('#gl-q', ROOT); let qT = null;
    if (q) q.oninput = () => { clearTimeout(qT); qT = setTimeout(() => { S.q = q.value.trim().toLowerCase(); feed.reset(); ocrKick(); }, 200); };
    if ($('#gl-cal', ROOT)) drawCal();
    drawTags();
    feed.reset();
    if (tripOn()) { TR.attach(); headMeta(); }
    drawSelBar();
    drawUp();
    ocrNote(); if (S.search || S.q) ocrKick();
}

function headMeta() { const el = $('#tv-meta', ROOT); if (el && TR) { el.textContent = TR.headText(); el.previousElementSibling.hidden = !el.textContent; } }

/* 달력: 동그라미 · 찍은 날은 옅은 민트 (많을수록 진하게) · 누르면 그 날로 */
const MON_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const WEEK_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
function drawCal() {
    const el = $('#gl-cal', ROOT); if (!el) return;
    const y = S.calY, m = S.calM, ym = y + '-' + pad(m);
    const per = {}; live().forEach(i => { const d = i.at.slice(0, 10); per[d] = (per[d] || 0) + 1; });
    const first = new Date(y, m - 1, 1).getDay(), days = new Date(y, m, 0).getDate();
    const today = localISO(new Date()).slice(0, 10);
    let cells = '', mn = 0;
    for (let i = 0; i < first; i++) cells += '<span class="gl-cd x"></span>';
    for (let d = 1; d <= days; d++) {
        const k = ym + '-' + pad(d), n = per[k] || 0, lv = n >= 10 ? 3 : n >= 4 ? 2 : n ? 1 : 0; mn += n;
        const cls = 'gl-cd' + (lv ? ' l' + lv : '') + (k === today ? ' today' : '') + (k === S.calSel ? ' on' : '');
        cells += n ? '<button type="button" class="' + cls + '" data-a="day" data-d="' + k + '" title="' + n + '장">' + d + '</button>' : '<span class="' + cls + '">' + d + '</span>';
    }
    for (let i = (7 - (first + days) % 7) % 7; i > 0; i--) cells += '<span class="gl-cd x"></span>';
    let arch = '';
    if (S.view !== 'fold') {   // 보관함: 해마다 달별 장수 (접기 보기에선 아래 목록이 그 역할)
        const mons = {}; live().forEach(i => { const k = i.at.slice(0, 7); mons[k] = (mons[k] || 0) + 1; });
        const years = {}; Object.keys(mons).forEach(k => { (years[k.slice(0, 4)] = years[k.slice(0, 4)] || []).push(k); });
        arch = Object.keys(years).sort().reverse().map(yy => '<div class="gl-arch-y"><b>' + yy + '</b>' + years[yy].sort().map(k =>
            '<button type="button" data-a="mon" data-m="' + k + '"' + (k === ym ? ' class="on"' : '') + '>' + (+k.slice(5)) + '월<i>' + num(mons[k]) + '</i></button>').join('') + '</div>').join('');
    }
    el.classList.toggle('solo', !arch);
    el.innerHTML =
        '<div class="gl-cal-box">' +
          '<div class="gl-cal-top"><button type="button" class="gl-cal-ym" data-a="mon" data-m="' + ym + '">' + MON_EN[m - 1] + ', ' + y + (mn ? '<i>' + num(mn) + '</i>' : '') + '</button>' +
            '<span class="gl-cal-nav"><button type="button" data-a="cm" data-v="-1" aria-label="지난달">' + ic('left') + '</button><button type="button" data-a="cm" data-v="1" aria-label="다음달">' + ic('right') + '</button></span></div>' +
          '<div class="gl-cal-wd">' + WEEK_EN.map(w => '<span>' + w + '</span>').join('') + '</div>' +
          '<div class="gl-cal-grid">' + cells + '</div>' +
        '</div>' +
        (arch ? '<div class="gl-arch">' + arch + '</div>' : '');
}
function drawTags() {
    const el = $('#gl-tags', ROOT); if (!el) return;
    const cnt = {}; live().forEach(i => (i.tags || []).forEach(t => { cnt[t] = (cnt[t] || 0) + 1; }));
    const keys = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a] || a.localeCompare(b));
    el.innerHTML = keys.length ? keys.map(t => '<button type="button" class="gl-chip' + (S.tag === t ? ' on' : '') + '" data-a="tag" data-t="' + esc(t) + '">#' + esc(t) + '<i>' + cnt[t] + '</i></button>').join('')
        : '<span class="gl-empty-s">아직 태그가 없어요 · 고르기(✓) → 태그 로 여러 장에 한 번에 달 수 있어요</span>';
}

/* 피드: 많은 사진을 조금씩 (스크롤하면 이어서) · 썸네일은 화면에 보일 때만 */
const feed = {
    list: [], at: 0, io: null, more: null,
    reset() {
        this.list = filtered(); this.at = 0; this.lastDay = '';
        if (tripOn()) this.list = TR.take(this.list);
        const f = $('#gl-feed', ROOT); f.innerHTML = '';
        const total = this.list.reduce((s, x) => s + albN(x), 0);
        const qn = $('.gl-qn', ROOT); if (qn) qn.textContent = S.q ? num(total) + '장' : '';
        this.per = {};
        this.list.forEach(x => { const n = albN(x); [x.at.slice(0, 10), x.at.slice(0, 7)].forEach(k => { this.per[k] = (this.per[k] || 0) + n; }); });
        if (S.view === 'malb' && S.mon) f.innerHTML = '<button type="button" class="gl-mback" data-a="mback">' + ic('left') + '<b>' + (+S.mon.slice(5)) + '월</b><span>' + S.mon.slice(0, 4) + '</span><i>' + num(total) + '장</i></button>';
        if (!this.list.length) {
            f.innerHTML = '<div class="gl-empty">' + (S.trash ? '휴지통이 비어 있어요' : S.q && OCR.run ? '아직 맞는 사진이 없어요 · 사진 속 글자 읽는 중이라 더 나올 수 있어요' : S.fav || S.bm || S.tag || S.q ? '맞는 사진이 없어요' :
                '아직 사진이 없어요<br><button type="button" class="gl-upbtn" data-a="upload">' + ic('up') + '<span>사진 올리기</span></button><small>' +
                (KIND() === 'cap' ? '찍은(캡처한) 날짜 · 시간 순서로 저절로 정리돼요 · 몇 천 장도 한 번에 골라도 돼요' : KIND() === 'trip' ? '사진 속 시각 · 위치로 날짜별 · 장소별 · 지도에 저절로 정리돼요 · 원본 그대로 암호화해서 보관해요' : '원본 그대로(메타데이터 · AI 정보 포함) 암호화해서 보관해요') + '</small>') + '</div>';
            return;
        }
        if (this.io) this.io.disconnect();
        this.io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { this.io.unobserve(e.target); if (e.target.classList.contains('tv-cv')) TR.loadCover(e.target); else loadThumb(e.target); } }), { rootMargin: '600px 0px' });
        if (this.more) this.more.disconnect();
        this.more = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) this.step(); }, { rootMargin: '1200px 0px' });
        this.more.observe($('#gl-more', ROOT));
        if (tripOn() && TR.isGroup()) { this.at = this.list.length; return TR.feed(f); }
        if (S.view === 'malb' && !S.mon) return this.albums();
        if (S.view === 'fold') return this.fold();
        this.step();
    },
    // 접기 (데일리 캡처): 달 목록 → 누르면 그 달 하트 사진 + 날짜 목록 → 날짜 누르면 그 날 캡처가 한 줄씩 쭉 (케덕 백업처럼)
    fold() {
        const f = $('#gl-feed', ROOT), mons = {};
        this.idx = {}; this.list.forEach((x, i) => { this.idx[x.id] = i; });
        this.list.forEach(x => { const m = x.at.slice(0, 7), d = x.at.slice(0, 10); const M = mons[m] = mons[m] || { n: 0, days: {}, fav: [] }; M.n += albN(x); (M.days[d] = M.days[d] || []).push(x); if (x.fav) M.fav.push(x); });
        this.mons = mons;
        const mk = Object.keys(mons).sort(); if (S.order !== 'asc') mk.reverse();
        if (!S.openM) S.openM = new Set(mk.slice(0, 1));
        this.at = this.list.length;
        f.innerHTML = '<div class="gl-fold">' + mk.map(m => this.monHtml(m)).join('') + '</div>';
        this.watch();
    },
    watch() { $$('.gl-c:not([data-o])', $('#gl-feed', ROOT)).forEach(el => { el.dataset.o = 1; this.io.observe(el); }); },
    monHtml(m) {
        const M = this.mons[m], open = S.openM.has(m);
        M.fav = [].concat(...Object.values(M.days)).filter(x => x.fav);   // 하트는 바로바로
        return '<section class="gl-fm' + (open ? ' open' : '') + '" id="gl-m-' + m + '"><div class="gl-fh" data-a="fm" data-m="' + m + '" role="button">' + ic('right', 'gl-car') + '<b>' + m.slice(0, 4) + '년 ' + (+m.slice(5)) + '월</b><i>' + num(M.n) + '</i>' +
            (M.fav.length ? '<span class="gl-fhv">' + ic('heart') + num(M.fav.length) + '</span>' : '') + '</div>' + (open ? this.monBody(m) : '') + '</section>';
    },
    monBody(m) {
        const M = this.mons[m], dk = Object.keys(M.days).sort(); M.fav = [].concat(...Object.values(M.days)).filter(x => x.fav);   // 날짜는 늘 1, 2, 3 … (최신/오래된 순은 달만)
        return '<div class="gl-fb">' + dk.map(d => this.dayHtml(d, M.days[d])).join('') + '</div>';
    },
    dayHtml(d, xs) {
        const open = S.openD.has(d), dt = new Date(d + 'T12:00:00'), n = xs.reduce((a, x) => a + albN(x), 0);
        return '<div class="gl-fd' + (open ? ' open' : '') + '" id="gl-d-' + d + '"><div class="gl-fdh" data-a="fd" data-d="' + d + '" role="button">' + ic('right', 'gl-car') + '<b>' + (+d.slice(5, 7)) + '. ' + (+d.slice(8)) + '.</b><span>' + WEEK[dt.getDay()] + '</span><i>' + num(n) + '</i>' +
            '<button type="button" class="gl-dsel" data-a="dsel" data-d="' + d + '">' + (S.selecting ? '이 날 전부' : '') + '</button></div>' +
            (open ? '<div class="gl-lines">' + byTime(xs).map(lineHtml).join('') + '</div>'
                  : xs.some(x => x.fav) ? '<div class="gl-lines gl-favs">' + byTime(xs.filter(x => x.fav)).map(lineHtml).join('') + '</div>' : '') + '</div>';   // 접혀 있어도 하트한 건 보임
    },
    swapM(m) { const el = document.getElementById('gl-m-' + m); if (el && this.mons[m]) { el.outerHTML = this.monHtml(m); this.watch(); } },
    swapD(d) { const el = document.getElementById('gl-d-' + d), M = this.mons && this.mons[d.slice(0, 7)]; if (el && M && M.days[d]) { el.outerHTML = this.dayHtml(d, M.days[d]); this.watch(); } },
    // 월별 앨범: 달마다 한 장 (하트 사진이 있으면 그걸, 없으면 그 달 맨 앞)
    albums() {
        const f = $('#gl-feed', ROOT), mons = {}, order = [];
        this.list.forEach(it => { const k = it.at.slice(0, 7); let a = mons[k]; if (!a) { a = mons[k] = { k, cover: it, n: 0 }; order.push(k); } a.n += albN(it); if (it.fav && !a.cover.fav) a.cover = it; });
        this.at = this.list.length;
        f.innerHTML = '<div class="gl-albs">' + order.map(k => { const a = mons[k]; return '<button type="button" class="gl-alc" data-a="mopen" data-m="' + k + '" data-id="' + a.cover.id + '"><img alt="" draggable="false"><span class="gl-alc-t"><b>' + (+k.slice(5)) + '월</b><span>' + k.slice(0, 4) + '</span><i>' + num(a.n) + '</i></span></button>'; }).join('') + '</div>';
        $$('.gl-alc', f).forEach(el => this.io.observe(el));
    },
    step(upto) {
        const f = $('#gl-feed', ROOT); if (!f) return;
        const end = Math.min(this.list.length, upto != null ? Math.max(upto + 1, this.at + 120) : this.at + 120);
        if (this.at >= end) return;
        const kind = KIND(); let html = '';
        let grid = f.lastElementChild && f.lastElementChild.classList.contains('gl-grid') ? f.lastElementChild : null;
        const flush = () => { if (!html) return; if (!grid) { grid = document.createElement('div'); grid.className = 'gl-grid'; f.appendChild(grid); } grid.insertAdjacentHTML('beforeend', html); html = ''; };
        for (let i = this.at; i < end; i++) {
            const it = this.list[i], d = it.at.slice(0, 10), mk = it.at.slice(0, 7);
            if (S.view === 'month' && mk !== this.lastDay) {
                flush(); grid = null;
                f.insertAdjacentHTML('beforeend', '<div class="gl-dayh gl-monh" id="gl-m-' + mk + '"><time>' + mk.slice(0, 4) + '. ' + mk.slice(5) + '.</time><span class="gl-dn">' + num(this.per[mk] || 0) + '장</span></div>');
                this.lastDay = mk;
            }
            if (S.view === 'day' && d !== this.lastDay) {
                flush(); grid = null;
                const n = this.per[d] || 0, dt = new Date(d + 'T12:00:00');
                f.insertAdjacentHTML('beforeend', '<div class="gl-dayh" id="gl-d-' + d + '"><time>' + d.replace(/-/g, '. ') + '.</time><span class="gl-wd">' + WEEK[dt.getDay()] + '요일</span><span class="gl-dn">' + n + '장</span>' +
                    '<button type="button" class="gl-dsel" data-a="dsel" data-d="' + d + '">' + (S.selecting ? '이 날 전부' : '') + '</button></div>');
                this.lastDay = d;
            }
            html += cell(it, i);
        }
        flush();
        $$('.gl-c:not([data-o])', f).forEach(el => { el.dataset.o = 1; this.io.observe(el); });
        this.at = end;
    }
};
const byTime = xs => xs.slice().sort((x, y) => x.at < y.at ? -1 : x.at > y.at ? 1 : 0);   // 한 날 안은 늘 시간 순 (위 → 아래로 읽기)
const hz = it => '<i class="gl-hz' + (it.fav ? ' on' : '') + '" aria-label="하트">' + ic('heart') + '</i>';   // 오른쪽 위 모서리 = 하트
// 캡처 두 번 톡: 사진 아래 작은 정보 줄 (케덕 백업 턴 정보처럼) · 없는 건 아예 안 보임
function infoHtml(it) {
    const d = new Date(it.at);
    return '<div class="gl-li" data-for="' + it.id + '">' +
        '<button type="button" class="gl-lb' + (it.bm ? ' on' : '') + '" data-i="bm" aria-label="북마크" title="북마크">' + ic('bm') + '</button>' +
        (it.o && it.ai ? '<button type="button" class="gl-lb" data-i="ai" aria-label="사진 정보" title="사진 정보">' + ic('info') + '</button>' : '') +
        (it.title ? '<span class="gl-lx gl-lt" data-i="title">' + esc(it.title) + '</span>' : '') +
        (it.memo ? '<span class="gl-lx gl-lm" data-i="memo">' + esc(it.memo) + '</span>' : '') +
        '<span class="gl-lx gl-ld" data-i="date">' + it.at.slice(2, 10).replace(/-/g, '.') + ' ' + WEEK[d.getDay()] + ' ' + it.at.slice(11, 16) + '</span>' +
        '<span class="gl-ltg">' + (it.tags || []).map(t => '<b data-i="tagf" data-t="' + esc(t) + '">#' + esc(t) + '</b>').join('') +
          '<input data-i="tagin" placeholder="#" enterkeyhint="done" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="태그 넣기 (쉼표 · 엔터 · 띄어쓰기로 나눔)"></span>' +
        '<span class="gl-lr">' +
        '<button type="button" class="gl-lb" data-i="edit" aria-label="수정" title="수정">' + ic('pen') + '</button>' +
        '<button type="button" class="gl-lb" data-i="copy" aria-label="복사" title="복사">' + ic('copy') + '</button>' +
        '<button type="button" class="gl-lb" data-i="del" aria-label="휴지통" title="휴지통">' + ic('trash') + '</button></span></div>';
}
function toggleInfo(id) {
    const on = !S.info.has(id); if (on) S.info.add(id); else S.info.delete(id);
    $$('.gl-ln[data-id="' + id + '"]', ROOT).forEach(c => { const n = c.nextElementSibling; if (n && n.classList.contains('gl-li')) n.remove(); if (on) c.insertAdjacentHTML('afterend', infoHtml(BYID[id])); });
}
function reInfo(id, focusTag) {
    $$('.gl-li[data-for="' + id + '"]', ROOT).forEach(n => { n.outerHTML = infoHtml(BYID[id]); });
    if (focusTag) { const i = $('.gl-li[data-for="' + id + '"] input[data-i="tagin"]', ROOT); if (i) i.focus(); }
}
function addTags(id, raw) {
    const g = parseTags(raw); if (!g.length) return false;
    patch([id], it => { it.tags = (it.tags || []).concat(g.filter(t => !(it.tags || []).includes(t))); });
    drawTags(); return true;
}
async function infoAct(li, e) {
    const b = e.target.closest('[data-i]'); if (!b) return;
    const id = li.dataset.for, it = BYID[id], k = b.dataset.i; if (!it) return;
    if (k === 'tagin') return;
    if (k === 'bm') { setBm([id], !it.bm); return reInfo(id); }
    if (k === 'ai') { const c = $('.gl-ln[data-id="' + id + '"]', ROOT); openView(+c.dataset.i, c); return setTimeout(() => inspect(it), 350); }
    if (k === 'edit') return editSheet([id]);
    if (k === 'copy') return copyImg(it);
    if (k === 'tagf') { S.tag = b.dataset.t; S.tags = true; return draw(); }
    if (k === 'del') {
        patch([id], y => { y.del = localISO(new Date()); }); S.info.delete(id);
        $$('.gl-ln[data-id="' + id + '"], .gl-li[data-for="' + id + '"]', ROOT).forEach(x => x.classList.add('gone'));
        toast('휴지통으로 옮겼어요 · 휴지통에서 되살릴 수 있어요');
        return setTimeout(redraw, 320);
    }
    if (k === 'title' || k === 'memo') {
        const inp = document.createElement(k === 'memo' ? 'textarea' : 'input'); inp.className = 'gl-lin'; inp.value = it[k] || ''; if (k === 'memo') inp.rows = 2;
        b.replaceWith(inp); inp.focus();
        const done = () => { const v = inp.value.trim(); if (v !== (it[k] || '')) patch([id], y => { if (v) y[k] = v; else delete y[k]; }); reInfo(id); };
        inp.addEventListener('blur', done, { once: true });
        inp.addEventListener('keydown', ev => { if (ev.key === 'Enter' && !ev.shiftKey && !ev.isComposing) { ev.preventDefault(); inp.blur(); } if (ev.key === 'Escape') { inp.value = it[k] || ''; inp.blur(); } });
        return;
    }
    if (k === 'date') {
        const inp = document.createElement('input'); inp.type = 'datetime-local'; inp.step = 1; inp.className = 'gl-lin'; inp.value = it.at.slice(0, 19);
        b.replaceWith(inp); inp.focus(); try { inp.showPicker && inp.showPicker(); } catch (er) {}
        let busy = false;
        const done = async () => {
            if (busy) return; busy = true;
            const v = inp.value; const at = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(v) ? (v.length === 16 ? v + ':00' : v.slice(0, 19)) : it.at;
            if (at === it.at) return reInfo(id);
            try { await restructure([id], y => { y.at = at; y.ds = 'manual'; }); toast('날짜를 바꿨어요'); } catch (er) { alert('못 바꿨어요: ' + er.message); }
            redraw();
        };
        inp.addEventListener('blur', done); inp.addEventListener('change', () => { if (!/iP(hone|ad)/.test(navigator.userAgent)) done(); });
        return;
    }
}
// 태그 바로 넣기: 쉼표 · 엔터 · 띄어쓰기로 나눔 · 비었을 때 지우기 = 마지막 태그 빼기
document.addEventListener('keydown', e => {
    const t = e.target; if (!t.matches || !t.matches('.gl-li input[data-i="tagin"]') || e.isComposing) return;
    const id = t.closest('.gl-li').dataset.for;
    if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); if (addTags(id, t.value)) reInfo(id, true); else t.blur(); }
    if (e.key === 'Backspace' && !t.value) { const it = BYID[id]; if (it && (it.tags || []).length) { e.preventDefault(); patch([id], y => { y.tags = y.tags.slice(0, -1); if (!y.tags.length) delete y.tags; }); drawTags(); reInfo(id, true); } }
});
document.addEventListener('input', e => {
    const t = e.target; if (!t.matches || !t.matches('.gl-li input[data-i="tagin"]')) return;
    if (/[,\s]/.test(t.value) && !e.isComposing) { const id = t.closest('.gl-li').dataset.for; if (addTags(id, t.value)) reInfo(id, true); else t.value = ''; }
});
document.addEventListener('focusout', e => {
    const t = e.target; if (!t.matches || !t.matches('.gl-li input[data-i="tagin"]') || !t.value.trim()) return;
    const id = t.closest('.gl-li').dataset.for; if (addTags(id, t.value)) setTimeout(() => reInfo(id), 0);
});
function lineHtml(it) {
    const n = albN(it), r = it.w && it.h ? Math.max(0.15, Math.min(4, it.w / it.h)) : 0.6;
    return '<button type="button" class="gl-c gl-ln' + (S.sel.has(it.id) ? ' sel' : '') + '" data-id="' + it.id + '" data-i="' + feed.idx[it.id] + '" style="aspect-ratio:' + r.toFixed(4) + '"><img alt="" draggable="false">' +
        hz(it) + (n > 1 ? '<i class="gl-alb">' + ic('stack') + '<b>' + n + '</b></i>' : '') + '<i class="gl-ck">' + ic('check') + '</i></button>' + (S.info.has(it.id) ? infoHtml(it) : '');
}
function cell(it, i) {
    const r = it.w && it.h ? it.w / it.h : 0.7;
    const st = KIND() === 'wall' ? ' style="aspect-ratio:' + Math.max(0.3, Math.min(3, r)).toFixed(3) + '"' : '';
    const pos = it.pos != null ? ' style="object-position:50% ' + it.pos + '%"' : '';
    const n = albN(it);
    return '<button type="button" class="gl-c' + (S.sel.has(it.id) ? ' sel' : '') + '" data-id="' + it.id + '" data-i="' + i + '"' + st + (it.title ? ' title="' + esc(it.title) + '"' : '') + '><img alt=""' + pos + ' draggable="false">' +
        hz(it) + (n > 1 ? '<i class="gl-alb">' + ic('stack') + '<b>' + n + '</b></i>' : '') +
        (it.title ? '<span class="gl-ov">' + esc(it.title) + '</span>' : '') + '<i class="gl-ck">' + ic('check') + '</i></button>';
}
async function loadThumb(el) {
    const it = BYID[el.dataset.id]; if (!it) return;
    const im = el.querySelector('img');
    const fit = () => { if (el.classList.contains('gl-ln') && im.naturalWidth && im.naturalHeight) el.style.aspectRatio = (im.naturalWidth / im.naturalHeight).toFixed(4); };   // 한 줄 보기: 실제 사진 비율로 (위아래 회색 여백 없게)
    try { const u = await thumbOf(it); if (im && u) { im.onload = () => { el.classList.add('ld'); fit(); tone(el, im); }; im.src = u; } }
    catch (e) { el.classList.add('bad'); }
    if (im && el.classList.contains('gl-ln') && it.tp) { try { const u = await fullUrl(it); if (u) im.src = u; } catch (e) {} }   // 한 줄 보기: 글자 읽히게 큰 그림
}
// 오른쪽 위가 밝은 사진이면 회색 하트, 어두우면 흰 하트
function tone(el, im) {
    try {
        const w = im.naturalWidth, h = im.naturalHeight, z = Math.max(8, Math.min(w, h) * 0.16), c = document.createElement('canvas'); c.width = c.height = 6;
        const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, w - z, 0, z, z, 0, 0, 6, 6);
        const d = g.getImageData(0, 0, 6, 6).data; let L = 0; for (let k = 0; k < d.length; k += 4) L += 0.299 * d[k] + 0.587 * d[k + 1] + 0.114 * d[k + 2];
        el.classList.toggle('lt', L / 36 > 170);
    } catch (e) {}
}
export function thumbOf(it) {   // 러브로그 중복 지우기(luvlog/dups.js)도 씀
    if (LOCALT[it.id]) return Promise.resolve(LOCALT[it.id]);
    if (!it.tp || !it.tl) return fullUrl(it);
    return THUMB[it.id] || (THUMB[it.id] = packOf(it).then(p => URL.createObjectURL(new Blob([p.subarray(it.to, it.to + it.tl)], { type: it.tt || 'image/webp' })))
        .catch(e => { delete THUMB[it.id]; throw e; }));
}
function packOf(it) {
    const k = it.r + '/' + it.tp;
    return PACK[k] || (PACK[k] = netLim(() => fetchSealed(it.r, it.tp)).then(unseal).catch(e => { delete PACK[k]; throw e; }));
}
function fullBytes(it) {
    if (LOCALF[it.id]) return LOCALF[it.id].arrayBuffer().then(b => new Uint8Array(b));
    return fetchSealed(it.r, it.f).then(unseal);
}
function fullUrl(it) {
    if (LOCALF[it.id]) return Promise.resolve(URL.createObjectURL(LOCALF[it.id]));
    return FULL[it.id] || (FULL[it.id] = fullBytes(it).then(b => URL.createObjectURL(new Blob([b], { type: it.ft || 'image/png' }))).catch(e => { delete FULL[it.id]; throw e; }));
}

/* ---------------- 사진 속 글자 찾기 (ocr.js · 찾기 칸이 열려 있을 때만) ----------------
   - 찾기 칸을 열면 이 카테고리 사진을 최신 것부터 하나씩 브라우저에서 읽음 (한국어 PP-OCRv5 · 저장소엔 아무것도 안 올림)
   - 읽은 글자는 vault 로 잠가서 기기 IndexedDB 에만 (카테고리마다 한 덩어리) → 다음엔 바로 찾음 · 읽는 중에도 맞는 사진이 바로 나옴 */
const OCR = { mod: null, bid: null, txt: {}, run: false, done: 0, total: 0, err: '', dirty: 0, saveT: null, hitT: null, gen: 0 };
const ocrMod = () => OCR.mod || (OCR.mod = import(new URL('./ocr.js?v=1', import.meta.url).href).catch(e => { OCR.mod = null; throw e; }));
const ocrKey = bid => (SP.repo || 'bang') + ':' + bid;
async function ocrLoad(m, bid) {
    if (OCR.bid === bid) return;
    OCR.bid = bid; OCR.txt = {};
    try {
        const v = await m.idbGet(ocrKey(bid)); if (!v) return;
        const j = JSON.parse(new TextDecoder().decode(await window.vault.open(new Uint8Array(v))));
        if (j && j.v === m.OCR_V && OCR.bid === bid) OCR.txt = j.t || {};
    } catch (e) { console.warn('[ocr] 기기에 둔 글자를 못 읽었어요', e); }
}
function ocrSave(m) {
    clearTimeout(OCR.saveT);
    OCR.saveT = setTimeout(async () => {
        if (!OCR.dirty || !OCR.bid) return; const bid = OCR.bid, n = OCR.dirty; OCR.dirty = 0;
        try {
            const plain = new TextEncoder().encode(JSON.stringify({ v: m.OCR_V, t: OCR.txt }));
            const sealed = await window.vault.sealBytes('data/gallery.bin', plain);   // 잠금 켜져 있으면 잠가서만
            await m.idbSet(ocrKey(bid), sealed);
        } catch (e) { OCR.dirty += n; console.warn('[ocr] 저장 못 함', e); }
    }, 1500);
}
function ocrNote() {
    const el = ROOT && $('.gl-ocr', ROOT); if (!el) return;
    const t = OCR.err ? '사진 속 글자는 못 읽었어요 (' + OCR.err + ')' : OCR.run ? (OCR.done ? '사진 속 글자 읽는 중 ' + num(OCR.done) + ' / ' + num(OCR.total) : '사진 속 글자 읽기 준비 중… (처음 한 번 모델 받기 약 18MB)') : '';
    el.textContent = t; el.hidden = !t;
}
async function ocrKick() {
    if (!(S.search || S.q) || OCR.run || !B || !ITEMS.length) return ocrNote();
    if (!unlocked()) { OCR.err = '잠금이 풀린 상태에서만 돼요'; return ocrNote(); }
    const bid = B.id, ctx = CTX, gen = ++OCR.gen, alive = () => OCR.gen === gen && CTX === ctx && ctx.alive() && B && B.id === bid && ROOT && !!$('#gl-q', ROOT) && (S.search || S.q);   // 다른 화면 가면 멈춤
    OCR.run = true; OCR.err = ''; OCR.done = 0; ocrNote();
    try {
        const m = await ocrMod();
        await ocrLoad(m, bid);
        const todo = () => ITEMS.filter(i => !i.del && OCR.txt[i.id] == null && (i.r || LOCALF[i.id])).sort((x, y) => (x.at < y.at ? 1 : x.at > y.at ? -1 : 0));
        let list = todo(); OCR.total = list.length;
        if (!list.length) return;
        ocrNote();
        await m.warm();
        while (list.length && alive()) {
            const it = list.shift();
            let text = '';
            try { text = await m.read(await fullBytes(it), it.ft); }
            catch (e) { if (/모델|import|Worker|fetch|wasm|시작/i.test(String(e && e.message))) throw e; console.warn('[ocr] 사진 하나 건너뜀', it.id, e); }
            if (OCR.bid !== bid) break;
            OCR.txt[it.id] = m.norm(text); OCR.dirty++; OCR.done++; ocrSave(m); ocrNote();
            const q2 = (S.q || '').replace(/\s+/g, '');
            if (q2 && OCR.txt[it.id].includes(q2) && !hay(it).includes(S.q)) { clearTimeout(OCR.hitT); OCR.hitT = setTimeout(() => { if (alive()) feed.reset(); }, 800); }   // 새로 맞은 사진 → 목록 다시
            if (!list.length) { list = todo(); OCR.total = OCR.done + list.length; }   // 그 사이 올린 사진도
        }
    } catch (e) {
        OCR.err = String((e && e.message) || e).slice(0, 60); console.warn('[ocr]', e);
    } finally {
        if (OCR.gen === gen) {
            OCR.run = false; ocrNote();
            if (S.q && CTX === ctx && ctx.alive() && ROOT && $('#gl-feed', ROOT) && B && B.id === bid) feed.reset();
            if (!OCR.err && CTX !== ctx && CTX && CTX.alive() && (S.search || S.q)) setTimeout(ocrKick, 0);   // 그 사이 다른 카테고리로 옮겼으면 거기서 다시
        }
    }
}

/* ---------------- 누르기 ---------------- */
let tapT = null, tapId = null, pressT = null, pressed = false;
function onClick(e) {
    const li = e.target.closest('.gl-li'); if (li) return infoAct(li, e);
    const a = e.target.closest('[data-a]');
    if (a && ROOT.contains(a)) return act(a.dataset.a, a, e);
    const c = e.target.closest('.gl-c'); if (!c) return;
    if (pressed) { pressed = false; return; }
    const id = c.dataset.id;
    if (S.selecting) { toggleSel(id, c); return; }
    // 오른쪽 위 모서리 = 하트 (거기만)
    if (inCorner(c, e)) { const on = !BYID[id].fav; setFav([id], on); if (on) heartBurst(c); return; }
    if (c.classList.contains('gl-ln')) {   // 캡처 한 줄: 한 번 톡 = 크게 보기 · 두 번 톡 = 정보 줄 · 꾹 = 여러 장 고르기
        if (tapId === id && tapT) { clearTimeout(tapT); tapT = null; tapId = null; return toggleInfo(id); }
        clearTimeout(tapT); tapId = id;
        tapT = setTimeout(() => { tapT = null; tapId = null; openView(+c.dataset.i, c); }, 260);
        return;
    }
    openView(+c.dataset.i, c);
}
const inCorner = (c, e) => { const r = c.getBoundingClientRect(), z = Math.min(46, r.width * 0.3); return e.clientX > r.right - z && e.clientY < r.top + z; };
// 보기 방식 메뉴: 바깥 누르면 닫기
function vmenu(open) {   // 버튼에서 펼쳐지고 · 닫으면 버튼으로 접혀 들어감
    const m = ROOT && $('.gl-vmenu', ROOT); if (!m) return;
    clearTimeout(m._t);
    if (open) { m.classList.remove('out'); m.hidden = false; return; }
    if (m.hidden) return;
    m.classList.add('out'); m._t = setTimeout(() => { m.hidden = true; m.classList.remove('out'); }, 220);
}
document.addEventListener('click', e => { if (!ROOT) return; const vm = $('.gl-vmenu', ROOT); if (vm && !vm.hidden && !(e.target.closest && e.target.closest('[data-a="view"], .gl-vmenu'))) vmenu(false); }, true);
// 꾹 누르기 = 고르기 시작 · 손만 대거나 스크롤할 땐 아무 움직임 없음 · 캡처는 고르는 순간에만 한 번 줄었다 돌아옴
let pressXY = [0, 0];
const unpress = () => clearTimeout(pressT);
document.addEventListener('pointerdown', e => {
    const c = e.target.closest && e.target.closest('.gl-c'); if (!c || !ROOT || !ROOT.contains(c)) return;
    unpress(); pressed = false; pressXY = [e.clientX, e.clientY];
    pressT = setTimeout(() => {
        pressed = true; if (!S.selecting) setSelecting(true); toggleSel(c.dataset.id, c, true);
        if (KIND() === 'cap' && c.animate) c.animate([{ transform: 'scale(1)' }, { transform: 'scale(.95)', offset: .4 }, { transform: 'scale(1)' }], { duration: 420, easing: EASE });
        if (navigator.vibrate) navigator.vibrate(15);
    }, 480);
});
window.addEventListener('scroll', () => { if (!pressed) unpress(); }, true);   // 스크롤 시작 = 누르기 아님
['pointerup', 'pointercancel', 'pointermove'].forEach(t => document.addEventListener(t, e => { if (t !== 'pointermove' || Math.abs(e.clientX - pressXY[0]) + Math.abs(e.clientY - pressXY[1]) > 8) unpress(); }));
document.addEventListener('contextmenu', e => { if (e.target.closest && e.target.closest('.gl-c')) e.preventDefault(); });

function heartBurst(c) { const h = document.createElement('i'); h.className = 'gl-burst'; h.innerHTML = ic('heart'); c.appendChild(h); setTimeout(() => h.remove(), 700); }
function act(a, el, e) {
    if (a.indexOf('tv-') === 0) return TR && TR.act(a.slice(3), el, e);
    if (a === 'upload') return startPick();
    if (a === 'view') return vmenu($('.gl-vmenu', ROOT).hidden);
    if (a === 'vset') { S.view = el.dataset.v; S.mon = null; lsSet('gl-v-' + B.id, S.view); return draw(); }
    if (a === 'search') { const s = $('.gl-search', ROOT); S.search = s.hidden; s.hidden = !s.hidden; el.classList.toggle('on', !s.hidden); if (!s.hidden) $('#gl-q', ROOT).focus(); else if (S.q) { S.q = ''; $('#gl-q', ROOT).value = ''; feed.reset(); } ocrKick(); return; }
    if (a === 'fm') { const m = el.dataset.m; if (S.openM.has(m)) S.openM.delete(m); else { S.openM.add(m); S.calY = +m.slice(0, 4); S.calM = +m.slice(5, 7); drawCal(); } return feed.swapM(m); }
    if (a === 'fd') { const d = el.dataset.d; if (S.openD.has(d)) S.openD.delete(d); else S.openD.add(d); return feed.swapD(d); }
    if (a === 'mopen' || a === 'mback') { S.mon = a === 'mopen' ? el.dataset.m : null; feed.reset(); const fd = $('#gl-feed', ROOT); if (fd && fd.getBoundingClientRect().top < 0) window.scrollTo(0, fd.getBoundingClientRect().top + window.scrollY - 70); return; }
    if (a === 'dups') return dupSheet();
    if (a === 'cal') { S.cal = !S.cal; lsSet('gl-cal', S.cal ? '1' : '0'); return draw(); }
    if (a === 'fav') { S.fav = !S.fav; return draw(); }
    if (a === 'bmf') { S.bm = !S.bm; return draw(); }
    if (a === 'tags') { S.tags = !S.tags; if (!S.tags) S.tag = null; return draw(); }
    if (a === 'tag') { S.tag = S.tag === el.dataset.t ? null : el.dataset.t; return draw(); }
    if (a === 'clear') { S.fav = false; S.bm = false; S.tag = null; return draw(); }
    if (a === 'order') { S.order = S.order === 'asc' ? 'desc' : 'asc'; lsSet('gl-order-' + B.id, S.order); return draw(); }
    if (a === 'select') return setSelecting(!S.selecting);
    if (a === 'trash') { S.trash = !S.trash; S.sel.clear(); return draw(); }
    if (a === 'purge') return purge(ITEMS.filter(i => i.del).map(i => i.id), true);
    if (a === 'cm') { S.calM += +el.dataset.v; if (S.calM < 1) { S.calM = 12; S.calY--; } if (S.calM > 12) { S.calM = 1; S.calY++; } return drawCal(); }
    if (a === 'mon' && S.view === 'fold' && el.classList.contains('gl-cal-ym')) { S.openM.clear(); S.openD.clear(); S.calSel = null; drawCal(); return feed.reset(); }   // 달력 머리 = 다 닫기
    if (a === 'mon') { S.calY = +el.dataset.m.slice(0, 4); S.calM = +el.dataset.m.slice(5, 7); drawCal(); if (S.view === 'malb') { S.mon = el.dataset.m; feed.reset(); } return jump(el.dataset.m); }
    if (a === 'day') { S.calSel = el.dataset.d; drawCal(); if (S.view === 'malb' && S.mon !== el.dataset.d.slice(0, 7)) { S.mon = el.dataset.d.slice(0, 7); feed.reset(); } return jump(el.dataset.d); }
    if (a === 'dsel') { if (!S.selecting) { const h = el.closest('[data-a="fd"]'); return h ? act('fd', h, e) : undefined; } const ids = feed.list.filter(i => i.at.slice(0, 10) === el.dataset.d).map(i => i.id); const all = ids.every(id => S.sel.has(id)); ids.forEach(id => all ? S.sel.delete(id) : S.sel.add(id)); return refreshSel(); }
    if (a.indexOf('s-') === 0) return selAct(a.slice(2));
}
// 그 날(달) 첫 사진으로 (아직 안 그렸으면 거기까지 그리고)
function jump(key) {
    if (S.view === 'fold') {   // 그 달 펼치고 (날짜면 그 날도) 거기로
        const m = key.slice(0, 7); S.openM.add(m); if (key.length === 10) S.openD = new Set([key]);   // 그 날만 열기
        feed.reset();
        const el = document.getElementById(key.length === 10 ? 'gl-d-' + key : 'gl-m-' + m);
        if (el) { window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 60, behavior: 'smooth' }); el.classList.add('flash'); setTimeout(() => el.classList.remove('flash'), 1200); }
        return;
    }
    const i = feed.list.findIndex(it => it.at.indexOf(key) === 0);
    const near = i >= 0 ? i : feed.list.findIndex(it => S.order === 'asc' ? it.at > key : it.at < key);
    if (near < 0) return;
    feed.step(near);
    const d = feed.list[near].at.slice(0, 10), el = document.getElementById('gl-d-' + d) || (key.length === 7 && document.getElementById('gl-m-' + key)) || $('.gl-c[data-i="' + near + '"]', ROOT);
    if (el) { const y = el.getBoundingClientRect().top + window.scrollY - 70; window.scrollTo({ top: y, behavior: 'smooth' }); el.classList.add('flash'); setTimeout(() => el.classList.remove('flash'), 1200); }
}

/* ---------------- 여러 장 고르기 ---------------- */
function setSelecting(on) { S.selecting = on; if (!on) S.sel.clear(); refreshSel(); $$('.gl-tb[data-a="select"]', ROOT).forEach(b => b.classList.toggle('on', on)); $$('.gl-dsel', ROOT).forEach(b => { b.textContent = on ? '이 날 전부' : ''; }); }
function toggleSel(id, el, force) { if (force ? S.sel.has(id) && false : S.sel.has(id)) S.sel.delete(id); else S.sel.add(id); if (el) el.classList.toggle('sel', S.sel.has(id)); drawSelBar(); }
function refreshSel() { $$('.gl-c', ROOT).forEach(el => el.classList.toggle('sel', S.sel.has(el.dataset.id))); ROOT.classList.toggle('gl-selecting', S.selecting); drawSelBar(); }
function drawSelBar() {
    let bar = document.getElementById('gl-selbar');
    if (!S.selecting) { if (bar) bar.remove(); document.documentElement.classList.remove('gl-sel-on'); return; }
    if (!bar) { bar = document.createElement('div'); bar.id = 'gl-selbar'; document.body.appendChild(bar); bar.onclick = e => { const b = e.target.closest('[data-a]'); if (b) act(b.dataset.a, b, e); }; }
    document.documentElement.classList.add('gl-sel-on');
    const n = S.sel.size, b = (k, a, label, off) => '<button type="button" data-a="s-' + a + '"' + (off ? ' disabled' : '') + '>' + ic(k) + '<span>' + label + '</span></button>';
    const others = (CTX.db().boards || []).filter(x => x.id !== B.id && /^ph-/.test(x.style || ''));
    const hasAlb = Array.from(S.sel).some(id => BYID[id] && BYID[id].al);
    bar.innerHTML = '<div class="gl-sb-top"><b>' + num(n) + '장</b> 골랐어요<button type="button" data-a="s-all">전부</button><button type="button" data-a="s-none">해제</button><span class="gl-sp"></span><button type="button" data-a="s-done">' + ic('x') + '</button></div>' +
        '<div class="gl-sb-acts">' + (S.trash
            ? b('restore', 'restore', '되살리기', !n) + b('trash', 'kill', '바로 지우기', !n)
            : b('heart', 'fav', '하트', !n) + b('bm', 'bm', '북마크', !n) + b('tag', 'tag', '태그', !n) + b('pen', 'edit', '수정', !n) + (tripOn() ? b('pin', 'place', '장소', !n) : '') +
              (n > 1 || !hasAlb ? b('stack', 'group', '묶기', n < 2) : '') + (hasAlb ? b('restore', 'ungroup', '풀기', false) : '') + (others.length ? b('move', 'move', '옮기기', !n) : '') + b('trash', 'del', '휴지통', !n)) + '</div>';
}
// 사진첩 대표를 고르면 그 사진첩 사진 전부
function ex(ids) {
    const by = {}; ITEMS.forEach(x => { if (x.al) (by[x.al] = by[x.al] || []).push(x); });
    const out = [], seen = new Set();
    ids.forEach(id => { const it = BYID[id]; if (!it) return; (it.al ? by[it.al].filter(x => !x.del === !it.del) : [it]).forEach(x => { if (!seen.has(x.id)) { seen.add(x.id); out.push(x.id); } }); });
    return out;
}
function selAct(a) {
    let ids = Array.from(S.sel).filter(id => BYID[id]);
    if (a === 'done') return setSelecting(false);
    if (a === 'all') { feed.list.forEach(i => S.sel.add(i.id)); return refreshSel(); }
    if (a === 'none') { S.sel.clear(); return refreshSel(); }
    if (!ids.length) return;
    if (a === 'fav') return setFav(ids, !ids.every(id => BYID[id].fav));
    if (a === 'bm') return setBm(ids, !ids.every(id => BYID[id].bm));
    if (a === 'group') {
        const all = ex(ids); if (all.length < 2) return;
        const first = BYID[ids[0]], al = first.al || hex(4);
        patch(all, it => { it.al = al; delete it.ac; }); patch([first.id], it => { it.ac = 1; });
        setSelecting(false); toast(num(all.length) + '장을 사진첩 하나로 묶었어요 · 먼저 고른 사진이 대표'); return redraw();
    }
    if (a === 'ungroup') {
        const als = new Set(ids.map(id => BYID[id].al).filter(Boolean));
        patch(ITEMS.filter(x => als.has(x.al)).map(x => x.id), it => { delete it.al; delete it.ac; });
        setSelecting(false); toast('사진첩을 풀었어요 · 다시 낱장으로'); return redraw();
    }
    ids = ex(ids);
    if (a === 'tag') return tagSheet(ids);
    if (a === 'edit') return editSheet(ids);
    if (a === 'place') return TR.placeSheet(ids);
    if (a === 'date') return dateSheet(ids);
    if (a === 'move') return moveSheet(ids);
    if (a === 'del') { patch(ids, it => { it.del = localISO(new Date()); }); S.sel.clear(); toast(ids.length + '장 휴지통으로 · 휴지통에서 되살릴 수 있어요'); return redraw(); }
    if (a === 'restore') { patch(ids, it => { delete it.del; }); S.sel.clear(); toast(ids.length + '장 되살렸어요'); return redraw(); }
    if (a === 'kill') { if (confirm(ids.length + '장을 지금 진짜로 지울까요? (되살릴 수 없어요)')) purge(ids, true); }
}
function redraw() { const y = window.scrollY; draw(); if (S.selecting) setSelecting(true); window.scrollTo(0, y); }

/* ---------------- 사진첩: 글처럼 세로로 · PC 기본 2열 · 꾹 눌러 끌어서 배치 ---------------- */
let ALBV = null;
function albList(al) {
    const l = ITEMS.filter(x => x.al === al && !x.del);
    return l.sort((x, y) => (y.ac ? 1 : 0) - (x.ac ? 1 : 0) || (x.at < y.at ? -1 : x.at > y.at ? 1 : 0));
}
function albRows(list) {
    const cov = list[0], ids = new Set(list.map(x => x.id));
    if (Array.isArray(cov.lay) && cov.lay.length) {
        const seen = new Set(), rows = cov.lay.map(r => (Array.isArray(r) ? r : [r]).filter(id => ids.has(id) && !seen.has(id) && seen.add(id))).filter(r => r.length);
        list.forEach(x => { if (!seen.has(x.id)) rows.push([x.id]); });
        return rows;
    }
    const n = matchMedia('(min-width: 900px)').matches ? 2 : 1, rows = [];
    for (let k = 0; k < list.length; k += n) rows.push(list.slice(k, k + n).map(x => x.id));
    return rows;
}
function openAlbum(al, from) {
    const list = albList(al); if (list.length < 2) return;
    let el = document.getElementById('gl-alb');
    if (!el) { el = document.createElement('div'); el.id = 'gl-alb'; document.body.appendChild(el); el.addEventListener('click', albClick); wireDrag(el); }
    ALBV = { al, list, el };
    document.documentElement.classList.add('gv-on');
    el.hidden = false; el.scrollTop = 0;
    try { history.pushState({ ga: 1 }, '', location.href); } catch (e) {}
    drawAlb();
    const r0 = from && from.getBoundingClientRect();
    el.animate([{ opacity: 0, transform: r0 ? 'translateY(' + Math.round((r0.top + r0.height / 2 - innerHeight / 2) * 0.25) + 'px) scale(.96)' : 'translateY(24px) scale(.97)' }, { opacity: 1, transform: 'none' }], { duration: 520, easing: EASE });
}
function closeAlb(fromPop) {
    const A = ALBV; if (!A) return; ALBV = null;
    if (!fromPop) goBack();
    if (!VIEW) document.documentElement.classList.remove('gv-on');
    const an = A.el.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(30px) scale(.97)' }], { duration: 300, easing: EASE, fill: 'forwards' });
    an.finished.catch(() => {}).then(() => { an.cancel(); if (!ALBV) { A.el.hidden = true; A.el.innerHTML = ''; } });
    redraw();
}
function albRefresh() {
    if (!ALBV) return;
    const list = albList(ALBV.al);
    if (list.length < 2) return closeAlb();
    ALBV.list = list; drawAlb();
}
function drawAlb() {
    const { list, el } = ALBV, cov = list[0], by = {}; list.forEach(x => { by[x.id] = x; });
    const rows = albRows(list), tl = byTime(list), y = el.scrollTop;
    ALBV.rows = rows; ALBV.order = [].concat(...rows).map(id => by[id]);
    const d0 = tl[0].at.slice(0, 10).replace(/-/g, '. '), d1 = tl[tl.length - 1].at.slice(0, 10).replace(/-/g, '. ');
    el.innerHTML =
        '<div class="ga-top"><button type="button" data-g="close" aria-label="닫기">' + ic('x') + '</button>' +
          '<div class="ga-tt"><b>' + esc(cov.title || '사진첩') + '</b><span>' + num(list.length) + '장 · ' + d0 + (d1 !== d0 ? ' – ' + d1 : '') + '</span></div>' +
          '<button type="button" data-g="fav" class="' + (cov.fav ? 'on' : '') + '" aria-label="하트">' + ic('heart') + '</button>' +
          '<button type="button" data-g="bm" class="' + (cov.bm ? 'on' : '') + '" aria-label="북마크">' + ic('bm') + '</button>' +
          '<button type="button" data-g="edit" aria-label="수정">' + ic('pen') + '</button>' +
          '<button type="button" data-g="more" aria-label="더보기">' + ic('more') + '</button></div>' +
        '<div class="ga-body">' +
          (cov.memo ? '<p class="ga-memo">' + esc(cov.memo).replace(/\n/g, '<br>') + '</p>' : '') +
          ((cov.tags || []).length ? '<p class="ga-tags">' + cov.tags.map(t => '#' + esc(t)).join(' ') + '</p>' : '') +
          rows.map(r => '<div class="ga-row">' + r.map(id => { const x = by[id], q = x.w && x.h ? Math.max(0.2, Math.min(5, x.w / x.h)) : 0.7;
              return '<div class="ga-ph' + (id === cov.id ? ' cov' : '') + '" data-id="' + id + '" style="flex:' + q.toFixed(4) + ' 1 0;aspect-ratio:' + q.toFixed(4) + '"><img alt="" draggable="false">' + (id === cov.id ? '<i class="ga-cv">대표</i>' : '') + '</div>'; }).join('') + '</div>').join('') +
          '<p class="ga-hint">꾹 눌러 끌기 · 사진 옆에 놓으면 2열 · 위아래에 놓으면 1열 · 끌지 않고 떼면 메뉴</p>' +
        '</div>';
    el.scrollTop = y;
    const io = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; io.unobserve(e.target); const x = by[e.target.dataset.id], im = e.target.querySelector('img'); fullUrl(x).then(u => { im.src = u; }).catch(() => {}); }), { root: el, rootMargin: '700px 0px' });
    $$('.ga-ph', el).forEach(ph => { const x = by[ph.dataset.id], im = ph.querySelector('img'); im.onload = () => ph.classList.add('ld'); thumbOf(x).then(u => { if (!im.src) im.src = u; }).catch(() => {}); io.observe(ph); });
}
let dragJust = 0;
function albClick(e) {
    if (Date.now() - dragJust < 400) return;
    const g = e.target.closest('[data-g]'); if (g) return albAct(g.dataset.g, g);
    const ph = e.target.closest('.ga-ph'); if (!ph) return;
    const i = ALBV.order.findIndex(x => x.id === ph.dataset.id);
    showView(ALBV.order, Math.max(0, i), ph, true);
}
function albAct(g, el) {
    const A = ALBV, cov = A.list[0], ids = A.list.map(x => x.id);
    if (g === 'close') return closeAlb();
    if (g === 'fav') { setFav([cov.id], !cov.fav); return drawAlb(); }
    if (g === 'bm') { setBm([cov.id], !cov.bm); return drawAlb(); }
    if (g === 'edit') return editSheet(ids);
    if (g === 'more') return sheet('<h3>사진첩 · ' + num(ids.length) + '장</h3>' +
        (cov.lay ? '<button type="button" class="gl-sh-row" data-x="relay">배치 처음대로</button>' : '') +
        '<button type="button" class="gl-sh-row" data-x="split">풀기 (낱장으로)</button>' +
        '<button type="button" class="gl-sh-row warn" data-x="del">사진첩 통째로 휴지통</button>' +
        '<button type="button" class="gl-sh-done" data-x="no">닫기</button>', x => {
        closeSheet();
        if (x === 'relay') { patch([cov.id], y => { delete y.lay; }); return drawAlb(); }
        if (x === 'split') { patch(ids, y => { delete y.al; delete y.ac; delete y.lay; }); toast('낱장으로 풀었어요'); return closeAlb(); }
        if (x === 'del') { patch(ids, y => { y.del = localISO(new Date()); }); toast(num(ids.length) + '장 휴지통으로'); return closeAlb(); }
    });
}
function phMenu(id) {
    const A = ALBV, it = BYID[id], cov = A.list[0];
    sheet('<h3>' + esc(it.at.slice(0, 16).replace('T', ' ')) + '</h3>' +
        (id !== cov.id ? '<button type="button" class="gl-sh-row" data-x="cover">대표 사진으로</button>' : '') +
        '<button type="button" class="gl-sh-row" data-x="view">크게 보기</button>' +
        (it.o && it.ai ? '<button type="button" class="gl-sh-row" data-x="ai">AI 정보</button>' : '') +
        '<button type="button" class="gl-sh-row" data-x="save">' + (it.o ? '원본 저장' : '저장') + '</button>' +
        '<button type="button" class="gl-sh-row" data-x="copy">복사</button>' +
        '<button type="button" class="gl-sh-row" data-x="out">사진첩에서 빼기 (낱장으로)</button>' +
        '<button type="button" class="gl-sh-done" data-x="no">닫기</button>', x => {
        closeSheet();
        const ph = $('.ga-ph[data-id="' + id + '"]', A.el);
        if (x === 'cover') { patch(A.list.map(y => y.id), y => { delete y.ac; }); patch([id], y => { y.ac = 1; if (cov.lay) y.lay = cov.lay; }); patch([cov.id], y => { delete y.lay; }); toast('대표 사진으로 바꿨어요'); return albRefresh(); }
        if (x === 'view' || x === 'ai') { showView(A.order, A.order.findIndex(y => y.id === id), ph, true); if (x === 'ai') setTimeout(() => inspect(it), 400); return; }
        if (x === 'save') return saveOrig(it);
        if (x === 'copy') return copyImg(it);
        if (x === 'out') {
            const rest = A.list.filter(y => y.id !== id);
            patch([id].concat(rest.length < 2 ? rest.map(y => y.id) : []), y => { delete y.al; delete y.ac; delete y.lay; });
            if (rest.length >= 2 && id === cov.id) patch([rest[0].id], y => { y.ac = 1; if (cov.lay) y.lay = cov.lay; });
            toast('낱장으로 뺐어요'); return albRefresh();
        }
    });
}
function dropRows(rows, id, d) {
    rows = rows.map(r => r.filter(x => x !== id)).filter(r => r.length);
    const ri = rows.findIndex(r => r.includes(d.id)); if (ri < 0) return null;
    const row = rows[ri], ci = row.indexOf(d.id);
    if ((d.z === 'l' || d.z === 'r') && row.length < 2) row.splice(d.z === 'l' ? ci : ci + 1, 0, id);
    else rows.splice(d.z === 'l' || d.z === 't' ? ri : ri + 1, 0, [id]);
    return rows;
}
function wireDrag(el) {
    el.addEventListener('contextmenu', e => { if (e.target.closest('.ga-ph')) e.preventDefault(); });
    el.addEventListener('pointerdown', e => {
        const ph = e.target.closest('.ga-ph'); if (!ph || e.button > 0) return;
        const sx = e.clientX, sy = e.clientY;
        const hold = setTimeout(() => ph.classList.add('hold'), 140);
        const t = setTimeout(() => { off(); ph.classList.remove('hold'); startDrag(ph, sx, sy); if (navigator.vibrate) navigator.vibrate(12); }, 460);
        const cancel = ev => { if (ev.type === 'pointermove' && Math.hypot(ev.clientX - sx, ev.clientY - sy) < 8) return; clearTimeout(t); clearTimeout(hold); ph.classList.remove('hold'); off(); };
        const off = () => ['pointermove', 'pointerup', 'pointercancel'].forEach(k => document.removeEventListener(k, cancel));
        ['pointermove', 'pointerup', 'pointercancel'].forEach(k => document.addEventListener(k, cancel));
    });
}
function startDrag(ph, x, y) {
    const A = ALBV, r = ph.getBoundingClientRect(), gh = ph.cloneNode(true);
    gh.className = 'ga-ghost'; gh.removeAttribute('style');
    Object.assign(gh.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });
    document.body.appendChild(gh); ph.classList.add('lifted');
    gh.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.04)' }], { duration: 300, easing: EASE, fill: 'forwards' });
    const D = { moved: false, cx: x, cy: y, drop: null, mark: null };
    const hit = () => {
        if (D.mark) D.mark.classList.remove('dz-l', 'dz-r', 'dz-t', 'dz-b');
        const t = document.elementFromPoint(D.cx, D.cy), tp = t && t.closest && t.closest('#gl-alb .ga-ph');
        if (!tp || tp === ph) { D.drop = null; D.mark = null; return; }
        const rr = tp.getBoundingClientRect(), fx = (D.cx - rr.left) / rr.width, fy = (D.cy - rr.top) / rr.height;
        const z = fx < 0.28 ? 'l' : fx > 0.72 ? 'r' : fy < 0.5 ? 't' : 'b';
        tp.classList.add('dz-' + z); D.mark = tp; D.drop = { id: tp.dataset.id, z };
    };
    const mv = e => { D.cx = e.clientX; D.cy = e.clientY; if (Math.hypot(D.cx - x, D.cy - y) > 6) D.moved = true; gh.style.translate = (D.cx - x) + 'px ' + (D.cy - y) + 'px'; hit(); };
    const stopTouch = e => e.preventDefault();
    let raf = 0;
    const scroll = () => { const k = D.cy < 90 ? -1 : D.cy > innerHeight - 90 ? 1 : 0; if (k) { A.el.scrollTop += k * 12; hit(); } raf = requestAnimationFrame(scroll); };
    raf = requestAnimationFrame(scroll);
    const up = () => {
        cancelAnimationFrame(raf);
        document.removeEventListener('pointermove', mv); document.removeEventListener('pointerup', up); document.removeEventListener('pointercancel', up); document.removeEventListener('touchmove', stopTouch);
        if (D.mark) D.mark.classList.remove('dz-l', 'dz-r', 'dz-t', 'dz-b');
        dragJust = Date.now();
        const id = ph.dataset.id;
        const fin = () => { gh.remove(); ph.classList.remove('lifted'); };
        if (!D.moved) { fin(); return phMenu(id); }
        const rows = D.drop && dropRows(A.rows, id, D.drop);
        if (!rows) { const rr = ph.getBoundingClientRect(); gh.animate([{ translate: gh.style.translate }, { translate: (rr.left - parseFloat(gh.style.left)) + 'px ' + (rr.top - parseFloat(gh.style.top)) + 'px' }], { duration: 320, easing: EASE, fill: 'forwards' }).finished.then(fin, fin); return; }
        fin();
        patch([A.list[0].id], y => { y.lay = rows; });
        drawAlb();
        const np = $('.ga-ph[data-id="' + id + '"]', A.el); if (np) np.animate([{ transform: 'scale(.92)', opacity: 0.5 }, { transform: 'none', opacity: 1 }], { duration: 420, easing: EASE });
    };
    document.addEventListener('pointermove', mv); document.addEventListener('pointerup', up); document.addEventListener('pointercancel', up);
    document.addEventListener('touchmove', stopTouch, { passive: false });
}

/* ---------------- 하트 · 태그 · 휴지통: 화면 먼저 바꾸고 잠깐 모아서 한 번에 저장 ---------------- */
const DIRTY = new Set(); let flushT = null;
const FIELDS = ['fav', 'bm', 'tags', 'memo', 'del', 'title', 'pos', 'ph', 'al', 'ac', 'lay', 'ai', 'll', 'pl', 'gx'];
function patch(ids, fn) {
    ids.forEach(id => { const it = BYID[id]; if (!it) return; fn(it); DIRTY.add(id); });
    clearTimeout(flushT); flushT = setTimeout(flush, 1200);
    saving(true);
}
function setFav(ids, on) {
    patch(ids, it => { if (on) it.fav = true; else delete it.fav; });
    ids.forEach(id => { $$('.gl-c[data-id="' + id + '"] .gl-hz', ROOT).forEach(h => { h.classList.toggle('on', on); if (on) { h.classList.remove('pop'); void h.offsetWidth; h.classList.add('pop'); } }); });
    if (S.fav) redraw();
    else if (S.view === 'fold' && feed.mons) {   // 접힌 날짜 아래 하트 줄 · 달 하트 수 바로
        const days = new Set(ids.map(id => BYID[id] && BYID[id].at.slice(0, 10)).filter(Boolean));
        days.forEach(d => { if (!S.openD.has(d)) feed.swapD(d); const m = d.slice(0, 7), M = feed.mons[m], h = $('#gl-m-' + m + ' > .gl-fh', ROOT); if (M && h) { const n = [].concat(...Object.values(M.days)).filter(x => x.fav).length; let s = h.querySelector('.gl-fhv'); if (!n) { if (s) s.remove(); } else { if (!s) { h.insertAdjacentHTML('beforeend', '<span class="gl-fhv"></span>'); s = h.querySelector('.gl-fhv'); } s.innerHTML = ic('heart') + num(n); } } });
    }
    if (tripOn()) TR.faved();   // 여행: 하트한 사진 = 메인 (표지 · 핀 · 지도 카드)
    if (VIEW) viewBar();
}
// 북마크 = 두 번째로 좋은 것 (목록엔 안 보이고 · 크게 보기 · 정보 줄 · 고르기에서)
function setBm(ids, on) {
    patch(ids, it => { if (on) it.bm = true; else delete it.bm; });
    toast(on ? '북마크했어요' : '북마크 뺐어요', 1200);
    if (S.bm) redraw();
    if (VIEW) viewBar();
}
async function flush() {
    if (!DIRTY.size) return;
    const ids = Array.from(DIRTY); DIRTY.clear();
    const snap = {}; ids.forEach(id => { const it = BYID[id]; if (it) snap[id] = JSON.parse(JSON.stringify(it)); });
    const ops = {}; ids.forEach(id => { const it = snap[id]; if (it) ops[it.at.slice(0, 7)] = 1; });
    try {
        await saveMonths('갤러리: 고침', Object.keys(ops).map(m => ({ bid: B.id, m, fn: items => items.map(x => {
            const s = snap[x.id]; if (!s) return x;
            FIELDS.forEach(k => { if (s[k] === undefined || s[k] === false || (Array.isArray(s[k]) && !s[k].length)) delete x[k]; else x[k] = s[k]; });
            return x;
        }) })));
        saving(false);
    } catch (e) { ids.forEach(id => DIRTY.add(id)); saving(false, e); }
}
function saving(on, err) {
    let el = document.getElementById('gl-saving');
    if (!el) { el = document.createElement('div'); el.id = 'gl-saving'; document.body.appendChild(el); }
    el.className = on ? 'on' : err ? 'err' : 'done';
    el.textContent = on ? '저장 중…' : err ? '저장 못 했어요 · 다시 시도해요' : '저장됨';
    if (err) { console.error('[gallery]', err); clearTimeout(flushT); flushT = setTimeout(flush, 8000); }
    if (!on && !err) setTimeout(() => { if (el.className === 'done') el.className = ''; }, 1400);
}
window.addEventListener('beforeunload', e => { if (DIRTY.size || (UP && UP.running)) { e.preventDefault(); e.returnValue = ''; } });
document.addEventListener('visibilitychange', () => { if (document.hidden && DIRTY.size) { clearTimeout(flushT); flush(); } });

/* ---------------- 시트 (태그 · 날짜 · 옮기기 · 올리기) ---------------- */
function sheet(html, onAct) {
    closeSheet();
    const bg = document.createElement('div'); bg.id = 'gl-sheet';
    bg.innerHTML = '<div class="gl-sh">' + html + '</div>';
    document.body.appendChild(bg);
    bg.addEventListener('click', e => { if (e.target === bg) closeSheet(); const b = e.target.closest('[data-x]'); if (b) onAct(b.dataset.x, b, bg); });
    return bg;
}
function closeSheet() {
    const o = document.getElementById('gl-sheet'); if (!o || o.dataset.busy) return;
    o.id = ''; o.classList.add('out'); o.style.pointerEvents = 'none';   // 접히듯 사라지고 지움
    setTimeout(() => o.remove(), 260);
}
function allTags() { const c = {}; ITEMS.forEach(i => (i.tags || []).forEach(t => { c[t] = (c[t] || 0) + 1; })); return Object.keys(c).sort((a, b) => c[b] - c[a] || a.localeCompare(b)); }
const parseTags = s => String(s || '').split(/[\s,]+/).map(t => t.replace(/^#+/, '').trim()).filter(Boolean).filter((t, i, a) => a.indexOf(t) === i);
// 태그: 있는 태그는 톡 = 고른 사진 전부에 붙이기 / 다 있으면 빼기 · 새 태그는 입력
function tagSheet(ids) {
    const chips = () => allTags().map(t => {
        const n = ids.filter(id => (BYID[id].tags || []).includes(t)).length;
        return '<button type="button" class="gl-chip' + (n === ids.length ? ' on' : n ? ' some' : '') + '" data-x="chip" data-t="' + esc(t) + '">#' + esc(t) + '</button>';
    }).join('') || '<span class="gl-empty-s">아직 태그가 없어요 · 아래에 써서 만들어요</span>';
    const bg = sheet('<h3>태그 · ' + num(ids.length) + '장</h3><p class="gl-sh-sub">톡 = 붙이기 · 다 붙어 있는 걸 톡 = 빼기</p><div class="gl-chips" id="gl-tchips">' + chips() + '</div>' +
        '<form class="gl-tform"><input id="gl-tin" placeholder="새 태그 (띄어 쓰면 여러 개)" autocomplete="off"><button type="submit">붙이기</button></form><button type="button" class="gl-sh-done" data-x="done">닫기</button>', (x, b) => {
        if (x === 'done') return closeSheet();
        if (x === 'chip') {
            const t = b.dataset.t, all = ids.every(id => (BYID[id].tags || []).includes(t));
            patch(ids, it => { const c = it.tags || []; it.tags = all ? c.filter(y => y !== t) : c.includes(t) ? c : c.concat(t); if (!it.tags.length) delete it.tags; });
            $('#gl-tchips').innerHTML = chips(); drawTags(); if (VIEW) viewBar();
        }
    });
    $('form', bg).onsubmit = e => {
        e.preventDefault(); const tags = parseTags($('#gl-tin').value); if (!tags.length) return;
        patch(ids, it => { it.tags = (it.tags || []).concat(tags.filter(t => !(it.tags || []).includes(t))); });
        $('#gl-tin').value = ''; $('#gl-tchips').innerHTML = chips(); drawTags(); if (VIEW) viewBar();
    };
    if (ids.length === 1 && !allTags().length) setTimeout(() => $('#gl-tin').focus(), 50);
}
// 수정: 한 장 = 제목 · 글 · 태그 · 날짜 / 여러 장 = 비운 칸은 그대로 · 태그는 더하기/바꾸기
function editSheet(ids) {
    const one = ids.length === 1 ? BYID[ids[0]] : null;
    sheet('<h3>' + (one ? '수정' : '한꺼번에 수정 · ' + num(ids.length) + '장') + '</h3>' + (one ? '' : '<p class="gl-sh-sub">비워 둔 칸은 그대로예요</p>') +
        '<label class="gl-ef"><span>제목</span><input id="gl-et" autocomplete="off" value="' + esc(one ? one.title || '' : '') + '" placeholder="제목"></label>' +
        '<label class="gl-ef"><span>글</span><textarea id="gl-em" rows="3" placeholder="사진에 남길 말">' + esc(one ? one.memo || '' : '') + '</textarea></label>' +
        '<label class="gl-ef"><span>태그</span><input id="gl-eg" autocomplete="off" value="' + esc(one ? (one.tags || []).join(' ') : '') + '" placeholder="띄어 쓰면 여러 개">' +
          (one ? '' : '<select id="gl-egm"><option value="add">더하기</option><option value="set">바꾸기</option></select>') + '</label>' +
        (one ? '<label class="gl-ef"><span>날짜</span><input type="date" id="gl-ed" value="' + one.at.slice(0, 10) + '"><input type="time" id="gl-eh" step="1" value="' + one.at.slice(11, 19) + '"></label>'
             : '<label class="gl-ef"><span>날짜</span><input type="date" id="gl-ed" placeholder="그대로"></label>') +
        (photoBoards().length > 1 ? '<label class="gl-ef"><span>카테고리</span><select id="gl-ec">' + photoBoards().map(x => '<option value="' + esc(x.id) + '"' + (x.id === B.id ? ' selected' : '') + '>' + esc(x.name) + '</option>').join('') + '</select></label>' : '') +
        '<div class="gl-sh-btns"><button type="button" data-x="no">취소</button><button type="button" class="pri" data-x="ok">저장</button></div>', async (x, b, bg) => {
        if (x === 'no') return closeSheet();
        if (x !== 'ok') return;
        const t = $('#gl-et', bg).value.trim(), m = $('#gl-em', bg).value.trim(), g = parseTags($('#gl-eg', bg).value), mode = one ? 'set' : $('#gl-egm', bg).value;
        patch(ids, it => {
            if (one || t) { if (t) it.title = t; else delete it.title; }
            if (one || m) { if (m) it.memo = m; else delete it.memo; }
            if (one || g.length) { const nt = mode === 'add' ? (it.tags || []).concat(g.filter(y => !(it.tags || []).includes(y))) : g; if (nt.length) it.tags = nt; else delete it.tags; }
        });
        if (!one && /^\d{4}-\d{2}-\d{2}$/.test($('#gl-ed', bg).value)) {
            const d = $('#gl-ed', bg).value; bg.dataset.busy = 1; b.textContent = '저장 중…';
            try { await restructure(ids, y => { y.at = d + y.at.slice(10); y.ds = 'manual'; }); } catch (er) { delete bg.dataset.busy; b.textContent = '저장'; return alert('날짜를 못 바꿨어요: ' + er.message); }
            delete bg.dataset.busy;
        }
        const ec = $('#gl-ec', bg), dest = ec && ec.value !== B.id ? photoBoards().find(x => x.id === ec.value) : null;
        if (dest) {
            bg.dataset.busy = 1; b.textContent = '옮기는 중…';
            try { await moveTo(ids, dest); } catch (er) { delete bg.dataset.busy; b.textContent = '저장'; return alert('못 옮겼어요: ' + er.message); }
            delete bg.dataset.busy; closeSheet(); toast(num(ids.length) + '장을 ' + dest.name + '(으)로 옮겼어요'); if (VIEW) closeView(); if (ALBV) closeAlb(); S.sel.clear(); return redraw();
        }
        if (one) {
            const d = $('#gl-ed', bg).value, h = $('#gl-eh', bg).value;
            const at = /^\d{4}-\d{2}-\d{2}$/.test(d) ? d + 'T' + (h ? (h.length === 5 ? h + ':00' : h) : one.at.slice(11)) : one.at;
            if (at !== one.at) {
                bg.dataset.busy = 1; b.textContent = '저장 중…';
                try { await restructure([one.id], y => { y.at = at; y.ds = 'manual'; }); }
                catch (er) { delete bg.dataset.busy; b.textContent = '저장'; return alert('날짜를 못 바꿨어요: ' + er.message); }
                delete bg.dataset.busy;
            }
        }
        closeSheet(); toast('고쳤어요');
        if (!VIEW) S.sel.clear();
        redraw();
        if (VIEW) viewBar();
        if (ALBV && !VIEW) albRefresh();
    });
}
function dateSheet(ids) {
    const first = BYID[ids[0]];
    sheet('<h3>날짜 바꾸기 · ' + num(ids.length) + '장</h3><p class="gl-sh-sub">시각은 그대로 두고 날짜만 바꿔요' + (ids.length === 1 ? '' : ' (전부 같은 날로)') + '</p>' +
        '<input type="date" id="gl-din" value="' + first.at.slice(0, 10) + '">' + (ids.length === 1 ? '<input type="time" id="gl-tim" step="1" value="' + first.at.slice(11, 19) + '">' : '') +
        '<div class="gl-sh-btns"><button type="button" data-x="no">취소</button><button type="button" class="pri" data-x="ok">바꾸기</button></div>', async (x, b, bg) => {
        if (x === 'no') return closeSheet();
        const d = $('#gl-din').value, tm = $('#gl-tim') && $('#gl-tim').value; if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return;
        bg.dataset.busy = 1; b.textContent = '저장 중…';
        try { await restructure(ids, it => { it.at = d + 'T' + (tm ? (tm.length === 5 ? tm + ':00' : tm) : it.at.slice(11)); it.ds = 'manual'; }); delete bg.dataset.busy; closeSheet(); toast('날짜를 바꿨어요'); S.sel.clear(); redraw(); }
        catch (er) { delete bg.dataset.busy; b.textContent = '바꾸기'; alert('못 바꿨어요: ' + er.message); }
    });
}
// 달이 바뀌는 고침 (날짜): 원래 달에서 빼고 새 달에 넣기
async function restructure(ids, fn) {
    await flush();
    const before = {}, after = {};
    ids.forEach(id => { const it = BYID[id]; before[id] = it.at.slice(0, 7); fn(it); after[id] = it; });
    const ops = [];
    const rm = {}; ids.forEach(id => { (rm[before[id]] = rm[before[id]] || new Set()).add(id); });
    Object.keys(rm).forEach(m => ops.push({ bid: B.id, m, fn: items => items.filter(x => !rm[m].has(x.id)) }));
    const add = {}; ids.forEach(id => { const m = after[id].at.slice(0, 7); (add[m] = add[m] || []).push(JSON.parse(JSON.stringify(after[id]))); });
    Object.keys(add).forEach(m => ops.push({ bid: B.id, m, fn: items => items.filter(x => !add[m].some(y => y.id === x.id)).concat(add[m]) }));
    await saveMonths('갤러리: 날짜', ops);
}
function moveSheet(ids) {
    const others = (CTX.db().boards || []).filter(x => x.id !== B.id && /^ph-/.test(x.style || ''));
    sheet('<h3>옮기기 · ' + num(ids.length) + '장</h3><p class="gl-sh-sub">다른 사진 갤러리로 · 사진 파일도 그 카테고리 폴더로 같이 옮겨져요</p>' +
        others.map(o => '<button type="button" class="gl-sh-row" data-x="to" data-b="' + esc(o.id) + '">' + esc(o.name) + '<i>' + num(((IDX.cats || {})[o.id] || {}).n || 0) + '장</i></button>').join('') +
        '<button type="button" class="gl-sh-done" data-x="no">취소</button>', async (x, b, bg) => {
        if (x === 'no') return closeSheet();
        if (x !== 'to') return;
        const dest = others.find(o => o.id === b.dataset.b);
        bg.dataset.busy = 1; $$('button', bg).forEach(y => { y.disabled = true; }); b.innerHTML = '옮기는 중…';
        try { await moveTo(ids, dest); delete bg.dataset.busy; closeSheet(); toast(num(ids.length) + '장을 ' + dest.name + '(으)로 옮겼어요'); S.sel.clear(); redraw(); }
        catch (er) { delete bg.dataset.busy; closeSheet(); alert('못 옮겼어요: ' + er.message); }
    });
}
async function ensureDir(b) {
    if (b.gdir) return b.gdir;
    const g = hex(5);
    const res = await bang().commit('글: 카테고리', {}, { 'data/posts.json': { fallback: { boards: [], posts: [] }, mutate(db) {
        const x = (db.boards || []).find(y => y.id === b.id); if (x && !x.gdir) x.gdir = g; return db;
    } } }, null, {});
    const db = res['data/posts.json'], nb = (db.boards || []).find(y => y.id === b.id);
    b.gdir = (nb && nb.gdir) || g;
    CTX.setDb(db);
    return b.gdir;
}
// 다른 갤러리로: 사진 파일은 같은 내용 그대로 새 폴더 이름으로 (다시 안 올림) · 썸네일은 새 묶음으로
async function moveTo(ids, dest) {
    await flush();
    const dir = await ensureDir(dest), items = ids.map(id => BYID[id]);
    const byRepo = {}; items.forEach(it => { (byRepo[it.r] = byRepo[it.r] || []).push(it); });
    const moved = [];
    for (const r of Object.keys(byRepo)) {
        const repo = imgRepo(r), list = byRepo[r];
        const tree = await listTree(repo), files = {};
        const thumbs = await Promise.all(list.map(it => it.tl ? packOf(it).then(p => p.slice(it.to, it.to + it.tl)).catch(() => null) : null));
        const pk = await makePack(thumbs);
        let tp = null;
        if (pk) { tp = dir + '/t/' + hex(10) + '.bin'; files[tp] = await repo.putBlob(await seal(pk.bytes), onWaitGlobal); }
        list.forEach((it, k) => {
            const nf = dir + '/' + it.f.split('/').pop(), sha = tree[it.f];
            if (!sha) throw new Error('사진 파일을 못 찾았어요');
            files[nf] = sha; files[it.f] = null;
            const n = JSON.parse(JSON.stringify(it)); n.f = nf;
            if (tp && pk.off[k]) { n.tp = tp; n.to = pk.off[k][0]; n.tl = pk.off[k][1]; } else { delete n.tp; delete n.to; delete n.tl; }
            moved.push(n);
        });
        await repo.commit('사진: 옮김', files, {}, onWaitGlobal);
    }
    const ops = [], rm = {}, add = {};
    items.forEach(it => { (rm[it.at.slice(0, 7)] = rm[it.at.slice(0, 7)] || new Set()).add(it.id); });
    moved.forEach(n => { (add[n.at.slice(0, 7)] = add[n.at.slice(0, 7)] || []).push(n); });
    Object.keys(rm).forEach(m => ops.push({ bid: B.id, m, fn: a => a.filter(x => !rm[m].has(x.id)) }));
    Object.keys(add).forEach(m => ops.push({ bid: dest.id, m, fn: a => a.filter(x => !add[m].some(y => y.id === x.id)).concat(add[m]) }));
    await saveMonths('갤러리: 옮김', ops);
    items.forEach(it => { delete BYID[it.id]; });
    ITEMS = ITEMS.filter(it => BYID[it.id]);
}
async function listTree(repo) {
    const head = await repo.api('/git/ref/heads/main');
    const c = await repo.api('/git/commits/' + head.object.sha);
    const t = await repo.api('/git/trees/' + c.tree.sha + '?recursive=1');
    const out = {}; (t.tree || []).forEach(e => { if (e.type === 'blob') out[e.path] = e.sha; });
    Object.defineProperty(out, '_head', { value: head.object.sha });
    return out;
}

/* ---------------- 진짜 지우기: 목록에서 빼고 → 사진 저장소를 '지금 남은 것만' 한 장으로 접기 ---------------- */
let PURGING = false;
async function purge(ids, ask) {
    if (PURGING || !ids.length) return;
    if (ask && !confirm(num(ids.length) + '장을 진짜로 지울까요?\n사진 저장소에서도 지워져서 용량이 돌아와요 (되살릴 수 없어요)')) return;
    if (!tok()) return alert('지우려면 토큰이 필요해요 (자물쇠)');
    PURGING = true; toast('지우는 중…', 0);
    try {
        await flush();
        const kill = new Set(ids), gone = ITEMS.filter(i => kill.has(i.id));
        const ms = {}; gone.forEach(i => { ms[i.at.slice(0, 7)] = 1; });
        const freed = {}; gone.forEach(i => { freed[i.r] = (freed[i.r] || 0) - (i.sz || 0); });
        await saveMonths('갤러리: 비우기', Object.keys(ms).map(m => ({ bid: B.id, m, fn: a => a.filter(x => !kill.has(x.id)) })), freed);
        ITEMS = ITEMS.filter(i => !kill.has(i.id)); gone.forEach(i => { delete BYID[i.id]; });
        // 남은 사진이 쓰는 파일 빼고, 이 카테고리 폴더 안 파일은 지움 (실패했던 업로드 찌꺼기도 같이)
        const used = new Set(); ITEMS.forEach(i => { used.add(i.r + '/' + i.f); if (i.tp) used.add(i.r + '/' + i.tp); });
        const repos = new Set(gone.map(i => i.r)); ITEMS.forEach(i => repos.add(i.r));
        for (const r of repos) await squash(imgRepo(r), p => B.gdir && p.indexOf(B.gdir + '/') === 0 && !used.has(r + '/' + p));
        toast(num(gone.length) + '장을 지웠어요 · 용량은 GitHub 이 정리하면서 며칠 안에 돌아와요');
    } catch (e) { console.error(e); toast(''); alert('다 못 지웠어요: ' + e.message); }
    PURGING = false;
    redraw();
}
// 기록 없이 한 장으로: 지울 파일을 뺀 지금 상태로 부모 없는 커밋 → 가지를 그걸로 (지운 사진은 어디에도 안 남음)
async function squash(repo, shouldDel) {
    for (let k = 0; k < 3; k++) {
        const tree = await listTree(repo), head = tree._head;
        const del = Object.keys(tree).filter(shouldDel);
        const commit = await repo.api('/git/commits/' + head);
        const body = del.length ? { base_tree: commit.tree.sha, tree: del.map(p => ({ path: p, mode: '100644', type: 'blob', sha: null })) } : null;
        const nt = body ? await repo.api('/git/trees', { method: 'POST', body }) : { sha: commit.tree.sha };
        const nc = await repo.api('/git/commits', { method: 'POST', body: { message: '사진: 정리', tree: nt.sha, parents: [] } });
        const now = await repo.api('/git/ref/heads/main');
        if (now.object.sha !== head) continue;   // 그사이 다른 기기가 올렸으면 처음부터 다시
        await repo.api('/git/refs/heads/main', { method: 'PATCH', body: { sha: nc.sha, force: true } });
        return;
    }
    throw new Error('사진 저장소가 계속 바뀌어서 정리를 못 했어요 · 잠시 뒤 다시');
}
// 휴지통 30일 지난 것: 들어올 때 조용히
function autoPurge() {
    if (!tok() || !unlocked()) return;
    const lim = localISO(new Date(Date.now() - TRASH_DAYS * 864e5));
    const old = ITEMS.filter(i => i.del && i.del < lim).map(i => i.id);
    if (old.length) setTimeout(() => purge(old, false), 3000);
}

/* ---------------- 크게 보기 ---------------- */
let VIEW = null;
const EASE = 'cubic-bezier(.22,1,.36,1)';
function openView(i, from) {
    const head = feed.list[i]; if (!head) return;
    if (head.al && ALB[head.al] && ALB[head.al].length > 1) return openAlbum(head.al, from);   // 사진첩 = 글처럼 세로로
    showView(feed.list, i, from);
}
function showView(list, i, from, alb) {
    VIEW = { list, i, alb: !!alb, first: true };
    let v = document.getElementById('gl-view');
    if (!v) {
        v = document.createElement('div'); v.id = 'gl-view';
        v.innerHTML = '<div class="gv-top"><span class="gv-when"></span><span class="gv-pos"></span><button type="button" data-v="close" aria-label="닫기">' + ic('x') + '</button></div>' +
            '<div class="gv-stage"><button type="button" class="gv-nav gv-prev" data-v="prev" aria-label="이전">' + ic('left') + '</button><div class="gv-imgw"><img class="gv-img" alt=""><button type="button" class="gv-info" data-v="info" aria-label="이미지 정보 (NovelAI)" hidden>' + ic('info') + '</button></div>' +
            '<button type="button" class="gv-nav gv-next" data-v="next" aria-label="다음">' + ic('right') + '</button></div>' +
            '<div class="gv-bar"></div><div class="gv-ins" hidden></div>';
        document.body.appendChild(v);
        v.addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (b) viewAct(b.dataset.v, b); });
        const stage = v.querySelector('.gv-stage'), img = v.querySelector('.gv-img');
        // 사진 옆 검은 곳 누르면 닫기
        stage.addEventListener('click', e => { if (e.target === stage || e.target.classList.contains('gv-imgw')) viewAct('close'); });
        // 옆으로 밀기 = 넘기기 · 위/아래로 밀기 = 닫기 (손가락 따라 움직임)
        let sx = 0, sy = 0, mode = '';
        stage.addEventListener('touchstart', e => { if (e.touches.length > 1) { mode = 'x'; return; } sx = e.touches[0].clientX; sy = e.touches[0].clientY; mode = ''; }, { passive: true });
        stage.addEventListener('touchmove', e => {
            if (mode === 'x' || e.touches.length > 1) return;
            const dx = e.touches[0].clientX - sx, dy = e.touches[0].clientY - sy;
            if (!mode && Math.abs(dx) + Math.abs(dy) > 10) mode = Math.abs(dy) > Math.abs(dx) * 1.2 ? 'y' : 'h';
            if (mode === 'y') { e.preventDefault(); const k = Math.min(1, Math.abs(dy) / 380); img.style.transform = 'translateY(' + dy + 'px) scale(' + (1 - k * 0.12) + ')'; v.style.backgroundColor = 'rgba(13,13,15,' + (1 - k * 0.85) + ')'; v.classList.add('gv-drag'); }
            if (mode === 'h') { img.style.transform = 'translateX(' + dx * 0.5 + 'px)'; }
        }, { passive: false });
        stage.addEventListener('touchend', e => {
            const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy, m = mode; mode = '';
            v.classList.remove('gv-drag');
            if (m === 'y' && Math.abs(dy) > 90) return viewAct('close');
            if (m === 'h' && Math.abs(dx) > 50 && VIEW && (dx < 0 ? VIEW.i < VIEW.list.length - 1 : VIEW.i > 0)) { img.style.transform = ''; return viewAct(dx < 0 ? 'next' : 'prev'); }
            if (img.style.transform) { const t0 = img.style.transform, b0 = v.style.backgroundColor; img.style.transform = ''; v.style.backgroundColor = ''; img.animate([{ transform: t0 }, { transform: 'none' }], { duration: 420, easing: EASE }); if (b0) v.animate([{ backgroundColor: b0 }, { backgroundColor: 'rgb(13,13,15)' }], { duration: 300, easing: 'ease-out' }); }
        });
    }
    v._tok = (v._tok || 0) + 1;
    document.documentElement.classList.add('gv-on');
    v.hidden = false; v.style.backgroundColor = '';
    const img = v.querySelector('.gv-img'); img.style.transform = '';
    const fim = from && from.querySelector('img');
    if (fim && fim.src) img.src = fim.src; else img.removeAttribute('src');
    try { history.pushState({ gv: 1 }, '', location.href); } catch (e) {}
    viewShow();
    // 들어갈 때: 누른 사진 자리에서 부드럽게 커지며
    v.animate([{ backgroundColor: 'rgba(13,13,15,0)' }, { backgroundColor: 'rgba(13,13,15,1)' }], { duration: 340, easing: 'ease-out' });
    $$('.gv-top, .gv-bar', v).forEach(x => x.animate([{ opacity: 0, transform: 'translateY(' + (x.classList.contains('gv-top') ? -10 : 10) + 'px)' }, { opacity: 1, transform: 'none' }], { duration: 480, delay: 80, easing: EASE, fill: 'backwards' }));
    const r0 = KIND() !== 'cap' && from && from.getBoundingClientRect();   // 캡처는 확대 움직임 없이 (그냥 나타남)
    const go = () => {
        const r1 = img.getBoundingClientRect();
        if (r0 && r0.width && r1.width) {
            const sc = r0.width / r1.width, dx = (r0.left + r0.width / 2) - (r1.left + r1.width / 2), dy = (r0.top + r0.height / 2) - (r1.top + r1.height / 2);
            img.animate([{ transform: 'translate(' + dx + 'px,' + dy + 'px) scale(' + sc + ')', opacity: 0.6 }, { transform: 'none', opacity: 1 }], { duration: 520, easing: EASE });
        } else img.animate(KIND() === 'cap' ? [{ opacity: 0 }, { opacity: 1 }] : [{ transform: 'scale(.94)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: KIND() === 'cap' ? 220 : 420, easing: EASE });
    };
    if (img.src && img.decode) img.decode().then(go, go); else requestAnimationFrame(go);
}
let selfBack = 0;   // 우리가 부른 history.back() 은 한 번 건너뜀 (사진첩 안 큰 보기 닫을 때 사진첩까지 닫히던 것)
const goBack = () => { selfBack++; try { history.back(); } catch (e) { selfBack--; } };
window.addEventListener('popstate', () => { if (selfBack) { selfBack--; return; } if (VIEW) closeView(true); else if (ALBV) closeAlb(true); });
document.addEventListener('keydown', e => {
    if (document.getElementById('gl-sheet')) return;
    if (!VIEW) { if (ALBV && e.key === 'Escape') closeAlb(); return; }
    if (e.key === 'Escape') viewAct('close'); if (e.key === 'ArrowRight') viewAct('next'); if (e.key === 'ArrowLeft') viewAct('prev');
});
function closeView(fromPop) {
    const v = document.getElementById('gl-view'), was = VIEW; VIEW = null;
    if (!fromPop && was) goBack();
    if (!v || !was) return;
    const tok = v._tok, img = v.querySelector('.gv-img'), it = was.list[was.i];
    const tgt = it && (ALBV ? $('.ga-ph[data-id="' + it.id + '"]', ALBV.el) : ROOT && $('.gl-c[data-id="' + it.id + '"]', ROOT));
    const cap = KIND() === 'cap', r1 = img.getBoundingClientRect(), r0 = !cap && tgt && tgt.getBoundingClientRect(), vis = r0 && r0.width && r0.bottom > 0 && r0.top < innerHeight;
    const t0 = img.style.transform || 'none', b0 = getComputedStyle(v).backgroundColor;
    const an = [v.animate([{ backgroundColor: b0 }, { backgroundColor: 'rgba(13,13,15,0)' }], { duration: 300, easing: 'ease-in', fill: 'forwards' })];
    $$('.gv-top, .gv-bar, .gv-ins', v).forEach(x => an.push(x.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180, fill: 'forwards' })));
    if (vis && r1.width) {
        const sc = r0.width / r1.width, dx = (r0.left + r0.width / 2) - (r1.left + r1.width / 2), dy = (r0.top + r0.height / 2) - (r1.top + r1.height / 2);
        an.push(img.animate([{ transform: t0, opacity: 1 }, { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(' + sc + ')', opacity: 0.4 }], { duration: 380, easing: EASE, fill: 'forwards' }));
    } else an.push(img.animate(cap ? [{ transform: t0, opacity: 1 }, { transform: t0, opacity: 0 }] : [{ transform: t0, opacity: 1 }, { transform: t0 + ' scale(.9)', opacity: 0 }], { duration: cap ? 200 : 260, easing: EASE, fill: 'forwards' }));
    if (!ALBV) document.documentElement.classList.remove('gv-on');
    Promise.all(an.map(x => x.finished)).catch(() => {}).then(() => {
        an.forEach(x => x.cancel());
        if (v._tok !== tok || VIEW) return;
        v.hidden = true; img.removeAttribute('src'); img.style.transform = ''; v.style.backgroundColor = ''; v.querySelector('.gv-ins').hidden = true;
    });
    if (ALBV) albRefresh();
}
async function viewShow() {
    const v = document.getElementById('gl-view'), it = VIEW.list[VIEW.i], img = v.querySelector('.gv-img');
    const dt = new Date(it.at);
    v.querySelector('.gv-when').textContent = it.at.slice(0, 10).replace(/-/g, '. ') + ' (' + WEEK[dt.getDay()] + ') ' + it.at.slice(11, 16) + (tripOn() && TR.placeText(it) ? ' · ' + TR.placeText(it) : '');
    v.querySelector('.gv-pos').textContent = (VIEW.alb ? '사진첩 ' : '') + num(VIEW.i + 1) + ' / ' + num(VIEW.list.length);
    v.querySelector('.gv-ins').hidden = true;
    const info = v.querySelector('.gv-info'); info.hidden = !(it.o && it.ai);   // AI 정보 있는 원본만
    if (it.o && it.ai && !CHK.has(it.id)) { CHK.add(it.id); realAi(it).then(ok => { if (ok) return; patch([it.id], y => { delete y.ai; }); if (VIEW && VIEW.list[VIEW.i] === it) info.hidden = true; }); }
    v.querySelector('.gv-prev').disabled = VIEW.i <= 0; v.querySelector('.gv-next').disabled = VIEW.i >= VIEW.list.length - 1;
    viewBar();
    if (VIEW.first) VIEW.first = false;
    else { img.classList.add('ld'); img.removeAttribute('src'); img.animate([{ opacity: 0.2, transform: 'translateX(' + (VIEW.dir || 0) * 28 + 'px)' }, { opacity: 1, transform: 'none' }], { duration: 380, easing: EASE }); }
    thumbOf(it).then(u => { if (VIEW && VIEW.list[VIEW.i] === it && !img.src) img.src = u; }).catch(() => {});
    const seq = (viewShow.n = (viewShow.n || 0) + 1);
    try { const u = await fullUrl(it); if (seq === viewShow.n && VIEW) { img.src = u; img.classList.remove('ld'); } }
    catch (e) { if (seq === viewShow.n) toast('원본을 못 불러왔어요'); }
    [VIEW && VIEW.list[VIEW.i + 1], VIEW && VIEW.list[VIEW.i - 1]].forEach(n => { if (n) fullUrl(n).catch(() => {}); });   // 옆 사진 미리
}
const CHK = new Set();   // 이번에 확인한 'AI 정보 있음' 표시
async function realAi(it) { try { const b = await fullBytes(it), m = await pngText(b); if (m.Comment || m.parameters) return true; return !!(await stealth(b, it.ft)); } catch (e) { return true; } }
function viewBar() {
    const v = document.getElementById('gl-view'); if (!v || !VIEW) return;
    const it = VIEW.list[VIEW.i];
    v.querySelector('.gv-bar').innerHTML =
        (it.title || it.memo ? '<div class="gv-cap">' + (it.title ? '<b>' + esc(it.title) + '</b>' : '') + (it.memo ? '<p>' + esc(it.memo).replace(/\n/g, '<br>') + '</p>' : '') + '</div>' : '') +
        '<div class="gv-tags">' + (it.tags || []).map(t => '<button type="button" class="gl-chip on" data-v="tagf" data-t="' + esc(t) + '">#' + esc(t) + '</button>').join('') + '<button type="button" class="gl-chip add" data-v="tag">＋ 태그</button></div>' +
        '<div class="gv-acts">' +
          '<button type="button" data-v="fav" class="' + (it.fav ? 'on' : '') + '">' + ic('heart') + '<span>하트</span></button>' +
          '<button type="button" data-v="bm" class="' + (it.bm ? 'on' : '') + '">' + ic('bm') + '<span>북마크</span></button>' +
          '<button type="button" data-v="save">' + ic('save') + '<span>' + (it.o ? '원본 저장' : '저장') + '</span></button>' +
          '<button type="button" data-v="copy">' + ic('copy') + '<span>복사</span></button>' +
          '<button type="button" data-v="edit">' + ic('pen') + '<span>수정</span></button>' +
          '<button type="button" data-v="more">' + ic('more') + '<span>더보기</span></button>' +
        '</div>';
}
async function viewAct(a, b) {
    if (!VIEW) return;
    const it = VIEW.list[VIEW.i];
    if (a === 'close') return closeView();
    if (a === 'prev' && VIEW.i > 0) { VIEW.i--; VIEW.dir = -1; return viewShow(); }
    if (a === 'next' && VIEW.i < VIEW.list.length - 1) { VIEW.i++; VIEW.dir = 1; return viewShow(); }
    if (a === 'bm') return setBm([it.id], !it.bm);
    if (a === 'fav') return setFav([it.id], !it.fav);
    if (a === 'tag') return tagSheet([it.id]);
    if (a === 'edit') return editSheet([it.id]);
    if (a === 'tagf') { closeView(); S.tag = b.dataset.t; S.tags = true; S.mon = null; draw(); window.scrollTo(0, ROOT.getBoundingClientRect().top + window.scrollY - 10); return; }
    if (a === 'info') return inspect(it);
    if (a === 'save') return saveOrig(it);
    if (a === 'copy') return copyImg(it);
    if (a === 'more') {
        return sheet('<h3>' + esc(it.at.replace('T', ' ')) + '</h3><p class="gl-sh-sub">' + [it.name, it.w && it.h ? it.w + ' × ' + it.h : '', it.sz ? (it.sz / 1048576).toFixed(2) + 'MB' : '', it.o ? '원본' : '보기용'].filter(Boolean).map(esc).join(' · ') + '</p>' +
            '<button type="button" class="gl-sh-row" data-x="date">날짜 바꾸기</button>' + (tripOn() ? '<button type="button" class="gl-sh-row" data-x="place">장소 바꾸기</button>' : '') +
            (it.al && VIEW.alb ? (VIEW.i ? '<button type="button" class="gl-sh-row" data-x="cover">사진첩 대표로</button>' : '') + '<button type="button" class="gl-sh-row" data-x="out">사진첩에서 빼기 (낱장으로)</button>' : '') + (it.del ? '<button type="button" class="gl-sh-row" data-x="restore">되살리기</button>' : '<button type="button" class="gl-sh-row warn" data-x="del">휴지통으로</button>') +
            '<button type="button" class="gl-sh-done" data-x="no">닫기</button>', x => {
            closeSheet();
            if (x === 'date') return dateSheet([it.id]);
            if (x === 'place') return TR.placeSheet([it.id]);
            if (x === 'cover') { patch(ITEMS.filter(y => y.al === it.al).map(y => y.id), y => { delete y.ac; }); patch([it.id], y => { y.ac = 1; }); VIEW.list.splice(VIEW.i, 1); VIEW.list.unshift(it); VIEW.i = 0; toast('대표 사진으로 바꿨어요'); viewShow(); return redraw(); }
            if (x === 'out') {
                const rest = VIEW.list.filter(y => y !== it);
                patch([it.id].concat(rest.length === 1 ? [rest[0].id] : []), y => { delete y.al; delete y.ac; });
                toast('낱장으로 뺐어요'); VIEW.list.splice(VIEW.i, 1); if (VIEW.list.length < 2) { closeView(); return redraw(); }
                VIEW.i = Math.min(VIEW.i, VIEW.list.length - 1); viewShow(); return redraw();
            }
            if (x === 'del' || x === 'restore') { patch([it.id], y => { if (x === 'del') y.del = localISO(new Date()); else delete y.del; }); toast(x === 'del' ? '휴지통으로 옮겼어요' : '되살렸어요'); VIEW.list.splice(VIEW.i, 1); if (!VIEW.list.length) { closeView(); return redraw(); } VIEW.i = Math.min(VIEW.i, VIEW.list.length - 1); viewShow(); redraw(); }
        });
    }
}
const EXT = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/gif': 'gif', 'image/heic': 'heic', 'image/avif': 'avif' };
// 원본 바이트 그대로 (메타데이터 · AI 정보 살아 있음) · 휴대폰은 공유 시트 → '이미지 저장'
async function saveOrig(it) {
    try {
        const b = await fullBytes(it);
        const name = (it.name && /\.[a-z0-9]{2,5}$/i.test(it.name) ? it.name : 'bang-' + it.at.replace(/\D/g, '').slice(0, 14) + '.' + (EXT[it.ft] || 'png'));
        const file = new File([b], name, { type: it.ft || 'image/png' });
        if (navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === 'AbortError') return; } }
        const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = name; document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    } catch (e) { alert('저장 못 했어요: ' + e.message); }
}
async function copyImg(it) {
    try {
        const png = fullBytes(it).then(async b => {
            if (it.ft === 'image/png') return new Blob([b], { type: 'image/png' });
            const bmp = await createImageBitmap(new Blob([b], { type: it.ft })); const c = document.createElement('canvas'); c.width = bmp.width; c.height = bmp.height; c.getContext('2d').drawImage(bmp, 0, 0);
            return new Promise(r => c.toBlob(r, 'image/png'));
        });
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': png })]);
        toast('이미지를 복사했어요');
    } catch (e) { toast('이 브라우저는 이미지 복사가 안 돼요 · 원본 저장을 써 주세요'); }
}

/* ---------------- NovelAI 정보 (novelai.net/inspect 처럼) ---------------- */
const td = new TextDecoder('utf-8');
const ascii = (b, s, n) => { let o = ''; for (let i = s; i < s + n && i < b.length; i++) o += String.fromCharCode(b[i]); return o; };
const u32 = (b, i) => ((b[i] << 24) >>> 0) + (b[i + 1] << 16) + (b[i + 2] << 8) + b[i + 3];
async function inflate(bytes, fmt) { const s = new Blob([bytes]).stream().pipeThrough(new DecompressionStream(fmt)); return new Uint8Array(await new Response(s).arrayBuffer()); }
async function pngText(b) {
    const out = {};
    if (!(b[0] === 0x89 && ascii(b, 1, 3) === 'PNG')) return out;
    let p = 8;
    while (p + 8 < b.length) {
        const len = u32(b, p), type = ascii(b, p + 4, 4), d = b.subarray(p + 8, p + 8 + len);
        if (type === 'tEXt') { const z = d.indexOf(0); if (z > 0) out[ascii(d, 0, z)] = td.decode(d.subarray(z + 1)); }
        if (type === 'zTXt') { const z = d.indexOf(0); if (z > 0) try { out[ascii(d, 0, z)] = td.decode(await inflate(d.subarray(z + 2), 'deflate')); } catch (e) {} }
        if (type === 'iTXt') {
            const z = d.indexOf(0); if (z > 0) {
                const key = ascii(d, 0, z), comp = d[z + 1]; let q = z + 3;
                q = d.indexOf(0, q) + 1; q = d.indexOf(0, q) + 1;   // 언어 · 번역 키
                try { out[key] = td.decode(comp ? await inflate(d.subarray(q), 'deflate') : d.subarray(q)); } catch (e) {}
            }
        }
        if (type === 'IEND') break;
        p += 12 + len;
    }
    return out;
}
// 글자 칸이 지워진 PNG: 투명도 맨 끝 비트에 숨긴 정보 (stealth_pnginfo / pngcomp)
async function stealth(bytes, type) {
    try {
        const bmp = await createImageBitmap(new Blob([bytes], { type }));
        const w = bmp.width, h = bmp.height, c = document.createElement('canvas'); c.width = w; c.height = h;
        const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(bmp, 0, 0);
        const px = g.getImageData(0, 0, w, h).data;
        let bit = 0;
        const read = n => { const o = new Uint8Array(n); for (let k = 0; k < n * 8; k++, bit++) { const x = Math.floor(bit / h), y = bit % h; if (x >= w) throw 0; o[k >> 3] |= (px[(y * w + x) * 4 + 3] & 1) << (7 - (k & 7)); } return o; };
        const magic = ascii(read(15), 0, 15);
        if (magic !== 'stealth_pnginfo' && magic !== 'stealth_pngcomp') return null;
        const lb = read(4), nbits = u32(lb, 0), data = read(Math.ceil(nbits / 8));
        const txt = td.decode(magic === 'stealth_pngcomp' ? await inflate(data, 'gzip') : data);
        return JSON.parse(txt);
    } catch (e) { return null; }
}
const SAMPLER = { k_euler_ancestral: 'Euler Ancestral', k_euler: 'Euler', k_dpmpp_2s_ancestral: 'DPM++ 2S Ancestral', k_dpmpp_2m_sde: 'DPM++ 2M SDE', k_dpmpp_2m: 'DPM++ 2M', k_dpmpp_sde: 'DPM++ SDE', ddim_v3: 'DDIM', ddim: 'DDIM' };
const REQ = { PromptGenerateRequest: 'Text to Image', Img2ImgRequest: 'Image to Image', NativeInfillingRequest: 'Inpainting', ImageGenerateRequest: 'Text to Image' };
const UCP = { 0: 'Heavy', 1: 'Light', 2: 'Furry Focus', 3: 'Human Focus', 4: 'None' };
async function inspect(it) {
    const v = document.getElementById('gl-view'), box = v.querySelector('.gv-ins');
    box.hidden = false; box.innerHTML = '<div class="gi-load">정보 읽는 중…</div>';
    let meta = {};
    try {
        const b = await fullBytes(it);
        meta = await pngText(b);
        if (!meta.Comment) { const s = await stealth(b, it.ft); if (s) meta = Object.assign({}, s, meta); }
    } catch (e) {}
    let c = meta.Comment; if (typeof c === 'string') { try { c = JSON.parse(c); } catch (e) { c = null; } }
    if (!c || typeof c !== 'object') {
        if (it.ai && !Object.keys(meta).length) { patch([it.id], y => { delete y.ai; }); const ib = $('.gv-info'); if (ib) ib.hidden = true; }
        box.innerHTML = '<div class="gi"><div class="gi-head"><b>이미지 정보</b><button type="button" data-g="close">' + ic('x') + '</button></div><div class="gi-none">NovelAI 정보가 없어요' +
            '</div>' +
            (Object.keys(meta).length ? rawBox(meta) : '') + fileBox(it, false) + '</div>';
        return wireIns(box, meta, c);
    }
    const v4 = c.v4_prompt && c.v4_prompt.caption, v4n = c.v4_negative_prompt && c.v4_negative_prompt.caption;
    const prompt = (v4 && v4.base_caption) || c.prompt || meta.Description || '';
    const uc = (v4n && v4n.base_caption) || c.uc || c.negative_prompt || '';
    const chars = ((v4 && v4.char_captions) || []).map((x, k) => ({ p: x.char_caption || '', u: (((v4n && v4n.char_captions) || [])[k] || {}).char_caption || '' }));
    const src = String(meta.Source || '').replace(/\s+[0-9A-F]{8}$/i, '');
    const row = (k, val) => val === '' || val == null ? '' : '<div class="gi-row"><span>' + k + '</span><b data-g="cp" data-v="' + esc(val) + '">' + esc(val) + '</b></div>';
    const simple =
        '<div class="gi-sec"><h4>Prompt</h4>' + pbox('Prompt', prompt) + (uc ? pbox('Undesired Content', uc) : '') + '</div>' +
        chars.map((x, k) => '<div class="gi-sec"><h4>Character ' + (k + 1) + '</h4>' + pbox('Prompt', x.p) + (x.u ? pbox('Undesired Content', x.u) : '') + '</div>').join('') +
        '<div class="gi-sec"><h4>Generation</h4><div class="gi-tbl">' +
            row('Model', src || meta.Software || '') + row('Request Type', REQ[c.request_type] || (c.image || c.strength ? 'Image to Image' : 'Text to Image')) +
            row('Resolution', c.width && c.height ? c.width + ' × ' + c.height : '') + row('Seed', c.seed) + row('Steps', c.steps) +
            row('Sampler', SAMPLER[c.sampler] || c.sampler) + row('Noise Schedule', c.noise_schedule) +
            row('Quality Tags', c.qualityToggle == null ? '' : c.qualityToggle ? 'On' : 'None') + row('UC Preset', c.ucPreset == null ? '' : UCP[c.ucPreset] || c.ucPreset) +
            (c.strength != null && (c.image || c.request_type === 'Img2ImgRequest') ? row('Strength', c.strength) + row('Noise', c.noise) : '') +
            (c.skip_cfg_above_sigma ? row('Variety+', 'On') : '') +
        '</div><div class="gi-tbl gi-guid"><div class="gi-sub">Guidance</div>' + row('Prompt Guidance', c.scale) + row('Prompt Guidance Rescale', c.cfg_rescale) + '</div></div>' +
        fileBox(it, !!c.signed_hash);
    box.innerHTML = '<div class="gi"><div class="gi-head"><div class="gi-tabs"><button type="button" class="on" data-g="t1">Simplified</button><button type="button" data-g="t2">Raw Parameters</button></div><button type="button" data-g="close" aria-label="닫기">' + ic('x') + '</button></div>' +
        '<div class="gi-p1">' + simple + '</div><div class="gi-p2" hidden>' + rawBox(Object.assign({}, meta, { Comment: c })) + '</div></div>';
    wireIns(box, meta, c);
}
function pbox(label, text) {
    return '<div class="gi-box"><div class="gi-bh"><span>' + label + '</span><button type="button" data-g="cp" data-v="' + esc(text) + '" aria-label="복사">' + ic('copy') + '</button></div><div class="gi-txt">' + hiPrompt(text) + '</div></div>';
}
function rawBox(meta) {
    const txt = JSON.stringify(meta, null, 2);
    return '<div class="gi-box"><div class="gi-bh"><span>Raw</span><button type="button" data-g="cp" data-v="' + esc(txt) + '" aria-label="복사">' + ic('copy') + '</button></div><pre class="gi-raw">' + esc(txt) + '</pre></div>';
}
function fileBox(it, signed) {
    return '<div class="gi-sec gi-file"><h4>File' + (signed ? '<span class="gi-sig">✓ Signed by NovelAI</span>' : '') + '</h4><div class="gi-fname">' + esc(it.name || '(이름 없음)') + '</div></div>';
}
function wireIns(box) {
    box.onclick = e => {
        const b = e.target.closest('[data-g]'); if (!b) return;
        const g = b.dataset.g;
        if (g === 'close') box.hidden = true;
        if (g === 't1' || g === 't2') { $$('.gi-tabs button', box).forEach(x => x.classList.toggle('on', x === b)); $('.gi-p1', box).hidden = g !== 't1'; $('.gi-p2', box).hidden = g !== 't2'; }
        if (g === 'cp') {
            const t = b.dataset.v;
            (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => { b.classList.add('ok'); toast('복사했어요'); setTimeout(() => b.classList.remove('ok'), 1200); })
                .catch(() => { const ta = document.createElement('textarea'); ta.value = t; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); toast('복사했어요'); });
        }
    };
}
// 가중치 색: 2::…:: (1보다 크면 붉게 · 작거나 음수면 푸르게 · 끝 :: 초록) · {강조} 붉게 · [약하게] 푸르게
function hiPrompt(s) {
    s = String(s || ''); let out = '', i = 0;
    const re = /(-?\d+(?:\.\d+)?)::/y;
    while (i < s.length) {
        re.lastIndex = i;
        const m = (i === 0 || /[\s,(\[{]/.test(s[i - 1])) ? re.exec(s) : null;
        if (m) {
            const end = s.indexOf('::', i + m[0].length), w = parseFloat(m[1]);
            const body = end < 0 ? s.slice(i + m[0].length) : s.slice(i + m[0].length, end);
            const cls = w > 1 ? 'up' : w < 1 ? 'dn' : 'eq';
            out += '<span class="gw ' + cls + '"><span class="gw-n">' + esc(m[0]) + '</span>' + hiBr(body) + '</span>' + (end < 0 ? '' : '<span class="gw-e">::</span>');
            i = end < 0 ? s.length : end + 2;
            continue;
        }
        const nx = s.slice(i).search(/(^|[\s,(\[{])-?\d+(?:\.\d+)?::/);
        const stop = nx < 0 ? s.length : i + nx + (/[\s,(\[{]/.test(s[i + nx]) && !(i + nx === 0) ? 1 : 0);
        const chunk = s.slice(i, stop === i ? i + 1 : stop);
        out += hiBr(chunk); i += chunk.length;
    }
    return out.replace(/\n/g, '<br>');
}
function hiBr(t) {
    return esc(t).replace(/(\{+)([^{}]*?)(\}+)/g, '<span class="gb up">$1$2$3</span>').replace(/(\[+)([^\[\]]*?)(\]+)/g, '<span class="gb dn">$1$2$3</span>');
}

/* ---------------- 올리기 (흰 화면 · 끌어다 놓기 · 붙여넣기 · 여러 장) ---------------- */
let UP = null;   // { bid, total, done, added[], running, err, t0, msg }
function photoBoards() { const l = ((CTX && CTX.db().boards) || []).filter(x => /^ph-/.test(x.style || '')); return B && !l.some(x => x.id === B.id) ? [B].concat(l) : l; }
function startPick() {
    if (!tok()) return alert('먼저 자물쇠를 눌러 GitHub 토큰을 넣어 주세요');
    if (!unlocked()) return alert('잠금이 풀린 상태에서만 올릴 수 있어요 (사진은 항상 암호화돼서 올라가요)');
    if (UP && UP.running) return alert('앞에 올리던 게 끝나면 다시 해 주세요 (' + num(UP.done) + ' / ' + num(UP.total) + ')');
    openUploader();
}
let UPS = null;   // 올리기 화면 상태 { files, rows, bid, stop }
function openUploader() {
    UPS = { rows: null, bid: B.id };
    const bg = sheet(
        '<div class="gu">' +
          '<div class="gu-tabs"><a href="#write" data-x="write">새 글</a><button type="button" class="on">갤러리</button><span class="gl-sp"></span><button type="button" class="gu-x" data-x="no" aria-label="닫기">' + ic('x') + '</button></div>' +
          '<h3 class="gu-h"><span>갤러리에 이미지 추가</span></h3>' +
          '<label class="gu-drop" id="gu-drop"><input type="file" id="gu-file" accept="image/*" multiple hidden>' +
            '<span class="gu-ico">' + ic('up') + '</span><b>사진을 끌어다 놓거나 눌러서 고르기</b>' +
            '<small>여러 장 한 번에 (몇 천 장도) · 붙여넣기(⌘V)도 돼요 · 전부 암호화해서 올라가요<br>똑같은 사진은 저절로 빠지고, 거의 같은 사진도 알려 드려요</small></label>' +
          '<div class="gu-scan" id="gu-scan" hidden></div>' +
          '<div class="gu-f"><span class="gu-l">어디</span><select id="gu-where">' + photoBoards().map(x => '<option value="' + esc(x.id) + '"' + (x.id === B.id ? ' selected' : '') + '>' + esc(x.name) + ' · ' + styleTag(x) + (keepOrig(x) ? ' · 원본' : '') + '</option>').join('') + '</select>' +
            '<label class="gu-pill"><input type="checkbox" id="gu-fav"><span>♡ 전부 하트</span></label></div>' +
          '<div class="gu-f"><span class="gu-l">제목</span><input id="gu-title" placeholder="이미지 제목 (선택) — 여러 장이면 모두 같은 제목" autocomplete="off"></div>' +
          '<div class="gu-f"><span class="gu-l">태그</span><input id="gu-tags" placeholder="태그 (선택) — 쉼표나 띄어쓰기로, 예: 하시온, 카톡" autocomplete="off"></div>' +
          '<div class="gu-f"><span class="gu-l">썸네일</span><span class="gu-pos" id="gu-pos"><span class="gu-note">한 장을 골랐을 때 위치를 정할 수 있어요</span></span></div>' +
          '<div class="gu-btns"><button type="button" class="gu-go" data-x="go" disabled>업로드</button><button type="button" class="gu-no" data-x="no">취소</button></div>' +
        '</div>', (x, b, bg) => {
            if (x === 'no') { if (UPS) UPS.stop = true; UPS = null; return closeSheet(); }
            if (x === 'write') { UPS = null; closeSheet(); return; }
            if (x === 'go') return goUpload(bg);
            if (x === 'simtoggle') { UPS.skipSim = b.checked; return upSummary(); }
            if (x === 'albtoggle') { UPS.album = b.checked; return upSummary(); }
            if (x === 'cover' && UPS.album) { UPS.cover = b.dataset.id; return upSummary(); }
        });
    bg.classList.add('gu-bg');
    const drop = $('#gu-drop', bg), fin = $('#gu-file', bg);
    fin.onchange = () => { const f = Array.from(fin.files || []); fin.value = ''; if (f.length) scanFiles(f); };
    ['dragenter', 'dragover'].forEach(t => drop.addEventListener(t, e => { e.preventDefault(); drop.classList.add('over'); }));
    ['dragleave', 'drop'].forEach(t => drop.addEventListener(t, e => { e.preventDefault(); drop.classList.remove('over'); }));
    drop.addEventListener('drop', e => { const f = Array.from(e.dataTransfer.files || []).filter(x => /^image\//.test(x.type)); if (f.length) scanFiles(f); });
    $('#gu-where', bg).onchange = e => { UPS.bid = e.target.value; if (UPS.files) scanFiles(UPS.files); };
}
document.addEventListener('paste', e => {
    if (!UPS || !document.getElementById('gu-drop')) return;
    const f = Array.from((e.clipboardData && e.clipboardData.files) || []).filter(x => /^image\//.test(x.type));
    if (f.length) { e.preventDefault(); scanFiles(f); }
});
// 다른 갤러리에 올릴 땐 그 갤러리 사진 목록 (중복 확인용)
async function itemsOf(bid) {
    if (B && bid === B.id) return ITEMS;
    const months = Object.keys(((IDX.cats || {})[bid] || {}).months || {});
    const got = await Promise.all(months.map(m => netLim(() => bang().readJSON(monthPath(bid, m), { items: [] }))));
    return [].concat.apply([], got.map(x => x.items || []));
}
async function scanFiles(files) {
    const st = UPS; if (!st) return;
    st.files = files; st.rows = null; st.stop = false; st.skipSim = true; st.cover = null;
    const orig = keepOrig(photoBoards().find(x => x.id === st.bid) || B);
    const box = $('#gu-scan'), go = $('.gu-go');
    box.hidden = false; go.disabled = true;
    box.innerHTML = '<div class="gl-prog"><i style="width:0"></i></div><p>' + num(files.length) + '장 살펴보는 중… (찍은 시각 · 중복)</p>';
    const have = await itemsOf(st.bid);
    const known = new Set(have.map(i => i.id));
    const phs = have.filter(i => i.ph && !i.del).map(i => ({ id: i.id, ph: i.ph, w: i.w, h: i.h, at: i.at }));
    const noLL = new Set(st.bid === B.id ? have.filter(i => !i.del && !i.ll).map(i => i.id) : []); st.fill = {};   // 이미 있는데 위치만 없는 사진 → 다시 고르면 위치만 채움
    const rows = [], lim = limiter(4); let k = 0;
    await Promise.all(files.map(f => lim(async () => {
        if (st.stop || UPS !== st) return;
        const bytes = new Uint8Array(await f.arrayBuffer());
        const id = (await sha256(bytes)).slice(0, 12);
        const det = detectTime(f, bytes), dim = imageSize(bytes);
        const row = { file: f, id, at: det.at, ds: det.src, w: dim && dim.w, h: dim && dim.h, size: bytes.length, ll: gpsOf(bytes), png: isPng(bytes), ai: isPng(bytes) && (hasNai(bytes) || (orig && bytes[25] === 6 && !!(await stealth(bytes, 'image/png')))) };
        if (!known.has(id)) row.ph = await phash(f);
        rows.push(row); k++;
        if (k % 8 === 0 || k === files.length) { const p = $('.gl-prog i', box), t = $('p', box); if (p) p.style.width = (k / files.length * 100) + '%'; if (t) t.textContent = num(k) + ' / ' + num(files.length) + ' 살펴보는 중…'; }
    })));
    if (st.stop || UPS !== st) return;
    rows.sort((a, b) => a.at < b.at ? -1 : a.at > b.at ? 1 : a.file.name < b.file.name ? -1 : 1);
    // 하나씩 차례로: 똑같은 사진(내용 해시)은 무조건 빼기 · 거의 같은 사진은 표시
    const seen = new Set(known), keep = [];
    rows.forEach(r => {
        if (seen.has(r.id)) { r.dup = 1; if (r.ll && noLL.has(r.id)) st.fill[r.id] = r.ll; return; }
        seen.add(r.id);
        if (r.ll && r.ph) { const o = phs.find(x => x.at === r.at && noLL.has(x.id) && same(x, r)); if (o) { st.fill[o.id] = r.ll; r.dup = 1; return; } }   // 같은 때 찍은 같은 사진 (아이폰이 다시 만든 파일)
        if (r.ph && (phs.some(x => same(x, r)) || keep.some(x => same(x, r)))) r.sim = 1;
        keep.push(r);
    });
    st.rows = rows;
    upSummary();
    // 한 장이면 썸네일 위치
    const posEl = $('#gu-pos');
    const one = rows.filter(r => !r.dup);
    if (posEl) posEl.innerHTML = one.length === 1
        ? '<span class="gu-pv"><img id="gu-pimg" src="' + URL.createObjectURL(one[0].file) + '" alt=""></span><input type="range" id="gu-prange" min="0" max="100" value="' + (KIND() === 'cap' ? 0 : 50) + '"><span class="gu-note">위 ↔ 아래</span>'
        : '<span class="gu-note">한 장을 골랐을 때 위치를 정할 수 있어요</span>';
    const pr = $('#gu-prange'); if (pr) { const im = $('#gu-pimg'); const f = () => { im.style.objectPosition = '50% ' + pr.value + '%'; }; pr.oninput = f; f(); }
}
function upSummary() {
    const st = UPS, box = $('#gu-scan'); if (!st || !st.rows || !box) return;
    const b = photoBoards().find(x => x.id === st.bid) || B, orig = keepOrig(b);
    const rows = st.rows, dup = rows.filter(r => r.dup).length, sim = rows.filter(r => r.sim).length;
    const fresh = rows.filter(r => !r.dup && !(r.sim && st.skipSim));
    const src = { exif: 0, xmp: 0, name: 0, file: 0 }; fresh.forEach(r => { src[r.ds] = (src[r.ds] || 0) + 1; });
    const aiN = fresh.filter(r => r.ai).length, llN = fresh.filter(r => r.ll).length, fillN = Object.keys(st.fill || {}).length;
    const cover = st.album && fresh.length > 1 ? (fresh.some(r => r.id === st.cover) ? st.cover : fresh[0].id) : null;
    const size = fresh.reduce((a, r) => a + r.size, 0);
    const range = fresh.length ? fresh[0].at.slice(0, 10).replace(/-/g, '. ') + ' – ' + fresh[fresh.length - 1].at.slice(0, 10).replace(/-/g, '. ') : '';
    box.innerHTML = '<div class="gu-strip' + (cover ? ' pick' : '') + '">' + fresh.slice(0, cover ? 60 : 24).map(r => '<img src="' + (r.url || (r.url = URL.createObjectURL(r.file))) + '" alt=""' + (cover ? ' data-x="cover" data-id="' + r.id + '"' + (r.id === cover ? ' class="cv"' : '') : '') + '>').join('') + (fresh.length > (cover ? 60 : 24) ? '<span>+' + num(fresh.length - (cover ? 60 : 24)) + '</span>' : '') + '</div>' +
        '<ul class="gl-sum">' +
          '<li><b>' + num(fresh.length) + '장</b> 올라가요' + (range ? ' · ' + range : '') + '</li>' +
          (dup ? '<li>똑같은 사진 <b>' + num(dup) + '장</b>은 빼요 (이미 있거나 두 번 고름)</li>' : '') +
          (sim ? '<li class="warn"><label><input type="checkbox" data-x="simtoggle"' + (st.skipSim ? ' checked' : '') + '> 거의 같은 사진 ' + num(sim) + '장도 빼기</label></li>' : '') +
          (src.exif + src.xmp ? '<li>사진 정보의 시각 ' + num(src.exif + src.xmp) + '장' + (src.name ? ' · 파일 이름 ' + num(src.name) + '장' : '') + '</li>' : src.name ? '<li>파일 이름의 시각 ' + num(src.name) + '장</li>' : '') +
          (src.file ? '<li class="warn">시각 정보 없음 ' + num(src.file) + '장 → 파일 시간으로 (나중에 날짜 바꾸기)</li>' : '') +
          (fillN ? '<li>이미 있는 사진 <b>' + num(fillN) + '장</b>은 위치만 채워요</li>' : '') +
          (llN ? '<li>사진 속 위치 ' + num(llN) + '장</li>' : '') +
          (b.style === 'ph-trip' && fresh.length > llN ? '<li class="warn">위치 없는 사진 ' + num(fresh.length - llN) + '장 · 아이폰은 사진 고르는 창의 옵션에서 위치를 켜야 같이 와요</li>' : '') +
          (orig ? '<li>원본 그대로 · 약 ' + Math.max(1, Math.round(size / 1048576)) + 'MB' + (aiN ? ' · AI 정보 ' + num(aiN) + '장' : '') + '</li>' : '<li>보기 좋은 크기로 줄여서 보관 (훨씬 가벼움)</li>') +
          (fresh.length > 1 ? '<li><label><input type="checkbox" data-x="albtoggle"' + (st.album ? ' checked' : '') + '> 사진첩 하나로 묶기 · 한 칸에 ' + num(fresh.length) + '장' + (cover ? ' · 사진 톡 = 대표' : '') + '</label></li>' : '') +
        '</ul>';
    const go = $('.gu-go'); if (go) { go.disabled = !fresh.length && !fillN; go.textContent = fresh.length ? num(fresh.length) + '장 업로드' : fillN ? num(fillN) + '장 위치만 채우기' : '업로드'; }
}
function goUpload(bg) {
    const st = UPS; if (!st || !st.rows) return;
    const rows = st.rows.filter(r => !r.dup && !(r.sim && st.skipSim)), fill = Object.keys(st.fill || {});
    if (fill.length) { patch(fill, it => { it.ll = st.fill[it.id]; delete it.gx; }); flush(); }
    if (!rows.length) { if (!fill.length) return; st.rows.forEach(r => { if (r.url) URL.revokeObjectURL(r.url); }); UPS = null; closeSheet(); toast(num(fill.length) + '장 위치를 채웠어요'); return redraw(); }
    const board = photoBoards().find(x => x.id === st.bid) || B;
    const pr = $('#gu-prange', bg);
    const opt = { tags: parseTags($('#gu-tags', bg).value), fav: $('#gu-fav', bg).checked, title: $('#gu-title', bg).value.trim(), pos: pr && rows.length === 1 ? +pr.value : null,
        album: st.album && rows.length > 1 ? { al: hex(4), cover: rows.some(r => r.id === st.cover) ? st.cover : rows[0].id } : null };
    st.rows.forEach(r => { if (r.url) URL.revokeObjectURL(r.url); });
    UPS = null; closeSheet();
    if (board.id !== B.id) location.hash = board.id;
    runUpload(rows, opt, board);
}
// 거의 같은 사진: 16×16 밝기 차이 지문 (256비트) · 다른 비트 SIM 개 이하면 '거의 같음'
const SIM = 6;
async function phash(file) {
    try {
        const bmp = await createImageBitmap(file);
        const c = document.createElement('canvas'); c.width = 17; c.height = 16;
        const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(bmp, 0, 0, 17, 16); bmp.close && bmp.close();
        const d = g.getImageData(0, 0, 17, 16).data, lum = (x, y) => { const k = (y * 17 + x) * 4; return d[k] * 0.299 + d[k + 1] * 0.587 + d[k + 2] * 0.114; };
        let out = '';
        for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x += 4) {
            let v = 0; for (let j = 0; j < 4; j++) v = (v << 1) | (lum(x + j, y) > lum(x + j + 1, y) ? 1 : 0);
            out += v.toString(16);
        }
        return out;
    } catch (e) { return ''; }
}
// 거의 같음: 지문이 거의 같고 · 크기(가로세로)도 같고 · 단색처럼 무늬 없는 사진은 판단 안 함 (엉뚱한 사진을 빼지 않게)
function busy(ph) { let n = 0; for (let i = 0; i < ph.length; i++) n += POP[parseInt(ph[i], 16)]; return n >= 24 && n <= 232; }
function same(a, b) { return a.ph && b.ph && busy(a.ph) && busy(b.ph) && (!a.w || !b.w || (a.w === b.w && a.h === b.h)) && ham(a.ph, b.ph) <= SIM; }
const POP = [0, 1, 1, 2, 1, 2, 2, 3, 1, 2, 2, 3, 2, 3, 3, 4];
function ham(a, b) { if (!a || !b || a.length !== b.length) return 999; let n = 0; for (let i = 0; i < a.length; i++) n += POP[parseInt(a[i], 16) ^ parseInt(b[i], 16)]; return n; }

/* 중복 정리: 거의 같은 사진 묶음 → 하나만 남기고 나머지 휴지통 (하트 · 태그는 남는 쪽으로 합침) */
async function dupSheet() {
    const items = ITEMS.filter(i => !i.del);
    const bg = sheet('<h3>중복 정리</h3><p class="gl-sh-sub" id="gd-st">사진 지문 확인 중…</p><div class="gl-prog"><i style="width:0"></i></div><div id="gd-list"></div><div class="gl-sh-btns" id="gd-btns"></div>', (x, b) => {
        if (x === 'no') return closeSheet();
        if (x === 'go') {
            const kill = $$('#gd-list input:checked', bg).map(i => i.value);
            if (!kill.length) return closeSheet();
            const groups = bg._groups;
            groups.forEach(g => {   // 남는 사진에 하트 · 태그 합치기
                const keep = g.find(it => !kill.includes(it.id)); if (!keep) return;
                const tags = new Set(keep.tags || []); let fav = keep.fav;
                g.forEach(it => { if (kill.includes(it.id)) { (it.tags || []).forEach(t => tags.add(t)); fav = fav || it.fav; } });
                patch([keep.id], k => { if (tags.size) k.tags = Array.from(tags); if (fav) k.fav = true; });
            });
            patch(kill, it => { it.del = localISO(new Date()); });
            closeSheet(); toast(num(kill.length) + '장을 휴지통으로 옮겼어요 · 30일 안에 되살릴 수 있어요'); redraw();
        }
    });
    // 지문 없는 사진 (예전에 올린 것): 썸네일로 만듦
    const need = items.filter(i => !i.ph); let k = 0;
    const lim = limiter(4), fixed = [];
    await Promise.all(need.map(it => lim(async () => {
        try { const u = await thumbOf(it); const blob = await (await fetch(u)).blob(); const ph = await phash(blob); if (ph) { it.ph = ph; fixed.push(it.id); } } catch (e) {}
        k++; const p = $('.gl-prog i', bg); if (p) p.style.width = (k / need.length * 100) + '%';
    })));
    if (fixed.length) patch(fixed, () => {});   // 지문도 저장 (다음엔 바로)
    // 묶기
    const groups = [], seen = new Set();
    const list = items.filter(i => i.ph);
    for (let a = 0; a < list.length; a++) {
        if (seen.has(list[a].id)) continue;
        const g = [list[a]];
        for (let b2 = a + 1; b2 < list.length; b2++) if (!seen.has(list[b2].id) && same(list[a], list[b2])) { g.push(list[b2]); seen.add(list[b2].id); }
        if (g.length > 1) { seen.add(list[a].id); groups.push(g); }
    }
    bg._groups = groups;
    const st = $('#gd-st', bg); if (!st) return;
    $('.gl-prog', bg).remove();
    if (!groups.length) { st.textContent = '중복된 사진이 없어요 ✓ (똑같은 사진은 올릴 때부터 막아요)'; $('#gd-btns', bg).innerHTML = '<button type="button" class="pri" data-x="no">닫기</button>'; return; }
    const total = groups.reduce((a, g) => a + g.length - 1, 0);
    st.textContent = '거의 같은 사진 ' + num(groups.length) + '묶음 · 체크한 것만 휴지통으로 (남길 건 체크 풀기)';
    // 남길 것: 하트 → 태그 많은 것 → 먼저 올린 것
    const score = it => (it.fav ? 100 : 0) + (it.tags || []).length * 10 + (it.o ? 5 : 0);
    $('#gd-list', bg).innerHTML = groups.map(g => {
        g.sort((x, y) => score(y) - score(x) || (x.add || '').localeCompare(y.add || ''));
        return '<div class="gd-g">' + g.map((it, i) => '<label class="gd-c"><img data-gid="' + it.id + '" alt=""><input type="checkbox" value="' + it.id + '"' + (i ? ' checked' : '') + '><span>' + (i ? '지움' : '남김') + '</span><small>' + it.at.slice(0, 16).replace('T', ' ') + '</small></label>').join('') + '</div>';
    }).join('');
    $$('#gd-list input', bg).forEach(i => { i.onchange = () => { i.nextElementSibling.textContent = i.checked ? '지움' : '남김'; }; });
    $$('#gd-list img', bg).forEach(im => thumbOf(BYID[im.dataset.gid]).then(u => { im.src = u; }).catch(() => {}));
    $('#gd-btns', bg).innerHTML = '<button type="button" data-x="no">닫기</button><button type="button" class="pri" data-x="go">' + num(total) + '장 휴지통으로</button>';
}
async function runUpload(rows, opt, b) {
    const bid = b.id, orig = keepOrig(b);
    UP = { bid, total: rows.length, done: 0, added: [], running: true, err: null, t0: Date.now(), msg: '' };
    let lock = null; try { lock = await navigator.wakeLock.request('screen'); } catch (e) {}   // 올리는 동안 화면 안 꺼지게
    onWaitGlobal = sec => { UP.msg = 'GitHub 이 잠깐 쉬래요 · ' + sec + '초'; drawUp(); };
    drawUp();
    try {
        const dir = await ensureDir(b);
        let repoName = await pickRepo();
        const lim = limiter(PAR);
        for (let s = 0; s < rows.length; s += BATCH) {
            const chunk = rows.slice(s, s + BATCH);
            if (IDX && (IDX.repos[repoName] || 0) > REPO_MAX) repoName = await pickRepo();
            const repo = imgRepo(repoName);
            for (let tryN = 0; ; tryN++) {
                try {
                    const made = await Promise.all(chunk.map(r => lim(async () => {
                        const bytes = new Uint8Array(await r.file.arrayBuffer());
                        let main = { bytes, type: r.file.type || mimeOf(bytes) };
                        if (!orig) { const vw = await makeView(r.file, bytes.length); if (vw) main = vw; }
                        const th = await makeThumb(r.file);
                        const sealed = await seal(main.bytes);
                        const f = dir + '/' + hex(10) + '.bin';
                        const sha = await repo.putBlob(sealed, onWaitGlobal);
                        return { r, f, sha, main, th, sz: sealed.length };
                    })));
                    const pk = await makePack(made.map(m => m.th && m.th.bytes));
                    const files = {}; let tp = null, bytes = 0;
                    made.forEach(m => { files[m.f] = m.sha; bytes += m.sz; });
                    if (pk) { const sp = await seal(pk.bytes); tp = dir + '/t/' + hex(10) + '.bin'; files[tp] = await repo.putBlob(sp, onWaitGlobal); bytes += sp.length; }
                    await repo.commit('사진: 추가', files, {}, onWaitGlobal);
                    const now = localISO(new Date());
                    const items = made.map((m, k) => {
                        const it = { id: m.r.id, at: m.r.at, ds: m.r.ds, r: repoName, f: m.f, ft: m.main.type, w: m.r.w || null, h: m.r.h || null, sz: m.sz, name: m.r.file.name, add: now };
                        if (orig || m.main.bytes.length === m.r.size) it.o = 1;
                        if (pk && pk.off[k]) { it.tp = tp; it.to = pk.off[k][0]; it.tl = pk.off[k][1]; it.tt = m.th.type; }
                        if (m.r.ai) it.ai = 1;
                        if (m.r.ll) it.ll = m.r.ll; else it.gx = 1;
                        if (m.r.ph) it.ph = m.r.ph;
                        if (opt.title) it.title = opt.title;
                        if (opt.pos != null) it.pos = opt.pos;
                        if (opt.tags.length) it.tags = opt.tags.slice();
                        if (opt.fav) it.fav = true;
                        if (opt.album) { it.al = opt.album.al; if (it.id === opt.album.cover) it.ac = 1; }
                        if (m.th) LOCALT[it.id] = URL.createObjectURL(new Blob([m.th.bytes], { type: m.th.type }));
                        return it;
                    });
                    const byM = {}; items.forEach(it => { (byM[it.at.slice(0, 7)] = byM[it.at.slice(0, 7)] || []).push(it); });
                    const rb = {}; rb[repoName] = bytes;
                    await saveMonths('갤러리: 추가', Object.keys(byM).map(m => ({ bid, m, fn: a => { const have = new Set(a.map(x => x.id)); return a.concat(byM[m].filter(x => !have.has(x.id))); } })), rb);
                    items.forEach(it => { UP.added.push(it); if (B && B.id === bid && !BYID[it.id]) { ITEMS.push(it); BYID[it.id] = it; } });
                    break;
                } catch (e) {
                    if (tryN >= 2 || /권한|토큰|잠금|암호화|저장소를/.test(e.message || '')) throw e;
                    UP.msg = '다시 시도 중… (' + (e.message || e) + ')'; drawUp(); await wait(4000 * (tryN + 1));
                }
            }
            UP.done += chunk.length; UP.msg = '';
            drawUp();
            if (B && B.id === bid && ROOT && ROOT.isConnected && (s === 0 || s + BATCH >= rows.length || (s / BATCH) % 5 === 0)) { const y = window.scrollY; draw(); window.scrollTo(0, y); }
        }
    } catch (e) {
        console.error('[gallery upload]', e);
        UP.err = e.message || String(e);
    }
    UP.running = false; onWaitGlobal = null;
    try { lock && lock.release(); } catch (e) {}
    drawUp();
    if (B && B.id === bid && ROOT && ROOT.isConnected) { const y = window.scrollY; draw(); window.scrollTo(0, y); }
}
// 쓸 사진 저장소: 900MB 넘으면 다음 번호 (만들어 둬야 함)
async function pickRepo() {
    if (!IDX) await loadIndex();
    for (let i = 1; i < 100; i++) {
        const name = IMG_PRE + i;
        if ((IDX.repos[name] || 0) < REPO_MAX) {
            const ok = await imgRepo(name).api('', { allow404: true });
            if (!ok) throw new Error('사진 저장소 ' + name + ' 이 없어요. GitHub(' + OWNER + ')에서 공개 저장소 ' + name + ' 을 README 넣어서 만들어 주세요');
            return name;
        }
    }
    throw new Error('사진 저장소가 다 찼어요');
}
function drawUp() {
    const txt = () => {
        if (!UP) return '';
        if (UP.err) return '⚠ 멈췄어요 · ' + num(UP.done) + ' / ' + num(UP.total) + '장 올라감 · ' + UP.err + ' · 같은 사진을 다시 고르면 이어서 올라가요 (올라간 건 건너뜀)';
        if (!UP.running) return '✓ ' + num(UP.done) + '장 올렸어요';
        const el = (Date.now() - UP.t0) / 1000, left = UP.done ? el / UP.done * (UP.total - UP.done) : 0;
        return '올리는 중 ' + num(UP.done) + ' / ' + num(UP.total) + (UP.done && left > 30 ? ' · 약 ' + (left > 5400 ? Math.round(left / 3600) + '시간' : Math.max(1, Math.round(left / 60)) + '분') + ' 남음' : '') + (UP.msg ? ' · ' + UP.msg : '');
    };
    const pct = UP ? Math.round(UP.done / Math.max(1, UP.total) * 100) : 0;
    const el = ROOT && ROOT.isConnected && $('#gl-up', ROOT);
    if (el) { el.hidden = !UP || UP.bid !== B.id; el.className = 'gl-up' + (UP && UP.err ? ' err' : UP && !UP.running ? ' ok' : ''); el.innerHTML = '<span>' + esc(txt()) + '</span><div class="gl-prog"><i style="width:' + pct + '%"></i></div>'; }
    const cnt = ROOT && ROOT.isConnected && $('.gl-count', ROOT); if (cnt && UP && UP.bid === B.id) cnt.textContent = num(counts().n);
    // 다른 화면에서도 보이는 작은 알림
    let pill = document.getElementById('gl-pill');
    const show = UP && (UP.running || UP.err) && !(el && !el.hidden);
    if (!show) { if (pill) pill.remove(); return; }
    if (!pill) { pill = document.createElement('a'); pill.id = 'gl-pill'; document.body.appendChild(pill); }
    pill.href = '#' + UP.bid; pill.className = UP.err ? 'err' : '';
    pill.textContent = UP.err ? '⚠ 사진 올리기 멈춤' : '⬆ ' + num(UP.done) + ' / ' + num(UP.total);
}

/* 썸네일 · 보기용 · 묶음 */
async function draw2(file, maxW, maxH, q) {
    const bmp = await createImageBitmap(file);
    const sc = Math.min(1, maxW / bmp.width, maxH / bmp.height), w = Math.max(1, Math.round(bmp.width * sc)), h = Math.max(1, Math.round(bmp.height * sc));
    if (w * h > 16e6) { bmp.close && bmp.close(); return null; }
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    c.getContext('2d').drawImage(bmp, 0, 0, w, h); bmp.close && bmp.close();
    let blob = await new Promise(r => c.toBlob(r, 'image/webp', q));
    if (!blob || blob.type !== 'image/webp') blob = await new Promise(r => c.toBlob(r, 'image/jpeg', q));
    return blob ? { bytes: new Uint8Array(await blob.arrayBuffer()), type: blob.type } : null;
}
async function makeThumb(file) { try { return await draw2(file, 360, 1100, 0.72); } catch (e) { return null; } }
// 캡처 보관용: 글자가 또렷하게 가로 1290px까지 · 원본보다 무거우면 원본 그대로
async function makeView(file, size) { try { const v = await draw2(file, 1290, 12000, 0.86); return v && v.bytes.length < size * 0.9 ? v : null; } catch (e) { return null; } }
async function makePack(list) {
    const parts = list.map(x => x || null); let n = 0; const off = [];
    parts.forEach(p => { if (p) { off.push([n, p.length]); n += p.length; } else off.push(null); });
    if (!n) return null;
    const out = new Uint8Array(n); parts.forEach((p, k) => { if (p) out.set(p, off[k][0]); });
    return { bytes: out, off };
}

/* 날짜 인식 (white 하시온에서 가져옴) · 사진 정보(EXIF/XMP) → 파일 이름 → 파일 시간 */
async function sha256(bytes) { return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)), b => pad(b.toString(16))).join(''); }
const isPng = b => b[0] === 0x89 && ascii(b, 1, 3) === 'PNG';
function mimeOf(b) { if (isPng(b)) return 'image/png'; if (b[0] === 0xFF && b[1] === 0xD8) return 'image/jpeg'; if (ascii(b, 8, 4) === 'WEBP') return 'image/webp'; if (ascii(b, 0, 3) === 'GIF') return 'image/gif'; return 'application/octet-stream'; }
function hasNai(b) {   // 진짜 AI 정보만 (Software 같은 흔한 칸은 안 셈)
    let p = 8;
    while (p + 8 < b.length) {
        const len = u32(b, p), type = ascii(b, p + 4, 4);
        if (type === 'tEXt' || type === 'iTXt' || type === 'zTXt') {
            const head = ascii(b, p + 8, Math.min(len, 80)), k = head.split('\0')[0], v = head.slice(k.length + 1);
            if ((k === 'Comment' && /\{\s*"/.test(v)) || k === 'parameters' || (k === 'Software' && /NovelAI/i.test(v)) || (k === 'Source' && /NovelAI/i.test(v))) return true;
        }
        if (type === 'IDAT' || type === 'IEND') break;
        p += 12 + len;
    }
    return false;
}
function detectTime(file, bytes) {
    const meta = readMetaTime(bytes); if (meta) return meta;
    const byName = timeFromName(file.name); if (byName) return { at: byName, src: 'name' };
    return { at: localISO(new Date(file.lastModified || Date.now())), src: 'file' };
}
function validAt(y, mo, d, h, mi, s) {
    y = +y; mo = +mo; d = +d; h = +(h || 0); mi = +(mi || 0); s = +(s || 0);
    if (y < 2000 || y > 2100 || mo < 1 || mo > 12 || d < 1 || d > 31 || h > 23 || mi > 59 || s > 59) return '';
    return y + '-' + pad(mo) + '-' + pad(d) + 'T' + pad(h) + ':' + pad(mi) + ':' + pad(s);
}
function timeFromName(name) {
    let m;
    if ((m = /(20\d{2})-(\d{2})-(\d{2})\D{0,3}(오전|오후|AM|PM)\s*(\d{1,2})[.:](\d{2})[.:](\d{2})/i.exec(name))) { let h = +m[5] % 12; if (/오후|PM/i.test(m[4])) h += 12; return validAt(m[1], m[2], m[3], h, m[6], m[7]); }
    if ((m = /(20\d{2})[-_.]?(\d{2})[-_.]?(\d{2})[\sT_\-.]{0,3}(\d{2})[-_.:h]?(\d{2})[-_.:m]?(\d{2})/.exec(name))) { const v = validAt(m[1], m[2], m[3], m[4], m[5], m[6]); if (v) return v; }
    if ((m = /(?:^|\D)(1[6-9]\d{11})(?:\D|$)/.exec(name))) return localISO(new Date(+m[1]));
    return '';
}
function readMetaTime(b) {
    try {
        if (b[0] === 0xFF && b[1] === 0xD8) {
            let i = 2;
            while (i + 4 < b.length && b[i] === 0xFF) {
                const mk = b[i + 1], len = (b[i + 2] << 8) + b[i + 3];
                if (mk === 0xE1 && ascii(b, i + 4, 4) === 'Exif') { const t = tiffTime(b, i + 10); if (t) return { at: t, src: 'exif' }; }
                if (mk === 0xE1) { const x = xmpTime(ascii(b, i + 4, len)); if (x) return { at: x, src: 'xmp' }; }
                if (mk === 0xDA) break;
                i += 2 + len;
            }
        }
        if (isPng(b)) {
            let p = 8;
            while (p + 8 < b.length) {
                const len = u32(b, p), type = ascii(b, p + 4, 4);
                if (type === 'eXIf') { const t = tiffTime(b, p + 8); if (t) return { at: t, src: 'exif' }; }
                if (type === 'iTXt' || type === 'tEXt') { const x = xmpTime(ascii(b, p + 8, Math.min(len, 200000))); if (x) return { at: x, src: 'xmp' }; }
                if (type === 'IEND') break;
                p += 12 + len;
            }
        }
        if (ascii(b, 0, 4) === 'RIFF' && ascii(b, 8, 4) === 'WEBP') {
            let q = 12;
            while (q + 8 < b.length) {
                const wt = ascii(b, q, 4), wl = b[q + 4] + (b[q + 5] << 8) + (b[q + 6] << 16) + (b[q + 7] << 24);
                if (wt === 'EXIF') { const off = ascii(b, q + 8, 4) === 'Exif' ? q + 14 : q + 8; const t = tiffTime(b, off); if (t) return { at: t, src: 'exif' }; }
                if (wt === 'XMP ') { const x = xmpTime(ascii(b, q + 8, wl)); if (x) return { at: x, src: 'xmp' }; }
                q += 8 + wl + (wl & 1);
            }
        }
        if (isHeif(b)) { const t = tiffTime(b, exifAt(b)); if (t) return { at: t, src: 'exif' }; }
    } catch (e) {}
    return null;
}
const isHeif = b => ascii(b, 4, 4) === 'ftyp';
// EXIF(TIFF) 가 시작하는 자리 (JPEG · PNG · WEBP · HEIC) · 없으면 -1
function exifAt(b) {
    const ok = o => o > 0 && ((b[o] === 0x49 && b[o + 1] === 0x49 && b[o + 2] === 42) || (b[o] === 0x4D && b[o + 1] === 0x4D && b[o + 3] === 42)) ? o : -1;
    if (b[0] === 0xFF && b[1] === 0xD8) { for (let i = 2; i + 4 < b.length && b[i] === 0xFF && b[i + 1] !== 0xDA; i += 2 + (b[i + 2] << 8) + b[i + 3]) if (b[i + 1] === 0xE1 && ascii(b, i + 4, 4) === 'Exif') return ok(i + 10); return -1; }
    if (isPng(b)) { for (let p = 8; p + 8 < b.length; p += 12 + u32(b, p)) { const t = ascii(b, p + 4, 4); if (t === 'eXIf') return ok(p + 8); if (t === 'IEND') break; } return -1; }
    if (ascii(b, 0, 4) === 'RIFF' && ascii(b, 8, 4) === 'WEBP') { for (let q = 12; q + 8 < b.length;) { const n = (b[q + 4] + (b[q + 5] << 8) + (b[q + 6] << 16) + (b[q + 7] << 24)) >>> 0; if (ascii(b, q, 4) === 'EXIF') return ok(ascii(b, q + 8, 4) === 'Exif' ? q + 14 : q + 8); q += 8 + n + (n & 1); } return -1; }
    if (isHeif(b)) for (let i = 0; i + 14 < b.length; i++) if (b[i] === 0x45 && b[i + 1] === 0x78 && b[i + 2] === 0x69 && b[i + 3] === 0x66 && !b[i + 4] && !b[i + 5] && ok(i + 6) > 0) return i + 6;
    return -1;
}
// 찍은 곳 [위도, 경도] (소수 다섯째 자리 ≈ 1m) · 없으면 null
function gpsOf(b) {
    try {
        const base = exifAt(b); if (base < 0) return null;
        const le = b[base] === 0x49, r16 = o => le ? b[base + o] + (b[base + o + 1] << 8) : (b[base + o] << 8) + b[base + o + 1];
        const r32 = o => le ? (b[base + o] + (b[base + o + 1] << 8) + (b[base + o + 2] << 16) + (b[base + o + 3] << 24)) >>> 0 : u32(b, base + o);
        const find = (off, tag) => { const n = r16(off); if (n > 500) return 0; for (let k = 0; k < n; k++) if (r16(off + 2 + k * 12) === tag) return off + 2 + k * 12; return 0; };
        const e = find(r32(4), 0x8825); if (!e) return null;
        const g = r32(e + 8), deg = (tv, tr) => { const v = find(g, tv), f = find(g, tr); if (!v || r32(v + 4) !== 3) return NaN; const o = r32(v + 8), q = k => r32(o + k * 8) / (r32(o + k * 8 + 4) || 1), d = q(0) + q(1) / 60 + q(2) / 3600; return f && /[SW]/.test(ascii(b, base + f + 8, 1)) ? -d : d; };
        const la = deg(2, 1), lo = deg(4, 3);
        return isFinite(la) && isFinite(lo) && Math.abs(la) <= 90 && Math.abs(lo) <= 180 && (la || lo) ? [+la.toFixed(5), +lo.toFixed(5)] : null;
    } catch (e) { return null; }
}
function xmpTime(s) { const m = /(?:DateTimeOriginal|DateCreated|CreateDate)[^0-9]{1,20}(20\d{2})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?/.exec(s); return m ? validAt(m[1], m[2], m[3], m[4], m[5], m[6]) : ''; }
function tiffTime(b, base) {
    const le = b[base] === 0x49;
    const r16 = o => le ? b[base + o] + (b[base + o + 1] << 8) : (b[base + o] << 8) + b[base + o + 1];
    const r32 = o => le ? (b[base + o] + (b[base + o + 1] << 8) + (b[base + o + 2] << 16) + (b[base + o + 3] << 24)) >>> 0 : u32(b, base + o);
    const ifd = off => {
        const out = {}, n = r16(off); if (n > 500) return out;
        for (let k = 0; k < n; k++) { const e = off + 2 + k * 12, tag = r16(e), cnt = r32(e + 4), vo = cnt > 4 ? r32(e + 8) : e + 8; if (tag === 0x8769) out.exif = r32(e + 8); if (tag === 0x0132 || tag === 0x9003 || tag === 0x9004) out[tag] = ascii(b, base + vo, Math.min(cnt, 32)); }
        return out;
    };
    const i0 = ifd(r32(4)), ex = i0.exif ? ifd(i0.exif) : {};
    const s = ex[0x9003] || ex[0x9004] || i0[0x0132], m = s && /(\d{4}):(\d{2}):(\d{2}) (\d{2}):(\d{2}):(\d{2})/.exec(s);
    return m ? validAt(m[1], m[2], m[3], m[4], m[5], m[6]) : '';
}
function imageSize(b) {
    try {
        if (isPng(b)) return { w: u32(b, 16), h: u32(b, 20) };
        if (b[0] === 0xFF && b[1] === 0xD8) {
            let i = 2;
            while (i + 9 < b.length) { if (b[i] !== 0xFF) { i++; continue; } const mk = b[i + 1], len = (b[i + 2] << 8) + b[i + 3]; if (mk >= 0xC0 && mk <= 0xCF && mk !== 0xC4 && mk !== 0xC8 && mk !== 0xCC) return { h: (b[i + 5] << 8) + b[i + 6], w: (b[i + 7] << 8) + b[i + 8] }; i += 2 + len; }
        }
        if (ascii(b, 0, 4) === 'RIFF' && ascii(b, 8, 4) === 'WEBP') {
            const c = ascii(b, 12, 4);
            if (c === 'VP8X') return { w: 1 + b[24] + (b[25] << 8) + (b[26] << 16), h: 1 + b[27] + (b[28] << 8) + (b[29] << 16) };
            if (c === 'VP8 ') return { w: (b[26] + (b[27] << 8)) & 0x3fff, h: (b[28] + (b[29] << 8)) & 0x3fff };
            if (c === 'VP8L') { const v = b[21] + (b[22] << 8) + (b[23] << 16) + (b[24] << 24); return { w: (v & 0x3fff) + 1, h: ((v >> 14) & 0x3fff) + 1 }; }
        }
    } catch (e) {}
    return null;
}

/* 작은 알림 */
let toastT = null;
function toast(t, ms) {
    let el = document.getElementById('gl-toast');
    if (!el) { el = document.createElement('div'); el.id = 'gl-toast'; document.body.appendChild(el); }
    el.textContent = t || ''; el.className = t ? 'on' : '';
    clearTimeout(toastT); if (t && ms !== 0) toastT = setTimeout(() => { el.className = ''; }, ms || 2200);
}

// 테스트용 (화면 확인 스크립트)
export const _t = { hiPrompt, pngText, timeFromName, readMetaTime, gpsOf };
