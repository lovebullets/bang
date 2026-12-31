/* 티팟 백업 받는 자리 — 북마클릿(caveduck/teapot.js)이 연 창(?tp=번호)에서 view.js 가 맨 처음 부름 (하비에르만)
   - 글은 주소 # 뒤와 창 이름에 통째로 실려 옴 (view.js 가 읽고 지움 → window.__tpRaw · __tpRaw2) → 티팟 탭이 잠들거나 새로고침돼도 상관없음 · 끝날 때까지 이 탭(sessionStorage)에 둬서 새로고침해도 이어서
     안 실려 왔으면 창끼리 주고받기 → 6초 안에 안 되면 멈추고 '붙여넣어 받기' → 저장은 tp.js receive
   - 취소 = 언제든 · 1분 동안 그대로면 알려 주고 '다시 하기' · arm() = 한 번 해 보기 { say, run(약속) } — 취소하면 run 이 바로 끝나고 say.stop() 이 true (ghdb 가 저장 단계마다 봄)
   - 어디로 가는지: 카드 제목 = 백업할 곳 이름(MAIN🃏 …) · ♥ 목록의 그 칸에도 올리는 동안만 '올리는 중 N%' (spot)
   - 진행 = 위 카드(톡 = 닫기) + ♥ 목록 맨 위 줄(카드를 닫으면 나옴 · · 다른 데 갔다 와도 끝날 때까지 그대로) · 실패하면 '다시 하기' (받은 글로 다시)
   say(글자, 0~1) · ok(글자, 아는 지문, 간 곳) · no(글자, {b 단추, f 할 일}) · data() = 받은 것 · at(♥ 이름) */
import { merge, SEED_TP } from '../caveduck/groups.js?v=5';
const OK = /^https:\/\/([\w-]+\.)?teapotchat\.com$/, rid = new URLSearchParams(location.search).get('tp') || '', op = window.opener, T0 = Date.now();
const S = { m: '티팟에서 받는 중…', p: .04, k: '', act: null, t1: 0, tu: Date.now(), quit: null, cut: false, slow: false, cat: '', shut: false, seen: null, end: null }; let src = null, org = '', got = null, wake = null; const box = new Promise(r => { wake = r; });
const tell = () => { if (src) try { src.postMessage(S.end ? Object.assign({ rid }, S.end) : { type: 'tp-say', rid, msg: S.m, p: S.p }, org); } catch (e) { } };
export const data = () => box;
export function say(m, p) { S.k = ''; S.end = S.act = null; S.t1 = 0; S.tu = Date.now(); S.slow = false; S.m = m; if (p != null) S.p = p; paint(); tell(); }
export function ok(m, known, dest, kn) { forget(); S.quit = null; S.k = 'ok'; S.m = m; S.p = 1; S.t1 = Date.now(); S.end = { type: 'tp-ok', msg: m, known, dest, kn };   // kn = 지금 있는 턴 목록 (tp-known.js) · dest = 이 방이 간 곳 · 채팅방 목록 → 북마클릿 '백업할 곳'도 같게
  paint(); tell(); }
