/* ==========================================================================
   write-live.js — 글쓰기 '보면서 쓰기' (write.js 가 부름 · bang · white · 러브로그 같이)
   줄 편집 = caveduck/note-edit.js (손댄 줄만 다시 씀 · 나머지는 원문 그대로 → 저장 형식은 마크다운과 똑같음)
   여기 있는 것 = 글쓰기용 규칙: 대사 · 나레이션 줄(kind) · 카드로 볼 덩어리(group · card) · 드래그 서식 바 · 빈 줄 '/' 넣기 메뉴 · 찾기
   open({ box, wr 글쓰기 화면, src, chars(), img(주소) → 주소, note(글), change(), tp, items, pick(이름), color(단추, 'c'|'h'), link() }) → 편집기
     tp = 하비에르 대사 글 { color(이름) → 색, names:[이름], card(원문, 글 전체) → html | null } (admin.js live) · 없으면 null
   ========================================================================== */
import { mount } from './caveduck/note-edit.js?v=2';
import { G, B, fmtBtns, eraseBtn, IC_HL } from './caveduck/kit.js?v=13';
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const MSG = /^\s*\[[^:\]\n]{1,20}[:：]/, END = /\]\s*$/, STAT = /^\s*<([A-Z][A-Za-z0-9]*)\s/, KW = /^\s*\{\{\s*img\s*::[^{}]*\}\}\s*$/i, HTML = /^\s*<(div|section|article|details|table|figure|center|style|svg|ul|ol|blockquote)\b/i;
const DL = /^((?:\*\*([^*\n]+)\*\*|(\p{L}[^|｜│"“”‘’*\n<>:]{0,40}?))\s*[|｜│]\s*)(?=["“])/u;

/* i 번째 줄부터 카드 하나로 볼 줄 수 (0 = 카드 아님) */
function group(tp) {
  return (L, i) => {
    const t = L[i], till = (re, from) => { for (let j = from; j < L.length; j++) if (re.test(L[j])) return j - i + 1; return 0; };
    if (/^\s*```/.test(t)) return till(/^\s*```\s*$/, i + 1);
    if (/^\s*\+\+\+\s+\S/.test(t)) { let n = 0; for (let j = i; j < L.length; j++) { if (/^\s*\+\+\+\s+\S/.test(L[j])) n++; else if (/^\s*\+\+\+\s*$/.test(L[j]) && !--n) return j - i + 1; } return 0; }
    if (MSG.test(t)) {   // 이어진 메시지 · 사이의 @@ 까지 한 묶음
      let e = i; while (e < L.length && !END.test(L[e])) e++; if (e >= L.length) return 0;
      for (let j = e + 1; j < L.length; j++) { if (!L[j].trim() || /^\s*@@/.test(L[j])) continue; if (!MSG.test(L[j])) break; let k = j; while (k < L.length && !END.test(L[k])) k++; if (k >= L.length) break; e = j = k; }
      return e - i + 1;
    }
    if (/^\s*♪\s*.*\|\s*https?:\/\/\S+\s*$/.test(t)) return 1;
    if (!tp) return 0;
    if (KW.test(t)) return 1;
    if (STAT.test(t)) { const s = L.slice(i).join('\n'), m = /^\s*<[A-Z][A-Za-z0-9]*\s(?:"[^"]*"|[^">])*>/.exec(s); return m && m[0].includes('=') ? m[0].split('\n').length : 0; }
    const h = HTML.exec(t); if (h) { let n = 0; const re = new RegExp('<(/?)' + h[1] + '\\b[^>]*?(/?)>', 'gi'); for (let j = i; j < L.length; j++) { for (const m of L[j].matchAll(re)) { if (m[1]) n--; else if (!m[2]) n++; } if (n <= 0) return j - i + 1; } }
    return 0;
  };
}

