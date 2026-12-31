/* ==========================================================================
   visit.js — 방문 기록 (#visit · bunny 에서만) — 방문자 수 · 유입 경로 · 많이 본 화면
   - 보내는 쪽 = hit.js (공개 화면) · 쌓이는 곳 = GoatCounter · 여기는 읽기만
   - 설정: 루트 visit.json {code} (평문 · 방문자 화면이 읽음) + data/visit.json {key} (잠김 · 통계 읽기용 토큰)
   - 하루 = 한국 시간 (GoatCounter 쪽 시간대도 Seoul 이어야 막대 날짜가 맞음 → 다르면 알려 줌)
   - '상세 기록'(접힘 · 열 때만 받음) = 시간대 막대 · 시간마다 본 화면 + 들어온 곳(누르면) · 나라 · 기기 · 브라우저 · GoatCounter 통계는 1시간 단위라 분까지는 없음
   - 막대를 누르면 아래 유입 경로 · 화면이 그 기간 것만 · 다시 누르면 전체
   ========================================================================== */
const OPEN = 'visit.json', KEY = 'data/visit.json', FROM = '2026-12-01';
const SITES = [['', '전체'], ['bang', '뱅.love'], ['white', 'hasion.love']], UNITS = [['day', '일간'], ['week', '주간'], ['month', '월간']];
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const num = n => (n || 0).toLocaleString('ko-KR');
const repo = () => window.ghdb.repo(), canW = () => !!(window.ghdb && window.ghdb.hasToken());