export function no(m, act) { S.quit = null; S.slow = false; S.k = 'no'; S.m = m; S.act = act || null; S.t1 = Date.now(); S.shut = false; S.end = { type: 'tp-no', msg: m }; paint(); tell(); }
const KEY = 'tp_in_' + rid, SS = { get: () => { try { return sessionStorage.getItem(KEY); } catch (e) { return null; } }, set: v => { try { sessionStorage.setItem(KEY, v); return true; } catch (e) { return false; } }, del: () => { try { sessionStorage.removeItem(KEY); } catch (e) { } } };
export function forget() { SS.del(); const u = new URL(location.href); if (u.searchParams.has('tp')) { u.searchParams.delete('tp'); history.replaceState(null, '', u.pathname + u.search + location.hash); } }
export function arm() {
  let rej; const a = { off: S.cut }, stop = new Promise((_, r) => { rej = r; }), bye = () => { a.off = true; rej(Object.assign(Error('취소했어요' + (S.p >= .55 ? ' · 그 전에 올라간 글은 그대로 있어요' : '')), { stop: 1 })); }; stop.catch(() => { });
  a.say = (m, p) => { if (a.off) throw Error('취소했어요'); say(m, p); }; a.say.stop = () => a.off; a.run = f => Promise.race([stop, (async () => { if (a.off) return stop; return f(); })()]); S.quit = bye; if (S.cut) { S.cut = false; bye(); } return a;
}
const cancel = () => { if (S.quit) return S.quit(); S.cut = !!got; if (!got) got = {}; no('취소했어요', { b: '닫기', f: close }); }, close = () => { forget(); if (!got) got = {}; S.shut = true; S.gone = true; paint(); };
// 다시 보내면 새것으로: 멈춰 있던(못 받은 · 실패 · 1분째 그대로) 예전 창 카드는 저절로 사라짐 (한창 저장 중인 건 그대로 끝까지) · 이 탭에 남은 예전 글도 지움
try { Object.keys(sessionStorage).forEach(k => { if (k.startsWith('tp_in_') && k !== KEY) sessionStorage.removeItem(k); }); } catch (e) { }
if (rid && window.BroadcastChannel) { const bc = new BroadcastChannel('tp-in'); bc.onmessage = e => { if (!e.data || e.data === rid || S.k === 'ok' || S.gone) return; if (!got || S.k === 'no' || S.slow) { if (S.quit) S.quit(); setTimeout(close, 50); } }; bc.postMessage(rid); }
export const at = c => { S.cat = c; paint(); };

