/* 러브로그 중복 지우기 (admin.js ✎ 메뉴 '중복 지우기' · 하비에르 · bang · AU 같이)
   - 갠홈(뱅.love/bunny 의 글 · 갤러리 · 글 속 사진)에 똑같은 게 있는 러브로그 사진 · 글을 찾아 보여 줌 → 체크한 것만 admin.js remove 로 (휴지통 30일 · 되돌리기)
   - 갠홈은 읽기만 함 (여기엔 갠홈에 쓰는 코드를 넣지 말 것) · 견주기는 전부 이 기기 안에서 · 올리는 것 없음 · 콘솔에도 제목 · 글 안 남김
   - 사진: 메타데이터 · 파일 이름 · 용량은 안 봄. 줄인 그림을 밝기 32×48 칸 + 색 8×12 칸으로 재서 맞춤 (다시 압축 · 크기 줄임 · 색 프로필 빠짐은 같은 사진 · 잘린 것 · 보정한 것은 다른 사진)
     칸마다 직접 평균을 냄 → 브라우저마다 축소 방식이 달라도 같은 값 (gallery.js 의 ph 는 원본을 바로 17×16 으로 줄인 것이라 크기가 다른 사진끼리는 안 맞을 때가 있어 안 씀)
   - 글: 글자 · 숫자만 남기고 문장마다 갠홈 글에 있는지 봄 → 95% 넘게 들어 있으면 중복. 러브로그 글 사진이 갠홈에 없으면 체크를 풀어 둠
   - 잰 값은 peek.js 로 잠가서 이 기기에만 (다음엔 새 사진만 잼) */
import * as PK from '../peek.js?v=1';

const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const lim = n => { let run = 0; const q = [], next = () => { while (run < n && q.length) { run++; const [f, ok, no] = q.shift(); f().then(ok, no).finally(() => { run--; next(); }); } }; return f => new Promise((ok, no) => { q.push([f, ok, no]); next(); }); };
const rest = () => new Promise(r => setTimeout(r, 0));

/* ---------- 사진 재기 ---------- */
export const GW = 32, GH = 48, CW = 8, CH = 12, VER = 1;
export async function measure(blob) {
  const bmp = await createImageBitmap(blob), k = Math.min(1, 1100 / Math.max(bmp.width, bmp.height)), w = Math.max(GW, Math.round(bmp.width * k)), h = Math.max(GH, Math.round(bmp.height * k));
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.imageSmoothingQuality = 'high'; g.drawImage(bmp, 0, 0, w, h);
  const r = bmp.width / bmp.height, d = g.getImageData(0, 0, w, h).data; bmp.close && bmp.close(); c.width = 0;
  const S = new Float64Array(GW * GH * 3), N = new Uint32Array(GW * GH), xi = Uint8Array.from({ length: w }, (_, x) => x * GW / w | 0);
  for (let y = 0, p = 0; y < h; y++) { const row = (y * GH / h | 0) * GW; for (let x = 0; x < w; x++, p += 4) { const i = row + xi[x]; S[i * 3] += d[p]; S[i * 3 + 1] += d[p + 1]; S[i * 3 + 2] += d[p + 2]; N[i]++; } }
  const L = new Uint8Array(GW * GH), C = new Float64Array(CW * CH * 3), q = GW * GH / (CW * CH);
  for (let i = 0; i < GW * GH; i++) { const a = S[i * 3] / N[i], b = S[i * 3 + 1] / N[i], e = S[i * 3 + 2] / N[i], j = ((i / GW | 0) * CH / GH | 0) * CW + (i % GW * CW / GW | 0); L[i] = a * .299 + b * .587 + e * .114 + .5; C[j * 3] += a / q; C[j * 3 + 1] += b / q; C[j * 3 + 2] += e / q; }
  return { r, L, C: Uint8Array.from(C, v => v + .5) };
}
const wide = s => { if (s.r > 2 && !s.W) { s.W = 1; const n = 4, o = new Float64Array(GW * GH / n); s.L.forEach((v, i) => { o[(i / GW / n | 0) * GW + i % GW] += v / n; }); s.L = o; } return s; };   // 납작한 사진(글 한두 줄)은 세로 칸이 너무 잘아서 네 칸씩 합침
const stat = s => { if (s.sd == null) { let m = 0, v = 0; for (const x of s.L) m += x; m /= s.L.length; for (const x of s.L) v += (x - m) ** 2; s.m = m; s.sd = Math.sqrt(v / s.L.length); } return s; };
// 같은 사진: 가로세로 비율 · 전체 밝기 모양 · 칸마다 남는 차이 · 색 (거의 단색이면 판단 안 함)
export function same(a, b) {
  if (Math.abs(Math.log(a.r / b.r)) > .02) return 0; wide(a); wide(b); if (a.L.length !== b.L.length) return 0; stat(a); stat(b); if (Math.min(a.sd, b.sd) < 5) return 0;
  const n = a.L.length, al = b.sd / a.sd; if (al < .88 || al > 1.14) return 0;
  let cv = 0; for (let i = 0; i < n; i++) cv += (a.L[i] - a.m) * (b.L[i] - b.m); const r = cv / n / (a.sd * b.sd); if (r < .985) return 0;
  let sum = 0, big = 0; for (let i = 0; i < n; i++) { const x = Math.abs((b.L[i] - b.m) - (a.L[i] - a.m) * al); sum += x; if (x > 24) big++; } if (sum / n > 5 || big > n / 128) return 0;
  let col = 0; for (let i = 0; i < a.C.length; i++) col += Math.abs(a.C[i] - b.C[i]); if (col / a.C.length > 11) return 0;
  return r;
}
const b64 = u => { let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s); }, un = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));

