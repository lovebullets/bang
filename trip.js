/* ==========================================================================
   trip.js — 사진 갤러리 '여행 지도' 양식 (공통 엔진 · bang · white 같이 · gallery.js 가 style 'ph-trip' 일 때만 불러옴)
   - 사진 백업(올리기 · 암호화 · 휴지통 · 고르기 …)은 gallery.js 그대로, 여기는 보는 방법만:
       지도(사진 핀 · 톡 = 그 자리 사진 카드) → 날짜별(여행 → 하루 → 30분 묶음) / 장소별(지역 → 장소 → 날짜)
   - 사진 항목에 더한 칸: ll [위도, 경도](EXIF GPS · 직접 정한 것) · pl 직접 쓴 장소 이름 · gx 1 = 원본을 봤는데 위치 없음
   - 여행 이름 · 나누기 · 합치기 · 장소 이름 모음 = data/gallery/<카테고리id>/trip.json (잠김)
       { names: { 날짜: 이름 }, cut: { 날짜: 1 }, join: { 날짜: 1 }, geo: { '위도,경도'(소수 둘째 자리): { c, cc, r, p } } }
   - 바깥에 보내는 것: 지도 조각 주소(보고 있는 곳) = OpenFreeMap · 장소 이름 찾기 = OpenStreetMap Nominatim 에 약 1km 로 뭉갠 좌표만
     (사진 · 시각 · 글은 안 나감 · 한 번 찾은 이름은 trip.json 에 두고 다시 안 물음 · 1초에 한 번)
   ========================================================================== */
