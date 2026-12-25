/* ♥ 티팟 백업 목록 (하비에르 · 주인만) — admin.js 가 목록 자리(#main)에 그림 · 자료 = data/luvlog/tp.json (T.cfg · 모양은 tp.js 머리)
   첫 화면 #c=♥ : MAIN🃏 · MAIN🌼 = 트럼프 카드 → 날짜 목록 · OOC · AU = 채팅방 티켓(+ 로 추가) · 아직 안 나눈 방 · 그 밖의 ♥ 글(원래 줄 모양)
   채팅방   #c=♥/<묶음 id> : 에피소드 날짜 줄 (하루 = 글 하나) · 정렬 = 채팅 속 날짜 / 채팅한 날 (이 기기 lv_tps_<블로그>) · 같은 걸 또 누르면 거꾸로
   ⋯ · 꾹 = 이름 바꾸기 · 옮기기(채팅방째) · 지우기 · 옮기는 일은 tp.js, 고르는 창은 caveduck/move.js (드림홈과 같이) */
import { KINDS_TP, FLAT_TP, SEED_TP, merge as mergeG, edit as editG, isRoot } from '../caveduck/groups.js?v=5';
import * as MV from '../caveduck/move.js?v=1';
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])), p2 = n => String(n).padStart(2, '0');
export const groups = c => mergeG(SEED_TP, (c && c.groups) || []);
export const nameOf = (c, g) => { const x = g && groups(c).find(y => y.id === g); return x ? x.name : ''; };
/* 실제 채팅한 날 (작은 글씨): 26.12.24 · 며칠에 걸쳤으면 26.12.24 ~ 25 */
export const chatDay = q => { if (!q || !q[0]) return ''; const f = s => { const d = new Date(s); return [p2(d.getFullYear() % 100), p2(d.getMonth() + 1), p2(d.getDate())]; }, a = f(q[0]), b = f(q[1] || q[0]), i = a.findIndex((x, k) => x !== b[k]); return a.join('.') + (i < 0 ? '' : ' ~ ' + b.slice(i).join('.')); };
/* 글 줄에 이름표 달기 (저장된 글은 그대로 · 화면에서만): bg 있는 묶음 · au 제목이 저절로 붙은 것 · q 채팅한 날 */
export function mark(c, posts, isBk) {
  if (!c || !c.days) return; const G = groups(c), nm = new Set([...G.map(x => x.name), '티팟 백업', '(제목 없음)', '']);
  posts.forEach(p => { const d = p.k && c.days[p.id]; if (!d) return; p.td = 1; p.q = chatDay(d.q); if (isBk(p.c)) p.bg = G.some(x => x.id === d.g && !x.del) ? d.g : ''; const t = (c.rooms[d.r] || {}).t; if (t) p.g = (p.g || []).filter(x => x !== t);
    if (nm.has(p.t || '') || /· \d+월 \d+일( \(\d+\))?$/.test(p.t)) { p.au = 1; p.t = nameOf(c, d.g) || '티팟 백업'; } });
}
const DOT = '<svg viewBox="0 0 24 24"><circle cx="5" cy="12" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="19" cy="12" r="1.7"/></svg>', WD = '일월화수목금토', utc = k => { const [y, m, d] = k.split('.').map(Number), t = new Date(0); t.setUTCFullYear(y, m - 1, d); return t; };
const stat = l => { const d = new Set(l.map(p => p.d)), n = l.reduce((a, p) => a + p.n, 0), s = l.map(p => p.d).sort(); return { d: d.size, n, a: s[0], z: s[s.length - 1] }; };
const range = s => !s.d ? '' : s.a === s.z ? s.a : s.a + ' ~ ' + (s.a.slice(0, 4) === s.z.slice(0, 4) ? s.z.slice(5) : s.z);