/* ---------- 글 견주기 ---------- */
export const norm = s => String(s || '').normalize('NFC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
const segs = s => String(s || '').split(/[.!?…"“”'‘’「」『』《》\n~|()[\]*]+/).map(norm).filter(x => x.length > 1);
// a(러브로그 문장들)가 갠홈 글(ts = 정리한 글, 이름표 뺀 것 · 넣은 것)에 얼마나 들어 있나 0~1
export function inside(a, ts) {
  if (a.length > 24) { let hit = 0; const st = a.length / 12; for (let i = 0; i < 12; i++) if (ts.some(t => t.includes(a[i * st | 0].slice(0, 12)))) hit++; if (hit < 6) return 0; }
  let ok = 0, all = 0;
  for (const s of a) { all += s.length; if (ts.some(t => t.includes(s))) { ok += s.length; continue; } if (s.length < 14) continue; let h = 0; const m = s.length - 9; for (let i = 0; i < m; i++) { const w = s.substr(i, 10); if (ts.some(t => t.includes(w))) h++; } ok += s.length * h / m; }
  return all ? ok / all : 0;
}
// 갠홈 글(.txt 기호) → 견줄 글 두 벌: 대사 이름표 뺀 것 · 이름으로 바꾼 것
export function plain(src, p, strip) {
  const ch = p.chars || {}, keep = [], re = /^(\s*\[?)([^\s:[\]*]{1,8})\s*:\s*/;
  const t = strip(String(src || '').replace(/!\[([^\]]*)\]\([^)]*\)/g, ' $1 ').replace(/^```.*$/gm, ''), 1), cut = f => t.split('\n').map(l => l.replace(re, (m, a, n) => ch[n] || /^(민트|핑크|모브|방송|민정|시온)$/.test(n) ? f(n) : m)).join('\n');
  keep.push(norm(cut(() => ' ')), norm(cut(n => ((ch[n] || {}).name || n) + ' '))); return [...new Set(keep)];
}

/* ---------- 갠홈 읽기 ---------- */
const kst = t => { const n = typeof t === 'number' ? (t < 1e12 ? t * 1000 : t) : Date.parse(/Z|[+-]\d\d:?\d\d$/.test(t) ? t : t + 'Z'); return isFinite(n) ? new Date(n + 9 * 3600e3).toISOString() : ''; };
const tKey = t => (t.at && kst(t.at) || '9999') + '|' + String(t.id).padStart(16, '0'), words = o => o == null ? '' : typeof o === 'string' ? o : typeof o === 'object' ? Object.values(o).map(words).join('\n') : '';
const read = async (repo, f) => { const t = repo.routedText ? await repo.routedText(f) : undefined; return t === undefined ? repo.readText(f) : t; };
async function home(repo, G, strip, miss) {
  const L = lim(6), db = await repo.readJSON('data/posts.json', null), idx = await repo.readJSON('data/gallery/index.json', { cats: {} }); if (!db) throw Error('갠홈 글 목록을 못 읽었어요');
  const names = {}; (db.boards || []).forEach(b => { names[b.id] = b.name; }); const at = b => names[b] || '', pics = [], posts = [], months = {};
  await Promise.all(Object.entries(idx.cats || {}).flatMap(([bid, c]) => Object.keys(c.months || {}).map(m => L(async () => { const d = await repo.readJSON(`data/gallery/${bid}/${m}.json`, { items: [] }); d.items.forEach(i => { if (!i.del) pics.push({ k: 'g:' + i.id, w: at(bid) || '갤러리', d: (i.at || '').slice(0, 10).replace(/-/g, '.'), url: () => G.thumbOf(i) }); }); }))));
  const inP = {}, addP = (path, p) => { const o = inP[path] || (inP[path] = { k: 'p:' + path, w: p.title, d: (p.date || '').replace(/-/g, '.'), in: new Set(), url: () => o.u || (o.u = repo.fetchRaw(path).then(b => { if (!b) throw Error('404'); return window.vault.open(b); }).then(b => URL.createObjectURL(new Blob([b])))) }); o.in.add(p.id); };
  await Promise.all((db.posts || []).map(p => L(async () => {
    let t = '';
    if (p.file) t = await read(repo, p.file).catch(() => null);
    else if (p.cave && !p.cave.src) { const c = p.cave, r = await repo.readJSON(`data/caveduck/${c.room}.json`, null).catch(() => null), a = String(c.k1).slice(0, 7), z = String(c.k2).slice(0, 7), out = []; for (const m of Object.keys((r || {}).months || {}).filter(m => m >= a && m <= z || m === 'none').sort()) { const f = `data/caveduck/${c.room}/${m}.json`; const d = await (months[f] || (months[f] = repo.readJSON(f, { turns: [] }))).catch(() => ({ turns: [] })); d.turns.forEach(x => { const k = tKey(x); if (k >= c.k1 && k <= c.k2) out.push([k, words([(x.data || {}).query, (x.data || {}).answer, x.edit])]); }); } t = out.sort((x, y) => x[0] < y[0] ? -1 : 1).map(x => x[1]).join('\n'); }
    if (t == null) { miss.post++; t = ''; }
    [p.img, ...[...t.matchAll(/data\/images\/[\w./-]+\.\w+/g)].map(m => m[0])].forEach(x => { if (/^data\/images\//.test(x || '')) addP(x, p); });
    posts.push({ id: p.id, t: p.title, d: (p.date || '').replace(/-/g, '.'), c: at(p.board), x: t ? plain(t, p, strip) : [''] });
  })));
  return { pics: pics.concat(Object.values(inP)), posts };
}

/* ---------- 찾기 ---------- */
export async function scan(A, say) {
  const { D, repo } = A, miss = { pic: 0, post: 0, mine: 0 }; say('갠홈 글 · 사진 목록 읽는 중…', .02);
  const G = await import('../gallery.js?v=19'), [H, S, U] = await Promise.all([home(repo, G, A.strip, miss), repo.readJSON(A.DIR + 'search.json', {}).then(s => A.sea(s)), repo.readJSON(A.DIR + 'use.json', {})]);
  const mine = {}, my = h => mine[h] || (mine[h] = { k: 'l:' + h, h, url: () => A.pic(h) });
  D.gal.forEach(g => my(g.i)); const picsOf = p => [...new Set([p.th, ...((p.k ? p.im : U[p.id]) || [])].filter(Boolean))]; D.posts.forEach(p => picsOf(p).forEach(my));
  // 재기: 지난번에 잰 것은 그대로
  let old = {}; try { const j = JSON.parse(await PK.get('lvdup') || '{}'); if (j.v === VER) old = j.s; } catch (e) {}
  const all = [...H.pics, ...Object.values(mine)], todo = all.filter(x => { const o = old[x.k]; if (o) x.s = { r: o[0], L: un(o[1]), C: un(o[2]) }; return !o; }), L = lim(5); let n = 0;
  await Promise.all(todo.map(x => L(async () => { try { const u = await x.url(); x.s = await measure(await (await fetch(u)).blob()); old[x.k] = [x.s.r, b64(x.s.L), b64(x.s.C)]; } catch (e) { x.h ? miss.mine++ : miss.pic++; } n++; say(`사진 모양 재는 중… ${n} / ${todo.length}`, .08 + .8 * n / todo.length); })));
  if (todo.length) { const s = {}; all.forEach(x => { if (old[x.k]) s[x.k] = old[x.k]; }); Object.keys(old).forEach(k => { if (k.startsWith('l:') && !s[k]) s[k] = old[k]; }); PK.put('lvdup', JSON.stringify({ v: VER, s })); }   // 없어진 갠홈 사진 것은 뺌 (l: = 다른 러브로그 것일 수 있어 둠)
  say('견주는 중…', .9); await rest();
  const twin = {}, hp = H.pics.filter(x => x.s); let c = 0;
  for (const m of Object.values(mine)) { twin[m.h] = m.s ? hp.map(x => [same(m.s, x.s), x]).filter(x => x[0]).sort((a, b) => b[0] - a[0]).map(x => x[1]) : []; if (++c % 20 === 0) await rest(); }
  const pics = D.gal.filter(g => twin[g.i].length).map(g => ({ key: A.gk(g), h: g.i, c: g.c, t: g.t, tw: twin[g.i][0], n: twin[g.i].length })), posts = [];
  for (const p of D.posts) {
    if (++c % 10 === 0) await rest(); const txt = S[p.id] || '', a = segs(txt), len = a.reduce((x, s) => x + s.length, 0), im = picsOf(p), lost = im.filter(h => !twin[h].length).length; let best = null, w = '';
    if (len >= 40) { for (const b of H.posts) { const v = inside(a, b.x); if (v >= .95 && (!best || v > best.v)) best = { v, b }; } if (best) w = best.v > .995 ? '글 내용 같음' : `글 내용 ${Math.floor(best.v * 100)}% 같음`; }
    else if (len >= 12) { const t = norm(txt), b = H.posts.find(b => b.x.some(x => x === t) || norm(b.t) === norm(p.t) && b.x.some(x => x.includes(t))); if (b) { best = { v: 1, b }; w = '글 내용 같음'; } }
    else if (im.length && !lost) { const b = H.posts.find(b => im.every(h => twin[h].some(x => x.in && x.in.has(b.id)))); if (b) { best = { v: 1, b }; w = '사진만 있는 글 · 사진 같음'; } else { best = { v: 0, pic: twin[im[0]][0] }; w = '사진만 있는 글 · 사진이 전부 갠홈에 있음'; } }
    if (!best) continue; const off = lost > 0 || !best.b || len < 12 && len > 0; posts.push({ key: 'p:' + p.id, p, b: best.b || { t: best.pic.w, d: best.pic.d, c: '' }, w: w + (lost ? ` · 사진 ${lost}장은 갠홈에 없음` : ''), off });
  }
  return { pics, posts, miss };
}

/* ---------- 창 ---------- */
const CSS = `.ld-h{padding:0 0 8px;font-size:12px;line-height:1.55;color:var(--color-font-sub,#777)}.ld-b{overflow-y:auto;flex:1;min-height:0;-webkit-overflow-scrolling:touch}
.ld-b h4{margin:10px 0 8px;font-size:13px;font-weight:600;display:flex;align-items:center}.ld-b h4 button{margin-left:auto;border:0;background:none;color:var(--color-font-sub,#777);font:inherit;font-size:12px;font-weight:400;cursor:pointer;padding:4px}
.ld-g{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px}.ld-b label{cursor:pointer;-webkit-tap-highlight-color:transparent;-webkit-user-select:none;user-select:none}
.ld-p{display:block;position:relative;font-size:11px;line-height:1.45;color:var(--color-font-sub,#777)}.ld-p>span{display:grid;grid-template-columns:1fr 1fr;gap:3px}.ld-p i{position:relative;display:block;aspect-ratio:3/4;border-radius:8px;overflow:hidden;background:rgba(128,128,128,.14)}.ld-p img{width:100%;height:100%;object-fit:cover;display:block}
.ld-p em,.ld-t em{font-style:normal}.ld-p i em{position:absolute;left:5px;bottom:5px;padding:1px 6px;border-radius:9px;background:rgba(0,0,0,.5);color:#fff;font-size:10px}.ld-p small{display:block;margin-top:4px;font-size:11px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ld-b input{appearance:none;-webkit-appearance:none;flex:none;width:19px;height:19px;margin:0;border-radius:50%;border:1.5px solid rgba(140,140,140,.75);background:var(--color-bg,#fff) center/12px no-repeat;cursor:pointer}.ld-p input{position:absolute;z-index:1;left:6px;top:6px}
.ld-b input:checked{border-color:#D68BA7;background-color:#D68BA7;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23fff' stroke-width='3.6' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M5 12.5l4.5 4.5L19 7.5'/%3E%3C/svg%3E")}
.ld-b label:has(input:not(:checked)) :is(i,.ld-x){opacity:.5}.ld-t{display:flex;gap:10px;align-items:flex-start;padding:9px 0;border-top:1px solid rgba(128,128,128,.16);font-size:13px;line-height:1.5}.ld-t:first-of-type{border-top:0}.ld-x{min-width:0;flex:1}.ld-x b{font-weight:500;display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.ld-x em{display:block;font-size:11.5px;color:var(--color-font-sub,#777);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ld-f{display:flex;gap:8px;padding-top:12px}.ld-f button{flex:1;padding:11px;border:0;border-radius:12px;font:inherit;font-size:13.5px;cursor:pointer;background:rgba(128,128,128,.14);color:inherit}.ld-f .ld-go{background:#D68BA7;color:#fff}.ld-f button:disabled{opacity:.4}
.ld-pr{height:4px;border-radius:4px;background:rgba(128,128,128,.2);overflow:hidden;margin:4px 0 10px}.ld-pr i{display:block;height:100%;width:0;background:#D68BA7;border-radius:4px;transition:width .3s ease}`;
let openNow = false;
export async function open(A) {
  if (openNow) return; openNow = true; if (!document.getElementById('ld-css')) { const s = document.createElement('style'); s.id = 'ld-css'; s.textContent = CSS; document.head.append(s); }
  const W = document.createElement('div'); W.className = 'emb-sheet'; W.innerHTML = `<div class="emb-sh" role="dialog" aria-label="중복 지우기"><header><b>중복 지우기</b><button type="button" class="emb-shx" aria-label="닫기"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></header><div class="ld-h">시작하는 중…</div><div class="ld-pr"><i></i></div><div class="ld-b"></div><div class="ld-f"><button type="button" class="no">닫기</button></div></div>`; document.body.append(W);
  const q = s => W.querySelector(s), head = q('.ld-h'), body = q('.ld-b'), foot = q('.ld-f'), off = () => { openNow = false; W.remove(); }; let R = null;
  W.addEventListener('click', async e => {
    if (e.target === W && !R || e.target.closest('.emb-shx,.no')) return off();
    const all = e.target.closest('[data-all]'); if (all) { const l = [...body.querySelectorAll(`input[name=${all.dataset.all}]`)], v = l.some(i => !i.checked); l.forEach(i => { i.checked = v; }); return count(); }
    if (e.target.closest('.ld-go')) { const ks = [...body.querySelectorAll('input:checked')].map(i => i.value); if (!ks.length) return; off(); await A.remove(ks, true); }
  });
  const count = () => { const n = body.querySelectorAll('input:checked').length, g = q('.ld-go'); if (g) { g.disabled = !n; g.textContent = n ? `${n}개 지우기` : '고른 것 없음'; } };
  body.addEventListener('change', count);
  try { R = await scan(A, (t, v) => { head.textContent = t; const b = q('.ld-pr i'); if (b) b.style.width = v * 100 + '%'; }); } catch (e) { console.warn('[luvlog] 중복', e && e.name); head.textContent = '찾다가 멈췄어요. ' + ((e && e.message) || ''); q('.ld-pr').remove(); return; }
  if (!W.isConnected) return; q('.ld-pr').remove(); const { pics, posts, miss } = R, np = pics.length, nt = posts.length;
  const bad = [miss.pic && `갠홈 사진 ${miss.pic}장`, miss.post && `갠홈 글 ${miss.post}개`, miss.mine && `러브로그 사진 ${miss.mine}장`].filter(Boolean).join(' · '), tail = bad ? `<br>${bad}은 못 읽어서 못 견줬어요.` : '';
  if (!np && !nt) { head.innerHTML = '갠홈과 겹치는 사진 · 글이 없어요.' + tail; return; }
  head.innerHTML = '체크한 것만 <b>러브로그에서</b> 지워요. 갠홈 것은 그대로 있어요. 휴지통에 30일 있어요.' + tail;
  const day = x => [x.c, x.d].filter(Boolean).map(esc).join(' · ');
  body.innerHTML = (np ? `<h4>사진 ${np}장<button type="button" data-all="g">전체 고르기 · 풀기</button></h4><div class="ld-g">${pics.map((x, i) => `<label class="ld-p"><input type="checkbox" name="g" value="${esc(x.key)}" checked><span><i><img data-m="${i}" alt=""><em>러브로그</em></i><i><img data-h="${i}" alt=""><em>갠홈</em></i></span><small>${esc(x.c)} ↔ ${esc([x.tw.w, x.tw.d].filter(Boolean).join(' · '))}</small></label>`).join('')}</div>` : '')
    + (nt ? `<h4>글 ${nt}개<button type="button" data-all="p">전체 고르기 · 풀기</button></h4>${posts.map(x => `<label class="ld-t"><input type="checkbox" name="p" value="${esc(x.key)}"${x.off ? '' : ' checked'}><span class="ld-x"><b>${esc(x.p.t)}</b><em>러브로그 · ${day(x.p)}</em><em>갠홈 · ${esc(x.b.t)}${day(x.b) ? ' · ' + day(x.b) : ''}</em><em>${esc(x.w)}</em></span></label>`).join('')}` : '');
  foot.innerHTML = '<button type="button" class="no">닫기</button><button type="button" class="ld-go"></button>'; count();
  const io = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; io.unobserve(e.target); const i = e.target, x = pics[i.dataset.m ?? i.dataset.h]; (i.dataset.m != null ? A.pic(x.h) : x.tw.url()).then(u => { i.src = u; }).catch(() => {}); }), { root: body, rootMargin: '300px' });
  body.querySelectorAll('img').forEach(i => io.observe(i));
}
