/* ==========================================================================
   lab.js — 클린룸 노트 양식 (공통 엔진 · 카테고리 목록 모양 'lab' · script.js renderLab 이 그 카테고리 열 때만 불러옴)
   - 세 칸: 웨이퍼(번호마다 공정 흐름) · 노트(그 카테고리 글 그대로 = 본문은 글 엔진) · 장비(찾아보기)
   - 데이터 data/lab.json (잠김 · 형식 data/README.md) · 저장은 전부 ghdb.commit → 되돌리기 자동 · 지우기 = 공통 휴지통
   - 공정은 글로 적음: 한 줄에 하나 '10/6 열처리' (날짜는 없어도 됨) → 화면이 타임라인으로
   - 가져오기: JSON 파일 { memo, wafers, tools, posts:[{date,title,body}] } · 이미 있는 웨이퍼 번호 · 글은 건너뜀, 장비는 빈 칸만 채움
   ========================================================================== */
const PATH = 'data/lab.json', POSTS = 'data/posts.json', LS = 'lab-tab';
const repo = () => window.ghdb.repo();
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
const KIND = { cap: '커패시터', rs: 'R-sensor', '': '미정' };
const STAT = { on: '진행 중', done: '완료', bad: '실패', '': '미정' };
const I = d => `<svg class="lb-i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const TUNE = I('<path d="M4 8h9M17 8h3M4 16h3M11 16h9"/><circle cx="15" cy="8" r="2"/><circle cx="9" cy="16" r="2"/>'), PLUS = I('<path d="M12 5v14M5 12h14"/>'), CAM = I('<rect x="3.5" y="5" width="17" height="14" rx="3"/><circle cx="9" cy="10" r="1.6"/><path d="M4 17l4.8-4 3.4 2.7 3-2.6 5 4.2"/>'), PEN = I('<path d="M12 20h8"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>'), BIN = I('<path d="M4 7h16M9.5 7V4.5h5V7M6 7l1 13h10l1-13"/>'), IN = I('<path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M5 20h14"/>'), DOWN = I('<path d="m6 9 6 6 6-6"/>');

let C = null, root = null, D = null, tab = 'wafer', q = '', kind = 'all', grp = '', open = {}, edit = null, wired = false;
const norm = d => { d = d && typeof d === 'object' ? d : {}; d.v = 1; d.memo = d.memo || ''; d.wafers = d.wafers || []; d.tools = d.tools || []; d.wafers.forEach(splitNo); return d; };
// 번호 칸에 '1 (이전 #20)' 처럼 적힌 것 → 번호 1 · 이전 번호 #20 (정렬은 번호로만)
function splitNo(w) { const m = /^\s*#?\s*(.+?)\s*\(\s*이전\s*(.+?)\s*\)\s*$/.exec(String(w.no)); if (m) { w.no = m[1]; w.old = w.old || m[2]; } }
const can = () => window.ghdb.hasToken();

/* ---------- 공정 글 ↔ 단계 ---------- */
export function parseSteps(text) {
    return String(text || '').split(/\n/).map(s => s.trim().replace(/^(→|->|-)\s*/, '')).filter(Boolean).map(s => {
        const m = /^(\d{1,2})\s*[\/.]\s*(\d{1,2})(?=\s|$)\s*(.*)$/.exec(s);
        return m && +m[1] >= 1 && +m[1] <= 12 && +m[2] >= 1 && +m[2] <= 31 ? { d: +m[1] + '/' + +m[2], t: m[3] } : { d: '', t: s };
    });
}
const stepText = st => (st || []).map(s => (s.d ? s.d + ' ' : '') + s.t).join('\n');
const today = () => { const d = new Date(); return (d.getMonth() + 1) + '/' + d.getDate(); };
const noOf = w => parseInt((/\d+/.exec(String(w.no)) || [0])[0], 10) || 0;

/* ---------- 저장: 화면 먼저 · 못 저장하면 원래대로 ---------- */
async function save(msg, fn, extra, files) {
    if (!can()) { window.ghdb.askToken && window.ghdb.askToken(); return false; }
    const was = JSON.stringify(D), al = C.alive;
    fn(D); draw();
    try {
        const r = await repo().commit(msg, files || {}, Object.assign({ [PATH]: { fallback: {}, mutate: cur => { cur = norm(cur); fn(cur); return cur; } } }, extra || {}));
        D = norm(r[PATH]); if (al() && !edit) draw();
        return true;
    } catch (e) { console.error('[lab]', e); D = JSON.parse(was); if (al()) draw(); bangAsk.say('저장하지 못했어요: ' + (e.message || e)); return false; }
}
const put = (key, o) => d => { const i = d[key].findIndex(x => x.id === o.id); if (i < 0) d[key].push(o); else d[key][i] = o; };
async function del(key, o, name) {
    if (!await bangAsk.yes(`「${name}」 휴지통으로 옮길까요?`)) return;
    let extra = {};
    try { const T = await import(new URL('trash.js?v=3', import.meta.url).href); extra = T.part([{ kind: key === 'tools' ? '장비' : '웨이퍼', title: name, text: o.memo || '', path: PATH, key, item: o, files: (o.img || []).map(x => x.u) }]); }
    catch (e) { bangAsk.say('휴지통을 못 불러와서 지우지 않았어요. 잠시 뒤 다시 해 주세요.'); return; }
    save('클린룸: 휴지통', d => { d[key] = d[key].filter(x => x.id !== o.id); }, extra);
}

/* ---------- 그리기 ---------- */
const btn = (a, v, ic, lbl, cls) => `<button type="button" class="lb-b ${cls || ''}" data-a="${a}" data-v="${esc(v)}"${ic ? ` aria-label="${lbl}" title="${lbl}"` : ''}>${ic || lbl}</button>`;
const chips = (a, rows, on) => `<div class="lb-chips">${rows.map(([k, n, c]) => `<button type="button" class="lb-chip${k === on ? ' on' : ''}" data-a="${a}" data-v="${esc(k)}">${esc(n)}${c != null ? `<small>${c}</small>` : ''}</button>`).join('')}</div>`;
const field = (k, label, val, area) => `<label class="lb-f"><span>${label}</span>${area ? `<textarea name="${k}" rows="${area}">${esc(val)}</textarea>` : `<input name="${k}" value="${esc(val)}" autocomplete="off">`}</label>`;
const pick = (k, label, val, map) => `<label class="lb-f"><span>${label}</span><select name="${k}">${Object.keys(map).map(x => `<option value="${x}"${x === (val || '') ? ' selected' : ''}>${map[x]}</option>`).join('')}</select></label>`;
const formEnd = '<div class="lb-fe"><button type="button" class="lb-b" data-a="cancel">취소</button><button type="submit" class="lb-b pri">저장</button></div>';

function wForm(w) {
    return `<form class="lb-card lb-form" data-form="wafers" data-id="${esc(w.id)}"><div class="lb-f3">${field('no', '번호', w.no)}${pick('kind', '종류', w.kind, KIND)}${pick('st', '상태', w.st, STAT)}</div>` +
        field('steps', '공정 (한 줄에 하나 · 앞에 날짜)', stepText(w.steps), Math.max(4, (w.steps || []).length + 1)) + field('old', '이전 번호 (바꿨을 때 · 예: #19 → #4)', w.old || '') + field('memo', '메모', w.memo || '', 3) + formEnd + '</form>';
}
// 사진: wafers[].img = [{ u: 'data/images/…', d: '12/24' }] · 톡 = 크게 (옆으로 넘기기)
//   + 노트 본문 사진 (설명이나 바로 위 제목이 '12번 …') 도 저절로 모음 → 카드 맨 위 = 가장 최신 사진 (노트에 새 사진을 넣으면 따로 할 일 없이 바뀜)
const RENUM = '2026-12-24';   // 번호를 새로 매긴 날: 그날까지의 노트에 '(이전 …)' 없이 적힌 번호 = 이전 번호
let NP = [], npSeq = 0;
const isoOf = d => { const m = /^(\d{1,2})\/(\d{1,2})$/.exec(d || ''); if (!m) return ''; const n = new Date(Date.now() + 864e5), y = n.getFullYear(), t = new Date(y, m[1] - 1, +m[2]); return `${t > n ? y - 1 : y}-${m[1].padStart(2, '0')}-${m[2].padStart(2, '0')}`; };
export function notePics(text, date) {
    const out = [], num = s => { const m = /^\s*(?:#\s*(\d+)\s*번?|(\d+)\s*번)(?!\d)\s*(?:\(\s*이전\s*#?\s*(\d+)[^)]*\))?\s*[·:-]?\s*(.*)$/.exec(s); return m && { no: m[1] || m[2], was: m[3] || '', rest: m[4] }; };
    let cur = null, lv = 0, d = date || '';
    String(text || '').split('\n').forEach(l => {
        const h = /^(#{1,3})\s+(.*)$/.exec(l), at = /^@@.*?(\d\d)\.(\d\d)\.(\d\d)/.exec(l);
        if (h) { const n = num(h[2]); if (n || h[1].length <= lv) { cur = n; lv = n ? h[1].length : 0; d = date || ''; } }
        else if (/^---+\s*$/.test(l)) { cur = null; lv = 0; d = date || ''; }
        else if (at) d = `20${at[1]}-${at[2]}-${at[3]}`;
        for (const m of l.matchAll(/!\[([^\]]*)\]\((data\/images\/[^)\s]+)/g)) { const c = num(m[1]), n = c || cur; if (n) out.push({ no: n.no, was: n.was, u: m[2], iso: d, t: c ? c.rest : m[1], post: date || '' }); }
    });
    return out;
}
const digits = s => (/\d+/.exec(String(s || '')) || [''])[0], oldOf = w => (/^\D*(\d+)/.exec(w.old || '') || ['', ''])[1];
const mine = (w, p) => !p.was && p.post <= RENUM ? !!w.old && oldOf(w) === p.no : digits(w.no) === p.no;
// 이 웨이퍼 사진 전부 (최신이 앞 · 같은 날이면 노트에서 뒤에 적힌 것 · 카드에 직접 넣은 것이 더 최신)
function shots(w) {
    const own = (w.img || []).map(x => ({ u: x.u, iso: isoOf(x.d), d: x.d, t: '', own: true })), has = new Set(own.map(x => x.u));
    return NP.filter(p => mine(w, p) && !has.has(p.u)).map(p => ({ u: p.u, iso: p.iso, d: p.iso ? +p.iso.slice(5, 7) + '/' + +p.iso.slice(8) : '', t: p.t })).concat(own).map((x, i) => [x, i]).sort((a, b) => b[0].iso.localeCompare(a[0].iso) || b[1] - a[1]).map(x => x[0]);
}
const pics = w => { const s = shots(w), one = (x, i) => `<button type="button" data-a="pic" data-v="${esc(w.id)}" data-i="${i}" aria-label="사진 크게"><img data-u="${esc(x.u)}" alt="">${x.d || x.t ? `<small>${esc([x.d, x.t].filter(Boolean).join(' · '))}</small>` : ''}</button>`; return s.length ? `<div class="lb-now">${one(s[0], 0)}</div>` + (s.length > 1 ? `<div class="lb-pics">${s.slice(1).map((x, i) => one(x, i + 1)).join('')}</div>` : '') : ''; };
const meta = w => { const st = w.steps || [], last = st[st.length - 1], n = shots(w).length; return [w.kind ? KIND[w.kind] : '', st.length + '단계', last && last.d, n ? '사진 ' + n : ''].filter(Boolean).map(esc).join(' · '); };
// 최근 노트 40개 본문에서 사진 모으기 (화면 먼저 · 다 읽으면 사진 칸만 바꿔 끼움 → 적던 칸 그대로)
async function readNotes() {
    if (!C.text) return;
    const me = ++npSeq, o = C, ps = C.posts().filter(p => p.file && /\.txt$/.test(p.file)).sort((a, b) => (b.date || '').localeCompare(a.date || '') || (b.n || 0) - (a.n || 0)).slice(0, 40).reverse(), got = [];
    let at = 0; const run = async () => { while (at < ps.length) { const i = at++; got[i] = await o.text(ps[i].file).then(t => notePics(t, ps[i].date), () => []); } };
    await Promise.all([run(), run(), run(), run()]);
    if (me !== npSeq || !o.alive() || !root) return;
    NP = [].concat(...got);
    D.wafers.forEach(w => { const c = root.querySelector(`.lb-card[data-w="${CSS.escape(w.id)}"]`); if (!c) return; c.querySelector('.lb-ht small').innerHTML = meta(w); const s = c.querySelector('.lb-sh'); if (s) { s.innerHTML = pics(w); paint(s); } });
}
function paint(el) { el.querySelectorAll('img[data-u]').forEach(im => { const u = im.dataset.u; im.removeAttribute('data-u'); C.imgUrl(u).then(s => { if (s) im.src = s; }); }); }
async function addPics(id, files) {
    if (!can()) return window.ghdb.askToken && window.ghdb.askToken();
    const w = D.wafers.find(x => x.id === id); if (!w || !files.length) return;
    const T = await import(new URL('glass-toast.js?v=3', import.meta.url).href).catch(() => null), n = files.length, t = T && T.toast(`#${w.no} 사진 올리는 중… 0/${n}`, { ms: 0, spin: true });
    try {
        const up = {}, add = [], r = repo();
        for (const f of files) {
            const x = await r.putImage(f); up[x.path] = x.sha; C.local(x.path, URL.createObjectURL(f)); add.push({ u: x.path, d: today() });
            if (T) T.update(t, `#${w.no} 사진 올리는 중… ${add.length}/${n}`);
        }
        const ok = await save(`클린룸: #${w.no} 사진`, d => { const x = d.wafers.find(y => y.id === id); if (x) x.img = (x.img || []).concat(add); }, null, up);
        if (T) { T.dismiss(t); if (ok) T.toast(`#${w.no} 사진 ${n}장 넣었어요`); }
    } catch (e) { console.error('[lab]', e); if (T) T.dismiss(t); bangAsk.say('사진을 못 올렸어요: ' + (e.message || e)); }
}
function big(id, at) {
    const w = D.wafers.find(x => x.id === id); if (!w) return;
    const L = shots(w), el = document.createElement('div'); el.className = 'lb-big'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', '#' + w.no + ' 사진');
    el.innerHTML = `<div class="lb-bigs">${L.map(x => `<figure><img data-u="${esc(x.u)}" alt=""></figure>`).join('')}</div>${can() ? `<button type="button" class="lb-bin" aria-label="이 사진 빼기">${BIN}</button>` : ''}`;
    const s = el.firstChild, key = e => { if (e.key === 'Escape') shut(); }, shut = () => { el.remove(); document.removeEventListener('keydown', key); window.removeEventListener('hashchange', shut); };
    const bin = el.querySelector('.lb-bin'), see = () => { const x = L[Math.round(s.scrollLeft / s.clientWidth)]; if (bin) bin.hidden = !(x && x.own); };   // 노트 사진은 노트에서 뺌
    document.body.appendChild(el); paint(el); s.scrollLeft = at * s.clientWidth; see(); s.addEventListener('scroll', see, { passive: true });
    document.addEventListener('keydown', key); window.addEventListener('hashchange', shut);
    el.addEventListener('click', async e => {
        if (!e.target.closest('.lb-bin')) return shut();
        const x = L[Math.round(s.scrollLeft / s.clientWidth)]; if (!x || !await bangAsk.yes('이 사진을 뺄까요?')) return;
        shut();
        save(`클린룸: #${w.no} 사진 빼기`, d => { const y = d.wafers.find(z => z.id === id); if (y) { y.img = (y.img || []).filter(z => z.u !== x.u); if (!y.img.length) delete y.img; } }, null, { [x.u]: null });
    });
}
function wCard(w) {
    if (edit === w.id) return wForm(w);
    const st = w.steps || [], last = st[st.length - 1], on = !!open[w.id];
    return `<section class="lb-card${on ? ' open' : ''}" data-w="${esc(w.id)}"><button type="button" class="lb-hd" data-a="open" data-v="${esc(w.id)}" aria-expanded="${on}">` +
        `<span class="lb-no">#${esc(w.no)}</span><span class="lb-ht"><b>${esc(last ? last.t : '기록 없음')}</b><small>${meta(w)}</small></span>` +
        `<span class="lb-st s-${w.st || 'x'}">${STAT[w.st || '']}</span>${DOWN}</button>` +
        (on ? `<div class="lb-bd">${w.old ? `<p class="lb-old">이전 ${esc(w.old)}</p>` : ''}<div class="lb-sh">${pics(w)}</div><ol class="lb-tl">${st.map(s => `<li><time>${esc(s.d)}</time><span>${esc(s.t)}</span></li>`).join('')}</ol>` +
            (w.memo ? `<p class="lb-memo">${esc(w.memo)}</p>` : '') +
            `<form class="lb-add" data-form="step" data-id="${esc(w.id)}"><input name="t" placeholder="${today()} 다음 공정" autocomplete="off" aria-label="다음 공정"><button type="submit" class="lb-b" aria-label="공정 추가">${PLUS}</button><label class="lb-b" title="사진 추가" aria-label="사진 추가">${CAM}<input type="file" accept="image/*" multiple hidden data-pic="${esc(w.id)}"></label></form>` +
            `<div class="lb-acts">${btn('edit', w.id, PEN, '수정', 'sm')}${btn('delw', w.id, BIN, '삭제', 'sm')}</div></div>` : '') + '</section>';
}
function tForm(t) {
    return `<form class="lb-card lb-form" data-form="tools" data-id="${esc(t.id)}">${field('name', '장비 이름', t.name)}<div class="lb-f3">${field('group', '분류', t.group || '')}${field('model', '모델', t.model || '')}${field('maker', '제조사', t.maker || '')}</div>` +
        field('loc', '위치', t.loc || '') + field('use', '용도', t.use || '', 2) + field('spec', '사양', t.spec || '', 4) + field('memo', '내 메모 (레시피 · 주의할 점)', t.memo || '', 4) + field('url', '링크', t.url || '') + formEnd + '</form>';
}
function tCard(t) {
    if (edit === t.id) return tForm(t);
    const on = !!open[t.id], sec = (n, v) => v ? `<dt>${n}</dt><dd>${esc(v)}</dd>` : '';
    return `<section class="lb-card${on ? ' open' : ''}"><button type="button" class="lb-hd" data-a="open" data-v="${esc(t.id)}" aria-expanded="${on}"><span class="lb-ht"><b>${esc(t.name)}</b><small>${[t.group, t.model, t.loc].filter(Boolean).map(esc).join(' · ')}</small></span>${DOWN}</button>` +
        (on ? `<div class="lb-bd"><dl class="lb-dl">${sec('내 메모', t.memo)}${sec('용도', t.use)}${sec('사양', t.spec)}${sec('제조사', t.maker)}</dl>` +
            `<div class="lb-acts">${/^https?:\/\//.test(t.url || '') ? `<a class="lb-b" href="${esc(t.url)}" target="_blank" rel="noopener noreferrer">장비 페이지</a>` : ''}${btn('edit', t.id, PEN, '수정', 'sm')}${btn('delt', t.id, BIN, '삭제', 'sm')}</div></div>` : '') + '</section>';
}
const hit = (...a) => !q || a.join(' ').toLowerCase().includes(q.toLowerCase());
const empty = s => `<p class="lb-empty">${s}</p>`;