/* o = { main 자리, name ♥, sub 묶음 id, rows(글들) 원래 줄 모양, posts 이 카테고리 글, wire } · T = admin.js TP */
export function board(T, o) {
  css(); const c = T.cfg || { groups: [], rooms: {}, days: {} }, G = groups(c), live = G.filter(x => !x.del), root = '#c=' + encodeURIComponent(o.name), href = g => root + '/' + g;
  const L = o.posts.filter(p => p.td).map(p => { const d = c.days[p.id]; return { p, id: p.id, d: p.d, q: (d.q || [])[0] || '', q2: (d.q || [])[1] || '', n: d.n == null ? (d.k || []).length : d.n, r: d.r, g: p.bg || '' }; }), at = g => L.filter(x => x.g === g), box = document.createElement('div'); box.className = 'tpl';
  const g = o.sub && live.find(x => x.id === o.sub) || o.sub === '-' && { id: '', name: '아직 안 나눈 방' };
  if (g) box.innerHTML = `<div class="tpl-hd"><a href="${root}" class="tpl-bk">‹ ${esc(o.name)}</a><div><h3>${head(g, G)}</h3>${more(g.id || '-')}</div>${sum(at(g.id))}</div>` + days(T, at(g.id), g);
  else {
    const card = (k, i) => { const x = G.find(y => y.id === k), s = stat(at(k)), e = [...x.name.replace('MAIN', '')].join(''); return `<div class="tpl-cw" data-r="${k}"><a class="tpl-card c${i}" href="${href(k)}"><i class="cn">M<u>${e}</u></i><span class="em">${e}</span><b>MAIN</b><span class="st">${s.d ? `${s.d}일 · ${s.n}턴` : '아직 비었어요'}</span><span class="rg">${esc(range(s))}</span><i class="cn z">M<u>${e}</u></i></a>${more(k)}</div>`; };
    const row = (x, i) => { const s = stat(at(x.id)), q = at(x.id).map(y => y.q2 || y.q).sort().pop(); return `<div class="tpl-t" data-r="${x.id}"><a href="${href(x.id)}"><i class="no">${p2(i + 1)}</i><span class="nm"><b>${esc(x.name)}</b><small>${s.d ? `${s.d}일 · ${s.n}턴 · ${esc(range(s))}` : '아직 비었어요'}</small>${q ? `<em>채팅 ${chatDay([q])}</em>` : ''}</span></a>${more(x.id)}</div>`; };
    const sec = ([k, n]) => { const l = live.filter(x => x.k === k && !isRoot(x)); return `<section class="tpl-s"><header><b>${n}</b><small>${l.length || ''}</small><i></i><button type="button" data-add="${k}">+ 채팅방</button></header>${l.map(row).join('') || '<p class="tpl-no">+ 를 눌러서 채팅방 이름을 만들어요</p>'}</section>`; };
    const un = at(''), rs = [...new Set(un.map(x => x.r))], ot = o.posts.filter(p => !p.td);
    box.innerHTML = `<div class="tpl-m">${FLAT_TP.map(card).join('')}</div>${rs.length ? `<section class="tpl-s un"><header><b>아직 안 나눈 방</b><i></i></header>${rs.map((r, i) => { const l = un.filter(x => x.r === r), s = stat(l); return `<div class="tpl-t" data-u="${esc(r)}"><a href="${root}/-"><i class="no">?</i><span class="nm"><b>${s.d}일 · ${s.n}턴</b><small>${esc(range(s))}</small><em>채팅 ${chatDay([l.map(x => x.q).sort()[0]])}</em></span></a><button type="button" class="put" data-put="${esc(r)}">나누기</button></div>`; }).join('')}</section>` : ''}${KINDS_TP.filter(x => !FLAT_TP.includes(x[0])).map(sec).join('')}${ot.length ? `<section class="tpl-s ot"><header><b>그 밖의 글</b><small>${ot.length}</small><i></i></header>${o.rows(ot)}</section>` : ''}`;
  }
  o.main.append(box); o.wire(); let lp = 0, held = false; const off = () => { clearTimeout(lp); lp = 0; };
  box.addEventListener('pointerdown', e => { held = false; const r = !e.button && !document.documentElement.classList.contains('lva-ed') && e.target.closest('[data-r]'); if (r && !e.target.closest('button')) { const x = e.clientX, y = e.clientY; lp = setTimeout(() => { held = true; navigator.vibrate && navigator.vibrate(8); menu(T, r.dataset.r); }, 480); r._xy = [x, y]; } });
  box.addEventListener('pointermove', e => { if (lp && Math.hypot(e.movementX, e.movementY) > 6) off(); }); ['pointerup', 'pointercancel', 'pointerleave'].forEach(n => box.addEventListener(n, off)); box.addEventListener('contextmenu', e => { if (e.target.closest('[data-r]')) e.preventDefault(); });
  box.addEventListener('click', e => {
    if (held) { held = false; e.preventDefault(); e.stopPropagation(); return; } const b = e.target.closest('button'); if (!b) return; e.preventDefault(); e.stopPropagation();
    if (b.dataset.more) return menu(T, b.dataset.more === '-' ? '' : b.dataset.more); if (b.dataset.add) return add(T, b.dataset.add); if (b.dataset.put) return moveRoom(T, { r: b.dataset.put }); if (b.dataset.so) { const s = sort(T), k = b.dataset.so; T.A.ls.set('lv_tps_' + T.A.key, k + (s[0] === k ? (s[1] ? '' : '1') : '')); T.A.V.redo(); }
  }, true);
}
const more = id => `<button type="button" class="tpl-x" data-more="${id}" aria-label="더 보기">${DOT}</button>`;
const head = (g, G) => { const k = g.k && !isRoot(g) && G.find(x => x.id === g.k); return (k ? `<small>${esc(k.name)}</small>` : '') + esc(g.name); }, sum = l => { const s = stat(l); return s.d ? `<p>${s.d}일 · ${s.n}턴<i></i>${esc(range(s))}</p>` : ''; };
const sort = T => { const v = T.A.ls.get('lv_tps_' + T.A.key) || 'd'; return [v[0] === 'q' ? 'q' : 'd', v[1] === '1']; };   // d 채팅 속 날짜 · q 채팅한 날 · 1 = 오래된 순
function days(T, l) {
  if (!l.length) return '<p class="tpl-no big">아직 비었어요<br>북마클릿에서 여기를 고르고 보내면 날짜별로 쌓여요</p>'; const [by, old] = sort(T), v = x => by === 'q' ? x.q : x.d + x.q; l = l.slice().sort((a, b) => (v(a) < v(b) ? 1 : v(a) > v(b) ? -1 : 0) * (old ? -1 : 1));
  const mon = x => { if (by === 'd') return x.d.slice(0, 7); const d = new Date(x.q); return x.q ? `${d.getFullYear()}.${p2(d.getMonth() + 1)}` : '-'; }, so = (k, n) => `<button type="button" data-so="${k}" class="${by === k ? 'on' : ''}" aria-pressed="${by === k}">${n}${by === k ? `<i>${old ? '↑' : '↓'}</i>` : ''}</button>`; let m = '', h = `<div class="tpl-so">${so('d', '채팅 속 날짜')}${so('q', '채팅한 날')}</div>`;
  for (const x of l) { const k = mon(x); if (k !== m) { m = k; h += `<h4>${esc(k)}</h4>`; } const w = WD[utc(x.d).getUTCDay()], t = x.p; h += `<a class="tpl-d" data-id="${x.id}"><span class="dt"><b>${x.d.slice(8)}</b><small>${+x.d.slice(5, 7)}월 ${w}</small></span><span class="bd">${t.au ? '' : `<b>${esc(t.t)}</b>`}<span class="ex">${esc((t.x || '').replace(/\s+/g, ' ').slice(0, 160))}</span><span class="ft"><i>${x.n}턴</i>${t.q ? `<em>채팅 ${esc(t.q)}</em>` : ''}</span></span></a>`; }
  return h;
}

