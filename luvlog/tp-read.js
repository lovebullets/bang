/* 티팟 글 → 러브로그 본문 html (white editor/luvlogjavier · luvlog1 변환기와 같은 규칙)
   parts(글) = [{t:'d' 대사 n l tr} {t:'n' 나레이션 · 문단 l tr} {t:'im' k|u} {t:'st' 상태창} {t:'html' 글 안 html}] · draw(글, 설정) = html
   설정 { people:[{n 보일 이름, al:[글에 나오는 이름], c 번역 색, z 번역 크기}], imgs:{키워드:{u 주소 | h 올린 사진}} } · 원문은 따로 두니까 설정이 바뀌면 다시 그림 */
import { status, PG_IMG } from './tp-status.js?v=2';
export const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const kw = k => String(k || '').trim().toLowerCase();
export const PAL = ['#d7b8f5', '#ffc6d9', '#f6dd8f', '#a9dfe8', '#ffb3c6', '#d9cbb8'];   // 등록 안 한 인물 (초록은 마테오 것이라 뺌)
const DLG = /^\s*(?:\*\*(.+?)\*\*|(\p{L}[^|｜│"“”‘’*\n<>]{0,40}?))\s*[|｜│]\s*(.*)$/u, TR = [/^\s*\(([\s\S]*)\)\s*$/, /^\s*\{\{\d+:\{\{#[0-9a-f]{3,8}:\*\*([\s\S]*?)\*\*\}\}\}\}\s*$/i];
const BLK = 'div|section|article|details|table|figure|center|aside|header|footer|main|svg|style|dl|ul|ol|blockquote|p|h[1-6]|pre|fieldset|marquee|video|audio', IMG = /\{\{\s*img\s*::\s*([^{}]+?)\s*\}\}|!\[[^\]\n]*\]\(\s*<?(https?:\/\/[^\s)>]+)>?[^)\n]*\)/gi;
/* 줄 맨 앞에서 시작하는 html 덩어리: 같은 태그가 다 닫힐 때까지 한 덩어리 */
function cutHtml(s) {
  const out = [], re = new RegExp('(^|\\n)[ \\t]*<(' + BLK + ')\\b', 'gi'); let at = 0, m;
  while ((m = re.exec(s))) {
    const a = m.index + m[1].length, tag = m[2].toLowerCase(), r2 = new RegExp('<(/?)' + tag + '\\b[^>]*?(/?)>', 'gi'); r2.lastIndex = a; let n = 0, e = -1, q;
    while ((q = r2.exec(s))) { if (q[1]) n--; else if (!q[2]) n++; if (n <= 0) { e = r2.lastIndex; break; } }
    if (e < 0) e = s.length; if (a > at) out.push(s.slice(at, a)); out.push({ html: s.slice(a, e).trim() }); at = e; re.lastIndex = e;
  }
  if (at < s.length) out.push(s.slice(at)); return out;
}
export function parts(src) {
  const sts = [], out = []; src = String(src || '').replace(/\r\n?/g, '\n');
  const code = []; src = src.replace(/```[a-z]*\n([\s\S]*?)```/gi, (m, t) => { code.push(t); return '\n@@CODE' + (code.length - 1) + '@@\n'; });
  src = src.replace(/<(Apogee(\d*)|Petalpink|Petalglass)\b((?:"[^"]*"|[^">])*?)\/?>(?:\s*<\/\1>)?/gi, (m, nm, n, at) => { const d = {}; at.replace(/([A-Za-z][A-Za-z0-9]*)="([^"]*)"/g, (_, k, v) => { d[k] = v; }); sts.push({ t: 'st', v: +n || 1, p: /^petalpink$/i.test(nm), g: /^petalglass$/i.test(nm), d }); return '\n@@STATUS' + (sts.length - 1) + '@@\n'; });
  // 모르는 상태창 (<이름 칸="값" … />): 접히는 표로
  src = src.replace(/(^|\n)[ \t]*<([A-Z][A-Za-z0-9]*)\s+((?:[A-Za-z_][\w-]*=(?:"[^"]*"|'[^']*'|\{[^{}]*\})\s*)+)\/?>(?:\s*<\/\2>)?/g, (m, a, nm, at) => { const d = []; at.replace(/([A-Za-z_][\w-]*)=(?:"([^"]*)"|'([^']*)'|\{([^{}]*)\})/g, (_, k, x, y, z) => { const v = (x ?? y ?? z).trim(); if (v) d.push([k, v]); }); sts.push({ t: 'tag', n: nm, d }); return '\n@@STATUS' + (sts.length - 1) + '@@\n'; });
  for (const c of cutHtml(src)) {
    if (c.html) { out.push({ t: 'html', s: c.html }); continue; }
    const L = c.replace(/<br\s*\/?>\s*(?=\()/gi, '\n').replace(/<br\s*\/?>/gi, '\n').split('\n'), next = i => { let j = i + 1; while (j < L.length && !L[j].trim()) j++; for (const r of TR) { const t = (L[j] || '').match(r); if (t) return [t[1], j]; } return [null, i]; };
    for (let i = 0; i < L.length; i++) {
      let l = L[i], m = l.trim().match(/^@@(STATUS|CODE)(\d+)@@$/); if (m) { out.push(m[1] === 'STATUS' ? sts[+m[2]] : { t: 'code', s: code[+m[2]] }); continue; }
      if (!l.trim()) continue;
      IMG.lastIndex = 0; if (IMG.test(l)) { IMG.lastIndex = 0; let p = 0, q; const rest = []; while ((q = IMG.exec(l))) { rest.push(l.slice(p, q.index)); rest.push(q[1] != null ? /^https?:/i.test(q[1]) ? { t: 'im', u: q[1] } : { t: 'im', k: q[1] } : { t: 'im', u: q[2] }); p = IMG.lastIndex; } rest.push(l.slice(p)); const more = []; for (const r of rest) if (typeof r === 'string') { if (r.trim()) more.push(...parts(r)); } else more.push(r); out.push(...more); continue; }
      if (/^\s*([-*_])(\s*\1){2,}\s*$/.test(l)) { out.push({ t: 'hr' }); continue; }
      if ((m = l.match(/^\s*(#{1,6})\s+(.*)$/))) { out.push({ t: 'h', n: m[1].length, l: m[2] }); continue; }
      if ((m = l.match(DLG)) && !/^\s*\|/.test(l)) { const [tr, j] = next(i); i = j; out.push({ t: 'd', n: (m[1] || m[2]).trim(), l: m[3].trim(), tr }); continue; }
      const [tr, j] = next(i); if (tr != null) i = j;
      if ((m = l.match(/^\s*(?:[-•]|\*(?=\s))\s+(.*)$/)) && tr == null) { const p = out[out.length - 1]; if (p && p.t === 'li') p.a.push(m[1]); else out.push({ t: 'li', a: [m[1]] }); continue; }
      if ((m = l.match(/^\s*>\s?(.*)$/))) { out.push({ t: 'q', l: m[1], tr }); continue; }
      l = l.trim(); if (/^\*[^*]/.test(l) && !/\*$/.test(l) && (l.match(/\*/g) || []).length % 2) l = l.replace(/^\*\s*/, '');   // 닫히지 않은 * 하나
      if (/^\*(?!\*\*)/.test(l) && /^\*[^*]+\*$/.test(l.replace(/\*\*([^*]+)\*\*/g, '$1'))) l = l.slice(1, -1);   // *나레이션 **굵게** 나레이션*
      out.push({ t: 'n', l: l.replace(/^\*([^*]+)\*$/, '$1').replace(/^_([^_]+)_$/, '$1'), tr });
    }
  }
  return out;
}
/* 줄 안 꾸미기 */
const OKS = /^(color|background|background-color|font-size|font-weight|font-style|font-family|letter-spacing|text-decoration|text-align|opacity|padding|border-radius)$/i;
export function inline(s) {
  const keep = [], k = h => '\u0001' + (keep.push(h) - 1) + '\u0002'; s = String(s || '');
  s = s.replace(/\{\{(\d+):\s*([\s\S]*?)\}\}(?!\})/g, (m, z, t) => k(`<span style="font-size:${Math.min(60, +z)}px">`) + t + k('</span>')).replace(/\{\{(#[0-9a-f]{3,8}):\s*([\s\S]*?)\}\}/gi, (m, c, t) => k(`<span style="color:${c}">`) + t + k('</span>'));
  s = s.replace(/<(\/?)(b|i|u|s|em|strong|small|sup|sub|mark|span|font|a|ruby|rt|rp|del|kbd|code)\b([^<>]*)>/gi, (m, c, t, a) => { t = t.toLowerCase(); if (c) return k('</' + (t === 'font' ? 'span' : t) + '>'); const st = (a.match(/style\s*=\s*"([^"]*)"|style\s*=\s*'([^']*)'/i) || []).slice(1).find(Boolean) || '', col = (a.match(/color\s*=\s*["']?([#\w]+)/i) || [])[1], h = t === 'a' && (a.match(/href\s*=\s*["'](https?:\/\/[^"']+)["']/i) || [])[1], css = st.split(';').map(x => x.split(':')).filter(x => x.length === 2 && OKS.test(x[0].trim()) && !/url|expression/i.test(x[1])).map(x => x[0].trim() + ':' + x[1].trim()).concat(t === 'font' && col ? ['color:' + col] : []).join(';'); return k('<' + (t === 'font' ? 'span' : t) + (h ? ` href="${esc(h)}"` : '') + (css ? ` style="${esc(css)}"` : '') + '>'); });
  s = s.replace(/&(#\d+|#x[0-9a-f]+|[a-z]+);/gi, m => k(m));
  s = esc(s).replace(/\*\*\*([^*]+)\*\*\*/g, '<b><i>$1</i></b>').replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/(^|[^*\w])\*([^*\s][^*]*?)\*(?![*\w])/g, '$1<i>$2</i>').replace(/~~(.+?)~~/g, '<s>$1</s>').replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2">$1</a>');
  return s.replace(/\u0001(\d+)\u0002/g, (m, i) => keep[+i]);
}
export const who = (n, cfg) => { const x = n.toLowerCase(); return (cfg.people || []).find(p => [p.n, ...(p.al || [])].some(a => a && a.toLowerCase() === x)) || (cfg.people || []).find(p => (p.al || []).some(a => a && a.length > 1 && x.includes(a.toLowerCase()))); };
export const image = (k, cfg, u) => { const v = u ? { u } : (cfg.imgs || {})[kw(k)], src = v && (v.h ? 'IMG/' + v.h + '.webp' : /^https?:\/\//.test(v.u || '') ? v.u : ''), at = k ? ` data-kw="${esc(kw(k))}"` : ''; return src ? `<p class="tp-im"${at} style="text-align:center"><img src="${esc(src)}" alt="" loading="lazy"></p>` : `<p class="tp-im"${at} style="text-align:center;opacity:.45;font-size:11px">{{img::${esc(k)}}}</p>`; };
const trans = (t, c, z) => `<br><span style="font-size:${z || 12}px"><span style="color:${c}"><b>${inline(t).replace(/<\/?b>/g, '')}</b></span></span>`;
/* 상태창 사진 칸(Petalglass img · npcAvatar · pcAvatar): 키워드 · {{img::키워드}} → 그 그림 링크 (주소는 그대로 · 모르는 키워드는 기본 사진 + data-kw 를 남겨서 나중에 등록하면 바뀜) */
const SIM = ['img', 'npcAvatar', 'pcAvatar'], bare = v => String(v || '').trim().replace(/^\{\{\s*img\s*::\s*([\s\S]*?)\s*\}\}$/i, '$1').trim(), isU = v => /^(https?:|data:|blob:|IMG\/)/i.test(v);
function look(v, cfg) { const I = cfg.imgs || {}, k = kw(v), e = I[k] ? k : kw(v.split(/[?#]/)[0].split('/').pop().replace(/\.\w{2,5}$/, '')), x = I[e]; return { k: x ? e : k, u: x ? x.h ? 'IMG/' + x.h + '.webp' : /^https?:\/\//.test(x.u || '') ? x.u : '' : '' }; }
function stPics(d, cfg) { d = Object.assign({}, d, { _k: {} }); SIM.forEach(n => { const v = bare(d[n]); if (!v || isU(v)) { d[n] = v; return; } const r = look(v, cfg); d[n] = r.u; d._k[n] = r.k; }); return d; }
export const stKeys = t => [...String(t || '').matchAll(/<Petalglass\b(?:"[^"]*"|[^">])*>/gi)].flatMap(m => [...m[0].matchAll(/\b(?:img|npcAvatar|pcAvatar)="([^"]*)"/g)]).map(m => bare(m[1])).filter(v => v && !isU(v)).map(v => kw(v.split(/[?#]/)[0].split('/').pop().replace(/\.\w{2,5}$/, '')));
/* 예전에 만든 본문의 상태창 사진: 볼 때 지금 키워드 표로 맞춤 (저장된 글은 안 바꿈 · admin.js X.pg) */
export function stFix(b, cfg) {
  const d = new DOMParser().parseFromString(b, 'text/html'); let n = 0;
  d.querySelectorAll('.pg').forEach(g => g.querySelectorAll('img').forEach((e, i) => { const s = bare(e.getAttribute('src')), v = e.dataset.kw || (isU(s) ? '' : s); if (!v) return; const r = look(v, cfg), u = r.u || (isU(s) ? s : PG_IMG + ['default', 'npc', 'pc'][Math.min(i, 2)] + '.jpg'); if (u !== e.getAttribute('src')) { e.setAttribute('src', u); n++; } }));
  return n ? d.head.innerHTML + d.body.innerHTML : b;
}
let SC = 0;
/* 글 안 html: 그 덩어리 안에만 먹게 (style 은 @scope · html/body 규칙이 화면을 못 건드림) */
export function block(h, cfg) {
  h = h.replace(IMG, (m, k, u) => { if (/^https?:/i.test(k || '')) u = k; const v = u ? { u } : (cfg.imgs || {})[kw(k)]; return v ? `<img src="${esc(v.h ? 'IMG/' + v.h + '.webp' : v.u)}" alt="">` : m; });
  if (/<style/i.test(h)) { const id = 'tp-s' + (++SC).toString(36) + Math.random().toString(36).slice(2, 7), im = []; h = `<div class="${id}">` + h.replace(/<style[^>]*>([\s\S]*?)<\/style>/gi, (m, c) => `<style>@scope (.${id}) {${c.replace(/@import[^;]+;/gi, x => { im.push(x); return ''; })}}</style>`) + '</div>'; }
  return `<div class="html-block">${h}</div>`;
}
/* 한 턴 → html · st = { mob: 등록 안 한 인물 색(글 하나에서 이어 씀), css: 상태창 틀을 이미 넣었는지 } */
export function draw(src, cfg, st) {
  st = st || {}; st.mob = st.mob || new Map(); st.css = st.css || new Set(); const color = n => { const p = who(n, cfg); if (p) return p; if (!st.mob.has(n)) st.mob.set(n, PAL[st.mob.size % PAL.length]); return { n, c: st.mob.get(n) }; }, z = cfg.z || 12;
  return parts(src).map(b => {
    if (b.t === 'd') { const p = color(b.n); return `<p><b>${esc(cfg.asIs ? b.n : p.n)}</b> | ${inline(b.l)}${b.tr != null ? trans(b.tr, p.c, p.z || z) : ''}</p>`; }
    if (b.t === 'n') return `<p>${inline(b.l)}${b.tr != null ? trans(b.tr, cfg.asIs && /^["“]/.test(b.l) ? color('Javier').c : cfg.nc || '#86868b', z) : ''}</p>`;
    if (b.t === 'im') return image(b.k, cfg, b.u);
    if (b.t === 'st') { const h = status(b.g ? Object.assign({}, b, { d: stPics(b.d, cfg) }) : b), m = /^<style>[\s\S]*?<\/style>/.exec(h); if (!m) return `<div class="html-block">${h}</div>`; const had = st.css.has(m[0]); st.css.add(m[0]); return `<div class="html-block">${had ? h.slice(m[0].length) : h}</div>`; }
    if (b.t === 'tag') return `<div class="html-block"><details style="border:1px solid color-mix(in srgb,currentColor 18%,transparent);border-radius:14px;padding:10px 14px;font-size:12px;line-height:1.6"><summary style="cursor:pointer;font-weight:600">${esc(b.n)}</summary>${b.d.map(([k, v]) => `<div style="margin-top:8px"><div style="opacity:.5;font-size:10px">${esc(k)}</div>${inline(v.replace(/&#10;/g, '\n')).replace(/\n/g, '<br>')}</div>`).join('')}</details></div>`;
    if (b.t === 'html') return block(b.s, cfg);
    if (b.t === 'code') return /<\w+[\s\S]*>/.test(b.s) ? block(b.s, cfg) : `<pre style="white-space:pre-wrap;font-size:12px">${esc(b.s.trim())}</pre>`;
    if (b.t === 'hr') return '<hr class="hr-dia">';
    if (b.t === 'h') { const n = Math.min(4, b.n); return `<h${n + 1} class="mdh mdh${n}">${inline(b.l)}</h${n + 1}>`; }
    if (b.t === 'li') return `<ul>${b.a.map(x => `<li>${inline(x)}</li>`).join('')}</ul>`;
    if (b.t === 'q') return `<blockquote>${inline(b.l)}${b.tr != null ? trans(b.tr, cfg.nc || '#86868b', z) : ''}</blockquote>`;
    return '';
  }).join('');
}
/* 턴 여러 개 → 글 하나 · 1턴 = 내 말(옅은 칸) + 답 한 세트 (같은 턴 번호 · 내 말은 끝이 -q) */
export function page(ms, cfg, st) {
  const T = []; ms.forEach(m => { const i = String(m.i).replace(/-q$/, ''), t = T[T.length - 1]; if (t && i && t.i === i) t.a.push(m); else T.push({ i, a: [m] }); });
  return T.map(t => `<div class="tp-t" data-tp="${esc(t.i)}">${t.a.map(m => { const h = m.h ? block(m.t, cfg) : draw(m.t, cfg, st); return m.r === 'me' ? `<div class="tp-me" style="margin:0 0 1em;padding:12px 16px 1px;border-radius:14px;background:color-mix(in srgb,currentColor 6%,transparent)">${h}</div>` : h; }).join('')}</div>`).join('<p class="pgap"></p>');
}
/* 하비에르 글쓰기(admin.js bodyHtml): 이름 | "대사" · {{img::키워드}} · 상태창이 들어 있으면 저절로 변환 (이름은 쓴 그대로 · 원문은 따로 남아서 고칠 때 원문이 열림)
   글쓰기 툴바 것(사진 · 노래 · 접기 · 메시지 · @@)은 글 기호(bangText) 그대로 섞어 씀 */
export const isTp = s => /^\s*(?:\*\*[^*\n]+\*\*|\p{L}[^|｜│"“”‘’*\n<>:]{0,40}?)\s*[|｜│]\s*["“]/mu.test(s) || /\{\{\s*img\s*::/i.test(s) || /<(Apogee\d*|Petalpink|Petalglass)\b/i.test(s);
export function auto(src, cfg) {
  cfg = Object.assign({}, cfg, { asIs: 1 }); const st = {}, out = []; let buf = [], fold = 0;
  const go = () => { const t = buf.join('\n'); buf = []; if (t.trim()) out.push(draw(t, cfg, st)); }, tx = t => window.bangText.render(t).html.replace(/data-src="/g, 'loading="lazy" src="'), wrap = t => `<div class="tx" style="margin:0 0 1em">${tx(t)}</div>`;
  String(src || '').replace(/\r\n?/g, '\n').split(/(```[\s\S]*?```|<[A-Z][A-Za-z0-9]*\s(?:"[^"]*"|[^">])*\/?>)/).forEach((c, k) => {
    if (k % 2) { buf.push(c); return; }   // 상태창 · html 은 통째로
    const L = c.split('\n'); for (let i = 0; i < L.length; i++) {
      const l = L[i], t = l.trim(); let m;
      if (/^\[[^:\]\n]{1,20}[:：]/.test(t)) { go(); const a = [l]; while (!/\]\s*$/.test(a[a.length - 1]) && i + 1 < L.length) a.push(L[++i]); for (let j; (j = i + 1) < L.length;) { while (j < L.length && !L[j].trim()) j++; if (!/^(\[[^:\]\n]{1,20}[:：].*\]\s*$|@@)/.test((L[j] || '').trim())) break; a.push(L[j]); i = j; } out.push(wrap(a.join('\n'))); }
      else if (/^(@@|♪\s)/.test(t) || /^!\[[^\]]*\]\([^)\s]+\)$/.test(t)) { go(); out.push(wrap(t)); }
      else if ((m = /^\+\+\+(?:\s+(\S.*))?$/.exec(t))) { go(); if (m[1]) { fold++; out.push(`<div class="tx" style="margin:0 0 1em"><details class="tx-fold"><summary>${inline(m[1])}</summary><div class="tx-fold-in">`); } else if (fold) { fold--; out.push('</div></details></div>'); } }
      else buf.push(/^<|^\+[+\-\s]*$/.test(t) ? l : l.replace(/\+\+(?=\S)(.+?)\+\+/g, '<u>$1</u>').replace(/==(?=\S)(.+?)==/g, '<mark>$1</mark>'));
    }
  });
  go(); while (fold-- > 0) out.push('</div></details></div>'); return `<div class="tp-t">${out.join('')}</div>`;
}
