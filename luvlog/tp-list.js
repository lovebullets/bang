/* ♥ 티팟 백업 목록 (하비에르 · 주인만) — admin.js 가 목록 자리(#main)에 그림 · 자료 = data/luvlog/tp.json (T.cfg · 모양은 tp.js 머리)
   모양 = 하비에르 대문(/javier) 헤더의 말투: 빗금 띠 · ◆ 기록 줄 · 스캔라인 사진 · 굵은 이름(Anton) (글자 자리엔 진짜 정보만) · OOC · AU 는 글자 줄만
   첫 화면 #c=♥ : MAIN🃏 · MAIN🌼 · OOC · AU (+ 로 추가) · 아직 안 나눈 방 · 그 밖의 ♥ 글
   채팅방   #c=♥/<묶음 id> : 달(접기) → 에피소드 카드 (하루 = 글 하나) · 채팅 속 날짜 / 채팅한 날 (이 기기 lv_tps_<블로그>) · 같은 걸 또 누르면 거꾸로
   꾹 = MAIN 글자 바꾸기 · 사진 바꾸기 · 자리 맞추기(끌기) · 빼기 · 옮기기 / 채팅방 이름 · 옮기기(채팅방째) · 지우기 (⋯ 버튼 없음) · 옮기는 일은 tp.js, 고르는 창은 caveduck/move.js (드림홈과 같이)
   사진 = tp.json covers {main1|main2: {h 잠긴 사진(javier.json im · keep), x, y 자리 0~100}} · 글자 = txt {main1|main2: {n 이름, s 위 작은 글씨, c 숫자 칸, b 아래 한 줄}, top: {s 맨 위 ◆ 줄}} */
import { KINDS_TP, FLAT_TP, SEED_TP, merge as mergeG, edit as editG, isRoot } from '../caveduck/groups.js?v=5';
import * as MV from '../caveduck/move.js?v=1';
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])), p2 = n => String(n).padStart(2, '0');
const tx = (c, k) => ((c && c.txt) || {})[k] || {};   // 손으로 바꾼 글자 (비우면 저절로)
export const groups = c => mergeG(SEED_TP, (c && c.groups) || []).map(x => isRoot(x) && tx(c, x.id).n ? Object.assign({}, x, { name: tx(c, x.id).n }) : x);
export const nameOf = (c, g) => { const x = g && groups(c).find(y => y.id === g); return x ? x.name : ''; };
/* 실제 채팅한 날 (작은 글씨): 26.12.24 · 며칠에 걸쳤으면 26.12.24 ~ 25 */
export const chatDay = q => { if (!q || !q[0]) return ''; const f = s => { const d = new Date(s); return [p2(d.getFullYear() % 100), p2(d.getMonth() + 1), p2(d.getDate())]; }, a = f(q[0]), b = f(q[1] || q[0]), i = a.findIndex((x, k) => x !== b[k]); return a.join('.') + (i < 0 ? '' : ' ~ ' + b.slice(i).join('.')); };
/* 글 줄에 이름표 달기 (저장된 글은 그대로 · 화면에서만): bg 있는 묶음 · au 제목이 저절로 붙은 것 · q 채팅한 날 */
export function mark(c, posts, isBk) {
  if (!c || !c.days) return; const G = groups(c), nm = new Set([...G.map(x => x.name), '티팟 백업', '(제목 없음)', '']);
  posts.forEach(p => { const d = p.k && c.days[p.id]; if (!d) return; p.td = 1; p.q = chatDay(d.q); if (isBk(p.c)) p.bg = G.some(x => x.id === d.g && !x.del) ? d.g : ''; const t = (c.rooms[d.r] || {}).t; if (t) p.g = (p.g || []).filter(x => x !== t);
    if (nm.has(p.t || '') || /· \d+월 \d+일( \(\d+\))?$/.test(p.t)) { p.au = 1; p.t = nameOf(c, d.g) || '티팟 백업'; } });
}
const WD = '일월화수목금토', utc = k => { const [y, m, d] = k.split('.').map(Number), t = new Date(0); t.setUTCFullYear(y, m - 1, d); return t; };
const stat = l => { const d = new Set(l.map(p => p.d)), n = l.reduce((a, p) => a + p.n, 0), s = l.map(p => p.d).sort(); return { d: d.size, n, a: s[0], z: s[s.length - 1] }; };
const range = s => !s.d ? '' : s.a === s.z ? s.a : s.a + ' ~ ' + (s.a.slice(0, 4) === s.z.slice(0, 4) ? s.z.slice(5) : s.z);