function body() {
    if (tab === 'wafer') {
        const all = D.wafers.slice().sort((a, b) => noOf(a) - noOf(b)), n = k => all.filter(w => (w.kind || '') === k).length;
        const list = all.filter(w => (kind === 'all' || (w.kind || '') === kind) && hit('#' + w.no, w.old, stepText(w.steps), w.memo, KIND[w.kind || '']));
        return (edit === 'memo' ? `<form class="lb-card lb-form" data-form="memo">${field('memo', '기준 조건', D.memo, 3)}${formEnd}</form>`
            : `<button type="button" class="lb-base" data-a="edit" data-v="memo"><span>기준</span>${D.memo ? esc(D.memo) : '자주 보는 조건 적어 두기 (예: 증착 두께)'}</button>`) +
            chips('kind', [['all', '전체', all.length], ['cap', '커패시터', n('cap')], ['rs', 'R-sensor', n('rs')], ['', '미정', n('')]], kind) +
            (edit === 'new' ? wForm({ id: 'new', no: '', kind: 'cap', st: 'on', steps: [] }) : '') +
            (list.map(wCard).join('') || (edit === 'new' ? '' : empty(all.length ? '맞는 웨이퍼가 없어요' : '+ 를 눌러 첫 웨이퍼를 적어 보세요')));
    }
    if (tab === 'tool') {
        const gs = {}; D.tools.forEach(t => { const g = t.group || '기타'; gs[g] = (gs[g] || 0) + 1; });
        if (grp && !gs[grp]) grp = '';
        const list = D.tools.filter(t => (!grp || (t.group || '기타') === grp) && hit(t.name, t.group, t.model, t.maker, t.loc, t.use, t.spec, t.memo)).sort((a, b) => (a.group || '').localeCompare(b.group || '') || a.name.localeCompare(b.name));
        return (D.tools.length ? chips('grp', [['', '전체', D.tools.length]].concat(Object.keys(gs).sort().map(g => [g, g, gs[g]])), grp) : '') +
            (edit === 'new' ? tForm({ id: 'new', name: '' }) : '') + (list.map(tCard).join('') || (edit === 'new' ? '' : empty(D.tools.length ? '맞는 장비가 없어요' : '아직 장비가 없어요 · 가져오기나 + 로 넣어 주세요')));
    }
    const ps = C.posts().filter(p => hit(p.title, p.summary, (p.tags || []).join(' '))).sort((a, b) => (b.pin ? 1 : 0) - (a.pin ? 1 : 0) || (b.date || '').localeCompare(a.date || ''));
    return ps.length ? '<div class="lb-notes">' + ps.map(p => `<a href="#${esc(C.slug(p))}"><time>${esc((p.date || '').slice(2).replace(/-/g, '.'))}</time><span><b>${esc(p.title || '(제목 없음)')}</b>${p.summary ? `<small>${esc(p.summary)}</small>` : ''}</span></a>`).join('') + '</div>' : empty(q ? '맞는 노트가 없어요' : '+ 를 누르면 글쓰기로 가요');
}
function list() { const el = root && root.querySelector('.lb-body'); if (el) { el.innerHTML = body(); paint(el); } }
function draw() {
    if (!root || !C.alive()) return;
    const T = [['wafer', '웨이퍼', D.wafers.length], ['note', '노트', C.posts().length], ['tool', '장비', D.tools.length]];
    root.innerHTML = `<div class="lb"><header class="lb-top"><h2>${esc(C.board.name)}</h2><span>${C.view ? btn('view', '', TUNE, '노트 보기 설정') : ''}${can() ? `<label class="lb-b" title="가져오기" aria-label="가져오기">${IN}<input type="file" accept=".json,application/json" hidden></label>${btn('new', '', PLUS, '추가', 'pri')}` : ''}</span></header>` +
        `<nav class="lb-tabs" role="tablist">${T.map(([k, n, c]) => `<button type="button" role="tab" aria-selected="${k === tab}" data-a="tab" data-v="${k}">${n}<small>${c || ''}</small></button>`).join('')}</nav>` +
        `<input class="lb-q" type="search" placeholder="찾기" aria-label="찾기" value="${esc(q)}"><div class="lb-body"></div></div>`;
    list();
}

