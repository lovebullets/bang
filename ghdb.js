/* ==========================================================================
   ghdb.js — GitHub 저장소를 데이터베이스처럼 쓰는 모듈 (공통 엔진 · bang · white 같이)
   - 다른 사이트가 쓸 때는 먼저 window.BANG_SITE (안쪽 화면) 또는 window.GHDB_SITE (바깥 화면 · white engine.js) 를 정함 :
       owner · repo · tokenKey · name(이름) · root(사이트 맨 위 경로) · onKey(자물쇠 눌렀을 때) · keyTitle [켜짐, 꺼짐]
       onWrite { 옛 경로: 워크플로 } 데이터 저장소에 저장한 뒤 부를 것 · quietFiles 사진만 바뀐 커밋은 되돌리기에 안 알림
     white 만의 것(실시간 · QR · 예전 표 문법 · 시온 기록)은 white ghdb.js 가 이 위에 얹음
   - 글 목록: data/posts.json  /  본문: data/post/<게시판>/<id>.html  /  사진: data/images/<무작위>.<확장자>
   - 쓰기(커밋)는 이 기기에 저장된 GitHub 토큰으로 · 잠금이 켜져 있으면 data/ 는 암호화해서 (vault.js)
   - 사진은 올리기 전에 항상 새로 그려서 메타데이터(EXIF·GPS·기기·시각·색 프로필·파일 이름)를 모두 버림
   ========================================================================== */