/* o = { main 자리, name ♥, sub 묶음 id, rows(글들) 원래 줄 모양, posts 이 카테고리 글, wire } · T = admin.js TP */
let last = ''; const OPEN = {};   // OPEN = 접고 편 달 (이 창)
export function board(T, o) {
  css(); const c = T.cfg || { groups: [], rooms: {}, days: {} }, G = groups(c), live = G.filter(x => !x.del), root = '#c=' + encodeURIComponent(o.name), href = g => root + '/' + g;
  const L = o.posts.filter(p => p.td).map(p => { const d = c.days[p.id]; return { p, id: p.id, d: p.d, q: (d.q || [])[0] || '', q2: (d.q || [])[1] || '', n: d.n == null ? (d.k || []).length : d.n, r: d.r, g: p.bg || '' }; }), at = g => L.filter(x => x.g === g), box = document.createElement('div'); box.className = 'tpl';
  const g = o.sub && live.find(x => x.id === o.sub) || o.sub === '-' && { id: '', name: '아직 안 나눈 방' };
  const name = n => { const m = /^([\x20-\x7e]+)(.*)$/.exec(n); return m ? `<b>${esc(m[1])}</b>${m[2] ? `<u>${esc(m[2])}</u>` : ''}` : `<b>${esc(n)}</b>`; };
  const pic = k => { const l = at(k), t = stat(l), n = l.slice().sort((a, b) => a.d + a.q < b.d + b.q ? 1 : -1)[0], x = tx(c, k), au = auto(k, t, n); return `<div class="tpd" data-r="${k}"${g ? '' : ` role="link" tabindex="0" data-go="${href(k)}"`}><div class="im">${cover(T, k)}<div class="nm"><small>${esc(x.s || au.s)}</small>${name(G.find(y => y.id === k).name)}</div></div><div class="bio"><p>${esc(x.b || au.b)}</p><span class="chip">${esc(x.c || au.c)}</span></div></div>`; };
  const tape = t => `<div class="tape" data-r="top"><p>◆ <span>${tx(c, 'top').s ? esc(tx(c, 'top').s) : t}</span></p></div>`, lab = (n, x) => `<div class="lab"><h2>${n}</h2><i></i>${x || ''}</div>`;
  box.classList.toggle('still', last === location.hash); last = location.hash;   // 같은 화면을 다시 그릴 땐 등장 움직임 없이
  if (g) { const t = stat(at(g.id)), up = g.k && !isRoot(g) && G.find(x => x.id === g.k); box.innerHTML = `<a href="${root}" class="tpl-bk">‹ ${esc(o.name)}</a>` + (FLAT_TP.includes(g.id) ? `<div class="tpm one">${pic(g.id)}</div>` : `<div class="tpd txt"${g.id ? ` data-r="${g.id}"` : ''}><div class="nm"><small>${up ? esc(up.name) + ' // ' : ''}${t.d ? esc(range(t)) : 'NO RECORD'}</small>${name(g.name)}</div><div class="bio"><p>${t.d ? '최근 ' + t.z : '아직 비었어요'}</p><span class="chip">${t.d ? `${t.d}일 · ${t.n}턴` : 'NO RECORD'}</span></div></div>`) + days(T, at(g.id), g.id); }
  else {
    const row = (l, i, a, n, c) => { const s = stat(l); return `<li class="rw" ${a} role="link" tabindex="0"><p><i>${p2(i + 1)}</i>${!c && s.d ? `<time>${s.z.slice(2)}</time>` : ''}</p><div><b>${n}</b>${c || `<span>${s.n || 0}턴</span>`}</div></li>`; };
    const sec = ([k, n]) => { const l = live.filter(x => x.k === k && !isRoot(x)); return `<section>${lab(n, `<button type="button" data-add="${k}">+ 채팅방</button>`)}<ul>${l.map((x, i) => row(at(x.id), i, `data-r="${x.id}" data-go="${href(x.id)}"`, esc(x.name))).join('') || '<li class="tpl-no">아직 없어요</li>'}</ul></section>`; };
    const un = at(''), rs = [...new Set(un.map(x => x.r))], ot = o.posts.filter(p => !p.td), all = stat(L);
    box.innerHTML = `${tape(all.d ? `BACKUP FILE // ${all.n} TURNS<br>${range(all)}` : 'BACKUP FILE // EMPTY')}${!T.cfg.wp && L.some(p => FLAT_TP.includes(p.g)) ? '<button type="button" class="tpl-wp" data-wipe>MAIN🃏 · MAIN🌼 싹 비우기</button>' : ''}<div class="tpm">${FLAT_TP.map(pic).join('')}</div>${rs.length ? `<section>${lab('아직 안 나눈 방')}<ul>${rs.map((r, i) => { const l = un.filter(x => x.r === r), s = stat(l); return row(l, i, `data-u="${esc(r)}" data-go="${root}/-"`, `${esc(range(s))}<small>${s.d}일 · ${s.n}턴</small>`, `<button type="button" data-put="${esc(r)}">나누기</button>`); }).join('')}</ul></section>` : ''}${KINDS_TP.filter(x => !FLAT_TP.includes(x[0])).map(sec).join('')}${ot.length ? `<section class="ot">${lab('그 밖의 글')}${o.rows(ot)}</section>` : ''}`;
  }
  o.main.append(box); o.wire(); let lp = 0, held = false; const off = () => { clearTimeout(lp); lp = 0; };
  box.addEventListener('pointerdown', e => { held = false; const r = !e.button && !document.documentElement.classList.contains('lva-ed') && e.target.closest('[data-r]'); if (r && r.dataset.r !== '-' && !e.target.closest('button,.tpl-fit')) { const x = e.clientX, y = e.clientY; lp = setTimeout(() => { held = true; navigator.vibrate && navigator.vibrate(8); menu(T, r.dataset.r); }, 480); r._xy = [x, y]; } });
  box.addEventListener('pointermove', e => { if (lp && Math.hypot(e.movementX, e.movementY) > 6) off(); }); ['pointerup', 'pointercancel', 'pointerleave'].forEach(n => box.addEventListener(n, off)); box.addEventListener('contextmenu', e => { if (e.target.closest('[data-r]')) e.preventDefault(); });
  box.addEventListener('click', e => {
    if (e.target.closest('.tpl-fit')) return e.preventDefault(); if (held) { held = false; e.preventDefault(); e.stopPropagation(); return; } const b = e.target.closest('button'); if (!b) { const go = e.target.closest('[data-go]'); if (go && !document.documentElement.classList.contains('lva-ed')) location.hash = go.dataset.go; return; } e.preventDefault(); e.stopPropagation();
    if ('wipe' in b.dataset) return wipe(T, b); if (b.dataset.add) return add(T, b.dataset.add); if (b.dataset.put) return moveRoom(T, { r: b.dataset.put }); if (b.dataset.so) { const s = sort(T), k = b.dataset.so; T.A.ls.set('lv_tps_' + T.A.key, k + (s[0] === k ? (s[1] ? '' : '1') : '')); T.A.V.redo(); }
  }, true);
  box.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.dataset.go) location.hash = e.target.dataset.go; });
  box.querySelectorAll('details').forEach(d => d.addEventListener('toggle', () => { OPEN[d.dataset.m] = d.open; }));
}
/* ---------- 표지 ---------- */
const cv = (T, g) => { const c = FLAT_TP.includes(g) && ((T.cfg || {}).covers || {})[g]; return c && c.h ? c : null; }, pos = c => `${c.x == null ? 50 : c.x}% ${c.y == null ? 25 : c.y}%`;
const cover = (T, g) => { const c = cv(T, g), u = c && T.url(c.h); return u ? `<img src="${esc(u)}" alt="" draggable="false" style="object-position:${pos(c)}">` : ''; };
const setCover = (T, g, v) => local(T, c => { c.covers = Object.assign({}, c.covers); if (v) c.covers[g] = v; else delete c.covers[g]; }, 'luvlog: 표지');
function newCover(T, g) { T.A.pick(false, fs => { T.K.later(() => T.line(async () => { const h = await T.A.shrink(fs[0]); await T.pics('luvlog: 표지', [h], { 'data/luvlog/tp.json': { fallback: {}, mutate: c => { c = c || {}; c.covers = Object.assign({}, c.covers, { [g]: { h } }); return c; } } }); T.show(); })); }); }
/* 그림을 끌어서 보일 자리 고르기 (배너에서 바로) */
function fitCover(T, g) {
  const w = document.querySelector(`.tpd[data-r="${g}"]`); if (!w) return T.goto(g), setTimeout(() => document.querySelector(`.tpd[data-r="${g}"]`) && fitCover(T, g), 60); const im = w.querySelector('img'), c = cv(T, g); if (!im || !c) return;
  let x = c.x == null ? 50 : c.x, y = c.y == null ? 25 : c.y, d = null; const bar = document.createElement('div'); bar.className = 'tpl-fit'; bar.innerHTML = '<span>그림을 끌어서 맞춰요</span><button type="button" data-f="x">취소</button><button type="button" data-f="o" class="ok">완료</button>'; w.classList.add('fit'); im.parentNode.append(bar); w.scrollIntoView({ block: 'nearest' });
  const put = () => { im.style.objectPosition = `${x}% ${y}%`; }, lim = v => Math.max(0, Math.min(100, v));
  bar.addEventListener('pointerdown', e => { if (e.target.closest('button')) return; d = [e.clientX, e.clientY, x, y]; bar.setPointerCapture(e.pointerId); e.preventDefault(); });
  bar.addEventListener('pointermove', e => { if (!d) return; const W = im.clientWidth, H = im.clientHeight, k = Math.max(W / im.naturalWidth, H / im.naturalHeight), ox = im.naturalWidth * k - W, oy = im.naturalHeight * k - H; if (ox > 1) x = lim(d[2] - (e.clientX - d[0]) / ox * 100); if (oy > 1) y = lim(d[3] - (e.clientY - d[1]) / oy * 100); put(); });
  ['pointerup', 'pointercancel'].forEach(n => bar.addEventListener(n, () => { d = null; }));
  bar.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; e.stopPropagation(); if (b.dataset.f === 'o') setCover(T, g, { h: c.h, x: Math.round(x), y: Math.round(y) }); else T.show(); });
}
const sort = T => { const v = T.A.ls.get('lv_tps_' + T.A.key) || 'd'; return [v[0] === 'q' ? 'q' : 'd', v[1] === '1']; };   // d 채팅 속 날짜 · q 채팅한 날 · 1 = 오래된 순
function days(T, l, g) {
  if (!l.length) return '<p class="none">북마클릿에서 여기를 고르고 보내면 날짜별로 쌓여요</p>'; const [by, old] = sort(T), v = x => by === 'q' ? x.q : x.d + x.q; l = l.slice().sort((a, b) => (v(a) < v(b) ? 1 : v(a) > v(b) ? -1 : 0) * (old ? -1 : 1));
  const real = x => { const d = new Date(x.q); return x.q ? `${d.getFullYear()}.${p2(d.getMonth() + 1)}.${p2(d.getDate())}` : '날짜 모름'; }, day = x => by === 'd' ? x.d : real(x), wd = k => /^\d/.test(k) ? ' ' + WD[utc(k).getUTCDay()] : '', so = (k, n) => `<button type="button" data-so="${k}" class="${by === k ? 'on' : ''}" aria-pressed="${by === k}">${n}${by === k ? (old ? ' ↑' : ' ↓') : ''}</button>`, M = new Map(); l.forEach(x => { const k = day(x).slice(0, 7); M.has(k) ? M.get(k).push(x) : M.set(k, [x]); });
  const card = x => `<a class="ep" data-id="${x.id}"><span class="dt"><b>${x.d.slice(8)}</b><small>${x.d.slice(5, 7)}월${wd(x.d)}</small></span><span class="bd">${x.p.au ? '' : `<b>${esc(x.p.t)}</b>`}<span class="ex">${esc((x.p.x || '').replace(/\s+/g, ' ').slice(0, 200))}</span><small>${x.n}턴${x.p.q ? `<i>채팅 ${esc(x.p.q)}</i>` : ''}</small></span></a>`;
  return `<div class="tpl-so">${so('d', '채팅 속 날짜')}${so('q', '채팅한 날')}</div>` + [...M].map(([m, a], i) => { const id = g + '|' + by + '|' + m, open = OPEN[id] == null ? !i : OPEN[id], D = new Map(); if (by === 'q') a.forEach(x => { const k = real(x); D.has(k) ? D.get(k).push(x) : D.set(k, [x]); });
    return `<details data-m="${esc(id)}"${open ? ' open' : ''}><summary class="lab"><h2>${esc(m)}</h2><i></i><span>${new Set(a.map(x => x.d)).size}일 · ${a.reduce((n, x) => n + x.n, 0)}턴</span></summary>${by === 'q' ? [...D].map(([k, b]) => `<h4>${esc(k)}${wd(k)} <small>채팅한 날</small></h4><div class="eps">${b.map(card).join('')}</div>`).join('') : `<div class="eps">${a.map(card).join('')}</div>`}</details>`; }).join('');
}