/* ---------- 가져오기 ---------- */
async function bring(file) {
    let j; try { j = JSON.parse(await file.text()); } catch (e) { return bangAsk.say('JSON 파일이 아니에요'); }
    const W = (Array.isArray(j.wafers) ? j.wafers : []).filter(w => w && w.no != null).map(w => ({ id: uid('w'), no: String(w.no), kind: KIND[w.kind] ? w.kind : '', st: STAT[w.st] ? w.st : '', steps: Array.isArray(w.steps) ? w.steps.map(s => ({ d: String(s.d || ''), t: String(s.t || '') })) : parseSteps(w.steps), memo: String(w.memo || '') }));
    const TK = ['group', 'model', 'maker', 'loc', 'use', 'spec', 'memo', 'url'];
    const T = (Array.isArray(j.tools) ? j.tools : []).filter(t => t && t.name).map(t => { const o = { id: uid('t'), name: String(t.name) }; TK.forEach(k => { if (t[k]) o[k] = String(t[k]); }); return o; });
    const have = new Set(C.posts().map(p => p.date + '|' + p.title)), used = new Set(C.db().posts.map(p => p.id));
    const N = (Array.isArray(j.posts) ? j.posts : []).filter(p => p && /^\d{4}-\d\d-\d\d$/.test(p.date || '') && p.title && p.body && !have.has(p.date + '|' + p.title)).map(p => {
        const b = C.board.id + '/' + p.date.replace(/-/g, '').slice(2); let id = b, k = 2; while (used.has(id)) id = b + '_' + (k++); used.add(id);
        return { e: { id, board: C.board.id, title: String(p.title), date: p.date, file: 'data/post/' + id + '.txt', hidden: true }, body: String(p.body).trim() + '\n' };
    });
    const nw = W.filter(w => !D.wafers.some(x => String(x.no) === w.no)).length, nt = T.filter(t => !D.tools.some(x => x.name === t.name)).length;
    if (!W.length && !T.length && !N.length) return bangAsk.say('가져올 게 없어요 (노트는 이미 있는 것)');
    if (!await bangAsk.yes(`가져올까요?\n웨이퍼 ${nw} · 장비 ${nt} · 노트 ${N.length} 새로\n이미 있는 웨이퍼는 그대로, 장비는 빈 칸만 채워요`)) return;
    const extra = {}, text = {};
    if (N.length) { N.forEach(n => { text[n.e.file] = n.body; }); extra[POSTS] = { fallback: { boards: [], posts: [] }, mutate: db => { N.forEach(n => { if (!db.posts.some(x => x.id === n.e.id)) db.posts.unshift(n.e); }); return C.number(db); } }; }
    const fn = d => {
        if (j.memo && !d.memo) d.memo = String(j.memo);
        W.forEach(w => { if (!d.wafers.some(x => String(x.no) === w.no)) d.wafers.push(w); });
        T.forEach(t => { const x = d.tools.find(y => y.name === t.name); if (!x) d.tools.push(t); else TK.forEach(k => { if (t[k] && !x[k]) x[k] = t[k]; }); });
    };
    try {
        const r = await repo().commit('클린룸: 가져오기', {}, Object.assign({ [PATH]: { fallback: {}, mutate: cur => { cur = norm(cur); fn(cur); return cur; } } }, extra), null, text);
        D = norm(r[PATH]); if (r[POSTS]) C.setDb(r[POSTS], text); draw();
    } catch (e) { console.error('[lab]', e); bangAsk.say('가져오지 못했어요: ' + (e.message || e)); }
}

