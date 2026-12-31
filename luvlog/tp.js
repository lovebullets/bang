/* 티팟 백업 받기 · 옮기기 · 설정 — admin.js 가 부를 때만 (하비에르 러브로그 · 토큰 있고 잠금 풀린 기기) · 목록 화면은 tp-list.js
   receive(T)   = 북마클릿(caveduck/teapot.js)이 연 창(#tp)에서 대화를 받아 ♥(비밀 카테고리 k 'bk')에 글로 넣음 · 채팅방 + 에피소드 날짜 = 글 하나 · 저장은 secret.js putSec
   setSheet(T)  = 인물 · 이미지 키워드 설정 (추가 · 고치기 · 지우기 · 링크 또는 사진) → 저장하면 이미 백업한 글도 다시 그림
   moveTurns · moveAll · editG · tidy = 턴 · 날짜 · 채팅방째 옮기기, 채팅방 이름, 예전 글 날짜 맞추기
   data/luvlog/tp.json (잠김) { v 2, people, imgs:{키워드:{u|h}}, z, nc,
     mt 1 (마테오를 넣어 줬음), groups:[{id, name, at, k, del?}]  = MAIN🃏 · MAIN🌼 · OOC ↳ 채팅방 · AU ↳ 채팅방 (모양 · 합치기 = caveduck/groups.js KINDS_TP)
     rooms:{티팟 방:{g 새 턴이 갈 곳, at 정한 때, sd 채팅 속 날짜를 씀, lg 저장 기록 [[언제, 북마크, 새로, 바뀐, 가져온, 묶음]…] 최근 10개}},
     days:{글id:{r 방, g 있는 곳, d 에피소드 날짜(채팅 속), q [처음, 끝] 실제 채팅한 때, f 원문 파일, bh 넣은 본문 지문, k:[턴 지문], h:[글 지문 · k 와 짝 (tp-known.js)], n 턴 수, z 원문 크기, w:[쓴 키워드]}} }
   data/luvlog/tp/<무작위>.json (잠김) { ms:[{i, r, t, at, h?}] } = 그 글의 원문 → 설정이 바뀌면 여기서 다시 그림 (글 모양 = tp-read.js · 날짜 = tp-date.js)
   지킬 것: 이미 있는 턴은 다시 안 넣음(어디로 옮겨 뒀든) · 사람이 고친 글(본문 지문이 다름)은 새 턴만 끝에 붙이고 손대지 않음 · 지운 글은 되살리지 않음 · ♥ 밖으로 옮긴 글은 안 건드림 */
import { putSec, clean } from './secret.js?v=3';
import { page, parts, kw, esc, who, stKeys } from './tp-read.js?v=5';
import { days as epDays } from './tp-date.js?v=1';
import { sheet } from './settings.js?v=3';
import * as KN from './tp-known.js?v=2';
import { merge as mergeG, SEED_TP } from '../caveduck/groups.js?v=5';

const CF = 'data/luvlog/tp.json', DIR = 'data/luvlog/tp/', CAP = 5e5, cl = o => JSON.parse(JSON.stringify(o));
const rnd = n => [...crypto.getRandomValues(new Uint8Array(n))].map(x => x.toString(16).padStart(2, '0')).join('');
const hash = KN.hash;
const HL = 'data/luvlog/hl.json';
const none = () => ({ v: 2, people: null, imgs: {}, z: 12, nc: '#86868b', groups: [], rooms: {}, days: {} });
export const groupsOf = c => mergeG(SEED_TP, (c && c.groups) || []);
export const base = KN.base, tkey = KN.tkey;
const bodyHash = b => hash(b.replace(/tp-s\w+|\b(apl|apg|pg)[a-z0-9]{10,}/g, ''));
const useK = ms => [...new Set(ms.flatMap(m => m.h ? [] : [...m.t.matchAll(/\{\{\s*img\s*::\s*([^{}]+?)\s*\}\}/gi)].map(x => kw(x[1])).filter(k => !/^https?:/.test(k)).concat(stKeys(m.t))))];