/* ---------- 채팅방 ---------- */
const local = (T, fn, label) => { fn(T.cfg); T.show(); T.K.later(() => T.line(async () => { const m = await T.mod(); await m.saveCfg(T, label, fn); await T.load(); T.show(); })); };
export async function add(T, k) {
  const n = KINDS_TP.find(x => x[0] === k)[1], r = await T.A.ask({ title: n + ' 채팅방 추가', fields: [{ ph: k === 'au' ? '예: 소꿉친구AU' : '이름' }], ok: '추가' }), v = r && r[0].trim(); if (!v) return;
  const e = editG(groups(T.cfg), { id: 'g' + Date.now().toString(36), name: v, fresh: true, k }); local(T, c => { c.groups = mergeG(c.groups, [e]); }, 'luvlog: 티팟 채팅방');
}
export async function menu(T, g) {
  if (g === 'top') return words(T, 'top');
  if (!g) { const l = T.A.D.posts.filter(p => p.td && p.bg === ''); return moveDays(T, l.map(p => p.id)); }
  const x = groups(T.cfg).find(y => y.id === g); if (!x) return; const l = T.A.D.posts.filter(p => p.bg === g), rt = isRoot(x);
  const pc = cv(T, g), ch = [...(FLAT_TP.includes(g) ? [['tx', '글자 바꾸기'], ['cv', pc ? '사진 바꾸기' : '사진 넣기']] : []), ...(pc ? [['fit', '사진 자리 맞추기'], ['nocv', '사진 빼기']] : []), ...(rt ? [] : [['ren', '이름 바꾸기']]), ...(l.length || !rt ? [['mv', '카테고리 옮기기 (채팅방째)']] : []), ...(rt ? [] : [['del', '지우기']])]; const c = await T.A.ask({ title: x.name, choices: ch });
  if (c === 'ren') { const r = await T.A.ask({ title: '이름 바꾸기', fields: [{ value: x.name }], ok: '저장' }), v = r && r[0].trim(); if (!v || v === x.name) return; const e = editG(groups(T.cfg), { id: g, name: v }); local(T, y => { y.groups = mergeG(y.groups, [e]); }, 'luvlog: 티팟 채팅방 이름'); }
  if (c === 'tx') return words(T, g); if (c === 'cv') return newCover(T, g); if (c === 'fit') return fitCover(T, g); if (c === 'nocv') return setCover(T, g, null);
  if (c === 'mv') moveRoom(T, { g });
  if (c === 'del') { if (l.length ? !await T.A.remove(l.map(p => 'p:' + p.id)) : !await T.A.ask({ msg: `'${x.name}' 지울까요?`, danger: true })) return; const e = editG(groups(T.cfg), { id: g, name: x.name, del: 1 }); T.goto(''); local(T, y => { y.groups = mergeG(y.groups, [e]); Object.values(y.rooms).forEach(r => { if (r.g === g) { delete r.g; delete r.at; } }); }, 'luvlog: 티팟 채팅방'); }
}
async function wipe(T, b) {   // 1회용 (tp.js wipe)
  const l = Object.keys(T.cfg.days).filter(i => T.has(i)).map(i => T.cfg.days[i]).filter(d => FLAT_TP.includes(d.g)), n = l.reduce((a, d) => a + (d.n == null ? d.k.length : d.n), 0);
  if (!await T.A.ask({ msg: `MAIN🃏 · MAIN🌼 둘 다 싹 지울까요?\n${n}턴이 전부 지워지고 휴지통에도 안 남아요.\n형광펜 · 고친 글도 같이 지워져요.`, ok: '싹 지우기', danger: true })) return;
  b.disabled = true; b.textContent = '비우는 중…'; T.K.later(() => T.line(async () => { await (await T.mod()).wipe(T, FLAT_TP); T.A.say('싹 비웠어요 · MAIN🃏부터 백업하면 돼요'); }));
}
const dest = (T, o) => MV.dest(x => T.A.ask(x), Object.assign({ groups: groups(T.cfg), kinds: KINDS_TP, flat: FLAT_TP, deep: true }, o));
/* 채팅방째: w = { g 묶음 } 또는 { r 아직 안 나눈 티팟 방 } · 앞으로 백업하는 턴도 옮긴 데로 */
export async function moveRoom(T, w) {
  const x = w.g && groups(T.cfg).find(y => y.id === w.g), l = T.A.D.posts.filter(p => p.td && (w.g ? p.bg === w.g : p.bg === '' && T.cfg.days[p.id].r === w.r)).map(p => p.id);
  const d = await dest(T, { title: x ? `「${x.name}」 어디로 옮길까요?` : '이 방을 어디에 넣을까요?', msg: '채팅방째 옮겨요 · 다음에 백업하는 턴도 거기로 가요', cur: w.g || '', name: x && !isRoot(x) ? x.name : '' }); if (!d) return;
  const now = Date.now(), rs = new Set(l.map(i => T.cfg.days[i].r)), gone = x && !isRoot(x) ? [editG(groups(T.cfg), { id: x.id, name: x.name, del: 1 })] : [];
  const fn = c => { c.groups = mergeG(c.groups, [...d.add, ...gone]); Object.keys(c.rooms).forEach(r => { const y = c.rooms[r]; if (w.g ? y.g === w.g : r === w.r) { y.g = d.id; y.at = now; } }); if (!w.g) rs.forEach(r => { c.rooms[r] = Object.assign({}, c.rooms[r], { g: d.id, at: now }); }); };
  run(T, l.map(i => [i, null]), d.id, fn, x ? `「${x.name}」` : '');
}
/* 날짜(글) 통째 · 턴 골라서 */
export async function moveDays(T, ids) { const cur = new Set(ids.map(i => (T.A.D.posts.find(p => p.id === i) || {}).bg)), d = await dest(T, { title: `${ids.length}일을 어디로 옮길까요?`, msg: '하트 · 형광펜 · 고친 글도 그대로 가요', cur: cur.size === 1 ? [...cur][0] : '' }); if (d) run(T, ids.map(i => [i, null]), d.id, c => { c.groups = mergeG(c.groups, d.add); }); return !!d; }
export async function movePick(T, p, set) { const d = await dest(T, { title: `${set.size}턴을 어디로 옮길까요?`, msg: '같은 날짜 글이 있으면 거기에 이어져요', cur: p.bg || '' }); if (d) run(T, [[p.id, set]], d.id, c => { c.groups = mergeG(c.groups, d.add); }); return !!d; }
function run(T, l, g, fn) {
  const was = T.at(); l.forEach(([i, s]) => { if (!s && T.cfg.days[i]) T.cfg.days[i].g = g; }); fn(T.cfg); if (was.p && l.some(x => x[0] === was.p.id && !x[1])) T.goto(was.p.bg || ''); else if (was.sub && !groups(T.cfg).some(x => x.id === was.sub && !x.del)) T.goto(g); T.show();
  T.K.later(() => T.line(async () => { const m = await T.mod(); await m.moveTurns(T, l, g, fn); await T.load(); if (was.p && !T.has(was.p.id) && T.at().h === was.p.id) T.goto(was.p.bg || ''); T.show(); }));
}

