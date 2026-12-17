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
    var SELF = document.currentScript ? new URL('./', document.currentScript.src).pathname : '/' + REPO + '/';

    // GitHub API 응답은 브라우저가 60초간 기억(캐시)해서, 연달아 저장하면 옛 상태를 받음 → 항상 새로 받기
    function nfetch(url, opts) { opts = opts || {}; opts.cache = 'no-store'; return fetch(url, opts); }

    /* ---------------- 암호화 (vault.js) ----------------
       커밋 메시지에는 내용이 드러나지 않게 '종류: 저장'만 남김 (저장소가 공개라서) */
    var td = new TextDecoder();
    function b64ToBytes(s) {
        var bin = atob(String(s).replace(/\n/g, ''));
        var bytes = new Uint8Array(bin.length);
        for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        return bytes;
    }
    function openText(bytes) { return window.vault ? window.vault.openText(bytes) : Promise.resolve(td.decode(bytes)); }
    function sealText(path, text) { return window.vault ? window.vault.sealText(path, text) : Promise.resolve(text); }
    function sealBytes(path, bytes) { return window.vault ? window.vault.sealBytes(path, bytes) : Promise.resolve(bytes); }
    function safeMsg(m) {
        var s = String(m || ''), i = s.indexOf(':');
        return (i > 0 && i <= 12 ? s.slice(0, i) + ': ' : '') + '저장';
    }

    /* ---------------- 토큰 ---------------- */
    // QR로 넘어온 토큰 받기: 주소 끝 #gh=토큰 → 이 기기에 저장하고 주소에서 바로 지움
    (function () {
        var m = /^#gh=([A-Za-z0-9_]+)/.exec(location.hash);
        if (!m) return;
        try { localStorage.setItem(TOKEN_KEY, m[1]); } catch (e) {}
        history.replaceState(null, '', location.pathname + location.search);
        window.__ghTokenReceived = true;
    })();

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
    function headers(extra) {
        var h = { 'Accept': 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' };
        var t = getToken();
        if (t) h['Authorization'] = 'Bearer ' + t;
        for (var k in extra || {}) h[k] = extra[k];
        return h;
    }
    async function apiError(res, what) {
        var msg = '';
        try { msg = (await res.json()).message || ''; } catch (e) {}
        if (res.status === 401) { setToken(''); updateKeyIcon(); msg = '토큰이 올바르지 않거나 만료됐어요. 다시 넣어 주세요.'; }
        else if (res.status === 403 && /not accessible by personal access token/i.test(msg)) msg = '이 토큰엔 bang 저장소 쓰기 권한이 없어요. 자물쇠 → 드림홈 칸에 lovebullets 계정에서 만든 토큰(저장소 bang · Contents 읽기/쓰기)을 넣어 주세요. (갠홈 토큰은 갠홈 칸에)';
        var err = new Error(what + ' 실패 (' + res.status + ') ' + msg);
        err.status = res.status;
        return err;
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
        if (bmp.close) bmp.close();
        var px = g.getImageData(0, 0, c.width, c.height).data, alpha = false;
        for (var i = 3; i < px.length; i += 4) if (px[i] < 255) { alpha = true; break; }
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
        btn.title = on ? '글쓰기 켜짐 (누르면 다른 기기로 보내기 / 해제)' : '글쓰기 켜기 (GitHub 토큰 입력)';
    }
    function loadQrLib(cb) {
        if (window.qrcode) return cb();
        var sc = document.createElement('script');
        sc.src = SELF + 'vendor/qrcode.js';
        sc.onload = cb; document.head.appendChild(sc);
    }
    function keyPanel() {
        var old = document.getElementById('gh-key-panel'); if (old) old.remove();
        var bg = document.createElement('div');
        bg.id = 'gh-key-panel';
        bg.style.cssText = 'position:fixed;inset:0;z-index:30000;background:rgba(0,0,0,.25);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;padding:20px;';
        bg.innerHTML =
            '<div style="background:var(--back-color,#fff);color:var(--main-color,#333);border-radius:12px;padding:22px 20px 16px;max-width:300px;width:100%;box-shadow:0 14px 40px rgba(0,0,0,.14);text-align:center">' +
              '<div style="font-size:12.5px;font-weight:600;margin-bottom:12px">다른 기기</div>' +
              '<div id="gh-qr" style="display:flex;justify-content:center;min-height:200px;align-items:center"></div>' +
              '<div style="display:flex;justify-content:space-between;margin-top:16px;padding-top:12px;border-top:1px solid rgba(0,0,0,.08)">' +
                '<span></span>' +
                '<button data-k="close" style="background:none;border:none;color:inherit;font-weight:600;font:inherit;font-size:11.5px;cursor:pointer">닫기</button>' +
              '</div>' +
            '</div>';
        document.body.appendChild(bg);
        bg.addEventListener('click', function (e) {
            var k = e.target.getAttribute && e.target.getAttribute('data-k');
            if (e.target === bg || k === 'close') bg.remove();
            if (k === 'off' && confirm('이 기기에서 글쓰기를 해제할까요? (저장된 토큰을 지웁니다)')) { setToken(''); updateKeyIcon(); bg.remove(); }
        });
        loadQrLib(function () {
            var url = location.origin + SELF + '#gh=' + getToken();
            var qr = window.qrcode(0, 'M'); qr.addData(url); qr.make();
            var box = document.getElementById('gh-qr');
            if (box) box.innerHTML = qr.createSvgTag({ cellSize: 4, margin: 2, scalable: true }).replace('<svg ', '<svg style="width:200px;height:200px" ');
        });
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
              row('bang', '드림홈', REPO + ' · 글쓰기', getToken()) +
              row('white', '갠홈', 'white · MAIN 고치기', wTok()) +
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
    document.addEventListener('DOMContentLoaded', function () {
        var btn = document.getElementById('btn-key');
        if (btn) { btn.addEventListener('click', onKeyClick); updateKeyIcon(); }
        if (window.__ghTokenReceived) setTimeout(function () { alert('이 기기에서도 글쓰기가 켜졌어요. 🔓'); }, 300);
    });

    /* ---------------- 저장소 ----------------
       여러 파일 추가/삭제 + JSON 수정을 커밋 하나로 처리 (Git Data API) */
    function Repo(name) {
        this.name = name;
        this.base = 'https://api.github.com/repos/' + OWNER + '/' + name;
        this.raw = 'https://raw.githubusercontent.com/' + OWNER + '/' + name + '/' + BRANCH + '/';
        this.site = SELF;
    }
    Repo.prototype.api = async function (path, opts) {
        opts = opts || {};
        for (var attempt = 0; ; attempt++) {
            var res = await nfetch(this.base + path, {
                method: opts.method || 'GET',
                headers: headers(opts.body ? { 'Content-Type': 'application/json' } : {}),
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
            if (!res.ok) throw await apiError(res, this.name + path);
            return res.status === 204 ? null : res.json();
        }
    };
    // 글자 파일 읽기 (토큰 있으면 API 최신본, 없으면 사이트 배포본) · 잠겨 있으면 풀어서
    Repo.prototype.readText = async function (path, atRef) {
        if (getToken()) {
            var r = await nfetch(this.base + '/contents/' + path.split('/').map(encodeURIComponent).join('/') + '?ref=' + (atRef || BRANCH) + '&t=' + Date.now(), { headers: headers({ 'Accept': 'application/vnd.github.raw' }) });
            if (r.status === 404) return null;
            if (!r.ok) throw await apiError(r, path + ' 읽기');
            return openText(new Uint8Array(await r.arrayBuffer()));
        }
        var res = await nfetch(this.site + path + '?t=' + Date.now());
        if (!res.ok) res = await nfetch(this.raw + path + '?t=' + Date.now());
        if (!res.ok) return null;
        return openText(new Uint8Array(await res.arrayBuffer()));
    };
    Repo.prototype.readJSON = async function (path, fallback, atRef) {
        var t = await this.readText(path, atRef);
        return t == null ? fallback : JSON.parse(t);
    };
    // 파일 바이트 → blob sha (커밋 전에 미리 올려둠) · 잠금이 켜져 있으면 암호화해서
    Repo.prototype.putBlob = async function (bytes, onWait, path) {
        requireToken();
        bytes = await sealBytes(path || null, bytes);
        var out = await this.api('/git/blobs', { method: 'POST', body: { content: bytesToB64(bytes), encoding: 'base64' }, onWait: onWait });
        return out.sha;
    };
    // 사진 올리기 준비: 메타데이터 버리고 · 무작위 이름 · 암호화 → { path, sha } (commit 의 files 에 넣기)
    Repo.prototype.putImage = async function (file, onWait) {
        var c = await cleanImage(file);
        var path = randomName(c.ext);
        return { path: path, sha: await this.putBlob(c.bytes, onWait, path) };
    };
    // 커밋 하나로: files = { 경로: blobSha 또는 null(삭제) }, json = { 경로: { mutate: fn(현재값)→새값, fallback } }, text = { 경로: 글자 }
    Repo.prototype.commit = function (message, files, json, onWait, text) {
        var self = this;
        var job = (this.queue || Promise.resolve()).then(function () { return self._commit(message, files, json, onWait, text); });
        this.queue = job.catch(function () {});
        return job;
    };
    Repo.prototype._commit = async function (message, files, json, onWait, text) {
        requireToken();
        files = files || {}; json = json || {}; text = text || {};
        for (var attempt = 0; attempt < 4; attempt++) {
            var ref = await this.api('/git/ref/heads/' + BRANCH, { onWait: onWait });
            var head = ref.object.sha;
            // 한꺼번에 (하나씩 기다리면 느림): 커밋 정보 · 고칠 JSON 읽기 · 글 잠그기
            var self = this, jks = Object.keys(json), tks = Object.keys(text);
            var got = await Promise.all([
                this.api('/git/commits/' + head, { onWait: onWait }),
                Promise.all(jks.map(function (jp) { return self.readJSON(jp, json[jp].fallback, head); })),
                Promise.all(tks.map(function (tp) { return sealText(tp, text[tp]); }))
            ]);
            var baseTree = got[0].tree.sha;
            var tree = [];
            for (var p in files) tree.push({ path: p, mode: '100644', type: 'blob', sha: files[p] });
            tks.forEach(function (tp, i) { tree.push({ path: tp, mode: '100644', type: 'blob', content: got[2][i] }); });
            var results = {};
            jks.forEach(function (jp, i) { results[jp] = json[jp].mutate(JSON.parse(JSON.stringify(got[1][i]))); });
            var sealed = await Promise.all(jks.map(function (jp) { return sealText(jp, JSON.stringify(results[jp], null, 1) + '\n'); }));
            jks.forEach(function (jp, i) { tree.push({ path: jp, mode: '100644', type: 'blob', content: sealed[i] }); });
            try {
                var newTree = await this.api('/git/trees', { method: 'POST', body: { base_tree: baseTree, tree: tree }, onWait: onWait });
                var newCommit = await this.api('/git/commits', { method: 'POST', body: { message: safeMsg(message), tree: newTree.sha, parents: [head] }, onWait: onWait });
                await this.api('/git/refs/heads/' + BRANCH, { method: 'PATCH', body: { sha: newCommit.sha, force: false }, onWait: onWait });
                return results;
            } catch (e) {
                if ((e.status === 422 || e.status === 409) && attempt < 3) continue;
                throw e;
            }
        }
    };
    // 파일 바이트를 GitHub API 로 바로 (토큰 있을 때만) → 잠긴 그대로
    Repo.prototype.readBytes = async function (path) {
        requireToken();
        var r = await nfetch(this.base + '/contents/' + path.split('/').map(encodeURIComponent).join('/') + '?ref=' + BRANCH + '&t=' + Date.now(), { headers: headers({ 'Accept': 'application/vnd.github.raw' }) });
        if (!r.ok) throw await apiError(r, path + ' 읽기');
        return new Uint8Array(await r.arrayBuffer());
    };
    Repo.prototype.url = function (path) { return this.site + path; };
    Repo.prototype.rawUrl = function (path) { return this.raw + path; };

    window.ghdb = {
        repo: function (name) { return new Repo(name || REPO); },
        owner: OWNER, repoName: REPO, root: SELF,
        hasToken: function () { return !!getToken(); },
        setToken: function (t) { setToken(t); updateKeyIcon(); },
        cleanImage: cleanImage,
        askToken: askToken
    };
})();