/* 날짜 (글자 YYYY-MM-DD · 한국 시간) */
const today = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
const add = (d, n) => new Date(Date.parse(d + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);
const monday = d => add(d, -((new Date(d + 'T00:00:00Z').getUTCDay() + 6) % 7));
const nextMon = m => { const [y, n] = m.split('-').map(Number); return n === 12 ? `${y + 1}-01-01` : `${y}-${String(n + 1).padStart(2, '0')}-01`; };
const short = d => +d.slice(5, 7) + '.' + +d.slice(8, 10);
const span = (a, b) => 'start=' + new Date(a + 'T00:00:00+09:00').toISOString().replace('.000', '') + '&end=' + new Date(Date.parse(add(b, 1) + 'T00:00:00+09:00') - 1000).toISOString().replace('.000', '');

/* 읽기: 1초에 네 번까지만 받아 줘서 한 줄로 */
let CONF = null, NAME = '', line = Promise.resolve();
function api(path, c = CONF) {
    const run = async again => {
        const r = await fetch(`https://${c.code}.goatcounter.com/api/v0/${path}`, { headers: { Authorization: 'Bearer ' + c.key, 'Content-Type': 'application/json' }, cache: 'no-store' });
        await new Promise(ok => setTimeout(ok, 270));
        if (r.status === 429 && again) { await new Promise(ok => setTimeout(ok, 1500)); return run(again - 1); }
        if (r.status === 404 && /^stats\//.test(path)) return {};   // 기록 없음 = 0 (이름 · 토큰이 맞는지는 연결할 때 me 로 먼저 확인)
        if (!r.ok) { const e = new Error(r.status === 401 || r.status === 403 ? '토큰이 맞지 않거나 통계 읽기 권한이 없어요' : r.status === 404 || r.status === 400 ? '「' + c.code + '」 사이트를 못 찾았어요. Account name 을 확인해 주세요' : '통계를 못 읽었어요 (' + r.status + ')'); e.status = r.status; throw e; }
        return r.json();
    };
    const p = line.then(() => run(3)); line = p.catch(() => {}); return p;
}

/* 어디서 왔나 → 사이트 이름 */
const NAMES = [[/^(t\.co|(.+\.)?(twitter|x)\.com|com\.twitter\.android)$/, 'X (트위터)'], [/^com\.kakao\.talk$/, '카카오톡'], [/^(.+\.)?google\.[a-z.]+$|^Google$/, 'Google'], [/^(.+\.)?naver\.com$/, '네이버'], [/^(.+\.)?daum\.net$/, '다음'], [/^(.+\.)?tistory\.com$/, '티스토리'],
    [/^(.+\.)?instagram\.com$|^com\.instagram\.android$/, '인스타그램'], [/^(.+\.)?(youtube\.com|youtu\.be)$/, '유튜브'], [/^(.+\.)?(kakao\.com|kakaocorp\.com)$/, '카카오'], [/^(.+\.)?caveduck\.io$/, '케이브덕'], [/^(.+\.)?bing\.com$/, 'Bing'], [/^(.+\.)?(discord\.com|discordapp\.com)$/, '디스코드'], [/^(.+\.)?postype\.com$/, '포스타입']];
const APPS = { kakaotalk: '카카오톡', x: 'X (트위터)', threads: '스레드', instagram: '인스타그램', facebook: '페이스북', naver: '네이버', daum: '다음', line: '라인' };   // 앱 안에서 열림 (hit.js)
function group(refs) {
    const by = new Map();
    refs.forEach(r => {
        const app = APPS[(/^app-(\w+)$/.exec(r.name || '') || [])[1]], full = app ? '앱에서 열림' : r.name || '', host = full.replace(/^https?:\/\//, '').split(/[/?#]/)[0].replace(/^www\./, ''), hit = NAMES.find(n => n[0].test(host)), name = app ? app : !full ? '직접 들어옴 · 알 수 없음' : hit ? hit[1] : host;
        const g = by.get(name) || { name, n: 0, list: [] }; g.n += r.count;
        if (full) { const x = g.list.find(y => y.u === full); if (x) x.n += r.count; else g.list.push({ u: full, n: r.count, web: !app && r.ref_scheme === 'h' }); }
        by.set(name, g);
    });
    return [...by.values()].sort((a, b) => b.n - a.n);
}
const PLACE = { 'bang/home': '첫 화면', 'bang/prompt': '프롬프트', 'bang/javier': '하비에르 대문', 'bang/javier/luvlog': '하비에르 러브로그', 'bang/luvlog': '러브로그', 'bang/four': 'four', 'white/s': '공유 글' };
function place(h) {   // 화면 이름 · 작은 글씨 · 주소
    const m = /^\/((bang|white)\/([^#]*))(?:#(.*))?$/.exec(h.path); if (!m) return null;
    const base = PLACE[m[1]] || m[3], hs = m[4] || '', cat = /^c=(.*)$/.exec(hs), at = (m[2] === 'white' ? 'https://hasion.love/' : 'https://xn--oi3b.love/') + (m[3] === 'home' ? '' : m[3] + '/') + (hs ? '#' + encodeURIComponent(hs).replace(/%2F/g, '/').replace(/%3D/g, '=') : '');
    const post = hs && !cat && hs !== 'search';
    return { site: m[2], url: at, name: !hs ? base : cat ? (cat[1] === '*' ? '전체 글' : cat[1]) : hs === 'search' ? '찾기' : h.title || hs, sub: hs ? (post && m[3] === 'home' ? '공유 글' : base) : (m[2] === 'white' ? 'hasion.love' : '뱅.love') };
}

const CSS = `
.vs { padding-bottom: 80px; font-size: 13px; }
.vs button { font: inherit; color: inherit; background: none; border: 0; cursor: pointer; }
.vs-h { display: flex; align-items: flex-end; gap: 4px; padding: 6px 0 16px; }
.vs-h > div { flex: 1; min-width: 0; }
.vs-k { font-size: 10px; font-weight: 600; letter-spacing: .22em; color: var(--color-primary); }
.vs-h h2 { margin: 6px 0 0; font-size: 22px; font-weight: 700; letter-spacing: -.02em; }
.vs-h button { display: flex; align-items: center; justify-content: center; width: 34px; height: 34px; border-radius: 50%; color: var(--color-font-sub); }
.vs svg.i { width: 17px; height: 17px; fill: none; stroke: currentColor; stroke-width: 1.7; stroke-linecap: round; stroke-linejoin: round; }
.vs-row { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 6px 14px; padding: 10px 0; border-top: 1px solid var(--color-border); }
.vs-tab { display: flex; gap: 12px; }
.vs-tab button { padding: 5px 0; color: var(--color-font-sub); }
.vs-tab button.on { color: var(--color-font); font-weight: 600; }
.vs-n { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; padding: 12px 0 22px; }
.vs-n span { display: block; font-size: 11.5px; color: var(--color-font-sub); }
.vs-n b { display: block; margin-top: 4px; font-size: 22px; font-weight: 600; letter-spacing: -.02em; }
.vs-c { position: relative; }
.vs-tip { height: 20px; font-size: 12px; color: var(--color-font-sub); }
.vs-tip b { color: var(--color-font); font-weight: 600; }
.vs-bars { display: flex; align-items: stretch; height: 132px; border-bottom: 1px solid var(--color-border); }
.vs-bars button { flex: 1; min-width: 0; display: flex; align-items: flex-end; justify-content: center; padding: 0 1px; }
.vs-bars i { display: block; width: 100%; max-width: 24px; border-radius: 4px 4px 0 0; background: var(--color-primary); transition: opacity .2s; }
.vs-bars.pick button:not(.on) i { opacity: .3; }
.vs-bars button:focus-visible { outline: 2px solid var(--color-primary); outline-offset: -2px; }
@media (hover: hover) { .vs-bars button:hover i { opacity: .75; } }
.vs-x { display: flex; justify-content: space-between; padding: 6px 0 0; font-size: 11px; color: var(--color-font-sub); }
.vs-s { margin: 30px 0 4px; display: flex; align-items: baseline; gap: 8px; }
.vs-s h3 { margin: 0; font-size: 14px; font-weight: 700; }
.vs-s span { font-size: 11.5px; color: var(--color-font-sub); }
.vs-l { border-bottom: 1px solid var(--color-border); }
.vs .vs-li { display: flex; align-items: center; gap: 12px; width: 100%; box-sizing: border-box; padding: 11px 0; text-align: left; color: inherit; text-decoration: none; }
.vs-li > div { flex: 1; min-width: 0; }
.vs-li p { margin: 0; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.vs-li small { display: block; margin-top: 2px; font-size: 11.5px; color: var(--color-font-sub); }
.vs-li em { display: block; height: 3px; margin-top: 6px; border-radius: 0 2px 2px 0; background: var(--color-primary); min-width: 3px; }
.vs-li b { flex: none; font-weight: 600; font-variant-numeric: tabular-nums; }
.vs-u { padding: 0 0 10px 12px; font-size: 12px; }
.vs-u a, .vs-u span { display: flex; justify-content: space-between; gap: 12px; padding: 4px 0; color: var(--color-font-sub); text-decoration: none; }
.vs-u q { quotes: none; overflow-wrap: anywhere; }
.vs .vs-more { display: flex; align-items: center; gap: 8px; width: 100%; margin-top: 30px; padding: 13px 0; border-top: 1px solid var(--color-border); border-bottom: 1px solid var(--color-border); text-align: left; }
.vs-more b { font-size: 14px; font-weight: 700; }
.vs-more span { flex: 1; font-size: 11.5px; color: var(--color-font-sub); }
.vs-more svg.i { transition: transform .25s; }
.vs-more[aria-expanded=true] svg.i { transform: rotate(180deg); }
.vs-m h4 { margin: 24px 0 8px; font-size: 12.5px; font-weight: 600; }
.vs-m .vs-bars { height: 84px; }
.vs-day { margin: 14px 0 0; padding-bottom: 6px; font-size: 11.5px; color: var(--color-font-sub); border-bottom: 1px solid var(--color-border); }
.vs-t { flex: none; width: 68px; font-variant-numeric: tabular-nums; }
.vs .vs-all { width: 100%; padding: 12px 0; color: var(--color-font-sub); font-size: 12px; }
.vs-u h5 { margin: 8px 0 2px; font-size: 11px; font-weight: 600; }
.vs-none, .vs-note { margin: 0; padding: 18px 0; font-size: 12px; line-height: 1.7; color: var(--color-font-sub); }
.vs-set ol { margin: 0 0 18px; padding: 0 0 0 18px; line-height: 1.9; list-style: decimal; }
.vs-set li { list-style: inherit; }
.vs-set a { color: var(--color-link); }
.vs-set label { display: block; max-width: 420px; margin: 0 0 14px; font-size: 12px; color: var(--color-font-sub); }
.vs-set input { display: block; width: 100%; box-sizing: border-box; margin-top: 5px; padding: 9px 11px; border: 1px solid var(--color-border); border-radius: 9px; background: none; color: var(--color-font); font: inherit; font-size: 13px; }
.vs-set .vs-key { -webkit-text-security: disc; }   /* 비밀번호 칸이면 아이폰이 메일 · 비밀번호를 저절로 채워 넣음 */
.vs .vs-go { height: 34px; padding: 0 16px; border-radius: 17px; background: var(--color-font); color: var(--color-bg); font-weight: 600; }
.vs .vs-go:disabled { opacity: .5; }
.vs-err { min-height: 20px; margin: 10px 0 0; font-size: 12px; color: #d0567a; }`;
const IC = { set: '<path d="M4 8h9M17 8h3M4 16h3M11 16h9"/><circle cx="15" cy="8" r="2"/><circle cx="9" cy="16" r="2"/>', down: '<path d="m6 9 6 6 6-6"/>', re: '<path d="M19 12a7 7 0 1 1-2-4.9"/><path d="M19 4v4h-4"/>' };
const ic = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${IC[n]}</svg>`;
const head = r => `<header class="vs-h"><div><div class="vs-k">VISIT</div><h2>방문 기록</h2></div>${r || ''}</header>`;

export async function mount(box, o) {
    if (!document.getElementById('vs-css')) { const s = document.createElement('style'); s.id = 'vs-css'; s.textContent = CSS; document.head.append(s); }
    box.innerHTML = `<section class="vs">${head()}<p class="vs-none">불러오는 중…</p></section>`;
    const el = box.firstElementChild;
    if (!CONF) { const [a, b] = await Promise.all([repo().readJSON(OPEN, {}), repo().readJSON(KEY, {})]); if (a.code && b.key) CONF = { code: a.code, key: b.key }; NAME = a.code || ''; }
    if (!o.alive()) return;
    if (CONF) return show(el, o); setup(el, o);
}

/* 처음 연결 */
function setup(el, o, back) {
    el.innerHTML = head() + `<div class="vs-set"><ol>
        <li><a href="https://www.goatcounter.com/signup" target="_blank" rel="noopener">GoatCounter 가입</a> (무료) · Account name 에 원하는 영어 이름</li>
        <li>가입 메일의 확인 링크 누르기</li>
        <li>오른쪽 위 내 메일 주소 → API → 새 토큰 · <b>Read statistics</b> 만 체크</li>
        <li>아래 두 칸에 넣고 연결</li></ol>
        <label>Account name (○○○.goatcounter.com 의 ○○○)<input name="code" autocomplete="off" autocapitalize="off" spellcheck="false" value="${esc(back ? CONF.code : NAME)}"></label>
        <label>토큰 (잠가서 저장돼요)<input name="key" class="vs-key" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false"></label>
        <button type="button" class="vs-go">연결</button>${back ? ' <button type="button" class="vs-back">취소</button>' : ''}<p class="vs-err" role="alert"></p></div>`;
    const go = el.querySelector('.vs-go'), err = t => { el.querySelector('.vs-err').textContent = t; };
    if (back) el.querySelector('.vs-back').onclick = () => show(el, o);
    go.onclick = async () => {
        const code = el.querySelector('[name=code]').value.trim().toLowerCase().replace(/^https?:\/\//, '').split(/[./]/)[0].replace(/^(www|goatcounter)$/, '') || NAME, key = el.querySelector('[name=key]').value.trim() || (back ? CONF.key : '');
        if (!/^[a-z0-9-]{2,60}$/.test(code) || !key) return err('Account name 과 토큰을 둘 다 넣어 주세요');
        if (!canW()) return err('글쓰기 토큰이 있는 기기에서 연결해 주세요 (메뉴 위 자물쇠)');
        go.disabled = true; err('');
        try {
            await api('me', { code, key }); await api('stats/total?' + span(today(), today()), { code, key });
            await repo().commit('방문 기록: 연결', {}, { [OPEN]: { fallback: {}, text: v => JSON.stringify(v) + '\n', mutate: () => ({ code }) }, [KEY]: { fallback: {}, mutate: () => ({ key }) } });
            CONF = { code, key }; if (o.alive()) show(el, o);
        } catch (e) { go.disabled = false; err(e.status ? e.message : e instanceof TypeError ? '연결하지 못했어요. Account name 을 확인하거나 광고 차단을 잠깐 꺼 주세요' : e.message); }
    };
}

/* 화면 */
let site = '', unit = 'day', pick = null, turn = 0, deep = false;   // deep = 상세 기록 펼침
const hour = h => (h < 12 ? '오전 ' : '오후 ') + (h % 12 || 12) + '시', WD = '일월화수목금토';
const land = x => { try { return new Intl.DisplayNames(['ko'], { type: 'region' }).of(x.id) || x.name; } catch (e) { return x.name; } };
async function show(el, o) {
    const me = ++turn, ok = () => me === turn && o.alive() && el.isConnected;
    el.innerHTML = head(`<button type="button" data-t="re" aria-label="새로고침">${ic('re')}</button><button type="button" data-t="set" aria-label="연결 바꾸기">${ic('set')}</button>`) + '<div class="vs-b"><p class="vs-none">불러오는 중…</p></div>';
    el.querySelector('[data-t=re]').onclick = () => show(el, o);
    el.querySelector('[data-t=set]').onclick = () => { ++turn; setup(el, o, true); };
    const B = el.querySelector('.vs-b'), T = today(), days = { bang: {}, white: {} }; let tz = '';
    try {
        for (const s of ['bang', 'white']) ((await api(`stats/total?${span(FROM, T)}&path_by_name=true&include_paths=${encodeURIComponent('/visit-' + s)}`)).stats || []).forEach(d => { days[s][d.day] = d.daily; });
        tz = await api('me').then(m => JSON.stringify(((m.user || {}).settings || {}).timezone || ''), () => '');
    } catch (e) { if (ok()) B.innerHTML = `<p class="vs-none">${esc(e instanceof TypeError ? 'GoatCounter 에 닿지 못했어요. 광고 차단이 막고 있을 수 있어요' : e.message)}</p>`; return; }
    if (!ok()) return;
    const of = d => (site ? [site] : ['bang', 'white']).reduce((a, s) => a + (days[s][d] || 0), 0);
    const sum = (a, b) => { let n = 0; for (let d = a; d <= b; d = add(d, 1)) n += of(d); return n; };
    const bars = () => {
        const L = [];
        if (unit === 'day') for (let i = 29; i >= 0; i--) { const d = add(T, -i); L.push([d, d, short(d)]); }
        if (unit === 'week') for (let i = 11; i >= 0; i--) { const d = add(monday(T), -7 * i), e = add(d, 6); L.push([d, e > T ? T : e, short(d) + ' ~ ' + short(e > T ? T : e)]); }
        if (unit === 'month') { let m = T.slice(0, 7); for (let i = 0; i < 12; i++) { const e = add(nextMon(m), -1); L.unshift([m + '-01', e > T ? T : e, +m.slice(0, 4) + '년 ' + +m.slice(5) + '월']); m = add(m + '-01', -1).slice(0, 7); } }
        return L.map(x => [...x, sum(x[0], x[1])]);
    };
    const tab = (L, v, k) => `<div class="vs-tab" data-k="${k}">${L.map(x => `<button type="button" data-v="${x[0]}" class="${x[0] === v ? 'on' : ''}" aria-pressed="${x[0] === v}">${x[1]}</button>`).join('')}</div>`;
    const draw = () => {
        const L = bars(), hi = Math.max(1, ...L.map(x => x[3])), all = L.reduce((a, x) => a + x[3], 0), cur = pick == null ? null : L[pick], say = x => x ? `${x[2]} <b>${num(x[3])}명</b>` : `최근 ${L.length}${{ day: '일', week: '주', month: '달' }[unit]} <b>${num(all)}명</b>`;
        B.innerHTML = `<div class="vs-row">${tab(SITES, site, 'site')}${tab(UNITS, unit, 'unit')}</div>
            <div class="vs-n">${[['오늘', of(T)], ['어제', of(add(T, -1))], ['이번 달', sum(T.slice(0, 7) + '-01', T)], ['누적', sum(FROM, T)]].map(x => `<div><span>${x[0]}</span><b>${num(x[1])}</b></div>`).join('')}</div>
            <div class="vs-c"><div class="vs-tip" aria-live="polite">${say(cur)}</div><div class="vs-bars${cur ? ' pick' : ''}">${L.map((x, i) => `<button type="button" data-i="${i}" class="${i === pick ? 'on' : ''}" aria-pressed="${i === pick}" aria-label="${x[2]} ${x[3]}명"><i style="height:${x[3] ? Math.max(3, x[3] / hi * 100) : 0}%"></i></button>`).join('')}</div>
            <div class="vs-x"><span>${unit === 'month' ? L[0][2] : short(L[0][0])}</span><span>${unit === 'day' ? '오늘' : unit === 'week' ? '이번 주' : '이번 달'}</span></div></div>
            ${/[a-z]/i.test(tz) && !/Seoul/.test(tz) ? '<p class="vs-note">GoatCounter 설정의 Timezone 을 Seoul 로 바꾸면 날짜가 한국 시간으로 맞아요</p>' : ''}<div class="vs-d"></div>`;
        const tip = B.querySelector('.vs-tip'), wrap = B.querySelector('.vs-bars'), at = e => { const b = e.target.closest('[data-i]'); return b ? L[+b.dataset.i] : cur; };
        wrap.onpointerover = e => { if (e.pointerType === 'mouse') tip.innerHTML = say(at(e)); }; wrap.onpointerleave = () => { tip.innerHTML = say(cur); }; wrap.onfocusin = e => { tip.innerHTML = say(at(e)); };
        wrap.onclick = e => { const b = e.target.closest('[data-i]'); if (!b) return; pick = pick === +b.dataset.i ? null : +b.dataset.i; draw(); };
        B.querySelectorAll('.vs-tab').forEach(t => { t.onclick = e => { const b = e.target.closest('[data-v]'); if (!b) return; if (t.dataset.k === 'site') site = b.dataset.v; else { unit = b.dataset.v; pick = null; } draw(); }; });
        detail(B.querySelector('.vs-d'), cur ? cur[0] : L[0][0], cur ? cur[1] : T, cur ? cur[2] : '');
    };
    const got = {}; let dn = 0;
    async function detail(D, a, b, name) {
        const my = ++dn; D.innerHTML = '<p class="vs-none">불러오는 중…</p>'; if (a < FROM) a = FROM; if (b < a) { D.innerHTML = '<p class="vs-none">이 기간에는 기록이 없어요</p>'; return; }
        const k = a + b;
        try {
            if (!got[k]) {
                const h = (await api(`stats/hits?${span(a, b)}&limit=100`)).hits || [], refs = {};
                for (const s of ['bang', 'white']) { const v = h.find(x => x.path === '/visit-' + s); refs[s] = v ? (await api(`stats/hits/${v.path_id}?${span(a, b)}&limit=100`)).refs || [] : []; }
                got[k] = { h, refs };
            }
        } catch (e) { if (ok() && my === dn) D.innerHTML = `<p class="vs-none">${esc(e.status ? e.message : 'GoatCounter 에 닿지 못했어요')}</p>`; return; }
        if (!ok() || my !== dn) return;
        const G = group((site ? [site] : ['bang', 'white']).flatMap(s => got[k].refs[s])), P = got[k].h.map(x => ({ n: x.count, p: place(x) })).filter(x => x.p && (!site || x.p.site === site)).sort((x, y) => y.n - x.n), g1 = G[0] ? G[0].n : 1, p1 = P[0] ? P[0].n : 1, w = (n, m) => `<em style="width:${n / m * 100}%"></em>`;
        D.innerHTML = `<div class="vs-s"><h3>유입 경로</h3><span>${esc(name)}</span></div><div>${G.map((g, i) => `<div class="vs-l"><button type="button" class="vs-li" ${g.list.length ? `data-g="${i}" aria-expanded="false"` : 'disabled'}><div><p>${esc(g.name)}</p>${w(g.n, g1)}</div><b>${num(g.n)}</b></button><div class="vs-u" hidden>${g.list.map(x => { const tw = /^twitter\.com\/search\?q=https%3A%2F%2Ft\.co%2F(\w+)$/i.exec(x.u), t = `<q>${esc(tw ? 't.co/' + tw[1] + ' · 이 링크를 올린 글 찾기' : x.u)}</q><b>${num(x.n)}</b>`; return x.web ? `<a href="https://${esc(x.u.replace(/^https?:\/\//, ''))}" target="_blank" rel="noopener noreferrer">${t}</a>` : `<span>${t}</span>`; }).join('')}</div></div>`).join('') || '<p class="vs-none">아직 기록이 없어요</p>'}</div>
            <div class="vs-s"><h3>많이 본 화면</h3><span>${esc(name)}</span></div><div>${P.map(x => `<div class="vs-l"><a class="vs-li" href="${esc(x.p.url)}" target="_blank" rel="noopener"><div><p>${esc(x.p.name)}</p><small>${esc(x.p.sub)}</small>${w(x.n, p1)}</div><b>${num(x.n)}</b></a></div>`).join('') || '<p class="vs-none">아직 기록이 없어요</p>'}</div>
            <button type="button" class="vs-more" aria-expanded="${deep}"><b>상세 기록</b><span>시간 · 나라 · 기기</span>${ic('down')}</button><div class="vs-m"${deep ? '' : ' hidden'}></div>`;
        const mb = D.querySelector('.vs-more'), M = D.querySelector('.vs-m'); if (deep) more(M, k, a, b, () => ok() && my === dn);
        mb.onclick = () => { deep = !deep; M.hidden = !deep; mb.setAttribute('aria-expanded', deep); if (deep && !M.firstChild) more(M, k, a, b, () => ok() && my === dn); };
        D.onclick = e => { const g = e.target.closest('[data-g]'); if (!g) return; const u = g.nextElementSibling; u.hidden = !u.hidden; g.setAttribute('aria-expanded', !u.hidden); };
    }
    /* 상세 기록 (열 때만) */
    async function more(M, k, a, b, live) {
        const S = site ? [site] : ['bang', 'white'], H = got[k].h, sum = Array(24).fill(0), rows = new Map();   // rows: 날짜+시 → { d, h, n 방문, by 사이트마다, pages }
        const row = (d, h) => { const x = d + String(h).padStart(2, '0'); if (!rows.has(x)) rows.set(x, { x, d, h, n: 0, by: {}, pages: [] }); return rows.get(x); };
        H.forEach(x => {
            const v = S.find(s => x.path === '/visit-' + s), p = !v && place(x); if (!v && (!p || !S.includes(p.site))) return;
            (x.stats || []).forEach(t => (t.hourly || []).forEach((n, h) => { if (!n) return; const r = row(t.day, h); if (v) { r.n += n; r.by[v] = n; sum[h] += n; } else r.pages.push({ n, p }); }));
        });
        const L = [...rows.values()].sort((x, y) => y.x.localeCompare(x.x)), hi = Math.max(1, ...sum), top = sum.indexOf(Math.max(...sum)), best = sum[top] ? `가장 많은 때 <b>${hour(top)}</b>` : '아직 기록이 없어요';
        L.forEach(r => r.pages.sort((x, y) => y.n - x.n));
        M.innerHTML = `<h4>시간대</h4><div class="vs-tip" aria-live="polite">${best}</div><div class="vs-bars">${sum.map((n, h) => `<button type="button" data-h="${h}" aria-label="${hour(h)} ${n}명"><i style="height:${n ? Math.max(4, n / hi * 100) : 0}%"></i></button>`).join('')}</div>
            <div class="vs-x"><span>0시</span><span>6시</span><span>12시</span><span>18시</span><span>23시</span></div>
            <h4>시간별 기록</h4><div class="vs-log"></div><div class="vs-who"><p class="vs-none">나라 · 기기 불러오는 중…</p></div>`;
        const bars = M.querySelector('.vs-bars'), tip = M.querySelector('.vs-tip'), say = e => { const x = e.target.closest('[data-h]'); if (x) tip.innerHTML = `${hour(+x.dataset.h)} <b>${num(sum[x.dataset.h])}명</b>`; };
        bars.onpointerover = say; bars.onclick = say; bars.onfocusin = say; bars.onpointerleave = e => { if (e.pointerType === 'mouse') tip.innerHTML = best; };
        const log = M.querySelector('.vs-log'); let max = 20;
        const list = () => {
            let day = '';
            log.innerHTML = L.slice(0, max).map(r => (r.d !== day ? (day = r.d, `<p class="vs-day">${short(r.d)} (${WD[new Date(r.d + 'T00:00:00Z').getUTCDay()]})</p>`) : '') +
                `<div class="vs-l"><button type="button" class="vs-li" data-r="${r.x}" aria-expanded="false"><span class="vs-t">${hour(r.h)}</span><div><p>${esc([...new Set(r.pages.map(x => x.p.name))].join(', ') || '들어옴')}</p></div><b>${r.n ? num(r.n) + '명' : '이어 봄'}</b></button><div class="vs-u" hidden></div></div>`).join('') +
                (L.length > max ? `<button type="button" class="vs-all">더보기 · ${num(L.length - max)}</button>` : '') || '<p class="vs-none">아직 기록이 없어요</p>';
        };
        list();
        log.onclick = async e => {
            if (e.target.closest('.vs-all')) { max += 40; return list(); }
            const g = e.target.closest('[data-r]'); if (!g) return;
            const u = g.nextElementSibling, r = rows.get(g.dataset.r); u.hidden = !u.hidden; g.setAttribute('aria-expanded', !u.hidden); if (u.hidden || u.firstChild) return;
            const line = (t, n) => `<span><q>${esc(t)}</q><b>${num(n)}</b></span>`, pg = r.pages.length ? '<h5>본 화면</h5>' + r.pages.map(x => line(x.p.name + (x.p.name === x.p.sub ? '' : ' · ' + x.p.sub), x.n)).join('') : '';
            if (!r.n) { u.innerHTML = pg; return; }
            u.innerHTML = '<h5>들어온 곳</h5><span>불러오는 중…</span>' + pg;
            const at = new Date(Date.parse(r.d + 'T00:00:00+09:00') + r.h * 3600e3).toISOString().replace('.000', '');
            try {
                const refs = []; for (const s of S) if (r.by[s]) refs.push(...((await api(`stats/hits/${H.find(x => x.path === '/visit-' + s).path_id}?start=${at}&end=${at}&limit=100`)).refs || []));
                u.innerHTML = '<h5>들어온 곳</h5>' + (group(refs).map(x => line(x.name, x.n)).join('') || '<span>알 수 없음</span>') + pg;
            } catch (x) { u.innerHTML = '<h5>들어온 곳</h5><span>못 불러왔어요</span>' + pg; }
        };
        const W = [['locations', '나라', land], ['systems', '기기', x => x.name], ['browsers', '브라우저', x => x.name]], who = M.querySelector('.vs-who');
        try {
            if (!got[k].who) got[k].who = {};
            for (const s of S) if (!got[k].who[s]) { const o = {}; for (const w of W) o[w[0]] = H.some(x => x.path === '/visit-' + s) ? (await api(`stats/${w[0]}?${span(a, b)}&limit=20&path_by_name=true&include_paths=${encodeURIComponent('/visit-' + s)}`)).stats || [] : []; got[k].who[s] = o; }
        } catch (e) { if (live()) who.innerHTML = '<p class="vs-none">나라 · 기기를 못 불러왔어요</p>'; return; }
        if (!live()) return;
        who.innerHTML = W.map(w => {
            const m = new Map(); S.forEach(s => got[k].who[s][w[0]].forEach(x => { const n = (x.name || x.id) && w[2](x) || '알 수 없음'; m.set(n, (m.get(n) || 0) + x.count); }));
            const l = [...m].sort((x, y) => y[1] - x[1]); return `<h4>${w[1]}</h4>` + (l.map(x => `<div class="vs-l"><div class="vs-li"><div><p>${esc(x[0])}</p><em style="width:${x[1] / l[0][1] * 100}%"></em></div><b>${num(x[1])}</b></div></div>`).join('') || '<p class="vs-none">아직 기록이 없어요</p>');
        }).join('');
    }
    draw();
}
