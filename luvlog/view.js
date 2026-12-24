/* 러브로그 화면 — 공통 엔진 (javier/luvlog · luvlog · luvlogAU 가 같이 씀 · 복사본 만들지 말 것)
   부르는 쪽: window.LUV = { key:'javier', base:'./', home:'/javier/' } 다음에 이 파일
   base 안: blog.json(설정 · 글 목록 · 갤러리) · p/<id>.json(본문) · search.json(찾기 글) · img/<해시>.webp · .t.webp(작은 것) · user.css(꾸미기 CSS)
   주소: # 첫 화면 · #c=<카테고리> · #<글 id> · #search
   글 줄의 k:1 = 비공개 → 작은 잠금 아이콘 (비공개 글은 이 폴더에 두지 않음) */
(async () => {
  const L = window.LUV, $ = s => document.querySelector(s), H = document.documentElement;
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const at = p => new URL(L.base + p, location.href.split('#')[0]).href, img = h => at(`img/${h}.webp`), th = h => at(`img/${h}.t.webp`);
  const ls = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) { } } };
  const js = async p => { const r = await fetch(at(p), { cache: 'no-cache' }); if (!r.ok) throw Error(r.status); return r.json(); };
  const D = await js('blog.json'), MK = 'lv_mode_' + L.key, PH = matchMedia('(max-width:820px)');
  let mode = D.modes[ls.get(MK)] ? ls.get(MK) : 'a', M, sea, lastList = '', tag = '';
  const LOCK = '<svg class="lk" viewBox="0 0 24 24" aria-label="비공개"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>', lock = p => p.k ? LOCK : '';
  const IC = { home: '<path d="M4 11l8-6.5 8 6.5"/><path d="M6.5 9.5V19h11V9.5"/>', gal: '<rect x="4" y="5" width="16" height="14" rx="2.5"/><path d="M4 16l4.5-4.5 4 4 2.5-2.5L20 18"/><circle cx="15.5" cy="9.5" r="1.4"/>', list: '<rect x="5" y="5" width="14" height="14" rx="2.5"/><path d="M9 10h6M9 14h4"/>', find: '<circle cx="11" cy="11" r="6"/><path d="M15.5 15.5L20 20"/>' };
  const svg = k => `<svg viewBox="0 0 24 24">${IC[k]}</svg>`;

  document.body.innerHTML = `<div id="bgphoto"></div><div id="seal"><a href="${esc(L.home)}">LUVLOG</a><a href="#search">SEARCH</a></div><nav id="catbar"></nav><div id="view"></div><footer><a href="${esc(L.home)}">LUVLOG</a></footer>
<button id="mdr" aria-label="메뉴">${'<svg viewBox="0 0 24 24"><path d="M5 7h14M5 12h14M5 17h14"/></svg>'}</button><div id="back"></div><aside id="drawer"></aside><div id="dock"></div><button id="sw" aria-label="테마 전환"></button><div id="fade"></div>`;
  const cats = () => D.cats.filter(c => !(M.catHide || []).includes(c.n)), cat = n => D.cats.find(c => c.n === n);
  const count = c => c.k === 'gal' ? D.gal.filter(g => g.c === c.n).length : D.posts.filter(p => p.c === c.n).length;
  const menu = () => `<p class="label">MENU</p><a data-c="" href="#">${svg('home')}<span class="t">${esc(M.homeName || 'HOME')}</span></a>` + cats().map(c => `<a data-c="${esc(c.n)}" href="#c=${encodeURIComponent(c.n)}">${svg(c.k === 'gal' ? 'gal' : 'list')}<span class="t">${esc(c.n)}</span><span class="n">${count(c)}</span></a>`).join('');

  function skin() {
    M = D.modes[mode]; const OT = D.modes[mode === 'a' ? 'b' : 'a'] || {}; H.classList.toggle('vhs', M.theme === 'vhs'); H.classList.toggle('mb', M.catShape === 'list');
    const S = H.style, set = (k, v) => v ? S.setProperty(k, v) : S.removeProperty(k);
    set('--pri', M.priColor); set('--tc', M.pvTitleC); set('--bc', M.pvBodyC); set('--lcc', M.listCc); set('--ldc', M.listDc); set('--lda', M.listDc && '50%'); set('--gc', M.galCols); set('--mc', M.memoCols);
    set('--veil', M.bgImg ? `rgba(24,22,22,${(M.bgDim || 0) / 100})` : ''); $('#bgphoto').style.backgroundImage = M.bgImg ? `url("${img(M.bgImg)}")` : '';
    $('#catbar').classList.toggle('hidden', M.catShape === 'list');
    $('#catbar').innerHTML = `<a data-c="" href="#">${esc(M.homeName || 'HOME')}</a>` + cats().map(c => `<a data-c="${esc(c.n)}" href="#c=${encodeURIComponent(c.n)}">${esc(c.n)}</a>`).join('');
    $('#drawer').innerHTML = `<button class="x">✕</button>` + menu();
    $('#sw').innerHTML = OT.sw ? `<img src="${img(OT.sw)}" alt="">` : ''; $('#sw').classList.toggle('hidden', !D.modes.b);
    const u = $('#user-css'); if (u) u.disabled = mode !== 'a' && !D.cssAll;
  }
  const setMode = m => { mode = m; ls.set(MK, m); skin(); };
  $('#sw').onclick = () => { const f = $('#fade'); f.classList.add('on'); setTimeout(() => { setMode(mode === 'a' ? 'b' : 'a'); const c = here(); if (c && !cats().some(x => x.n === c)) history.replaceState(null, '', location.pathname); draw(true); f.classList.remove('on'); }, 290); };
  $('#mdr').onclick = () => H.classList.add('dr'); $('#back').onclick = () => H.classList.remove('dr'); $('#drawer').onclick = () => H.classList.remove('dr');
  document.addEventListener('contextmenu', e => { if (e.target.tagName === 'IMG') e.preventDefault(); });

  /* 첫 화면 칸 */
  const yid = u => (String(u).match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/) || [])[1] || '';
  const W = {
    ticker: w => `<div class="tk" style="--s:${+w.spd || 52}s"><div>${`<span>${esc(w.text)} ✦ </span>`.repeat(2)}</div></div>`,
    img: w => { const a = (w.imgs && w.imgs.length ? w.imgs : [w.img]).filter(Boolean); return a.length < 2 ? `<img src="${img(a[0])}" alt="">` : `<span class="sl">${a.map((h, i) => `<img src="${img(h)}" alt="" class="${i ? '' : 'on'}">`).join('')}<button class="pv" aria-label="이전">‹</button><button class="nx" aria-label="다음">›</button><span class="dots">${a.map((h, i) => `<i class="${i ? '' : 'on'}"></i>`).join('')}</span></span>`; },
    text: w => `<p class="tx" data-ty="${w.anim ? 1 : ''}">${esc(w.text)}</p>`,
    bgm: w => { const t = [{ title: w.title, url: w.url }, ...(w.tracks || [])].filter(x => yid(x.url)); return `<div class="bgm"><span class="cov"><img src="https://i.ytimg.com/vi/${yid(t[0].url)}/mqdefault.jpg" alt="" onerror="this.remove()"></span><span class="m"><b>${esc(t[0].title)}</b><span class="eq"><i></i><i></i><i></i><i></i><i></i></span></span><button class="pb" aria-label="재생">▶</button></div><div class="trk">${t.map((x, i) => `<button data-y="${yid(x.url)}" class="${i ? '' : 'sel'}"><span class="n">${i + 1}</span><span class="t">${esc(x.title)}</span></button>`).join('')}</div>`; },
    menu: () => menu()
  };
  const LB = { bgm: 'NOW PLAYING', text: 1 };
  function widget(w) {
    if (!W[w.t]) return '';
    if (w.t === 'menu') return `<div class="menu">${menu()}</div>`;
    const l = w.label || (w.t === 'bgm' ? LB.bgm : w.t === 'text' ? w.title : '');
    return `<div class="w w-${w.t}${w.mhide ? ' mh' : ''}">${l ? `<p class="label">${esc(l)}</p>` : ''}${W[w.t](w)}</div>`;
  }
  let timers = [];
  function home() {
    const s = M.side || [], ph = PH.matches, list = M.catShape === 'list', col = { l: '', c: '', r: '' }; let fl = '';
    s.forEach(w => { if (w.t === 'menu') { if (!ph) col.r += widget(w); } else if (ph) col.c += widget(w); else if (w.float) fl += `<div class="wfl" style="left:${+w.fx}%;top:${48 + +w.fy}px">${widget(w)}</div>`; else col[list ? 'c' : w.col || 'c'] += widget(w); });
    $('#view').innerHTML = `<div id="home"><div class="hcol" id="hcol-l">${col.l}</div><div class="hcol" id="hcol-c">${col.c}</div><div class="hcol" id="hcol-r">${col.r}</div></div>${fl}`;
    document.querySelectorAll('.sl').forEach(e => { let i = 0; const g = n => { const a = e.querySelectorAll('img'), d = e.querySelectorAll('i'); i = (n + a.length) % a.length; a.forEach((x, k) => x.classList.toggle('on', k === i)); d.forEach((x, k) => x.classList.toggle('on', k === i)); }; e.querySelector('.pv').onclick = () => g(i - 1); e.querySelector('.nx').onclick = () => g(i + 1); let x0; e.addEventListener('touchstart', t => x0 = t.touches[0].clientX, { passive: true }); e.addEventListener('touchend', t => { const d = t.changedTouches[0].clientX - x0; if (Math.abs(d) > 40) g(i + (d < 0 ? 1 : -1)); }); });
    if (!matchMedia('(prefers-reduced-motion:reduce)').matches) document.querySelectorAll('[data-ty="1"]').forEach(e => { const t = e.textContent; let n = 0; e.style.minHeight = e.offsetHeight + 'px'; e.classList.add('ty'); e.textContent = ''; const k = setInterval(() => { e.textContent = t.slice(0, ++n); if (n >= t.length) { clearInterval(k); setTimeout(() => e.classList.remove('ty'), 1600); } }, 62); timers.push(k); });
    document.querySelectorAll('.w-bgm').forEach(bgm);
  }
  const BG = { id: '', on: false };
  function bgm(e) {
    const t = [...e.querySelectorAll('.trk button')], paint = () => { e.classList.toggle('play', BG.on); e.querySelector('.pb').textContent = BG.on ? '❚❚' : '▶'; t.forEach(b => b.classList.toggle('sel', b.dataset.y === (BG.id || t[0].dataset.y))); const s = t.find(b => b.classList.contains('sel')) || t[0]; e.querySelector('.bgm b').textContent = s.querySelector('.t').textContent; const c = e.querySelector('.cov img'); if (c) c.src = `https://i.ytimg.com/vi/${s.dataset.y}/mqdefault.jpg`; };
    const cmd = f => $('#yt')?.contentWindow.postMessage(JSON.stringify({ event: 'command', func: f, args: [] }), '*');
    const play = y => { if (BG.id === y && $('#yt')) cmd('playVideo'); else { $('#yt')?.remove(); const f = document.createElement('iframe'); f.id = 'yt'; f.allow = 'autoplay'; f.title = 'BGM'; f.src = `https://www.youtube-nocookie.com/embed/${y}?autoplay=1&playsinline=1&enablejsapi=1&origin=${encodeURIComponent(location.origin)}`; f.onload = () => f.contentWindow.postMessage('{"event":"listening"}', '*'); document.body.append(f); } BG.id = y; BG.on = true; paint(); };
    BG.next = () => { const i = t.findIndex(b => b.dataset.y === BG.id); play(t[(i + 1) % t.length].dataset.y); };
    e.querySelector('.pb').onclick = () => { if (BG.on) { cmd('pauseVideo'); BG.on = false; paint(); } else play(BG.id || t[0].dataset.y); };
    t.forEach(b => b.onclick = () => play(b.dataset.y)); paint();
  }
  addEventListener('message', e => { if (!/youtube/.test(e.origin)) return; try { const m = JSON.parse(e.data); if (m.event === 'onStateChange' && m.info === 0 && BG.next) BG.next(); } catch (x) { } });

  /* 목록 */
  const md = d => d.slice(5), tags = p => (p.g || []).slice(0, 2).map(t => `<em>#${esc(t)}</em>`).join(' ');
  const row = (p, hit) => `<li class="row" data-id="${p.id}"><span class="d">${md(p.d)}</span><span class="t">${esc(p.t)}${lock(p)}</span><span class="c">${(p.g || []).slice(0, 1).map(t => `<span class="g">${esc(t)}</span>`).join('')}${esc(p.c)}</span>${p.th ? `<img class="th" src="${th(p.th)}" alt="" loading="lazy">` : ''}${hit || ''}</li>`;
  const prof = p => `<a class="pf-it" data-id="${p.id}"><span class="pf-th">${p.th ? `<img class="pf-img" src="${th(p.th)}" alt="" loading="lazy">` : ''}</span><span class="pf-mt"><b>${esc(p.t)}${lock(p)}</b>${p.s ? `<span class="pf-ln">${esc(p.s)}</span>` : ''}<span class="pf-tg">${tags(p)}</span></span></a>`;
  const memo = p => `<a class="memo-card" data-id="${p.id}"><b class="mt">${esc(p.t)}${lock(p)}</b><span class="mk"></span><p class="mx">${esc(p.x)}</p><span class="mf"><i>${esc(p.d.slice(2))}</i><span>전체 보기 →</span></span></a>`;
  const shell = (t, body) => `<div id="board"><div id="main"><div class="sh"><h2>${esc(t)}</h2><a href="#">‹ ${esc(M.homeName || 'HOME')}</a></div>${body}</div>${M.catShape === 'list' ? `<div class="side-w">${(M.side || []).filter(w => !w.home && !w.mhide).map(widget).join('')}</div>` : ''}</div>`;
  const wire = () => document.querySelectorAll('[data-id]').forEach(e => e.onclick = () => { location.hash = e.dataset.id; });
  function board(n) {
    const c = cat(n); lastList = '#c=' + encodeURIComponent(n);
    if (c.k === 'gal') { const g = D.gal.filter(x => x.c === n); $('#view').innerHTML = shell(n, `<div class="gal">${g.map((x, i) => `<a data-i="${i}"><img src="${th(x.i)}" alt="${esc(x.t)}" loading="lazy"></a>`).join('')}</div>`); document.querySelectorAll('.gal a').forEach(a => a.onclick = () => box(g.map(x => x.i), +a.dataset.i)); return; }
    const all = D.posts.filter(p => p.c === n);
    if (c.k === 'prof' && all.length === 1) { lastList = '#'; return post(all[0]); }
    const tg = [...new Set(all.flatMap(p => p.g || []))].sort((a, b) => a.localeCompare(b, 'ko')); if (!tg.includes(tag)) tag = '';
    const a = tag ? all.filter(p => p.g.includes(tag)) : all;
    const b = !a.length ? '<p class="none">아직 글이 없습니다.</p>' : c.k === 'prof' ? `<div class="pf-list pf-card" data-cat="${esc(n)}">${a.map(prof).join('')}</div>` : c.k === 'memo' ? `<div class="memo-grid">${a.map(memo).join('')}</div>` : `<ul id="rows">${a.map(p => row(p)).join('')}</ul>`;
    $('#view').innerHTML = shell(n, (tg.length ? `<div id="tags">${['', ...tg].map(t => `<span data-t="${esc(t)}" class="${t === tag ? 'on' : ''}">${esc(t || '전체')}</span>`).join('')}</div>` : '') + b);
    document.querySelectorAll('#tags span').forEach(e => e.onclick = () => { tag = e.dataset.t; board(n); }); wire();
  }

  /* 찾기 — 이 블로그 글만 */
  async function find() {
    lastList = '#search'; $('#view').innerHTML = shell('SEARCH', `<input id="q" type="search" placeholder="제목 · 내용 · #태그" autocomplete="off"><div id="res"></div>`);
    const q = $('#q'); q.value = find.q || ''; if (!PH.matches) q.focus();
    const go = async () => {
      const v = find.q = q.value.trim(), k = v.toLowerCase(), R = $('#res'); if (!k) { R.innerHTML = ''; return; }
      if (!sea) { R.innerHTML = '<p class="none">찾는 중…</p>'; try { sea = await js('search.json'); } catch (e) { sea = {}; } if (find.q !== v || !$('#res')) return; }
      const r = D.posts.map(p => { const T = (p.t + ' ' + (p.s || '')).toLowerCase(), b = sea[p.id] || p.x || '', i = b.toLowerCase().indexOf(k); if (k[0] === '#' ? !(p.g || []).some(t => ('#' + t).toLowerCase().includes(k)) : !T.includes(k) && i < 0) return ''; const h = i < 0 || k[0] === '#' ? '' : `<span class="hit">…${esc(b.slice(Math.max(0, i - 28), i))}<mark>${esc(b.slice(i, i + k.length))}</mark>${esc(b.slice(i + k.length, i + k.length + 60))}…</span>`; return row(p, h); }).filter(Boolean);
      R.innerHTML = r.length ? `<ul id="rows">${r.join('')}</ul>` : '<p class="none">찾는 글이 없어요.</p>'; wire();
    };
    let t; q.oninput = () => { clearTimeout(t); t = setTimeout(go, 160); }; if (q.value) go();
  }

  /* 글 */
  async function post(p) {
    const key = location.hash, sib = D.posts.filter(x => x.c === p.c), i = sib.indexOf(p), N = sib[i - 1], O = sib[i + 1];
    $('#view').innerHTML = `<div id="board" class="${p.h ? 'full' : ''}" style="display:block;${p.h ? 'max-width:none' : 'max-width:1000px'}"><a class="bk" href="${lastList || '#c=' + encodeURIComponent(p.c)}">‹ BACK</a><article class="${p.h ? 'wide' : 'post'}">${p.h ? '' : `<button class="aa" title="글자 크기">Aa</button><p id="pv-meta">${esc(p.c)} · ${esc(p.d)}</p>`}<h1 id="pv-title">${esc(p.t)}${lock(p)}</h1>${p.s && !p.h ? `<p id="pv-subt">${esc(p.s)}</p>` : ''}<div id="pv-body"></div></article><div class="nav">${N ? `<a href="#${N.id}">‹ ${esc(N.t)}</a>` : '<i></i>'}${O ? `<a href="#${O.id}">${esc(O.t)} ›</a>` : ''}</div></div>`;
    $('#dock').innerHTML = `<a href="#"><b>⌂</b>홈</a><a href="${lastList || '#c=' + encodeURIComponent(p.c)}"><b>☰</b>목록</a><a data-k="aa"><b>Aa</b>읽기</a><a data-k="up"><b>↑</b>맨 위</a>${O ? `<a href="#${O.id}"><b>→</b>다음 글</a>` : ''}`; $('#dock').classList.add('on');
    let b; try { b = p.b ?? (await js(`p/${p.id}.json`)).b; } catch (e) { b = '<p>글을 불러오지 못했어요.</p>'; } if (location.hash !== key) return;
    b = b.replace(/IMG\/(\w+)\.webp/g, (m, h) => img(h)); const box0 = $('#pv-body');
    const size = d => { const n = Math.max(-2, Math.min(6, d)); ls.set('lv_fz', n); H.style.setProperty('--fz', n + 'px'); const w = $('#pv-body iframe')?.contentDocument; if (w) { w.body.style.zoom = 1 + n * .06; fit(); } };
    let fit = () => { };
    if (p.h) {
      const f = document.createElement('iframe'); f.title = p.t; f.setAttribute('sandbox', 'allow-same-origin allow-popups allow-popups-to-escape-sandbox'); f.scrolling = 'no';
      f.srcdoc = `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><base target="_blank"><style>body{margin:0;color:#d6d6d6;font:300 14px/1.9 Pretendard,"Noto Sans KR",sans-serif;word-break:keep-all;overflow-wrap:anywhere}img{max-width:100%;height:auto}</style>${b}<style>html,body{height:auto!important;min-height:0!important}body{display:flow-root!important}</style>`;
      fit = () => { const w = f.contentDocument; if (!w || !w.body) return; const B = w.body, m = getComputedStyle(B), h = Math.ceil(Math.max(B.getBoundingClientRect().height, B.scrollHeight) + (parseFloat(m.marginTop) || 0) + (parseFloat(m.marginBottom) || 0)); if (Math.abs(h - f.offsetHeight) > 1) f.style.height = Math.max(120, h) + 'px'; };
      f.onload = () => { const w = f.contentDocument; new ResizeObserver(fit).observe(w.body); w.addEventListener('load', fit, true); w.fonts && w.fonts.ready.then(fit); size(+ls.get('lv_fz') || 0); fit(); w.addEventListener('click', e => pics(e, w)); }; box0.append(f); const wait = setInterval(fit, 120); timers.push(wait); f.addEventListener('load', () => clearInterval(wait));
    } else { box0.innerHTML = b; box0.addEventListener('click', e => pics(e, box0)); box0.querySelectorAll('a[href]').forEach(a => { a.target = '_blank'; a.rel = 'noopener'; }); }
    const step = () => { const v = (+ls.get('lv_fz') || 0) + 1; size(v > 4 ? -1 : v); }; const aa = $('.post .aa'); if (aa) aa.onclick = step; $('#dock [data-k=aa]').onclick = step; $('#dock [data-k=up]').onclick = () => scrollTo({ top: 0, behavior: 'smooth' });
  }
  const pics = (e, r) => { if (e.target.tagName !== 'IMG' || e.target.closest('a')) return; const a = [...r.querySelectorAll('img')].map(x => (x.src.match(/img\/(\w+)\.webp/) || [])[1]).filter(Boolean), h = (e.target.src.match(/img\/(\w+)\.webp/) || [])[1]; if (h) box(a, a.indexOf(h)); };
  function box(a, i) {
    const e = document.createElement('div'); e.id = 'lb'; const s = n => { i = (n + a.length) % a.length; e.querySelector('img').src = img(a[i]); }, off = () => { e.remove(); removeEventListener('keydown', k); }, k = x => { if (x.key === 'Escape') off(); if (x.key === 'ArrowLeft') s(i - 1); if (x.key === 'ArrowRight') s(i + 1); };
    e.innerHTML = `<img alt="">${a.length > 1 ? '<button class="p" aria-label="이전">‹</button><button class="n" aria-label="다음">›</button>' : ''}`; document.body.append(e); s(i); addEventListener('keydown', k); box.off = off;
    let x0; e.addEventListener('touchstart', t => x0 = t.touches[0].clientX, { passive: true }); e.addEventListener('touchend', t => { const d = t.changedTouches[0].clientX - x0; if (Math.abs(d) > 45) s(i + (d < 0 ? 1 : -1)); });
    e.onclick = x => { const b = x.target.closest('button'); if (b) s(i + (b.className === 'n' ? 1 : -1)); else off(); };
  }

  /* 주소 */
  const hash = () => { try { return decodeURIComponent(location.hash.slice(1)); } catch (e) { return ''; } };
  const here = () => { const h = hash(); return h.startsWith('c=') ? h.slice(2) : D.posts.find(p => p.id === h)?.c || ''; };
  function draw(keep) {
    timers.forEach(clearInterval); timers = []; document.querySelector('#lb') && box.off && box.off(); $('#dock').classList.remove('on'); H.classList.remove('dr');
    const h = hash(), c = here(); if (h.startsWith('c=') && cat(c) && !cats().some(x => x.n === c)) { const o = mode === 'a' ? 'b' : 'a'; if (D.modes[o]) setMode(o); }
    const p = D.posts.find(x => x.id === h); H.classList.toggle('in-home', !p && !cat(c) && h !== 'search');
    if (p) post(p); else if (h.startsWith('c=') && cat(c)) board(c); else if (h === 'search') find(); else { lastList = ''; home(); }
    document.querySelectorAll('[data-c]').forEach(a => a.classList.toggle('on', a.dataset.c === (h === 'search' ? '\u0000' : c)));
    document.title = p ? `${p.t} · ${D.name}` : D.name; if (!keep) scrollTo(0, 0);
  }
  if (D.css) { const s = document.createElement('style'); s.id = 'user-css'; s.textContent = await (await fetch(at('user.css'))).text(); document.head.append(s); }
  skin(); addEventListener('hashchange', () => draw()); PH.addEventListener('change', () => draw(true)); draw();
})();