const HERE = import.meta.url, at = p => new URL(p, HERE).href;
const CSS_V = 2, ML = 'vendor/maplibre/maplibre-gl';
const TILES = 'https://tiles.openfreemap.org/styles/', NOMI = 'https://nominatim.openstreetmap.org/';
const DAY = 864e5, TRIP_GAP = 2;      // 사진 없는 날이 이만큼 넘게 이어지면 다른 여행
const GAPS = [[30, '30분'], [60, '1시간'], [120, '2시간']];
export const VIEWS = { trip: '날짜별', place: '장소별', all: '전체' };
const PIN = '<path d="M12 21s-6.5-5.8-6.5-11a6.5 6.5 0 0 1 13 0c0 5.2-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>';
const svg = (d, c) => '<svg class="gl-i' + (c ? ' ' + c : '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>';
const FULLI = '<path d="M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5"/>', FITI = '<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3"/>';

let G = null, D = null, DP = '';           // gallery.js 가 넘긴 것 · trip.json · 그 경로
let base = [], trips = [], places = [], plOf = {}, seq = 0;
const O = { open: null, place: new Set(), pin: null, gap: 30, card: null, trip: null, main: null };   // card 핀으로 고른 사진들 · trip 펼친 여행 · main 카드에 크게 나온 사진 id
const $ = (s, el) => (el || document).querySelector(s), $$ = (s, el) => Array.from((el || document).querySelectorAll(s));
const ms = it => +new Date(it.at);

/* ---------------- 셈 (화면 없이) ---------------- */
export function dist(a, b) {
    const r = Math.PI / 180, x = Math.sin((b[0] - a[0]) * r / 2), y = Math.sin((b[1] - a[1]) * r / 2);
    return 12742e3 * Math.asin(Math.min(1, Math.sqrt(x * x + Math.cos(a[0] * r) * Math.cos(b[0] * r) * y * y)));
}
const span = m => ms(m[m.length - 1]) - ms(m[0]);
// 하루 사진(시간 순) → 묶음: gap 분 넘게 쉬면 새 묶음 · 자리를 옮기면 새 묶음(스쳐 간 한두 장은 옆에 붙임) · 너무 길면 가장 오래 쉰 데서 나눔
export function moments(xs, gap) {
    gap = (gap || 30) * 6e4;
    let out = [], cur = null, anchor = null;
    xs.forEach(x => {
        const rest = cur && ms(x) - ms(cur.xs[cur.xs.length - 1]) > gap, far = cur && x.ll && anchor && dist(x.ll, anchor) > 800;
        if (!cur || rest || far) { cur = { xs: [], far: !!(far && !rest) }; out.push(cur); anchor = null; }
        cur.xs.push(x); if (x.ll && !anchor) anchor = x.ll;
    });
    const tiny = m => span(m.xs) < gap / 2, rest = (p, q) => ms(q.xs[0]) - ms(p.xs[p.xs.length - 1]);   // 쉬지도 않고 잠깐 옮긴 건 안 나눔 (분 단위로 잘게 쪼개지지 않게)
    for (let i = 1; i < out.length; i++) if (out[i].far && rest(out[i - 1], out[i]) < gap / 3 && (tiny(out[i]) || tiny(out[i - 1]))) { out[i - 1].xs = out[i - 1].xs.concat(out[i].xs); out.splice(i--, 1); }
    const cut = m => {
        if (span(m) <= gap * 4 || m.length < 6) return [m];
        let k = 0, big = 0; for (let i = 1; i < m.length; i++) { const d = ms(m[i]) - ms(m[i - 1]); if (d > big) { big = d; k = i; } }
        return big < gap / 4 ? [m] : cut(m.slice(0, k)).concat(cut(m.slice(k)));
    };
    return [].concat(...out.map(m => cut(m.xs)));
}
// 날짜들 → 여행: 사진 없는 날이 TRIP_GAP 넘으면 새 여행 · 손으로 나눈 곳(cut) · 합친 곳(join)
export function splitTrips(days, d) {
    const out = []; let last = null; d = d || {};
    days.slice().sort().forEach(k => {
        const t = Date.parse(k + 'T00:00:00Z'), far = last != null && t - last > (TRIP_GAP + 1) * DAY;
        if (last == null || (d.cut && d.cut[k]) || (far && !(d.join && d.join[k]))) out.push([]);
        out[out.length - 1].push(k); last = t;
    });
    return out;
}
const gridOf = ll => ll[0].toFixed(2) + ',' + ll[1].toFixed(2);
const short = (s, cc) => { s = String(s || '').replace(/(특별자치도|특별자치시|특별시|광역시)$/, ''); return (cc === 'kr' || cc === 'jp') && /시$/.test(s) && s.length > 2 ? s.slice(0, -1) : s; };
export function geoName(j) {
    const a = (j && j.address) || {}, cc = a.country_code || '';
    const r = short(a.city || a.province || a.state || a.region || a.county, cc);
    const p = a.suburb || a.quarter || a.village || a.town || a.borough || a.city_district || a.neighbourhood || a.municipality || a.county || a.island || '';
    const one = t => String(t).split(';')[0].trim();   // 이름이 여러 개면 첫 번째
    return { c: one(a.country || ''), cc, r: one(r || a.country || ''), p: one(p || r || '') };
}

/* ---------------- 장소 ---------------- */
// 사진 하나의 장소 { k, name, sub, c, r } · 없으면 null · wait = 이름 찾는 중
function own(it) {
    const g = it.ll && D.geo[gridOf(it.ll)];
    if (it.pl) return { k: 'm:' + it.pl, name: it.pl, r: (g && g.r) || '', c: (g && g.c) || '' };
    if (!it.ll) return null;
    if (g) return { k: [g.c, g.r, g.p].join('|'), name: g.p || g.r || g.c, r: g.r, c: g.c };
    return { k: 'g:' + gridOf(it.ll), name: '', r: '', c: '', wait: 1 };
}
const full = p => !p ? '' : !p.name ? '장소 이름 찾는 중' : p.r && p.r !== p.name ? p.r + ' · ' + p.name : p.name;
function topPlaces(xs) {
    const n = {}, by = {}; xs.forEach(x => { const p = own(x); if (p) { n[p.k] = (n[p.k] || 0) + 1; by[p.k] = p; } });
    return Object.keys(n).sort((a, b) => n[b] - n[a]).map(k => by[k]);
}
function build(list) {
    const days = {}; plOf = {};
    list.slice().sort((a, b) => a.at < b.at ? -1 : a.at > b.at ? 1 : 0).forEach(x => { (days[x.at.slice(0, 10)] = days[x.at.slice(0, 10)] || []).push(x); });
    let mk = 0;
    trips = splitTrips(Object.keys(days), D).map(ds => {
        const t = { id: ds[0], d0: ds[0], d1: ds[ds.length - 1], xs: [], days: [] };
        ds.forEach(d => {
            const ms1 = moments(days[d], O.gap).map(xs => { const p = topPlaces(xs); xs.forEach(x => { const q = own(x) || p[0]; if (q) plOf[x.id] = q; }); return { k: mk++, xs, places: p }; });   // 위치 없는 사진은 같은 묶음 장소로
            t.days.push({ d, xs: days[d], ms: ms1 }); t.xs = t.xs.concat(days[d]);
        });
        t.places = topPlaces(t.xs);
        return t;
    });
    trips.forEach(t => {
        const nk = Object.keys(D.names).sort().find(d => d >= t.d0 && d <= t.d1), rs = [];
        t.places.forEach(p => { const r = p.r || p.name; if (r && !rs.includes(r)) rs.push(r); });
        t.auto = rs.length ? rs.slice(0, 2).join(' · ') + ' 여행' : (+t.d0.slice(0, 4)) + '년 ' + (+t.d0.slice(5, 7)) + '월 여행';
        t.name = (nk && D.names[nk]) || t.auto;
    });
    const by = {}; places = [];
    list.forEach(x => { const p = plOf[x.id], k = p ? p.k : ''; let q = by[k]; if (!q) { q = by[k] = { k, id: 'p' + places.length, name: p ? p.name || '장소 이름 찾는 중' : '장소를 모르는 사진', r: p ? p.r : '', c: p ? p.c : '', none: !p, xs: [] }; places.push(q); } q.xs.push(x); });
    places.forEach(p => p.xs.sort((a, b) => ms(a) - ms(b)));
}
const cover = xs => xs.find(x => x.fav) || xs[Math.floor(xs.length / 3)];   // 메인 = 하트한 사진
// 표지에 넣을 사진들: 하트가 여러 장이면 모자이크 (골고루 n장) · 하나면 그 한 장
export function tiles(xs, n) {
    const h = xs.filter(x => x.fav); if (h.length < 2) return [cover(xs)];
    return h.length <= n ? h : Array.from({ length: n }, (_, i) => h[Math.floor(i * h.length / n)]);
}
const dd = (k, y) => (y ? k.slice(0, 4) + '. ' : '') + (+k.slice(5, 7)) + '. ' + (+k.slice(8, 10)) + '.';
const range = (a, b) => dd(a, 1) + (a === b ? '' : ' – ' + dd(b, a.slice(0, 4) !== b.slice(0, 4)));
const hm = x => x.at.slice(11, 16);

/* ---------------- 열기 · 저장 ---------------- */
export async function open(env) {
    G = env; DP = 'data/gallery/' + G.board.id + '/trip.json'; const me = ++seq;
    O.open = null; O.place.clear(); O.pin = O.card = O.trip = O.main = null; O.gap = +G.ls('gl-gap', '30') || 30;
    dropMap(); css();
    const d = await G.repo().readJSON(DP, null).catch(() => null);
    if (me === seq) D = norm(d);
}
export function close() { seq++; G = null; O.pin = O.card = null; dropMap(); full_(false); }
const norm = d => { d = d || {}; ['names', 'cut', 'join', 'geo'].forEach(k => { d[k] = d[k] || {}; }); return d; };
const saveData = (msg, fn) => G.repo().commit(msg, {}, { [DP]: { fallback: {}, mutate: cur => { cur = norm(cur); fn(cur); return cur; } } });
function change(fn) {   // 화면 먼저 · 저장은 뒤에서
    if (!G.tok()) return bangAsk.say('먼저 자물쇠를 눌러 GitHub 토큰을 넣어 주세요');
    fn(D); G.reset();
    saveData('갤러리: 여행', fn).then(() => G && G.toast('저장했어요', 1200)).catch(e => { console.error('[trip]', e); bangAsk.say('저장 못 했어요: ' + e.message); });
}
function css() {
    [['trip-css', at('trip.css?v=' + CSS_V)]].forEach(([id, h]) => { if (!document.getElementById(id)) { const l = document.createElement('link'); l.id = id; l.rel = 'stylesheet'; l.href = h; document.head.appendChild(l); } });
}

/* ---------------- 장소 이름 찾기 (OpenStreetMap · 약 1km 로 뭉갠 좌표만 · 1초에 하나 · 찾은 건 저장) ---------------- */
let nomiQ = Promise.resolve();
function nomi(path) {
    const job = nomiQ.then(async () => {
        const c = new AbortController(), t = setTimeout(() => c.abort(), 12000);
        try { const r = await fetch(NOMI + path + '&format=jsonv2&accept-language=ko', { referrerPolicy: 'origin', credentials: 'omit', signal: c.signal }); if (!r.ok) throw new Error('장소 서버 ' + r.status); return await r.json(); }
        finally { clearTimeout(t); }
    });
    nomiQ = job.catch(() => {}).then(() => new Promise(r => setTimeout(r, 1100)));
    return job;
}
let geoRun = false;
async function geoKick() {
    if (geoRun || !G) return;
    const me = seq, todo = () => { const s = new Set(); base.forEach(x => { if (x.ll && !D.geo[gridOf(x.ll)]) s.add(gridOf(x.ll)); }); return Array.from(s); };
    let list = todo(); if (!list.length) return note();
    geoRun = true; const got = {}, tot = list.length; let done = 0, bad = 0;
    try {
        for (const k of list) {
            if (me !== seq || !G.alive()) break;
            note('장소 이름 찾는 중 ' + (done + 1) + ' / ' + tot);
            const [la, lo] = k.split(',');
            try { const j = await nomi('reverse?zoom=14&addressdetails=1&lat=' + la + '&lon=' + lo); got[k] = j.error ? { c: '', cc: '', r: '', p: '바다 위' } : geoName(j); bad = 0; }
            catch (e) { console.warn('[trip] 장소 이름', e); if (++bad >= 3) break; }
            done++;
            if (me === seq && got[k]) { D.geo[k] = got[k]; if (done % 6 === 0) G.reset(); }
        }
    } finally { geoRun = false; }
    if (me !== seq || !G) return;
    note(bad ? '장소 이름을 못 받아 왔어요 · 다음에 열 때 다시 찾아요' : ''); G.reset();
    if (Object.keys(got).length && G.tok()) saveData('갤러리: 장소 이름 (자동)', d => { Object.assign(d.geo, got); }).catch(e => console.warn('[trip]', e));
}
let noteT = '';
function note(t) { if (t !== undefined) noteT = t; else noteT = geoRun ? noteT : ''; const el = $('.tv-note'); if (el) { el.textContent = noteT; el.hidden = !noteT; } }

/* ---------------- 그리기 ---------------- */
export function head() {
    const v = G.S.view;
    return '<div class="tv-slot"></div>' +
        '<div class="tv-row"><div class="tv-seg tv-glass">' + Object.keys(VIEWS).map(k => '<button type="button" data-a="vset" data-v="' + k + '"' + (k === v ? ' class="on"' : '') + '>' + VIEWS[k] + '</button>').join('') + '</div><span class="tv-note" hidden></span></div>' +
        '<div class="tv-scan" hidden></div>';
}
export const gapMenu = () => '<hr><small>시간 묶음</small>' + GAPS.map(g => '<button type="button" data-a="tv-gap" data-g="' + g[0] + '"' + (g[0] === O.gap ? ' class="on"' : '') + '>' + g[1] + '</button>').join('');
export function attach() { drawScan(); const s = $('.tv-slot', G.root); if (s) mountMap(s); note(); }
// gallery.js 피드가 목록을 정하기 전에: 핀으로 고른 것만 · 보이는 순서대로 (크게 보기에서 넘기는 순서)
export function take(list) {
    base = list; build(list);
    if (O.pin) { const ids = O.pin.ids; list = list.filter(x => ids.has(x.id)); build(list); }
    const ord = G.S.order === 'asc' ? 1 : -1;
    trips.sort((a, b) => (a.d0 < b.d0 ? -1 : 1) * ord);
    places.sort((a, b) => (a.none ? 1 : 0) - (b.none ? 1 : 0) || b.xs.length - a.xs.length);
    setTimeout(() => { if (!G) return; if (O.card) { const ids = new Set(base.map(x => x.id)), k = O.card.filter(x => ids.has(x.id)); O.card = k.length ? k : null; } card(O.card, true); pins(); geoKick(); }, 0);
    if (G.S.view === 'trip') return [].concat(...trips.map(t => t.xs));
    if (G.S.view === 'place') return [].concat(...places.map(t => t.xs));
    return list;
}
export const isGroup = () => G.S.view === 'trip' || G.S.view === 'place';
export function feed(f) {
    G.feed.idx = {}; G.feed.list.forEach((x, i) => { G.feed.idx[x.id] = i; });
    if (O.open == null) O.open = new Set(trips.length === 1 || O.pin ? trips.map(t => t.id) : []);
    if (O.pin && places.length === 1) O.place.add(places[0].k);
    let h = O.pin ? '<div class="tv-pin tv-glass">' + svg(PIN) + '<b>' + G.esc(O.pin.name) + '</b><span>' + G.num(O.pin.ids.size) + '장</span><button type="button" data-a="tv-unpin">전체 보기</button></div>' : '';
    if (G.S.view === 'trip') h += '<div class="tv-list">' + trips.map(tripHtml).join('') + '</div>';
    else {
        const rs = []; places.forEach(p => { const k = p.none ? '' : p.r || p.name; let r = rs.find(x => x.k === k); if (!r) rs.push(r = { k, c: p.c, ps: [] }); r.ps.push(p); });
        h += rs.map(r => '<section class="tv-rg">' + (r.k ? '<h3 class="tv-rh"><b>' + G.esc(r.k) + '</b><span>' + G.esc(r.c && r.c !== r.k ? r.c : '') + '</span></h3>' : '') + '<div class="tv-list tv-pls">' + r.ps.map(placeHtml).join('') + '</div></section>').join('');
    }
    f.innerHTML = h; watch();
}
function watch() { $$('.gl-c:not([data-o]), .tv-cv:not([data-o])', G.root).forEach(el => { el.dataset.o = 1; G.feed.io.observe(el); }); }
const cells = xs => '<div class="gl-grid">' + xs.map(x => G.cell(x, G.feed.idx[x.id])).join('') + '</div>';
const cvHtml = (xs, act, key, cap) => '<div class="tv-card" data-a="' + act + '" data-k="' + G.esc(key) + '" role="button" tabindex="0">' + mosaic(xs, act) + cap + '</div>';
const mosaic = (xs, act) => { const big = act === 'tv-open', t = tiles(xs, big ? 5 : 3); return '<div class="tv-mo m' + t.length + '">' + t.map((x, i) => '<span class="tv-cv" data-id="' + x.id + '"' + (big && !i ? ' data-big="1"' : '') + '><img alt="" draggable="false"></span>').join('') + '</div>'; };
// 하트를 누르거나 빼면: 표지 · 핀 · 아래 카드 메인 사진도 바로
export function faved() {
    if (!G) return;
    $$('.tv-t', G.root).forEach(el => { const id = el.id.slice(3), t = trips.find(x => x.id === id) || places.find(x => x.id === id), mo = $('.tv-mo', el); if (t && mo) mo.outerHTML = mosaic(t.xs, trips.includes(t) ? 'tv-open' : 'tv-popen'); });
    const m = G.byId()[O.main]; if (m && !m.fav) O.main = null;   // 하트를 뺐으면 다음 하트가 메인
    watch(); pins(); card(O.card, true);
}
function tripHtml(t) {
    const op = O.open.has(t.id);
    return '<section class="tv-t' + (op ? ' open' : '') + '" id="tv-' + t.id + '">' +
        cvHtml(t.xs, 'tv-open', t.id, '<div class="tv-cap tv-glass"><div><b>' + G.esc(t.name) + '</b><span>' + range(t.d0, t.d1) + ' · ' + t.days.length + '일' + (t.places.length ? ' · ' + t.places.length + '곳' : '') + ' · ' + G.num(t.xs.length) + '장</span></div>' +
            '<button type="button" data-a="tv-menu" data-k="' + t.id + '" aria-label="여행 이름 · 나누기 · 합치기">' + G.ic('more') + '</button></div>') +
        (op ? t.days.map((d, i) => dayHtml(t, d, i)).join('') : '') + '</section>';
}
function dayHtml(t, d, i) {
    const wd = G.WEEK[new Date(d.d + 'T12:00:00').getDay()], n = Math.round((Date.parse(d.d) - Date.parse(t.d0)) / DAY) + 1;
    return '<div class="tv-d" id="gl-d-' + d.d + '"><div class="tv-dh"><b>' + n + '일차</b><time>' + dd(d.d) + ' ' + wd + '</time><i>' + G.num(d.xs.length) + '장</i>' +
        '<button type="button" class="gl-dsel" data-a="dsel" data-d="' + d.d + '">' + (G.S.selecting ? '이 날 전부' : '') + '</button></div>' + d.ms.map(momHtml).join('') + '</div>';
}
function momHtml(m) {
    const a = hm(m.xs[0]), b = hm(m.xs[m.xs.length - 1]), p = m.places;
    return '<div class="tv-m' + (p.length ? '' : ' no') + '"><div class="tv-mh"><time>' + a + (a === b ? '' : ' – ' + b) + '</time>' +
        '<button type="button" class="tv-pl' + (p.length ? '' : ' no') + '" data-a="tv-pl" data-k="' + m.k + '">' + (p.length ? '' : svg(PIN)) + '<span>' + (p.length ? G.esc(full(p[0])) + (p.length > 1 ? ' 외 ' + (p.length - 1) + '곳' : '') : '장소 넣기') + '</span></button>' +
        '<button type="button" class="tv-ms" data-a="tv-msel" data-k="' + m.k + '">묶음 전부</button></div>' + cells(m.xs) + '</div>';
}
function placeHtml(p) {
    const op = O.place.has(p.k), ds = []; p.xs.forEach(x => { const d = x.at.slice(0, 10); if (ds[ds.length - 1] !== d) ds.push(d); });
    return '<section class="tv-t' + (op ? ' open' : '') + '" id="tv-' + p.id + '">' +
        cvHtml(p.xs, 'tv-popen', p.id, '<div class="tv-cap tv-glass"><div><b>' + G.esc(p.name) + '</b><span>' + (ds.length === 1 ? dd(ds[0], 1) : range(ds[0], ds[ds.length - 1])) + ' · ' + G.num(p.xs.length) + '장</span></div></div>') +
        (op ? ds.map(d => { const xs = p.xs.filter(x => x.at.slice(0, 10) === d); return '<div class="tv-d"><div class="tv-dh"><b>' + dd(d, 1) + '</b><time>' + G.WEEK[new Date(d + 'T12:00:00').getDay()] + '</time><i>' + G.num(xs.length) + '장</i></div>' +
            moments(xs, O.gap).map(m => { const a = hm(m[0]), b = hm(m[m.length - 1]); return '<div class="tv-m"><div class="tv-mh"><time>' + a + (a === b ? '' : ' – ' + b) + '</time></div>' + cells(m) + '</div>'; }).join('') + '</div>'; }).join('') : '') + '</section>';
}
const momOf = k => { for (const t of trips) for (const d of t.days) for (const m of d.ms) if (m.k === +k) return m; return null; };
export const placeText = it => full(plOf[it.id]);
export const headText = () => { const n = places.filter(p => !p.none).length; return (trips.length ? '여행 ' + G.num(trips.length) + '번' : '') + (n ? ' · ' + G.num(n) + '곳' : ''); };

/* ---------------- 누르기 ---------------- */
const gsheet = (h, f) => { const bg = G.sheet(h, f); bg.classList.add('tv-gs'); return bg; };
function swap(id, html) { const el = document.getElementById('tv-' + id); if (el) { el.outerHTML = html; watch(); const n = document.getElementById('tv-' + id); if (n && n.classList.contains('open')) { const y = n.getBoundingClientRect().top; if (y < 0) window.scrollTo(0, y + window.scrollY - 60); } } }
export function act(a, el) {
    const k = el.dataset.k;
    if (a === 'open') { const t = trips.find(x => x.id === k), on = !O.open.has(k); if (on) O.open.add(k); else O.open.delete(k); swap(k, tripHtml(t)); O.trip = on ? t.id : null; card(null); route(on ? t : null); return fit(on ? t.xs : base); }
    if (a === 'popen') { const p = places.find(x => x.id === k), on = !O.place.has(p.k); if (on) O.place.add(p.k); else O.place.delete(p.k); swap(k, placeHtml(p)); return fit(on ? p.xs : base); }
    if (a === 'unpin') { O.pin = null; O.open = null; O.place.clear(); O.trip = null; route(null); card(null); G.reset(); return fit(base); }
    if (a === 'gap') { O.gap = +el.dataset.g; G.lsSet('gl-gap', O.gap); return G.draw(); }
    if (a === 'msel') { const ids = momOf(k).xs.map(x => x.id), S = G.S, all = ids.every(i => S.sel.has(i)); ids.forEach(i => all ? S.sel.delete(i) : S.sel.add(i)); return G.refreshSel(); }
    if (a === 'menu') return tripMenu(trips.find(x => x.id === k));
    if (a === 'pl') { const m = momOf(k); return m.places.length ? placeMenu(m) : placeSheet(m.xs.map(x => x.id)); }
    if (a === 'scan') return scan();
    if (a === 'scanx') { scanStop = true; return; }
    if (a === 'fit') { O.trip = null; card(null); route(null); return fit(base); }
    if (a === 'full') return full_(!document.documentElement.classList.contains('tv-fullon'));
    if (a === 'cardx') return card(null);
    if (a === 'cardv') return G.showView(CL.slice(), Math.max(0, CL.findIndex(x => x.id === O.main)), $('.tv-art', box));   // 메인 사진 톡 = 크게
    if (a === 'cards') return setMain(el.dataset.id);
    if (a === 'cardp' || a === 'cardn') { const i = CL.findIndex(x => x.id === O.main), n = CL.length; return setMain(CL[(i + (a === 'cardn' ? 1 : n - 1)) % n].id, a === 'cardn' ? 1 : -1); }
    if (a === 'cardall') {
        const xs = O.card, p = topPlaces(xs), ids = new Set(xs.map(x => x.id));
        trips.forEach(t => t.days.forEach(d => d.ms.forEach(m => { if (m.xs.some(x => ids.has(x.id))) m.xs.forEach(x => { if (!x.ll && !x.pl) ids.add(x.id); }); })));   // 같은 묶음의 위치 없는 사진도 같이
        O.pin = { ids, name: (full(p[0]) || '고른 자리') + (p.length > 1 ? ' 외 ' + (p.length - 1) + '곳' : '') }; O.open = null; O.place.clear(); full_(false); G.reset(); const f = $('.tv-pin', G.root); if (f) window.scrollTo({ top: f.getBoundingClientRect().top + window.scrollY - 60, behavior: 'smooth' }); }
}
function tripMenu(t) {
    const older = trips.filter(x => x.d0 < t.d0).sort((a, b) => a.d0 < b.d0 ? 1 : -1)[0], esc = G.esc;
    gsheet('<h3>여행</h3><p class="gl-sh-sub">' + range(t.d0, t.d1) + ' · ' + G.num(t.xs.length) + '장</p>' +
        '<label class="gl-ef"><span>이름</span><input id="tv-nm" autocomplete="off" value="' + esc(t.name === t.auto ? '' : t.name) + '" placeholder="' + esc(t.auto) + '"></label>' +
        (t.days.length > 1 ? '<label class="gl-ef"><span>나누기</span><select id="tv-cut"><option value="">안 나눔</option>' + t.days.slice(1).map(d => '<option value="' + d.d + '">' + dd(d.d) + '부터 다른 여행</option>').join('') + '</select></label>' : '') +
        (older ? '<button type="button" class="gl-sh-row" data-x="join">앞 여행과 합치기<i>' + esc(older.name) + '</i></button>' : '') +
        '<div class="gl-sh-btns"><button type="button" data-x="no">취소</button><button type="button" class="pri" data-x="ok">저장</button></div>', (x, b, bg) => {
        if (x === 'no') return G.closeSheet();
        if (x === 'join') { G.closeSheet(); O.open = null; return change(d => { delete d.cut[t.d0]; d.join[t.d0] = 1; }); }
        if (x !== 'ok') return;
        const nm = $('#tv-nm', bg).value.trim(), c = $('#tv-cut', bg), cut = c && c.value; G.closeSheet();
        if (!cut && nm === (t.name === t.auto ? '' : t.name)) return;
        change(d => { Object.keys(d.names).forEach(k => { if (k >= t.d0 && k <= t.d1 && (!cut || k < cut)) delete d.names[k]; }); if (nm) d.names[t.d0] = nm; if (cut) { d.cut[cut] = 1; delete d.join[cut]; } });
    });
}
function placeMenu(m) {
    gsheet('<h3>' + G.esc(full(m.places[0])) + '</h3><p class="gl-sh-sub">' + G.num(m.xs.length) + '장 · ' + hm(m.xs[0]) + '</p>' +
        '<button type="button" class="gl-sh-row" data-x="map">지도에서 보기</button><button type="button" class="gl-sh-row" data-x="all">이 장소 사진 모아 보기</button><button type="button" class="gl-sh-row" data-x="edit">장소 이름 · 위치 고치기</button><button type="button" class="gl-sh-done" data-x="no">닫기</button>', x => {
        G.closeSheet();
        if (x === 'edit') return placeSheet(m.xs.map(y => y.id));
        if (x === 'map') { const s = $('.tv-slot', G.root); s.scrollIntoView({ behavior: 'smooth', block: 'center' }); fit(m.xs); return card(m.xs); }
        if (x === 'all') { const k = m.places[0].k; O.card = base.filter(y => plOf[y.id] && plOf[y.id].k === k); act('cardall', { dataset: {} }); }
    });
}

/* ---------------- 장소 정하기 (이름 · 찾기 · 지도 톡) ---------------- */
export function placeSheet(ids) {
    const by = G.byId(), xs = ids.map(i => by[i]).filter(Boolean), withLL = xs.find(x => x.ll), same = xs.every(x => (x.pl || '') === (xs[0].pl || ''));
    let ll = null, map = null, mk = null, found = [];
    const bg = gsheet('<h3>장소 · ' + G.num(xs.length) + '장</h3><p class="gl-sh-sub">이름으로 찾거나 지도를 톡 · 이름을 비우면 위치로 저절로 붙어요</p>' +
        '<form class="gl-tform"><input id="tv-q" autocomplete="off" enterkeyhint="search" value="' + G.esc(same ? xs[0].pl || '' : '') + '" placeholder="장소 이름 (예: 협재해수욕장)"><button type="submit">찾기</button></form><div class="tv-found"></div><div class="tv-mini"></div>' +
        '<div class="gl-sh-btns"><button type="button" data-x="no">취소</button><button type="button" class="pri" data-x="ok">저장</button></div>', (x, b) => {
        if (x === 'hit') { const h = found[+b.dataset.i]; $('#tv-q', bg).value = h.name; $('.tv-found', bg).innerHTML = ''; put([h.ll[0], h.ll[1]], 14); return; }
        if (x === 'no') { if (map) map.remove(); return G.closeSheet(); }
        if (x !== 'ok') return;
        const nm = $('#tv-q', bg).value.trim();
        G.patch(ids, it => { if (nm || same) { if (nm) it.pl = nm; else delete it.pl; } if (ll) { it.ll = ll.slice(); delete it.gx; } });
        if (map) map.remove(); G.closeSheet(); G.toast('장소를 바꿨어요'); G.done();
    });
    function put(p, z) { ll = [+(+p[0]).toFixed(5), +(+p[1]).toFixed(5)]; if (!map) return; mk.setLngLat([ll[1], ll[0]]).addTo(map); if (z) map.jumpTo({ center: [ll[1], ll[0]], zoom: z }); }
    $('form', bg).onsubmit = async e => {
        e.preventDefault(); const q = $('#tv-q', bg).value.trim(), box = $('.tv-found', bg); if (!q) return;
        box.innerHTML = '<p>찾는 중…</p>';
        try {
            found = (await nomi('search?limit=5&q=' + encodeURIComponent(q))).map(j => ({ name: String(j.name || j.display_name).split(/[,;]/)[0].trim(), full: j.display_name, ll: [+j.lat, +j.lon] }));
            box.innerHTML = found.length ? found.map((h, i) => '<button type="button" class="gl-sh-row" data-x="hit" data-i="' + i + '">' + G.esc(h.name) + '<i>' + G.esc(h.full) + '</i></button>').join('') : '<p>못 찾았어요 · 지도에서 직접 톡 해 주세요</p>';
        } catch (er) { box.innerHTML = '<p>찾기가 안 돼요 · 지도에서 직접 톡 해 주세요</p>'; }
    };
    lib().then(async L => {
        const el = $('.tv-mini', bg); if (!el.isConnected) return;
        const c = withLL ? withLL.ll : (base.find(x => x.ll) || { ll: [36.3, 127.9] }).ll;
        map = new L.Map({ container: el, style: await style(), center: [c[1], c[0]], zoom: withLL ? 13 : base.some(x => x.ll) ? 9 : 5.5, attributionControl: { compact: true }, localIdeographFontFamily: FONT, dragRotate: false });
        const pinEl = document.createElement('div'); pinEl.className = 'tv-dot'; mk = new L.Marker({ element: pinEl });
        if (ll) put(ll, 14); else if (withLL) mk.setLngLat([c[1], c[0]]).addTo(map);
        map.on('click', e => put([e.lngLat.lat, e.lngLat.lng]));
    }).catch(() => { const el = $('.tv-mini', bg); if (el) el.innerHTML = '<p>지도를 못 불러왔어요</p>'; });
}

/* ---------------- 이미 올린 원본에서 위치 읽기 ---------------- */
let scanning = false, scanStop = false;
const needScan = () => G.items().filter(x => !x.del && x.o && !x.ll && !x.gx && x.f);
const mb = xs => Math.max(1, Math.round(xs.reduce((s, x) => s + (x.sz || 0), 0) / 1048576));
function drawScan(msg) {
    const el = G && $('.tv-scan', G.root); if (!el) return;
    if (scanning) { el.hidden = false; el.innerHTML = '<span>' + G.esc(msg || '위치 읽는 중…') + '</span><button type="button" data-a="tv-scanx">멈추기</button>'; return; }
    const need = needScan(), none = G.items().filter(x => !x.del && !x.ll && !x.pl && !need.includes(x));
    el.hidden = G.S.trash || !(need.length || none.length);
    el.innerHTML = need.length ? '<span>이미 올린 사진 ' + G.num(need.length) + '장은 아직 위치를 안 읽었어요</span><button type="button" data-a="tv-scan">위치 읽기 · 약 ' + G.num(mb(need)) + 'MB</button>'
        : '<span>위치 정보가 없는 사진 ' + G.num(none.length) + '장 · 위치가 든 원본을 다시 고르면 위치만 채워져요 · 직접은 고르기 → 장소</span>';
}
async function scan() {
    if (scanning) return; if (!G.tok()) return bangAsk.say('먼저 자물쇠를 눌러 GitHub 토큰을 넣어 주세요');
    const list = needScan(), me = seq; let i = 0, hit = 0, bad = 0; scanning = true; scanStop = false; drawScan();
    const one = async () => {
        while (list.length && !scanStop && me === seq) {
            const x = list.shift();
            try { const ll = G.gpsOf(await G.bytes(x)); if (me !== seq) return; G.patch([x.id], it => { if (ll) it.ll = ll; else it.gx = 1; }); if (ll) hit++; } catch (e) { bad++; console.warn('[trip] 위치 읽기', e); }
            i++; if (me === seq) drawScan('위치 읽는 중 ' + i + ' / ' + (i + list.length) + ' · 찾은 위치 ' + hit);
            if (i % 40 === 0) await G.flush();
        }
    };
    await Promise.all([one(), one(), one()]);
    scanning = false; if (me !== seq || !G) return;
    G.flush(); G.draw(); fit(base); G.toast('위치 ' + G.num(hit) + '장 찾았어요' + (bad ? ' · 못 읽은 것 ' + bad + '장' : ''), 3000);
}

/* ---------------- 지도 (MapLibre · 여행 화면 열 때만 불러옴) ---------------- */
const FONT = "'Pretendard Variable', Pretendard, 'Apple SD Gothic Neo', sans-serif";
let libP = null, M = null, box = null, marks = {}, styleOf = '', fitted = false, line = null;
function lib() {
    return libP || (libP = new Promise((ok, no) => {
        if (!document.getElementById('ml-css')) { const l = document.createElement('link'); l.id = 'ml-css'; l.rel = 'stylesheet'; l.href = at(ML + '.css'); document.head.insertBefore(l, document.head.firstChild); }
        const s = document.createElement('script'); s.src = at(ML + '.js'); s.onload = () => window.maplibregl ? ok(window.maplibregl) : no(new Error('지도')); s.onerror = () => no(new Error('지도')); document.head.appendChild(s);
    }).catch(e => { libP = null; throw e; }));
}
const dark = () => document.documentElement.getAttribute('data-theme') === 'dark';
// 지도 모양: 글자는 한국어 이름 먼저 (없으면 그 나라 이름)
async function style() {
    const r = await fetch(TILES + (dark() ? 'dark' : 'positron')); if (!r.ok) throw new Error('지도 서버 ' + r.status);
    const s = await r.json();
    (s.layers || []).forEach(l => { const t = l.layout && l.layout['text-field']; if (t && /name/.test(JSON.stringify(t))) l.layout['text-field'] = ['coalesce', ['get', 'name:ko'], ['get', 'name']]; });
    if (!dark()) (s.layers || []).forEach(l => { if (l.type === 'fill' && l['source-layer'] === 'water') l.paint = Object.assign({}, l.paint, { 'fill-color': '#cfe3ee' }); if (l.type === 'background') l.paint = { 'background-color': '#f7f6f3' }; });   // 바다는 옅은 하늘색
    return s;
}
function mountMap(slot) {
    if (!box) {
        box = document.createElement('div'); box.className = 'tv-map';
        box.innerHTML = '<div class="tv-gl"></div><div class="tv-ctl"><button type="button" class="tv-glass" data-a="tv-full" aria-label="지도 크게" title="지도 크게">' + svg(FULLI) + '</button><button type="button" class="tv-glass" data-a="tv-fit" aria-label="전부 보기" title="전부 보기">' + svg(FITI) + '</button></div><div class="tv-pop"></div><div class="tv-load">지도 불러오는 중…</div>';
        slot.appendChild(box); makeMap(box);
    } else { slot.appendChild(box); if (M) { M.resize(); if (styleOf !== (dark() ? 'd' : 'l')) { styleOf = dark() ? 'd' : 'l'; style().then(s => M && M.setStyle(s, { diff: false })).catch(() => {}); } } }
}
async function makeMap(b) {
    const say = t => { const l = $('.tv-load', b); if (l) { l.textContent = t; l.hidden = !t; } };
    try {
        const [L, st] = await Promise.all([lib(), style()]); if (b !== box) return;
        styleOf = dark() ? 'd' : 'l';
        M = new L.Map({ container: $('.tv-gl', b), style: st, center: [127.9, 36.3], zoom: 5, maxZoom: 18, dragRotate: false, pitchWithRotate: false, attributionControl: false, localIdeographFontFamily: FONT, cooperativeGestures: true,
            locale: { 'CooperativeGesturesHandler.MobileHelpText': '두 손가락으로 지도를 움직여요', 'CooperativeGesturesHandler.WindowsHelpText': 'Ctrl 누른 채 굴리면 확대돼요', 'CooperativeGesturesHandler.MacHelpText': '⌘ 누른 채 굴리면 확대돼요' } });
        M.touchZoomRotate.disableRotation();
        M.on('style.load', () => { say(''); drawLine(); }); M.on('moveend', pins); M.on('click', () => { if (O.card) card(null); });
        M.addControl(new L.AttributionControl({ compact: true }), 'top-left');   // 지도 출처 (꼭 있어야 함): 처음엔 펼쳐 보이고 4초 뒤 ⓘ 로 접힘
        setTimeout(() => { const a = $('.maplibregl-ctrl-attrib', b); if (a) { a.classList.remove('maplibregl-compact-show'); a.removeAttribute('open'); } }, 4000);
        pins(); fit(base, true); card(O.card, true);
    } catch (e) { console.warn('[trip] 지도', e); if (b === box) say('지도를 못 불러왔어요 · 사진은 아래에서 그대로 볼 수 있어요'); }
}
function dropMap() { Object.values(marks).forEach(m => m.remove()); marks = {}; if (M) { try { M.remove(); } catch (e) {} } M = null; if (box) box.remove(); box = null; fitted = false; line = null; }
function full_(on) {
    const de = document.documentElement; if (!on && !de.classList.contains('tv-fullon')) return;
    de.classList.toggle('tv-fullon', on); if (!M) return;
    M.cooperativeGestures[on ? 'disable' : 'enable'](); M.resize(); setTimeout(pins, 50);
}
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !document.documentElement.classList.contains('gv-on')) full_(false); });
function fit(xs, first) {
    if (!M) return; const p = xs.filter(x => x.ll); if (!p.length) return;
    let a = 90, b = -90, c = 180, d = -180; p.forEach(x => { a = Math.min(a, x.ll[0]); b = Math.max(b, x.ll[0]); c = Math.min(c, x.ll[1]); d = Math.max(d, x.ll[1]); });
    fitted = true;
    try { M.fitBounds([[c, a], [d, b]], { padding: { top: 70, left: 44, right: 78, bottom: 212 }, maxZoom: 14, duration: first ? 0 : 900 }); } catch (e) {}
}
// 화면에서 가까운 사진끼리 한 핀으로
export function cluster(xs, zoom, px) {
    const s = 512 * Math.pow(2, zoom), out = [];
    xs.forEach(x => {
        const X = s * (x.ll[1] + 180) / 360, r = x.ll[0] * Math.PI / 180, Y = s * (1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2;
        let c = null, best = px; for (const o of out) { const d = Math.hypot(o.X - X, o.Y - Y); if (d < best) { best = d; c = o; } }
        if (c) { c.xs.push(x); } else out.push({ X, Y, xs: [x] });
    });
    return out;
}
function pins() {
    if (!M || !G) return; if (!fitted) fit(base, true);
    const L = window.maplibregl, next = {};
    cluster(base.filter(x => x.ll), M.getZoom(), 58).forEach(c => {
        const it = cover(c.xs), la = c.xs.reduce((s, x) => s + x.ll[0], 0) / c.xs.length, lo = c.xs.reduce((s, x) => s + x.ll[1], 0) / c.xs.length, k = it.id + '|' + c.xs.length + '|' + la.toFixed(5);
        if (marks[k]) { next[k] = marks[k]; marks[k]._xs = c.xs; delete marks[k]; return; }
        const el = document.createElement('div'); el.className = 'tv-mk';
        el.innerHTML = '<button type="button" class="tv-pinb" aria-label="사진 ' + c.xs.length + '장"><img alt="" draggable="false">' + (c.xs.length > 1 ? '<b class="tv-glass">' + G.num(c.xs.length) + '</b>' : '') + '</button>';
        const m = new L.Marker({ element: el, anchor: 'bottom' }).setLngLat([lo, la]).addTo(M); m._xs = c.xs; next[k] = m;
        el.addEventListener('click', e => { e.stopPropagation(); const xs = m._xs.slice().sort((a, b) => ms(a) - ms(b)); card(xs); fit(xs); });
        G.thumbOf(it).then(u => { const im = $('img', el); im.onload = () => el.classList.add('ld'); im.src = u; }).catch(() => {});
    });
    Object.values(marks).forEach(m => m.remove()); marks = next;
}
// 지도 아래 유리 카드 (브금 큰 카드처럼): 왼쪽 메인 사진 = 하트한 것 · 여러 장이면 뒤로 겹쳐 쌓임 · ‹ › 로 넘기기 · 밑 줄 = 하트 먼저, 그다음 시간 순
//   핀 톡 = 그 자리 사진들 · 안 골랐으면 펼친 여행 (없으면 전부)
let CL = [];
function card(xs, keep) {
    O.card = xs; const el = box && G && $('.tv-pop', box); if (!el) return;
    const t = !xs && (trips.find(x => x.id === O.trip) || (trips.length === 1 && trips[0])), all = (xs || (t ? t.xs : base)).slice().sort((a, b) => ms(a) - ms(b));
    if (!all.length) { el.innerHTML = ''; CL = []; return; }
    const p = topPlaces(all), a = all[0].at.slice(0, 10), b = all[all.length - 1].at.slice(0, 10), fav = all.filter(x => x.fav);
    CL = fav.concat(all.filter(x => !x.fav));
    if (!keep || !CL.some(x => x.id === O.main)) O.main = cover(all).id;
    const nm = xs ? G.esc(full(p[0]) || '고른 자리') + (p.length > 1 ? '<em>외 ' + (p.length - 1) + '곳</em>' : '') : G.esc(t ? t.name : '여행 ' + trips.length + '번');
    const st = $('.tv-st', el), sx = keep && st ? st.scrollLeft : 0, anim = !keep || !st;
    const show = CL.slice(0, 60);
    el.innerHTML = '<div class="tv-sheet tv-glass' + (anim ? ' in' : '') + '"><div class="tv-top"><div class="tv-arts"></div><div class="tv-info"><b>' + nm + '</b><span>' + range(a, b) + (a === b ? ' ' + hm(all[0]) : '') + '</span><span>' + G.num(all.length) + '장' + (!xs && p.length > 1 ? ' · ' + p.length + '곳' : '') + (fav.length ? ' · ' + G.ic('heart') + G.num(fav.length) : '') + '</span>' +
        '<div class="tv-ctl2"><button type="button" data-a="tv-cardp" aria-label="앞 사진">' + G.ic('left') + '</button><button type="button" class="pp" data-a="tv-cardv" aria-label="크게 보기">' + svg(FULLI) + '</button><button type="button" data-a="tv-cardn" aria-label="다음 사진">' + G.ic('right') + '</button>' + (xs ? '<button type="button" class="tv-go" data-a="tv-cardall">모아 보기</button>' : '') + '</div></div>' +
        (xs ? '<button type="button" class="tv-x" data-a="tv-cardx" aria-label="닫기">' + G.ic('x') + '</button>' : '') + '</div>' +
        '<div class="tv-st">' + show.map(x => '<button type="button" data-a="tv-cards" data-id="' + x.id + '"' + (x.id === O.main ? ' class="on"' : '') + '><img alt="" draggable="false">' + (x.fav ? '<i>' + G.ic('heart') + '</i>' : '') + '</button>').join('') + (CL.length > 60 ? '<button type="button" class="tv-more" data-a="tv-cardv">+' + G.num(CL.length - 60) + '</button>' : '') + '</div></div>';
    const by = G.byId(), row = $('.tv-st', el); row.scrollLeft = sx;
    const io = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; io.unobserve(e.target); G.thumbOf(by[e.target.dataset.id]).then(u => { $('img', e.target).src = u; }).catch(() => {}); }), { root: row, rootMargin: '0px 200px' });
    $$('[data-id]', row).forEach(c => io.observe(c));
    drawArt(0);
}
function drawArt(dir) {
    const el = box && $('.tv-arts', box); if (!el) return; const by = G.byId(), it = by[O.main]; if (!it) return;
    const fav = CL.filter(x => x.fav), k = fav.findIndex(x => x.id === O.main), back = fav.length > 1 ? (k < 0 ? fav : fav.slice(k + 1).concat(fav.slice(0, k))).slice(0, 2) : [];   // 하트가 여러 장이면 뒤에 두 장까지 비침
    el.innerHTML = back.map((x, i) => '<i class="b' + (i + 1) + '" data-id="' + x.id + '"><img alt="" draggable="false"></i>').reverse().join('') + '<button type="button" class="tv-art" data-a="tv-cardv" data-id="' + it.id + '" aria-label="크게 보기"><img alt="" draggable="false">' + (it.fav ? '<i>' + G.ic('heart') + '</i>' : '') + '</button>';
    $$('[data-id]', el).forEach(c => G.thumbOf(by[c.dataset.id]).then(u => { $('img', c).src = u; }).catch(() => {}));
    if (dir) $('.tv-art', el).animate([{ transform: 'translateX(' + dir * 26 + 'px) scale(.92)', opacity: .2 }, { transform: 'none', opacity: 1 }], { duration: 380, easing: 'cubic-bezier(.22,1,.36,1)' });
}
function setMain(id, dir) {
    const a = CL.findIndex(x => x.id === O.main), b = CL.findIndex(x => x.id === id); O.main = id; drawArt(dir || (b > a ? 1 : -1));
    $$('.tv-st [data-id]', box).forEach(c => { const on = c.dataset.id === id; c.classList.toggle('on', on); if (on) { const r = c.parentNode; r.scrollTo({ left: c.offsetLeft - (r.clientWidth - c.offsetWidth) / 2, behavior: 'smooth' }); } });
}
// 여행을 펼치면 묶음 순서대로 잇는 선
function route(t) {
    const c = []; if (t) t.days.forEach(d => d.ms.forEach(m => { const p = m.xs.filter(x => x.ll); if (p.length) c.push([p.reduce((s, x) => s + x.ll[1], 0) / p.length, p.reduce((s, x) => s + x.ll[0], 0) / p.length]); }));
    line = c.length > 1 ? c : null; drawLine();
}
function drawLine() {
    if (!M || !M.style || !M.style._loaded) return;   // 지도 모양이 오기 전이면 style.load 때 다시
    const data = { type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: line || [] } };
    if (M.getSource('tv-line')) return M.getSource('tv-line').setData(data);
    M.addSource('tv-line', { type: 'geojson', data });
    M.addLayer({ id: 'tv-line', type: 'line', source: 'tv-line', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': getComputedStyle(document.documentElement).getPropertyValue('--color-primary').trim() || '#e58', 'line-width': 2.5, 'line-dasharray': [0.1, 2], 'line-opacity': 0.9 } });
}
// 표지: 작은 그림 먼저 → 큰 그림 (기기가 못 여는 종류면 작은 그림 그대로)
export async function loadCover(el) {
    const it = G.byId()[el.dataset.id], im = $('img', el); if (!it) return;
    try { im.src = await G.thumbOf(it); el.classList.add('ld'); } catch (e) {}
    if (!el.dataset.big) return;   // 모자이크 작은 칸 · 장소 카드는 작은 그림으로 충분
    try { const u = await G.fullUrl(it), t = new Image(); t.src = u; await t.decode(); im.src = u; el.classList.add('ld'); } catch (e) {}
}