const st = document.createElement('style'); st.textContent = `.tp-rc{position:fixed;left:50%;top:calc(12px + env(safe-area-inset-top));z-index:9600;translate:-50% 0;box-sizing:border-box;width:min(340px,calc(100vw - 24px));padding:12px 14px 11px;border-radius:16px;background:#fff;color:#111;box-shadow:0 0 0 1px rgba(0,0,0,.06),0 10px 34px rgba(0,0,0,.22);cursor:pointer;animation:tpIn .45s cubic-bezier(.22,1,.36,1)}@keyframes tpIn{from{opacity:0;translate:-50% -14px}}
.tp-ln{box-sizing:border-box;margin:0 0 14px;padding:12px 14px 11px;border-radius:14px;background:color-mix(in srgb,currentColor 7%,transparent)}
.tp-rc,.tp-ln{font:400 12.5px/1.5 "Pretendard Variable",Pretendard,"Noto Sans KR",sans-serif;letter-spacing:0;text-align:left}
.tp-h{display:flex;align-items:center;gap:7px}.tp-h i{flex:none;box-sizing:border-box;width:13px;height:13px;border-radius:50%;border:2px solid color-mix(in srgb,currentColor 18%,transparent);border-top-color:currentColor;animation:tpSp .8s linear infinite}@keyframes tpSp{to{rotate:360deg}}.tp-h b{flex:1;min-width:0;font-size:13px;font-weight:600}.tp-h em{flex:none;font-style:normal;font-size:11px;opacity:.5;font-variant-numeric:tabular-nums}
.tp-m{margin:4px 0 0;opacity:.72;word-break:keep-all;overflow-wrap:anywhere}.tp-b{height:3px;margin-top:9px;border-radius:3px;background:color-mix(in srgb,currentColor 14%,transparent);overflow:hidden}.tp-b u{display:block;height:100%;width:4%;border-radius:3px;background:currentColor;transition:width .4s cubic-bezier(.22,1,.36,1)}
:is(.tp-rc,.tp-ln).ok .tp-h i,:is(.tp-rc,.tp-ln).no .tp-h i{display:none}:is(.tp-rc,.tp-ln).no .tp-m{color:#d8434a;opacity:1}:is(.tp-rc,.tp-ln) .tp-a{display:flex;gap:6px}:is(.tp-rc,.tp-ln) button[hidden]{display:none}:is(.tp-rc,.tp-ln) button{margin-top:9px;padding:7px 14px;border:0;border-radius:99px;background:color-mix(in srgb,currentColor 10%,transparent);color:inherit;font:inherit;font-weight:600;cursor:pointer}`; document.head.append(st);
const make = c => { const e = document.createElement('div'); e.className = c; e.innerHTML = '<div class="tp-h"><i></i><b></b><em></em></div><p class="tp-m"></p><div class="tp-b"><u></u></div><div class="tp-a"><button type="button" data-b="0"></button><button type="button" data-b="1"></button></div>'; e.onclick = x => { const n = x.target.dataset.b; if (n) { const a = btns()[n]; if (a) a.f(); } else if (c === 'tp-rc') { S.shut = true; e.remove(); } }; return e; };
const btns = () => S.k === 'ok' ? [] : S.k === 'no' ? [S.act, S.act && S.act.f === close ? null : { b: '닫기', f: close }].filter(Boolean) : S.slow ? [{ b: '다시 하기', f: () => location.reload() }, { b: '취소', f: cancel }] : [{ b: '취소', f: cancel }];
const card = make('tp-rc'), line = make('tp-ln');
let sp = null;   // ♥ 목록의 그 칸 (MAIN🃏 · 채팅방 줄): 올리는 동안만 · 끝나면 원래 글자로
function spot() {
  const on = S.g && got && !S.k && !S.gone, r = on && [...document.querySelectorAll('.tpd,.rw')].find(e => e.dataset.r === S.g), e = r && r.querySelector('.chip,div>span');
  if (sp && sp[0] !== e) { if (sp[0].textContent === sp[2]) sp[0].textContent = sp[1]; sp = null; } if (!e) return;
  if (!sp) sp = [e, e.textContent, '']; const t = '올리는 중 ' + Math.round(S.p * 100) + '%'; if (e.textContent !== t) e.textContent = t; sp[2] = t;
}
function paint() {
  spot();
  const n = Math.round(((S.t1 || Date.now()) - T0) / 1000), sec = n < 60 ? n + '초' : Math.floor(n / 60) + '분 ' + n % 60 + '초', old = S.t1 && Date.now() - S.t1;
  for (const e of [card, line]) { const q = s => e.querySelector(s); e.classList.toggle('ok', S.k === 'ok'); e.classList.toggle('no', S.k === 'no'); q('b').textContent = S.k === 'ok' ? '✓ 티팟 백업 끝' : S.k === 'no' ? /^취소/.test(S.m) ? '티팟 백업 취소' : '티팟 백업이 멈췄어요' : S.to || S.cat ? (S.to || S.cat) + '에 올리는 중' : '티팟 백업 받는 중'; q('em').textContent = sec; if (q('.tp-m').textContent !== S.m) q('.tp-m').textContent = S.m; q('u').style.width = Math.max(4, S.p * 100) + '%'; const bs = btns(); e.querySelectorAll('button').forEach((b, i) => { b.hidden = !bs[i]; if (bs[i] && b.textContent !== bs[i].b) b.textContent = bs[i].b; }); }
  if (S.gone) { card.remove(); line.remove(); return; }
  if (S.shut || S.k === 'ok' && old > 7000) card.remove(); else if (!card.isConnected && document.body) document.body.append(card);
  let h = ''; try { h = decodeURIComponent(location.hash.slice(1)); } catch (e) { }
  const sh = S.cat && (h + '/').startsWith('c=' + S.cat + '/') && document.querySelector('#main .sh'); if (!sh || card.isConnected || S.k === 'ok' && old > 12000) line.remove(); else if (sh.nextSibling !== line) sh.after(line);
}
addEventListener('message', e => {
  const d = e.data; if (!OK.test(e.origin) || !d || typeof d !== 'object' || op && e.source !== op || !rid || d.rid !== rid) return; src = e.source; org = e.origin;
  if (d.type === 'tp-stop') return S.k === 'ok' || S.gone ? tell() : cancel(); if (d.type === 'tp-hello') return got || raw ? tell() : src.postMessage({ type: 'tp-ready', rid, cap: 2 }, org);
  if (d.type !== 'tp-data' || got || !Array.isArray(d.ms)) return; take(d);
});
function take(d) { got = d; const g = merge(SEED_TP, Array.isArray(d.groups) ? d.groups : []).find(x => x.id === d.g && !x.del); if (g) { S.g = g.id; S.to = g.name; } const n = new Set(d.ms.filter(m => m && !m.g).map(m => String(m.i).replace(/-q$/, ''))).size; say(`티팟에서 ${n ? n + '턴' : '도입부'} 받았어요 · 여는 중…`, .1); wake(d); }
// 주소에 실려 온 글 풀기: <어디로 · 길이>.<z 줄인 것 | j 그냥>
const un = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
async function unpack(s) {
  const txt = u => new TextDecoder().decode(u), [a, z] = s.trim().replace(/^TP1:/, '').split('.'), to = JSON.parse(txt(un(a))); if (z.length !== to.n) throw Error('잘림'); const u = un(z.slice(1));
  const d = Object.assign(JSON.parse(z[0] === 'z' ? await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'))).text() : txt(u)), to); if (!Array.isArray(d.ms)) throw Error('모양'); SS.set(s); if (!got) take(d);
}
let raws = [window.__tpRaw, window.__tpRaw2, SS.get()].filter(Boolean), raw = raws.length, why = raw ? '글이 잘렸어요' : '글이 안 실려 왔어요'; delete window.__tpRaw; delete window.__tpRaw2;
if (raw) (async () => { for (const s of raws) { try { await unpack(s); break; } catch (e) { console.warn('[tp] 실려 온 글', e); } } if (!got) SS.del(); raw = 0; raws = null; })();   // 못 읽음 → 아래 hi 가 티팟 탭에 달라고 함
// 마지막 길: 티팟 북마크 창 '글 복사' → 여기 '붙여넣어 받기' (탭 · 주소와 상관없이 됨)
const paste = { b: '붙여넣어 받기', f: async () => {
  let t = ''; try { t = await navigator.clipboard.readText(); } catch (e) { } if (!/^\s*TP1:/.test(t)) return no('복사된 티팟 글이 없어요 · 티팟에서 북마크 → 글 복사를 누르고 와서 다시 눌러 주세요', paste);
  try { await unpack(t); } catch (e) { no('복사한 글이 잘렸어요 · 티팟에서 글 복사를 다시 눌러 주세요', paste); }
} };
const iv = setInterval(() => {
  if (!S.k && got && !S.slow && Date.now() - S.tu > 60000) { S.slow = true; S.m = S.quit ? '1분째 그대로예요 · 인터넷이 끊겼을 수 있어요 · 다시 하기를 눌러 주세요 (받은 글은 그대로 있어요)' : '아직 러브로그가 안 열렸어요 · 잠금이 걸려 있으면 먼저 풀어 주세요'; }
  paint(); if (S.k === 'ok' && Date.now() - S.t1 > 15000) clearInterval(iv); }, 250); paint();
// 티팟에 먼저 '받을 준비 됐어요' (티팟 탭은 뒤로 가면 시계가 멈출 수 있어서 이쪽에서 부름)
{ let k = 0; const hi = () => { if (got) return; if (raw) return setTimeout(hi, 200); if (op) try { op.postMessage({ type: 'tp-ready', rid, cap: 2 }, '*'); } catch (e) { } if (++k === 12) no(why + ' · 티팟에서 북마크를 다시 눌러 보내거나, 북마크 창의 글 복사를 누르고 와서 붙여넣어 받기를 눌러 주세요', paste); setTimeout(hi, 500); }; hi(); }