/* 저절로 들어가는 글자 */
const auto = (k, t, n) => ({ c: t.d ? `${t.d}일 · ${t.n}턴` : 'NO RECORD', s: `FILE ${p2(FLAT_TP.indexOf(k) + 1)}${t.d ? ' // ' + range(t) : ''}`, b: n ? n.p.x || range(t) : '아직 비었어요' });
async function words(T, k) {
  const c = T.cfg, x = tx(c, k), top = k === 'top', F = top ? [['s', '맨 위 ◆ 줄']] : [['n', '이름'], ['s', '이름 위 작은 글씨'], ['b', '아래 한 줄'], ['c', '아래 오른쪽 숫자 칸']];
  const v = await T.A.ask({ title: '글자 바꾸기', msg: '비워 두면 저절로 들어가요', fields: F.map(([f, t]) => ({ value: f === 'n' ? nameOf(c, k) : x[f] || '', ph: t })), ok: '저장' }); if (!v) return;
  const o = {}; F.forEach(([f], i) => { const s = String(v[i] || '').trim(); if (s && !(f === 'n' && s === KINDS_TP.find(y => y[0] === k)[1])) o[f] = s; });
  local(T, y => { y.txt = Object.assign({}, y.txt); if (Object.keys(o).length) y.txt[k] = o; else delete y.txt[k]; }, 'luvlog: 글자');
}

