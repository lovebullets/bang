/* ==========================================================================
   ghdb.js — GitHub 저장소를 데이터베이스처럼 쓰는 모듈 (white 의 ghdb.js 에서 bang 에 필요한 것만)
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
    var SITE_P = window.BANG_SITE || null;   // 다른 사이트(white)가 이 엔진을 불러 쓸 때: { owner, repo, tokenKey, name }
    if (SITE_P) { OWNER = SITE_P.owner || OWNER; REPO = SITE_P.repo || REPO; TOKEN_KEY = SITE_P.tokenKey || TOKEN_KEY; }
    var SELF = document.currentScript ? new URL('./', document.currentScript.src).pathname : '/' + REPO + '/';
    if (SITE_P) SELF = SITE_P.root || new URL('./', document.baseURI).pathname;   // 데이터는 부른 사이트 쪽

    // GitHub API 응답은 브라우저가 60초간 기억(캐시)해서, 연달아 저장하면 옛 상태를 받음 → 항상 새로 받기
    // 답이 아예 안 오면 끊음 (끝없이 도는 것 막기): 받기 1분 · 올리기 5분 — 답이 오기 시작하면 내려받는 시간은 안 잼
    async function nfetch(url, opts) {
        opts = opts || {}; opts.cache = 'no-store';
        var ac = window.AbortController && !opts.signal ? new AbortController() : null, tm = ac && setTimeout(function () { ac.abort(); }, opts.body ? 300000 : 60000); if (ac) opts.signal = ac.signal;
        try { return await fetch(url, opts); } catch (e) { if (ac && ac.signal.aborted) throw new Error('GitHub 에서 답이 안 와요 · 인터넷을 확인하고 다시 해 주세요'); throw e; } finally { clearTimeout(tm); }
    }

    /* ---------------- 암호화 (vault.js) ----------------
       커밋 메시지에는 내용이 드러나지 않게 '종류: 저장'만 남김 (저장소가 공개라서) */
    var td = new TextDecoder();
    function openText(bytes) { return window.vault ? window.vault.openText(bytes) : Promise.resolve(td.decode(bytes)); }
    function sealText(path, text) { return window.vault ? window.vault.sealText(path, text) : Promise.resolve(text); }
    function sealBytes(path, bytes) { return window.vault ? window.vault.sealBytes(path, bytes) : Promise.resolve(bytes); }
    function safeMsg(m) {
        var s = String(m || ''), i = s.indexOf(':');
        return (i > 0 && i <= 12 ? s.slice(0, i) + ': ' : '') + '저장';
    }

    /* ---------------- 토큰 ---------------- */
    function getToken() { try { return localStorage.getItem(TOKEN_KEY) || ''; } catch (e) { return ''; } }
    function setToken(t) { try { t ? localStorage.setItem(TOKEN_KEY, t) : localStorage.removeItem(TOKEN_KEY); } catch (e) {} }

    function askToken() {
        var t = prompt(
            '이 기기에서 글을 쓰려면 GitHub 토큰이 필요해요. (처음 한 번만)\n\n' +
            'GitHub → Settings → Developer settings → Fine-grained tokens\n' +
            '→ Repository access: ' + OWNER + '/' + REPO + ' 만 선택\n' +
            '→ Permissions: Contents = Read and write, Actions = Read and write\n\n' +
            '만든 토큰을 붙여 넣어 주세요.'
        );
        if (t && t.trim()) {
            setToken(t.trim()); updateKeyIcon();
            if (window.vault && window.vault.afterToken) window.vault.afterToken();   // 방패 바로 보이기
            return t.trim();
        }
        return '';
    }
    function requireToken() {
        var t = getToken() || askToken();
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
    async function cleanImage(file) {
        var bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
        var c = document.createElement('canvas');
        c.width = bmp.width; c.height = bmp.height;
        var g = c.getContext('2d');
        g.drawImage(bmp, 0, 0);
        var px = g.getImageData(0, 0, c.width, c.height).data, alpha = false;
        // 눈에 안 보이는 투명도(NovelAI 그림은 255 · 254 로 글자를 숨겨 둠)는 투명으로 안 침 → 큰 PNG 대신 JPEG (용량 1/5 · 숨은 글자도 없어짐)
        for (var i = 3; i < px.length; i += 4) if (px[i] < 250) { alpha = true; break; }
        if (!alpha) { g.globalCompositeOperation = 'destination-over'; g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); }
        if (bmp.close) bmp.close();
        var type = alpha ? 'image/png' : 'image/jpeg';
        var blob = await new Promise(function (ok) { c.toBlob(ok, type, 0.92); });
        return { bytes: new Uint8Array(await blob.arrayBuffer()), ext: alpha ? 'png' : 'jpg' };
    }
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
        btn.title = on ? 'GitHub 토큰 (드림홈 · 갠홈)' : '글쓰기 켜기 (GitHub 토큰 입력)';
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
        bg.addEventListener('click', function (e) {
            var b = e.target.closest ? e.target.closest('[data-k]') : null, k = b && b.getAttribute('data-k');
            if (e.target === bg || k === 'close') return bg.remove();
            if (k === 'save-bang' || k === 'save-white') {
                var w = k === 'save-white', v = (bg.querySelector('[data-in="' + (w ? 'white' : 'bang') + '"]').value || '').trim();
                if (!v) return;
                if (w) setWTok(v); else { setToken(v); updateKeyIcon(); if (window.vault && window.vault.afterToken) window.vault.afterToken(); }
                b.querySelector('span').textContent = '저장됨';
                setTimeout(tokPanel, 500);
            }
            if (k === 'off-bang' && confirm('드림홈 토큰을 이 기기에서 지울까요?')) { setToken(''); updateKeyIcon(); tokPanel(); }
            if (k === 'off-white' && confirm('갠홈 토큰을 이 기기에서 지울까요?')) { setWTok(''); tokPanel(); }
        });
    }
    function onKeyClick() { tokPanel(); }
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
        this.site = c.owner ? c.site || null : SELF;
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
        if (!this.c.token) return requireToken();
        if (!this.tok()) throw new Error(this.label + ' 토큰이 없어요');
    };
    R.err = async function (res, what) {
        var msg = '';
        try { msg = (await res.json()).message || ''; } catch (e) {}
        if (res.status === 401) { if (this.c.onBadToken) this.c.onBadToken(); else { setToken(''); updateKeyIcon(); } msg = this.label + ' 토큰이 올바르지 않거나 만료됐어요. 다시 넣어 주세요.'; }
        else if (res.status === 403 && /not accessible by personal access token/i.test(msg)) msg = this.c.denyMsg || '이 토큰엔 bang 저장소 쓰기 권한이 없어요. 자물쇠 → 드림홈 칸에 lovebullets 계정에서 만든 토큰(저장소 bang · Contents 읽기/쓰기)을 넣어 주세요. (갠홈 토큰은 갠홈 칸에)';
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
            if (opts.onWait && opts.onWait.stop && opts.onWait.stop()) throw new Error('취소했어요');   // 저장 중 취소: 부르는 쪽이 onWait.stop 을 주면 단계마다 확인 (마지막 반영 직전까지)
            var res = await nfetch(this.base + path, {
                method: opts.method || 'GET',
                headers: this.hdr(opts.body ? { 'Content-Type': 'application/json' } : {}),
                body: opts.body ? JSON.stringify(opts.body) : undefined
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
    var TABS = null; try { TABS = new BroadcastChannel('gh-saved'); TABS.onmessage = function () { SOON = {}; }; } catch (e) {}   // 다른 탭에서 저장해도 바로 새로 받음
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
    R.store = function () {
        if (this.c.noStore) return Promise.resolve(null);
        if (!this._sp) {
            var self = this;
            var g = {
                repoName: self.name,
                hasToken: function () { return !!self.tok(); },
                repo: function (n) {
                    if (n === self.name) return self;
                    var k = self.base + '|' + n;
                    // 데이터 저장소(공개)는 안의 경로와 상관없이 늘 잠금 · 읽기 쉬운 모양 (store.js stringify)
                    return DREPO[k] || (DREPO[k] = new Repo(n, Object.assign({}, self.c, { owner: self.owner, site: null, label: n, noStore: true,
                        seal: function (p, t) { return self.seal('data/' + p, t); },
                        sealBytes: function (p, b) { return self.sealB(p == null ? null : 'data/' + p, b); },
                        fmt: function (v) { return mod ? mod.stringify(v) : JSON.stringify(v) + '\n'; } })));
                }
            };
            this._sp = import(STORE_JS).then(function (m) { mod = m; return m.open({ ghdb: g, code: self.name }); }, async function (e) {
                var S = await self.readJSON0(STORES, null).catch(function () { return null; });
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
        if (!this.c.token) requireToken();   // 드림홈: 사이트 주소로 받으면 잠금이 풀린 채 와서 꼭 API 로
        var b = await this.fetchRaw(path);
        if (b == null) throw new Error(path + ' 읽기 실패 (404)');
        return b;
    };
    // 파일 바이트 → blob sha (커밋 전에 미리 올려둠) · 잠금이 켜져 있으면 암호화해서
    R.putBlob = async function (bytes, onWait, path) {
        this.need();
        bytes = await this.sealB(path || null, bytes);
        var out = await this.api('/git/blobs', { method: 'POST', body: { content: bytesToB64(bytes), encoding: 'base64' }, onWait: onWait });
        return out.sha;
    };
    // 사진 올리기 준비: 메타데이터 버리고 · 무작위 이름 · 암호화 → { path, sha } (commit 의 files 에 넣기)
    R.putImage = async function (file, onWait) {
        var c = await cleanImage(file);
        var path = randomName(c.ext);
        return { path: path, sha: await this.putBlob(c.bytes, onWait, path) };
    };
    // 커밋 하나로: files = { 경로: blobSha 또는 null(삭제) }, json = { 경로: { mutate: fn(현재값)→새값, fallback } }, text = { 경로: 글자 }
    // 같은 저장소 커밋은 줄 세움 (동시에 하면 서로 덮음)
    R.commit = function (message, files, json, onWait, text) {
        var self = this;
        if (this.c.noStore) return this.commit0(message, files, json, onWait, text);
        return (async function () {
            files = files || {}; json = json || {}; text = text || {};
            var moved = [], local = {}, out = {}, p, lfiles = {}, ltext = {}, raws = {}, nraw = 0;
            for (p in json) { var rt = await self.routed(p); if (rt) moved.push([p, rt]); else local[p] = json[p]; }
            // 옮긴 곳의 글자 파일 · 지우기(null) → 그 데이터 저장소에 커밋 (사진처럼 미리 올린 blob 은 저장소가 달라서 못 씀)
            for (p in files) { var rf = await self.routed(p); if (!rf) { lfiles[p] = files[p]; continue; } if (files[p] !== null) throw new Error('이 파일은 데이터 저장소로 옮겨져서 여기서 못 써요: ' + p); var nf = rf.s.name(rf.kind, rf.s.where(rf.kind, rf.file)); (raws[nf] = raws[nf] || { rt: rf, files: {}, text: {} }).files[rf.file] = null; nraw++; }
            for (p in text) { var rx = await self.routed(p); if (!rx) { ltext[p] = text[p]; continue; } var nx = rx.s.name(rx.kind, rx.s.where(rx.kind, rx.file)); (raws[nx] = raws[nx] || { rt: rx, files: {}, text: {} }).text[rx.file] = text[p]; nraw++; }
            if (!moved.length && !nraw) return self.commit0(message, files, json, onWait, text);
            if (Object.keys(local).length || Object.keys(lfiles).length || Object.keys(ltext).length) Object.assign(out, await self.commit0(message, lfiles, local, onWait, ltext));
            for (var nm in raws) await raws[nm].rt.s.g.repo(nm).commit0(message, raws[nm].files, {}, onWait, raws[nm].text);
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
            return out;
        })();
    };
    // 커밋 하나로 여러 파일: build(head) → { 경로: 글자 } (잠금은 이 저장소 규칙대로) · 그 사이 다른 커밋이 생기면 build 부터 다시
    R.commitFiles = function (message, build, onWait) {
        var self = this, q = QUEUE[this.base] || Promise.resolve();
        var job = q.then(async function () {
            self.need();
            for (var attempt = 0; attempt < 5; attempt++) {
                var head = (await self.api('/git/ref/heads/' + BRANCH, { onWait: onWait })).object.sha;
                var c = await self.api('/git/commits/' + head, { onWait: onWait });
                var files = await build(head), ps = Object.keys(files);
                if (!ps.length) return files;
                var sealed = await Promise.all(ps.map(function (p) { return self.seal(p, files[p]); }));
                var tree = ps.map(function (p, i) { return { path: p, mode: '100644', type: 'blob', content: sealed[i] }; });
                try {
                    var nt = await self.api('/git/trees', { method: 'POST', body: { base_tree: c.tree.sha, tree: tree }, onWait: onWait });
                    var nc = await self.api('/git/commits', { method: 'POST', body: { message: safeMsg(message), tree: nt.sha, parents: [head] }, onWait: onWait });
                    await self.api('/git/refs/heads/' + BRANCH, { method: 'PATCH', body: { sha: nc.sha, force: false }, onWait: onWait });
                    saved();
                    return files;
                } catch (e) {
                    if ((e.status === 422 || e.status === 409) && attempt < 4) continue;
                    throw e;
                }
            }
        });
        QUEUE[this.base] = job.catch(function () {});
        return job;
    };
    R.commit0 = function (message, files, json, onWait, text) {
        var self = this, q = QUEUE[this.base] || Promise.resolve();
        var job = q.then(function () { return self._commit(message, files, json, onWait, text); });
        QUEUE[this.base] = job.catch(function () {});
        return job;
    };
    R._commit = async function (message, files, json, onWait, text) {
        this.need();
        files = files || {}; json = json || {}; text = text || {};
        var self = this, jks = Object.keys(json), tks = Object.keys(text);
        for (var attempt = 0; attempt < 4; attempt++) {
            var head = (await this.api('/git/ref/heads/' + BRANCH, { onWait: onWait })).object.sha;
            // 한꺼번에 (하나씩 기다리면 느림): 커밋 정보 · 고칠 JSON 읽기 · 글 잠그기
            var got = await Promise.all([
                this.api('/git/commits/' + head, { onWait: onWait }),
                Promise.all(jks.map(function (jp) { return self.readJSON(jp, NONE, head); })),
                Promise.all(tks.map(function (tp) { return self.seal(tp, text[tp]); }))
            ]);
            var tree = [], results = {}, same = {};
            jks.forEach(function (jp, i) { if (got[1][i] === NONE) got[1][i] = json[jp].fallback; else same[jp] = JSON.stringify(got[1][i]); });   // same: 저장소에 이미 있던 글
            for (var p in files) tree.push({ path: p, mode: '100644', type: 'blob', sha: files[p] });
            tks.forEach(function (tp, i) { tree.push({ path: tp, mode: '100644', type: 'blob', content: got[2][i] }); });
            jks.forEach(function (jp, i) { results[jp] = json[jp].mutate(JSON.parse(JSON.stringify(got[1][i]))); });
            // 내용이 그대로인 파일은 다시 안 씀 (잠근 파일은 같은 내용도 다시 쓰면 저장소가 커짐) · 바뀐 게 하나도 없으면 커밋도 안 함
            var put = jks.filter(function (jp) { return same[jp] === undefined || same[jp] !== JSON.stringify(results[jp]); });
            if (!put.length && !tree.length) return results;
            // 데이터 JSON 은 줄바꿈 · 들여쓰기 없이 (어차피 잠기면 통째로 바뀌어서 들여쓰기는 용량만 먹음)
            var sealed = await Promise.all(put.map(function (jp) { return self.seal(jp, json[jp].text ? json[jp].text(results[jp]) : self.c.fmt ? self.c.fmt(results[jp]) : JSON.stringify(results[jp]) + '\n'); }));
            put.forEach(function (jp, i) { tree.push({ path: jp, mode: '100644', type: 'blob', content: sealed[i] }); });
            try {
                var newTree = await this.api('/git/trees', { method: 'POST', body: { base_tree: got[0].tree.sha, tree: tree }, onWait: onWait });
                var newCommit = await this.api('/git/commits', { method: 'POST', body: { message: safeMsg(message), tree: newTree.sha, parents: [head] }, onWait: onWait });
                await this.api('/git/refs/heads/' + BRANCH, { method: 'PATCH', body: { sha: newCommit.sha, force: false }, onWait: onWait });
                saved();
                // 되돌리기 엔진(undo.js)에 알림: 그 전 · 후 (기록은 기기 메모리에만)
                try { var bef = {}; jks.forEach(function (jp, i) { bef[jp] = got[1][i]; }); window.dispatchEvent(new CustomEvent('ghdb-commit', { detail: { repo: this, base: this.base, message: message, head: head, sha: newCommit.sha, before: bef, after: results, raw: Object.keys(files).concat(tks) } })); } catch (e) {}
                return results;
            } catch (e) {
                if ((e.status === 422 || e.status === 409) && attempt < 3) continue;
                throw e;
            }
        }
    };
    R.url = function (path) { return (this.site || this.raw) + path; };
    R.rawUrl = function (path) { return this.raw + path; };
    var QUEUE = {}, REPOS = {};

    window.ghdb = {
        repo: function (name) { name = name || REPO; return REPOS[name] || (REPOS[name] = new Repo(name)); },   // 같은 저장소는 한 개 (커밋 줄 세우기 공유)
        makeRepo: function (c) { return new Repo(c.name, c); },   // 다른 계정 저장소 (MAIN = 갠홈 white)
        owner: OWNER, repoName: REPO, root: SELF,
        hold: hold,
        // 데이터 저장소 이름 + 안쪽 파일 → 옛 경로 (되돌리기 알림용) · 이 저장소면 그대로
        oldPath: async function (name, file) { if (name === REPO) return file; var s = await window.ghdb.repo().store().catch(function () { return null; }); var d = s && s.liveRepos().find(function (x) { return x.name === name; }); return (d && s.unroute(d.kind, file)) || file; },
        hasToken: function () { return !!getToken(); },
        setToken: function (t) { setToken(t); updateKeyIcon(); },
        cleanImage: cleanImage,
        askToken: askToken
    };
})();
