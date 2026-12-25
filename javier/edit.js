/* 하비에르 대문 — 글씨 고치기 (토큰 있는 기기에서만 연필이 보임 · 방문자는 보기만)
   글씨 = text.json { at, name, bio, cards:[{t,d}…] } → viewer/data.js 의 기본 글씨 위에 덮어씀 (비우면 기본 글씨로)
   카드 링크는 여기서 안 바꿈: 가운데(Luvlog) = javier/luvlog/ · 양옆은 링크 없는 카드 */
(function () {
  var FILE = 'javier/text.json', KEEP = 'jv_text', P = window.LL_DATA.page;
  var base = { name: P.profile.name, bio: P.profile.bio, cards: P.links.map(function (l) { return { t: l.title, d: l.desc }; }) };
  function local() { try { return JSON.parse(localStorage.getItem(KEEP)) || {}; } catch (e) { return {}; } }
  function put(x) {
    P.profile.name = x.name || base.name; P.profile.bio = x.bio || base.bio;
    P.links.forEach(function (l, i) { var c = (x.cards || [])[i] || {}; l.title = c.t || base.cards[i].t; l.desc = c.d || base.cards[i].d; });
  }
  function js(src, cb) { var s = document.createElement('script'); s.src = src; s.onload = cb || null; document.body.appendChild(s); return s; }
  function token() { try { return !!localStorage.getItem('bang_gh_token'); } catch (e) { return false; } }

  /* 글씨 먼저 받고 화면 시작 (3초 안에 안 오면 기본 글씨로) · 방금 저장한 기기는 사이트에 반영되기 전까지 자기 것 */
  var begun = false;
  function begin(x) {
    if (begun) return; begun = true;
    var mine = local(); if (token() && (mine.at || 0) > (x.at || 0)) x = mine;
    put(x); js('viewer/app.js?v=2', function () { if (token()) pencil(); });
  }
  setTimeout(function () { begin({}); }, 3000);
  fetch('text.json?t=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : {}; }).then(begin, function () { begin({}); });

  /* 링크 없는 카드는 눌러도 빈 창이 안 열리게 · 블로그는 새 창 말고 이 창에서 */
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]'); if (!a) return;
    if (a.getAttribute('href') === '#') e.preventDefault();
    else if (/\/javier\/luvlog\/$/.test(a.href)) a.target = '_self';
  }, true);

  function pencil() {
    var css = document.createElement('style');
    css.textContent = '.jv-pen,.jv-ed button{font:600 11px/1 ui-monospace,Menlo,monospace;letter-spacing:.08em;color:#d9b84e;background:#0b0a08;border:1px solid #b9983a;cursor:pointer}'
      + '.jv-pen{position:fixed;right:14px;bottom:calc(14px + env(safe-area-inset-bottom));z-index:9998;padding:10px 12px}'
      + '.jv-ed{position:fixed;inset:0;z-index:9999;display:flex;align-items:flex-end;justify-content:center;background:rgba(0,0,0,.6)}'
      + '.jv-ed form{box-sizing:border-box;width:100%;max-width:420px;max-height:82vh;overflow:auto;padding:16px 16px calc(16px + env(safe-area-inset-bottom));background:#0b0a08;border:1px solid #b9983a;color:#e9e2d0}'
      + '.jv-ed b{display:block;margin:14px 0 6px;font:600 10px/1 ui-monospace,Menlo,monospace;letter-spacing:.14em;color:#b9983a}.jv-ed b:first-child{margin-top:0}'
      + '.jv-ed input,.jv-ed textarea{box-sizing:border-box;display:block;width:100%;margin:0 0 6px;padding:8px 9px;font:13px/1.6 inherit;font-family:inherit;font-size:13px;color:#e9e2d0;background:#15130e;border:1px solid #3a3324;border-radius:0;outline:0;resize:vertical}'
      + '.jv-ed :focus{border-color:#d9b84e}.jv-ed p{display:flex;align-items:center;gap:8px;margin:14px 0 0}.jv-ed button{padding:10px 14px}.jv-ed i{flex:1;font-style:normal;font-size:11px;color:#a89a78}';
    document.head.appendChild(css);
    var b = document.createElement('button'); b.type = 'button'; b.className = 'jv-pen'; b.textContent = '✎ EDIT'; b.setAttribute('aria-label', '글씨 고치기');
    b.onclick = sheet; document.body.appendChild(b);
  }
  function sheet() {
    var w = document.createElement('div'), f = document.createElement('form'); w.className = 'jv-ed'; w.setAttribute('role', 'dialog'); w.setAttribute('aria-label', '글씨 고치기'); w.appendChild(f);
    function head(t) { var e = document.createElement('b'); e.textContent = t; f.appendChild(e); }
    function box(v, label, rows) { var e = document.createElement(rows ? 'textarea' : 'input'); if (rows) e.rows = rows; e.value = v || ''; e.setAttribute('aria-label', label); f.appendChild(e); return e; }
    head('PROFILE'); var nm = box(P.profile.name, '이름'), bio = box(P.profile.bio, '소개', 2);
    var cs = P.links.map(function (l, i) { head('CARD ' + (i + 1) + (i === 1 ? ' · 블로그로 들어감' : '')); return { t: box(l.title, '카드 ' + (i + 1) + ' 제목'), d: box(l.desc, '카드 ' + (i + 1) + ' 글', 2) }; });
    var p = document.createElement('p'), st = document.createElement('i'), no = document.createElement('button'), ok = document.createElement('button');
    no.type = 'button'; no.textContent = '취소'; ok.type = 'submit'; ok.textContent = '저장'; p.append(st, no, ok); f.appendChild(p);
    function close() { w.remove(); }
    no.onclick = close; w.addEventListener('click', function (e) { if (e.target === w) close(); });
    f.onsubmit = function (e) {
      e.preventDefault(); ok.disabled = true; st.textContent = '저장 중…';
      var x = { at: Date.now(), name: nm.value.trim(), bio: bio.value.trim(), cards: cs.map(function (c) { return { t: c.t.value.trim(), d: c.d.value.trim() }; }) };
      lib().then(function () { var j = {}; j[FILE] = { fallback: {}, mutate: function () { return x; } }; return window.ghdb.repo().commit('대문: 글씨', null, j); })
        .then(function () { try { localStorage.setItem(KEEP, JSON.stringify(x)); } catch (e) {} location.reload(); },
          function (err) { ok.disabled = false; st.textContent = '저장이 안 됐어요' + (err && (err.status === 401 || err.status === 403) ? ' · 토큰을 확인해 주세요' : ''); });
    };
    document.body.appendChild(w); nm.focus({ preventScroll: true });
  }
  function lib() { return window.ghdb ? Promise.resolve() : new Promise(function (res, rej) { js('../ghdb.js?v=22', res).onerror = rej; }); }
})();