/* 기본값 = 변환기 것 (white editor/luvlog1 · 처음 한 번 읽어서 잠긴 설정에 담음) */
const RAW = ['https://raw.githubusercontent.com/usagiarchiving/white/main/editor/luvlog1/', 'https://hasion.love/editor/luvlog1/'];
async function text(f) { for (const u of RAW) { try { const r = await fetch(u + f); if (r.ok) return await r.text(); } catch (e) { } } return ''; }
const lit = s => [...s.matchAll(/'((?:[^'\\]|\\.)*)'/g)].map(m => m[1]).join('');
export async function preset() {
  const [P, R] = await Promise.all([text('parser.js'), text('render.js')]), imgs = {}, people = [], base = lit((P.match(/const IMAGE_BASE\s*=([\s\S]*?);/) || [])[1] || ''), tb = (P.match(/const AUTO_IMAGES\s*=[^{]*\{([\s\S]*?)\n\s*\}\)?;/) || [])[1] || '';
  for (const m of tb.matchAll(/([\w가-힣-]+)\s*:\s*(IMAGE_BASE\s*\+)?((?:\s*'[^']*'\s*\+?)+)/g)) { const u = (m[2] ? base : '') + lit(m[3]); if (/^https:\/\//.test(u)) imgs[kw(m[1])] = { u }; }
  const one = (R.match(/default1\s*:\s*\{([\s\S]*?)\n    \},?/) || [])[1] || ''; for (const m of one.matchAll(/(\w+)\s*:\s*\{([^}]*)\}/g)) { const g = k => (m[2].match(new RegExp(k + "\\s*:\\s*'([^']*)'")) || [])[1]; if (g('name')) people.push({ n: g('name'), al: [m[1], ...({ javier: ['하비에르', '하비'], ines: ['이네스', '이녜스'] }[m[1]] || [])], c: g('novelColor') || '#ffb07c' }); }
  if (!people.length) people.push({ n: 'Javier', al: ['javier', '하비에르'], c: '#ffb07c' }, { n: 'Ines', al: ['ines', '이네스'], c: '#9ec5fe' });
  return { imgs, people };
}
const MATEO = { n: 'Mateo Rojas', al: ['mateo', '마테오'], c: '#8edba5' };   // 나중에 더한 기본 인물 (설정을 저장하면 mt 1 → 지워도 다시 안 생김)
export async function conf(T) { const c = Object.assign(none(), await T.repo.readJSON(CF, null)); if (!c.people || !Object.keys(c.imgs).length) { const p = await preset(); if (!c.people) c.people = p.people; c.imgs = Object.assign(p.imgs, c.imgs); c.fresh = 1; } if (!c.mt && !who(MATEO.n, c)) { c.people.push(cl(MATEO)); c.mtNew = 1; } return c; }
const rawOf = async (T, f) => { try { return (await T.repo.readJSON(f, null)).ms || []; } catch (e) { throw Error('예전 원문을 못 읽었어요 · 다시 해 주세요'); } };
const sortMs = ms => ms.map((m, i) => [m, i]).sort((a, b) => a[0].at < b[0].at ? -1 : a[0].at > b[0].at ? 1 : a[1] - b[1]).map(x => x[0]);
const html = (ms, c, st) => clean(page(ms, c, st));

/* ---------- 글 여러 개를 한꺼번에 고치는 틀 ----------
   W: 글id → { id, r, g, d, ms 원문, ed 사람이 고친 본문(없으면 null), day 전 기록, P 글 줄, mk } · 비면 글째 없앰 · 형광펜은 턴을 따라감 */
const bkCat = T => T.A.D.cats.find(c => c.k === 'bk'), inBk = (T, id) => { const p = T.A.D.posts.find(x => x.id === id), c = bkCat(T); return p && p.k && c && p.c === c.n ? p : null; };
const turnsOf = ms => { const o = []; ms.forEach(m => { const i = base(m.i), t = o[o.length - 1]; if (t && t.i === i) t.ms.push(m); else o.push({ i, ms: [m] }); }); return o; };
const span = ms => { const a = ms.filter(m => !m.g).map(m => m.at).sort(), l = a.length ? a : ms.map(m => m.at); return l.length ? [l[0], l[l.length - 1]] : null; };
const idBase = (r, d) => `tp-${hash(r).slice(0, 7)}-${d.replace(/\./g, '').slice(2)}`, no = id => +id.split('-')[3] || 1;
const newId = (T, c, W, r, d) => { const p = idBase(r, d); for (let n = 1; ; n++) { const id = n > 1 ? `${p}-${n}` : p; if (!c.days[id] && !W.has(id) && !T.A.D.posts.some(x => x.id === id)) return id; } };
async function openDay(T, c, W, id) {
  if (W.has(id)) return W.get(id); const day = c.days[id], P = inBk(T, id), o = P ? await T.A.body(P) : null; if (!P) return null;
  const s = { id, r: day.r, g: day.g || '', d: P.d, ms: await rawOf(T, day.f), day, P, was: o.b, ed: bodyHash(o.b) !== day.bh ? o.b : null, mk: o.mk }; W.set(id, s); return s;
}
// 이 방 · 이 날 · 이 자리에 이미 있는 글 (넘치면 맨 뒤 것 · 없으면 새로)
function slot(T, c, W, r, d, g, not) {
  const have = [...W.values()].filter(s => s.fresh && s.r === r && s.d === d && s.g === g).map(s => s.id), l = [...Object.keys(c.days).filter(i => { const x = c.days[i], p = inBk(T, i); return p && x.r === r && p.d === d && (x.g || '') === g && !(W.has(i) && W.get(i).g !== g); }), ...have].filter(i => !(not && not.has(i)));
  return l.sort((a, b) => no(b) - no(a))[0] || '';
}
const blank = (T, c, W, r, d, g) => { const id = newId(T, c, W, r, d), s = { id, r, g, d, ms: [], day: null, P: null, was: '', ed: null, fresh: 1 }; W.set(id, s); return s; };
const GAP = '<p class="pgap"></p>', dom = b => new DOMParser().parseFromString(b, 'text/html');
// 본문에서 턴이 있는 자리 (글자 수로) → 형광펜 옮기기
function spots(b) { const d = dom(b), m = new Map(); let p = 0; const w = d.createTreeWalker(d.body, 4, { acceptNode: n => /^(STYLE|SCRIPT|TITLE)$/.test(n.parentNode.nodeName) || !n.data ? 2 : 1 }); for (let n; (n = w.nextNode()); p += n.data.length) { const t = n.parentElement.closest('.tp-t'); if (!t) continue; const i = t.dataset.tp, x = m.get(i); if (x) x[1] = p + n.data.length; else m.set(i, [p, p + n.data.length]); } return m; }
// 목록에 보일 한 줄: 답 안의 첫 대사 → 없으면 첫 문단 (상태창 글자는 빼고)
const snip = ms => { let f = ''; for (const m of ms) { if (m.r === 'me' || m.h) continue; for (const b of parts(m.t)) { if (b.t !== 'd' && b.t !== 'n') continue; const x = String(b.l).replace(/<[^>]*>|\{\{[^:{}]*:|\}\}|[*_`]/g, '').trim(); if (x.length < 6) continue; if (b.t === 'd') return x.slice(0, 200); f = f || x; } } return f.slice(0, 200); };
async function flush(T, c, W, o) {   // o { label, cfg(설정 mutate 더하기), wait, id {옮기며 바뀐 턴 id} }
  const cat = bkCat(T), posts = [], drop = [], txt = {}, D2 = {}, now = new Map();
  for (const s of W.values()) {
    const has = s.ms.length || s.ed != null && dom(s.ed).body.textContent.trim(); if (!has) { if (s.P) { drop.push(s.id); txt[s.day.f] = null; D2[s.id] = null; } continue; }
    s.ms = sortMs(s.ms); const b = s.ed != null ? s.ed : html(s.ms, c), f = s.day ? s.day.f : DIR + rnd(8) + '.json'; now.set(s.id, b); txt[f] = JSON.stringify({ ms: s.ms });
    D2[s.id] = { r: s.r, g: s.g, d: s.d, q: span(s.ms) || (s.day || {}).q || null, f, bh: s.ed != null ? (s.day && s.day.bh) || '-' : bodyHash(b), k: [...new Set(s.ms.map(m => tkey(m.i)))], n: turnsOf(s.ms).filter(t => !t.ms.some(m => m.g)).length, z: s.ms.reduce((a, m) => a + m.t.length, 0), w: useK(s.ms) }; if (!D2[s.id].g) delete D2[s.id].g;
    D2[s.id].h = KN.sigsOf(s.ms, D2[s.id].k);
    const P = s.P; posts.push(Object.assign({ id: s.id, nt: 1, t: P && !P.au ? P.t : '', d: s.d, b, s: P ? P.s : '', g: P ? P.g : [] }, s.ed == null ? { x: snip(s.ms) } : {}, s.mk ? { mk: s.mk } : {}));
  }
  const json = { [CF]: { fallback: none(), mutate: x => { x = mergeConf(x, c, {}); Object.keys(D2).forEach(i => { if (D2[i]) x.days[i] = cl(D2[i]); else delete x.days[i]; }); if (o.cfg) o.cfg(x); return x; } } };
  // 옮긴 턴에 칠한 형광펜
  const al = t => (o.id && o.id[t]) || t, old = new Map([...W.values()].filter(s => s.was).map(s => [s.id, spots(s.was)])), nw = new Map([...now].map(([i, b]) => [i, spots(b)])), from = [...old.keys()];
  if (from.some(i => [...old.get(i).keys()].some(t => !(nw.get(i) || new Map()).has(t)))) json[HL] = { fallback: {}, mutate: h => {
    const L = h[T.A.key]; if (!L) return h; const add = []; from.forEach(i => { if (!L[i]) return; L[i] = L[i].filter(m => { const e = [...old.get(i)].find(([, [a, z]]) => m.n >= a && m.n < z); if (!e || nw.has(i) && nw.get(i).has(e[0])) return true; const to = [...nw].find(([, x]) => x.has(al(e[0]))); if (!to) return true; add.push([to[0], Object.assign({}, m, { n: m.n - e[1][0] + to[1].get(al(e[0]))[0] })]); return false; }); if (!L[i].length) delete L[i]; });
    add.forEach(([i, m]) => { L[i] = [...(L[i] || []).filter(x => x.id !== m.id), m]; }); return h;
  } };
  await putSec({ key: T.A.key, cat: cat.n, label: o.label, posts, drop, text: txt, json }, o.wait || (() => { })); T.fresh([...posts.map(p => p.id), ...drop]);
  Object.keys(D2).forEach(i => { if (D2[i]) c.days[i] = D2[i]; else delete c.days[i]; }); if (o.cfg) o.cfg(c); return posts.length;
}

/* 받은 것 → 글로 · 돌려줌 { n 새 턴, same, up 바뀐 턴, posts, gone 옮긴 글이라 뺀 턴, g 간 곳, at, else 다른 데 이미 있던 곳 } */
/* 북마클릿 [가져오기]: 고른 곳의 겹치는 턴을 지금 백업하는 방으로 (고친 글 · 형광펜 그대로 · 원래 글에선 빠짐) · pk.take = [[글 id, 그 글의 턴 지문, 티팟 턴 id]…] → 옮긴 턴 지문들 */
async function bring(T, c, pk, room, G, say, wait, cfg) {
  const by = new Map(), at = new Map(), got = new Set(), id = {}, l = []; pk.ms.forEach(m => { const b = base(m.i); if (!at.has(b)) at.set(b, []); at.get(b).push(m); });
  pk.take.slice(0, 20000).forEach(x => { if (Array.isArray(x) && x.length === 3 && at.has(String(x[2]))) { const i = String(x[0]); if (!by.has(i)) by.set(i, []); by.get(i).push([String(x[1]), String(x[2])]); } });
  const here = new Set(Object.values(c.days).filter(d => d.r === room && (d.g || '') === G).flatMap(d => d.k)), took = {}; say('겹치는 턴 가져오는 중…', .2);
  for (const [i, xs] of by) {
    const d = c.days[i]; if (!d || !inBk(T, i) || d.r === room && (d.g || '') === G) continue; const bs = new Map(turnsOf(await rawOf(T, d.f)).filter(t => !t.ms.some(m => m.g)).map(t => [tkey(t.i), t])), set = new Set();
    xs.forEach(([k, to]) => { const t = bs.get(k), nk = tkey(to); if (!t || here.has(nk) || !(d.r === room && k === nk || KN.tsig(t.ms) && KN.tsig(t.ms) === KN.tsig(at.get(to)))) return; here.add(nk); got.add(nk); set.add(t.i); if (t.i !== to) id[t.i] = to; const n = KN.pathOf(groupsOf(c), d.g || ''); took[n] = (took[n] || 0) + 1; }); if (set.size) l.push([i, set]);
  }
  if (l.length) { await moveTurns(T, l, G, cfg, { r: room, id, wait }); await T.load(); T.show(); } return { got, took };
}
export async function take(T, pk, say) {
  const { D } = T.A, cat = bkCat(T); if (!cat) throw Error('비밀 카테고리(♥)가 없어요'); const wait = Object.assign(n => { if (typeof n === 'number') say(`GitHub 이 잠깐 쉬래요 · ${n}초 뒤 이어서 올려요`); }, { stop: say.stop });   // stop = 취소 (ghdb 가 저장 단계마다 봄)
  if (!Array.isArray(pk.ms) || !pk.ms.length) throw Error('받은 대화가 없어요');
  say('이미 있는 턴 확인하는 중…', .15); let c = await conf(T); const room = String(pk.room || 'room').slice(0, 80), C = { n: new Set(), same: new Set(), up: new Set(), gone: new Set(), ext: new Set() }, R = { posts: 0 }, cnt = (w, l) => l.forEach(t => { if (!t.g) C[w].add(t.k); else if (w === 'n') R.g0 = 1; });
  if (c.v < 2 && Object.keys(c.days).length) { say('예전 글 날짜 맞추는 중…', .15); await tidy(T, c); await T.load(); T.show(); }
  await KN.ensure(T, c, (n, all) => say(`저장된 글 살펴보는 중… ${n}/${all}`, .15));   // 다른 방에 있는 똑같은 글도 알아보게 (처음 한 번만 오래)
  // 어디로: 북마클릿에서 고른 때와 사이트에서 옮긴 때 중 나중 것
  if (Array.isArray(pk.groups)) c.groups = mergeG(groupsOf(c), pk.groups.slice(0, 200)); let RM = c.rooms[room] = Object.assign({}, c.rooms[room]); const GS = groupsOf(c), okg = g => typeof g === 'string' && GS.some(x => x.id === g && !x.del);
  if (okg(pk.g) && !(okg(RM.g) && (RM.at || 0) > (+pk.gat || 0))) { RM.g = pk.g; RM.at = +pk.gat || Date.now(); } const G = okg(RM.g) ? RM.g : '';
  let took = new Set(); if (Array.isArray(pk.take) && pk.take.length) {
    const gs = c.groups, rg = cl(RM), b = await bring(T, c, pk, room, G, say, wait, x => { x.groups = mergeG(groupsOf(x), gs || []); x.rooms[room] = Object.assign({}, x.rooms[room], rg); }); took = b.got; R.took = b.took;
    if (took.size) { c = await conf(T); c.groups = mergeG(groupsOf(c), gs || []); RM = c.rooms[room] = Object.assign({}, c.rooms[room], rg); }
  }
  const adopt = G ? Object.keys(c.days).filter(i => c.days[i].r === room && !c.days[i].g) : []; adopt.forEach(i => { c.days[i].g = G; });   // 아직 안 나눴던 이 방 글도 같이
  // 티팟이 보여 준 그림 = 키워드에 자동으로 · 글 속 그림 주소는 키워드로 되돌림 (같은 키워드에 다른 그림이 이미 있으면 주소 그대로 = 그때 그 그림)
  const back = new Map(), file = u => decodeURIComponent(String(u).split('?')[0]).split('/').pop();
  Object.entries(pk.imgs || {}).forEach(([k, u]) => { k = kw(k); if (!k || !/^https:\/\//.test(u)) return; if (!c.imgs[k]) c.imgs[k] = { u }; const v = c.imgs[k]; if (v.h || file(v.u) === file(u)) back.set(file(u), k); });
  const ms = pk.ms.filter(m => m && typeof m.t === 'string' && m.t.trim()).map(m => { const o = { i: String(m.i).slice(0, 80), r: m.r === 'me' || m.r === 'ai' ? m.r : '', t: m.h ? m.t : m.t.replace(/\{\{\s*img\s*::\s*(https?:[^{}]+?)\s*\}\}/gi, (x, u) => back.has(file(u)) ? `{{img::${back.get(file(u))}}}` : x), at: isNaN(Date.parse(m.at)) ? new Date().toISOString() : new Date(m.at).toISOString() }; if (m.h) o.h = 1; if (m.g) o.g = 1; return o; });   // g = 도입부 (턴으로 안 셈)
  const mine = Object.keys(c.days).filter(i => c.days[i].r === room), where = new Map(); mine.forEach(i => c.days[i].k.forEach(k => where.set(k, i)));
  const alive = new Set(D.posts.map(p => p.id)), WH = new Map(); Object.keys(c.days).forEach(i => { if (alive.has(i)) (c.days[i].h || []).forEach(h => { if (h) WH.set(h, i); }); });   // 다른 방에 이미 있는 똑같은 글 → 안 넣음 (중복은 하나에만)
  const TS = turnsOf(ms); TS.forEach(t => { t.k = tkey(t.i); t.g = t.ms.some(m => m.g); t.id = where.get(t.k) || t.ms.map(m => where.get(hash(m.i).slice(0, 9))).find(Boolean) || ''; if (!t.id && !t.g) { const h = KN.tsig(t.ms); t.ext = h && WH.get(h) || ''; } });   // 1턴 = 내 말 + 답 한 세트 = 지문 하나
  // 에피소드 날짜: 채팅 속 날짜 먼저 (tp-date.js) · 이 앞 턴 = 받은 것 바로 전에 채팅한 글
  const dOf = i => { const p = D.posts.find(x => x.id === i); return p ? p.d : c.days[i].d; }, t0 = TS.length ? TS[0].ms[0].at : '', bf = mine.filter(i => c.days[i].q && c.days[i].q[0] <= t0).sort((a, b) => c.days[a].q[1] < c.days[b].q[1] ? 1 : -1)[0];
  const E = epDays(TS.map(t => ({ at: t.ms[0].at, t: t.ms.filter(m => m.r !== 'me').map(m => m.t), had: t.id ? dOf(t.id) : '' })), bf ? dOf(bf) : '', RM.sd); RM.sd = E.sd ? 1 : 0;
  // 이미 있는 글의 원문 · 본문은 한꺼번에 읽어 둠 (여덟 개씩)
  const W = new Map(), use = new Set(TS.filter(t => t.id).map(t => t.id)); TS.forEach((t, i) => { if (!t.id && !t.ext) { const s = slot(T, c, W, room, E.d[i], G); if (s) use.add(s); } });
  const ids = [...use].filter(i => c.days[i] && inBk(T, i)), all = ids.length; let done = 0; await Promise.all([...Array(8)].map(async () => { for (let i; (i = ids.shift());) { await openDay(T, c, W, i); say(`이미 있는 글 읽는 중… ${++done}/${all}`, .15 + .3 * done / all); } }));
  const dirty = new Set(), had = new Set(), add = (s, t) => { s.ms.push(...t.ms); if (s.ed != null) s.ed += GAP + html(t.ms, c); dirty.add(s.id); };
  for (let i = 0; i < TS.length; i++) {
    const t = TS[i]; if (i % 40 === 39) { say(`글 만드는 중… ${i}/${TS.length}턴`, .45 + .15 * i / TS.length); await new Promise(r => setTimeout(r)); }
    if (t.ext) { cnt('ext', [t]); had.add((c.days[t.ext] || {}).g || ''); continue; }
    if (t.id) {
      const s = W.get(t.id); if (!s) { cnt(D.posts.some(p => p.id === t.id) ? 'gone' : 'same', [t]); continue; } had.add(s.g); let up = false, half = false;
      t.ms.forEach(m => { const w = s.ms.find(y => y.i === m.i); if (!w) { half = true; add(s, { ms: [m] }); } else if (!m.h && w.t !== m.t || m.r && w.r !== m.r) { if (s.ed != null) return; if (!m.h) w.t = m.t; w.r = m.r || w.r; up = true; dirty.add(s.id); } });   // half = 저번엔 답이 아직 없던 턴의 나머지 반
      cnt(half ? 'n' : up ? 'up' : 'same', [t]); continue;
    }
    let id = slot(T, c, W, room, E.d[i], G), s = id && (W.get(id) || await openDay(T, c, W, id)); if (!s || s.ed == null && s.ms.length > 1 && s.ms.reduce((a, m) => a + m.t.length, 0) > CAP) s = blank(T, c, W, room, E.d[i], G); add(s, t); where.set(t.k, s.id); cnt('n', [t]);
  }
  C.same.forEach(k => { if (took.has(k)) C.same.delete(k); }); if (C.n.size || C.up.size || took.size || R.g0) RM.lg = [[new Date().toISOString().slice(0, 16), { recent: 'r', all: 'a', new: 'n' }[pk.md] || 'p', C.n.size, C.up.size, took.size, G], ...(RM.lg || [])].slice(0, 10);
  const L = [...dirty].map(i => W.get(i)), cfg = x => { x.rooms[room] = Object.assign({}, x.rooms[room], RM); adopt.forEach(i => { if (x.days[i] && !x.days[i].g) x.days[i].g = G; }); };
  if (!L.length) await T.repo.commit('luvlog: 티팟 설정', {}, { [CF]: { fallback: none(), mutate: x => { x = mergeConf(x, c); cfg(x); return x; } } }, wait, {});
  for (let i = 0; i < L.length; i += 15) {   // 많으면 나눠서 (커밋 하나 = 글 15개까지)
    say(`저장하는 중… 글 ${Math.min(i + 15, L.length)}/${L.length}`, .6 + .38 * i / L.length); await flush(T, c, new Map(L.slice(i, i + 15).map(s => [s.id, s])), { label: 'luvlog: 티팟 백업', cfg, wait });
  }
  Object.keys(C).forEach(w => { R[w] = C[w].size; }); return Object.assign(R, { posts: L.length, known: [...where.keys(), ...TS.filter(t => t.ext).map(t => t.k)], g: G, at: RM.at || 0, groups: groupsOf(c), else: [...had].filter(g => g !== G) });
}
// 설정 파일은 다른 기기가 고쳤을 수 있으니 필요한 것만 얹음
function mergeConf(x, c, days) { x = Object.assign(none(), x); if (!x.people) x.people = cl(c.people); Object.keys(c.imgs).forEach(k => { if (!x.imgs[k]) x.imgs[k] = cl(c.imgs[k]); }); x.groups = mergeG(groupsOf(x), c.groups || []); Object.assign(x.days, cl(days || {})); return x; }

/* ---------- 옮기기 ----------
   moveTurns(T, [[글 id, 턴 번호 Set 또는 null(글째)]], 갈 곳, cfg, re) : re = { r 티팟 방, id {예전 턴 id: 새 턴 id}, wait } 면 그 방 것으로 (북마클릿 [가져오기]) · 같은 방 · 같은 날 글이 거기 있으면 한 글로 합침 · 턴 원문 · 고친 글 · 형광펜 그대로 */
export async function moveTurns(T, l, g, cfg, re) {
  const c = await conf(T); for (let n = 0; n < l.length; n += 12) {
    const W = new Map(), part = l.slice(n, n + 12), only = [], not = new Set(l.filter(x => !x[1]).map(x => x[0]));
    for (const [id, set] of part) {
      const day = c.days[id], P = inBk(T, id); if (!day || !P || (day.g || '') === g && !(re && day.r !== re.r)) continue; const R = re ? re.r : day.r, all = !set || day.k.length && day.k.every(k => [...set].some(i => tkey(i) === k)), t = slot(T, c, W, R, P.d, g, not); if (all && !t && R === day.r) { only.push(id); day.g = g; not.delete(id); continue; }
      const s = await openDay(T, c, W, id), to = t ? W.get(t) || await openDay(T, c, W, t) : blank(T, c, W, R, s.d, g), go = m => all || set.has(base(m.i)), ms = s.ms.filter(go).map(m => { const n = re && re.id[base(m.i)]; return n ? Object.assign({}, m, { i: n + (/-q$/.test(m.i) ? '-q' : '') }) : m; }); s.ms = s.ms.filter(m => !go(m)); let cut = '';
      if (s.ed != null) { const d = dom(s.ed), bs = [...d.querySelectorAll('.tp-t')].filter(e => all || set.has(e.dataset.tp)); cut = bs.map(e => e.outerHTML).join(GAP); bs.forEach(e => { const p = e.nextElementSibling, q = e.previousElementSibling; if (p && p.className === 'pgap') p.remove(); else if (q && q.className === 'pgap') q.remove(); e.remove(); }); if (all) { cut = s.ed; s.ed = ''; } else s.ed = d.body.innerHTML; }
      if (re && cut) { const d = dom(cut); d.querySelectorAll('.tp-t').forEach(e => { const n = re.id[e.dataset.tp]; if (n) e.dataset.tp = n; }); cut = d.body.innerHTML; }
      if (to.ed != null) to.ed += GAP + (cut || html(sortMs(ms), c)); else if (cut) to.ed = (to.ms.length ? html(sortMs(to.ms), c) + GAP : '') + cut; to.ms.push(...ms);
    }
    const end = n + 12 >= l.length, fn = x => { only.forEach(i => { if (x.days[i]) x.days[i].g = g; if (x.days[i] && !g) delete x.days[i].g; }); if (end && cfg) cfg(x); };
    if (W.size) { await flush(T, c, W, Object.assign({ label: 'luvlog: 티팟 턴 옮김', cfg: fn }, re ? { id: re.id, wait: re.wait } : {})); if (re && !end) { await T.load(); T.show(); } } else if (only.length || end && cfg) await T.repo.commit('luvlog: 티팟 채팅방 옮김', {}, { [CF]: { fallback: none(), mutate: x => { x = Object.assign(none(), x); fn(x); return x; } } }, () => { }, {});
  }
}
/* 예전 백업(보낸 날로 나눈 글) → 채팅 속 날짜로 · 처음 한 번 (v 1 → 2) · 사람이 고친 글은 자리만 */
export async function tidy(T, c) {
  c = c || await conf(T); if (c.v >= 2) return 0; const W = new Map(), RS = [...new Set(Object.values(c.days).map(d => d.r))], sd = {}, qs = {};
  for (const r of RS) {
    const ids = Object.keys(c.days).filter(i => c.days[i].r === r && inBk(T, i)), S = []; for (const i of ids) S.push(await openDay(T, c, W, i)); S.forEach(s => { qs[s.id] = span(s.ms); }); const free = S.filter(s => s.ed == null), TS = turnsOf(sortMs(free.flatMap(s => s.ms))); if (!TS.length) continue;
    const E = epDays(TS.map(t => ({ at: t.ms[0].at, t: t.ms.filter(m => m.r !== 'me').map(m => m.t) })), '', 0); sd[r] = E.sd ? 1 : 0; const by = new Map(); TS.forEach((t, i) => { const d = E.d[i]; if (!by.has(d)) by.set(d, []); by.get(d).push(...t.ms); });
    free.forEach(s => { s.ms = by.get(s.d) || []; by.delete(s.d); }); for (const [d, ms] of by) blank(T, c, W, r, d, '').ms = ms;
  }
  for (const [i, s] of W) if (s.ed != null) W.delete(i);
  const cfg = x => { x.v = 2; Object.keys(sd).forEach(r => { x.rooms[r] = Object.assign({}, x.rooms[r], { sd: sd[r] }); }); Object.keys(qs).forEach(i => { if (x.days[i] && !x.days[i].q) x.days[i].q = qs[i]; }); }, L = [...W.values()];
  if (!L.length) await T.repo.commit('luvlog: 티팟 날짜 맞춤', {}, { [CF]: { fallback: none(), mutate: x => { x = Object.assign(none(), x); cfg(x); return x; } } }, () => { }, {}); else for (let i = 0; i < L.length; i += 15) await flush(T, c, new Map(L.slice(i, i + 15).map(s => [s.id, s])), { label: 'luvlog: 티팟 날짜 맞춤', cfg: i + 15 >= L.length ? cfg : null }); c.v = 2; return L.length;
}
/* 1회용: MAIN🃏 · MAIN🌼 싹 비우기 (휴지통 없이 · 턴 기억 · 저장 기록 · 형광펜 · 백업할 곳까지) → 북마클릿이 새로 다 보냄 · 한 번 하면 tp.json wp 1 = 단추(tp-list.js) 없어짐 */
export async function wipe(T, gs) {
  const c = await conf(T), cat = bkCat(T), ids = Object.keys(c.days).filter(i => gs.includes(c.days[i].g || '') && inBk(T, i)), S = new Set(ids), text = {}, at = Date.now(); ids.forEach(i => { text[c.days[i].f] = null; });
  const cfg = x => { x = Object.assign(none(), x); const rs = new Set(); Object.keys(x.days).forEach(i => { if (S.has(i)) { rs.add(x.days[i].r); delete x.days[i]; } }); Object.keys(x.rooms).forEach(r => { if (gs.includes(x.rooms[r].g)) rs.add(r); }); const left = new Set(Object.values(x.days).map(d => d.r)); rs.forEach(r => { const o = x.rooms[r] = Object.assign({}, x.rooms[r]); if (!o.g || gs.includes(o.g)) { delete o.g; o.at = at; } if (!left.has(r)) { delete o.lg; delete o.sd; } }); x.wp = 1; return x; };
  if (ids.length) await putSec({ key: T.A.key, cat: cat.n, label: 'luvlog: 티팟 비움', posts: [], drop: ids, text, json: { [CF]: { fallback: none(), mutate: cfg }, [HL]: { fallback: {}, mutate: h => { ids.forEach(i => { if (h[T.A.key]) delete h[T.A.key][i]; }); return h; } } } }, () => { });
  T.fresh(ids); await T.load(); T.show(); await pub(T, 1);
}
export const saveCfg = (T, label, fn) => T.repo.commit(label, {}, { [CF]: { fallback: none(), mutate: x => { x = Object.assign(none(), x); fn(x); return x; } } }, () => { }, {});

/* ---------- 받기 (글 받기 · 진행 표시 = tp-in.js) ---------- */
export async function receive(T) {
  const I = await window.__tpIn; if (!I) throw Error('티팟 백업 화면을 못 불러왔어요 · 다시 보내 주세요'); const d = await I.data();
  for (let n = 0; ; n++) {
    const a = I.arm(); try {
      const r = await a.run(async () => { if (n) { await T.load(); T.show(); } return take(T, d, a.say); }), tk = Object.values(r.took || {}).reduce((x, y) => x + y, 0), nm = i => (r.groups.find(x => x.id === i) || { name: '아직 안 나눈 방' }).name, w = [r.g0 && '도입부', r.n && `새로 ${r.n}턴`, tk && `가져온 ${tk}턴 (${Object.keys(r.took).join(' · ')}에서)`, r.up && `바뀐 것 ${r.up}턴`, r.ext && `다른 방에 이미 있어서 뺀 것 ${r.ext}턴${r.else.length ? ` (${r.else.map(nm).join(' · ')})` : ''}`, r.same && `이미 있던 것 ${r.same}턴${r.else.length && !r.ext ? ` (${r.else.map(nm).join(' · ')}에 있어요)` : ''}`, r.gone && `옮긴 글이라 뺀 것 ${r.gone}턴`].filter(Boolean).join(' · ');
      await T.load(); T.show(); const kn = await known(T).catch(e => { console.warn('[tp] 목록', e && e.name); }); I.ok(r.g0 || r.n || r.up || tk ? `${r.g ? nm(r.g) : '♥'}에 넣었어요 · ${w}` : `새 턴이 없어요 · ${w}`, r.known, { g: r.g, at: r.at, groups: r.groups }, kn); T.goto(r.g); return;
    } catch (x) { console.warn('[tp]', x); const go = new Promise(ok => I.no((x && x.message) || String(x), { b: '다시 하기', f: ok })); if (x && x.stop) T.load().then(() => T.show(), () => { }); await go; I.say('다시 하는 중…', .1); }
  }
}

/* 지금 있는 턴 목록 (tp-known.js): 저장 답장에 같이 · 열 때마다 한 번 올림 · '저장된 턴 확인하기' 창 */
const known = async T => { const c = await conf(T); return KN.forTp(T, c, groupsOf(c)); };
export async function pub(T, all) { const c = await conf(T); if (!Object.keys(c.days).length && !all && !c.wp || c.v < 2) return;   // 다 비웠으면 빈 목록도 올려야 북마클릿이 앎
  await KN.ensure(T, c); await KN.pub(T, c, groupsOf(c)); }
export async function give(T) { const c = await conf(T); return KN.give(T, c, groupsOf(c)); }

/* ---------- 설정 ---------- */
export async function setSheet(T) {
  css(); const { A } = T, S = sheet(A, '티팟 백업 설정'); S.b.innerHTML = '<small>불러오는 중…</small>'; const c = await conf(T), was = JSON.stringify([c.mtNew ? c.people.slice(0, -1) : c.people, c.imgs, c.z, c.nc]), hs = []; let op = null;
  const dirty = () => JSON.stringify([c.people, c.imgs, c.z, c.nc]) !== was, src = v => v.h ? A.th(v.h) : v.u || '', miss = () => [...new Set(Object.values(c.days).flatMap(d => d.w || []))].filter(k => !c.imgs[k]);
  const f = (l, h) => `<div class="lvs-l"><span>${l}</span><div class="w">${h}</div></div>`, X = '<svg viewBox="0 0 24 24"><path d="M7 7l10 10M17 7L7 17"/></svg>';
  const draw = () => {
    const t = S.b.scrollTop, m = miss();
    S.b.innerHTML = `<h4>인물</h4>${c.people.map((p, i) => `<div class="lvs-c"><button type="button" class="tp-r" data-a="p" data-i="${i}"><i style="background:${esc(p.c)}"></i><b>${esc(p.n) || '이름 없음'}</b><span>${esc((p.al || []).join(', '))}</span></button>${op === 'p' + i ? `<div class="tp-o">${f('보일 이름', `<input class="in" data-p="n" value="${esc(p.n)}">`)}${f('글 속 이름', `<input class="in" data-p="al" value="${esc((p.al || []).join(', '))}" placeholder="쉼표로 여러 개">`)}${f('번역 색', `<input type="color" data-p="c" value="${esc(p.c)}">`)}${f('번역 크기', `<input class="in" data-p="z" type="number" min="8" max="30" value="${+p.z || ''}" placeholder="${c.z}">`)}<div class="lvs-b"><button type="button" class="del" data-a="px">지우기</button></div></div>` : ''}</div>`).join('')}<button type="button" class="lvs-add" data-a="pa">+ 인물 추가</button>
<h4>이미지 키워드</h4><small>글에 {{img::키워드}}가 나오면 그 그림이 보여요</small>${m.length ? `<div class="tp-ms"><small>아직 그림이 없는 키워드</small>${m.map(k => `<button type="button" class="cp" data-a="ia" data-k="${esc(k)}">${esc(k)}</button>`).join('')}</div>` : ''}
<div class="tp-g">${Object.keys(c.imgs).map(k => `<button type="button" data-a="i" data-k="${esc(k)}" class="${op === 'i' + k ? 'on' : ''}"><img src="${esc(src(c.imgs[k]))}" alt="" loading="lazy"><span>${esc(k)}</span></button>${op === 'i' + k ? `<div class="tp-o w">${f('키워드', `<input class="in" data-m="k" value="${esc(k)}">`)}${f('그림 링크', `<input class="in" data-m="u" value="${esc(c.imgs[k].u || '')}" placeholder="${c.imgs[k].h ? '올린 사진을 쓰는 중' : 'https://'}">`)}<div class="lvs-b"><button type="button" data-a="iu">사진 올리기</button><button type="button" class="del" data-a="ix">지우기</button></div></div>` : ''}`).join('')}</div><button type="button" class="lvs-add" data-a="ia">+ 키워드 추가</button>
<div class="lvs-b"><button type="button" data-a="pre">변환기 그림 다시 가져오기</button></div><button type="button" class="tp-go" data-a="go">저장</button>`; S.b.scrollTop = t;
  };
  const add = async k => { if (!k) { const v = await A.ask({ title: '키워드 추가', msg: '{{img::여기}}에 들어가는 이름이에요', fields: [{ label: '키워드', ph: 'smile' }], ok: '추가' }); k = v && kw(v[0]); } if (!k) return; if (/[{}:]/.test(k)) return A.say('키워드에 { } : 는 못 써요'); if (!c.imgs[k]) c.imgs[k] = { u: '' }; op = 'i' + k; draw(); const e = S.b.querySelector('.tp-g .tp-o'); if (e) e.scrollIntoView({ block: 'center', behavior: 'smooth' }); };
  S.b.addEventListener('click', async e => {
    const b = e.target.closest('[data-a]'), a = b && b.dataset.a; if (!b) return; const pi = op && op[0] === 'p' ? +op.slice(1) : -1, ik = op && op[0] === 'i' ? op.slice(1) : '';
    if (a === 'p') { op = op === 'p' + b.dataset.i ? null : 'p' + b.dataset.i; draw(); }
    if (a === 'pa') { c.people.push({ n: '', al: [], c: ['#b8e6c9', '#d7b8f5', '#ffc6d9', '#f6dd8f'][c.people.length % 4] }); op = 'p' + (c.people.length - 1); draw(); const i = S.b.querySelector('[data-p=n]'); if (i) i.focus(); }
    if (a === 'px' && await A.ask({ msg: `'${c.people[pi].n || '이름 없음'}' 지울까요?\n글은 그대로고 이름 색만 기본으로 돌아가요.`, danger: true })) { c.people.splice(pi, 1); op = null; draw(); }
    if (a === 'i') { op = op === 'i' + b.dataset.k ? null : 'i' + b.dataset.k; draw(); }
    if (a === 'ia') add(b.dataset.k); if (a === 'ix' && await A.ask({ msg: `'${ik}' 지울까요?\n이 키워드가 든 글에는 그림 대신 글자가 보여요.`, danger: true })) { delete c.imgs[ik]; op = null; draw(); }
    if (a === 'iu') A.pick(false, async fs => { const h = await A.shrink(fs[0]); hs.push(h); c.imgs[ik] = { h }; draw(); });
    if (a === 'pre') { b.disabled = true; const p = await preset(), n = Object.keys(p.imgs).filter(k => !c.imgs[k]); n.forEach(k => { c.imgs[k] = p.imgs[k]; }); draw(); A.say(n.length ? `${n.length}개 가져왔어요 · 저장을 눌러 주세요` : Object.keys(p.imgs).length ? '이미 다 있어요' : '지금은 못 가져왔어요'); }
    if (a === 'go') save();
  });
  S.b.addEventListener('change', e => {
    const p = e.target.dataset.p, m = e.target.dataset.m, v = e.target.value.trim();
    if (p) { const x = c.people[+op.slice(1)]; if (p === 'al') x.al = v.split(',').map(s => s.trim()).filter(Boolean); else if (p === 'z') { if (+v) x.z = Math.min(30, Math.max(8, +v)); else delete x.z; } else x[p] = v; const r = e.target.closest('.lvs-c'); r.querySelector('.tp-r i').style.background = x.c; r.querySelector('.tp-r b').textContent = x.n || '이름 없음'; r.querySelector('.tp-r span').textContent = (x.al || []).join(', '); }
    if (m) { const k = op.slice(1); if (m === 'u') { if (v && !/^https?:\/\//.test(v)) return A.say('https:// 로 시작하는 그림 주소를 넣어 주세요'); if (v || !c.imgs[k].h) c.imgs[k] = { u: v }; draw(); } if (m === 'k') { const n = kw(v); if (!n || n === k) return draw(); if (c.imgs[n] || /[{}:]/.test(n)) { A.say(c.imgs[n] ? '이미 있는 키워드예요' : '키워드에 { } : 는 못 써요'); return draw(); } c.imgs = Object.fromEntries(Object.entries(c.imgs).map(([a, x]) => [a === k ? n : a, x])); op = 'i' + n; draw(); } }
  });
  function save() {
    if (document.activeElement) document.activeElement.blur(); c.people = c.people.filter(p => p.n || (p.al || []).length); Object.keys(c.imgs).forEach(k => { if (!c.imgs[k].u && !c.imgs[k].h) delete c.imgs[k]; }); if (!dirty() && !c.fresh) return S.off();
    S.off(); const pw = JSON.parse(was), P = JSON.stringify(pw[0]) !== JSON.stringify(c.people) || pw[2] !== c.z || pw[3] !== c.nc, ks = new Set([...Object.keys(pw[1]), ...Object.keys(c.imgs)].filter(k => JSON.stringify(pw[1][k]) !== JSON.stringify(c.imgs[k])));
    T.K.later(() => T.line(async () => {
      const keep = hs.filter(h => Object.values(c.imgs).some(v => v.h === h)), bk = A.D.cats.find(x => x.k === 'bk');
      const set = x => { const now = Object.assign(none(), x); return Object.assign(now, { people: cl(c.people), imgs: cl(c.imgs), z: c.z, nc: c.nc, mt: 1 }); };
      await T.pics('luvlog: 티팟 설정', keep, { [CF]: { fallback: none(), mutate: set } }, JSON.stringify(pw[0]) !== JSON.stringify(c.people) ? T.penOf(c.people) : null);   // 하비 · 이네스 색 = 형광펜 색도 따라감
      // 이미 백업한 글 다시 그리기: 손 안 댄 글 = 원문에서 전부 · 고친 글 = 그림 자리만
      const jobs = []; for (const [id, day] of Object.entries((await conf(T)).days)) {
        if (!P && !(day.w || []).some(k => ks.has(k))) continue; const p = A.D.posts.find(x => x.id === id && x.k && bk && x.c === bk.n); if (!p) continue; const o = await A.body(p); if (o.lk) continue; let b, d2 = Object.assign({}, day);
        if (bodyHash(o.b) === day.bh) { b = html(await rawOf(T, day.f), c); d2.bh = bodyHash(b); } else { const d = new DOMParser().parseFromString(o.b, 'text/html'); d.querySelectorAll('.tp-im[data-kw]').forEach(e => { if (!ks.has(e.dataset.kw)) return; const t = document.createElement('div'); t.innerHTML = page([{ i: '', r: '', t: `{{img::${e.dataset.kw}}}` }], c); const n = t.querySelector('.tp-im'); if (n) e.replaceWith(d.importNode(n, true)); }); b = d.body.innerHTML; }
        if (b === o.b) continue; jobs.push({ id, day: d2, post: Object.assign({ id, nt: 1, t: p.au ? '' : p.t, d: p.d, b, s: p.s, g: p.g, x: p.x }, o.mk ? { mk: o.mk } : {}) });
      }
      for (let i = 0; i < jobs.length; i += 15) { const l = jobs.slice(i, i + 15); await putSec({ key: A.key, cat: bk.n, label: 'luvlog: 티팟 글 다시 그림', posts: l.map(j => j.post), json: { [CF]: { fallback: none(), mutate: x => { l.forEach(j => { if (x.days[j.id]) x.days[j.id].bh = j.day.bh; }); return x; } } } }, () => { }); T.fresh(l.map(j => j.id)); }
      await T.load(); T.show();
    }));
  }
  draw();
}
let on = 0; function css() {
  if (on) return; on = 1; const s = document.createElement('style'); s.textContent = `.lvs .tp-r{display:flex;align-items:center;gap:9px;width:100%;min-height:44px;text-align:left}.tp-r i{flex:none;width:12px;height:12px;border-radius:50%}.tp-r b{flex:none;font-weight:500}.tp-r span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--color-font-sub,#999);font-size:11.5px}.tp-o{padding:0 0 10px 21px}.tp-o input[type=color]{width:44px;height:30px;padding:2px;border:1px solid var(--lvs-l);border-radius:8px;background:none}
.tp-g{display:grid;grid-template-columns:repeat(auto-fill,minmax(74px,1fr));gap:10px 8px;margin-top:10px}.tp-g>button{min-width:0;transition:transform .2s cubic-bezier(.22,1,.36,1)}.tp-g>button:active{transform:scale(.96)}.tp-g img{display:block;width:100%;aspect-ratio:1;object-fit:cover;border-radius:12px;background:var(--lvs-f)}.tp-g .on img{box-shadow:0 0 0 2px var(--color-font,#222)}.tp-g span{display:block;margin-top:4px;font-size:11px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--color-font-sub,#777)}.tp-g .tp-o{grid-column:1/-1;padding:2px 12px 10px;border-radius:12px;background:var(--lvs-f)}.tp-g .tp-o span{margin:0;font-size:12px}
.tp-ms{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-top:8px}.tp-ms small{width:100%}.lvs .tp-go{display:block;width:100%;margin:14px 0 4px;padding:11px;border-radius:12px;background:var(--color-font,#222);color:var(--color-bg,#fff);font-weight:500}`; document.head.append(s);
}
