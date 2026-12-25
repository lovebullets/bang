/* 러브로그 비밀 — 공통 조각 (admin.js 와 밖의 변환기 · 백업 코드가 같이 씀 · 방문자는 안 받음)
   - putSec: 비밀 카테고리(blog.json cats[].k = 'bk' · 하비에르 ♥)에 글 넣기. 평문은 저장소에 안 올라감 (vault 가 안 열렸으면 멈춤)
     const { putSec } = await import('/luvlog/secret.js?v=3');      // bang 주소(bunny · 러브로그)에서 · 토큰 있고 잠금 풀린 기기
     await putSec({ key: 'javier', cat: '♥', posts: [{ id, t, d, b, s, g, h, x, pics }] }, 진행(글자));
       id   같은 글은 늘 같은 id (영문 · 숫자 · -_ 40자까지 · 다시 넣으면 그 글을 새것으로) · 없으면 날짜-번호
       t 제목 · d '2026.12.25' · s 부제목 · g [태그] · b 본문 html (script · on… 은 빠짐) · h 1 = 자기 <style> 있는 통 html 쪽 · x 목록에 보일 앞글(없으면 본문에서)
       pics { 이름: 바이트 또는 [원본, 작은 것] } · 이름 = 무작위 영문 · 숫자 · 본문에선 <img src="IMG/이름.webp"> · 넣기 전에 새로 그려서 메타데이터 뺄 것
       mk 꾸미기 표시(같은 글을 다시 넣을 때 그대로) · o.label 커밋 이름 · o.text {길: 글 (null = 지움)} · o.drop [id] = 같은 커밋에서 뺄 글 · nt 1 = 제목 비워 둠 · o.json {길: {fallback, mutate}} = 같은 커밋에 같이 넣을 잠긴 파일 (tp.js)
     → 넣은 id 목록. 여러 개는 한 번에(커밋 하나) · 되돌리기는 ghdb 자동
   - openLk: 러브로그 비밀번호로 잠긴 덩어리 풀기 (PBKDF2 SHA-256 15만 번 → AES-GCM · {s,i,d} base64) · 비밀번호는 어디에도 안 남김 */
export const sane = b => b.replace(/<script[\s\S]*?<\/script>/gi, '').replace(/\son\w+\s*=\s*("[^"]*"|'[^']*')/gi, '').replace(/javascript:/gi, '');
export const strip = (b, nl) => { const d = new DOMParser().parseFromString(nl ? b.replace(/<br[^>]*>|<\/div>|<\/h\d>/gi, '\n').replace(/<\/p>/gi, '\n\n') : b.replace(/</g, ' <'), 'text/html'); d.querySelectorAll('style,script,title').forEach(e => e.remove()); return (d.body.textContent || '').replace(/[ \t\u00a0]+/g, ' '); };
export const excerpt = (b, n) => strip(b, 1).replace(/\n\s*\n+/g, '\n\n').trim().slice(0, n || 420);
export const picsIn = b => [...new Set([...b.matchAll(/IMG\/(\w+)\.webp/g)].map(m => m[1]))];
export const secPics = h => ['data/luvlog/img/' + h + '.webp', 'data/luvlog/img/' + h + '.t.webp'];
export const rnd = n => [...crypto.getRandomValues(new Uint8Array(n))].map(x => x.toString(16).padStart(2, '0')).join('');

export async function openLk(lk, pw) {
  const un = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)), km = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveKey']);
  const o = JSON.parse(lk.enc || lk.encRaw), k = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt: un(o.s), iterations: 150000, hash: 'SHA-256' }, km, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
  return new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: un(o.i) }, k, un(o.d)));   // 비밀번호가 다르면 여기서 멈춤
}
/* 풀린 본문 다듬기: 움직이는 것 빼기 · 통 html 이 아니면 틀도 */
export function clean(b, page) {
  b = sane(b); if (page) return b; const d = new DOMParser().parseFromString(b, 'text/html');
  d.querySelectorAll('script,iframe,object,embed,form,link,meta,base').forEach(e => e.remove());
  d.querySelectorAll('*').forEach(e => [...e.attributes].forEach(a => { if (/^on/i.test(a.name) || /^(href|src|xlink:href)$/i.test(a.name) && /^\s*javascript:/i.test(a.value)) e.removeAttribute(a.name); })); return d.body.innerHTML;
}

