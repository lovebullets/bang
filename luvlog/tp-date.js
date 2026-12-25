/* 티팟 턴 → 에피소드 날짜 (채팅 속 날짜) — tp.js 가 씀
   - 답 안의 상태창 date · time 칸 → 없으면 날짜 줄(짧은 줄의 '2026년 11월 14일 …') · 해가 없으면 앞 턴(없으면 보낸 날)에 가까운 해로
   - 날짜가 없는 턴 = 앞 턴과 같은 날 · 새벽(6시 전)은 앞 턴이 전날 에피소드면 거기에 이어 붙임
   - 이 방에 채팅 속 날짜가 거의 안 나오면(다섯 턴에 하나도 안 됨) 보낸 시각으로 (새벽 규칙은 같음) */
const p2 = n => String(n).padStart(2, '0'), key = (y, m, d) => `${String(y).padStart(4, '0')}.${p2(m)}.${p2(d)}`;
const utc = k => { const [y, m, d] = k.split('.').map(Number), t = new Date(0); t.setUTCFullYear(y, m - 1, d); return +t; };
export const nextDay = k => { const t = new Date(utc(k) + 864e5); return key(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate()); };
export const dayOf = at => { const d = new Date(at); return key(d.getFullYear(), d.getMonth() + 1, d.getDate()); };
const real = (y, m, d) => m >= 1 && m <= 12 && d >= 1 && d <= new Date(Date.UTC(2000 + (y == null ? 0 : ((y % 400) + 400) % 400), m, 0)).getUTCDate(), DAWN = 6;
const EN = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'], MON = '(jan|feb|mar|apr|may|june?|july?|aug|sept?|oct|nov|dec)[a-z]*\\.?';
const mo = s => EN.indexOf(s.slice(0, 3).toLowerCase()) + 1;
/* 글자 → { y(없으면 null), m, d } · loose = 날짜 칸(그 안엔 날짜만 있음) 이라 11/14 도 */
export function date(s, loose) {
  let r; const ok = (y, m, d) => real(y, +m, +d) ? { y: y == null ? null : +y, m: +m, d: +d } : null; s = String(s || '');
  if ((r = s.match(/(?:^|\D)(\d{4})\s*[-.\/년]\s*(\d{1,2})\s*[-.\/월]\s*(\d{1,2})(?!\d)/))) return ok(r[1], r[2], r[3]);
  if ((r = s.match(/(?:^|\D)(\d{1,2})\s*월\s*(\d{1,2})\s*일/))) return ok(null, r[1], r[2]);
  if ((r = s.match(new RegExp('\\b' + MON + '\\s+(\\d{1,2})(?:st|nd|rd|th)?\\b(?:,?\\s*(\\d{4}))?', 'i')))) return ok(r[3] || null, mo(r[1]), r[2]);
  if ((r = s.match(new RegExp('\\b(\\d{1,2})(?:st|nd|rd|th)?\\s+' + MON + ',?\\s*(\\d{4})?', 'i')))) return ok(r[3] || null, mo(r[2]), r[1]);
  if (!loose) return null;
  if ((r = s.match(/(?:^|\D)(\d{1,2})\s*[\/.\-]\s*(\d{1,2})\s*[\/.\-]\s*(\d{4})/))) return +r[1] > 12 ? ok(r[3], r[2], r[1]) : ok(r[3], r[1], r[2]);
  if ((r = s.match(/(?:^|\D)(\d{1,2})\s*[\/.\-]\s*(\d{1,2})(?!\s*[:\d])/))) return ok(null, r[1], r[2]);
  return null;
}
/* 글자 → 몇 시 (0~23) · 모르면 null */
export function hour(s) {
  s = String(s || ''); const r = s.match(/(오전|새벽|아침|낮|오후|저녁|밤|am|pm)?\s*(\d{1,2})\s*(?::\s*\d{2}|시)(?:\s*:?\s*\d{2}\s*분?)?\s*(am|pm)?/i); if (!r) return /자정/.test(s) ? 0 : /정오/.test(s) ? 12 : null;
  let h = +r[2]; const w = (r[1] || r[3] || '').toLowerCase(); if (h > 24) return null; if (h === 24) h = 0;
  if (/오전|새벽|am/.test(w)) return h === 12 ? 0 : h; if (/오후|저녁|pm/.test(w)) return h < 12 ? h + 12 : h; if (w === '밤') return h === 12 ? 0 : h >= 6 && h < 12 ? h + 12 : h; if (w === '낮') return h < 6 ? h + 12 : h; return h;
}
const attr = (s, n) => (s.match(new RegExp('(?:^|[\\s"\'])(?:' + n + ')\\s*=\\s*(?:"([^"]*)"|\'([^\']*)\')', 'i')) || []).slice(1).find(x => x != null) || '';
/* 답 하나 → { y, m, d, h } 또는 null */
export function story(t) {
  t = String(t || '');
  for (const m of t.matchAll(/<([A-Za-z][\w-]*)((?:"[^"]*"|'[^']*'|[^"'>])*)>/g)) { if (/^(img|a|div|span|p|time|style|svg|path)$/i.test(m[1])) continue; const v = attr(m[2], '[\\w-]*date|날짜'), d = v && date(v, true); if (d) { const h = hour(attr(m[2], '[\\w-]*time|시간|시각')); return Object.assign(d, { h: h == null ? hour(v) : h }); } }
  const L = t.replace(/<style[\s\S]*?<\/style>/gi, '').replace(/<\/?(div|p|br|li|tr|h\d|section|article|header|summary|details)\b[^>]*>/gi, '\n').replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').split('\n').map(x => x.replace(/[*_`#]+/g, '').replace(/\s+/g, ' ').trim());
  for (const l of L) {
    if (!l || l.length > 90 || /["“”「『]/.test(l)) continue; const d = date(l); if (!d) continue; const h = hour(l);
    if (d.y == null && !(l.length <= 60 && (h != null || /[일월화수목금토]요일|\([일월화수목금토]\)|\b(mon|tue|wed|thu|fri|sat|sun)/i.test(l) || /^[^\p{L}\d]*(?:날짜|date)?[^\p{L}\d]*\d{1,2}월 ?\d{1,2}일[^\p{L}\d]*$/iu.test(l)))) continue;
    return Object.assign(d, { h });
  }
  return null;
}
const near = (d, ref) => { if (d.y != null) return key(d.y, d.m, d.d); const y = +ref.slice(0, 4), r = utc(ref); let b = ''; for (const x of [y - 1, y, y + 1]) if (real(x, d.m, d.d)) { const k = key(x, d.m, d.d); if (!b || Math.abs(utc(k) - r) < Math.abs(utc(b) - r)) b = k; } return b || key(y, d.m, Math.min(28, d.d)); };
/* 턴들(차례대로) [{ at 보낸 시각, t 답 글들, had 이미 정해진 날 }] → { d:[날짜], sd 채팅 속 날짜를 씀 } · prev = 이 앞 턴의 날 · sd = 이 방은 전부터 채팅 속 날짜를 써 왔음 */
export function days(T, prev, sd) {
  const S = T.map(x => x.had ? null : x.t.map(story).find(Boolean) || null), n = T.filter(x => !x.had).length, k = S.filter(Boolean).length, on = k > 0 && k * 5 >= n || !!sd; let cur = prev || '', first = '';
  const step = (d, h, c) => h != null && h < DAWN && c && nextDay(c) === d ? c : d;
  if (on && !cur) { const i = S.findIndex(Boolean); if (i >= 0) first = near(S[i], dayOf(T[i].at)); }
  return { sd: on, d: T.map((x, i) => {
    if (x.had) return cur = x.had;
    if (!on) return cur = step(dayOf(x.at), new Date(x.at).getHours(), cur);
    if (S[i]) return cur = step(near(S[i], cur || dayOf(x.at)), S[i].h, cur);
    return cur = cur || first || dayOf(x.at);
  }) };
}
