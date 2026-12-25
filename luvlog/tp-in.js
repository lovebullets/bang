/* 티팟 백업 받는 자리 — 북마클릿(caveduck/teapot.js)이 연 창(?tp=번호)에서 view.js 가 맨 처음 부름 (하비에르만)
   - 글은 화면이 열리자마자 받아 둠 (잠금 · 목록을 기다리는 동안 티팟 탭이 잠들어도 되게) → 저장은 tp.js receive
   - 진행 = 위 카드(톡 = 닫기) + ♥ 목록 맨 위 줄(카드를 닫아도 · 다른 데 갔다 와도 끝날 때까지 그대로) · 실패하면 '다시 하기' (받은 글로 다시)
   say(글자, 0~1) · ok(글자, 아는 지문, 간 곳) · no(글자, {b 단추, f 할 일}) · data() = 받은 것 · at(♥ 이름) */
const OK = /^https:\/\/([\w-]+\.)?teapotchat\.com$/, rid = new URLSearchParams(location.search).get('tp') || '', op = window.opener, T0 = Date.now();
const S = { m: '티팟에서 받는 중…', p: .04, k: '', act: null, t1: 0, cat: '', shut: false, seen: null, end: null }; let src = null, org = '', got = null, wake = null; const box = new Promise(r => { wake = r; });
const tell = () => { if (src) try { src.postMessage(S.end ? Object.assign({ rid }, S.end) : { type: 'tp-say', rid, msg: S.m, p: S.p }, org); } catch (e) { } };
export const data = () => box;
export function say(m, p) { S.k = ''; S.end = S.act = null; S.t1 = 0; S.m = m; if (p != null) S.p = p; paint(); tell(); }
export function ok(m, known, dest) { S.k = 'ok'; S.m = m; S.p = 1; S.t1 = Date.now(); S.end = { type: 'tp-ok', msg: m, known, dest };   // dest = 이 방이 간 곳 · 채팅방 목록 → 북마클릿 '백업할 곳'도 같게
  paint(); tell(); }
export function no(m, act) { S.k = 'no'; S.m = m; S.act = act || null; S.t1 = Date.now(); S.shut = false; S.end = { type: 'tp-no', msg: m }; paint(); tell(); }
export const at = c => { S.cat = c; paint(); };

