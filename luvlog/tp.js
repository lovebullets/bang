/* 티팟 백업 받기 · 설정 — admin.js 가 부를 때만 (하비에르 러브로그 · 토큰 있고 잠금 풀린 기기)
   receive(T)  = 북마클릿(caveduck/teapot.js)이 연 창(#tp)에서 대화를 받아 ♥(비밀 카테고리 k 'bk')에 글로 넣음 · 방 + 날짜 = 글 하나 · 저장은 secret.js putSec
   setSheet(T) = 인물 · 이미지 키워드 설정 (추가 · 고치기 · 지우기 · 링크 또는 사진) → 저장하면 이미 백업한 글도 다시 그림
   data/luvlog/tp.json (잠김) { people, imgs:{키워드:{u|h}}, z, nc, rooms:{방:{t}}, days:{글id:{r 방, d 날짜, f 원문 파일, bh 넣은 본문 지문, k:[턴 지문], z 원문 크기, w:[쓴 키워드]}} }
   data/luvlog/tp/<무작위>.json (잠김) { ms:[{i, r, t, at, h?}] } = 그 글의 원문 → 설정이 바뀌면 여기서 다시 그림 (글 모양 = tp-read.js)
   지킬 것: 이미 있는 턴은 다시 안 넣음 · 사람이 고친 글(본문 지문이 다름)은 새 턴만 끝에 붙이고 손대지 않음 · 지운 글은 되살리지 않음 · ♥ 밖으로 옮긴 글은 안 건드림 */
import { putSec, clean } from './secret.js?v=2';
import { page, kw, esc } from './tp-read.js?v=3';
import { sheet } from './settings.js?v=3';

const CF = 'data/luvlog/tp.json', DIR = 'data/luvlog/tp/', CAP = 5e5, cl = o => JSON.parse(JSON.stringify(o)), OK = /^https:\/\/([\w-]+\.)?teapotchat\.com$/;
const rnd = n => [...crypto.getRandomValues(new Uint8Array(n))].map(x => x.toString(16).padStart(2, '0')).join('');
const hash = s => { let h = 5381, g = 52711; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); h = (h * 33 ^ c) >>> 0; g = (g * 31 + c) >>> 0; } return h.toString(36) + g.toString(36); };
const p2 = n => String(n).padStart(2, '0'), dayOf = at => { const d = new Date(at); return `${d.getFullYear()}.${p2(d.getMonth() + 1)}.${p2(d.getDate())}`; };
const none = () => ({ v: 1, people: null, imgs: {}, z: 12, nc: '#86868b', rooms: {}, days: {} });
const bodyHash = b => hash(b.replace(/tp-s\w+|\b(apl|apg|pg)[a-z0-9]{10,}/g, ''));
const useK = ms => [...new Set(ms.flatMap(m => m.h ? [] : [...m.t.matchAll(/\{\{\s*img\s*::\s*([^{}]+?)\s*\}\}/gi)].map(x => kw(x[1])).filter(k => !/^https?:/.test(k))))];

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
async function conf(T) { const c = Object.assign(none(), await T.repo.readJSON(CF, null)); if (!c.people || !Object.keys(c.imgs).length) { const p = await preset(); if (!c.people) c.people = p.people; c.imgs = Object.assign(p.imgs, c.imgs); c.fresh = 1; } return c; }
const rawOf = async (T, f) => { try { return (await T.repo.readJSON(f, null)).ms || []; } catch (e) { throw Error('예전 원문을 못 읽었어요 · 다시 해 주세요'); } };
const sortMs = ms => ms.map((m, i) => [m, i]).sort((a, b) => a[0].at < b[0].at ? -1 : a[0].at > b[0].at ? 1 : a[1] - b[1]).map(x => x[0]);
const html = (ms, c, st) => clean(page(ms, c, st));