(function () {
    // 저장소는 사이트 주소에서 알아서 찾음:  <계정>.github.io/<저장소>/ → 계정/저장소
    var OWNER = 'lovebullets';
    var REPO = 'bang';
    var BRANCH = 'main';
    (function () {
        var m = /^([a-z0-9-]+)\.github\.io$/i.exec(location.hostname);
        if (!m) return;
        OWNER = m[1];
        var first = location.pathname.split('/').filter(Boolean)[0];
        REPO = first && !/\.html?$/i.test(first) ? first : m[1] + '.github.io';
    })();
    var TOKEN_KEY = 'bang_gh_token';   // 같은 주소(lovebullets.github.io)의 다른 저장소와 안 섞이게 bang_ 으로
    var SITE_P = window.BANG_SITE || window.GHDB_SITE || null;   // 다른 사이트(white)가 이 엔진을 불러 쓸 때
    if (SITE_P) { OWNER = SITE_P.owner || OWNER; REPO = SITE_P.repo || REPO; TOKEN_KEY = SITE_P.tokenKey || TOKEN_KEY; }
    var ME = document.currentScript ? document.currentScript.src : location.href;
    var SELF = document.currentScript ? new URL('./', document.currentScript.src).pathname : '/' + REPO + '/';
    if (SITE_P) SELF = SITE_P.root || new URL('./', document.baseURI).pathname;   // 데이터는 부른 사이트 쪽

    // GitHub API 응답은 브라우저가 60초간 기억(캐시)해서, 연달아 저장하면 옛 상태를 받음 → 항상 새로 받기
    // 답이 아예 안 오면 끊음 (끝없이 도는 것 막기): 받기 1분 · 올리기 5분 — 답이 오기 시작하면 내려받는 시간은 안 잼
    async function nfetch(url, opts) {
        opts = opts || {}; opts.cache = 'no-store';
        var ac = window.AbortController && !opts.signal ? new AbortController() : null, tm = ac && setTimeout(function () { ac.abort(); }, opts.body ? 300000 : 60000); if (ac) opts.signal = ac.signal;
        try { return await fetch(url, opts); } catch (e) { if (ac && ac.signal.aborted) throw Object.assign(new Error('GitHub 에서 답이 안 와요 · 인터넷을 확인하고 다시 해 주세요'), { stay: 1 }); e.net = 1; throw e; } finally { clearTimeout(tm); }
    }

    /* ---------------- 암호화 (vault.js) ----------------
       커밋 메시지에는 내용이 드러나지 않게 '종류: 저장'만 남김 (저장소가 공개라서) */
    var td = new TextDecoder();
    // 잠금 엔진(vault.js)이 아예 안 불러와졌으면 잠글 자리엔 안 씀 (공개 저장소에 평문이 남지 않게) · 잠그지 않는 자리(javier/ 등)는 그대로
    var LOCKED = (window.VAULT_SITE || {}).private || ['data/'];
    function bare(path, v) {
        if (path == null || LOCKED.some(function (x) { return String(path).indexOf(x) === 0; })) return Promise.reject(Object.assign(new Error('잠금을 못 불러와서 저장하지 않았어요. 새로고침해 주세요.'), { stay: 1 }));
        return Promise.resolve(v);
    }
    function openText(bytes) { return window.vault ? window.vault.openText(bytes) : Promise.resolve(td.decode(bytes)); }
    function sealText(path, text) { return window.vault ? window.vault.sealText(path, text) : bare(path, text); }
    function sealBytes(path, bytes) { return window.vault ? window.vault.sealBytes(path, bytes) : bare(path, bytes); }
    function safeMsg(m) {
        var s = String(m || ''), i = s.indexOf(':');
        return (i > 0 && i <= 12 ? s.slice(0, i) + ': ' : '') + '저장';
    }

    /* ---------------- 토큰 ---------------- */
    function getToken() { try { return localStorage.getItem(TOKEN_KEY) || ''; } catch (e) { return ''; } }
    function setToken(t) { try { t ? localStorage.setItem(TOKEN_KEY, t) : localStorage.removeItem(TOKEN_KEY); } catch (e) {} }

    // 확인 · 입력 창 (공통 엔진 ask.js · 못 받으면 기본 창)
    function box() {
        return import(new URL('ask.js?v=1', ME).href).then(function () { return window.bangAsk; }).catch(function () {
            return { yes: async function (t) { return confirm(t); }, get: async function (t) { return prompt(t); } };
        });
    }
    var asking = null;   // 여러 저장이 같이 물어도 창 하나
    function askToken() {
        return asking = asking || askTok().finally(function () { asking = null; });
    }
    async function askTok() {
        var t = await (await box()).get(
            '이 기기에서 글을 쓰려면 GitHub 토큰이 필요해요\n처음 한 번만 넣으면 돼요.\n\n' +
            'GitHub → Settings → Developer settings → Fine-grained tokens\n' +
            '→ Repository access: ' + OWNER + '/' + REPO + ' 만 선택\n' +
            '→ Permissions: Contents = Read and write, Actions = Read and write\n\n' +
            '만든 토큰을 붙여 넣어 주세요.', '', { ph: '토큰 붙여넣기', raw: 1, ok: '켜기' });
        if (t && t.trim()) {
            setToken(t.trim()); updateKeyIcon();
            if (window.vault && window.vault.afterToken) window.vault.afterToken();   // 방패 바로 보이기
            return t.trim();
        }
        return '';
    }
    async function requireToken() {
        var t = getToken() || await askToken();
        if (!t) throw new Error('GitHub 토큰이 없어 저장하지 못했습니다.');
        return t;
    }
    function bytesToB64(bytes) {
        var bin = '';
        for (var i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
        return btoa(bin);
    }

    /* ---------------- 사진: 메타데이터 버리기 ----------------
       픽셀만 캔버스에 다시 그려서 새 파일로 → EXIF·GPS·기기·촬영 시각·색 프로필·주석이 하나도 안 남음
       (회전은 브라우저가 그릴 때 반영). 투명한 사진은 PNG, 나머지는 JPEG */
    /* NovelAI 는 프롬프트를 투명도(또는 색)의 끝자리에 숨김 → 다시 그려도, 손실 webp 로 바꿔도 투명도에는 그대로 남음
       noHide = 그린 캔버스에서 그 자리를 지움 (눈에는 안 보이는 차이) · 진짜 투명한 곳이 있으면 true, 없으면 흰 바탕을 깔고 false */
    function noHide(g, w, h) {
        var im = g.getImageData(0, 0, w, h), px = im.data, i, a, alpha = false;
        for (i = 3; i < px.length; i += 4) if (px[i] < 250) { alpha = true; break; }
        if (!alpha) { g.globalCompositeOperation = 'destination-over'; g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'source-over'; return false; }
        for (i = 0; i < px.length; i += 4) { a = px[i + 3]; a = px[i + 3] = a > 249 ? 255 : a & 252; if (a) { px[i] |= 1; px[i + 1] |= 1; px[i + 2] |= 1; } else px[i] = px[i + 1] = px[i + 2] = 0; }
        g.putImageData(im, 0, 0); return true;
    }
    /* 그림 파일에서 그림 아닌 칸을 전부 뺌 (사파리가 새로 적는 Exif 까지) · JPG = APP1~15(Adobe 색 표시만 남김) · 주석 / PNG = 꼭 필요한 칸만 / WEBP = EXIF · XMP · ICCP */
    function pure(b) {
        var out = [], v = new DataView(b.buffer, b.byteOffset, b.length), i = 2, n, t, p = 0, z, name = function (k) { return String.fromCharCode(b[k], b[k + 1], b[k + 2], b[k + 3]); };
        if (b[0] === 0x89 && b[1] === 0x50) { out.push(b.subarray(0, 8)); for (i = 8; i + 12 <= b.length; i += n) { n = v.getUint32(i) + 12; if (/^(IHDR|PLTE|tRNS|IDAT|IEND)$/.test(name(i + 4))) out.push(b.subarray(i, i + n)); } }
        else if (b[0] === 0xff && b[1] === 0xd8) { out.push(b.subarray(0, 2)); while (i + 4 <= b.length && b[i] === 0xff && b[i + 1] !== 0xda) { t = b[i + 1]; n = v.getUint16(i + 2) + 2; if (!(t > 0xe0 && t <= 0xef && t !== 0xee || t === 0xfe)) out.push(b.subarray(i, i + n)); i += n; } out.push(b.subarray(i)); }
        else if (name(0) === 'RIFF' && name(8) === 'WEBP') { out.push(b.slice(0, 12)); for (i = 12; i + 8 <= b.length; i += n) { n = v.getUint32(i + 4, true); n += 8 + (n & 1); t = name(i); if (/^(EXIF|XMP |ICCP)$/.test(t)) continue; z = b.slice(i, i + n); if (t === 'VP8X') z[8] &= 0x12; out.push(z); } }
        else return b;
        z = new Uint8Array(out.reduce(function (a, x) { return a + x.length; }, 0)); out.forEach(function (x) { z.set(x, p); p += x.length; }); if (name(0) === 'RIFF') new DataView(z.buffer).setUint32(4, z.length - 8, true); return z;
    }
    /* 이미 만든 그림 바이트 → 공개해도 되는 바이트 (투명도가 든 것만 새로 그림 · 움직이는 그림은 칸만 뺌) */
    async function wash(b) {
        var s = '', i; for (i = 0; i < Math.min(b.length, 64); i++) s += String.fromCharCode(b[i]);
        if (!(b[0] === 0x89 && b[25] !== 2 || /^RIFF/.test(s) && /ALPH|VP8L|VP8X/.test(s) && !/ANIM/.test(s))) return pure(b);
        var bmp = await createImageBitmap(new Blob([b])), c = document.createElement('canvas'), g = c.getContext('2d'); c.width = bmp.width; c.height = bmp.height; g.drawImage(bmp, 0, 0); if (bmp.close) bmp.close();
        return new Uint8Array(await (await encode(c, noHide(g, c.width, c.height), .97)).arrayBuffer());
    }
    async function encode(c, alpha, q) {   // webp → 못 만드는 기기(사파리)는 투명하면 PNG, 아니면 JPEG
        var f = function (t) { return new Promise(function (ok) { c.toBlob(ok, t, q); }); }, b = await f('image/webp'); if (!b || b.type !== 'image/webp') b = await f(alpha ? 'image/png' : 'image/jpeg');
        return new Blob([pure(new Uint8Array(await b.arrayBuffer()))], { type: b.type });
    }
    async function cleanImage(file) {
        var bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
        var c = document.createElement('canvas');
        c.width = bmp.width; c.height = bmp.height;
        var g = c.getContext('2d');
        g.drawImage(bmp, 0, 0);
        // 눈에 안 보이는 투명도(NovelAI 그림은 255 · 254 로 글자를 숨겨 둠)는 투명으로 안 침 → 큰 PNG 대신 JPEG (용량 1/5 · 숨은 글자도 없어짐)
        var alpha = noHide(g, c.width, c.height);
        if (bmp.close) bmp.close();
        var type = alpha ? 'image/png' : 'image/jpeg';
        var blob = await new Promise(function (ok) { c.toBlob(ok, type, 0.97); });   // 97 = 원본과 눈에 띄는 차이 0%
        return { bytes: pure(new Uint8Array(await blob.arrayBuffer())), ext: alpha ? 'png' : 'jpg' };
    }
    /* 같은 사진 찾기: 파일 바이트 지문 (원래 파일 그대로 · 이름 · 날짜는 안 봄) */
    var PICS_AT = 'data/pics.json', PICS = {}, LISTS = {};
    async function hex(kind, bytes) { return Array.from(new Uint8Array(await crypto.subtle.digest(kind, bytes)), function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''); }
    async function fileSum(file) { return (await hex('SHA-256', await file.arrayBuffer())).slice(0, 24); }
    function randomName(ext) {
        var a = crypto.getRandomValues(new Uint8Array(10)), s = '';
        for (var i = 0; i < a.length; i++) s += ('0' + a[i].toString(16)).slice(-2);
        return 'data/images/' + s + '.' + ext;
    }

    /* ---------------- 열쇠 아이콘 ---------------- */
    function updateKeyIcon() {
        var btn = document.getElementById('btn-key');
        if (!btn) return;
        var on = !!getToken();
        btn.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="10.5" width="14" height="10" rx="2"/>' + (on ? '<path d="M8.5 10.5V7.5a3.5 3.5 0 0 1 6.8-1.2"/>' : '<path d="M8.5 10.5V7.5a3.5 3.5 0 0 1 7 0v3"/>') + '<path d="M12 14.5v2"/></svg>';
        var kt = SITE_P && SITE_P.keyTitle || ['GitHub 토큰 (드림홈 · 갠홈)', '글쓰기 켜기 (GitHub 토큰 입력)'];
        btn.title = on ? kt[0] : kt[1];
    }
    // 자물쇠 → 토큰 두 칸: 드림홈(bang) 글쓰기 · 갠홈(white) MAIN 고치기 (따로 저장 · 섞이면 403)
    var WTK = 'white_gh_token';
    function wTok() { try { return localStorage.getItem(WTK) || ''; } catch (e) { return ''; } }
    function setWTok(t) { try { t ? localStorage.setItem(WTK, t) : localStorage.removeItem(WTK); } catch (e) {} }
    function tokPanel() {
        var old = document.getElementById('gh-key-panel'); if (old) old.remove();
        var bg = document.createElement('div');
        bg.id = 'gh-key-panel';
        bg.style.cssText = 'position:fixed;inset:0;z-index:30000;background:rgba(0,0,0,.25);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;padding:20px;';
        var tail = function (t) { return t ? '들어 있음 ··· ' + t.slice(-4) : '없음'; };
        var row = function (k, name, sub, t) {
            return '<div style="text-align:left;padding:12px 0;border-top:1px solid rgba(128,128,128,.18)">' +
                '<div style="display:flex;align-items:baseline;gap:6px;white-space:nowrap"><b style="font-size:12.5px">' + name + '</b><span style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;font-size:11px;opacity:.55">' + sub + '</span>' +
                '<span data-st="' + k + '" style="font-size:11px;opacity:.7">' + tail(t) + '</span></div>' +
                '<div style="display:flex;gap:6px;margin-top:8px;align-items:center">' +
                    '<span style="flex:1;min-width:0;height:30px;overflow:hidden;border-radius:8px;background:rgba(120,120,128,.12)"><input data-in="' + k + '" type="password" autocomplete="off" placeholder="' + (t ? '새 토큰으로 바꾸기' : '토큰 붙여 넣기') + '" style="display:block;width:calc(100% / .8125);height:calc(30px / .8125);padding:0 12px;border:0;background:transparent;color:inherit;font:inherit;font-size:16px;outline:none;transform:scale(.8125);transform-origin:0 0"></span>' +
                    '<button data-k="save-' + k + '" style="flex:none;height:30px;padding:0 12px;border:0;border-radius:8px;background:currentColor;cursor:pointer"><span style="color:var(--back-color,#fff);font-size:12px;font-weight:600">저장</span></button>' +
                    (t ? '<button data-k="off-' + k + '" style="flex:none;height:30px;padding:0 8px;border:0;background:none;color:inherit;opacity:.6;font:inherit;font-size:11.5px;cursor:pointer">해제</button>' : '') +
                '</div></div>';
        };
        bg.innerHTML =
            '<div style="background:var(--back-color,#fff);color:var(--main-color,#333);border-radius:12px;padding:18px 18px 12px;max-width:340px;width:100%;box-shadow:0 14px 40px rgba(0,0,0,.14);font-size:13px">' +
              '<div style="font-size:13px;font-weight:600;margin-bottom:4px">GitHub 토큰</div>' +
              '<div style="font-size:11px;opacity:.6;line-height:1.5;margin-bottom:10px">저장소마다 따로 넣어요. 세분화 토큰은 그 저장소를 가진 계정에서 만들어야 해요 (Contents 읽기/쓰기).</div>' +
              row('bang', SITE_P ? (SITE_P.name || REPO) : '드림홈', REPO + ' · 글쓰기', getToken()) +
              (SITE_P ? '' : row('white', '갠홈', 'white · MAIN 고치기', wTok())) +
              '<div style="display:flex;justify-content:space-between;padding-top:10px;border-top:1px solid rgba(128,128,128,.18)">' +
                '<span></span>' +
                '<button data-k="close" style="background:none;border:none;color:inherit;font:inherit;font-weight:600;font-size:12px;cursor:pointer">닫기</button>' +
              '</div>' +
            '</div>';
        document.body.appendChild(bg);
        bg.addEventListener('click', async function (e) {
            var b = e.target.closest ? e.target.closest('[data-k]') : null, k = b && b.getAttribute('data-k');
            if (e.target === bg || k === 'close') return bg.remove();
            if (k === 'save-bang' || k === 'save-white') {
                var w = k === 'save-white', v = (bg.querySelector('[data-in="' + (w ? 'white' : 'bang') + '"]').value || '').trim();
                if (!v) return;
                if (w) setWTok(v); else { setToken(v); updateKeyIcon(); if (window.vault && window.vault.afterToken) window.vault.afterToken(); }
                b.querySelector('span').textContent = '저장됨';
                setTimeout(tokPanel, 500);
            }
            if (k === 'off-bang' && await (await box()).yes('드림홈 토큰을 이 기기에서 지울까요?')) { setToken(''); updateKeyIcon(); tokPanel(); }
            if (k === 'off-white' && await (await box()).yes('갠홈 토큰을 이 기기에서 지울까요?')) { setWTok(''); tokPanel(); }
        });
    }
    function onKeyClick() { if (SITE_P && SITE_P.onKey) SITE_P.onKey(); else tokPanel(); }
    function wireKey() {
        var btn = document.getElementById('btn-key');
        if (btn) { btn.addEventListener('click', onKeyClick); updateKeyIcon(); }
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wireKey); else wireKey();   // 나중에 불러도 (shell.js)

    /* ---------------- 저장소 ----------------
       여러 파일 추가/삭제 + JSON 수정을 커밋 하나로 처리 (Git Data API)
       드림홈(bang)과 MAIN(갠홈 white · caveduck/white.js)이 같은 틀을 씀 → c 로 다른 점만 넘김
         c = { owner, name, label, token(), onBadToken(), site(없으면 원본 주소만), openText(bytes), seal(path, text), sealBytes(path, bytes), guard()(쓰기 전 확인), denyMsg } */
    function Repo(name, c) {
        c = c || {};
        this.c = c;
        this.owner = c.owner || OWNER;
        this.name = name;
        this.label = c.label || name;
        this.base = 'https://api.github.com/repos/' + this.owner + '/' + name;
        this.raw = 'https://raw.githubusercontent.com/' + this.owner + '/' + name + '/' + BRANCH + '/';
        this.site = c.owner ? c.site || null : name === REPO ? SELF : null;   // 사이트 주소로 읽는 건 이 저장소 것만
    }
    var R = Repo.prototype;
    R.tok = function () { return this.c.token ? this.c.token() : getToken(); };
    R.hdr = function (extra) {
        var h = { 'Accept': 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' }, t = this.tok();
        if (t) h['Authorization'] = 'Bearer ' + t;
        for (var k in extra || {}) h[k] = extra[k];
        return h;
    };
    R.need = function () {
        if (this.c.guard) return this.c.guard();
        if (!this.c.token) return getToken() ? null : requireToken();   // 물어봐야 할 때만 기다림
        if (!this.tok()) throw new Error(this.label + ' 토큰이 없어요');
    };
    R.err = async function (res, what) {
        var msg = '';
        try { msg = (await res.json()).message || ''; } catch (e) {}
        if (res.status === 401) { if (this.c.onBadToken) this.c.onBadToken(); else { setToken(''); updateKeyIcon(); } msg = this.label + ' 토큰이 올바르지 않거나 만료됐어요. 다시 넣어 주세요.'; }
        else if (res.status === 403 && /not accessible by personal access token/i.test(msg)) msg = this.c.denyMsg || (SITE_P || this.name !== REPO) && '이 토큰엔 ' + this.name + ' 저장소 쓰기 권한이 없어요. GitHub 토큰 설정에서 ' + this.name + ' 에 Contents 읽기/쓰기를 넣어 주세요.' || '이 토큰엔 bang 저장소 쓰기 권한이 없어요. 자물쇠 → 드림홈 칸에 lovebullets 계정에서 만든 토큰(저장소 bang · Contents 읽기/쓰기)을 넣어 주세요. (갠홈 토큰은 갠홈 칸에)';
        var e = new Error(what + ' 실패 (' + res.status + ') ' + msg);
        e.status = res.status;
        return e;
    };
    R.openText = function (b) { return this.c.openText ? this.c.openText(b) : openText(b); };
    R.seal = function (p, t) { return this.c.seal ? this.c.seal(p, t) : sealText(p, t); };
    R.sealB = function (p, b) { return this.c.sealBytes ? this.c.sealBytes(p, b) : sealBytes(p, b); };
    R.api = async function (path, opts) {
        opts = opts || {};
        for (var attempt = 0; ; attempt++) {
            if (opts.onWait && opts.onWait.stop && opts.onWait.stop()) throw Object.assign(new Error('취소했어요'), { stay: 1 });   // 저장 중 취소: 부르는 쪽이 onWait.stop 을 주면 단계마다 확인 (마지막 반영 직전까지)
            var res = await nfetch(this.base + path, {
                method: opts.method || 'GET',
                headers: this.hdr(opts.body ? { 'Content-Type': 'application/json' } : opts.raw ? { 'Accept': 'application/vnd.github.raw' } : {}),
                body: opts.body ? JSON.stringify(opts.body) : undefined,
                keepalive: !!opts.keepalive   // 페이지가 닫히는 순간에도 끝까지 보냄 (작은 요청만)
            });
            if ((res.status === 403 || res.status === 429) && attempt < 5) {
                var wait = Number(res.headers.get('retry-after')) || 20 * (attempt + 1);
                var txt = ''; try { txt = await res.clone().text(); } catch (e) {}
                if (res.status === 429 || /rate limit/i.test(txt)) {
                    if (opts.onWait) opts.onWait(wait);
                    await new Promise(function (r) { setTimeout(r, wait * 1000); });
                    continue;
                }
            }
            if (opts.allow404 && res.status === 404) return null;
            if (!res.ok) throw await this.err(res, this.label + path);
            if (opts.raw) return new Uint8Array(await res.arrayBuffer());
            return res.status === 204 ? null : res.json();
        }
    };
    function encPath(p) { return p.split('/').map(encodeURIComponent).join('/'); }
    // 파일 그대로 (토큰 있으면 API 최신본 · 없으면 사이트 배포본 → 원본 주소) · 없으면 null
    R.fetchRaw = async function (path, atRef) {
        var r;
        if (this.tok()) {
            r = await nfetch(this.base + '/contents/' + encPath(path) + '?ref=' + (atRef || BRANCH) + '&t=' + Date.now(), { headers: this.hdr({ 'Accept': 'application/vnd.github.raw' }) });
            if (r.status === 404) return null;
            if (!r.ok) throw await this.err(r, path + ' 읽기');
            return new Uint8Array(await r.arrayBuffer());
        }
        if (this.site) r = await nfetch(this.site + path + '?t=' + Date.now());
        if (!r || !r.ok) r = await nfetch(this.raw + encPath(path) + '?t=' + Date.now());
        return r.ok ? new Uint8Array(await r.arrayBuffer()) : null;
    };
    // 글자 파일 읽기 · 잠겨 있으면 풀어서
    // 같은 파일을 여러 곳이 (거의) 같이 읽으면 한 번만 받아서 나눠 씀 (1.5초) · 누가 저장하면(NOW 가 바뀌면) 바로 새로 받음 · 맨 위 창에 세서 iframe 안팎도 같이
    var SOON = {}, KEEP = 1500;
    function now() { var w = window; try { if (window.top.location.origin === location.origin) w = window.top; } catch (e) {} return w; }
    function saved() { try { var w = now(); w.__ghSaved = (w.__ghSaved || 0) + 1; } catch (e) {} SOON = {}; try { TABS.postMessage(1); } catch (e) {} }
    var TABS = null; try { TABS = new BroadcastChannel('gh-saved'); TABS.onmessage = function () { SOON = {}; for (var k in REPOS) REPOS[k].last = null; for (k in DREPO) DREPO[k].last = null; }; } catch (e) {}   // 다른 탭에서 저장해도 바로 새로 받음
    R.readText = function (path, atRef) {
        var self = this, key = this.base + '|' + path + '|' + (atRef || '') + '|' + (this.tok() ? 1 : 0), n = now().__ghSaved || 0, c = SOON[key];
        if (c && c.n === n) return c.p;
        c = SOON[key] = { n: n };
        var drop = function () { if (SOON[key] === c) delete SOON[key]; };
        c.p = this.fetchRaw(path, atRef).then(function (b) { return b == null ? null : self.openText(b); });
        c.p.then(function () { setTimeout(drop, KEEP); }, drop);
        return c.p;
    };
    R.readJSON0 = async function (path, fallback, atRef) {
        var t = await this.readText(path, atRef);
        return t == null ? fallback : JSON.parse(t);
    };
    /* 데이터 저장소 길 바꾸기 (공통 엔진 store.js · white ghdb 와 같은 규칙)
       이 저장소의 data/stores.json paths 에 있는 옛 경로는 목적별 데이터 저장소에서 읽고 씀 · 없으면 예전 그대로
       데이터 저장소는 이 저장소와 같은 계정 · 토큰 · 잠금으로 (c 를 물려받음) */
    var STORES = 'data/stores.json', STORE_JS = 'https://xn--oi3b.love/store.js?v=9', DREPO = {}, mod = null;
    // 데이터 저장소(공개)는 안의 경로와 상관없이 늘 잠금 · 읽기 쉬운 모양 (store.js stringify) · 누가 어디서 부르든 이 틀 하나로만 (아래 repo() 도)
    //   잠금 설정을 못 불러왔거나 꺼져 있으면 저장하지 않고 멈춤 → 공개 저장소에 평문이 남는 일이 없게
    async function mustSeal(own) {
        if (own.c.seal) return;   // 다른 계정(MAIN)은 자기 열쇠 · guard 로
        var v = window.vault;
        if (v && v.ready) await Promise.race([v.ready, new Promise(function (ok) { setTimeout(ok, 5000); })]);
        if (!v || !v.enabled()) throw Object.assign(new Error('잠금 설정을 못 불러와서 데이터 저장소에 저장하지 않았어요. 새로고침 뒤 다시 해 주세요.'), { stay: 1 });
    }
    function dataRepo(own, n) {
        var k = own.base + '|' + n;
        return DREPO[k] || (DREPO[k] = new Repo(n, Object.assign({}, own.c, { owner: own.owner, site: null, label: n, noStore: true,
            seal: async function (p, t) { await mustSeal(own); return own.seal('data/' + p, t); },
            sealBytes: async function (p, b) { await mustSeal(own); return own.sealB(p == null ? null : 'data/' + p, b); },
            fmt: function (v) { return mod ? mod.stringify(v) : JSON.stringify(v) + '\n'; } })));
    }
    var DATA_RE = new RegExp('^' + REPO.replace(/[^\w-]/g, '\\$&') + '-(?!img-)[a-z]+-\\d+$');   // <사이트>-<목적>-<번호> (사진 저장소 -img- 는 부르는 쪽이 잠가서 줌)
    R.store = function () {
        if (this.c.noStore) return Promise.resolve(null);
        if (!this._sp) {
            var self = this;
            var g = {
                repoName: self.name,
                hasToken: function () { return !!self.tok(); },
                repo: function (n) {
                    if (n === self.name) return self;
                    return dataRepo(self, n);
                }
            };
            this._sp = import(STORE_JS).then(function (m) { mod = m; return m.open({ ghdb: g, code: self.name }); }, async function (e) {
                // 엔진도 목록도 못 받았으면 길이 켜져 있는지 모르는 것 → 옛 자리에 쓰면 기록이 두 곳으로 갈라지니 멈춤
                var S;
                try { S = await self.readJSON0(STORES, null); } catch (e2) { self._sp = null; throw e2; }
                if (S && [].concat(S.paths || [], S.paths2 || []).some(function (r) { return r.on !== false; })) { self._sp = null; throw new Error('저장 엔진(store.js)을 못 불러와서 멈췄어요. 잠시 뒤 다시 해 주세요.'); }
                console.warn('[ghdb] store.js', e); return null;
            });
        }
        return this._sp;
    };
    R.routed = async function (path, lazy) {   // lazy: 목록이 10분 안 것이면 새로 받는 건 뒤에서 (글 읽기 · 저장은 늘 새 목록으로)
        if (path === STORES || this.c.noStore) return null;
        var s = await this.store();
        if (s) { if (lazy && s.S && Date.now() - s.at < 6e5) s.fresh(); else await s.fresh(); }
        var rt = s && s.enabled && s.route(path);
        return rt ? { s: s, kind: rt.kind, file: rt.file, split: rt.split || null } : null;
    };
    // 옮긴 파일: 데이터 저장소에 아직 없으면 옛 자리 (처음 저장할 때 옛 내용을 바탕으로 생김)
    var NONE = {};
    R.readRouted = async function (rt, path, fallback) {
        var v = rt.split && rt.s.readDoc ? await rt.s.readDoc(rt.kind, rt.file, rt.split, NONE) : await rt.s.read(rt.kind, rt.file, NONE);
        return v === NONE ? this.readJSON0(path, fallback) : v;
    };
    // 글자 파일 (글 본문 등): 옮긴 경로면 데이터 저장소 것 · 거기 없으면 옛 자리 · 옮긴 경로가 아니면 undefined (부른 쪽이 원래대로)
    R.routedText = async function (path) {
        var rt = await this.routed(path, true);
        if (!rt) return undefined;
        var t = await rt.s.repo(rt.kind, rt.s.where(rt.kind, rt.file)).readText(rt.file);
        return t == null ? this.readText(path) : t;
    };
    // 저장이 끝나기 전에 먼저 보여 줄 값 (되돌리기 undo.js · 케덕 엔진): 맨 위 창에 모아 둠 → 같은 사이트 iframe 도 같이 봄 · 커밋할 때 읽는 건(atRef) 진짜 파일
    function holdBox() { var w = window; try { if (window.top.location.origin === location.origin) w = window.top; } catch (e) {} return w.__ghHold || (w.__ghHold = {}); }
    function held(base, path) { var h = holdBox()[base + '|' + path]; return h ? { v: h.v == null ? null : JSON.parse(JSON.stringify(h.v)) } : null; }
    // hold(저장소 base, 경로, 값) → 놓기 함수 (저장 끝나면 부름)
    function hold(base, path, v) {
        var b = holdBox(), k = base + '|' + path, h = b[k] || (b[k] = { n: 0 }), done = false;
        h.v = v; h.n++;
        return function () { if (done) return; done = true; if (--h.n <= 0 && b[k] === h) delete b[k]; };
    }
    R.readJSON = async function (path, fallback, atRef) {
        if (!atRef) { var hv = held(this.base, path); if (hv) return hv.v == null ? fallback : hv.v; }
        if (!atRef) { var rt = await this.routed(path); if (rt) return this.readRouted(rt, path, fallback); }
        return this.readJSON0(path, fallback, atRef);
    };
    // 파일 바이트 그대로 (잠긴 채)
    R.readBytes = async function (path) {
        var rt = await this.routed(path, true);
        if (rt) {   // 데이터 저장소로 옮긴 사진 · 거기 없으면 옛 자리
            try { return await rt.s.repo(rt.kind, rt.s.where(rt.kind, rt.file)).readBytes(rt.file); } catch (e) { if (e.status !== 404) throw e; }
        }
        if (!this.c.token) await requireToken();   // 사이트 주소로 받으면 잠금이 풀린 채 와서 꼭 API 로
        var b = await this.fetchRaw(path);
        if (b == null) throw Object.assign(new Error(path + ' 읽기 실패 (404)'), { status: 404 });
        return b;
    };
    // 파일 바이트 → blob sha (커밋 전에 미리 올려둠) · 잠금이 켜져 있으면 암호화해서
    //   path: 그 경로 규칙대로 · 안 주면 늘 잠금 · true 면 안 잠금 (홈 화면 아이콘처럼 공개로 둘 것 · 이미 잠근 것)
    R.putBlob = async function (bytes, onWait, path) {
        var nd = this.need(); if (nd) await nd;
        if (path !== true) bytes = await this.sealB(path || null, bytes);
        var out = await this.api('/git/blobs', { method: 'POST', body: { content: bytesToB64(bytes), encoding: 'base64' }, onWait: onWait });
        return out.sha;
    };
    // 사진 올리기 준비: 메타데이터 버리고 · 무작위 이름 · 암호화 → { path, sha } (commit 의 files 에 넣기)
    //   같은 사진이면 새로 안 만들고 예전 것 그대로 (같은 주소): ① 파일 지문 → 주소 표 data/pics.json(잠김 · commit 이 저절로 적음) ② 표에 없는 예전 사진은 크기가 같은 것만 풀어서 견줌
    R.putImage = async function (file, onWait) {
        var sum = await fileSum(file).catch(function () { return ''; }), box = PICS[this.base] = PICS[this.base] || { sum: {}, path: {} };
        if (sum && box.sum[sum]) return box.sum[sum];
        var c = await cleanImage(file), r = null;
        try {
            var known = sum ? ((await this.readJSON(PICS_AT, {})) || {})[sum] : '';
            if (known) { var sha = await this.fileSha(known); if (sha) r = { path: known, sha: sha }; else if (await this.routed(known) && await this.readBytes(known)) r = { path: known, sha: await this.putBlob(c.bytes, onWait, known) }; }
            if (!r) r = await this.findSame('data/images', c.bytes);
        } catch (e) { console.warn('[ghdb] 같은 사진 찾기', e); }
        if (!r) { var path = randomName(c.ext); r = { path: path, sha: await this.putBlob(c.bytes, onWait, path) }; }
        if (sum) { box.sum[sum] = r; box.path[r.path] = sum; }
        return r;
    };
    // 폴더 안 파일 [{ path, sha, size }] (5분 기억 · 없는 폴더 = [])
    R.listDir = function (dir, fresh) {
        var k = this.base + '|' + dir, o = LISTS[k];
        if (o && !fresh && Date.now() - o.at < 3e5) return o.p;
        var p = this.api('/git/trees/' + BRANCH + ':' + dir, { allow404: true }).then(function (t) { return ((t && t.tree) || []).filter(function (x) { return x.type === 'blob'; }); });
        LISTS[k] = { at: Date.now(), p: p }; p.catch(function () { delete LISTS[k]; });
        return p;
    };
    R.fileSha = async function (path) {
        var i = path.lastIndexOf('/'), dir = path.slice(0, i), name = path.slice(i + 1), at = function (l) { var x = l.find(function (y) { return y.path === name; }); return x ? x.sha : ''; };
        return at(await this.listDir(dir)) || at(await this.listDir(dir, true));
    };
    // 그 폴더에서 내용이 똑같은 파일 → { path, sha } 또는 null · 평문은 git 지문으로, 잠근 것(크기 + 33바이트)은 풀어서
    R.findSame = async function (dir, bytes) {
        var l = await this.listDir(dir), n = bytes.length, head = new TextEncoder().encode('blob ' + n + '\0'), b = new Uint8Array(head.length + n), id = '';
        for (var i = 0; i < l.length; i++) {
            var x = l[i], hit = false;
            if (x.size === n) { if (!id) { b.set(head); b.set(bytes, head.length); id = await hex('SHA-1', b); } hit = x.sha === id; }
            else if (x.size === n + 33 && window.vault && window.vault.open) {
                var o = await this.readBytes(dir + '/' + x.path).then(function (v) { return window.vault.open(v); }).catch(function () { return null; });
                hit = !!o && o.length === n && o.every(function (v, j) { return v === bytes[j]; });
            }
            if (hit) return { path: dir + '/' + x.path, sha: x.sha };
        }
        return null;
    };
    // 커밋 하나로 (새 사진이 있으면 같은 사진 표도 같이): files = { 경로: blobSha 또는 null(삭제) }, json = { 경로: { mutate: fn(현재값)→새값, fallback } }, text = { 경로: 글자 }
    // 같은 저장소 커밋은 줄 세움 (동시에 하면 서로 덮음)
    R.commit = function (message, files, json, onWait, text) {
        var self = this, box = PICS[this.base], add = {};
        if (box) Object.keys(files || {}).forEach(function (p) { if (files[p] && box.path[p]) add[box.path[p]] = p; });
        if (Object.keys(add).length) { var was = (json || {})[PICS_AT]; json = Object.assign({}, json); json[PICS_AT] = { fallback: {}, mutate: function (m) { return Object.assign((was ? was.mutate(m) : m) || {}, add); } }; }
        if (this.c.noStore) return this.commit0(message, files, json, onWait, text);
        return (async function () {
            files = files || {}; json = json || {}; text = text || {};
            var moved = [], local = {}, out = {}, p, lfiles = {}, ltext = {}, raws = {}, nraw = 0;
            for (p in json) { var rt = await self.routed(p); if (rt) moved.push([p, rt]); else local[p] = json[p]; }
            // 옮긴 곳의 파일 → 그 데이터 저장소에 커밋 · 여기에 미리 올린 blob(사진)은 저장소가 달라서 잠긴 채로 그쪽에 옮겨 담음
            var at = function (rt) { var nm = rt.s.name(rt.kind, rt.s.where(rt.kind, rt.file)); return raws[nm] = raws[nm] || { rt: rt, files: {}, text: {} }; };
            for (p in files) {
                var rf = await self.routed(p);
                if (!rf) { lfiles[p] = files[p]; continue; }
                var G = at(rf), sha = files[p]; nraw++;
                if (sha != null) {
                    var bl = await self.api('/git/blobs/' + sha, { onWait: onWait });
                    sha = (await G.rt.s.repo(rf.kind, rf.s.where(rf.kind, rf.file)).api('/git/blobs', { method: 'POST', body: { content: String(bl.content || '').replace(/\n/g, ''), encoding: 'base64' }, onWait: onWait })).sha;
                    G.quiet = true;
                }
                G.files[rf.file] = sha;
            }
            for (p in text) { var rx = await self.routed(p); if (!rx) { ltext[p] = text[p]; continue; } at(rx).text[rx.file] = text[p]; nraw++; }
            if (!moved.length && !nraw) return self.commit0(message, files, json, onWait, text);
            if (Object.keys(local).length || Object.keys(lfiles).length || Object.keys(ltext).length) Object.assign(out, await self.commit0(message, lfiles, local, onWait, ltext));
            for (var nm in raws) await raws[nm].rt.s.g.repo(nm).commit0(message, raws[nm].files, {}, onWait, raws[nm].text, raws[nm].quiet || !!(SITE_P && SITE_P.quietFiles));
            var wf = {};
            moved.forEach(function (m) { var w = self.name === REPO && !self.c.owner && SITE_P && SITE_P.onWrite && SITE_P.onWrite[m[0]]; if (w) wf[w] = 1; });
            for (var i = 0; i < moved.length; i++) {
                if (moved[i][1].split) {   // 나눠 저장 (store.js writeDoc · 바뀐 조각 + 바탕만 커밋 하나로)
                    var mp = moved[i][0], rs = moved[i][1];
                    if (!rs.s.writeDoc) throw new Error('저장 엔진이 옛 버전이에요. 새로고침해 주세요.');
                    var w = await rs.s.writeDoc(rs.kind, rs.file, rs.split, json[mp].mutate, message, function () { return self.readJSON0(mp, json[mp].fallback); });
                    try { var b = {}, a = {}; b[mp] = w.before; a[mp] = w.after; window.dispatchEvent(new CustomEvent('ghdb-commit', { detail: { repo: self, base: self.base, message: message, before: b, after: a, raw: [] } })); } catch (e) {}
                    out[mp] = w.after;
                    continue;
                }
                var m = moved[i], cur = await m[1].s.read(m[1].kind, m[1].file, NONE);
                var fb = cur === NONE ? await self.readJSON0(m[0], json[m[0]].fallback) : json[m[0]].fallback;
                var r = await m[1].s.write(m[1].kind, m[1].file, json[m[0]].mutate, message, fb);
                out[m[0]] = r && r[m[1].file] !== undefined ? r[m[1].file] : r;
            }
            // 이 저장소에 push 가 안 생기니 그 파일을 지켜보던 워크플로를 대신 부름
            Object.keys(wf).forEach(function (w) { self.api('/actions/workflows/' + w + '/dispatches', { method: 'POST', body: { ref: BRANCH } }).catch(function (e) { console.warn('[ghdb] ' + w, e); }); });
            return out;
        })();
    };
    // 커밋이 겹치면 잠깐 쉼 (GitHub 이 방금 바뀐 브랜치를 옛것으로 줄 때가 있어서 바로 다시 하면 또 겹침)
    function nap(n) { return new Promise(function (ok) { setTimeout(ok, 600 * (n + 1) + Math.random() * 400); }); }
    // 다시 해 볼 만한 실패: 다른 커밋과 겹침 · 잠깐 끊김(net) · GitHub 쪽 오류 (취소 · 시간 초과(stay) · 잠금 문제 · 고치는 함수가 멈춘 것은 바로 알림)
    function again(e) { return !!e.net || e.status === 422 || e.status === 409 || e.status >= 500; }
    // 새 나무 → 커밋 → 브랜치 옮기기 · 마지막 답만 못 받았으면 정말 옮겨졌는지 보고 옮겨졌으면 성공
    R._push = async function (message, head, base, tree, onWait) {
        var nt = await this.api('/git/trees', { method: 'POST', body: { base_tree: base, tree: tree }, onWait: onWait });
        var nc = await this.api('/git/commits', { method: 'POST', body: { message: safeMsg(message), tree: nt.sha, parents: [head] }, onWait: onWait });
        try { await this.api('/git/refs/heads/' + BRANCH, { method: 'PATCH', body: { sha: nc.sha, force: false }, onWait: onWait }); }
        catch (e) {
            var ref = e.status && e.status < 500 || e.message === '취소했어요' ? null : await this.api('/git/ref/heads/' + BRANCH).catch(function () { return null; });
            if (!(ref && ref.object && ref.object.sha === nc.sha)) throw e;
        }
        return { sha: nc.sha, tree: nt.sha };
    };
    R._row = function (job) {   // 같은 저장소 커밋은 한 줄로
        var j = (QUEUE[this.base] || Promise.resolve()).then(job);
        QUEUE[this.base] = j.catch(function () {});
        return j;
    };
    Object.defineProperty(R, 'queue', { get: function () { return QUEUE[this.base] || Promise.resolve(); } });   // 앞의 저장이 다 끝나길 기다릴 때
    // 커밋 하나로 여러 파일: build(head) → { 경로: 글자 · null(지움) · { sha }(이미 올린 blob) } (잠금은 이 저장소 규칙대로) · 그 사이 다른 커밋이 생기면 build 부터 다시
    R.commitFiles = function (message, build, onWait) {
        var self = this;
        return this._row(async function () {
            var nd = self.need(); if (nd) await nd;
            self.last = null;
            for (var attempt = 0; ; attempt++) {
                try {
                    var head = (await self.api('/git/ref/heads/' + BRANCH, { onWait: onWait })).object.sha;
                    var c = await self.api('/git/commits/' + head, { onWait: onWait });
                    var files = await build(head), ps = Object.keys(files);
                    if (!ps.length) return files;
                    var tree = await Promise.all(ps.map(async function (p) {
                        var v = files[p], t = { path: p, mode: '100644', type: 'blob' };
                        if (v === null) t.sha = null; else if (typeof v === 'object') t.sha = v.sha; else t.content = await self.seal(p, v);
                        return t;
                    }));
                    await self._push(message, head, c.tree.sha, tree, onWait);
                    saved();
                    return files;
                } catch (e) {
                    if (!again(e) || attempt >= 4) throw e;
                    await nap(attempt);
                }
            }
        });
    };
    R.commit0 = function (message, files, json, onWait, text, quiet) {
        var self = this;
        return this._row(function () { return self._commit(message, files, json, onWait, text, quiet); });
    };
    /* last: 방금 이 창이 만든 커밋 { head, tree, json(그때 저장한 값), n, t } → 이어서 저장할 때 확인 요청 2~3번을 건너뜀
         1분 안 · 그 사이 다른 창이나 탭이 저장하지 않았을 때만 · 빗나가면(다른 기기 · 봇) 브랜치 옮기기가 거절돼서 최신으로 다시 (덮어쓰는 일 없음) */
    R._commit = async function (message, files, json, onWait, text, quiet) {
        var nd = this.need(); if (nd) await nd;
        files = files || {}; json = json || {}; text = text || {};
        var self = this, jks = Object.keys(json), tks = Object.keys(text);
        for (var attempt = 0; ; attempt++) {
            var L = attempt === 0 && this.last && this.last.n === (now().__ghSaved || 0) && Date.now() - this.last.t < 60000 ? this.last : null;
            this.last = null;
            try {
                var head = L ? L.head : (await this.api('/git/ref/heads/' + BRANCH, { onWait: onWait })).object.sha;
                // 한꺼번에 (하나씩 기다리면 느림): 커밋 정보 · 고칠 JSON 읽기 · 글 잠그기
                var got = await Promise.all([
                    L ? { tree: { sha: L.tree } } : this.api('/git/commits/' + head, { onWait: onWait }),
                    Promise.all(jks.map(function (jp) { return L && L.json[jp] !== undefined ? JSON.parse(L.json[jp]) : self.readJSON(jp, NONE, head); })),
                    Promise.all(tks.map(function (tp) { return self.seal(tp, text[tp]); }))
                ]);
                var tree = [], results = {}, same = {};
                jks.forEach(function (jp, i) { if (got[1][i] === NONE) got[1][i] = json[jp].fallback; else same[jp] = JSON.stringify(got[1][i]); });   // same: 저장소에 이미 있던 글
                for (var p in files) tree.push({ path: p, mode: '100644', type: 'blob', sha: files[p] });
                tks.forEach(function (tp, i) { tree.push({ path: tp, mode: '100644', type: 'blob', content: got[2][i] }); });
                jks.forEach(function (jp, i) { results[jp] = json[jp].mutate(got[1][i] === undefined ? undefined : JSON.parse(JSON.stringify(got[1][i]))); });
                // 내용이 그대로인 파일은 다시 안 씀 (잠근 파일은 같은 내용도 다시 쓰면 저장소가 커짐) · 바뀐 게 하나도 없으면 커밋도 안 함
                var str = {}; jks.forEach(function (jp) { str[jp] = JSON.stringify(results[jp]); });
                var put = jks.filter(function (jp) { return same[jp] === undefined || same[jp] !== str[jp]; });
                if (!put.length && !tree.length) { if (L) continue; return results; }   // 기억해 둔 값으로 본 거면 최신으로 한 번 더 확인
                // 데이터 JSON 은 줄바꿈 · 들여쓰기 없이 (어차피 잠기면 통째로 바뀌어서 들여쓰기는 용량만 먹음)
                var sealed = await Promise.all(put.map(function (jp) { return self.seal(jp, json[jp].text ? json[jp].text(results[jp]) : self.c.fmt ? self.c.fmt(results[jp]) : str[jp] + '\n'); }));
                put.forEach(function (jp, i) { tree.push({ path: jp, mode: '100644', type: 'blob', content: sealed[i] }); });
                var done = await this._push(message, head, got[0].tree.sha, tree, onWait);
            } catch (e) {
                if (e.stay || !(again(e) || L) || attempt >= 3) throw e;
                if (!L) await nap(attempt);
                continue;
            }
            saved();
            // 이어서 저장할 때 쓸 것: 작은 값만 글자로 (큰 파일까지 들고 있으면 기기 메모리만 먹음)
            var keep = L ? Object.assign({}, L.json) : {};
            tks.concat(Object.keys(files)).forEach(function (x) { delete keep[x]; });
            jks.forEach(function (jp) { if (str[jp] && str[jp].length < 4e6) keep[jp] = str[jp]; else delete keep[jp]; });
            this.last = { head: done.sha, tree: done.tree, json: keep, n: now().__ghSaved || 0, t: Date.now() };
            // 되돌리기 엔진(undo.js)에 알림: 그 전 · 후 (기록은 기기 메모리에만)
            if (!quiet) try { var bef = {}; jks.forEach(function (jp, i) { bef[jp] = got[1][i]; }); window.dispatchEvent(new CustomEvent('ghdb-commit', { detail: { repo: this, base: this.base, message: message, head: head, sha: done.sha, before: bef, after: results, raw: Object.keys(files).concat(tks) } })); } catch (e) {}
            return results;
        }
    };
    R.url = function (path) { return (this.site || this.raw) + path; };
    R.rawUrl = function (path) { return this.raw + path; };
    var QUEUE = {}, REPOS = {};

    window.ghdb = {
        // 같은 저장소는 한 개 (커밋 줄 세우기 공유) · 데이터 저장소 이름이면 꼭 늘 잠그는 틀로 (되돌리기 undo.js 가 이름으로 찾아 저장함)
        repo: function (name) {
            name = name || REPO;
            if (name !== REPO && DATA_RE.test(name)) return dataRepo(window.ghdb.repo(), name);
            return REPOS[name] || (REPOS[name] = new Repo(name));
        },
        makeRepo: function (c) { return new Repo(c.name, c); },   // 다른 계정 저장소 (MAIN = 갠홈 white)
        owner: OWNER, repoName: REPO, root: SELF,
        hold: hold,
        // 데이터 저장소 이름 + 안쪽 파일 → 옛 경로 (되돌리기 알림용) · 이 저장소면 그대로
        oldPath: async function (name, file) { if (name === REPO) return file; var s = await window.ghdb.repo().store().catch(function () { return null; }); var d = s && s.liveRepos().find(function (x) { return x.name === name; }); return (d && s.unroute(d.kind, file)) || file; },
        // 옮긴 파일(사진)의 원본 주소 (공개 데이터 저장소 · 잠긴 채) · 옮기지 않았으면 null (vault.js 사진)
        rawUrlOf: async function (path) { var rt = await window.ghdb.repo().routed(path); if (!rt) return null; var d = rt.s.repo(rt.kind, rt.s.where(rt.kind, rt.file)); return d.raw + rt.file; },
        getToken: getToken, updateKey: updateKeyIcon, nfetch: nfetch, saved: saved,   // white ghdb.js 가 얹어 쓰는 것
        hasToken: function () { return !!getToken(); },
        setToken: function (t) { setToken(t); updateKeyIcon(); },
        cleanImage: cleanImage, noHide: noHide, pure: pure, wash: wash, encode: encode,
        fileSum: fileSum,
        askToken: askToken
    };
})();