const st = document.createElement('style'); st.textContent = `.tp-rc{position:fixed;left:50%;top:calc(12px + env(safe-area-inset-top));z-index:9600;translate:-50% 0;box-sizing:border-box;width:min(340px,calc(100vw - 24px));padding:12px 14px 11px;border-radius:16px;background:#fff;color:#111;box-shadow:0 0 0 1px rgba(0,0,0,.06),0 10px 34px rgba(0,0,0,.22);cursor:pointer;animation:tpIn .45s cubic-bezier(.22,1,.36,1)}@keyframes tpIn{from{opacity:0;translate:-50% -14px}}
.tp-ln{box-sizing:border-box;margin:0 0 14px;padding:12px 14px 11px;border-radius:14px;background:color-mix(in srgb,currentColor 7%,transparent)}
.tp-rc,.tp-ln{font:400 12.5px/1.5 "Pretendard Variable",Pretendard,"Noto Sans KR",sans-serif;letter-spacing:0;text-align:left}
.tp-h{display:flex;align-items:center;gap:7px}.tp-h i{flex:none;box-sizing:border-box;width:13px;height:13px;border-radius:50%;border:2px solid color-mix(in srgb,currentColor 18%,transparent);border-top-color:currentColor;animation:tpSp .8s linear infinite}@keyframes tpSp{to{rotate:360deg}}.tp-h b{flex:1;min-width:0;font-size:13px;font-weight:600}.tp-h em{flex:none;font-style:normal;font-size:11px;opacity:.5;font-variant-numeric:tabular-nums}
.tp-m{margin:4px 0 0;opacity:.72;word-break:keep-all;overflow-wrap:anywhere}.tp-b{height:3px;margin-top:9px;border-radius:3px;background:color-mix(in srgb,currentColor 14%,transparent);overflow:hidden}.tp-b u{display:block;height:100%;width:4%;border-radius:3px;background:currentColor;transition:width .4s cubic-bezier(.22,1,.36,1)}
:is(.tp-rc,.tp-ln).ok .tp-h i,:is(.tp-rc,.tp-ln).no .tp-h i{display:none}:is(.tp-rc,.tp-ln).no .tp-m{color:#d8434a;opacity:1}:is(.tp-rc,.tp-ln) button{margin-top:9px;padding:7px 14px;border:0;border-radius:99px;background:color-mix(in srgb,currentColor 10%,transparent);color:inherit;font:inherit;font-weight:600;cursor:pointer}`; document.head.append(st);
const make = c => { const e = document.createElement('div'); e.className = c; e.innerHTML = '<div class="tp-h"><i></i><b></b><em></em></div><p class="tp-m"></p><div class="tp-b"><u></u></div><button type="button" hidden></button>'; e.onclick = x => { if (x.target.tagName === 'BUTTON') { const a = S.act; if (a) a.f(); } else if (c === 'tp-rc') { S.shut = true; e.remove(); } }; return e; };
const card = make('tp-rc'), line = make('tp-ln');
function paint() {
  const n = Math.round(((S.t1 || Date.now()) - T0) / 1000), sec = n < 60 ? n + '초' : Math.floor(n / 60) + '분 ' + n % 60 + '초', old = S.t1 && Date.now() - S.t1;
  for (const e of [card, line]) { const q = s => e.querySelector(s); e.classList.toggle('ok', S.k === 'ok'); e.classList.toggle('no', S.k === 'no'); q('b').textContent = S.k === 'ok' ? '✓ 티팟 백업 끝' : S.k === 'no' ? '티팟 백업이 멈췄어요' : S.cat ? S.cat + '에 올리는 중' : '티팟 백업 받는 중'; q('em').textContent = sec; if (q('.tp-m').textContent !== S.m) q('.tp-m').textContent = S.m; q('u').style.width = Math.max(4, S.p * 100) + '%'; const b = q('button'); b.hidden = !S.act; if (S.act) b.textContent = S.act.b; }
  if (S.shut || S.k === 'ok' && old > 7000) card.remove(); else if (!card.isConnected && document.body) document.body.append(card);
  let h = ''; try { h = decodeURIComponent(location.hash.slice(1)); } catch (e) { }
  const sh = S.cat && (h + '/').startsWith('c=' + S.cat + '/') && document.querySelector('#main .sh'); if (!sh || S.k === 'ok' && old > 12000) line.remove(); else if (sh.nextSibling !== line) sh.after(line);
}
addEventListener('message', e => {
  const d = e.data; if (!OK.test(e.origin) || !d || typeof d !== 'object' || op && e.source !== op || !rid || d.rid !== rid) return; src = e.source; org = e.origin;
  if (d.type === 'tp-hello') return got ? tell() : src.postMessage({ type: 'tp-ready', rid, cap: 2 }, org);
  if (d.type !== 'tp-data' || got || !Array.isArray(d.ms)) return; got = d; const n = new Set(d.ms.filter(m => m && !m.g).map(m => String(m.i).replace(/-q$/, ''))).size;
  say(`티팟에서 ${n ? n + '턴' : '도입부'} 받았어요 · 여는 중…`, .1); wake(d);
});
const iv = setInterval(() => { paint(); if (S.k === 'ok' && Date.now() - S.t1 > 15000) clearInterval(iv); }, 250); paint();
// 티팟에 먼저 '받을 준비 됐어요' (티팟 탭은 뒤로 가면 시계가 멈출 수 있어서 이쪽에서 부름)
{ let k = 0; const hi = () => { if (got) return; if (op) try { op.postMessage({ type: 'tp-ready', rid, cap: 2 }, '*'); } catch (e) { } if (++k === 24) say('티팟 탭에서 글이 안 넘어왔어요 · 티팟 탭으로 한 번 갔다 오면 이어서 받아요', .04); setTimeout(hi, 500); }; hi(); }