/* 받은 것 → 글로 · 돌려줌 { n 새 턴, same, up 바뀐 턴, posts, gone 옮긴 글이라 뺀 턴 } */
export async function take(T, pk, say) {
  const { D } = T.A, cat = D.cats.find(c => c.k === 'bk'); if (!cat) throw Error('비밀 카테고리(♥)가 없어요');
  if (!Array.isArray(pk.ms) || !pk.ms.length) throw Error('받은 대화가 없어요');
  say('이미 있는 턴 확인하는 중…', .15); await T.load(); const c = await conf(T), room = String(pk.room || 'room').slice(0, 80), rk = hash(room).slice(0, 7), R = { posts: 0 }, C = { n: new Set(), same: new Set(), up: new Set(), gone: new Set() }, cnt = (w, l) => l.forEach(x => { if (!x[0].g) C[w].add(x[1]); else if (w === 'n') R.g = 1; }), sum = () => { C.n.forEach(k => { C.same.delete(k); C.up.delete(k); }); C.up.forEach(k => C.same.delete(k)); Object.keys(C).forEach(w => { R[w] = C[w].size; }); R.known = [...where.keys()]; return R; };
  // 티팟이 보여 준 그림 = 키워드에 자동으로 · 글 속 그림 주소는 키워드로 되돌림 (같은 키워드에 다른 그림이 이미 있으면 주소 그대로 = 그때 그 그림)
  const back = new Map(), file = u => decodeURIComponent(String(u).split('?')[0]).split('/').pop();
  Object.entries(pk.imgs || {}).forEach(([k, u]) => { k = kw(k); if (!k || !/^https:\/\//.test(u)) return; if (!c.imgs[k]) c.imgs[k] = { u }; const v = c.imgs[k]; if (v.h || file(v.u) === file(u)) back.set(file(u), k); });
  pk.ms.forEach(m => { if (m && typeof m.t === 'string' && !m.h) m.t = m.t.replace(/\{\{\s*img\s*::\s*(https?:[^{}]+?)\s*\}\}/gi, (x, u) => back.has(file(u)) ? `{{img::${back.get(file(u))}}}` : x); });
  const name = String(pk.title || (c.rooms[room] || {}).t || '티팟').slice(0, 60); c.rooms[room] = Object.assign({}, c.rooms[room], { t: name });
  const mine = Object.keys(c.days).filter(i => c.days[i].r === room), where = new Map(), G = new Map(); mine.forEach(i => c.days[i].k.forEach(k => where.set(k, i)));
  const add = (id, m, k) => { if (!G.has(id)) G.set(id, []); G.get(id).push([m, k]); }, last = {}, size = {};
  mine.forEach(i => { const d = c.days[i].d; if (!last[d] || (+i.split('-')[3] || 1) > (+last[d].split('-')[3] || 1)) last[d] = i; size[i] = c.days[i].z || 0; });
  for (const m0 of pk.ms) {
    if (!m0 || typeof m0.t !== 'string' || !m0.t.trim()) continue; const m = { i: String(m0.i).slice(0, 80), r: m0.r === 'me' ? 'me' : m0.r === 'ai' ? 'ai' : '', t: m0.t, at: isNaN(Date.parse(m0.at)) ? new Date().toISOString() : new Date(m0.at).toISOString() }; if (m0.h) m.h = 1; if (m0.g) m.g = 1;   // g = 도입부 (턴으로 안 셈)
   
    const b = m.i.replace(/-q$/, ''), k = hash(b).slice(0, 9), k0 = hash(m.i).slice(0, 9); if (where.has(k) || where.has(k0)) { add(where.get(k) || where.get(k0), m, k); continue; }   // 1턴 = 내 말 + 답 한 세트 = 지문 하나
    const d = dayOf(m.at), pre = `tp-${rk}-${d.replace(/\./g, '').slice(2)}`; let id = last[d]; if (!id) id = last[d] = pre; else if ((size[id] || 0) > CAP) id = last[d] = `${pre}-${(+id.split('-')[3] || 1) + 1}`;
    size[id] = (size[id] || 0) + m.t.length; where.set(k, id); add(id, m, k);
  }
  const jobs = []; let done = 0;
  for (const [id, l] of G) {
    say(`글 만드는 중… ${++done}/${G.size}`, .15 + .45 * done / G.size); const day = c.days[id], had = new Set(day ? day.k : []), P = D.posts.find(p => p.id === id), out = P && (!P.k || P.c !== cat.n), old = l.filter(x => had.has(x[1])); let fresh = l.filter(x => !had.has(x[1]));
    if (out) { cnt('gone', fresh); cnt('same', old); continue; }   // ♥ 밖으로 옮긴 글
    let ms = day && P ? await rawOf(T, day.f) : []; const up = [], half = []; if (day && P) for (const x of old) { const m = x[0], w = ms.find(y => y.i === m.i); if (!w) { half.push(x); continue; } if (w.t !== m.t && !m.h || m.r && w.r !== m.r) { if (!m.h) w.t = m.t; w.r = m.r || w.r; up.push(x); } }   // half = 저번엔 답이 아직 없던 턴의 나머지 반
    if (half.length) fresh = [...fresh, ...half]; cnt('same', old.filter(x => !up.includes(x) && !half.includes(x))); if (!fresh.length && !up.length) continue;
    const add1 = sortMs(fresh.map(x => x[0])), o = P ? await T.A.body(P) : null, edited = o && day && bodyHash(o.b) !== day.bh; if (edited && !fresh.length) { cnt('same', up); continue; }
    ms = sortMs([...ms, ...add1]); const b = edited ? o.b + '<p class="pgap"></p>' + html(add1, c) : html(ms, c), d = l[0] && day ? day.d : dayOf(ms[0].at), n = +id.split('-')[3] || 0, f = day && P ? day.f : DIR + rnd(8) + '.json';
    cnt('n', fresh); if (!edited) cnt('up', up); R.posts++;
    jobs.push({ id, f, ms, day: { r: room, d, f, bh: edited ? day.bh : bodyHash(b), k: [...new Set([...had, ...fresh.map(x => x[1])])], z: ms.reduce((a, m) => a + m.t.length, 0), w: useK(ms) }, post: Object.assign({ id, t: P ? P.t : `${name} · ${+d.slice(5, 7)}월 ${+d.slice(8)}일${n > 1 ? ` (${n})` : ''}`, d, b, s: P ? P.s : '', g: P ? P.g : [name] }, o && o.mk ? { mk: o.mk } : {}) });
  }
  if (!jobs.length) { if (c.fresh) await saveConf(T, c); return sum(); }
  for (let i = 0; i < jobs.length; i += 15) {   // 많으면 나눠서 (커밋 하나 = 글 15개까지)
    const l = jobs.slice(i, i + 15), txt = {}; l.forEach(j => { txt[j.f] = JSON.stringify({ ms: j.ms }); }); say(`저장하는 중… 글 ${Math.min(i + 15, jobs.length)}/${jobs.length}`, .6 + .38 * i / jobs.length);
    await putSec({ key: T.A.key, cat: cat.n, label: 'luvlog: 티팟 백업', posts: l.map(j => j.post), text: txt, json: { [CF]: { fallback: none(), mutate: x => mergeConf(x, c, Object.fromEntries(l.map(j => [j.id, j.day]))) } } }, () => { });
    T.fresh(l.map(j => j.id));
  }
  return sum();
}
// 설정 파일은 다른 기기가 고쳤을 수 있으니 필요한 것만 얹음
function mergeConf(x, c, days) { x = Object.assign(none(), x); if (!x.people) x.people = cl(c.people); Object.keys(c.imgs).forEach(k => { if (!x.imgs[k]) x.imgs[k] = cl(c.imgs[k]); }); Object.assign(x.rooms, cl(c.rooms)); Object.assign(x.days, cl(days || {})); return x; }
const saveConf = (T, c) => T.repo.commit('luvlog: 티팟 설정', {}, { [CF]: { fallback: none(), mutate: x => mergeConf(x, c) } }, () => { }, {});

/* ---------- 받기 ---------- */
export function receive(T) {
  const op = window.opener, rid0 = new URLSearchParams(location.search).get('tp') || ''; history.replaceState(null, '', location.pathname);
  const S = document.createElement('div'); S.className = 'tp-rc'; S.innerHTML = '<b>티팟 백업</b><span></span><i><u></u></i>'; css(); document.body.append(S); const st = { rid: '', msg: '티팟에서 받는 중…', p: .1, end: null };
  const paint = () => { S.querySelector('span').textContent = st.msg; S.querySelector('u').style.width = (st.p || 0) * 100 + '%'; }; paint();
  const say = (m, p) => { st.msg = m; st.p = p; paint(); tell(); }; let src = null, org = ''; const tell = () => { if (src) try { src.postMessage(st.end ? Object.assign({ rid: st.rid }, st.end) : { type: 'tp-say', rid: st.rid, msg: st.msg, p: st.p }, org); } catch (e) { } };
  addEventListener('message', async e => {
    if (!OK.test(e.origin) || !e.data || op && e.source !== op || rid0 && e.data.rid !== rid0) return; const d = e.data; src = e.source; org = e.origin;
    if (d.type === 'tp-hello') return st.rid === d.rid ? tell() : src.postMessage({ type: 'tp-ready', rid: d.rid }, org);
    if (d.type !== 'tp-data' || st.rid) return; st.rid = d.rid; st.end = null;
    try { const r = await take(T, d, say), w = [r.g && '도입부', r.n && `새로 ${r.n}턴`, r.up && `바뀐 것 ${r.up}턴`, r.same && `이미 있던 것 ${r.same}턴`, r.gone && `옮긴 글이라 뺀 것 ${r.gone}턴`].filter(Boolean).join(' · '); st.end = { type: 'tp-ok', msg: r.g || r.n || r.up ? `♥에 넣었어요 · ${w}` : `새 턴이 없어요 · ${w}`, known: r.known }; st.p = 1; await T.load(); T.show(); const c = T.A.D.cats.find(x => x.k === 'bk'); if (c && (r.g || r.n || r.up)) location.hash = 'c=' + encodeURIComponent(c.n); }
    catch (x) { console.warn('[tp]', x); st.end = { type: 'tp-no', msg: (x && x.message) || String(x) }; setTimeout(() => { st.rid = ''; }, 1500); }
    st.msg = st.end.msg; paint(); tell(); S.classList.toggle('no', st.end.type === 'tp-no'); if (st.end.type === 'tp-ok') setTimeout(() => S.classList.add('out'), 6000);
  });
  S.onclick = () => S.classList.add('out');
}

/* ---------- 설정 ---------- */
export async function setSheet(T) {
  css(); const { A } = T, S = sheet(A, '티팟 백업 설정'); S.b.innerHTML = '<small>불러오는 중…</small>'; const c = await conf(T), was = JSON.stringify([c.people, c.imgs, c.z, c.nc]), hs = []; let op = null;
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
      const set = x => { const now = Object.assign(none(), x); return Object.assign(now, { people: cl(c.people), imgs: cl(c.imgs), z: c.z, nc: c.nc }); };
      await T.pics('luvlog: 티팟 설정', keep, { [CF]: { fallback: none(), mutate: set } });
      // 이미 백업한 글 다시 그리기: 손 안 댄 글 = 원문에서 전부 · 고친 글 = 그림 자리만
      const jobs = []; for (const [id, day] of Object.entries(c.days)) {
        if (!P && !(day.w || []).some(k => ks.has(k))) continue; const p = A.D.posts.find(x => x.id === id && x.k && bk && x.c === bk.n); if (!p) continue; const o = await A.body(p); if (o.lk) continue; let b, d2 = Object.assign({}, day);
        if (bodyHash(o.b) === day.bh) { b = html(await rawOf(T, day.f), c); d2.bh = bodyHash(b); } else { const d = new DOMParser().parseFromString(o.b, 'text/html'); d.querySelectorAll('.tp-im[data-kw]').forEach(e => { if (!ks.has(e.dataset.kw)) return; const t = document.createElement('div'); t.innerHTML = page([{ i: '', r: '', t: `{{img::${e.dataset.kw}}}` }], c); const n = t.querySelector('.tp-im'); if (n) e.replaceWith(d.importNode(n, true)); }); b = d.body.innerHTML; }
        if (b === o.b) continue; jobs.push({ id, day: d2, post: Object.assign({ id, t: p.t, d: p.d, b, s: p.s, g: p.g }, o.mk ? { mk: o.mk } : {}) });
      }
      for (let i = 0; i < jobs.length; i += 15) { const l = jobs.slice(i, i + 15); await putSec({ key: A.key, cat: bk.n, label: 'luvlog: 티팟 글 다시 그림', posts: l.map(j => j.post), json: { [CF]: { fallback: none(), mutate: x => { l.forEach(j => { if (x.days[j.id]) x.days[j.id].bh = j.day.bh; }); return x; } } } }, () => { }); T.fresh(l.map(j => j.id)); }
      await T.load(); T.show();
    }));
  }
  draw();
}
let on = 0; function css() {
  if (on) return; on = 1; const s = document.createElement('style'); s.textContent = `.tp-rc{position:fixed;left:50%;top:18px;z-index:9600;translate:-50% 0;width:min(320px,calc(100vw - 32px));padding:14px 18px;border-radius:18px;background:#fff;color:#111;box-shadow:0 0 0 1px rgba(0,0,0,.06),0 10px 34px rgba(0,0,0,.22);font:400 13px/1.55 "Pretendard Variable",Pretendard,"Noto Sans KR",sans-serif;cursor:pointer;transition:opacity .4s,translate .5s cubic-bezier(.22,1,.36,1)}.tp-rc b{display:block;font-weight:600}.tp-rc span{color:#77777d;word-break:keep-all}.tp-rc.no span{color:#d8434a}.tp-rc i{display:block;height:3px;margin-top:10px;border-radius:3px;background:#ececef;overflow:hidden}.tp-rc u{display:block;height:100%;width:0;background:#111;transition:width .3s}.tp-rc.out{opacity:0;translate:-50% -16px;pointer-events:none}
.lvs .tp-r{display:flex;align-items:center;gap:9px;width:100%;min-height:44px;text-align:left}.tp-r i{flex:none;width:12px;height:12px;border-radius:50%}.tp-r b{flex:none;font-weight:500}.tp-r span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--color-font-sub,#999);font-size:11.5px}.tp-o{padding:0 0 10px 21px}.tp-o input[type=color]{width:44px;height:30px;padding:2px;border:1px solid var(--lvs-l);border-radius:8px;background:none}
.tp-g{display:grid;grid-template-columns:repeat(auto-fill,minmax(74px,1fr));gap:10px 8px;margin-top:10px}.tp-g>button{min-width:0;transition:transform .2s cubic-bezier(.22,1,.36,1)}.tp-g>button:active{transform:scale(.96)}.tp-g img{display:block;width:100%;aspect-ratio:1;object-fit:cover;border-radius:12px;background:var(--lvs-f)}.tp-g .on img{box-shadow:0 0 0 2px var(--color-font,#222)}.tp-g span{display:block;margin-top:4px;font-size:11px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--color-font-sub,#777)}.tp-g .tp-o{grid-column:1/-1;padding:2px 12px 10px;border-radius:12px;background:var(--lvs-f)}.tp-g .tp-o span{margin:0;font-size:12px}
.tp-ms{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-top:8px}.tp-ms small{width:100%}.lvs .tp-go{display:block;width:100%;margin:14px 0 4px;padding:11px;border-radius:12px;background:var(--color-font,#222);color:var(--color-bg,#fff);font-weight:500}`; document.head.append(s);
}
