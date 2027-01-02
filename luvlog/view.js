/* 러브로그 화면 — 공통 엔진 (javier/luvlog · luvlog 가 같이 씀 · 복사본 만들지 말 것)
   부르는 쪽: window.LUV = { key:'javier', base:'./', home:'/javier/' } 다음에 이 파일
   base 안: blog.json(설정 · 글 목록 · 갤러리) · p/<id>.json(본문) · search.json(찾기 글) · img/<해시>.webp · .t.webp(작은 것) · user.css(꾸미기 CSS)
   주소: # 첫 화면 · #c=<카테고리> · #<글 id> · #search
   밝은 테마(modes.*.light) = 큰 사진(heroImgs) · 스티커(stk) · 카테고리 그림(catImgs) · 달력 · 들어오는 화면(gate) · 색은 modes.*.v (원래 화면을 재서 넣은 값)
   모드는 몇 개든: D.order 순서로 버튼이 넘어감 · modes.*.set 이 있으면 그 모드는 m 이 같은 글 · 카테고리 · 사진만 (예: 뱅 a · b + 하시온 h)
   카테고리 줄(cats) 설정 = tv 스레드 모양 · ps HTML 목록 모양 · one:0 하나뿐이어도 목록 · tg 태그 줄 [순서대로] · nt {t 글, s 모양, x 닫기} 공지 · ord 직접 정한 글 순서 [id] · dd 하위 줄 보이기
   글 줄 = pin 고정 · ns 목록 사진 끄기 · tp [가로%, 세로%] 목록 사진 자리 · at 시간 지정(비공개 쪽에만 있음 → 때가 되면 관리 기기가 공개) · 모드(modes.*) = per 한 페이지 글 수 · sort 'old'
   글 줄의 k:1 = 비공개 → 작은 잠금 아이콘 (방문자가 받는 파일엔 없음 · 토큰 + 비밀번호 있는 기기에서만 admin.js 가 잠긴 것을 풀어 끼워 넣음)
   관리(툴바 · 글쓰기 · 목록 수정 · 형광펜 · 비공개 글) = admin.js — bang 토큰 있는 기기에서만 불러옴 (X = 거기서 채우는 자리) */