export function open(o) {
  const T = window.bangText, tp = o.tp, W = o.wr, PIC = /!\[[^\]]*\]\([^)\s]*\)/, tone = { 민트: 'm', 핑크: 'p', 모브: 'o' };
  const role = () => new RegExp('^(' + ['민트', '핑크', '모브', ...Object.keys(o.chars() || {})].filter((v, i, a) => v && a.indexOf(v) === i).map(n => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')\\s*[:：]\\s?');
  function kind(t, who) {
    let m; if (tp && (m = DL.exec(t))) { const n = (m[2] || m[3]).trim(); return { k: 'k-dl', p: m[1], n, who: n, c: tp.color(n) }; }
    if (tp && who && (m = /^((?:<br\s*\/?>\s*)?\()[\s\S]*\)$/i.exec(t))) return { k: 'k-tr', p: m[1], z: ')', c: tp.color(who) };
    if (tp && /^["“]/.test(t)) return { k: '', who: 'Javier' };   // 이름 없는 대사 = 변환기처럼 하비에르
    if ((m = role().exec(t))) { const c = (o.chars() || {})[m[1]] || {}, k = tone[m[1]]; return { k: 'k-say', p: m[0], n: k ? '' : c.name || m[1], c: `var(--wr-${k || 'o'})` }; }
    if (/^\*(?!\*)/.test(t) && /^\*[^*\s][^*]*\*$/.test(t.replace(/\*\*([^*]+)\*\*/g, '$1'))) return { k: 'k-nar', p: '*', z: '*' };
    return null;
  }
  const paint = el => el.querySelectorAll('[data-src],[data-bg]').forEach(x => { if (x.nodeName !== 'IMG' && !x.dataset.bg) return; const u = x.dataset.src || x.dataset.bg; Promise.resolve(o.img(u)).then(v => { if (!v) return; if (x.nodeName === 'IMG') x.src = v; else x.style.backgroundImage = `url("${v}")`; }).catch(() => { }); });
  function frame(h) {   // html 은 따로 된 틀 안에 (글쓰기 화면을 못 건드리게 · 스크립트 안 돎)
    const f = document.createElement('iframe'), dk = document.documentElement.dataset.theme === 'dark'; f.setAttribute('sandbox', 'allow-same-origin'); f.scrolling = 'no'; f.srcdoc = `<meta charset="utf-8"><style>body{margin:0;font:14px/1.8 Pretendard,-apple-system,sans-serif;color:${dk ? '#ececec' : '#2c2c2e'}}img{max-width:100%;height:auto}</style>${h}`;
    f.onload = () => { const d = f.contentDocument, fit = () => { f.style.height = Math.max(24, d.documentElement.scrollHeight) + 'px'; }; fit(); d.addEventListener('toggle', () => { f.style.height = '0'; fit(); }, true); d.addEventListener('load', fit, true); }; return f;
  }
  async function card(src, box) {
    let h = null; if (tp) try { h = await tp.card(src, E ? E.value() : o.src); } catch (e) { console.warn('[write] 카드', e); }
    if (h) box.innerHTML = h; else { const r = T.render(src, { chars: o.chars() }); box.innerHTML = '<div class="tx">' + r.html + '</div>'; box.querySelectorAll('.tx-html').forEach(x => x.append(frame(r.blocks[+x.dataset.b]))); }
    if (!box.textContent.trim() && !box.querySelector('img,iframe,hr')) box.innerHTML = `<pre>${esc(src)}</pre>`; paint(box);
  }
  o.box.innerHTML = ''; const el = document.createElement('div'); el.className = 'wr-ne'; o.box.append(el);
  let E = null; E = mount(el, o.src, { para: 1, runs: s => T.inline(s), isRaw: t => PIC.test(t) || /^(\+\+\+|```)/.test(t) || MSG.test(t), note: o.note, paint, kind, group: group(tp), card, scroll: W, files: 1, change: () => { if (E) { ph(); o.change(); } } });
  const ph = () => { const b = E.blocks(); el.classList.toggle('mt', b.length === 1 && E.blank(b[0])); }; ph();
  el.addEventListener('click', e => { if (e.target.closest('.ne-cv a')) e.preventDefault(); });

  /* ---------- 드래그 서식 바 ---------- */
  const fb = document.createElement('div'); fb.className = 'wr-fb'; fb.hidden = true;
  const LK = '<svg viewBox="0 0 24 24"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/></svg>';
  fb.innerHTML = G(fmtBtns()) + G(B('act', 'color', '<span class="wr-fa">A</span>', '', ' aria-label="글자색"') + B('act', 'hl', IC_HL, '', ' data-col="h" aria-label="형광"')) + G(B('act', 'link', LK, '', ' aria-label="링크"') + eraseBtn()); W.append(fb);
  const coarse = matchMedia('(pointer: coarse)').matches; let held = false; const tb = W.querySelector('.wr-tb');
  function place() {
    const s = getSelection(), k = E.sel(); if (held || !k || k.flat || !s.rangeCount || !String(s).trim() || el.querySelector('textarea:focus')) { fb.hidden = true; return; }
    const r = s.getRangeAt(0).getBoundingClientRect(); if (!r.width && !r.height || r.bottom < tb.getBoundingClientRect().bottom || r.top > innerHeight - 40) { fb.hidden = true; return; }
    fb.hidden = false; const w = fb.offsetWidth, h = fb.offsetHeight, up = r.top - h - 8; let y = coarse ? r.bottom + 14 : up; if (!coarse && up < Math.max(56, tb.getBoundingClientRect().bottom + 4)) y = r.bottom + 8; if (coarse && y + h > innerHeight - 90) y = Math.max(60, r.top - h - 52);   // 휴대폰: 기기 복사 메뉴가 위에 떠서 아래로
    fb.style.left = Math.max(8, coarse ? 0 : el.getBoundingClientRect().left - 6, Math.min(r.left + r.width / 2 - w / 2, innerWidth - w - 8)) + 'px'; fb.style.top = y + 'px';
  }
  let ft = 0; const soon = () => { clearTimeout(ft); ft = setTimeout(place, 60); };
  const down = e => { if (e.pointerType === 'mouse' && el.contains(e.target)) { held = true; fb.hidden = true; } }, upp = () => { if (held) { held = false; soon(); } };
  fb.addEventListener('mousedown', e => e.preventDefault()); fb.addEventListener('pointerdown', e => e.preventDefault());
  fb.addEventListener('click', e => {
    e.stopPropagation(); const b = e.target.closest('[data-act]'); if (!b) return; const a = b.dataset.act; E.keep();
    if (/^f[bius]$/.test(a)) E.act(a[1]); else if (a === 'erase') E.css(); else if (a === 'color') o.color(b, 'c'); else if (a === 'hl') o.color(b, 'h'); else if (a === 'link') o.link();
  });

  /* ---------- 빈 줄에서 '/' = 넣기 메뉴 ---------- */
  const sl = document.createElement('div'); sl.className = 'wr-sl'; sl.hidden = true; W.append(sl); let on = 0, list = [], at = null;
  const items = () => (tp ? tp.names.map(n => { const f = n.toLowerCase().split(' ')[0], u = E.blocks().map(b => b.dataset.n).find(x => x && x.toLowerCase().split(' ')[0] === f); return ['dl:' + (u || n), (u || n) + ' 대사', '이름 대사 ' + (n.toLowerCase())]; }) : []).concat(o.items);   // 이름은 이 글에서 쓰던 그대로
  function slash() {
    const s = E.sel(), t = s && s.flat && !E.kindOf(s.b) && !s.b.classList.contains('ne-a') ? E.txt(s.b) : '', m = /^\/(\S*)$/.exec(t); if (!m || s.i !== t.length) { sl.hidden = true; return; }
    const q = m[1].toLowerCase(); list = items().filter(x => !q || (x[1] + ' ' + (x[2] || '')).toLowerCase().includes(q)); if (!list.length) { sl.hidden = true; return; }
    at = s.b; on = Math.min(on, list.length - 1); if (!q) on = 0; draw(); sl.hidden = false; const r = at.getBoundingClientRect(), h = sl.offsetHeight; sl.style.left = Math.max(8, Math.min(r.left, innerWidth - sl.offsetWidth - 8)) + 'px'; sl.style.top = (r.bottom + 6 + h > innerHeight - 70 && r.top - h - 6 > 8 ? r.top - h - 6 : r.bottom + 6) + 'px';
  }
  const draw = () => { sl.innerHTML = list.map((x, i) => `<button type="button" data-i="${i}" class="${i === on ? 'on' : ''}">${esc(x[1])}</button>`).join(''); const b = sl.children[on]; if (b) sl.scrollTop = Math.max(0, b.offsetTop - sl.clientHeight + b.offsetHeight + 6); };
  function pick(i) { const x = list[i]; sl.hidden = true; if (!x || !at || !at.isConnected) return; const r = at.getBoundingClientRect(); E.swap(at, 0, E.txt(at).length, ''); E.keep(); o.pick(x[0], { getBoundingClientRect: () => r }); }
  sl.addEventListener('mousedown', e => e.preventDefault()); sl.addEventListener('click', e => { e.stopPropagation(); const b = e.target.closest('[data-i]'); if (b) pick(+b.dataset.i); });
  el.addEventListener('keydown', e => {
    if (e.target.nodeName === 'TEXTAREA') { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); e.target.closest('.ne-l').querySelector('[data-n=ed]').click(); } return; }
    if (!sl.hidden && !e.isComposing) { const n = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (n) { e.preventDefault(); on = (on + n + list.length) % list.length; return draw(); } if (e.key === 'Enter' || e.key === 'Tab') { e.preventDefault(); return pick(on); } if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); sl.hidden = true; return; } }
    if ((e.metaKey || e.ctrlKey) && !e.altKey) { const k = e.key.toLowerCase(); if (k === 'z' || k === 'y') { e.preventDefault(); return E.act(k === 'y' || e.shiftKey ? 'redo' : 'undo'); } if (/^[biu]$/.test(k)) { e.preventDefault(); return E.act(k); } }
  });
  const undo = e => { if (e.target === document.body && (e.metaKey || e.ctrlKey) && /^[zy]$/i.test(e.key)) { e.preventDefault(); E.act(e.shiftKey || /y/i.test(e.key) ? 'redo' : 'undo'); } }; document.addEventListener('keydown', undo);   // 사진을 끌거나 뺀 바로 다음 (글칸 밖)
  el.addEventListener('input', () => slash()); const selc = () => { soon(); if (!sl.hidden) { const s = E.sel(); if (!s || s.b !== at) sl.hidden = true; } };
  document.addEventListener('selectionchange', selc); W.addEventListener('scroll', soon, { passive: true }); W.addEventListener('pointerdown', down); addEventListener('pointerup', upp);

  /* ---------- 찾기 ---------- */
  let hit = -1; const HI = window.CSS && CSS.highlights && window.Highlight; const mark = (l, i, n) => { if (!HI) return; CSS.highlights.set('wr-find', new Highlight(...l.map(x => E.rangeOf(x[0], x[1], n)))); if (l[i]) CSS.highlights.set('wr-find1', new Highlight(E.rangeOf(l[i][0], l[i][1], n))); else CSS.highlights.delete('wr-find1'); };
  const unmark = () => { if (HI) { CSS.highlights.delete('wr-find'); CSS.highlights.delete('wr-find1'); } hit = -1; };
  const find = (q, step) => { const l = q ? E.spot(q) : []; if (!l.length) { unmark(); return 0; } hit = step ? (hit + 1) % l.length : Math.min(Math.max(hit, 0), l.length - 1); mark(l, hit, q.length); const [b, i] = l[hit], r = E.rangeOf(b, i, q.length); b.scrollIntoView({ block: 'center' }); if (!HI) { const s = getSelection(); s.removeAllRanges(); s.addRange(r); } return l.length; };
  const swap1 = (q, t) => { const l = q ? E.spot(q) : []; if (hit < 0 || !l[hit]) return find(q, 1); E.swap(l[hit][0], l[hit][1], q.length, t); if (t.includes(q)) hit++; return find(q); };

  return Object.assign(E, {
    find, swap1, unmark, focus: () => el.focus({ preventScroll: true }), isEmpty: () => el.classList.contains('mt'),
    say: () => { E.keep(); return getSelection().rangeCount && el.contains(getSelection().anchorNode) ? String(getSelection()) : ''; },
    type: t => { E.keep(); const s = getSelection(); if (s.rangeCount) s.collapseToEnd(); document.execCommand('insertText', false, t); },
    edit: l => { const c = l && l.find(x => x.classList.contains('ne-card')); if (c) { c.querySelector('[data-n=ed]').click(); return c.querySelector('textarea'); } },
    close: () => { E.off(); unmark(); clearTimeout(ft); document.removeEventListener('selectionchange', selc); document.removeEventListener('keydown', undo); W.removeEventListener('scroll', soon); W.removeEventListener('pointerdown', down); removeEventListener('pointerup', upp); fb.remove(); sl.remove(); o.box.innerHTML = ''; }
  });
}