/* ---------- 채팅방 ---------- */
const local = (T, fn, label) => { fn(T.cfg); T.show(); T.K.later(() => T.line(async () => { const m = await T.mod(); await m.saveCfg(T, label, fn); await T.load(); T.show(); })); };
export async function add(T, k) {
  const n = KINDS_TP.find(x => x[0] === k)[1], r = await T.A.ask({ title: n + ' 채팅방 추가', fields: [{ ph: k === 'au' ? '예: 소꿉친구AU' : '이름' }], ok: '추가' }), v = r && r[0].trim(); if (!v) return;
  const e = editG(groups(T.cfg), { id: 'g' + Date.now().toString(36), name: v, fresh: true, k }); local(T, c => { c.groups = mergeG(c.groups, [e]); }, 'luvlog: 티팟 채팅방');
}
export async function menu(T, g) {
  if (!g) { const l = T.A.D.posts.filter(p => p.td && p.bg === ''); return moveDays(T, l.map(p => p.id)); }
  const x = groups(T.cfg).find(y => y.id === g); if (!x) return; const l = T.A.D.posts.filter(p => p.bg === g), rt = isRoot(x);
  const ch = [...(rt ? [] : [['ren', '이름 바꾸기']]), ...(l.length || !rt ? [['mv', '카테고리 옮기기 (채팅방째)']] : []), ...(rt ? [] : [['del', '지우기']])]; if (!ch.length) return T.A.say('아직 비어 있어요'); const c = await T.A.ask({ title: x.name, choices: ch });
  if (c === 'ren') { const r = await T.A.ask({ title: '이름 바꾸기', fields: [{ value: x.name }], ok: '저장' }), v = r && r[0].trim(); if (!v || v === x.name) return; const e = editG(groups(T.cfg), { id: g, name: v }); local(T, y => { y.groups = mergeG(y.groups, [e]); }, 'luvlog: 티팟 채팅방 이름'); }
  if (c === 'mv') moveRoom(T, { g });
  if (c === 'del') { if (l.length ? !await T.A.remove(l.map(p => 'p:' + p.id)) : !await T.A.ask({ msg: `'${x.name}' 지울까요?`, danger: true })) return; const e = editG(groups(T.cfg), { id: g, name: x.name, del: 1 }); T.goto(''); local(T, y => { y.groups = mergeG(y.groups, [e]); Object.values(y.rooms).forEach(r => { if (r.g === g) { delete r.g; delete r.at; } }); }, 'luvlog: 티팟 채팅방'); }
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

let on = 0; function css() {
  if (on) return; on = 1; const s = document.createElement('style'); s.textContent = `@import url('https://fonts.googleapis.com/css2?family=Oswald:wght@400;500;600&display=swap');
.tpl{--g:#c7a641;--g2:#f1dc96;--gl:rgba(199,166,65,.34);--bk:#0c0b09;--tx:#e9e4d6;--sb:#a39b86;color:var(--tx);font-family:"Pretendard Variable",Pretendard,"Noto Sans KR",sans-serif;line-height:1.5;padding-bottom:30px}.tpl a{color:inherit;-webkit-touch-callout:none;-webkit-user-select:none;user-select:none}.tpl :is(b,h3,h4){font-weight:600}
.tpl-m{display:grid;grid-template-columns:repeat(2,minmax(0,220px));gap:14px;justify-content:center;padding:10px 0 26px}
.tpl-cw{position:relative;transition:transform .5s cubic-bezier(.22,1,.36,1)}.tpl-cw:nth-child(1){transform:rotate(-1.6deg)}.tpl-cw:nth-child(2){transform:rotate(1.6deg)}.tpl-cw:hover{transform:translateY(-6px)}.tpl-cw:active{transform:scale(.98)}
.tpl-card{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;aspect-ratio:5/7.2;border-radius:14px;overflow:hidden;text-align:center;background:radial-gradient(70% 46% at 50% 40%,rgba(199,166,65,.2),transparent 72%),repeating-linear-gradient(45deg,rgba(199,166,65,.055) 0 1px,transparent 1px 9px),repeating-linear-gradient(-45deg,rgba(199,166,65,.055) 0 1px,transparent 1px 9px),linear-gradient(160deg,#1b1712,#090807 70%);box-shadow:inset 0 0 0 1px var(--g),0 14px 34px rgba(0,0,0,.5)}
.tpl-card.c1{background:radial-gradient(70% 46% at 50% 40%,rgba(196,72,72,.24),transparent 72%),repeating-linear-gradient(45deg,rgba(199,166,65,.055) 0 1px,transparent 1px 9px),repeating-linear-gradient(-45deg,rgba(199,166,65,.055) 0 1px,transparent 1px 9px),linear-gradient(160deg,#231110,#0b0606 70%)}
.tpl-card::before{content:"";position:absolute;inset:7px;border:1px solid var(--gl);border-radius:9px;pointer-events:none}.tpl-card::after{content:"";position:absolute;inset:-40% -60%;background:linear-gradient(105deg,transparent 44%,rgba(255,240,190,.16) 50%,transparent 56%);transform:translateX(-60%);animation:tplS 5.5s cubic-bezier(.22,1,.36,1) infinite;pointer-events:none}.tpl-card.c1::after{animation-delay:.7s}@keyframes tplS{0%,30%{transform:translateX(-60%)}75%,100%{transform:translateX(60%)}}
.tpl-card .cn{position:absolute;top:15px;left:15px;font:500 15px/1.05 Oswald,sans-serif;color:var(--g2);text-align:center}.tpl-card .cn u{display:block;font-size:12px;text-decoration:none;margin-top:3px}.tpl-card .cn.z{top:auto;left:auto;right:15px;bottom:15px;rotate:180deg}
.tpl-card .em{font-size:52px;line-height:1;filter:drop-shadow(0 6px 16px rgba(199,166,65,.4))}.tpl-card b{margin-top:14px;font:600 21px/1 Oswald,sans-serif;letter-spacing:.24em;text-indent:.24em;color:var(--g2)}.tpl-card .st{margin-top:10px;font-size:12px}.tpl-card .rg{margin-top:2px;min-height:15px;font-size:10px;color:var(--sb);font-variant-numeric:tabular-nums}
.tpl-x{position:relative;display:grid;place-items:center;flex:none;width:40px;height:44px;color:var(--sb)}.tpl-x svg{width:17px;height:17px;fill:currentColor}.tpl-cw .tpl-x{position:absolute;right:4px;top:4px;z-index:2}
.tpl-s{margin:0 0 24px}.tpl-s>header{display:flex;align-items:center;gap:9px;margin-bottom:9px}.tpl-s>header b{padding-left:9px;border-left:3px solid var(--g);font:600 15px/1.15 Oswald,"Pretendard Variable",Pretendard,sans-serif;letter-spacing:.06em;color:#fff}.tpl-s>header small{font:500 12px/1 Oswald,sans-serif;color:var(--g)}.tpl-s>header i{flex:1;height:1px;background:linear-gradient(90deg,var(--gl),transparent)}.tpl-s>header button{height:30px;padding:0 11px;border:1px solid var(--gl);background:var(--bk);color:var(--g2);font-size:11.5px}.tpl-s>header button:active{transform:scale(.97)}
.tpl-t{position:relative;display:flex;align-items:center;margin-bottom:8px;background:linear-gradient(100deg,#17140f,var(--bk) 60%);box-shadow:inset 0 0 0 1px var(--gl);clip-path:polygon(0 0,calc(100% - 13px) 0,100% 13px,100% 100%,13px 100%,0 calc(100% - 13px));transition:transform .25s cubic-bezier(.22,1,.36,1)}.tpl-t::after{content:"";position:absolute;right:0;top:0;width:19px;height:1px;background:var(--g);transform-origin:100% 0;transform:translateY(13px) rotate(45deg);opacity:.6}.tpl-t:active{transform:scale(.985)}
.tpl-t a{flex:1;min-width:0;display:flex;align-items:center;gap:13px;padding:12px 0 12px 14px}.tpl-t .no{flex:none;min-width:30px;padding:5px 0;border-left:2px solid var(--g);background:rgba(199,166,65,.12);font:500 13px/1 Oswald,sans-serif;text-align:center;color:var(--g2)}.tpl-t .nm{flex:1;min-width:0}.tpl-t .nm b{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:14.5px;color:#fff}.tpl-t small{display:block;margin-top:1px;font-size:11.5px;color:var(--sb);font-variant-numeric:tabular-nums}.tpl em{font-style:normal;font-size:10px;color:var(--sb);opacity:.8;font-variant-numeric:tabular-nums}.tpl-t .put{flex:none;height:32px;margin-right:16px;padding:0 14px;background:var(--g);color:#14110a;font-size:12px;font-weight:600}
.tpl-no{margin:0;padding:13px 14px;font-size:12px;color:var(--sb);box-shadow:inset 0 0 0 1px rgba(199,166,65,.16);background:rgba(12,11,9,.5)}.tpl-no.big{padding:44px 16px;text-align:center}
.tpl-hd{position:relative;margin:4px 0 16px;padding:14px 4px 14px 18px;background:radial-gradient(60% 130% at 0 50%,rgba(199,166,65,.17),transparent),linear-gradient(100deg,#17140f,var(--bk) 70%);box-shadow:inset 0 0 0 1px var(--g),inset 0 0 0 4px var(--bk),inset 0 0 0 5px var(--gl)}.tpl-hd>div{display:flex;align-items:center}.tpl-hd h3{flex:1;min-width:0;margin:2px 0 0;font:600 23px/1.25 Oswald,"Pretendard Variable",Pretendard,sans-serif;letter-spacing:.03em;color:#fff;overflow-wrap:anywhere}.tpl-hd h3 small{display:block;font:500 11px/1.4 Oswald,sans-serif;letter-spacing:.12em;color:var(--g)}.tpl-hd p{display:flex;align-items:center;gap:9px;margin:5px 0 0;font-size:12px;color:var(--sb);font-variant-numeric:tabular-nums}.tpl-hd p i{width:3px;height:3px;background:var(--g);rotate:45deg}.tpl-bk{display:inline-block;padding:2px 10px 2px 0;font-size:12px;color:var(--g)}
.tpl-so{display:flex;gap:16px;margin:0 2px 4px}.tpl-so button{padding:7px 0;font-size:12px;color:var(--sb);border-bottom:1px solid transparent}.tpl-so .on{color:var(--g2);border-color:var(--g)}.tpl-so i{margin-left:5px;font-style:normal}
.tpl h4{display:flex;align-items:center;gap:10px;margin:16px 0 8px;font:500 14px/1 Oswald,sans-serif;letter-spacing:.05em;color:var(--g)}.tpl h4::after{content:"";flex:1;height:1px;background:linear-gradient(90deg,var(--gl),transparent)}
.tpl-d{display:flex;margin-bottom:8px;background:var(--bk);box-shadow:inset 0 0 0 1px var(--gl);cursor:pointer;transition:transform .25s cubic-bezier(.22,1,.36,1)}.tpl-d:active{transform:scale(.985)}.tpl-d .dt{flex:none;display:flex;flex-direction:column;align-items:center;justify-content:center;width:66px;padding:12px 0;border-right:1px dashed var(--gl);background:linear-gradient(180deg,rgba(199,166,65,.15),rgba(199,166,65,.04))}.tpl-d .dt b{font:600 25px/1 Oswald,sans-serif;color:var(--g2)}.tpl-d .dt small{margin-top:5px;font-size:10.5px;color:var(--sb)}
.tpl-d .bd{flex:1;min-width:0;padding:11px 13px 9px}.tpl-d .bd>b{display:block;margin-bottom:2px;font-size:14px;color:#fff}.tpl-d .ex{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;min-height:2.9em;font-size:12.5px;color:#cfc9b8}.tpl-d .ft{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:6px}.tpl-d .ft i{font-style:normal;font-size:11px;color:var(--g)}
html.lva-ed #view .tpl-d[data-id]::before{border-color:var(--g);background-color:var(--bk)}html.lva-ed #view .tpl-d.lva-on{background:#1f1a0e}html.lva-ed #view .tpl-d.lva-on::before{background-color:var(--g)}
@media (max-width:360px){.tpl-card .em{font-size:44px}.tpl-card b{font-size:18px}}@media (prefers-reduced-motion:reduce){.tpl-card::after{animation:none;display:none}}`; document.head.append(s);
}