(async () => {
  const ME = document.currentScript.src, X = {}, L = window.LUV, $ = s => document.querySelector(s), H = document.documentElement;
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const at = p => new URL(L.base + p, location.href.split('#')[0]).href, img = h => X.url && X.url(h) || at(`img/${h}.webp`), th = h => X.url && X.url(h, 1) || at(`img/${h}.t.webp`), hOf = s => (s.match(/img\/(\w+)\.webp/) || [])[1] || X.rev && X.rev(s);
  const ls = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) { } } };
  const js = async p => { const r = await fetch(at(p), { cache: 'no-cache' }); if (!r.ok) throw Error(r.status); return r.json(); };
  const tpq = L.key === 'javier' && /[?&]tp=\w/.test(location.search); if (tpq) { const nm = /^tp:(\w+):([\s\S]+)$/.exec(window.name || ''); if (nm) { window.name = ''; if (location.search.includes('tp=' + nm[1])) window.__tpRaw2 = nm[2]; } if (/^#tp=/.test(location.hash)) { window.__tpRaw = location.hash.slice(4); history.replaceState(null, '', location.pathname + location.search + '#tp'); } }   // 글이 주소(#) · 창 이름에 실려 옴 → 읽고 바로 지움
  const TP = tpq ? import(new URL('tp-in.js?v=6', ME)).catch(e => { console.error('[tp]', e); return null; }) : null; window.__tpIn = TP;   // 티팟 백업을 받으러 열린 창
  const D = await js('blog.json'), MK = 'lv_mode_' + L.key, PH = matchMedia('(max-width:820px)');
  let ORD = D.order || Object.keys(D.modes), next = m => ORD[(ORD.indexOf(m) + 1) % ORD.length], mode = D.modes[ls.get(MK)] ? ls.get(MK) : D.start || 'a', M, sea, lastList = '', tag = '';
  const LOCK = '<svg class="lk" viewBox="0 0 24 24" aria-label="비공개"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>', CLOCK = '<svg class="lk" viewBox="0 0 24 24" aria-label="시간 지정"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>', lock = p => p.k ? p.at ? CLOCK : LOCK : '';
  const IC = { home: '<path d="M4 11l8-6.5 8 6.5"/><path d="M6.5 9.5V19h11V9.5"/>', gal: '<rect x="4" y="5" width="16" height="14" rx="2.5"/><path d="M4 16l4.5-4.5 4 4 2.5-2.5L20 18"/><circle cx="15.5" cy="9.5" r="1.4"/>', list: '<rect x="5" y="5" width="14" height="14" rx="2.5"/><path d="M9 10h6M9 14h4"/>', all: '<path d="M5 7h14M5 12h14M5 17h9"/>', find: '<circle cx="11" cy="11" r="6"/><path d="M15.5 15.5L20 20"/>' };
  const svg = k => `<svg viewBox="0 0 24 24">${IC[k]}</svg>`;

  document.body.innerHTML = `<div id="bgphoto"></div><div id="seal"><a href="#search">SEARCH</a></div><div id="hero"></div><nav id="catbar"></nav><div id="view"></div>
<button id="mdr" aria-label="메뉴">${'<svg viewBox="0 0 24 24"><path d="M5 7h14M5 12h14M5 17h14"/></svg>'}</button><div id="back"></div><aside id="drawer"></aside><div id="dock"></div><button id="sw" aria-label="테마 전환"></button><div id="fade"></div><div id="stk"></div>`;
  const FONTS = ['https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@300;400;500;600&family=Noto+Sans+KR:wght@300;400;500;600;700&family=Noto+Serif+KR:wght@300;400;600;700&display=swap', 'https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css'].map(u => `<link rel="stylesheet" href="${u.replace(/&/g, '&amp;')}">`).join('');   // 글 틀(iframe) 안에도 view.css 와 같은 글꼴
  const LT = () => !!M.light, LS = () => !M.light && M.catShape === 'list', LM = () => LT() && (M.side || []).some(w => w.t === 'menu');   // 밝은 테마 · 옆 메뉴형 · 밝은 옆 메뉴형
  const has = (c, p) => p.c === c.n || (c.of || []).includes(p.c), up = n => (D.cats.find(c => (c.of || []).includes(n)) || { n }).n;   // of = 그 안에 통째로 넣은 원래 카테고리 (sub:1 = 메뉴엔 안 나옴 · 글 줄엔 원래 이름)
  const mine = (x, m) => (x.m || '') === ((m || M).set || '');
  const catsIn = m => D.cats.filter(c => mine(c, m) && !c.x && !c.sub && !(m.catHide || []).includes(c.n)), cats = () => catsIn(M), cat = n => D.cats.find(c => c.n === n);
  const kids = c => c.dd ? (c.of || []).map(cat).filter(Boolean) : [];   // 하위 줄 보이기(dd)
  const BK = '백업 비밀 카테고리';   // k 'bk': 주인만 · 글은 전부 비공개 쪽(잠김)에만 · 방문자에겐 이름만
  const count = c => c.k === 'bk' && !X.sec ? '' : c.k === 'gal' ? D.gal.filter(g => g.c === c.n).length : D.posts.filter(p => has(c, p)).length;
  const menu = () => `${LM() ? '' : '<p class="label">MENU</p>'}<a data-c="" href="#">${svg('home')}<span class="t">${esc(M.homeName || 'HOME')}</span></a>` + cats().map(c => `<a data-c="${esc(c.n)}" href="#c=${encodeURIComponent(c.n)}">${svg(c.k === 'gal' ? 'gal' : 'list')}<span class="t">${esc(c.n)}</span><span class="n">${count(c)}</span></a>` + kids(c).map(k => `<a class="m-sub" data-c="${esc(k.n)}" href="#c=${encodeURIComponent(k.n)}">${svg('list')}<span class="t">${esc(k.n)}</span><span class="n">${count(k)}</span></a>`).join('')).join('') + (LM() && D.all ? `<a data-c="*" href="#c=*">${svg('all')}<span class="t">${esc(D.all)}</span><span class="n">${D.posts.filter(p => mine(p)).length}</span></a>` : '');

  function skin() {
    M = D.modes[mode]; H.classList.toggle('vhs', M.theme === 'vhs'); H.classList.toggle('mb', LS()); H.classList.toggle('lt', LT()); H.classList.toggle('lm', LM()); H.classList.toggle('bx', LT() && M.tagShape === 'box'); H.classList.toggle('nolab', M.cardSkin === 'nolab'); H.classList.toggle('noth', M.rowThumb === false);
    const S = H.style, set = (k, v) => v ? S.setProperty(k, v) : S.removeProperty(k);
    set('--pri', M.priColor); set('--tc', M.pvTitleC); set('--bc', M.pvBodyC); set('--lcc', M.listCc); set('--ldc', M.listDc); set('--lda', M.listDc && '50%'); set('--gc', M.galCols); set('--mc', M.memoCols); set('--mh', { s: '116px', l: '196px' }[M.memoH]); set('--ml', { s: 4, l: 11 }[M.memoH]);
    set('--veil', M.bgImg ? `rgba(${(M.v || {}).vc || (LT() ? '245,245,245' : '24,22,22')},${(M.bgDim || 0) / 100})` : ''); set('--btn', M.pvBtnC); set('--li', LT() && JSON.stringify((M.labelIcon || '♡') + ' ')); set('--pfs', LT() && (M.postFs || 13) + 'px'); set('--sww', D.swW && D.swW + 'px');
    ['ink', 'hi', 'dim', 'dimm', 'line', 'rl', 'bg', 'card', 'card2', 'ft', 'g1', 'lf', 'font', 'gap', 'gapm', 'cy', 'cp'].forEach(k => set('--' + k, (M.v || {})[k]));
    set('cursor', M.curImg && `url("${img(M.curImg)}") 2 2, auto`); extra(); $('#bgphoto').style.backgroundImage = M.bgImg ? `url("${img(M.bgImg)}")` : '';
    $('#catbar').classList.toggle('hidden', LS() || LM());
    const ci = M.catImgs || {}, cn = (k, n) => ci[k] ? `<img src="${img(ci[k])}" alt="${esc(n)}">` : esc(n);
    $('#catbar').innerHTML = `<a data-c="" href="#">${cn('home', M.homeName || 'HOME')}</a>` + cats().map(c => `<a data-c="${esc(c.n)}" href="#c=${encodeURIComponent(c.n)}">${cn(c.n, c.n)}${kids(c).length ? '<i class="cv">▾</i>' : ''}</a>`).join('') + (D.all ? `<a data-c="*" class="all" href="#c=*">${esc(D.all)}</a>` : '');
    $('#drawer').innerHTML = `<button class="x">✕</button>` + menu();
    $('#sw').innerHTML = M.sw ? `<img src="${img(M.sw)}" alt="">` : ''; $('#sw').classList.toggle('hidden', ORD.length < 2);
    const u = $('#user-css'); if (u) u.disabled = mode !== (D.cssMode || 'a') && !D.cssAll;
  }
  /* 밝은 테마에 있는 것: 큰 사진 + D-day · 스티커 · 걸어 다니는 그림 · 마우스 하트 */
  let petT = [];
  function extra() {
    const h = M.headMode === 'wide' && (M.heroImgs || [])[0], dd = (M.ddays || [])[0], E = $('#hero');
    E.className = h ? 'on' : ''; E.style.cssText = h ? `--hh:${+M.headH || 350}px;background-image:url("${img(h.img)}");background-position:${h.x ?? 50}% ${h.y ?? 50}%` : '';
    E.innerHTML = h && dd ? `<div class="dd" style="color:${esc(M.hdDdC || '')}"><b>D+${Math.floor((new Date().setHours(0, 0, 0, 0) - new Date(dd.date + 'T00:00')) / 864e5) + 1}</b><span>${esc(dd.title)}</span></div>` : '';
    $('#stk').innerHTML = (M.stk || []).map(s => { const p = PH.matches; return `<img src="${img(s.img)}" alt="" style="left:calc(var(--sp) + (100% - 2*var(--sp))*${(p ? s.mx ?? s.x : s.x) / 100});top:${p ? s.my ?? s.y : s.y}px;width:${+s.size}px;rotate:${+s.rot || 0}deg">`; }).join('');
    petT.forEach(clearTimeout); petT = []; document.querySelectorAll('.pet').forEach(e => e.remove());
    (M.petImgs || []).forEach(u => {
      const e = document.createElement('div'), sp = Math.max(.3, +M.petSpd || 1); let x = 8 + Math.random() * 76; e.className = 'pet'; e.innerHTML = `<img src="${img(u)}" alt="">`; e.style.cssText = `left:${x}vw;--z:${+M.petSz || 1}`; document.body.append(e);
      const go = () => { const n = 6 + Math.random() * 84, d = Math.min(13.5 / sp, Math.max(2.5 / sp, Math.abs(n - x) / (9 * sp))); e.style.transition = `left ${d}s linear`; e.style.transform = `scaleX(${n > x ? -1 : 1})`; e.classList.add('walk'); e.style.left = n + 'vw'; x = n; petT.push(setTimeout(() => { e.classList.remove('walk'); petT.push(setTimeout(go, (1500 + Math.random() * 4500) / sp)); }, d * 1e3)); };
      e.onclick = v => { e.classList.remove('hop'); void e.offsetWidth; e.classList.add('hop'); heart(v.clientX, v.clientY - 14); }; if (!matchMedia('(prefers-reduced-motion:reduce)').matches) petT.push(setTimeout(go, 600 + Math.random() * 1800));
    });
  }
  function heart(x, y) { const s = document.createElement('i'); s.className = 'ht'; s.textContent = '♥'; s.style.cssText = `left:${x + Math.random() * 14 - 7}px;top:${y - 4}px;font-size:${9 + Math.random() * 7}px;--dx:${Math.random() * 26 - 13}px;--dy:${-34 - Math.random() * 26}px`; document.body.append(s); setTimeout(() => s.remove(), 940); }
  let ht = 0; addEventListener('mousemove', e => { if (!M || M.fx !== 'heart' || e.timeStamp - ht < 48) return; ht = e.timeStamp; heart(e.clientX, e.clientY); });
  const setMode = m => { mode = m; ls.set(MK, m); skin(); };
  $('#sw').onclick = () => { const f = $('#fade'); f.classList.add('on'); setTimeout(() => { setMode(next(mode)); const c = here(); if (c && c !== '*' && !cats().some(x => x.n === c)) history.replaceState(null, '', location.pathname); draw(true); f.classList.remove('on'); }, 290); };
  $('#mdr').onclick = () => H.classList.add('dr'); $('#back').onclick = () => H.classList.remove('dr'); $('#drawer').onclick = () => H.classList.remove('dr');
  document.addEventListener('contextmenu', e => { if (e.target.tagName === 'IMG') e.preventDefault(); });

  /* 첫 화면 칸 */
  const yid = u => (String(u).match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/) || [])[1] || '';
  const W = {
    ticker: w => `<div class="tk" style="--s:${+w.spd || 52}s"><div>${`<span>${esc(w.text)} ✦ </span>`.repeat(2)}</div></div>`,
    img: w => { const a = (w.imgs && w.imgs.length ? w.imgs : [w.img]).filter(Boolean); return a.length < 2 ? `<img src="${img(a[0])}" alt="">` : `<span class="sl">${a.map((h, i) => `<img src="${img(h)}" alt="" class="${i ? '' : 'on'}">`).join('')}<button class="pv" aria-label="이전">‹</button><button class="nx" aria-label="다음">›</button><span class="dots">${a.map((h, i) => `<i class="${i ? '' : 'on'}"></i>`).join('')}</span></span>`; },
    text: w => `<p class="tx" style="${w.tsz ? `--ts:${+w.tsz}px;` : ''}${w.tc ? `color:${esc(w.tc)}` : ''}" data-ty="${w.anim ? 1 : ''}">${esc(w.text)}</p>`,
    bgm: w => { const t = [{ title: w.title, url: w.url }, ...(w.tracks || [])].filter(x => yid(x.url)); return `<div class="bgm"><span class="cov"><img src="https://i.ytimg.com/vi/${yid(t[0].url)}/mqdefault.jpg" alt="" onerror="this.remove()"></span><span class="m"><b>${esc(t[0].title)}</b><span class="eq"><i></i><i></i><i></i><i></i><i></i></span></span><button class="pb" aria-label="재생">▶</button></div><div class="trk">${t.map((x, i) => `<button data-y="${yid(x.url)}" class="${i ? '' : 'sel'}"><span class="n">${i + 1}</span><span class="t">${esc(x.title)}</span></button>`).join('')}</div>`; },
    menu: () => menu(),
    cnt: w => `<div class="cg" style="--ac:${esc(w.ac || 'var(--pri)')}"><div>${String(D.posts.filter(p => mine(p)).length).padStart(6, '0').split('').map(n => `<span>${n}</span>`).join('')}</div><p>POSTS &nbsp;·&nbsp; PHOTOS <b>${D.gal.filter(g => mine(g)).length}</b></p></div>`,
    search: () => `<form class="cap">⌕ <input name="q" autocomplete="off" placeholder="search" aria-label="찾기"><button aria-label="찾기">→</button></form>`,
    cal: () => `<div class="cal"></div>`
  };
  function calendar(e) {
    const p2 = n => String(n).padStart(2, '0'), n0 = new Date(), td = `${n0.getFullYear()}.${p2(n0.getMonth() + 1)}.${p2(n0.getDate())}`; let y = n0.getFullYear(), m = n0.getMonth();
    const go = pick => {
      const f = new Date(y, m, 1).getDay(), l = new Date(y, m + 1, 0).getDate(), on = d => D.posts.filter(p => p.d === d && mine(p)); let g = '<span></span>'.repeat(f);
      for (let i = 1; i <= l; i++) { const d = `${y}.${p2(m + 1)}.${p2(i)}`; g += `<span data-d="${d}" class="${d === td ? 'td' : ''}${on(d).length ? ' has' : ''}"><i>${i}</i></span>`; }
      e.innerHTML = `<div class="ch"><button data-n="-1" aria-label="이전 달">◀</button><b>${y}. ${p2(m + 1)}</b><button data-n="1" aria-label="다음 달">▶</button></div><div class="cw">${[...'SMTWTFS'].map(x => `<span>${x}</span>`).join('')}</div><div class="cd">${g}</div><div class="ct">${pick ? on(pick).map(p => `<a href="#${p.id}"><b>${pick.slice(5)}</b>${esc(p.t)}</a>`).join('') : '<p>— 표시일 없음 —</p>'}</div>`;
      e.querySelectorAll('[data-n]').forEach(b => b.onclick = () => { m += +b.dataset.n; if (m < 0) { m = 11; y--; } if (m > 11) { m = 0; y++; } go(); }); e.querySelectorAll('.has').forEach(b => b.onclick = () => go(b.dataset.d));
    }; go();
  }
  const live = () => { document.querySelectorAll('.cal').forEach(calendar); document.querySelectorAll('form.cap').forEach(f => f.onsubmit = e => { e.preventDefault(); find.q = f.q.value.trim(); location.hash = 'search'; }); };
  const LB = { bgm: 'NOW PLAYING', text: 1 };
  function widget(w) {
    if (!W[w.t]) return '';
    if (w.t === 'menu') return `<div class="menu">${menu()}</div>`;
    const l = w.label || (w.t === 'bgm' ? LB.bgm : w.t === 'text' ? w.title : '');
    const go = w.go && w.go.k === 'url' && /^https:/.test(w.go.v) ? w.go.v : '', tag = go ? 'a' : 'div';
    return `<${tag}${go ? ` href="${esc(go)}" target="_blank" rel="noopener"` : ''} class="w w-${w.t}${w.mhide ? ' mh' : ''}">${l ? `<p class="label">${esc(l)}</p>` : ''}${W[w.t](w)}</${tag}>`;
  }
  /* 첫 화면 맨 아래 사진 줄 (M.strip = 몇 장) · MORE = 이 모드 사진 전부 */
  const strip = () => { const x = M.strip && D.cats.find(c => c.x && mine(c)); return x ? `<div class="stp"><div class="sh"><h2>${esc(x.n)}</h2><a href="#c=${encodeURIComponent(x.n)}">MORE</a></div><div class="gal" style="--gc:${+M.strip}">${D.gal.filter(g => mine(g)).slice(0, M.strip).map(shot).join('')}</div></div>` : ''; };
  const shot = (x, i) => `<a data-i="${i}" data-g="${esc(x.i)}" data-gc="${esc(x.c)}"><img src="${th(x.i)}" alt="${esc(x.t)}" loading="lazy">${lock(x)}</a>`, shots = g => document.querySelectorAll('.gal a').forEach(a => a.onclick = () => box(g.map(x => x.i), +a.dataset.i));
  const flo = w => `<div class="wfl" style="left:${+w.fx}%;top:${(LT() ? 44 : 48) + +w.fy}px">${widget(w)}</div>`;
  let timers = [];
  function home() {
    const ph = PH.matches, list = LS(), s = LT() && ph ? [...(M.side || [])].sort((a, b) => (a.mo || 0) - (b.mo || 0)) : M.side || [], col = { l: '', c: '', r: '' }; let fl = '';
    s.forEach(w => { if (w.t === 'menu') { if (!ph) col[LM() ? w.col || 'l' : 'r'] += widget(w); } else if (ph) col.c += widget(w); else if (w.float) fl += flo(w); else col[list ? 'c' : w.col || 'c'] += widget(w); });
    $('#view').innerHTML = `<div id="home" class="${col.l ? '' : 'nl'} ${col.r ? '' : 'nr'}"><div class="hcol" id="hcol-l">${col.l}</div><div class="hcol" id="hcol-c">${col.c}</div><div class="hcol" id="hcol-r">${col.r}</div></div>${fl}${strip()}`; live(); shots(D.gal.filter(g => mine(g)));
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
  const byTag = (a, b) => { const o = M.tagOrder || [], i = o.indexOf(a), k = o.indexOf(b); return (i < 0 ? 999 : i) - (k < 0 ? 999 : k) || a.localeCompare(b, 'ko'); };
  const row = (p, hit) => `<li class="row" data-id="${p.id}"><span class="d">${md(p.d)}</span><span class="t">${esc(p.t)}${lock(p)}</span><span class="c">${(p.g || []).slice(0, 1).map(t => `<span class="g">${esc(t)}</span>`).join('')}${M.rowCat === false ? '' : esc(p.c)}</span>${M.rowThumb !== false ? T(p, 'th') : ''}${hit || ''}</li>`;
  const T = (p, c) => p.th && !p.ns ? `<img class="${c}" src="${th(p.th)}" alt="" loading="lazy"${p.tp ? ` style="object-position:${+p.tp[0]}% ${+p.tp[1]}%"` : ''}>` : '';
  const prof = (p, v) => { const pic = `<span class="pf-th">${T(p, 'pf-img')}</span>`, b = `<b>${esc(p.t)}${lock(p)}</b>`, tg = `<span class="pf-tg">${tags(p)}</span>`, d = `<i class="pf-dt">${md(p.d)}</i>`; return `<a class="pf-it" data-id="${p.id}">${v === 'circle' ? pic + b + tg : v === 'name' ? (T(p, 'pf-img') ? `<span class="pf-sw">${T(p, 'pf-img')}</span>` : '') + b + d : `${pic}<span class="pf-mt">${b}${p.s ? `<span class="pf-ln">${esc(p.s)}</span>` : ''}${tg}</span>${v === 'row' ? d : ''}`}</a>`; };
  /* 순서: 최신순(그대로) · 오래된순 · 카테고리에서 직접 정한 순서(ord · 새 글은 맨 위) */
  const lay = (c, l) => { if ((M.sort === 'old') !== (c.k === 'bk' && !!ls.get('lv_bko_' + L.key))) l = l.slice().reverse(); if (c.ord) { const o = new Map(c.ord.map((x, i) => [x, i])); l = [...l.filter(p => !o.has(p.id)), ...l.filter(p => o.has(p.id)).sort((a, b) => o.get(a.id) - o.get(b.id))]; } return l; };
  const pinned = p => `<a class="pin" data-id="${p.id}"><span class="tag">◈ PINNED</span><p class="t">${esc(p.t)}${lock(p)}</p>${p.x ? `<p class="ex">${esc(p.x.replace(/\s+/g, ' ').slice(0, 120))}</p>` : ''}<p class="meta">${esc(p.c)} · ${esc(p.d)}</p></a>`;
  /* 공지 (모양 s: box · line · pill · center · memo · led) */
  const line = t => esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\[([^\]\n]+)\]\((https?:\/\/[^\s)]+|#[^\s)]*)\)/g, (m, a, u) => `<a href="${u}"${u[0] === '#' ? '' : ' target="_blank" rel="noopener"'}>${a}</a>`).split(/\n+/).map(x => `<p>${x}</p>`).join('');
  const NK = c => 'lv_cn_' + L.key + '_' + c.n, note = c => { const n = c.nt; if (!n || !n.t || n.x && ls.get(NK(c)) === n.t) return ''; const s = n.s || 'box', tg = { pill: 'NOTICE', center: '✦ NOTICE ✦', led: '● NOTICE' }[s]; return `<div class="cnote cn-${s}">${tg ? `<span class="cn-tag">${tg}</span>` : ''}<div class="cn-tx">${line(n.t)}</div>${n.x ? '<i class="cn-x" role="button" aria-label="공지 닫기">✕</i>' : ''}</div>`; };
  const subs = c => { const p = c.dd ? c : D.cats.find(x => x.dd && (x.of || []).includes(c.n)); return p ? `<div class="subs">${[p, ...kids(p)].map(k => `<a href="#c=${encodeURIComponent(k.n)}" class="${k === c ? 'on' : ''}">${esc(k === p ? '전체' : k.n)}</a>`).join('')}</div>` : ''; };
  const mth = p => LT() && p.th && !p.ns;
  const memo = p => `<a class="memo-card${mth(p) ? ' has-mth' : ''}" data-id="${p.id}">${mth(p) ? T(p, 'mth') : ''}${M.memoNoTt ? '' : `<b class="mt">${esc(p.t)}${lock(p)}</b>`}<span class="mk">${M.memoNoTt ? lock(p) : ''}</span><p class="mx">${esc(p.x)}</p><span class="mf"><i>${esc(p.d.slice(2))}</i><span>전체 보기 →</span></span></a>`;
  /* 스레드 (c.k 'th' · 모양 c.tv: vav 프로필 · c 가운데 · card · sns · min · mag · glass · cmp) — 글 줄: tm 시각 · tx 글(html) · ph 사진 · r 사진 비율(w s v o) · up 이어 쓴 글의 부모 id */
  const ava = b => { const h = M.ava || D.ava || ((M.heroImgs || [])[0] || {}).img, n = M.name || D.name; return `<span class="thr-av${b ? '' : ' s'}">${h ? `<img src="${th(h)}" alt="">` : `<b>${esc([...n][0] || '♥')}</b>`}</span>`; };
  const thrIm = p => { const a = (p.ph || (p.tx == null && p.th ? [p.th] : [])).slice(0, 4); return a.length ? `<div class="thr-im n${a.length} r-${p.r || 'w'}">${a.map((h, i) => `<span class="tti"><img src="${img(h)}" alt="" loading="lazy" data-ph="${p.id}:${i}"></span>`).join('')}</div>` : ''; };
  const thr = (c, p, kids) => {
    const v = c.tv || 'vav', av = b => /^(vav|sns|glass)$/.test(v) ? ava(b) : '', md5 = x => x.d.slice(5), tx = x => `<div class="thr-tx">${x.tx != null ? x.tx : esc(x.x || x.t).replace(/\n/g, '<br>')}</div>`, tg = x => (x.g || []).length ? `<span class="thr-tg">${x.g.slice(0, 4).map(t => '#' + esc(t)).join(' ')}</span>` : '', more = x => X.thrOps ? X.thrOps(x) : '';
    return `<div class="thr-it" data-id="${p.id}">${av(1)}<div class="thr-bd">${v === 'min' || v === 'cmp' ? `<div class="thr-tm"><b>${esc(p.tm || md5(p))}</b><i>${esc(md5(p))}</i></div>` : ''}<div class="thr-nm"><b>${esc(M.name || D.name)}</b><i>${v === 'sns' ? esc(p.tm || md5(p)) : esc(p.d.slice(2)) + (p.tm ? ' · ' + esc(p.tm) : '')}</i>${lock(p)}</div>${tx(p)}${thrIm(p)}${tg(p)}${kids.map(k => `<div class="thr-sub" data-id="${k.id}">${av(0)}<div class="thr-bd"><div class="thr-nm"><i>${esc(k.tm || md5(k))} · 이어서</i>${lock(k)}</div>${tx(k)}${thrIm(k)}${tg(k)}${X.thrSub ? X.thrSub(k) : ''}</div></div>`).join('')}${more(p)}</div></div>`;
  };
  const sideOf = c => (M.side || []).filter(w => !w.home && !w.hid && !(LM() && w.float) && (w.t !== 'menu' || LM()) && (!c || (w.col || 'c') === c || LM() && c === 'r' && (w.col || 'c') === 'c')).map(widget).join('');
  const shell = (t, body) => `<div id="board" class="${LT() ? `${sideOf('l') ? 'bl' : ''} ${sideOf('r') ? 'br' : ''}` : ''}">${LT() && sideOf('l') ? `<div class="side-w">${sideOf('l')}</div>` : ''}<div id="main"><div class="sh"><h2>${esc(t)}</h2><a href="#">‹ ${esc(M.homeName || 'HOME')}</a></div>${body}</div>${LT() && sideOf('r') ? `<div class="side-w">${sideOf('r')}</div>` : ''}${LS() ? `<div class="side-w">${(M.side || []).filter(w => !w.home && !w.mhide).map(widget).join('')}</div>` : ''}</div>${LM() && !PH.matches ? (M.side || []).filter(w => w.float).map(flo).join('') : ''}`;
  const wire = () => document.querySelectorAll('[data-id]').forEach(e => e.onclick = v => { v.stopPropagation(); const t = v.target, h = t.dataset.ph && t.dataset.ph.split(':'), q = h && D.posts.find(p => p.id === h[0]); if (h) return box(q.ph || [q.th], +h[1]); if (t.closest('a[href]')) return; location.hash = e.dataset.id; });
  let pg = 0;
  function board(n, P) {
    pg = P || 0; const pager = k => k > 1 ? `<nav class="pg">${Array.from({ length: k }, (_, i) => `<button class="${i === pg ? 'on' : ''}">${i + 1}</button>`).join('')}</nav>` : '', turn = () => document.querySelectorAll('.pg button').forEach((e, i) => e.onclick = () => board(n, i));
    const c = n === '*' ? { n: D.all, k: 'list' } : cat(n), hd = note(c) + subs(c), end = () => { live(); const x = $('.cn-x'); if (x) x.onclick = () => { ls.set(NK(c), c.nt.t); x.parentNode.remove(); }; if (c.k === 'bk' && X.sec) { const b = document.createElement('button'), h = $('#main .sh h2'), K = 'lv_bko_' + L.key, o = (M.sort === 'old') !== !!ls.get(K); b.className = 'bk-so'; b.title = o ? '날짜순' : '최신순'; b.setAttribute('aria-label', b.title + ' · 누르면 바꿈'); b.innerHTML = `<svg viewBox="0 0 24 24"><path d="M8 5v14M4.5 ${o ? '8.5L8 5l3.5 3.5' : '15.5L8 19l3.5-3.5'}M14 7h6M14 12h4.5M14 17h3"/></svg>`; b.onclick = () => { ls.set(K, ls.get(K) ? '' : 1); board(n); }; h.append(b); }   // 비밀 카테고리: 최신순 ↔ 날짜순 (이 기기)
      if (X.board) X.board(c); if (P != null) scrollTo(0, $('#main').offsetTop - 20); }; lastList = '#c=' + encodeURIComponent(n);
    if (c.k === 'bk' && X.sec && X.bk) { const s = part(hash().slice(2))[1]; if (s) lastList += '/' + s; $('#view').innerHTML = shell(c.n, hd); live(); X.bk({ main: $('#main'), name: c.n, sub: s, posts: D.posts.filter(p => has(c, p)), rows: l => `<ul id="rows">${lay(c, l).map(p => row(p)).join('')}</ul>`, wire }); return; }
    if (c.k === 'gal') { const g = D.gal.filter(x => c.x ? mine(x) : x.c === n), gp = +M.galRows ? M.galRows * (M.galCols || 3) : 1e9, gn = Math.ceil(g.length / gp); $('#view').innerHTML = shell(c.n, hd + `<div class="gal">${g.slice(pg * gp, pg * gp + gp).map((x, i) => shot(x, pg * gp + i)).join('')}</div>${pager(gn)}`); turn(); shots(g); end(); return; }
    let all = lay(c, n === '*' ? D.posts.filter(p => mine(p)) : D.posts.filter(p => has(c, p))); const top = all.filter(p => p.pin), per0 = +M.per || D.per || 1e9; if (top.length) all = [...top, ...all.filter(p => !p.pin)];
    if (c.k === 'bk' && !X.sec) { $('#view').innerHTML = shell(c.n, hd + `<div class="bk-lock">${LOCK}<b>${BK}</b><p>주인만 볼 수 있어요.</p></div>`); end(); return; }
    if (c.k === 'prof' && all.length === 1 && c.one !== 0) { lastList = '#'; return post(all[0]); }
    if (c.k === 'th') { const ids = new Set(all.map(p => p.id)), rt = all.filter(p => !p.up || !ids.has(p.up)), per = per0; $('#view').innerHTML = shell(c.n, hd + (X.thTop ? X.thTop(c) : '') + (rt.length ? `<div class="thr thr-${c.tv || 'vav'}">${rt.slice(pg * per, pg * per + per).map(p => thr(c, p, all.filter(k => k.up === p.id).sort((a, b) => (a.d + (a.tm || '')).localeCompare(b.d + (b.tm || ''))))).join('')}</div>` : '<p class="none">아직 글이 없습니다.</p>') + pager(Math.ceil(rt.length / per))); turn(); wire(); end(); return; }
    const ts = c.k === 'memo' ? [] : [...new Set(all.flatMap(p => p.g || []))], tg = c.tg ? c.tg.filter(t => ts.includes(t)) : ts; if (c.tg); else if (LT()) tg.sort(byTag); else tg.sort((a, b) => a.localeCompare(b, 'ko')); if (!tg.includes(tag)) tag = '';
    const ps = c.ps || 'card', flat = c.k === 'list' || c.k === 'bk' || ps === 'list' && c.k === 'prof', ph = flat && !tag ? top.map(pinned).join('') : '';
    const fa = tag ? all.filter(p => (p.g || []).includes(tag)) : ph ? all.filter(p => !p.pin) : all, per = c.k === 'memo' && +M.memoRows ? M.memoRows * (M.memoCols || 3) : per0, np = Math.ceil(fa.length / per), a = fa.slice(pg * per, pg * per + per);
    const b = !a.length ? ph ? '' : '<p class="none">아직 글이 없습니다.</p>' : c.k === 'prof' && !flat ? `<div class="pf-list pf-${ps}" data-cat="${esc(n)}">${a.map(p => prof(p, ps)).join('')}</div>` : c.k === 'memo' ? `<div class="memo-grid">${a.map(memo).join('')}</div>` : `<ul id="rows">${a.map(p => row(p)).join('')}</ul>`;
    $('#view').innerHTML = shell(c.n, hd + (tg.length ? `<div id="tags">${['', ...tg].map(t => `<span data-t="${esc(t)}" class="${t === tag ? 'on' : ''}">${esc(t || '전체')}</span>`).join('')}</div>` : '') + ph + b + pager(np));
    turn();
    document.querySelectorAll('#tags span').forEach(e => e.onclick = () => { tag = e.dataset.t; board(n); }); wire(); end();
  }

  /* 찾기 — 이 블로그 글만 */
  async function find() {
    lastList = '#search'; $('#view').innerHTML = shell('SEARCH', `<input id="q" type="search" placeholder="제목 · 내용 · #태그" autocomplete="off"><div id="res"></div>`);
    const q = $('#q'); q.value = find.q || ''; if (!PH.matches) q.focus();
    const go = async () => {
      const v = find.q = q.value.trim(), k = v.toLowerCase(), R = $('#res'); if (!k) { R.innerHTML = ''; return; }
      if (!sea) { R.innerHTML = '<p class="none">찾는 중…</p>'; try { sea = await js('search.json'); } catch (e) { sea = {}; } if (X.sea) sea = await X.sea(sea); if (find.q !== v || !$('#res')) return; }
      const r = D.posts.map(p => { const T = (p.t + ' ' + (p.s || '')).toLowerCase(), b = sea[p.id] || p.x || '', i = b.toLowerCase().indexOf(k); if (k[0] === '#' ? !(p.g || []).some(t => ('#' + t).toLowerCase().includes(k)) : !T.includes(k) && i < 0) return ''; const h = i < 0 || k[0] === '#' ? '' : `<span class="hit">…${esc(b.slice(Math.max(0, i - 28), i))}<mark>${esc(b.slice(i, i + k.length))}</mark>${esc(b.slice(i + k.length, i + k.length + 60))}…</span>`; return row(p, h); }).filter(Boolean);
      R.innerHTML = r.length ? `<ul id="rows">${r.join('')}</ul>` : '<p class="none">찾는 글이 없어요.</p>'; wire();
    };
    let t; q.oninput = () => { clearTimeout(t); t = setTimeout(go, 160); }; if (q.value) go();
  }

  /* 글 */
  async function post(p) {
    const key = location.hash, wd = p.h && !LT(), sl = LT() ? sideOf('l') : '', sr = LT() ? sideOf('r') : '', sd = sl || sr, sib = D.posts.filter(x => x.c === p.c && (x.bg || '') === (p.bg || '') && !x.td === !p.td), nn = x => esc(x.au ? x.d : x.t), home = lastList || '#c=' + encodeURIComponent(up(p.c)) + (p.bg ? '/' + p.bg : ''), i = sib.indexOf(p), N = sib[i - 1], O = sib[i + 1];
    $('#view').innerHTML = `${sd ? `<div id="board" class="${sl && 'bl'} ${sr && 'br'}">${sl && `<div class="side-w">${sl}</div>`}<div id="main">` : `<div id="board" class="${wd ? 'full' : ''}" style="display:block;${wd ? 'max-width:none' : 'max-width:1000px'}">`}<a class="bk" href="${home}">‹ BACK</a><article class="${wd ? 'wide' : 'post'}">${wd ? '' : `<button class="aa" title="글자 크기">Aa</button><p id="pv-meta">${p.bg != null ? '' : esc(p.c) + ' · '}${esc(p.d)}${p.q ? ` <small>채팅한 날 ${esc(p.q)}</small>` : ''}</p>`}<h1 id="pv-title">${esc(p.t)}${lock(p)}</h1>${p.s && !wd ? `<p id="pv-subt">${esc(p.s)}</p>` : ''}<div id="pv-body"></div></article><div class="nav">${N ? `<a href="#${N.id}">‹ ${nn(N)}</a>` : '<i></i>'}${O ? `<a href="#${O.id}">${nn(O)} ›</a>` : ''}</div>${sd ? `</div>${sr && `<div class="side-w">${sr}</div>`}` : ''}</div>`; live();
    $('#dock').innerHTML = `<a href="#"><b>⌂</b>홈</a><a href="${home}"><b>☰</b>목록</a><a data-k="aa"><b>Aa</b>읽기</a><a data-k="up"><b>↑</b>맨 위</a>${O ? `<a href="#${O.id}"><b>→</b>다음 글</a>` : ''}`; $('#dock').classList.add('on');
    let b, mk; try { const o = p.b != null ? p : await (X.body ? X.body(p) : js(`p/${p.id}.json`)); b = o.b; mk = o.mk; if (X.pg) b = await X.pg(b).catch(() => b); } catch (e) { b = '<p>글을 불러오지 못했어요.</p>'; } if (location.hash !== key) return;
    if (X.locked && X.locked(p, $('#pv-body'))) return dock(null);
    const done = (root, doc) => { if (X.posted) X.posted(p, root, doc, mk); else if (mk) import(new URL('marks.js?v=2', ME)).then(m => m.paint(root, mk, !LT())); };
    b = b.replace(/IMG\/(\w+)\.webp/g, (m, h) => img(h)); const box0 = $('#pv-body');
    const size = d => { const n = Math.max(-2, Math.min(6, d)); ls.set('lv_fz', n); H.style.setProperty('--fz', n + 'px'); const w = $('#pv-body iframe')?.contentDocument; if (w) { w.body.style.zoom = 1 + n * .06; fit(); } };
    let fit = () => { };
    if (p.h) {
      const f = document.createElement('iframe'); f.title = p.t; f.setAttribute('sandbox', 'allow-same-origin allow-popups allow-popups-to-escape-sandbox'); f.scrolling = 'no';
      f.srcdoc = `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><base target="_blank">${FONTS}<style>body{margin:0;color:${LT() ? M.pvBodyC || '#48484a' : '#d6d6d6'};font:300 ${LT() ? (PH.matches ? '15px/2.05' : (M.postFs || 13) + 'px/2.05') : '14px/1.9'} ${M.font === 'serif' ? '"Noto Serif KR",' : ''}"Pretendard Variable",Pretendard,"Noto Sans KR",sans-serif;word-break:keep-all;overflow-wrap:anywhere}img{max-width:100%;height:auto${LT() ? ';border-radius:10px;margin:8px 0' : ''}}</style>${b}<style>html,body{height:auto!important;min-height:0!important}body{display:flow-root!important}</style>`;
      fit = () => { const w = f.contentDocument; if (!w || !w.body) return; const B = w.body, m = getComputedStyle(B), h = Math.ceil(Math.max(B.getBoundingClientRect().height, B.scrollHeight) + (parseFloat(m.marginTop) || 0) + (parseFloat(m.marginBottom) || 0)); if (Math.abs(h - f.offsetHeight) > 1) f.style.height = Math.max(20, h) + 'px'; };
      f.onload = () => { const w = f.contentDocument; done(w.body, w); new ResizeObserver(fit).observe(w.body); w.addEventListener('load', fit, true); w.fonts && w.fonts.ready.then(fit); size(+ls.get('lv_fz') || 0); fit(); w.addEventListener('click', e => pics(e, w)); }; box0.append(f); const wait = setInterval(fit, 120); timers.push(wait); f.addEventListener('load', () => clearInterval(wait));
    } else { box0.innerHTML = b; wideHtml(box0); done(box0, document); box0.addEventListener('click', e => pics(e, box0)); box0.querySelectorAll('a[href]').forEach(a => { a.target = '_blank'; a.rel = 'noopener'; }); }
    dock(p.h ? () => { const v = (+ls.get('lv_fz') || 0) + 1; size(v > 4 ? -1 : v); } : reading(p, box0));
  }
  const dock = f => { const aa = $('.post .aa'), k = $('#dock [data-k=aa]'); if (aa) { aa.onclick = f; aa.hidden = !f; } k.onclick = f; k.hidden = !f; $('#dock [data-k=up]').onclick = () => scrollTo({ top: 0, behavior: 'smooth' }); };
  /* 읽기 (html 아닌 글): 보기 설정 카드 = 케덕 엔진 readView 그대로 · 이 블로그 글 전부 · 이 기기에만 (localStorage lv_rv_<블로그> = 기본과 다른 칸만) */
  /* 티팟 백업 글 안 html (배경 · 테두리 · 자기 여백이 있는 덩어리) = html 글처럼 양옆 끝까지 (폰 = 화면 끝 · 넓은 화면 = 카드 끝) · 상태창 카드와 맨 글자 html 은 그대로 */
  function wideHtml(r) {
    r.querySelectorAll('.tp-t .html-block').forEach(b => {
      const e = [...b.querySelectorAll(':scope>*')].flatMap(x => /^tp-s/.test(x.className) ? [...x.children] : [x]).filter(x => x.tagName !== 'STYLE'); if (!e.length || e.some(x => /^(apl|apg|pp|pg)$/.test(x.className) || x.tagName === 'DETAILS' && /color-mix/.test(x.getAttribute('style') || ''))) return;
      if (e.some(x => { const c = getComputedStyle(x); return c.backgroundImage !== 'none' || !/^(transparent|rgba\(.*, 0\))$/.test(c.backgroundColor) || parseFloat(c.paddingLeft) > 7 || parseFloat(c.borderLeftWidth) > 0 && c.borderLeftStyle !== 'none'; })) b.classList.add('tp-w');
    });
    r.querySelectorAll('.tp-me').forEach(m => { if (m.children.length && [...m.children].every(x => x.classList.contains('tp-w'))) m.classList.add('tp-mw'); });
  }
  const RV = 'lv_rv_' + L.key;
  function reading(p, e) {
    H.style.removeProperty('--fz'); const def = { fs: Math.round(parseFloat(getComputedStyle(e).fontSize) * 2) / 2 || 14, lh: 2.05, ls: 0, gn: p.w ? .7 : 1, gp: 1, sx: 0, ff: 'sans', ta: 'left' };
    let base = {}; try { base = JSON.parse(ls.get(RV) || '{}') || {}; } catch (x) { } const own = !!X.saveVw && !!p.k && (cat(p.c) || {}).k === 'bk';   // own = ♥(백업) 글: 드림홈처럼 기본 + 이 글만 (저장소에 잠가서)
    if (own && X.vw()) base = X.vw(); let only = p.vw || {}, v = Object.assign({}, base, only);
    const wear = async () => {
      const S = e.style, u = (k, t) => v[k] == null ? '' : v[k] + t; e.classList.toggle('rv', Object.keys(v).length > 0); S.fontSize = u('fs', 'px'); S.lineHeight = u('lh', ''); S.letterSpacing = u('ls', 'em'); S.textAlign = v.ta || ''; S.paddingLeft = S.paddingRight = u('sx', 'px'); S.setProperty('--r-sx', u('sx', 'px') || '0px'); S.color = v.nc || '';
      ['gn', 'gp'].forEach(k => S.setProperty('--r-' + k, (v[k] == null ? def[k] : v[k]) + 'em')); S.fontFamily = ''; if (v.ff && v.ff !== 'sans') { const K = await import(new URL('../caveduck/kit.js?v=14', ME)); if (K.FONTS[v.ff]) { K.fontLoad(v.ff); S.fontFamily = K.FONTS[v.ff][1]; } }
    }; wear();
    return async () => {
      if (document.querySelector('.cv-vw')) return; H.dataset.theme = LT() ? 'light' : 'dark'; const css = h => document.querySelector(`link[href*="${h}"]`) ? 0 : new Promise(ok => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = new URL('../' + h + '?v=lv2', ME); l.onload = l.onerror = ok; document.head.append(l); });
      const none = !window.ghdb && (window.ghdb = { repo: () => ({ readJSON: async (a, f) => f }), makeRepo: () => ({}), hasToken: () => false }), [m] = await Promise.all([import(new URL('../caveduck/caveduck.js?v=lv98', ME)), css('caveduck/base.css'), css('caveduck/caveduck.css')]); if (none && window.ghdb === none) delete window.ghdb;
      if (!own) return m.readView({ title: '보기 설정', sub: '이 블로그 글 전부 · 이 기기에만', def, v: base, done: d => { base = d; v = Object.assign({}, base, only); if (Object.keys(d).length) ls.set(RV, JSON.stringify(d)); else ls.set(RV, ''); wear(); } });
      // 이 글만 ↔ 기본: 단추로 오가는 동안 바꾼 것은 둘 다 들고 있다가 저장 누르면 같이 저장
      const now = { post: only, base }, open = k => { const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b); m.readView({ title: k === 'post' ? '이 글 보기 설정' : '기본 보기 설정', sub: k === 'post' ? '이 글만 · 다른 글은 기본 그대로' : p.c + ' 글 전부 · 이 글만 따로 바꾼 칸은 그대로', tabs: [['post', '이 글만', k === 'post'], ['base', '기본', k === 'base']], def: k === 'post' ? Object.assign({}, def, now.base) : def, v: now[k],
        tab: (n, d) => { now[k] = d; open(n); }, done: async d => { now[k] = d; const o = {}; if (!eq(now.post, only)) o.post = now.post; if (!eq(now.base, base)) o.base = now.base; if (!o.post && !o.base) return; only = now.post; base = now.base; v = Object.assign({}, base, only); wear(); await X.saveVw(p.id, o); } }); }; open('post');
    };
  }
  const pics = (e, r) => { if (e.target.tagName !== 'IMG' || e.target.closest('a')) return; const a = [...r.querySelectorAll('img')].map(x => hOf(x.src)).filter(Boolean), h = hOf(e.target.src); if (h) box(a, a.indexOf(h)); };
  function box(a, i) {
    const e = document.createElement('div'); e.id = 'lb'; const s = n => { i = (n + a.length) % a.length; e.querySelector('img').src = img(a[i]); }, off = () => { e.remove(); removeEventListener('keydown', k); }, k = x => { if (x.key === 'Escape') off(); if (x.key === 'ArrowLeft') s(i - 1); if (x.key === 'ArrowRight') s(i + 1); };
    e.innerHTML = `<img alt="">${a.length > 1 ? '<button class="p" aria-label="이전">‹</button><button class="n" aria-label="다음">›</button>' : ''}`; document.body.append(e); s(i); addEventListener('keydown', k); box.off = off;
    let x0; e.addEventListener('touchstart', t => x0 = t.touches[0].clientX, { passive: true }); e.addEventListener('touchend', t => { const d = t.changedTouches[0].clientX - x0; if (Math.abs(d) > 45) s(i + (d < 0 ? 1 : -1)); });
    e.onclick = x => { const b = x.target.closest('button'); if (b) s(i + (b.className === 'n' ? 1 : -1)); else off(); };
  }

  /* 주소 */
  const hash = () => { try { return decodeURIComponent(location.hash.slice(1)); } catch (e) { return ''; } };
  const part = n => { const i = n.lastIndexOf('/'), c = i > 0 && !cat(n) && cat(n.slice(0, i)); return c && c.k === 'bk' ? [c.n, n.slice(i + 1)] : [n, '']; };   // ♥/묶음 = 비밀 카테고리 안 채팅방 (tp-list.js)
  const here = () => { const h = hash(); return h.startsWith('c=') ? part(h.slice(2))[0] : up(D.posts.find(p => p.id === h)?.c || ''); };
  function draw(keep) {
    timers.forEach(clearInterval); timers = []; document.querySelector('#lb') && box.off && box.off(); $('#dock').classList.remove('on'); H.classList.remove('dr');
    const h = hash(), c = here(), p = D.posts.find(x => x.id === h), C = h.startsWith('c=') && cat(c);
    const ok = m => p ? mine(p, m) : !C || (C.x || C.sub ? mine(C, m) : catsIn(m).includes(C)); if (!ok(M)) { const o = ORD.find(k => ok(D.modes[k])); if (o) setMode(o); }   // 다른 모드 글 · 카테고리 주소로 오면 그 모드로
    const all = D.all && h === 'c=*'; H.classList.toggle('in-home', !p && !cat(c) && !all && h !== 'search');
    if (p) post(p); else if (h.startsWith('c=') && (cat(c) || all)) board(c); else if (h === 'search') find(); else { lastList = ''; home(); }
    document.querySelectorAll('[data-c]').forEach(a => a.classList.toggle('on', a.dataset.c === (h === 'search' ? '\u0000' : c)));
    document.title = p ? `${p.t} · ${M.name || D.name}` : M.name || D.name; if (!keep) scrollTo(0, 0); if (X.drawn) X.drawn();
  }
  if (D.css) { const s = document.createElement('style'); s.id = 'user-css'; s.textContent = await (await fetch(at('user.css'))).text(); document.head.append(s); }
  if (TP) { const c = D.cats.find(x => x.k === 'bk'); if (c) { history.replaceState(null, '', location.pathname + location.search + '#c=' + encodeURIComponent(c.n)); TP.then(m => m && m.at(c.n)); } }
  /* 들어오는 화면 (글 주소로 바로 오면 건너뜀 · 이 창에서 한 번만) */
  const GK = 'lv_in_' + L.key; let seen; try { seen = sessionStorage.getItem(GK); } catch (e) { }
  if (D.gate && !seen && !hash() && D.modes[mode].enterImg) {
    M = D.modes[mode]; const g = document.createElement('div'); g.id = 'gate';
    g.innerHTML = `<div class="gc" style="background-image:url('${img(M.enterImg)}')"></div><div class="gb"><p class="go">[SYS] ${esc(D.gate.over)} — ACCESS CONTROL</p><h1>${esc(D.name)}</h1><p class="gt">${esc(M.enterText)}</p><button>[ ${esc(D.gate.go)} ]</button></div>`;
    document.body.append(g); H.classList.add('gated'); g.querySelector('button').onclick = () => { try { sessionStorage.setItem(GK, 1); } catch (e) { } g.classList.add('off'); H.classList.remove('gated'); setTimeout(() => g.remove(), 420); if (!hash()) { timers.forEach(clearInterval); timers = []; home(); } };
  }
  skin(); addEventListener('hashchange', () => draw()); PH.addEventListener('change', () => { extra(); draw(true); }); draw();
  /* 관리: 이 기기에 bang 토큰이 있을 때만 (#login = 토큰 넣기) */
  const boss = () => import(new URL('admin.js?v=46', ME)).then(m => m.start({ X, tp: TP, D, L, at, js, esc, ls, draw, has, up, mine, cat, part, hash, skin, IC, LT, ava, hOf, get M() { return M; }, get last() { return lastList; }, redo: () => { sea = null; draw(true); } })).catch(e => { console.error('[luvlog]', e); if (TP) TP.then(m => m && m.no('러브로그를 못 열었어요 · ' + (e && e.message || e), { b: '새로고침', f: () => location.reload() })); });
  { const s = document.createElement('script'); s.src = new URL('../scroll-hide.js?v=2', ME); document.head.append(s); }   // 아래 줄(#dock)도 스크롤 내리면 숨김
  { const s = document.createElement('script'); s.src = new URL('../hit.js?v=2', ME); document.head.append(s); }   // 방문 기록 (주인 기기는 안 셈)
  if (ls.get('bang_gh_token') || hash() === 'login') boss(); else { if (TP) TP.then(m => m && m.no('이 기기는 러브로그 로그인이 안 돼 있어요', { b: '로그인', f: () => { location.hash = 'login'; } })); addEventListener('hashchange', function f() { if (hash() === 'login') { removeEventListener('hashchange', f); boss(); } }); }
})();
