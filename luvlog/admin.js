/* 러브로그 관리 — 공통 엔진 (view.js 가 bang 토큰 있는 기기에서만 불러옴 · 방문자는 안 받음 · 하비에르 · bang · AU 같이)
   - 툴바 = 케덕 백업 것 그대로 (공통 kit.js penHtml): ✎ → 메뉴 · 글에서 드래그 → 드래그 바 · 꾸미기 → 꾸미기 바 ✓ ✕ — 여기는 메뉴 글자와 저장만
   - 목록 수정(✎ 메뉴): 꾹(또는 톡) = 고르기 → 같은 바에서 카테고리 옮기기 · 삭제 (글 · 사진 같이) · ✓ = 끝 · 글쓰기 = bang 글쓰기 화면(write.js) 그대로, 저장만 여기 형식으로
   - 저장은 ghdb.commit (되돌리기 undo.js 자동) · 지운 것 = 공통 휴지통 trash.js (bunny #trash 에서 되살리기 · 글 본문은 item.b 로 같이 맡기고 공개 파일은 바로 지움 → 되살리면 tidy 가 p/ 로 다시)
   - 공개 글 = blog.json · p/ · search.json · use.json(글마다 쓰는 사진) · 전부 평문
   - 비공개 글 = data/luvlog/<key>.json {posts, gal, im:{사진:[원본, 작은 것]}} (vault 로 잠김) · 본문 row.f = data/luvlog/p/… 또는 luvlog/k/… · 찾기 글 <key>-s.json
     luvlog/k/ = 밖에서 이 기기만 열 수 있게 잠가 올린 것: 처음 열 때 만드는 열쇠 쌍(luvlog/lock.json = 잠그는 열쇠 · data/luvlog/key.json = 여는 열쇠, 잠김) → k/in.json(봉투) 이 있으면 풀어서 목록에 넣음
   - 설정(카테고리 · 목록) · 메모 창 · 스레드 쓰는 칸 = settings.js (아래 A 를 넘김) · 시간 지정 글 = 비공개 쪽에 at 과 같이 두었다가 때가 되면 관리 기기에서 공개(due)
   - 형광펜 = data/luvlog/hl.json (나만 보임) · 굵게 · 밑줄 등 꾸미기 = p/<id>.json mk (모두 보임) · 자리 찾기 marks.js */
import * as K from '../caveduck/kit.js?v=14';
import * as U from '../undo.js?v=4';
import { part } from '../trash.js?v=3';
import { grab, paint, put, wipe, isHl, names, penSet, penOf, penVars } from './marks.js?v=2';
import { sane, strip, excerpt, picsIn, secPics, clean, openLk } from './secret.js?v=3';