/* ---------- 누르기 ---------- */
function onClick(e) {
    const b = e.target.closest('[data-a]'); if (!b || !root.contains(b)) return;
    const a = b.dataset.a, v = b.dataset.v;
    if (a === 'tab') { tab = v; q = ''; edit = null; try { localStorage.setItem(LS, tab); } catch (er) {} return draw(); }
    if (a === 'open') { open[v] = !open[v]; return list(); }
    if (a === 'pic') return big(v, +b.dataset.i);
    if (a === 'kind') { kind = v; return list(); }
    if (a === 'grp') { grp = v; return list(); }
    if (a === 'cancel') { edit = null; return list(); }
    if (a === 'edit') { if (!can()) return; edit = v; return list(); }
    if (a === 'view') return C.view();
    if (a === 'new') { if (tab === 'note') return C.write(); edit = 'new'; list(); const i = root.querySelector('.lb-form input'); return i && i.focus(); }
    if (a === 'delw') { const w = D.wafers.find(x => x.id === v); return w && del('wafers', w, '#' + w.no); }
    if (a === 'delt') { const t = D.tools.find(x => x.id === v); return t && del('tools', t, t.name); }
}
function onSubmit(e) {
    const f = e.target.closest('[data-form]'); if (!f) return; e.preventDefault();
    const k = f.dataset.form, val = n => (f.elements[n] ? f.elements[n].value.trim() : ''), id = f.dataset.id;
    if (k === 'memo') { const m = val('memo'); edit = null; return save('클린룸: 기준 조건', d => { d.memo = m; }); }
    if (k === 'step') {
        const s = parseSteps(val('t'))[0]; if (!s || !s.t) return; if (!s.d) s.d = today();
        return save('클린룸: 공정 추가', d => { const w = d.wafers.find(x => x.id === id); if (w) (w.steps = w.steps || []).push(s); });
    }
    const old = D[k].find(x => x.id === id), o = Object.assign({}, old || { id: uid(k[0]) });
    if (k === 'wafers') {
        o.no = val('no').replace(/^#/, ''); if (!o.no) return f.elements.no.focus();
        if (D.wafers.some(x => x.id !== o.id && String(x.no) === o.no)) return bangAsk.say('#' + o.no + ' 은 이미 있어요');
        o.kind = val('kind'); o.st = val('st'); o.steps = parseSteps(val('steps')); o.memo = val('memo'); o.old = val('old'); if (!o.old) delete o.old;
    } else {
        ['name', 'group', 'model', 'maker', 'loc', 'use', 'spec', 'memo', 'url'].forEach(n => { o[n] = val(n); if (!o[n]) delete o[n]; });
        if (!o.name) return f.elements.name.focus();
    }
    edit = null; open[o.id] = true;
    save(k === 'wafers' ? '클린룸: 웨이퍼 저장' : '클린룸: 장비 저장', put(k, o));
}
function wire() {
    if (wired) return; wired = true;
    // 되돌리기 · 다시 (undo.js): 이 화면이 열려 있으면 그 자리에서 다시 읽어 그림
    window.addEventListener('ghdb-undo', e => {
        const d = e.detail || {};
        if (!root || !root.isConnected || !C.alive() || d.base !== repo().base || !(d.paths || []).includes(PATH) || d.paths.some(p => p !== PATH && p !== 'data/trash.json')) return;   // 노트까지 섞인 것(가져오기)은 새로고침
        e.preventDefault(); repo().readJSON(PATH, {}).then(x => { D = norm(x); edit = null; draw(); });
    });
}

// o = { board, posts()(이 카테고리 글), slug(p), db(), setDb(db, 새 본문들), number(db), write()(새 글), alive() }
export async function mount(page, o) {
    C = o; edit = null; q = '';
    try { tab = localStorage.getItem(LS) || 'wafer'; } catch (e) {}
    if (!['wafer', 'note', 'tool'].includes(tab)) tab = 'wafer';
    const d = norm(await repo().readJSON(PATH, {}));
    if (!o.alive()) return;
    D = d; page.innerHTML = ''; root = document.createElement('div'); page.appendChild(root);
    root.addEventListener('click', onClick); root.addEventListener('submit', onSubmit);
    root.addEventListener('input', e => { if (e.target.classList.contains('lb-q')) { q = e.target.value.trim(); list(); } });
    root.addEventListener('change', e => { if (e.target.dataset.pic) { const f = [...e.target.files]; e.target.value = ''; return addPics(e.target.dataset.pic, f); } if (e.target.type === 'file' && e.target.files[0]) { bring(e.target.files[0]); e.target.value = ''; } });
    wire(); draw(); readNotes();
}