let on = 0; function css() {
  if (on) return; on = 1; const s = document.createElement('style'); s.textContent = `@import url('https://fonts.googleapis.com/css2?family=Anton&family=Oswald:wght@400;500;700&display=swap');
@keyframes tpIn{from{opacity:0;translate:0 20px}}@keyframes tpOpen{from{clip-path:inset(0 0 100% 0)}}@keyframes tpZoom{from{scale:1.12}}@keyframes tpScan{0%{opacity:0;top:0}12%{opacity:.9}85%{opacity:.5}100%{opacity:0;top:100%}}@keyframes tpBar{from{transform:scaleY(0)}}@keyframes tpLine{from{transform:scaleX(0)}}
.tpl{--g:#c7a641;--g2:#6f5c2a;--ink:#f7f6f0;--pa:#e6dcb8;--sb:#a39c86;--bk:#0d0c08;--os:Oswald,"Noto Sans KR",sans-serif;--ez:cubic-bezier(.22,1,.36,1);padding:6px 0 34px;color:var(--ink);font-family:"Noto Sans KR",Pretendard,sans-serif}.tpl section{margin-top:36px}.tpl ul{list-style:none;margin:0;padding:0}.tpl :is(i,u){font-style:normal;text-decoration:none}.tpl [data-r],.tpl [data-go]{cursor:pointer;-webkit-touch-callout:none;-webkit-user-select:none;user-select:none}
.tape{margin-bottom:18px;padding-top:22px;background:repeating-linear-gradient(-58deg,var(--g) 0 14px,#0a0906 14px 25px) 0 0/100% 10px no-repeat}.tape p{display:flex;gap:9px;margin:0;font:400 11.5px/1.7 var(--os);letter-spacing:.16em;color:var(--g)}.tape span{color:var(--sb)}
.tpm{display:grid;gap:18px}@media (min-width:768px){.tpm:not(.one){grid-template-columns:1fr 1fr}}
.tpd{--c:22px;--d:0s;min-width:0;position:relative;display:block;padding:1.5px;background:var(--g2);clip-path:polygon(0 0,calc(100% - var(--c)) 0,100% var(--c),100% 100%,0 100%);animation:tpIn .7s var(--ez) var(--d) backwards;transition:background-color .35s,transform .45s var(--ez)}.tpd:nth-child(2){--d:.14s}.tpd::before{content:"";position:absolute;inset:1.5px;z-index:0;background:linear-gradient(155deg,rgba(199,166,65,.09),transparent 42%),var(--bk);clip-path:polygon(0 0,calc(100% - var(--c) + 1px) 0,100% calc(var(--c) - 1px),100% 100%,0 100%)}
.tpd .im{position:relative;height:216px;overflow:hidden;isolation:isolate;background:#080806;clip-path:polygon(0 0,calc(100% - var(--c) + 1px) 0,100% calc(var(--c) - 1px),100% 100%,0 100%);animation:tpOpen .95s cubic-bezier(.77,0,.175,1) calc(var(--d) + .1s) backwards}.tpd img{position:absolute;inset:0;z-index:-2;width:100%;height:100%;object-fit:cover;filter:saturate(.92) brightness(.94);pointer-events:none;-webkit-touch-callout:none;animation:tpZoom 1.4s var(--ez) calc(var(--d) + .1s) backwards;transition:transform .9s var(--ez),filter .4s}
.tpd .im::after{content:"";position:absolute;inset:0;z-index:-1;pointer-events:none;background:repeating-linear-gradient(0deg,rgba(0,0,0,.1) 0 1px,transparent 1px 3px),radial-gradient(90% 62% at 0 100%,rgba(13,12,8,.82),transparent 72%),linear-gradient(transparent 44%,rgba(13,12,8,.55) 72%,var(--bk) 100%)}.tpd .im::before{content:"";position:absolute;left:0;top:0;z-index:1;width:100%;height:1px;opacity:0;pointer-events:none;background:var(--g);box-shadow:0 0 10px rgba(199,166,65,.7);animation:tpScan 1.35s var(--ez) calc(var(--d) + .5s) backwards}
.tpd .nm{position:absolute;left:20px;right:20px;bottom:10px;animation:tpIn .7s var(--ez) calc(var(--d) + .45s) backwards}.tpd .nm small{display:block;margin-bottom:5px;font:500 10.5px/1.3 var(--os);letter-spacing:.2em;color:var(--g);text-shadow:0 1px 5px #000}.tpd .nm b{display:inline-block;transform:scaleX(1.12);transform-origin:0 50%;font:400 46px/1.05 Anton,Oswald,Impact,"Noto Sans KR",sans-serif;letter-spacing:.005em;color:var(--ink);text-shadow:0 2px 14px rgba(0,0,0,.6)}.tpd .nm u{display:inline-block;margin-left:20px;font-size:27px;line-height:1;vertical-align:7px}
.tpd .bio{position:relative;display:flex;align-items:center;gap:14px;margin:0 20px;padding:11px 0 24px 14px}.tpd .bio::before{content:"";position:absolute;left:0;top:13px;bottom:26px;width:3px;background:var(--g);transform-origin:50% 0;animation:tpBar .6s var(--ez) calc(var(--d) + .7s) backwards}.tpd .bio::after{content:"";position:absolute;left:0;right:0;bottom:11px;height:4px;opacity:.7;transform-origin:0 50%;animation:tpLine .8s var(--ez) calc(var(--d) + .75s) backwards;background:repeating-linear-gradient(125deg,#ebe7dc 0 3px,transparent 3px 7px) right center/64px 4px no-repeat,linear-gradient(var(--g2),var(--g2)) left center/calc(100% - 74px) 1px no-repeat}
.tpd .bio p{flex:1;min-width:0;margin:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:13px;line-height:1.7;color:var(--pa)}.chip{flex:none;padding:3px 8px;border:1.5px solid var(--g);font:500 11px/1.35 var(--os);letter-spacing:.07em;color:var(--g)}
.tpd.txt{--c:18px}.tpd.txt .nm{position:relative;left:auto;right:auto;bottom:auto;padding:22px 20px 6px}.tpd.txt .nm b{font-family:Anton,Oswald,"Noto Sans KR",sans-serif;font-size:29px;font-weight:700;line-height:1.3;transform:none;overflow-wrap:anywhere}.tpd.txt .nm u{margin-left:6px;font-size:23px;vertical-align:2px}
@media (min-width:768px){.tpd .im{height:250px}.one .im{height:330px}.tpd .nm b{font-size:52px}}
@media (hover:hover) and (pointer:fine){.tpd[data-go]:hover{background-color:var(--g);transform:translateY(-4px)}.tpd[data-go]:hover img{transform:scale(1.04);filter:none}.rw:hover>div,.ep:hover{background:rgba(199,166,65,.12)}}.tpd[data-go]:active{transform:scale(.985)}
.lab{display:flex;align-items:center;gap:14px;margin:0 0 10px}.lab h2{margin:0;font:700 17px/1.5 var(--os);letter-spacing:.08em;color:var(--ink)}.lab>i{flex:1;height:1px;background:linear-gradient(90deg,var(--g),rgba(111,92,42,.3));transform-origin:0 50%;animation:tpLine .8s var(--ez) backwards}.lab button{padding:6px 0;font-size:12.5px;font-weight:500;color:var(--g)}.lab button:active{opacity:.6}.lab span{font:400 11.5px/1.6 var(--os);letter-spacing:.04em;color:var(--sb)}
.rw>div,.eps{background:rgba(13,12,8,.72);border:1px solid rgba(199,166,65,.26)}
.tpl-wp{display:block;width:100%;margin:0 0 16px;padding:12px;border:1.5px solid var(--g);background:rgba(199,166,65,.13);color:var(--g);font:600 13px/1.4 Pretendard,"Noto Sans KR",sans-serif;cursor:pointer}.tpl-wp:disabled{opacity:.6}
.rw{padding:0;animation:tpIn .55s var(--ez) backwards}.rw+.rw{margin-top:14px}.eps>.ep:last-child{border-bottom:0}.ep:active,.rw:active>div{background:rgba(199,166,65,.16)}.rw p{display:flex;align-items:center;justify-content:space-between;margin:0 0 6px}.rw i{flex:none;width:29px;height:19px;border-left:2px solid var(--g);background:rgba(199,166,65,.13);font:500 11.5px/19px var(--os);letter-spacing:.06em;text-align:center;color:var(--g)}.rw time{font:400 11px/19px var(--os);letter-spacing:.04em;color:var(--sb)}.rw>div{display:flex;align-items:center;gap:13px;min-height:42px;padding:7px 13px;transition:background .25s}.rw b{flex:1;min-width:0;font-size:14.5px;font-weight:500;overflow-wrap:anywhere}.rw b small{display:block;margin-top:1px;font-size:11.5px;font-weight:400;color:var(--sb)}.rw span{flex:none;font-size:10.5px;color:var(--sb);opacity:.75}.rw button{height:32px;padding:0 14px;background:var(--g);color:#0b0b0c;font-size:12.5px;font-weight:700}.tpl-no{padding:4px 0;font-size:13px;color:var(--sb)}
.tpl-bk{display:inline-block;padding:0 14px 12px 0;font-size:13px;color:var(--sb)}
.tpl-so{display:flex;gap:18px;margin:24px 0 18px}.tpl-so button{padding:4px 0 6px;border-bottom:2px solid transparent;font-size:13px;color:var(--sb)}.tpl-so .on{color:var(--g);border-color:var(--g)}
.tpl details{margin-bottom:18px}.tpl summary{list-style:none;cursor:pointer;padding:5px 0;margin:0}.tpl details[open]>summary{margin-bottom:8px}.tpl summary::-webkit-details-marker{display:none}.tpl summary h2{font-size:20px;line-height:1.4;letter-spacing:.04em}.tpl summary h2::before{content:"";display:inline-block;width:6px;height:6px;margin-right:12px;border:solid var(--g);border-width:0 2px 2px 0;transform:translateY(-3px) rotate(-45deg);transition:transform .25s var(--ez)}.tpl details[open] summary h2::before{transform:translateY(-5px) rotate(45deg)}.tpl h4{margin:16px 0 7px;font:500 13px/1.6 var(--os);letter-spacing:.04em;color:var(--g)}.tpl h4 small{margin-left:4px;font-size:11px;color:var(--sb)}
.ep{position:relative;display:flex;gap:15px;padding:14px 15px 13px 12px;border-bottom:1px solid rgba(199,166,65,.16);color:inherit;cursor:pointer;transition:background .25s;animation:tpIn .55s var(--ez) backwards}.ep:nth-child(n+2){animation-delay:.07s}.ep:nth-child(n+3){animation-delay:.14s}.ep .dt{flex:none;width:44px;text-align:center}.ep .dt b{display:block;font:700 31px/1 var(--os);letter-spacing:-.01em;color:var(--g)}.ep .dt small{display:block;margin-top:6px;font-size:11px;line-height:1.3;color:var(--sb)}.ep .bd{flex:1;min-width:0;padding-left:14px;border-left:1px solid rgba(199,166,65,.4)}.ep .bd>b{display:block;margin-bottom:2px;font-size:14px;font-weight:700}.ep .ex{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;font-size:13px;line-height:1.65;color:#efeadb}.ep .bd>small{display:flex;justify-content:space-between;gap:12px;margin-top:7px;font-size:11.5px;color:var(--g)}.ep .bd>small i{font-size:11px;color:var(--sb)}
html.lva-ed #view .tpl .ep{padding-left:34px}html.lva-ed #view .tpl .ep.lva-on{background:rgba(199,166,65,.17)}
.fit .nm{visibility:hidden}.tpl-fit{position:absolute;inset:0;z-index:9;display:flex;align-items:flex-start;gap:6px;padding:12px 30px 12px 12px;box-shadow:inset 0 0 0 2px var(--g);cursor:grab;touch-action:none}.tpl-fit:active{cursor:grabbing}.tpl-fit span{margin-right:auto}.tpl-fit :is(span,button){height:30px;padding:0 12px;background:rgba(7,9,8,.84);color:#ebe7dc;font-size:12px;line-height:30px}.tpl-fit .ok{background:var(--g);color:#0b0c0b;font-weight:700}
.tpl.still,.tpl.still *,.tpl.still *::before,.tpl.still *::after{animation:none!important}@media (prefers-reduced-motion:reduce){.tpl *,.tpl *::before,.tpl *::after{animation:none!important;transition:none!important}}`; document.head.append(s);
}