const ROOT = new URL('../', import.meta.url), url = p => new URL(p, ROOT).href;
const css = p => new Promise(ok => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = url(p); l.onload = l.onerror = ok; document.head.append(l); });
const js = p => new Promise((ok, no) => { const s = document.createElement('script'); s.src = url(p); s.onload = ok; s.onerror = () => no(Error(p)); document.head.append(s); });
const cl = o => o == null ? o : JSON.parse(JSON.stringify(o)), rnd = n => [...crypto.getRandomValues(new Uint8Array(n))].map(x => x.toString(16).padStart(2, '0')).join('');
const KB = K.B, S = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const I = { lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>' };
const PH = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7#', W = '.webp', T = '.t.webp';
const CSS = `html.lva.vault-wait:not(.vault-locked) body>*:not(.vl-bg){visibility:visible!important}
#lva{height:0;min-height:0;padding:0;margin:0;max-width:none}
#lva{--cv-sbh:0px}
#lva .cv-fab{right:var(--tbr,16px);bottom:var(--tbb,16px)}#lva .cv-fabx{right:calc(var(--tbr,16px) + 4px);bottom:calc(var(--tbb,16px) + 52px)}#lva .cv-menu{bottom:calc(var(--tbb,16px) + 52px)}
#lva.lva-bar:not(:has(.cv-near)) .cv-fab{bottom:calc(var(--cv-sbh) + 20px + env(safe-area-inset-bottom))}#lva.lva-bar:not(:has(.cv-near)) .cv-fabx{bottom:calc(var(--cv-sbh) + 72px + env(safe-area-inset-bottom))}
html:has(#lva.lva-bar) :is(#sw,#dock){visibility:hidden}
html:has(#lb) #lva,html.gated #lva,html.dr #lva{visibility:hidden}
html[data-theme=dark] .emb-sh{--color-bg:#1f1e1e;--color-font:#f0f0f0;--color-font-sub:#b5b3b3;color:#f0f0f0}
#lva .cv-sb button:disabled{opacity:.35}#lva .cv-menu button[hidden]{display:none}
html.lva-ed #view [data-id],html.lva-ed #view [data-g]{position:relative;cursor:pointer;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;touch-action:manipulation;transition:transform .16s cubic-bezier(.22,1,.36,1),opacity .2s}
html.lva-ed #view img{-webkit-touch-callout:none;-webkit-user-drag:none;pointer-events:none}
html.lva-ed .row{padding-left:34px!important}
html.lva-ed #view [data-id]::before,html.lva-ed #view [data-g]::before{content:"";position:absolute;z-index:4;left:7px;top:7px;width:17px;height:17px;border-radius:50%;border:1.5px solid var(--dim);background:var(--card2,#fff) center/11px no-repeat;box-sizing:border-box;pointer-events:none}
html.lva-ed #view .row::before{top:50%;translate:0 -50%}
html.lva-ed #view .lva-on::before{border-color:var(--pri);background-color:var(--pri);background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23fff' stroke-width='3.6' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M5 12.5l4.5 4.5L19 7.5'/%3E%3C/svg%3E")}
html.lva-ed #view .row.lva-on,html.lva-ed #view .memo-card.lva-on{background:color-mix(in srgb,var(--pri) 11%,transparent)}
html.lva-ed #view [data-g].lva-on img,html.lva-ed #view .pf-it.lva-on img{opacity:.62}
html.lva-ed #view .lva-dn{transform:scale(.965)}
html.lva-ed #tags{opacity:.75}
.gal a .lk{position:absolute;right:7px;top:7px;width:13px;height:13px;margin:0;stroke:#fff;opacity:1;filter:drop-shadow(0 0 2px rgba(0,0,0,.6))}
.lva-tm .tp-t{position:relative;cursor:pointer;-webkit-user-select:none;user-select:none;border-radius:10px;outline:1px dashed color-mix(in srgb,var(--pri) 38%,transparent);outline-offset:7px;transition:background .2s,outline-color .2s}.lva-tm .tp-t *{pointer-events:none}.lva-tm .tp-t.lva-tk{outline:2px solid var(--pri);background:color-mix(in srgb,var(--pri) 12%,transparent)}
.lva-flash{animation:lvaFl 1.4s cubic-bezier(.22,1,.36,1)}@keyframes lvaFl{0%,60%{box-shadow:0 0 0 3px color-mix(in srgb,currentColor 30%,transparent)}}
html.lva-ed #view .thr-it{padding-left:34px!important}html.lva-ed #view .thr-sub{padding-left:28px}html.lva-ed #view .thr-it::before{top:24px!important}html.lva-ed #view .thr-sub::before{left:0!important;top:14px!important}
html.lva-w .wr-tabs [data-tab^=gal],html.lva-w .wr-sr:has(.wr-au){display:none!important}`;

export async function start(V) {
  const { X, D, L, esc, ls, draw } = V, H = document.documentElement, $ = s => document.querySelector(s);
  if (H.classList.contains('lva')) return; H.classList.add('lva');
  const DIR = new URL(L.base, location.href.split('#')[0]).pathname.replace(/^\/(bang\/)?/, ''), PB = DIR + 'blog.json', PS = DIR + 'search.json', PU = DIR + 'use.json';
  const SD = 'data/luvlog/', SJ = SD + L.key + '.json', SS = SD + L.key + '-s.json', HJ = SD + 'hl.json', KJ = SD + 'key.json', LOCK = 'luvlog/lock.json', INBOX = 'luvlog/k/in.json', INBOX2 = 'luvlog/k/in2.json', INBOX3 = 'luvlog/k/in3.json';
  const st = document.createElement('style'); st.textContent = CSS; document.head.append(st);
  await Promise.all([css('caveduck/base.css?v=1'), css('caveduck/caveduck.css?v=54')]);
  await js('vault-core.js?v=5'); await js('ghdb.js?v=27');
  if (V.hash() === 'login') { history.replaceState(null, '', location.pathname); if (!window.ghdb.hasToken()) await window.ghdb.askToken(); draw(); }
  if (!window.ghdb.hasToken()) { H.classList.remove('lva'); return; }
  const theme = () => { H.dataset.theme = V.LT() ? 'light' : 'dark'; penVars(H, !V.LT()); };

  /* ---------- 툴바 ---------- */
  const box = document.createElement('div'); box.className = 'cv'; box.id = 'lva';
  document.body.append(box);
  // ✎ 자리: 모드 바꾸는 그림(#sw) 바로 위 가운데 맞춰서 · 폰 글 화면은 아래 줄(#dock) 위
  const place = () => { const s = $('#sw'), r = s && s.offsetHeight ? s.getBoundingClientRect() : null, dk = $('#dock').classList.contains('on') && matchMedia('(max-width:820px)').matches; H.style.setProperty('--tbb', (r ? Math.max(16, innerHeight - r.top + 8) : dk ? 66 : 16) + 'px'); H.style.setProperty('--tbr', (r ? Math.max(8, innerWidth - r.right + r.width / 2 - 22) : 16) + 'px'); };
  addEventListener('resize', place); $('#sw').addEventListener('load', place, true);
  theme(); place();

  /* 이 기기가 아직 안 열렸으면 자물쇠만 → 누르면 비밀번호 화면 (공개 화면은 그대로 볼 수 있게) */
  if (!await window.VaultCore.loadKey('/').catch(() => null)) {
    box.innerHTML = `<button class="cv-fab" type="button" aria-label="비밀번호로 열기">${S(I.lock)}</button>`; X.drawn = () => { theme(); place(); };
    if (V.tp) V.tp.then(m => m && m.say('잠금을 풀면 이어서 올려요', .1)); else await new Promise(ok => box.firstChild.onclick = ok);   // 티팟 백업이면 바로 비밀번호 화면
  }
  await js('vault.js?v=8'); await window.vault.ready;
  if (!window.vault.unlocked()) { box.remove(); if (V.tp) V.tp.then(m => m && m.no('잠금이 안 풀려서 못 올렸어요', { b: '새로고침', f: () => location.reload() })); return; }
  const UR = KB('act', 'undo', K.IC_UNDO, '', ' aria-label="되돌리기"') + KB('act', 'redo', K.IC_REDO, '', ' aria-label="다시하기"');
  box.innerHTML = K.penHtml([], { names, hint: '글을 드래그하면 글자 서식이 나와요 · 다 하면 ✓', more: KB('act', 'copy', K.KSVG.copy, '', ' aria-label="복사"') })
    + `<div class="cv-sb" id="lva-mv" hidden><div class="cv-sbr">${K.G(`<span></span>${KB('t', 'off', '그만', 'tx')}${KB('t', 'go', '옮기기', 'mi tx')}`)}</div></div><div class="cv-sb" id="lva-ed" hidden><div class="cv-sbr">${K.G(UR)}${K.G(`<span></span>${KB('e', 'all', '전체', 'tx')}${KB('e', 'mv', '옮기기', 'mi tx')}`)}${K.G(KB('e', 'del', K.KSVG.trash, 'del', ' aria-label="삭제"'))}</div></div>`;
  const id = k => box.querySelector('#' + k), FAB = id('cv-fab'), FABX = id('cv-fabx'), MENU = id('cv-menu'), POP = id('cv-pop'), SB = id('cv-sb'), BAR = id('lva-ed'), MVB = id('lva-mv'); FAB.hidden = false;
  const bars = [POP, SB, BAR, MVB]; bars.forEach(K.glassBar); const fit = () => { const b = bars.find(x => !x.hidden); box.style.setProperty('--cv-sbh', (b ? b.offsetHeight : 0) + 'px'); box.classList.toggle('lva-bar', !!b); };
  bars.forEach(b => { new ResizeObserver(fit).observe(b); new MutationObserver(fit).observe(b, { attributes: true, attributeFilter: ['hidden'] }); ['pointerdown', 'mousedown'].forEach(n => b.addEventListener(n, e => { if (e.target.closest('button')) e.preventDefault(); })); });
  document.addEventListener('sc-hide', e => box.classList.toggle('cv-sdown', e.detail.off && !box.classList.contains('lva-bar')));

  /* ---------- 데이터 ---------- */
  const repo = window.ghdb.repo(), HERE = repo.base, FRESH = {}, TK = 'lva_touch';
  let PUB = { posts: cl(D.posts), gal: cl(D.gal), cats: cl(D.cats), modes: cl(D.modes) }, SEC = { posts: [], gal: [], im: {} }, HL = {}, KEYS = null, ready = false;
  const say = e => K.ask({ msg: (e && e.message) || String(e), no: '닫기', ok: '확인' });
  const place1 = (list, r) => {   // 새 글 · 되살린 것 · 비공개 글이 들어갈 자리: 원래 다음 글(nx) 앞 → 없으면 같은 모드에서 날짜 순
    const same = x => (x.m || '') === (r.m || ''); let i = r.nx ? list.findIndex(x => (x.id || x.i + '|' + x.c) === r.nx) : -1;
    if (i < 0) i = r.d ? list.findIndex(x => same(x) && x.d && x.d <= r.d) : list.findIndex(x => same(x) && x.c === r.c);
    if (i < 0) { for (let k = list.length - 1; k >= 0; k--) if (same(list[k])) { i = k + 1; break; } if (i < 0) i = list.length; }
    list.splice(i, 0, r);
  };
  let pubT = 0, CFG = null, TL = null;   // 티팟 백업: 채팅방 · 날짜 표(data/luvlog/tp.json) · 목록 화면(tp-list.js)
  const merge = () => {
    const put = (l, s) => { const out = l.slice(); (s || []).slice().reverse().forEach(r => place1(out, Object.assign({}, r, { k: 1 }))); return out; };
    D.posts = put(PUB.posts, SEC.posts); D.gal = put(PUB.gal, SEC.gal); D.cats = PUB.cats; D.modes = PUB.modes; if (TL) TL.mark(CFG, D.posts, isBk);
  };
  const show = () => { merge(); V.skin(); V.redo(); };
  const touched = () => { try { const o = JSON.parse(ls.get(TK) || '{}'), n = Date.now(); Object.keys(o).forEach(k => { if (n - o[k] > 9e5) delete o[k]; }); return o; } catch (e) { return {}; } };
  const touch = id => { const o = touched(); o[L.key + ':' + id] = Date.now(); ls.set(TK, JSON.stringify(o)); };
  // 화면 먼저 → 저장은 뒤에서 · fn(문서) 는 공개 · 비공개 목록에 똑같이 돌림 (여러 번 돌아도 같은 결과여야 함)
  function plan(fn, json, must) {
    [[PUB, PB], [SEC, SJ]].forEach(([doc, path]) => { const a = JSON.stringify(doc); fn(doc, path === SJ); if (JSON.stringify(doc) !== a || must && doc === PUB) json[path] = { fallback: path === SJ ? { posts: [], gal: [], im: {} } : null, mutate: cur => { fn(cur, path === SJ); return cur; } }; });
    return json;
  }
  const commit = (label, files, json, text, wait) => {
    files = files || {}; json = json || {}; const add = {}; Object.keys(files).forEach(f => { const h = (/\/img\/(\w+)\.webp$/.exec(f) || [])[1]; if (files[f] && h && SUM.s[h]) add[SUM.s[h]] = h; });
    if (Object.keys(add).length) { const w = json[SJ]; SEC.ph = Object.assign(SEC.ph || {}, add); json[SJ] = { fallback: { posts: [], gal: [], im: {} }, mutate: d => { d = w ? w.mutate(d) : d; d.ph = Object.assign(d.ph || {}, add); return d; } }; }   // 새 사진의 지문 → 이름 (sameAs)
    return repo.commit(label, files, json, wait, text || {});
  };

  /* ---------- 비공개: 풀기 ---------- */
  const un64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const KP = repo.readJSON(KJ, null).then(k => { if (k && !KEYS) KEYS = k; }); KP.catch(() => { });   // 여는 열쇠 (봉투 사진은 이게 와야 열림)
  const AES = {}, aes = kid => AES[kid] || (AES[kid] = crypto.subtle.importKey('raw', un64((KEYS.cks || {})[kid] || ''), 'AES-GCM', false, ['decrypt']));
  const openGcm = async (key, b) => new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.subarray(0, 12) }, key, b.subarray(12)));
  async function secret(path) {
    if (path.startsWith('data/')) { const b = await repo.fetchRaw(path); if (!b) throw Error('없는 파일이에요'); return window.vault.open(b); }
    let b; const r = await fetch('/' + path).catch(() => null); b = r && r.ok ? new Uint8Array(await r.arrayBuffer()) : await repo.fetchRaw(path); if (!b) throw Error('없는 파일이에요');
    await KP; return openGcm(await aes(path.split('/').pop().split('-')[0]), b);
  }
  const BLOB = {}, REV = {}, WAIT = {}; let busy = 0; const Q = [];
  const setBlob = (h, small, u) => { (BLOB[h] = BLOB[h] || [])[small ? 1 : 0] = u; REV[u] = h; };
  const mime = b => b[0] === 0xff ? 'image/jpeg' : b[0] === 0x89 ? 'image/png' : b[0] === 0x47 ? 'image/gif' : 'image/webp';
  function pump() { while (busy < 6 && Q.length) { busy++; Q.shift()().finally(() => { busy--; pump(); }); } }
  const pull = (h, small) => { const k = h + (small ? 't' : ''); return WAIT[k] || (WAIT[k] = new Promise((ok, no) => { Q.push(() => secret(SEC.im[h][small ? 1 : 0] || SEC.im[h][0]).then(b => { const u = URL.createObjectURL(new Blob([b], { type: mime(b) })); setBlob(h, small, u); swap(k, u); ok(u); }, e => { delete WAIT[k]; no(e); })); pump(); })); };
  const swap = (k, u) => { const go = d => d.querySelectorAll(`img[src="${PH + k}"]`).forEach(i => { i.src = u; }); go(document); document.querySelectorAll('#pv-body iframe').forEach(f => { try { go(f.contentDocument); } catch (e) {} }); };
  X.url = (h, small) => { const b = BLOB[h]; if (b) return b[small ? 1 : 0] || b[0] || b[1]; if (!SEC.im || !SEC.im[h]) return ''; pull(h, small).catch(e => console.warn('[luvlog]', e)); return PH + h + (small ? 't' : ''); };
  X.rev = s => REV[s] || (s.startsWith(PH) ? s.slice(PH.length).replace(/t$/, '') : '');
  X.pg = async b => { if (L.key !== 'javier' || !/class="pg"/.test(b)) return b; const R = await import('./tp-read.js?v=5'), c = CFG && Object.keys(CFG.imgs || {}).length ? CFG : await TP.mod().then(m => m.conf(TP)); return R.stFix(b, c); };   // 상태창 사진 칸의 키워드 → 그림 (볼 때만)
  X.body = async p => {
    if (FRESH[p.id]) return FRESH[p.id];
    if (p.k) { const o = JSON.parse(new TextDecoder().decode(await secret(p.f))); await Promise.all([...(o.b || '').matchAll(/url\(["']?IMG\/(\w+)\.webp/g)].map(m => SEC.im[m[1]] && pull(m[1]).catch(() => 0))); return FRESH[p.id] = o; }
    return touched()[L.key + ':' + p.id] ? FRESH[p.id] = await repo.readJSON(DIR + 'p/' + p.id + '.json', { b: '' }) : V.js('p/' + p.id + '.json');
  };
  /* 러브로그 비밀번호로 잠긴 글: 그 글에서 비밀번호를 넣어 열기 (비밀번호는 이 칸에만 · 저장 · 기록 안 함) */
  const LKMSG = '아직 잠긴 글이에요.\n글에서 비밀번호로 먼저 열어 주세요.', isBk = n => (D.cats.find(c => c.n === n) || {}).k === 'bk';
  X.locked = (p, box) => {
    const o = FRESH[p.id]; if (!o || !(o.lk || o.was)) return false; CUR = null;
    if (o.lk) {
      box.innerHTML = `<form class="lk-f">${S(I.lock)}<b>러브로그 비밀번호로 잠긴 글이에요</b><p>그때 이 글에 걸어 둔 비밀번호를 넣어 주세요.</p><div><input type="password" aria-label="비밀번호" placeholder="비밀번호" autocomplete="off" autocapitalize="off" spellcheck="false"><button>열기</button></div><p class="er" role="alert"></p></form>`;
      const f = box.firstChild, i = f.querySelector('input'), b = f.querySelector('button'), er = f.querySelector('.er');
      f.onsubmit = async e => { e.preventDefault(); const pw = i.value; if (!pw || b.disabled) return; b.disabled = true; b.textContent = '여는 중…'; er.textContent = '';
        try { const h = await openLk(o.lk, pw); i.value = ''; FRESH[p.id] = Object.assign({ b: clean(h, p.h), was: o }, o.mk ? { mk: o.mk } : {}); V.redo(); } catch (x) { b.disabled = false; b.textContent = '열기'; er.textContent = x && x.name === 'OperationError' ? '비밀번호가 달라요.' : '열지 못했어요.'; i.select(); } };
      return true;
    }
    const n = document.createElement('div'); n.className = 'lk-n'; n.innerHTML = '<span>비밀번호로 열었어요 · 새로고침하면 다시 잠겨요</span><button type="button">다음부터 바로 열기</button>'; box.before(n);
    n.querySelector('button').onclick = async () => { if (!await K.ask({ msg: '비밀번호 없이 열리게 둘까요?\n비공개는 그대로라 나만 볼 수 있어요.', ok: '바로 열기' })) return; K.later(async () => { await keepOpen(p); show(); }); };
    return false;
  };
  // 푼 글을 비공개 쪽(vault 로 잠김)에 다시 저장 · 러브로그 서버에 있던 사진은 받아지는 것만 같이 옮김
  async function keepOpen(p) {
    let b = FRESH[p.id].b; for (const u of new Set([...b.matchAll(/https:\/\/(?:firebasestorage\.googleapis\.com|[\w-]+\.supabase\.co)\/[^\s"'<>)]+/g)].map(m => m[0]))) { try { const r = await fetch(u.replace(/&amp;/g, '&'), { referrerPolicy: 'no-referrer' }); if (r.ok) b = b.split(u).join('IMG/' + await shrink(await r.blob()) + W); } catch (e) {} }
    await putPost(p, { t: p.t, s: p.s, c: p.c, d: p.d, g: p.g, img: p.th ? 'lv-' + p.th + W : '', chars: p.ch, html: true, soft: !p.h, src: b, hid: true });
  }
  /* ♥(백업) 글 보기 설정: 기본 = SJ 의 vw · 이 글만 = 그 줄의 vw (기본과 다른 칸만) · 잠긴 파일이라 어느 기기나 같이 */
  X.vw = () => SEC.vw; X.saveVw = async (id, o) => { const put = d => { if (o.base) d.vw = o.base; if (o.post) { const p = d.posts.find(x => x.id === id); if (p) { if (Object.keys(o.post).length) p.vw = o.post; else delete p.vw; } } return d; }; await commit('luvlog: 보기 설정', null, { [SJ]: { fallback: { posts: [], gal: [], im: {} }, mutate: put } }); put(SEC); const r = D.posts.find(x => x.id === id); if (r && o.post) { if (Object.keys(o.post).length) r.vw = o.post; else delete r.vw; } };
  X.sea = async s => { const m = SEC.posts.length ? await repo.readJSON(SS, {}).catch(() => ({})) : {}; return Object.assign({}, s, m); };
  // 방금 올려서 아직 사이트에 없는 사진 → 저장소 원본에서
  document.addEventListener('error', e => { const i = e.target; if (!i || i.tagName !== 'IMG' || i.dataset.raw) return; const m = (i.src || '').match(/\/img\/(\w+(?:\.t)?\.webp)$/); if (m) { i.dataset.raw = 1; i.src = repo.rawUrl(DIR + 'img/' + m[1]); } }, true);

  /* ---------- 글 화면: 형광펜 · 꾸미기 ---------- */
  let CUR = null, SEL = null, ST = null;   // CUR 지금 글 · SEL 고른 곳 · ST 꾸미는 중 { mk, hl, back, fwd }
  const hls = id => (HL[L.key] || {})[id] || [], repaint = () => { if (CUR && CUR.root.isConnected) paint(CUR.root, ST ? [...ST.mk, ...ST.hl] : [...CUR.mk, ...hls(CUR.p.id)], !V.LT()); };
  const sbMode = m => { SB.hidden = !m; SB.querySelectorAll('.cv-sbr').forEach(r => { r.hidden = r.dataset.for !== m; }); };
  X.posted = (p, root, doc, mk) => {
    CUR = { p, root, doc, mk: mk || [] }; ST = null; repaint(); let t = 0;
    doc.addEventListener('selectionchange', () => { clearTimeout(t); t = setTimeout(() => {
      if (!CUR || CUR.root !== root || !root.isConnected) return; const s = doc.getSelection(), r = s && s.rangeCount && !s.isCollapsed ? s.getRangeAt(0) : null;
      SEL = r && root.contains(r.commonAncestorContainer) ? grab(root, r) : null; if (ST) sbMode(SEL ? 'sel' : 'none'); else POP.hidden = !SEL;
    }, 200); });
    root.addEventListener('click', async e => { const m = e.target.closest && e.target.closest('[data-lvm]'); if (ST || !m || !doc.getSelection().isCollapsed || !hls(p.id).some(x => isHl(x.k) && x.id === m.dataset.lvm)) return; e.preventDefault(); e.stopPropagation(); if (await K.ask('이 형광펜을 지울까요?')) save1(p, null, l => l.filter(x => x.id !== m.dataset.lvm)); }, true);
  };
  // 저장: 꾸미기 = p/<id>.json mk (모두 보임) · 형광펜 = hl.json (나만) · 비공개 글은 둘 다 hl.json
  function save1(p, mk, hl) {
    if (p.k && mk) { const a = hl, b = mk; hl = l => { const m = b(l.filter(x => !isHl(x.k))), h = a ? a(l.filter(x => isHl(x.k))) : l.filter(x => isHl(x.k)); return [...m, ...h]; }; mk = null; }
    const json = {}, run = o => { const a = o[L.key] = o[L.key] || {}; a[p.id] = hl(a[p.id] || []); if (!a[p.id].length) delete a[p.id]; return o; };
    if (hl) { run(HL); json[HJ] = { fallback: {}, mutate: run }; }
    if (mk) { const now = mk(CUR && CUR.p.id === p.id ? CUR.mk : []); if (CUR && CUR.p.id === p.id) CUR.mk = now; if (FRESH[p.id]) FRESH[p.id].mk = now; touch(p.id); json[DIR + 'p/' + p.id + '.json'] = { fallback: {}, mutate: o => { o.mk = mk(o.mk || []); if (!o.mk.length) delete o.mk; return o; } }; }
    repaint(); sheet && drawSheet(); if (Object.keys(json).length) K.later(() => commit(mk ? 'luvlog: 꾸미기' : 'luvlog: 형광펜', null, json));
  }
  const unsel = () => { try { CUR.doc.getSelection().removeAllRanges(); } catch (x) {} SEL = null; POP.hidden = true; if (ST) sbMode('none'); };
  // 드래그 바: 바로 저장
  POP.addEventListener('click', e => {
    const b = e.target.closest('[data-act]'); if (!b) return; const k = { pm: 'm', pp: 'p', fb: 'b', fi: 'i', fu: 'u', fs: 's', erase: 'del', pundo: 'undo', predo: 'redo' }[b.dataset.act] || b.dataset.act;
    if (k === 'undo') return U.undo(); if (k === 'redo') return U.redo(); if (!SEL || !CUR) return; const s = SEL, p = CUR.p;
    if (k === 'copy') navigator.clipboard.writeText(s.t);
    else if (k === 'del') { const own = l => l.some(x => wipe([x], s).length === 0); save1(p, own(p.k ? hls(p.id) : CUR.mk) ? l => wipe(l, s) : null, own(hls(p.id)) ? l => wipe(l, s) : null); }
    else { const one = put([], s, k)[0], fn = l => { const x = put(l, s, k), i = x.findIndex(m => m.k === k && m.n === s.n && m.t === s.t && !l.includes(m)); if (i > -1) x[i] = one; return x; }; if (isHl(k)) save1(p, null, fn); else save1(p, fn, null); }
    unsel();
  });
  // 꾸미기: ✓ 로 한꺼번에 저장 · ✕ 버리기 (되돌리기 · 다시는 꾸미는 동안 것만)
  function startStyle() { if (!CUR) return; const l = hls(CUR.p.id); ST = { mk: [...(CUR.p.k ? l.filter(x => !isHl(x.k)) : CUR.mk)], hl: l.filter(x => isHl(x.k)), back: [], fwd: [] }; ST.was = JSON.stringify([ST.mk, ST.hl]); POP.hidden = true; on(true); sbMode('none'); }
  async function endStyle(keep) {
    if (!ST) return; const s = ST, dirty = JSON.stringify([s.mk, s.hl]) !== s.was; if (!keep && dirty && !await K.ask('꾸민 것을 버릴까요?')) return;
    ST = null; on(false); sbMode(''); if (!keep || !dirty) return repaint(); const [m0, h0] = JSON.parse(s.was), same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
    save1(CUR.p, same(m0, s.mk) ? null : () => s.mk, same(h0, s.hl) ? null : () => s.hl);
  }
  const on = v => { FAB.classList.toggle('on', v); FABX.hidden = !v || ED.on; };
  function op(k, v) {
    if (!ST) return; const snap = () => [ST.mk, ST.hl], set = x => { [ST.mk, ST.hl] = x; repaint(); };
    if (k === 'undo' || k === 'redo') { const [a, b] = k === 'undo' ? [ST.back, ST.fwd] : [ST.fwd, ST.back]; if (a.length) { b.push(snap()); set(a.pop()); } return; }
    if (!SEL) return; ST.back.push(snap()); ST.fwd = [];
    if (k === 'clear') set([wipe(ST.mk, SEL), wipe(ST.hl, SEL)]); else { const c = k === 'fg' || k === 'bg' ? k + ':' + v : k; set(isHl(c) ? [ST.mk, put(ST.hl, SEL, c)] : [put(ST.mk, SEL, c), ST.hl]); }
  }
  SB.addEventListener('click', e => { const b = e.target.closest('button[data-s]'); if (b) op(b.dataset.s); }); SB.addEventListener('change', e => { if (e.target.dataset.s) op(e.target.dataset.s, e.target.value); });
  // 그 형광펜 자리로 (글이 열릴 때까지 6초 기다림)
  function goMark(h) { const t0 = Date.now(); (function f() { const m = CUR && CUR.p.id === h.p && CUR.root.isConnected && CUR.root.querySelector(`[data-lvm="${h.id}"]`); if (!m) { if (Date.now() - t0 < 6000) setTimeout(f, 150); return; } const fr = CUR.doc !== document ? $('#pv-body iframe') : null; if (fr) scrollTo({ top: fr.getBoundingClientRect().top + scrollY + m.getBoundingClientRect().top - innerHeight / 2, behavior: 'smooth' }); else { m.scrollIntoView({ block: 'center', behavior: 'smooth' }); m.classList.add('lva-flash'); } })(); }
  // 형광펜 모음
  let sheet = null, hf = '', hrow = null;
  const allHl = () => Object.entries(HL[L.key] || {}).flatMap(([id, l]) => D.posts.some(p => p.id === id) ? l.filter(m => isHl(m.k)).map(m => ({ id: m.id, c: m.k.slice(2), text: m.t, vis: m.t, at: m.at, p: id })) : []);
  const drawSheet = () => { sheet.querySelector('.emb-shc').innerHTML = K.hlBox({ names, all: allHl(), f: hf, open: true, rowOpen: hrow, go: '그 글로', empty: '글에서 드래그 → ' + (names || ['민트', '핑크']).join('/'), sub: h => { const p = D.posts.find(x => x.id === h.p); return esc(p.t) + ' · ' + esc(p.d); } }); };
  function hlSheet() {
    if (sheet) { sheet.remove(); sheet = null; return; }
    sheet = document.createElement('div'); sheet.className = 'emb-sheet'; sheet.innerHTML = `<div class="emb-sh" role="dialog" aria-label="형광펜 모음"><header><b>형광펜 모음</b><button type="button" class="emb-shx" aria-label="닫기">${S(I.x)}</button></header><div class="cv emb-shc"></div></div>`; document.body.append(sheet); drawSheet();
    sheet.addEventListener('click', e => {
      if (e.target === sheet || e.target.closest('.emb-shx')) return hlSheet(); const r = K.rowTap(sheet, e); if (r) { hrow = r.on ? r.id : null; return; }
      const b = e.target.closest('[data-act]'); if (!b) return; e.preventDefault(); const a = b.dataset.act, h = allHl().find(x => x.id === b.dataset.v);
      if (a === 'hlf') { hf = b.dataset.v; return drawSheet(); } if (!h) return;
      const hp = { id: h.p }; if (a === 'hl-swap') save1(hp, null, l => l.map(m => m.id === h.id ? Object.assign({}, m, { k: h.c === 'm' ? 'hlp' : 'hlm' }) : m)); if (a === 'hl-del') save1(hp, null, l => l.filter(m => m.id !== h.id));
      if (a === 'hl-go') { hlSheet(); location.hash = h.p; goMark(h); }
    });
  }

  /* ---------- 목록 수정 ---------- */
  const ED = { on: false, sel: new Set() }, keyOf = e => e.dataset.id ? 'p:' + e.dataset.id : 'g:' + e.dataset.g + '|' + e.dataset.gc, items = () => [...document.querySelectorAll('#main [data-id], #view .gal [data-g]')];
  const gk = g => 'g:' + g.i + '|' + g.c;
  function paintEd() {
    H.classList.toggle('lva-ed', ED.on); BAR.hidden = !ED.on; if (!ST) on(ED.on);
    const it = items(), n = ED.sel.size; it.forEach(e => e.classList.toggle('lva-on', ED.on && ED.sel.has(keyOf(e))));
    BAR.querySelector('.cv-g > span').textContent = n ? n + '개' : '꾹 눌러 고르기'; BAR.querySelector('[data-e=all]').textContent = n && n >= it.length ? '해제' : '전체'; BAR.querySelectorAll('[data-e=mv],[data-e=del]').forEach(b => { b.disabled = !n; });
  }
  const edit = v => { ED.on = v; ED.sel.clear(); paintEd(); };
  const pick = (e, on) => { const k = keyOf(e); (on == null ? !ED.sel.has(k) : on) ? ED.sel.add(k) : ED.sel.delete(k); paintEd(); };
  let lp = 0, held = null, x0 = 0, y0 = 0;
  const offLp = () => { clearTimeout(lp); lp = 0; document.querySelectorAll('.lva-dn').forEach(e => e.classList.remove('lva-dn')); };
  document.addEventListener('pointerdown', e => { held = null; if (!ED.on || e.button) return; const t = e.target.closest('#main [data-id], #view .gal [data-g]'); if (!t) return; x0 = e.clientX; y0 = e.clientY; lp = setTimeout(() => { held = t; t.classList.add('lva-dn'); setTimeout(() => t.classList.remove('lva-dn'), 160); navigator.vibrate && navigator.vibrate(8); pick(t); }, 380); }, true);
  document.addEventListener('pointermove', e => { if (lp && Math.hypot(e.clientX - x0, e.clientY - y0) > 9) offLp(); }, true);
  ['pointerup', 'pointercancel'].forEach(n => document.addEventListener(n, () => { clearTimeout(lp); lp = 0; }, true)); addEventListener('scroll', () => { if (lp) offLp(); }, { passive: true });
  document.addEventListener('contextmenu', e => { if (ED.on && e.target.closest('#view')) e.preventDefault(); }, true);
  document.addEventListener('click', e => { if (!ED.on) return; const t = e.target.closest('#main [data-id], #view .gal [data-g]'); if (!t) return; e.preventDefault(); e.stopPropagation(); if (held === t) { held = null; return; } pick(t); }, true);
  BAR.addEventListener('click', e => {
    const u = e.target.closest('[data-act]'); if (u) return u.dataset.act === 'undo' ? U.undo() : U.redo();
    const b = e.target.closest('[data-e]'); if (!b) return; const a = b.dataset.e;
    if (a === 'all') { const on = ED.sel.size < items().length; items().forEach(x => on ? ED.sel.add(keyOf(x)) : ED.sel.delete(keyOf(x))); paintEd(); }
    if (a === 'mv') move([...ED.sel]); if (a === 'del') remove([...ED.sel]);
  });
  const modeName = m => (Object.values(D.modes).find(x => (x.set || '') === (m || '') && x.name) || {}).name || D.name;
  async function move(ks) {
    { const l = ks.map(k => D.posts.find(p => 'p:' + p.id === k)); if (TL && l.length && l.every(p => p && p.td && p.bg != null)) { const v = await K.ask({ title: `${ks.length}개 옮기기`, choices: [['in', V.up(l[0].c) + ' 안에서 (MAIN · OOC · AU)'], ['out', '다른 카테고리로']] }); if (v == null) return; if (v === 'in') { const ids = l.map(p => p.id); if (await TL.moveDays(TP, ids)) edit(false); return; } } }
    const g = ks.every(k => k[0] === 'g'), p = ks.every(k => k[0] === 'p'); if (!g && !p) return;
    const sets = [...new Set(D.cats.map(c => c.m || ''))], up = c => (D.cats.find(x => (x.of || []).includes(c.n)) || {}).n;
    const cs = D.cats.filter(c => (c.k === 'gal') === g && !c.x), ch = cs.map((c, i) => [String(i), (sets.length > 1 ? modeName(c.m) + ' · ' : '') + (up(c) ? up(c) + ' › ' : '') + c.n]); ch.push(['+', '+ 새 카테고리']);
    let v = await K.ask({ title: `${ks.length}개 옮기기`, choices: ch }), to, nc = null; if (v == null) return;
    if (v === '+') { const r = await K.ask({ title: '새 카테고리', fields: [{ label: '이름', value: '' }], ok: '만들고 옮기기' }), n = r && r[0].trim(); if (!n) return; if (D.cats.some(c => c.n === n)) return say('같은 이름이 이미 있어요'); to = nc = { n, k: g ? 'gal' : 'list' }; if (V.M.set) nc.m = V.M.set; } else to = cs[+v];
    if (to.k === 'bk') {   // 비밀 카테고리로: 공개 글은 본문 · 사진째 잠가서
      const l = D.posts.filter(x => !x.k && ks.includes('p:' + x.id)); if (l.length && !await K.ask({ msg: `공개 글 ${l.length}개가 비공개로 바뀌어요.\n비밀 카테고리는 나만 볼 수 있어요.`, ok: '옮기기' })) return;
      if (l.length) { ED.sel.clear(); paintEd(); await K.later(async () => { for (const x of l) await redo1(x, true, to.n); show(); }); ks = ks.filter(k => !l.some(x => k === 'p:' + x.id)); if (!ks.length) return; }
    }
    const S2 = new Set(ks), fix = x => { x.c = to.n; if (to.m) x.m = to.m; else delete x.m; };
    const json = plan((d, sec) => { if (nc && !sec && !d.cats.some(c => c.n === nc.n)) d.cats.push(cl(nc)); d.posts.forEach(x => { if (S2.has('p:' + x.id)) fix(x); }); const have = new Set(d.gal.map(gk)); d.gal = d.gal.filter(x => { if (!S2.has(gk(x)) || x.c === to.n) return true; if (have.has('g:' + x.i + '|' + to.n)) return false; fix(x); return true; }); }, {});
    ED.sel.clear(); show(); if (Object.keys(json).length) K.later(() => commit(`luvlog: ${ks.length}개 옮김`, null, json));
  }
  let USE = null; const uses = async () => USE || (USE = await repo.readJSON(PU, {}).catch(() => ({})));
  async function remove(ks, sure) {
    const kid = D.posts.filter(p => p.up && ks.includes('p:' + p.up) && !ks.includes('p:' + p.id)).map(p => 'p:' + p.id); ks = [...ks, ...kid];
    const S2 = new Set(ks), ps = D.posts.filter(p => S2.has('p:' + p.id)), gs = D.gal.filter(g => S2.has(gk(g)));
    if (!sure && !await K.ask({ msg: `${ks.length}개 지울까요?${kid.length ? `\n이어 쓴 글 ${kid.length}개도 같이 지워져요.` : ''}\n휴지통에 30일 있어요.`, ok: '삭제', danger: true })) return false;
    const nxt = (l, x, id) => { const n = l[l.indexOf(x) + 1]; return n ? id(n) : ''; }, nxp = new Map(ps.map(p => [p.id, nxt(D.posts, p, x => x.id)])), nxg = new Map(gs.map(g => [gk(g), nxt(D.gal, g, x => x.i + '|' + x.c)]));
    const bodies = new Map(), im = cl(SEC.im), rows = new Map([...PUB.posts, ...SEC.posts].map(p => [p.id, cl(p)])), modes = JSON.stringify(D.modes), get = ps.map(p => p.k ? null : X.body(p).then(b => bodies.set(p.id, b)));
    const json = plan(d => { d.posts = d.posts.filter(x => !S2.has('p:' + x.id)); d.gal = d.gal.filter(x => !S2.has(gk(x))); }, {}), left = JSON.stringify([PUB.gal, SEC.gal, PUB.posts.map(p => p.th), SEC.posts.map(p => [p.th, p.im]), SEC.keep]);
    ED.sel.clear(); show();
    K.later(async () => {
      await Promise.all(get); const u = Object.assign({}, await uses()), files = {}; ps.forEach(p => delete u[p.id]); const rest = JSON.stringify(u), alone = h => h && !left.includes(h) && !rest.includes(h) && !modes.includes(h), paths = h => im[h] ? im[h] : [DIR + 'img/' + h + W, DIR + 'img/' + h + T];
      const old = await uses(), tr = [...ps.map(p => { const r = rows.get(p.id), b = bodies.get(p.id), hs = [...new Set([p.th, ...(old[p.id] || r.im || [])])].filter(alone); if (!p.k) files[DIR + 'p/' + p.id + '.json'] = null; return { kind: '러브로그 글', title: p.t, text: p.x, path: p.k ? SJ : PB, key: 'posts', item: Object.assign({}, r, b ? { b: b.b, w: b.w, mk: b.mk } : {}, { nx: nxp.get(p.id) }), files: [...(p.k ? [p.f] : []), ...hs.flatMap(paths)] }; }),
        ...gs.map(g => { const r = cl(g); delete r.k; return { kind: '러브로그 사진', title: g.t || g.c, text: '', path: g.k ? SJ : PB, key: 'gal', item: Object.assign(r, { nx: nxg.get(gk(g)) }), files: alone(g.i) ? paths(g.i) : [] }; })];
      const pub = ps.filter(p => !p.k).map(p => p.id), drop = o => { ps.forEach(p => delete o[p.id]); return o; };
      if (pub.length) { json[PS] = { fallback: {}, mutate: drop }; json[PU] = { fallback: {}, mutate: drop }; } if (ps.some(p => p.k)) json[SS] = { fallback: {}, mutate: drop };
      Object.assign(json, part(tr)); await commit(`luvlog: ${ks.length}개 지움`, files, json); USE = u; ps.forEach(p => delete FRESH[p.id]);
    });
    return true;
  }

  /* ---------- 글쓰기 (bang write.js 화면 그대로 · 저장만 여기로) ---------- */
  const NEW = {};   // 방금 고른 사진: 이름 → [원본, 작은 것] (메타데이터 없이 새로 그린 것)
  // 같은 사진이면 예전 이름(주소) 그대로: SUM 이번에 고른 것(파일 지문 ↔ 이름) → SEC.ph 지문 표(잠김) → 표에 없으면 올려 둔 것과 내용 견주기 · 지금 어디선가 쓰고 있는 것만 (휴지통에 있는 건 30일 뒤 지워져서 새로 올림)
  const SUM = { h: {}, s: {} }, inUse = async h => JSON.stringify([PUB.gal, SEC.gal, PUB.modes, PUB.posts.map(p => [p.th, p.ph]), SEC.posts.map(p => [p.th, p.ph, p.im]), SEC.keep, await uses()]).includes(h);
  async function sameAs(sum, big) {
    for (const h of [SUM.h[sum], (SEC.ph || {})[sum]]) if (h && (NEW[h] || await inUse(h))) return h;
    for (const d of [DIR + 'img', SD + 'img']) { const r = await repo.findSame(d, big); if (!r) continue; const h = Object.keys(SEC.im || {}).find(k => SEC.im[k][0] === r.path) || r.path.split('/').pop().split('.')[0]; if (await inUse(h)) return h; }
    return '';
  }
  async function shrink(file) {
    const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' }), out = [];
    for (const [mw, mh, q] of [[1800, 2600, .88], [720, 1080, .82]]) {
      const k = Math.min(1, mw / bmp.width, mh / bmp.height), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(bmp.width * k)); c.height = Math.max(1, Math.round(bmp.height * k)); const g = c.getContext('2d'); g.drawImage(bmp, 0, 0, c.width, c.height);
      const blob = (t, q) => new Promise(ok => c.toBlob(ok, t, q)); let b = await blob('image/webp', q);
      if (b.type !== 'image/webp') { const px = g.getImageData(0, 0, c.width, c.height).data; let al = false; for (let i = 3; i < px.length; i += 4) if (px[i] < 255) { al = true; break; } b = await blob(al ? 'image/png' : 'image/jpeg', .9); }   // 사파리는 webp 를 못 만듦 (이름은 .webp 여도 브라우저가 알아봄)
      out.push(new Uint8Array(await b.arrayBuffer()));
    }
    bmp.close && bmp.close(); const sum = await Promise.resolve().then(() => window.ghdb.fileSum(file)).catch(() => ''), old = await sameAs(sum, out[0]).catch(e => (console.warn('[luvlog] 같은 사진 찾기', e), '')), h = old || rnd(7);
    if (!old) NEW[h] = out; if (sum) { SUM.h[sum] = h; SUM.s[h] = sum; } if (!BLOB[h]) out.forEach((b, i) => setBlob(h, i, URL.createObjectURL(new Blob([b], { type: mime(b) })))); return h;
  }
  // 사진 올리기 준비 → files 에 넣음 · 비공개면 잠가서 · 비공개였던 사진이 공개 글로 가면 풀어서
  async function sendPics(hs, hid, files, im, wait) {
    for (const h of hs) {
      const was = SEC.im[h]; if (!NEW[h] && (!was || hid)) continue;
      const bs = NEW[h] || await Promise.all(was.map(secret)), ps = hid ? [SD + 'img/' + h + W, SD + 'img/' + h + T] : [DIR + 'img/' + h + W, DIR + 'img/' + h + T];
      for (let i = 0; i < 2; i++) files[ps[i]] = await repo.putBlob(bs[i] || bs[0], wait, ps[i]); if (hid) im[h] = ps;
    }
  }
  const toHtml = (src, chars) => { const r = window.bangText.render(src, { chars: chars || {} }); return '<div class="tx">' + r.html.replace(/<div class="tx-html" data-b="(\d+)"><\/div>/g, (m, i) => '<div class="tx-html">' + r.blocks[i] + '</div>').replace(/data-src="/g, 'loading="lazy" src="').replace(/data-bg="([^"]*)"/g, (m, u) => `style="background-image:url('${u}')"`) + '</div>'; };
  // 하비에르: 이름 | "대사" 글은 저절로 변환 (규칙 = tp-read.js auto · 인물 색 · 이미지 키워드 = 티팟 백업 설정) · 그 밖의 글은 글 기호 그대로
  let CV = null; const conv = async s => { if (L.key !== 'javier') return null; const R = await import('./tp-read.js?v=5'); if (!R.isTp(s)) return null; const c = await (CV || (CV = TP.mod().then(m => m.conf(TP)))).catch(e => { CV = null; throw e; }); return clean(R.auto(s, c)); };
  const bodyHtml = async (s, chars) => await conv(s) || toHtml(s, chars), noCard = b => { const d = new DOMParser().parseFromString(b, 'text/html'); d.querySelectorAll('.html-block,.tp-im').forEach(e => e.remove()); return d.body.innerHTML; };   // noCard = 목록 앞글엔 상태창 · 그림 글자 빼기
  const ref = b => b.replace(/data\/images\/lv-(\w+)\.webp/g, 'IMG/$1.webp'), real = b => b.replace(/IMG\/(\w+)\.webp/g, (m, h) => X.url(h) || V.at('img/' + h + W));
  async function putPost(old, o, wait) {   // o = { t, s, c, d, g, img, chars, html, src, hid, nc(새 카테고리) · soft(메모 · 스레드: 글 틀 없이) · pin · ns · tp · at(시간 지정) · 스레드 tx · ph · r · tm · up · on(화면 바꿀 때 부름) }
    if ('at' in o) { if (o.at && new Date(o.at) > Date.now()) o.hid = true; else o.at = ''; }
    const cat = o.nc || D.cats.find(c => c.n === o.c) || {}; if (cat.k === 'bk') { o.hid = true; o.at = ''; }   // 비밀 카테고리는 늘 비공개
    const src = sane(ref(o.src)), b = o.html ? src : (CV = null, ref(await bodyHtml(o.src, o.chars)).replace(/<p class="tp-im"[^>]*>\{\{img::([^<]*)\}\}<\/p>/g, (m, k) => (o.miss && o.miss.add(k), ''))), ims = picsIn(b), was = old ? await X.body(old).catch(() => ({})) : {}; if (was.lk) throw Error(LKMSG);
    let id = old && old.id; if (!id) { const pre = (cat.m === 'h' ? 'au' : '') + o.d.replace(/\./g, '').slice(2) + '-'; let n = 1; while (D.posts.some(p => p.id === pre + n)) n++; id = pre + n; if (await repo.readJSON(DIR + 'p/' + id + '.json', null).catch(() => null)) id = pre + rnd(2); }
    const th = (o.img.match(/lv-(\w+)\.webp/) || [])[1] || ims[0] || '', body = { b }; if (!o.html) body.w = o.src; if (was.mk) body.mk = was.mk;
    const row = Object.assign({}, old ? cl((old.k ? SEC : PUB).posts.find(p => p.id === id)) : {}, { id, t: o.t, c: cat.n, d: o.d, g: o.g, s: o.s, h: o.html && !o.soft ? (old && !old.w ? old.h : 1) : 0, x: excerpt(o.html ? b : noCard(b), cat.k === 'memo' ? 600 : 420), th });
    ['pin', 'ns', 'tp', 'at', 'r', 'tm', 'up'].forEach(k => { if (k in o) { if (o[k]) row[k] = o[k] === true ? 1 : o[k]; else delete row[k]; } });
    if (cat.k === 'th') { const e = new DOMParser().parseFromString(b, 'text/html').body; e.querySelectorAll('img,style,script').forEach(x => x.remove()); e.querySelectorAll('p').forEach(x => { if (!x.textContent.trim()) x.remove(); }); row.tx = o.tx != null ? ref(o.tx) : e.innerHTML; row.ph = ims.slice(0, 12); if (!row.tm) { const n = new Date(); row.tm = String(n.getHours()).padStart(2, '0') + ':' + String(n.getMinutes()).padStart(2, '0'); } } else ['tx', 'ph', 'r', 'up'].forEach(k => delete row[k]);
    if (cat.m) row.m = cat.m; else delete row.m; if (o.html) delete row.w; else row.w = 1; if (Object.keys(o.chars || {}).length) row.ch = o.chars; else delete row.ch;
    const files = {}, text = {}, im = {}, plain = strip(b).replace(/\s+/g, ' ').trim(), pf = DIR + 'p/' + id + '.json', hs = [...new Set([th, ...ims].filter(Boolean))]; await sendPics(hs, o.hid, files, im, wait);
    if (o.hid && old && !old.k) {   // 공개 글을 비공개로: 이 글만 쓰던 공개 사진도 잠가서 옮김 (다른 공개 글 · 사진첩 · 꾸밈에서 쓰면 그대로)
      const u = Object.assign({}, await uses()); delete u[id]; const rest = JSON.stringify([u, PUB.gal, PUB.modes, PUB.posts.filter(x => x.id !== id).map(x => [x.th, x.ph])]);
      for (const h of hs) { if (NEW[h] || SEC.im[h] || rest.includes(h)) continue; const pub = [DIR + 'img/' + h + W, DIR + 'img/' + h + T], bs = await Promise.all(pub.map(f => repo.fetchRaw(f))); if (!bs[0]) continue; const ps = secPics(h); for (let i = 0; i < 2; i++) { files[ps[i]] = await repo.putBlob(bs[i] || bs[0], wait, ps[i]); files[pub[i]] = null; } im[h] = ps; }
    }
    if (o.hid) { const f = old && old.k && old.f.startsWith('data/') ? old.f : SD + 'p/' + rnd(8) + '.json'; if (old && old.k && old.f !== f) files[old.f] = null; if (old && !old.k) files[pf] = null; row.f = f; row.im = ims; text[f] = JSON.stringify(body); }
    else { if (old && old.k) files[old.f] = null; delete row.f; delete row.im; text[pf] = JSON.stringify(body); }
    const fn = (d, sec) => { if (o.nc && !sec && !d.cats.some(c => c.n === o.nc.n)) d.cats.push(cl(o.nc)); const i = d.posts.findIndex(p => p.id === id); if (sec !== !!o.hid) { if (i > -1) d.posts.splice(i, 1); return; } if (sec) d.im = Object.assign(d.im || {}, im); if (i > -1 && d.posts[i].d === row.d && (d.posts[i].m || '') === (row.m || '')) d.posts[i] = cl(row); else { if (i > -1) d.posts.splice(i, 1); place1(d.posts, cl(row)); } };
    const P0 = cl(PUB), S0 = cl(SEC), json = plan(fn, {}), set = (v, on) => m => { if (on) m[id] = v; else delete m[id]; return m; };
    json[PS] = { fallback: {}, mutate: set(plain, !o.hid) }; json[PU] = { fallback: {}, mutate: set(ims, !o.hid) }; if (o.hid || old && old.k) json[SS] = { fallback: {}, mutate: set(plain, o.hid) };
    const F0 = FRESH[id]; FRESH[id] = body; if (o.on) o.on();
    try { await commit(old ? 'luvlog: 글 고침' : 'luvlog: 새 글', files, json, text, wait); } catch (e) { PUB = P0; SEC = S0; if (F0) FRESH[id] = F0; else delete FRESH[id]; if (o.on) o.on(); throw e; }
    ims.concat(th).forEach(h => delete NEW[h]); USE = null; touch(id); return id;
  }
  { const v = document.querySelector('meta[name=viewport]'); if (v && !/maximum-scale/.test(v.content)) v.content += ',maximum-scale=1'; }   // 관리 기기만: 글 넣는 칸 누를 때 아이폰이 확대하지 않게
  let tx0 = null; const textJs = () => tx0 || (tx0 = js('text.js?v=3'));   // 본문 그리기만 (예약 공개 · 비공개/공개 바꾸기)
  let wr = null; const writer = () => wr || (wr = Promise.all([css('write.css?v=9'), textJs(), js('write.js?v=12')]));
  async function write(old) {
    await writer(); H.classList.add('lva-w'); let gone = '', nth = 0; CV = null;
    const im = h => h ? 'data/images/lv-' + h + W : '', today = () => { const d = new Date(), z = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`; };
    const db = { boards: D.cats.filter(c => c.k !== 'gal').map(c => ({ id: c.n, name: c.n })), posts: D.posts.map(p => ({ id: p.id, board: p.c, title: p.t, summary: p.s, date: p.d.replace(/\./g, '-'), tags: p.g, img: im(p.th), hidden: !!p.k && !p.at, pin: p.pin, at: p.at, ns: p.ns, tp: p.tp, chars: p.ch || {}, file: p.id + (p.w ? '.txt' : '.html') })) };
    const c = V.cat(V.up((D.posts.find(p => p.id === V.hash()) || {}).c || V.part(V.hash().replace(/^c=/, ''))[0])), first = c && c.k !== 'gal' ? c : D.cats.find(x => x.k !== 'gal' && V.mine(x) && !x.sub) || {};
    window.bangWrite.open(old ? old.id : null, {
      draft: 'luv_' + L.key + '_', thumbOpt: true, db: () => db, board: () => first.n, today, fail: say, number: () => {}, saved: () => {}, local: () => {},
      imgUrl: async p => { const h = (p.match(/lv-(\w+)\.webp/) || [])[1]; return h ? X.url(h, 1) || V.at('img/' + h + T) : p; },
      loadText: async () => { const o = await X.body(old); return o.w != null && old.w ? o.w : o.b; },
      mount: async (box, t, p) => { const k = ++nth, m = /^```\n([\s\S]*)\n```$/.exec(t), b = real(ref(m ? m[1] : await bodyHtml(t, p.chars).catch(e => (console.warn('[luvlog] 변환', e), toHtml(t, p.chars))))); if (k !== nth) return; if (!m) { box.innerHTML = `<div id="pv-body" style="border:0;margin:0;padding:0">${b}</div>`; return; } const f = document.createElement('iframe'); f.setAttribute('sandbox', 'allow-same-origin'); f.style.cssText = 'width:100%;border:0;min-height:300px'; f.srcdoc = `<meta charset="utf-8"><style>img{max-width:100%;height:auto}</style>${b}`; f.onload = () => { f.style.height = f.contentDocument.documentElement.scrollHeight + 'px'; }; box.replaceChildren(f); },
      live: L.key !== 'javier' ? null : async () => {   // 보면서 쓰기: 대사 색 · 상태창 카드도 발행한 모습으로 (write-live.js tp)
        const R = await import('./tp-read.js?v=5'), c = await TP.mod().then(m => m.conf(TP)), mob = new Map();
        return { names: (c.people || []).map(p => p.n), color: n => { const p = R.who(n, c); if (p) return p.c; if (!mob.has(n)) mob.set(n, R.PAL[mob.size % R.PAL.length]); return mob.get(n); }, card: async (s, w) => /^\s*```/.test(s) || !R.isTp(w + '\n' + s) ? null : real(clean(R.auto(s, c))) };
      },
      repo: () => ({ api: async () => [], putImage: async file => ({ path: im(await shrink(file)), sha: '' }), commit: async (msg, files, json, wait, text) => {
        const r = json['data/posts.json'].mutate(cl(db)), e = r.posts.find(p => old ? p.id === old.id : !db.posts.some(x => x.id === p.id)), nb = r.boards.find(b => !db.boards.some(x => x.id === b.id)), f = Object.keys(text)[0], nc = nb && nb.id === e.board ? Object.assign({ n: nb.name, k: 'list' }, V.M.set ? { m: V.M.set } : {}) : null;
        const miss = new Set(); gone = await putPost(old, { miss, t: old && old.au && e.title === old.t ? '' : e.title, s: e.summary || '', c: e.board, nc, d: e.date.replace(/-/g, '.'), g: e.tags || [], img: e.img || '', chars: e.chars || {}, html: /\.html$/.test(f), src: text[f].replace(/\s+$/, ''), hid: !!e.hidden, pin: !!e.pin, at: e.at || '', ns: !!e.ns, tp: e.tp }, wait); if (miss.size) say(`그림이 없는 키워드라 뺐어요: ${[...miss].join(', ')}\n글 목록 ✎ → 티팟 백업 설정에 그림을 넣고 글을 다시 발행하면 보여요.`); return { 'data/posts.json': r };
      } }),
      back: h => { H.classList.remove('lva-w'); if (h === '#' || !gone) return; merge(); V.skin(); if (V.hash() === gone) V.redo(); else location.hash = gone; }
    });
  }
  async function flip(p) {   // 공개 ↔ 비공개
    const hid = !p.k; if (!hid && isBk(p.c)) return say('비밀 카테고리 글은 공개할 수 없어요.\n다른 카테고리로 옮긴 다음에 공개해 주세요.'); if ((await X.body(p)).lk) return say(LKMSG); if (!await K.ask({ msg: hid ? '비공개로 바꿀까요?\n나만 볼 수 있어요.' : '공개할까요?\n누구나 볼 수 있어요.', ok: hid ? '비공개로' : '공개' })) return;
    K.later(() => redo1(p, hid).then(() => show()));
  }
  const redo1 = async (p, hid, c) => { if (p.w) await textJs(); const o = await X.body(p); return putPost(p, Object.assign({ t: p.t, s: p.s, c: c || p.c, d: p.d, g: p.g, img: p.th ? 'lv-' + p.th + W : '', chars: p.ch, html: !p.w, src: p.w ? o.w : o.b, hid, at: '' }, p.tx != null ? { tx: p.tx } : {})); };
  /* 시간 지정: 때가 된 글을 공개로 (이 화면이 열려 있거나 다음에 열 때) */
  let dueT = 0; async function due() {
    clearTimeout(dueT); const l = SEC.posts.filter(p => p.at), go = l.filter(p => new Date(p.at) <= Date.now()); for (const p of go) await redo1(D.posts.find(x => x.id === p.id), false); if (go.length) show();
    const nx = Math.min(...l.filter(p => !go.includes(p)).map(p => new Date(p.at) - Date.now())); if (nx < 2e9) dueT = setTimeout(() => K.later(due), nx + 1500);
  }
  /* 설정 창 · 메모 · 스레드가 쓰는 것 (settings.js) */
  let CH = Promise.resolve(); const line1 = job => { const r = CH.then(job); CH = r.catch(() => 0); return r; };   // 저장은 한 줄로 차례차례
  const A = { V, D, X, K, esc, ls, key: L.key, ask: o => K.ask(o), say, shrink, remove, body: p => X.body(p), modeName: m => modeName(m), ava: b => V.ava(b), th: h => X.url(h, 1) || V.at('img/' + h + T), img: h => X.url(h) || V.at('img/' + h + W), hash: s => V.hOf(s) || '',
    repaint: () => { V.skin(); V.redo(); },
    save: (label, fn, hs) => { const json = plan(fn, {}, true); show(); K.later(() => line1(async () => { const files = {}; if (hs) await sendPics(hs, false, files, {}); await commit(label, files, json); (hs || []).forEach(h => delete NEW[h]); })); },
    put: (old, o) => K.later(() => line1(() => putPost(old, Object.assign({ chars: {}, soft: true, img: o.th ? 'lv-' + o.th + W : '', on: show }, old && old.at ? { at: '' } : {}, o)))),
    moved: (a, b) => { if (V.hash() !== 'c=' + a) return; history.replaceState(null, '', b ? '#c=' + encodeURIComponent(b) : location.pathname); V.redo(); },
    pick: (many, fn) => { const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; i.multiple = many; i.onchange = () => { const f = [...i.files]; if (f.length) Promise.resolve(fn(f)).catch(say); }; i.click(); } };
  let SET = null, TH = null; const sets = () => SET || (SET = import('./settings.js?v=3'));
  // 메모 · 스레드로 쓸 수 있는 글인지 (꾸민 글 틀이 있으면 큰 글쓰기 화면으로)
  const plainB = b => { const d = new DOMParser().parseFromString(b, 'text/html').body; return ![...d.querySelectorAll('*')].some(n => !/^(P|BR|B|STRONG|I|EM|U|S|STRIKE|DEL|MARK|SPAN|A|DIV|BLOCKQUOTE|UL|OL|LI|HR|IMG)$/.test(n.tagName) || n.tagName !== 'SPAN' && n.tagName !== 'IMG' && [...n.style].some(k => !/^(text-align|color|background-color|font-weight|font-style|text-decoration.*)$/.test(k)) || n.className && !/^(tx|pgap|tx-\w+)$/.test(n.className)); };
  async function pen(old, c) {   // 글쓰기 · 고치기: 카테고리 종류에 맞는 창으로
    if (old && (await X.body(old)).lk) return say(LKMSG);
    const k = c && c.k; if (k === 'memo' || k === 'th') { if (!old || !old.h && plainB((await X.body(old)).b)) { const m = await sets(); if (k === 'memo') return m.memoPop(A, c, old); if (!old) return TH.focus(); return TH.edit(old, c); } } return write(old);
  }
  function upload(c) {
    const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; i.multiple = true;
    i.onchange = async () => {
      const fs = [...i.files]; if (!fs.length) return;
      K.later(async () => {
        let hs = []; for (const f of fs) hs.push(await shrink(f)); hs = [...new Set(hs)]; const base = c.x ? D.cats.find(x => x.k === 'gal' && V.mine(x) && !x.x) || c : c, rows = hs.map(h => Object.assign({ c: base.n, i: h, t: '' }, base.m ? { m: base.m } : {})), have = d => new Set(d.gal.map(gk)), H0 = have(D), dup = rows.filter(r => H0.has(gk(r))).length; if (dup === rows.length) return say(dup > 1 ? `${dup}장 다 이 갤러리에 이미 있어요.` : '이 갤러리에 이미 있는 사진이에요.');
        const json = plan((d, sec) => { if (sec) return; const s = have(d), a = d.gal.findIndex(g => g.c === base.n); d.gal.splice(a < 0 ? d.gal.length : a, 0, ...cl(rows.filter(r => !s.has(gk(r))))); }, {}); show();
        const files = {}; await sendPics(hs, false, files, {}); await commit(`luvlog: 사진 ${hs.length}장`, files, json); hs.forEach(h => delete NEW[h]);
      });
    };
    i.click();
  }

  /* 중복 지우기 = dups.js (갠홈 것은 읽기만 · 지우기는 위 remove) */
  const PIC = {}, pic = h => SEC.im && SEC.im[h] ? pull(h, true) : PIC[h] || (PIC[h] = (async () => { const u = V.at('img/' + h + T); let r = await fetch(u).catch(() => null); if (!r || !r.ok) r = await fetch(repo.rawUrl(DIR + 'img/' + h + T)); if (!r.ok) throw Error('404'); return URL.createObjectURL(await r.blob()); })().catch(e => { delete PIC[h]; throw e; }));
  async function dups() { const m = await import('./dups.js?v=5'); while (!ready) await new Promise(r => setTimeout(r, 200)); await m.open({ D, DIR, repo, gk, pic, strip, remove, sea: X.sea }); }

  /* 티팟 백업 = tp.js (받기 #tp · 인물 · 이미지 키워드 설정) · pics: 올린 사진을 잠가서 넣고 SEC.keep 에 적음 (글을 지워도 안 지움) */
  const TP = { A, K, repo, load, show, line: line1, get cfg() { return CFG; }, mod: () => import('./tp.js?v=12'), has: i => SEC.posts.some(p => p.id === i), at: () => { const h = V.hash(); return { h, p: D.posts.find(x => x.id === h), sub: h.startsWith('c=') ? V.part(h.slice(2))[1] : '' }; }, goto: g => { const c = D.cats.find(x => x.k === 'bk'); if (c) history.replaceState(null, '', '#c=' + encodeURIComponent(c.n) + (g ? '/' + g : '')); V.redo(); }, fresh: l => l.forEach(i => { delete FRESH[i]; touch(i); }), penOf, url: h => X.url(h), pics: async (label, hs, json, pen) => { const files = {}, im = {}; await sendPics(hs, true, files, im); if (hs.length || pen) json[SJ] = { fallback: { posts: [], gal: [], im: {} }, mutate: d => { if (pen) d.pen = pen; if (!hs.length) return d; d.im = Object.assign(d.im || {}, im); d.keep = [...new Set([...(d.keep || []), ...hs])]; return d; } }; await commit(label, files, json); hs.forEach(h => delete NEW[h]); await load(); } };
  const jvK = () => L.key === 'javier' && /[?&]tpk=\w/.test(location.search);
  const tp = async f => { const m = await TP.mod(); while (!ready) await new Promise(r => setTimeout(r, 200)); return m[f](TP); };

  /* 턴 골라 옮기기 (티팟 백업 글): 시작 턴 → 끝 턴 · 고르는 규칙과 갈 곳 창 = caveduck/move.js (드림홈 '카테고리 바꾸기'와 같이) */
  let TM = null, MV = null; const tps = () => CUR && CUR.root.isConnected ? [...CUR.root.querySelectorAll('.tp-t[data-tp]')] : [];
  const paintTm = () => { const l = tps(); l.forEach(e => e.classList.toggle('lva-tk', !!TM && TM.ids.has(e.dataset.tp))); H.classList.toggle('lva-tm', !!TM); MVB.hidden = !TM; FAB.classList.toggle('on', !!TM); if (TM) { MVB.querySelector('.cv-g > span').textContent = MV.label(TM); MVB.querySelector('[data-t=go]').disabled = !MV.ready(TM); } };
  async function turns(v) { if (v) { MV = MV || await import('../caveduck/move.js?v=1'); if (!tps().length) return say('턴 표시가 없는 글이라 통째로만 옮길 수 있어요'); POP.hidden = true; TM = MV.start(); } else TM = null; paintTm(); }
  document.addEventListener('click', e => { if (!TM || e.target.closest('#lva,.cv-ask')) return; const t = e.target.closest('.tp-t[data-tp]'); if (!t) return; e.preventDefault(); e.stopPropagation(); MV.tap(TM, t.dataset.tp, tps().map(x => x.dataset.tp)); paintTm(); }, true);
  MVB.addEventListener('click', async e => { const b = e.target.closest('[data-t]'); if (!b || !TM) return; if (b.dataset.t === 'off') return turns(false); const p = CUR.p; if (await TL.movePick(TP, p, new Set(TM.ids))) turns(false); });
  if (L.key === 'javier') X.bk = o => { if (TL) TL.board(TP, o); else { const e = document.createElement('p'); e.className = 'none'; e.textContent = '불러오는 중…'; o.main.append(e); } };   // ♥ 목록 = 채팅방 (tp-list.js)

  /* ---------- 툴바 버튼 ---------- */
  const now = () => { const h = V.hash(), p = D.posts.find(x => x.id === h), c = !p && h.startsWith('c=') ? V.cat(V.part(h.slice(2))[0]) : null; if (p) return { p }; const one = c && c.k === 'prof' && c.one !== 0 && D.posts.filter(x => V.has(c, x)); return one && one.length === 1 ? { p: one[0] } : { c, list: h === 'c=*' || h === 'search' || !!c }; };
  X.drawn = () => { const w = now(); theme(); MENU.hidden = true; if (TM) turns(false); if (!w.p) { CUR = null; POP.hidden = true; } if (ST) { ST = null; sbMode(''); on(false); } if (!w.list) { if (ED.on) edit(false); } else if (ED.on) [...ED.sel].forEach(k => { if (!items().some(e => keyOf(e) === k)) ED.sel.delete(k); }); paintEd(); requestAnimationFrame(place); setTimeout(place, 400); };
  // ✎ 메뉴: 보고 있는 화면에 맞게
  function menu() {
    const w = now(), p = w.p, c = V.cat(V.up(p ? p.c : (w.c || {}).n)), n = allHl().length, u = U.can(), m = [];
    if (p) m.push(['style', '꾸미기', '드래그 → 색 · 형광 · 굵게'], ['edit', '글 고치기', '제목 · 본문 · 태그 · 사진'], ['mv', '카테고리 옮기기', p.bg != null ? '이 날짜 통째로' : esc(p.c) + '에서 다른 데로'], ...(p.td && p.bg != null && TL ? [['tmv', '턴 골라 옮기기', '시작 턴 → 끝 턴']] : []), ['flip', p.k ? '공개하기' : '비공개로', p.k ? '누구나 볼 수 있게' : '나만 볼 수 있게'], ['del', '삭제', '휴지통에 30일']);
    if (w.list) m.push(['ed', '목록 수정', '꾹 눌러서 옮기기 · 삭제']);
    if (w.c && w.c.k === 'gal') m.push(['pics', '사진 올리기', '이 갤러리에 · 여러 장']); m.push(['new', c && c.k === 'memo' ? '메모 쓰기' : c && c.k === 'th' && !p ? '스레드 쓰기' : '글쓰기', c && c.k !== 'gal' && !c.x ? esc(c.n) + '에' : '새 글']);
    if (!p && u.undo) m.push(['undo', '되돌리기', esc(u.label || '')]); if (!p && u.redo) m.push(['redo', '다시', esc(u.rlabel || '')]);
    if (n) m.push(['hl', '형광펜 모음', n + '개']); if (!p) m.push(['cats', '카테고리 편집', '추가 · 이름 · 위치 · 하위 · 숨김'], ['lists', '목록 설정', '글 수 · 순서 · 칸 수'], ...(L.key === 'javier' ? [['tp', '티팟 백업 설정', '인물 · 이미지 키워드']] : []), ['dup', '중복 지우기', '갠홈에도 있는 사진 · 글'], ['trash', '휴지통', '되살리기']); return K.menuHtml(m);
  }
  FAB.addEventListener('click', () => { if (ST) return endStyle(true); if (TM) return turns(false); if (ED.on) return edit(false); if (MENU.hidden) MENU.innerHTML = menu(); MENU.hidden = !MENU.hidden; });
  FABX.addEventListener('click', () => endStyle(false));
  MENU.addEventListener('click', async e => {
    const b = e.target.closest('[data-mode]'), w = now(), p = w.p; if (!b) return; MENU.hidden = true; const k = b.dataset.mode, back = V.last || p && '#c=' + encodeURIComponent(V.up(p.c));
    if (k === 'style') startStyle(); const kc = V.cat(V.up(p ? p.c : (w.c || {}).n)), pc = p && V.cat(p.c); if (k === 'edit') pen(p, pc).catch(say); if (k === 'new') (p && kc && kc.k === 'th' ? write(null) : pen(null, kc)).catch(say); if (k === 'cats') sets().then(m => m.catSheet(A, w.c && w.c.n)).catch(say); if (k === 'lists') sets().then(m => m.listSheet(A)).catch(say); if (k === 'mv') move(['p:' + p.id]); if (k === 'tmv') turns(true); if (k === 'flip') flip(p).catch(say); if (k === 'del' && await remove(['p:' + p.id])) location.hash = back;
    if (k === 'ed') edit(true); if (k === 'pics') upload(w.c); if (k === 'hl') hlSheet(); if (k === 'undo') U.undo(); if (k === 'redo') U.redo(); if (k === 'trash') location.href = '/bunny/#trash'; if (k === 'dup') dups().catch(say); if (k === 'tp') tp('setSheet').catch(say);
  });
  document.addEventListener('click', e => { if (!MENU.hidden && !e.target.closest('#lva')) MENU.hidden = true; }, true);
  U.on(c => { box.querySelectorAll('[data-act$=undo]').forEach(b => { b.disabled = !c.undo; }); box.querySelectorAll('[data-act$=redo]').forEach(b => { b.disabled = !c.redo; }); });
  U.skip(/luvlog: (열쇠|정리)/);
  // 되돌리기 · 다시: 바뀐 파일만 다시 읽어서 그림
  addEventListener('ghdb-undo', e => {
    const d = e.detail || {}, ps = d.paths || []; if (d.base !== HERE || !ps.some(p => p.startsWith(DIR) || p.startsWith(SD))) return; e.preventDefault();
    ps.forEach(p => { const m = p.startsWith(DIR + 'p/') && p.slice(DIR.length + 2).replace('.json', ''); if (m) { delete FRESH[m]; touch(m); } if (p.startsWith(SD + 'p/')) D.posts.forEach(x => { if (x.f === p) delete FRESH[x.id]; }); }); USE = null;
    load().then(show, say);
  });
  async function load() {
    const jv = L.key === 'javier', [b, s, h, t, tl] = await Promise.all([repo.readJSON(PB, null), repo.readJSON(SJ, null), repo.readJSON(HJ, {}), jv ? repo.readJSON(SD + 'tp.json', null) : null, jv ? TL || import('./tp-list.js?v=3').catch(e => { console.warn('[luvlog] 목록', e); return null; }) : null]); if (jv) { TL = tl; if (!tl) delete X.bk; CFG = Object.assign({ v: 2, covers: {}, groups: [], rooms: {}, days: {} }, t || {}); clearTimeout(pubT); if (t) pubT = setTimeout(() => tp('pub').catch(e => console.warn('[tp] 목록', e && e.name)), 6000); }   // 티팟 북마클릿이 볼 '지금 있는 턴' 목록 (바뀌었을 때만 올라감)
    if (b) PUB = { posts: b.posts, gal: b.gal, cats: b.cats, modes: b.modes }; SEC = Object.assign({ posts: [], gal: [], im: {} }, s || {}); HL = h || {}; if (SEC.pen) { penSet(SEC.pen); theme(); }
  }
  /* 되살린 것 자리 잡기: 휴지통에서 돌아온 줄(b 본문 · nx 원래 자리) → p/ · 찾기 · 원래 순서로 */
  async function tidy() {
    const bk = PUB.posts.filter(p => p.b != null), odd = d => d.posts.concat(d.gal).some(x => x.nx != null); if (!bk.length && !odd(PUB) && !odd(SEC)) return;
    const text = {}, fix = d => ['posts', 'gal'].forEach(k => d[k].filter(x => x.nx != null).forEach(x => { d[k].splice(d[k].indexOf(x), 1); place1(d[k], x); delete x.nx; delete x.b; delete x.mk; if (x.w && x.w !== 1) x.w = 1; }));
    bk.forEach(p => { const o = { b: p.b }; if (typeof p.w === 'string') o.w = p.w; if (p.mk) o.mk = p.mk; FRESH[p.id] = o; text[DIR + 'p/' + p.id + '.json'] = JSON.stringify(o); touch(p.id); });
    const json = plan(fix, {}); if (bk.length) { json[PS] = { fallback: {}, mutate: m => { bk.forEach(p => { m[p.id] = strip(FRESH[p.id].b).replace(/\s+/g, ' ').trim(); }); return m; } }; json[PU] = { fallback: {}, mutate: m => { bk.forEach(p => { m[p.id] = picsIn(FRESH[p.id].b); }); return m; } }; }
    await commit('luvlog: 정리', null, json, text);
  }
  /* 열쇠 쌍 (처음 한 번) · 봉투가 와 있으면 풀어서 비공개 목록에 */
  async function keys() {
    await KP;
    if (!KEYS || !KEYS.priv) { const kp = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']), j = k => crypto.subtle.exportKey('jwk', k), priv = await j(kp.privateKey), pub = await j(kp.publicKey); KEYS = { priv, cks: {} }; await commit('luvlog: 열쇠', null, { [KJ]: { fallback: null, mutate: c => c && c.priv ? (KEYS = c) : KEYS } }, { [LOCK]: JSON.stringify({ kty: pub.kty, crv: pub.crv, x: pub.x, y: pub.y }) }); }
    let got = false; for (const f of [INBOX, INBOX2, INBOX3]) { const o = await unseal(f); if (!o) continue; await take(f, o); got = true; } if (got) await load(); return got;
  }
  async function unseal(file) {
    const box = await repo.readJSON(file, null).catch(() => null); if (!box) return null;
    const imp = (k, u) => crypto.subtle.importKey('jwk', k, { name: 'ECDH', namedCurve: 'P-256' }, false, u), bits = await crypto.subtle.deriveBits({ name: 'ECDH', public: await imp(box.epk, []) }, await imp(Object.assign({}, KEYS.priv, { key_ops: ['deriveBits'] }), ['deriveBits']), 256);
    const hk = await crypto.subtle.deriveKey({ name: 'HKDF', hash: 'SHA-256', salt: un64(box.salt), info: new TextEncoder().encode('luvlog') }, await crypto.subtle.importKey('raw', bits, 'HKDF', false, ['deriveKey']), { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
    return JSON.parse(new TextDecoder().decode(await openGcm(hk, un64(box.ct))));
  }
  // 봉투 안: blogs = 넣을 글 · trash {블로그: [id]} = 목록 말고 bang 휴지통(data/trash.json)으로 · body {블로그: {id: 새 본문 파일}}
  async function take(file, o) {
    const json = { [KJ]: { fallback: null, mutate: c => { c = c || KEYS; c.cks = Object.assign(c.cks || {}, { [o.kid]: o.ck }); return KEYS = c; } } }, tr = [], none = { posts: [], gal: [], im: {} };
    KEYS.cks = Object.assign(KEYS.cks || {}, { [o.kid]: o.ck });
    Object.entries(o.blogs || {}).forEach(([k, d]) => {
      json[SD + k + '.json'] = { fallback: none, mutate: c => { const a = new Set(c.posts.map(p => p.id)), g = new Set(c.gal.map(gk)); c.posts.push(...d.posts.filter(p => !a.has(p.id))); c.posts.sort((x, y) => x.d < y.d ? 1 : x.d > y.d ? -1 : 0); c.gal.push(...d.gal.filter(x => !g.has(gk(x)))); c.im = Object.assign(c.im || {}, d.im); return c; } };
      json[SD + k + '-s.json'] = { fallback: {}, mutate: c => Object.assign(c, d.s) };
    });
    for (const k of new Set([...Object.keys(o.trash || {}), ...Object.keys(o.body || {})])) {
      const path = SD + k + '.json', c = await repo.readJSON(path, null), out = new Set((o.trash || {})[k] || []), nb = (o.body || {})[k] || {}; if (!c) continue;
      const stay = JSON.stringify([c.posts.filter(p => !out.has(p.id)).map(p => [p.th, p.im]), c.gal, c.keep]);
      c.posts.forEach((p, i) => { if (!out.has(p.id)) return; const hs = [...new Set([p.th, ...(p.im || [])])].filter(h => h && c.im[h] && !stay.includes(h)); tr.push({ kind: '러브로그 글', title: p.t, text: p.x, path, key: 'posts', item: Object.assign({}, p, { nx: (c.posts[i + 1] || {}).id || '' }), files: [p.f, ...hs.flatMap(h => c.im[h])] }); });
      json[path] = { fallback: none, mutate: d => { d.posts = d.posts.filter(p => !out.has(p.id)); d.posts.forEach(p => { if (nb[p.id]) p.f = nb[p.id]; }); return d; } };
      json[SD + k + '-s.json'] = { fallback: {}, mutate: m => { out.forEach(i => delete m[i]); return m; } };
    }
    if (o.covers) { const hs = Object.values(o.covers).map(x => x.h); json[SJ] = { fallback: none, mutate: c => { c.im = Object.assign(c.im || {}, o.im); c.keep = [...new Set([...(c.keep || []), ...hs])]; return c; } }; json[SD + 'tp.json'] = { fallback: {}, mutate: c => { c = c || {}; c.covers = Object.assign({}, o.covers, c.covers); return c; } }; }   // ♥ 표지 (in3.json)
    if (tr.length) Object.assign(json, part(tr)); await commit('luvlog: 열쇠', { [file]: null }, json);
  }
  X.sec = true; X.drawn(); await Promise.all([load(), sets().then(m => { TH = m.thread(A); }).catch(e => console.warn('[luvlog] 설정', e))]); ready = true; merge(); V.skin(); V.redo(); if (!V.tp && CFG && CFG.v < 2 && Object.keys(CFG.days).length) K.later(() => line1(async () => { const m = await TP.mod(); if (await m.tidy(TP)) { await load(); show(); } }));   // 예전 백업 글 → 채팅 속 날짜로 (처음 한 번)
  if (jvK()) tp('give').catch(e => console.warn('[tp] 확인', e && e.name));   // 티팟 북마클릿 '저장된 턴 확인하기'
  if (V.tp) tp('receive').catch(async e => { const m = await V.tp; if (m) m.no((e && e.message) || String(e)); });
  await keys().then(got => { if (got || SEC.posts.length || SEC.gal.length) show(); }).catch(e => console.warn('[luvlog] 열쇠', e)); await tidy().then(() => {}, e => console.warn('[luvlog] 정리', e));
  { const m = /[?&]hl=([^&#]+)/.exec(location.search); if (m) { const h = { id: decodeURIComponent(m[1]), p: V.hash() }; history.replaceState(history.state, '', location.pathname + location.hash); goMark(h); } }   // bunny 형광펜 모음에서 옴 (/luvlog/?hl=<형광펜>#<글>)
  if (SEC.posts.some(p => p.at && new Date(p.at) <= Date.now())) K.later(due); else due();
}