export async function putSec(o, say) {
  const G = window.ghdb, V = window.vault, no = t => { throw Error(t); }; if (!G || !G.hasToken()) no('이 기기에 GitHub 토큰이 없어요'); if (!V) no('잠금이 없는 화면이에요'); await V.ready; if (!V.unlocked()) no('잠금이 안 풀렸어요');
  const repo = G.repo(), DIR = { bang: 'luvlog/', javier: 'javier/luvlog/' }[o.key] || no('모르는 블로그예요'), SJ = 'data/luvlog/' + o.key + '.json', SS = 'data/luvlog/' + o.key + '-s.json', none = { posts: [], gal: [], im: {} };
  if (!/(^|\/)lovebullets\/bang(\/|$)/.test(repo.base || '')) no('bang 저장소가 아니에요');
  const [B, S] = await Promise.all([repo.readJSON(DIR + 'blog.json', null), repo.readJSON(SJ, none)]), c = B && B.cats.find(x => x.n === o.cat); if (!c || c.k !== 'bk') no('비밀 카테고리가 아니에요');
  const ids = new Set([...B.posts, ...S.posts].map(p => p.id)), rows = [], files = {}, text = {}, im = {}, sea = {}, W = {};
  for (const p of o.posts || []) {
    if (!/^\d{4}\.\d\d\.\d\d$/.test(p.d || '')) no("날짜는 '2026.12.25' 처럼"); let id = p.id; if (id) { if (!/^[\w-]{1,40}$/.test(id)) no('글 id 는 영문 · 숫자 · - _ 만'); if (B.posts.some(x => x.id === id)) no('공개 글과 id 가 같아요'); const w = S.posts.find(x => x.id === id); if (w && w.c !== c.n) no('다른 카테고리 글과 id 가 같아요'); W[id] = w; }
    else { const pre = p.d.replace(/\./g, '').slice(2) + '-'; let n = 1; while (ids.has(pre + n)) n++; id = pre + n; } ids.add(id);
    const b = clean(p.b || '', p.h), hs = picsIn(b), f = W[id] && W[id].f.startsWith('data/') ? W[id].f : 'data/luvlog/p/' + rnd(8) + '.json';
    for (const h of Object.keys(p.pics || {})) { if (!/^\w{6,40}$/.test(h)) no('사진 이름은 영문 · 숫자 6자 이상'); const v = [].concat(p.pics[h]), ps = secPics(h); if (say) say('사진 올리는 중…'); for (let i = 0; i < 2; i++) files[ps[i]] = await repo.putBlob(v[i] || v[0], say, ps[i]); im[h] = ps; }
    const miss = hs.find(h => !im[h] && !S.im[h]); if (miss) no('본문에 있는 사진이 없어요');
    text[f] = JSON.stringify(p.mk ? { b, mk: p.mk } : { b }); sea[id] = strip(b).replace(/\s+/g, ' ').trim(); rows.push(Object.assign({}, W[id], { id, t: p.t || (p.nt ? '' : '(제목 없음)'), c: c.n, d: p.d, g: p.g || [], s: p.s || '', h: p.h ? 1 : 0, x: p.x || excerpt(b), th: hs[0] || Object.keys(p.pics || {})[0] || '', f, im: [...new Set([...hs, ...Object.keys(p.pics || {})])] }, c.m ? { m: c.m } : {}));
  }
  const gone = new Set((o.drop || []).filter(id => !rows.some(r => r.id === id))); S.posts.forEach(p => { if (gone.has(p.id)) { if (p.c !== c.n) gone.delete(p.id); else files[p.f] = null; } });
  if (!rows.length && !gone.size) return []; const mine = new Set([...rows.map(r => r.id), ...gone]);
  Object.entries(o.text || {}).forEach(([k, v]) => { if (v == null) files[k] = null; else text[k] = v; });
  await repo.commit(o.label || 'luvlog: 비밀 글', files, {
    [SJ]: { fallback: none, mutate: d => { d.posts = [...d.posts.filter(p => !mine.has(p.id)), ...JSON.parse(JSON.stringify(rows))].sort((a, b) => a.d < b.d ? 1 : a.d > b.d ? -1 : 0); d.im = Object.assign(d.im || {}, im); return d; } },
    [SS]: { fallback: {}, mutate: m => { gone.forEach(i => delete m[i]); return Object.assign(m, sea); } }, ...(o.json || {})
  }, say, text);
  return rows.map(r => r.id);
}
