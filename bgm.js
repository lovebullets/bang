/* ==========================================================================
   bgm.js — 사이트 어디서나 듣는 브금 = 공통 엔진 (bang bunny · white 같이 · 여기 하나 고치면 둘 다)
   - ♪ 버튼(.bgm-btn → siteBgm.button())으로 켜기 · 다시 누르면 최소화 ↔ 펼치기 · 모양 = bgm.css (이 파일이 불러옴 · 고치면 아래 CSS_V +1)
   - 떠 있기(그냥 끌어서 옮기기) 또는 메뉴 안에 붙이기 — 둘 다 소리는 안 끊김 (유튜브는 화면에 안 보이는 칸에서 따로 재생)
   - 꾹 누르면(PC는 오른쪽 클릭도): 링크 · 모양 · 아이콘 한 줄(떠 있기/메뉴 안 · 제자리 · 끄기) · 아래 노래 목록(누르면 재생 · 꾹 눌러 순서) · 완료
   - 영상 고정 (form 'vid' · 꾹 → 목록의 화면 아이콘으로 켜고 끔): 큰 카드만 한 영상 · 톡 = 재생/멈춤 · 끌기 = 자리 · 꾹 = 목록 · 원으로 줄였다 누르면 다시 영상 (last)
   - 모양 · 자리 설정은 이 기기에만 (localStorage site_bgm)
   - 노래 목록은 사이트마다 따로: 부르기 전에 window.BGM_SITE 로 정함 (안 정하면 bang)
       { path: 목록 파일(그 사이트 저장소 · ghdb 로 읽고 씀 → 잠그기 · 되돌리기는 ghdb 가 저절로),
         slot: [메뉴 안 자리 = 이 요소 바로 뒤 (앞에서부터 있는 것)], cls: 그 칸 클래스,
         diary: 1 = 목록을 다이어리 YouTube 와 같이 씀 (안내 글이 달라짐) · 없으면 브금 전용 파일 }
     파일 안: { library: [{ id, type:'youtube', title, url, creator, date, time, at }], bgm: { lists: [{ id, name, ids }] } }
             + bgm.files [파일 줄] (MP3 · 영상 = bgm-file.js 가 사진 저장소에 잠가 올림 · 다이어리 YouTube 엔 안 나옴)
   - 공유 목록 (lists[].sh): 플레이리스트 편집에서 '공유' 를 켠 목록 = bang · white 둘 다 보이고 둘 다 고침 · white data/bgm-share.json (노래 줄도 같이 담김)
   - 고치면: bang shell.js V.bgm · white index.html 의 bgm.js?v= 같이 올림
   ========================================================================== */
(function () {
    'use strict';
    if (window.siteBgm) return;
    var CSS_V = 3, C = Object.assign({ path: 'data/bgm.json', slot: ['#sb--1 .sb-menu'], cls: 'sidebar-item element' }, window.BGM_SITE || {});
    var ME = document.currentScript.src, fileP = null, mod = function () { return fileP || (fileP = import(new URL('bgm-file.js?v=2', ME).href).catch(function (e) { fileP = null; throw e; })); };   // 파일 올리기 · 받기 · 공유 목록
    function box() {   // 확인 · 알림 창 (공통 엔진 ask.js · 못 받으면 기본 창)
        return import(new URL('ask.js?v=1', ME).href).then(function () { return window.bangAsk; }).catch(function () { return { yes: async function (t) { return confirm(t); }, say: async function (t) { alert(t); } }; });
    }
    function say(t) { box().then(function (B) { B.say(t); }); }
    async function yes(t) { return (await box()).yes(t); }
    (function () { var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = new URL('bgm.css?v=' + CSS_V, document.currentScript.src).href; document.head.appendChild(l); })();
    var KEY = 'site_bgm', LOOKS = [['white', '화이트'], ['gray', '그레이'], ['glass', '글라스'], ['clear', '투명']], FORMS = ['big', 'bar', 'dot'];
    var S = (function () { try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { return {}; } })();
    S = Object.assign({ on: false, mode: 'float', look: 'white' }, S);
    if (S.form !== 'vid' && FORMS.indexOf(S.form) < 0) S.form = S.min ? 'bar' : 'big';   // 큰 카드 → 줄 → 원 (누를 때마다)
    var shSongs = [], base = { own: '[]', sh: [] }, shOk = 0, up = null, busy = '';   // 공유 목록 노래 · 마지막 저장된 목록 · 공유 연결(0 아직 · 1 됨 · -1 안 됨) · 올리는 중 · 안내 글
    var lib = [], lists = [], wasOn = false, list = [], cur = 0, player = null, ready = false, playing = false, wantPlay = false, apiP = null, card = null, pick = null, edit = false, draft = null, swallow = false;
    var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
    var ytId = function (u) { var m = /(?:youtu\.be\/|v=|shorts\/|embed\/|live\/)([\w-]{11})/.exec(u || ''); return m ? m[1] : ''; };
    var thumb = function (v) { return v ? 'https://i.ytimg.com/vi/' + v + '/mqdefault.jpg' : ''; };
    // 유튜브 플레이리스트 링크 (영상 없이 list= 만): 한 칸으로 저장 → 재생하면 그 목록 전체를 차례로
    var ytPl = function (u) { if (ytId(u)) return ''; var m = /[?&]list=([\w-]+)/.exec(u || ''); return m ? m[1] : ''; };
    var isF = function (x) { return !!x && x.type === 'file' && !!x.f; }, isV = function (x) { return isF(x) && x.kind === 'video'; };
    var okUrl = function (u) { return !!(ytId(u) || ytPl(u)); };
    var COV = {};   // 파일 표지 (있으면 불러와서 그 자리에만 채움)
    var tOf = function (x) { return x ? (isF(x) ? COV[x.id] || '' : ytId(x.url) ? thumb(ytId(x.url)) : x.thumb || '') : ''; };
    var art = function (x) {   // 그림 칸 안: 썸네일 · 없으면 음표
        if (!isF(x)) return tOf(x) ? '<img src="' + esc(tOf(x)) + '" alt="" loading="lazy">' : '';
        if (COV[x.id]) return '<img src="' + esc(COV[x.id]) + '" alt="">';
        if (x.f.t && COV[x.id] == null) { COV[x.id] = ''; mod().then(function (M) { return M.coverOf(x); }).then(function (u) { if (!u) { delete COV[x.id]; return; } COV[x.id] = u; document.querySelectorAll('.bgm-no[data-cov="' + x.id + '"]').forEach(function (e) { e.outerHTML = '<img src="' + u + '" alt="">'; }); if (list[cur] === x) media(); }).catch(function () { delete COV[x.id]; }); }
        return '<i class="bgm-no" data-cov="' + esc(x.id) + '">' + (isV(x) ? I.vid : I.note) + '</i>';
    };
    var sub = function (x) { return x.creator || (isF(x) ? (isV(x) ? '영상' : '음악') + (x.du ? ' · ' + Math.floor(x.du / 60) + ':' + String(x.du % 60).padStart(2, '0') : '') : ''); };
    var vTitle = '';   // 플레이리스트 재생 중인 지금 영상 제목
    function save() { try { localStorage.setItem(KEY, JSON.stringify({ on: S.on, mode: S.mode, form: S.form, last: S.last, look: S.look, pl: S.pl, x: S.x, y: S.y, id: S.id })); } catch (e) {} }
    var I = {
        prev: '<svg viewBox="0 0 24 24"><path d="M7 5v14" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><path d="M19 5.5v13L9 12z" fill="currentColor"/></svg>',
        next: '<svg viewBox="0 0 24 24"><path d="M17 5v14" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><path d="M5 5.5v13L15 12z" fill="currentColor"/></svg>',
        play: '<svg viewBox="0 0 24 24"><path d="M8 5.5v13L19 12z" fill="currentColor"/></svg>',
        pause: '<svg viewBox="0 0 24 24"><rect x="6.5" y="5" width="3.6" height="14" rx="1.2" fill="currentColor"/><rect x="13.9" y="5" width="3.6" height="14" rx="1.2" fill="currentColor"/></svg>',
        yt: '<svg viewBox="0 0 24 24"><rect x="2.5" y="5.5" width="19" height="13" rx="4" fill="currentColor"/><path d="M10 9v6l5-3z" fill="var(--bgm-bg, #b3b3b3)"/></svg>',
        link: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/></svg>',
        plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 6v12M6 12h12"/></svg>',
        chev: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m7 10 5 5 5-5"/></svg>',
        right: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m10 7 5 5-5 5"/></svg>',
        back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m14 7-5 5 5 5"/></svg>',
        check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 12.5 4 4 8-9"/></svg>',
        up: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m7 14 5-5 5 5"/></svg>',
        down: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m7 10 5 5 5-5"/></svg>',
        minus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M7 12h10"/></svg>',
        x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M7 7l10 10M17 7 7 17"/></svg>',
        vid: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><rect x="3.5" y="5.5" width="17" height="13" rx="3"/><path d="M10.3 9.300v5.400l4.500-2.700z" fill="currentColor" stroke="none"/></svg>',
        float: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><rect x="3.5" y="4.5" width="17" height="15" rx="3"/><rect x="11.5" y="11.5" width="6.5" height="5" rx="1.4" fill="currentColor" stroke="none"/></svg>',
        dock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><rect x="3.5" y="4.5" width="17" height="15" rx="3"/><path d="M9.5 4.5v15"/><path d="M5.8 8.5h1.6M5.8 11.5h1.6" stroke-linecap="round"/></svg>',
        reset: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3"/><path d="M4.5 4.5v3.7h3.7"/></svg>',
        power: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M12 4v7"/><path d="M7.2 7.2a7 7 0 1 0 9.6 0"/></svg>',
        pen: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L19 9a2.1 2.1 0 0 0-3-3L5 17v3z"/></svg>',
        note: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M9 17.500v-11l10-2v11"/><circle cx="6.800" cy="17.500" r="2.200"/><circle cx="16.800" cy="15.500" r="2.200"/></svg>',
        file: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15.500V5M8 8.800 12 4.800l4 4"/><path d="M5 15v2.500A2.500 2.500 0 0 0 7.500 20h9a2.500 2.500 0 0 0 2.500-2.500V15"/></svg>',
        share: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="12" r="5.300"/><circle cx="15" cy="12" r="5.300"/></svg>',
        min: '<svg viewBox="0 0 24 24"><path d="M6 12h12" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>'
    };

    /* ---- 목록: 그 사이트 목록 파일(C.path) library 의 YouTube 전체(기본) + 내가 만든 플레이리스트 (bgm.lists = [{id, name, ids}]) ---- */
    var byNew = function (a, b) { var ka = (a.date || '') + (a.time || '') + (a.at || ''), kb = (b.date || '') + (b.time || '') + (b.at || ''); return ka < kb ? 1 : ka > kb ? -1 : 0; };
    function plOf(id) { return lists.find(function (l) { return l.id === id; }); }
    function plName(id) { var l = plOf(id); return l ? l.name || '이름 없음' : '전체'; }
    function songsOf(id) {
        var l = plOf(id); if (!l) return lib;
        return (l.ids || []).map(song).filter(Boolean);
    }
    function song(id) { var f = function (x) { return x.id === id; }; return lib.find(f) || shSongs.find(f); }
    function rebuild() {   // 지금 고른 플레이리스트로 재생 목록 다시 (지금 곡은 그대로 이어서)
        if (S.pl && S.pl !== 'all' && !plOf(S.pl) && shOk > 0) S.pl = 'all';   // 공유 목록은 늦게 옴 → 올 때까지 고른 것 기억
        list = songsOf(S.pl || 'all');
        var i = list.findIndex(function (x) { return x.id === S.id; }); cur = i >= 0 ? i : 0;
    }
    var cp = function (v) { return JSON.parse(JSON.stringify(v)); }, clean = function (l) { return { id: l.id, name: l.name, ids: (l.ids || []).slice() }; };
    var mine = function () { return lists.filter(function (l) { return !l.sh; }).map(clean); }, shared = function () { return lists.filter(function (l) { return l.sh; }).map(clean); };
    function redraw() { rebuild(); draw(); if (edit) drawPick(); if (ed && !(document.activeElement && ed.contains(document.activeElement) && document.activeElement.value)) edDraw(); }
    function load() {
        if (!window.ghdb || !window.ghdb.repo) return Promise.resolve();
        return Promise.resolve(window.vault && window.vault.ready).then(function () { return window.ghdb.repo().readJSON(C.path, {}); }).then(function (d) {
            var b = (d && d.bgm) || {};
            lib = ((d && d.library) || []).filter(function (x) { return x && x.type === 'youtube' && okUrl(x.url); }).concat((b.files || []).filter(isF)).sort(byNew);
            if (!(ed && (edChanged || svN))) {
                var L = (b.lists || []).filter(function (l) { return l && l.id; }).map(clean), have = lists.filter(function (l) { return l.sh; });
                base.own = JSON.stringify(L);
                lists = L.filter(function (l) { return !have.some(function (h) { return h.id === l.id; }); }).concat(have);
            }
            redraw();
        }).catch(function () {}).then(loadShare);
    }
    // 공유 목록 (bang · white 둘 다): 연결 안 된 기기(bang 에서 MAIN 잠금 안 푼 곳)면 조용히 없음
    function loadShare() {
        return mod().then(function (M) { return M.readShare(); }).then(function (d) {
            if (!d) { shOk = -1; return; }
            shOk = 1; shSongs = d.songs || [];
            if (ed && (edChanged || svN)) return;
            var L = (d.lists || []).filter(function (l) { return l && l.id; }).map(clean); base.sh = L;
            lists = lists.filter(function (l) { return !l.sh && !L.some(function (h) { return h.id === l.id; }); }).concat(cp(L).map(function (l) { l.sh = true; return l; }));
            redraw();
        }).catch(function (e) { shOk = -1; console.warn('bgm share', e); });
    }
    /* 저장 하나로: 달라진 것만 골라서 이 사이트 목록 파일 · 공유 목록 파일에
       o = { rows: 유튜브 줄, files: 파일 줄, fn(목록 파일 고치기), json: 같이 넣을 것(휴지통), patch: 공유 노래 이름, only: 플레이리스트는 안 건드림 } */
    function commitAll(msg, o) { return svRun(commit1(msg, o)); }
    function commit1(msg, o) {
        o = o || {};
        if (!window.ghdb || !window.ghdb.repo) return Promise.reject(new Error('저장소 없음'));
        var own = mine(), sh = shared(), was = JSON.stringify(lists), same = function (a, b) { return JSON.stringify(a) === JSON.stringify(b); };
        var by = function (id) { return function (l) { return l.id === id; }; }, news = (o.rows || []).concat(o.files || []);
        var upd = o.only ? [] : sh.filter(function (l) { return !same(base.sh.find(by(l.id)), l); }), del = o.only ? [] : base.sh.filter(function (l) { return !sh.some(by(l.id)); }).map(function (l) { return l.id; });
        var take = [];   // 공유를 끈 목록: 다른 사이트에서 넣은 노래는 여기 목록으로도 옮겨 담음
        del.forEach(function (id) { var l = own.find(by(id)); if (l) l.ids.forEach(function (i) { var x = shSongs.find(by(i)); if (x && !lib.some(by(i)) && take.indexOf(x) < 0) take.push(x); }); });
        var ownCh = !o.only && JSON.stringify(own) !== base.own, needOwn = ownCh || news.length || take.length || o.fn || o.json, needSh = upd.length || del.length || o.patch;
        var find = function (id) { return news.find(by(id)) || song(id); }, songs = [];
        upd.forEach(function (l) { l.ids.forEach(function (i) { var x = find(i); if (x && !songs.some(by(i))) songs.push(cp(x)); }); });
        var json = Object.assign({}, o.json);
        json[C.path] = { fallback: {}, mutate: function (d) {
            d = d && typeof d === 'object' ? d : {};
            var add = news.concat(cp(take)), yt = add.filter(function (x) { return !isF(x); }), fl = add.filter(isF), not = function (a) { return function (x) { return !a.some(by(x.id)); }; };
            if (yt.length) { d.library = d.library || []; d.library = d.library.concat(yt.filter(not(d.library))); }
            if (fl.length || ownCh) d.bgm = Object.assign({}, d.bgm);
            if (fl.length) { d.bgm.files = d.bgm.files || []; d.bgm.files = d.bgm.files.concat(fl.filter(not(d.bgm.files))); }
            if (ownCh) d.bgm.lists = own;
            if (o.fn) o.fn(d);
            d.updated_at = stamp(); return d;
        } };
        var saveOwn = function () { return needOwn ? window.ghdb.repo().commit(msg, {}, json) : Promise.resolve(); };
        var job = !needSh ? saveOwn() : mod().then(function (M) {
            return M.link().then(function (k) {
                if (!k) throw new Error('공유 목록에 연결이 안 됐어요. MAIN 을 한 번 열어서 토끼굴 잠금을 풀어 주세요.');
                var sj = M.shareJson({ up: upd, del: del, songs: songs, patch: o.patch, take: take.filter(function (x) { return isF(x) && x.f.o !== M.me; }).map(function (x) { return x.f.d; }) });
                if (k.here) return window.ghdb.repo().commit(msg, {}, needOwn ? Object.assign(json, sj) : sj);
                var saveSh = function () { return k.repo.commit(msg, {}, sj); };   // 저장소가 다르면: 새로 생기는 쪽 먼저 (중간에 끊겨도 노래가 안 없어지게)
                return del.length && !upd.length ? saveOwn().then(saveSh) : saveSh().then(saveOwn);
            });
        });
        return job.then(function () {
            if (ownCh) base.own = JSON.stringify(own);
            if (upd.length || del.length) base.sh = sh;
            if (o.patch) shSongs.forEach(function (x) { if (o.patch[x.id]) Object.assign(x, o.patch[x.id]); });
            songs.forEach(function (x) { if (!shSongs.some(by(x.id))) shSongs.push(x); });
            if (take.length) lib = take.concat(lib).sort(byNew);
            if (ed && !o.only && JSON.stringify(lists) === was) { edSnap = cp(lists); edChanged = false; }
        });
    }
    var saveT = 0;
    function saveLists() {   // 플레이리스트 고친 건 잠깐 모았다가 한 번에 저장
        clearTimeout(saveT);
        saveT = setTimeout(function () { commitAll('브금: 플레이리스트').catch(function (e) { console.warn('bgm', e); }); }, 700);
    }

    function ytInfo(url) {   // 영상 제목 · 채널 (다이어리와 같은 방법)
        var us = ['https://www.youtube.com/oembed?format=json&url=', 'https://noembed.com/embed?url='];
        return us.reduce(function (p, u) { return p.then(function (r) { return r || fetch(u + encodeURIComponent(url)).then(function (x) { return x.ok ? x.json() : null; }).then(function (j) { return j && j.title ? { title: j.title, author: j.author_name || '', thumb: j.thumbnail_url || '' } : null; }).catch(function () { return null; }); }); }, Promise.resolve(null));
    }
    function stamp() { var d = new Date(), o = -d.getTimezoneOffset(), p = function (n) { return String(n).padStart(2, '0'); }; return new Date(d.getTime() + o * 60000).toISOString().slice(0, 19) + (o >= 0 ? '+' : '-') + p(Math.floor(Math.abs(o) / 60)) + ':' + p(Math.abs(o) % 60); }
    // 유튜브 플레이리스트 안 영상 id 목록: 화면 밖 임시 플레이어에 목록을 걸어 두고 읽음 (API 키 없이 · 최대 200곡)
    function plVideos(listId) {
        return api().then(function () {
            return new Promise(function (res) {
                var host = document.createElement('div'); host.className = 'bgm-yt-tmp'; host.setAttribute('aria-hidden', 'true');
                host.style.cssText = 'position:fixed;left:-9999px;top:0;width:200px;height:200px;opacity:0;pointer-events:none';
                var el = document.createElement('div'); host.appendChild(el); document.body.appendChild(host);
                var done = false, p = null, tries = 0;
                var end = function (ids) { if (done) return; done = true; try { p && p.destroy(); } catch (e) {} host.remove(); res(ids || []); };
                var poll = function () { var ids = []; try { ids = p.getPlaylist() || []; } catch (e) {} if (ids.length || ++tries > 40) end(ids); else setTimeout(poll, 250); };
                p = new window.YT.Player(el, { width: 200, height: 200, host: 'https://www.youtube-nocookie.com',
                    playerVars: { listType: 'playlist', list: listId, autoplay: 0, playsinline: 1, mute: 1 },
                    events: { onReady: function () { try { p.cuePlaylist({ list: listId, listType: 'playlist', index: 0 }); } catch (e) {} poll(); }, onError: function () { poll(); } } });
                setTimeout(function () { end([]); }, 15000);
            });
        });
    }
    // 플레이리스트 링크 → 새 플레이리스트 (이름 = 유튜브 목록 이름) + 노래 하나하나 Library 에 (이미 있는 곡은 그대로 씀)
    function addPlaylist(url, inf, note) {
        note = note || function () {};
        note('플레이리스트 노래 불러오는 중…');
        return plVideos(ytPl(url)).then(function (vids) {
            if (!vids.length) throw new Error('목록을 못 읽었어요 (비공개 · 없는 목록일 수 있어요)');
            note(vids.length + '곡 정보 가져오는 중…');
            var have = {}; lib.forEach(function (x) { var v = ytId(x.url); if (v && !have[v]) have[v] = x; });
            var rows = [], ids = [], i = 0;
            var next = function () {   // 4개씩 차례로 제목 · 채널
                if (i >= vids.length) return Promise.resolve();
                var part = vids.slice(i, i + 4); i += 4;
                return Promise.all(part.map(function (v) {
                    if (have[v]) return Promise.resolve(have[v]);
                    var u = 'https://youtu.be/' + v;
                    return ytInfo(u).then(function (f) {
                        var t = stamp(), r = { id: 'lb' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), type: 'youtube', title: (f && f.title) || 'YouTube', url: u, status: 'done', date: t.slice(0, 10), time: t.slice(11, 16), at: t };
                        if (f && f.author) r.creator = f.author;
                        have[v] = r; rows.push(r); return r;
                    });
                })).then(function (got) { got.forEach(function (r) { if (ids.indexOf(r.id) < 0) ids.push(r.id); }); note(Math.min(i, vids.length) + ' / ' + vids.length + '곡'); return next(); });
            };
            return next().then(function () {
                var l = { id: 'pl' + Date.now().toString(36), name: String((inf && inf.title) || 'YouTube 플레이리스트').slice(0, 30), ids: ids };
                lists.push(l);
                return commitAll('브금: 플레이리스트 가져오기', { rows: rows })
                    .then(function () {
                        lib = rows.slice().reverse().concat(lib);
                        S.pl = l.id; S.id = ids[0]; save(); rebuild(); force = true; playIdx(0, true);
                        if (pick && !pick.hidden) drawPick(); if (ed) { edAt = l.id; edDraw(); }
                        return l;
                    }, function (e) { lists = lists.filter(function (x) { return x !== l; }); throw e; });
            });
        });
    }
    function addLink(url, inf, plId, note) {   // 목록 파일 library 에 저장 · 고른 플레이리스트에도 · 바로 재생
        if (ytPl(url)) return addPlaylist(url, inf, note);
        var t = stamp(), row = { id: 'lb' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), type: 'youtube', title: (inf && inf.title) || 'YouTube', url: url, status: 'done', date: t.slice(0, 10), time: t.slice(11, 16), at: t };
        if (inf && inf.author) row.creator = inf.author;
        var l = plOf(plId);
        if (l) { l.ids = (l.ids || []).concat(row.id); }
        return commitAll('브금: YouTube 추가', { rows: [row] })
            .then(function () { lib.unshift(row); S.id = row.id; rebuild(); force = true; playIdx(cur, true); if (pick && !pick.hidden) drawPick(); if (ed) edDraw(); }, function (e) { if (l) l.ids = l.ids.filter(function (i) { return i !== row.id; }); throw e; });
    }
    /* ---- 파일 넣기 (MP3 · 영상 여러 개): 하나씩 올리고 5곡마다 목록 저장 · 설정 창을 보고 있으면 첫 곡 바로 재생 (영상이면 영상 고정) ---- */
    var fin = null;
    function pickFiles(plId) {
        if (up && up.run) return;
        unlock();
        if (!fin) { fin = document.createElement('input'); fin.type = 'file'; fin.multiple = true; fin.accept = 'audio/*,video/*,.mp3,.m4a,.aac,.wav,.flac,.ogg,.mp4,.m4v,.mov,.webm'; fin.hidden = true; fin.className = 'bgm-fin'; document.body.appendChild(fin); }
        fin.value = ''; fin.onchange = function () { addFiles(Array.prototype.slice.call(fin.files), plId); }; fin.click();
    }
    function drawUp() {
        var t = !up ? '' : up.run ? (up.n > 1 ? up.i + 1 + ' / ' + up.n + ' · ' : '') + '올리는 중 ' + up.p + '%' : up.msg;
        document.querySelectorAll('.bgm-up').forEach(function (e) {
            e.classList.toggle('run', !!(up && up.run)); e.classList.toggle('err', !!(up && up.err)); e.style.setProperty('--p', (up && up.run ? up.p : 0) + '%');
            e.querySelector('small').textContent = t || 'MP3 · 영상 · 200MB 까지'; if (e.classList.contains('mini')) e.hidden = !up;
        });
    }
    var stay = function (e) { e.preventDefault(); e.returnValue = ''; };
    function addFiles(fs, plId) {
        if (!fs.length || (up && up.run)) return Promise.resolve();
        up = { run: true, n: fs.length, i: 0, p: 0, msg: '' }; drawUp(); addEventListener('beforeunload', stay);
        var bad = [], ok = 0, first = true, hold = [];
        var flush = function () {
            if (!hold.length) return Promise.resolve();
            var rows = hold; hold = []; var l = plOf(plId); if (l) l.ids = (l.ids || []).concat(rows.map(function (x) { return x.id; }));
            return commitAll('브금: 파일 추가', { files: rows }).then(function () {
                ok += rows.length; lib = rows.slice().reverse().concat(lib); rebuild(); force = true; draw();
                if (first && (edit || ed)) { first = false; if (list.indexOf(rows[0]) < 0) { S.pl = 'all'; rebuild(); } playIdx(list.indexOf(rows[0]), true); if (isV(rows[0]) && S.form !== 'vid') setVid(true); }
                if (pick && !pick.hidden) drawPick(); if (ed) edDraw();
            }, function (e) { if (l) l.ids = l.ids.filter(function (i) { return !rows.some(function (x) { return x.id === i; }); }); throw e; });
        };
        return mod().then(function (M) {
            return fs.reduce(function (p, f, i) {
                return p.then(function () {
                    up.i = i; up.p = 0; drawUp();
                    return M.upload(f, function (n) { up.p = n; drawUp(); }).then(function (x) {
                        var t = stamp(); x.date = t.slice(0, 10); x.time = t.slice(11, 16); x.at = t; hold.push(x); if (hold.length >= 5) return flush();
                    }, function (e) { if (/토큰|권한|잠금|저장소/.test(e.message || '')) throw e; bad.push((f.name || '파일') + ': ' + (e.message || e)); });
                });
            }, Promise.resolve());
        }).then(flush, function (e) { return flush().catch(function () {}).then(function () { throw e; }); }).then(function () {
            up = { msg: bad.length ? (ok ? ok + '곡 넣었어요 · ' : '') + bad.length + '개는 못 넣었어요 · ' + bad[0] : ok + '곡 넣었어요', err: bad.length > 0 };
        }, function (e) { console.warn('bgm', e); up = { msg: '못 올렸어요 · ' + ((e && e.message) || e), err: true }; }).then(function () {
            removeEventListener('beforeunload', stay); drawUp(); var u = up; if (!u.err) setTimeout(function () { if (up === u) { up = null; drawUp(); } }, 2600);
        });
    }

    /* ---- 파일 틀기: 소리 · 영상 칸 하나씩 (유튜브 창처럼 화면 밖 → 영상 고정이면 브금 창 위에 겹침) ---- */
    var aEl = null, vEl = null, fEl = null, fId = null, fSeq = 0, SIL = 'data:audio/wav;base64,UklGRiwAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQgAAACAgICAgICAgA==';
    function els() {
        if (aEl) return;
        var h = document.createElement('div'); h.id = 'bgm-md-host'; h.setAttribute('aria-hidden', 'true'); aEl = document.createElement('audio'); vEl = document.createElement('video');
        [aEl, vEl].forEach(function (el) {
            el.preload = 'auto'; el.setAttribute('playsinline', ''); el.setAttribute('webkit-playsinline', ''); h.appendChild(el);
            var on = function (v) { if (el !== fEl || !fId || !list[cur] || list[cur].id !== fId) return; playing = v; if (v) { wantPlay = false; tell(''); } if (v || !document.hidden) wasOn = v; var q = pick && pick.querySelector('.sg .eq'); if (q) q.classList.toggle('go', playing); drawState(); };
            el.addEventListener('playing', function () { on(true); }); el.addEventListener('pause', function () { if (!el.ended) on(false); });
            el.addEventListener('ended', function () { if (el === fEl && fId) { playing = false; step(1, true); } });
            el.addEventListener('error', function () { if (el === fEl && fId) { playing = wantPlay = false; tell('이 기기에서 못 트는 형식이에요'); drawState(); } });
        });
        document.body.appendChild(h);
    }
    // 아이폰: 손으로 누른 순간에 한 번 켜 둔 칸만 나중에(다 받은 뒤 · 다음 곡) 스스로 켤 수 있음 → 소리 없는 조각을 틀어 둠
    function unlock() {
        els(); [aEl, vEl].forEach(function (el) {
            if (el._ok || el.getAttribute('src')) return; el._ok = 1; el.src = SIL;
            var p = el.play(); if (p) p.then(function () { if (el.getAttribute('src') === SIL) el.pause(); }, function () { el._ok = 0; if (el.getAttribute('src') === SIL) el.removeAttribute('src'); });
        });
    }
    // 재생 카드 가수 자리 글 (안내창 = 위 say · 이름 겹치지 않게)
    function tell(t) { busy = t; var e = card && card.querySelector('.ar'), x = list[cur]; if (e && x) e.textContent = t || sub(x) || 'YouTube'; if (card) card.classList.toggle('busy', !!t && wantPlay); }
    function hush() { fSeq++; [aEl, vEl].forEach(function (el) { if (el && !el.paused && el.getAttribute('src') !== SIL) el.pause(); }); if (busy) tell(''); }   // 다른 걸 틀 때
    function fplay(x) {
        if (player && ready) { try { player.pauseVideo(); } catch (e) {} }
        els(); var el = isV(x) ? vEl : aEl, my;
        if (fId === x.id && fEl === el) { wantPlay = true; el.currentTime = 0; el.play().catch(function () {}); return; }
        hush(); my = ++fSeq; fEl = el; fId = null; playing = false; wantPlay = true; tell('불러오는 중…'); drawState();
        mod().then(function (M) { return M.open(x, function (n) { if (my === fSeq) tell('불러오는 중 ' + n + '%'); }).then(function (u) {
            if (my !== fSeq) return; fId = x.id; tell(''); el.src = u; screen();
            if (wantPlay) el.play().catch(function (e) { if (my !== fSeq || !e || e.name !== 'NotAllowedError') return; wantPlay = false; tell('재생 버튼을 한 번 더 눌러 주세요'); });
            var n = list[(cur + 1) % list.length]; if (isF(n) && !isV(n) && n !== x) M.open(n).catch(function () {});   // 다음 곡 미리 (화면 꺼진 채로도 이어지게)
        }); }).catch(function (e) { if (my !== fSeq) return; wantPlay = false; tell((e && e.message) || '못 불러왔어요'); drawState(); });
    }

    /* ---- 유튜브: 화면 밖 작은 칸 하나 (자리 옮겨도 그대로라 안 끊김) ---- */
    function api() {
        if (window.YT && window.YT.Player) return Promise.resolve();
        if (apiP) return apiP;
        apiP = new Promise(function (res) {
            var prev = window.onYouTubeIframeAPIReady;
            window.onYouTubeIframeAPIReady = function () { if (prev) try { prev(); } catch (e) {} res(); };
            var sc = document.createElement('script'); sc.src = 'https://www.youtube.com/iframe_api'; document.head.appendChild(sc);
        });
        return apiP;
    }
    function ensurePlayer() {
        if (player) return Promise.resolve();
        return api().then(function () {
            if (player) return;
            var host = document.createElement('div'); host.id = 'bgm-yt-host'; host.setAttribute('aria-hidden', 'true');
            var el = document.createElement('div'); host.appendChild(el); document.body.appendChild(host);
            var x = isF(list[cur]) ? null : list[cur];
            player = new window.YT.Player(el, {
                width: 200, height: 200, videoId: x ? ytId(x.url) : '', host: 'https://www.youtube-nocookie.com',
                playerVars: Object.assign({ autoplay: 0, playsinline: 1, rel: 0, controls: 0, modestbranding: 1, iv_load_policy: 3 }, x && ytPl(x.url) ? { listType: 'playlist', list: ytPl(x.url) } : {}),
                events: {
                    onReady: function () { ready = true; screen(); if (isF(list[cur])) return; if (list[cur] && list[cur] !== x) return playIdx(cur, wantPlay); if (wantPlay) { try { player.playVideo(); } catch (e) {} } },
                    onStateChange: function (e) {
                        if (isF(list[cur])) return;   // 파일 듣는 중
                        playing = e.data === 1; if (e.data === 1) wantPlay = false;
                        var q = pick && pick.querySelector('.sg .eq'); if (q) q.classList.toggle('go', playing);
                        if (e.data === 1 || (e.data === 2 && !document.hidden)) wasOn = e.data === 1;   // 백그라운드에서 멈춘 건 내가 멈춘 게 아님
                        if (e.data === 1 && list[cur] && ytPl(list[cur].url)) { try { var t = (player.getVideoData() || {}).title || ''; if (t !== vTitle) { vTitle = t; if (!edit) draw(); media(); } } catch (er) {} }
                        if (e.data === 0) { if (!plStep(1)) step(1, true); }
                        drawState();
                    }
                }
            });
        });
    }
    function plStep(d) {   // 플레이리스트 칸 안에서 앞뒤 영상 (끝이면 false → 다음 칸)
        var x = list[cur]; if (!x || !ytPl(x.url) || !player || !ready) return false;
        try { var i = player.getPlaylistIndex(), n = (player.getPlaylist() || []).length; if (i + d < 0 || i + d >= n) return false; d > 0 ? player.nextVideo() : player.previousVideo(); return true; } catch (e) { return false; }
    }
    function playIdx(i, go) {
        if (!list.length) return;
        cur = (i % list.length + list.length) % list.length; S.id = list[cur].id; save(); vTitle = '';
        if (isF(list[cur])) {   // 파일: 누를 때만 받음
            if (go) fplay(list[cur]); else { if (player && ready) { try { player.pauseVideo(); } catch (e) {} } hush(); playing = false; }
            draw(); if (edit) drawSongs(); return;
        }
        if (fEl) { hush(); if (fId) { fId = null; playing = false; } }
        var v = ytId(list[cur].url), pl = ytPl(list[cur].url);
        if (player && ready) { try { if (pl) go ? player.loadPlaylist({ list: pl, listType: 'playlist', index: 0 }) : player.cuePlaylist({ list: pl, listType: 'playlist', index: 0 }); else go ? player.loadVideoById(v) : player.cueVideoById(v); } catch (e) {} }
        else if (go) { wantPlay = true; ensurePlayer(); }
        draw(); if (edit) drawSongs();
    }
    function toggle() {
        if (!list.length) return; var x = list[cur];
        if (isF(x)) {
            if (fId === x.id) { if (playing) fEl.pause(); else { wantPlay = true; fEl.play().catch(function () { wantPlay = false; }); } }
            else if (wantPlay) { wantPlay = false; hush(); drawState(); } else fplay(x);
            return;
        }
        if (player && ready) { try { playing ? player.pauseVideo() : player.playVideo(); } catch (e) {} return; }
        wantPlay = true; ensurePlayer();
    }
    function step(d, auto) { if (!list.length) return; playIdx(cur + d, auto || playing || wantPlay); }

    /* ---- 화면 ---- */
    function slot() {   // 메뉴 안 자리
        var s = document.getElementById('sb-bgm');
        if (!s) {
            var prof = C.slot.reduce(function (e, q) { return e || document.querySelector(q); }, null); if (!prof) return null;
            s = document.createElement('div'); s.id = 'sb-bgm'; s.className = C.cls + ' sb-bgm'; prof.insertAdjacentElement('afterend', s);
        }
        return s;
    }
    function build() {
        card = document.createElement('div'); card.className = 'bgm';
        card.addEventListener('contextmenu', function (e) { e.preventDefault(); editOn(); });
        card.addEventListener('dragstart', function (e) { e.preventDefault(); });   // 앨범 그림이 따로 끌려 나오지 않게
        var hold = 0, dragAt = 0;   // dragAt: 방금 끌어서 옮긴 때 (바로 뒤따라오는 클릭은 무시)
        card.addEventListener('pointerdown', function (e) {
            if (edit) {
                if (S.mode !== 'float' || e.target.closest('button')) return;
                var r = card.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top;
                var mv = function (ev) { if (Math.hypot(ev.clientX - e.clientX, ev.clientY - e.clientY) > 4) dragAt = Date.now(); draft = Object.assign(ui(), { x: (ev.clientX - dx) / innerWidth, y: (ev.clientY - dy) / innerHeight }); place(); };
                var up = function () { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); };
                addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', up); e.preventDefault(); return;
            }
            if (e.button) return;
            // 꾹 = 설정 · 그냥 끌면 바로 자리 옮기기 (떠 있을 때만 · 큰 창 아래 그림 줄은 옆으로 넘기기)
            var x0 = e.clientX, y0 = e.clientY, box = card.getBoundingClientRect(), can = !card.classList.contains('dock') && !e.target.closest('.strip'), go = false;
            clearTimeout(hold); hold = setTimeout(editOn, 480);
            var mv2 = function (ev) {
                if (ev.pointerId !== e.pointerId || edit) return;
                if (!go) { if (Math.hypot(ev.clientX - x0, ev.clientY - y0) <= 8) return; if (!can) return cancel(); go = true; clearTimeout(hold); card.classList.add('drag'); try { card.setPointerCapture(e.pointerId); } catch (x) {} }
                S.x = Math.max(6, Math.min(innerWidth - card.offsetWidth - 6, box.left + ev.clientX - x0)) / innerWidth; S.y = Math.max(6, Math.min(innerHeight - card.offsetHeight - 6, box.top + ev.clientY - y0)) / innerHeight; place();
            };
            var cancel = function (ev) { if (ev && ev.pointerId !== e.pointerId) return; clearTimeout(hold); if (go) { go = false; dragAt = Date.now(); card.classList.remove('drag'); save(); } removeEventListener('pointermove', mv2); removeEventListener('pointerup', cancel); removeEventListener('pointercancel', cancel); };
            addEventListener('pointermove', mv2); addEventListener('pointerup', cancel); addEventListener('pointercancel', cancel);
        });
        card.addEventListener('click', function (e) {
            if (Date.now() - dragAt < 300) { dragAt = 0; swallow = false; return; }
            if (swallow) { swallow = false; return; }
            if (edit) { editOff(); return; }   // 설정 열려 있을 때 브금 창을 누르면 닫힘
            if (S.form === 'vid') { toggle(); return; }   // 영상: 톡 = 재생 · 멈춤
            var b = e.target.closest('[data-b]'); if (!b) { cycle(); return; }
            var k = b.dataset.b;
            if (k === 'pp') toggle();
            else if (k === 'prev') { if (!plStep(-1)) step(-1); }
            else if (k === 'next') { if (!plStep(1)) step(1); }
            else if (k === 'v') setVid(true);
            else if (k === 'yt') { var x = list[cur]; if (x) window.open(x.url, '_blank', 'noopener'); }
            else if (k === 'i') playIdx(+b.dataset.i, true);
        });
        var ul = function () { if (list.some(isF)) unlock(); }; card.addEventListener('click', ul, true);
        pick = document.createElement('div'); pick.addEventListener('click', ul, true); pick.className = 'bgm-pick'; pick.hidden = true; pick.setAttribute('role', 'dialog'); pick.setAttribute('aria-label', '브금 설정');
        pick.innerHTML = '<div class="ph"><button type="button" class="plb" data-p="pl" aria-haspopup="listbox"><span></span>' + I.chev + '</button><span class="phr"><button type="button" class="edb" data-p="pled" aria-label="플레이리스트 편집" title="플레이리스트 편집">' + I.pen + '</button><button type="button" class="done" data-p="done">완료</button></span></div>' +
            '<div class="pld"><div class="in" role="listbox"></div></div>' +
            '<form class="lk"><span class="li" aria-hidden="true">' + I.link + '</span><input type="url" inputmode="url" enterkeyhint="done" aria-label="유튜브 링크" autocomplete="off"><button type="button" class="pst" tabindex="-1">붙여넣기</button><button type="submit" class="add" aria-label="추가" disabled>' + I.plus + '</button>' +
            '<div class="lkp"><div class="in"><span class="th"></span><span class="mt"><b></b><small></small></span></div></div></form>' +
            '<button type="button" class="bgm-up" data-p="up"><span class="li" aria-hidden="true">' + I.file + '</span><b>파일 올리기</b><small></small></button>' +
            '<div class="sw">' + LOOKS.map(function (l) { return '<button type="button" data-p="look" data-v="' + l[0] + '" aria-label="' + l[1] + '" title="' + l[1] + '"><i></i></button>'; }).join('') + '</div>' +
            '<div class="ir"><div class="seg"><button type="button" data-p="float" aria-label="떠 있기" title="떠 있기">' + I.float + '</button><button type="button" data-p="dock" aria-label="메뉴 안" title="메뉴 안">' + I.dock + '</button></div>' +
            '<button type="button" class="ic" data-p="vid" aria-pressed="false" aria-label="영상 고정" title="영상 고정">' + I.vid + '</button><button type="button" class="ic" data-p="reset" aria-label="제자리로" title="제자리로">' + I.reset + '</button><button type="button" class="ic warn" data-p="close" aria-label="브금 끄기" title="브금 끄기">' + I.power + '</button></div>' +
            '<div class="sg" role="list" aria-label="노래 목록"></div>';
        pick.addEventListener('click', function (e) {
            var sr = e.target.closest('.sg [data-i]');
            if (sr) { if (!dragJust) playIdx(+sr.dataset.i, true); return; }   // 노래 누르면 그 노래 재생
            var b = e.target.closest('button[data-p]'); if (!b) return;
            var a = b.dataset.p;
            if (a === 'look') { draft = Object.assign(ui(), { look: b.dataset.v }); place(); }
            else if (a === 'up') { pickFiles(S.pl); return; }
            else if (a === 'vid') setVid(S.form !== 'vid');
            else if (a === 'float' || a === 'dock') { if (a === 'dock' && S.form === 'vid') setVid(false); draft = Object.assign(ui(), { mode: a }); place(); }
            else if (a === 'reset') { var u = ui(); delete u.x; delete u.y; draft = u; place(); }
            else if (a === 'close') { editOff(); close(); return; }
            else if (a === 'done') { editOff(); return; }
            else if (a === 'pl') { pick.classList.toggle('plo'); return; }
            else if (a === 'plset') { S.pl = b.dataset.v; save(); rebuild(); pick.classList.remove('plo'); draw(); if (playing || wantPlay) playIdx(cur, true); }
            else if (a === 'pled') { pick.classList.remove('plo'); edOpen(b); return; }
            drawPick();
        });
        pick.addEventListener('pointerdown', function (e) {   // 내 플레이리스트 노래: 꾹 눌러 자리 바꾸기
            var it = e.target.closest('.sg [data-drag]'); if (!it) return;
            holdDrag(e, it, function (from, to) { var l = plOf(S.pl); if (!l) return; var ids = l.ids || []; ids.splice(to, 0, ids.splice(from, 1)[0]); saveLists(); rebuild(); draw(); drawSongs(); });
        });
        pick.addEventListener('contextmenu', function (e) { if (e.target.closest('.sg [data-i]')) e.preventDefault(); });
        pick.addEventListener('touchmove', function (e) { if (dragNow) e.preventDefault(); }, { passive: false });
        // 링크 추가: 붙여넣으면 아래로 자라며 영상 미리보기 → 추가 (목록 파일 library 로)
        var lk = pick.querySelector('.lk'), inp = lk.querySelector('input'), addB = lk.querySelector('.add'), info = null, seq = 0;
        // 칸을 누르면 (비어 있을 때) '붙여넣기' 버튼 → 누르면 클립보드 글을 바로 넣음
        var pst = lk.querySelector('.pst'), auto = false;   // 붙여넣은 링크가 맞으면 바로 저장
        inp.addEventListener('paste', function () { auto = true; });
        var pstShow = function () { lk.classList.toggle('pst-on', document.activeElement === inp && !inp.value && !!(navigator.clipboard && navigator.clipboard.readText)); };
        inp.addEventListener('focus', pstShow); inp.addEventListener('blur', function () { setTimeout(pstShow, 120); });
        pst.addEventListener('pointerdown', function (e) { e.preventDefault(); });   // 칸에서 포커스 안 빠지게
        pst.addEventListener('click', function () {
            navigator.clipboard.readText().then(function (t) {
                t = String(t || '').trim(); if (!t) return;
                auto = true; inp.value = t; inp.dispatchEvent(new Event('input', { bubbles: true })); pstShow();
            }, function () { lk.classList.remove('pst-on'); });
        });
        inp.addEventListener('input', function () {
            var v = okUrl(inp.value.trim()), my = ++seq; info = null; pstShow();
            addB.disabled = !v; lk.classList.toggle('has', !!v); lk.classList.remove('done');
            if (!v) { auto = false; return; }
            lk.querySelector('.th').innerHTML = ytId(inp.value.trim()) ? '<img src="' + thumb(ytId(inp.value.trim())) + '" alt="">' : '';
            lk.querySelector('.mt b').textContent = '영상 정보 가져오는 중…'; lk.querySelector('.mt small').textContent = '';
            ytInfo(inp.value.trim()).then(function (r) {
                if (my !== seq) return; info = r || { title: 'YouTube', author: '' };
                lk.querySelector('.mt b').textContent = info.title; lk.querySelector('.mt small').textContent = (ytPl(inp.value.trim()) ? '플레이리스트 · ' : '') + (info.author || '');
                if (info.thumb && !ytId(inp.value.trim())) lk.querySelector('.th').innerHTML = '<img src="' + esc(info.thumb) + '" alt="">';
                if (auto) { auto = false; if (lk.requestSubmit) lk.requestSubmit(); else lk.dispatchEvent(new Event('submit', { cancelable: true })); }
            });
        });
        lk.addEventListener('submit', function (e) {
            e.preventDefault(); var url = inp.value.trim(); if (!okUrl(url) || addB.disabled) return;
            addB.disabled = true; lk.querySelector('.mt small').textContent = '저장 중…';
            addLink(url, info, S.pl, function (m) { lk.querySelector('.mt small').textContent = m; }).then(function (r) {
                lk.classList.add('done'); lk.querySelector('.mt small').textContent = r && r.ids ? '새 플레이리스트 · ' + r.ids.length + '곡 · 지금 재생' : '추가했어요 · 지금 재생';
                if (!edit) editOn(); inp.blur();   // 추가해도 설정창은 그대로 열려 있게
                setTimeout(function () { inp.value = ''; lk.classList.remove('has', 'done'); }, 1400);
            }, function (er) { addB.disabled = false; lk.querySelector('.mt small').textContent = '저장 못 했어요 · ' + ((er && er.message) || er); });
        });
        dropOn(pick, function () { return S.pl; });
        document.body.appendChild(pick); drawUp();
        document.addEventListener('pointerdown', function (e) { if (edit && !e.target.closest('.bgm, .bgm-pick, .bgm-ed, .cv-ask')) editOff(); }, true);
        addEventListener('resize', place);
    }
    function dropOn(el, pl) {   // PC: 파일을 끌어다 놓기
        el.addEventListener('dragover', function (e) { if (e.dataTransfer && Array.prototype.indexOf.call(e.dataTransfer.types, 'Files') >= 0) { e.preventDefault(); el.classList.add('over'); } });
        el.addEventListener('dragleave', function (e) { if (!el.contains(e.relatedTarget)) el.classList.remove('over'); });
        el.addEventListener('drop', function (e) { el.classList.remove('over'); if (!e.dataTransfer || !e.dataTransfer.files.length) return; e.preventDefault(); addFiles(Array.prototype.slice.call(e.dataTransfer.files), pl()); });
    }
    var ui = function () { return Object.assign({ mode: S.mode, look: S.look, x: S.x, y: S.y }, draft || {}); };
    function editOn() {
        if (edit) return; edit = true; swallow = true; draft = ui(); card.classList.add('edit');
        clearTimeout(pick._t); pick.classList.remove('out'); pick.hidden = false; drawPick(); place();
        pick.classList.remove('in'); void pick.offsetWidth; pick.classList.add('in');   // 브금 창 자리에서 펼쳐짐
        try { navigator.vibrate && navigator.vibrate(12); } catch (e) {}
    }
    function editOff() {
        if (!edit) return; edit = false; card.classList.remove('edit');
        pick.classList.remove('in', 'plo'); pick.classList.add('out'); edClose(); clearTimeout(pick._t); pick._t = setTimeout(function () { pick.hidden = true; pick.classList.remove('out'); }, 200);   // 다시 접혀 들어감
        if (document.activeElement && pick.contains(document.activeElement)) document.activeElement.blur();
        var u = draft; draft = null; if (u) { S.mode = u.mode; S.look = u.look; S.x = u.x; S.y = u.y; save(); }
        draw(); setTimeout(function () { swallow = false; }, 0);
    }
    function drawPick() {
        var u = ui(), vid = S.form === 'vid';
        pick.querySelectorAll('[data-p="look"]').forEach(function (b) { b.classList.toggle('on', b.dataset.v === u.look); });
        pick.querySelectorAll('[data-p="float"],[data-p="dock"]').forEach(function (b) { b.classList.toggle('on', b.dataset.p === (vid ? 'float' : u.mode)); });
        var vb = pick.querySelector('[data-p="vid"]'); vb.classList.toggle('on', vid); vb.setAttribute('aria-pressed', vid);
        pick.querySelector('[data-p="reset"]').hidden = !vid && u.mode !== 'float';
        pick.querySelector('.plb span').textContent = plName(S.pl || 'all');
        pick.querySelector('.pld .in').innerHTML = [{ id: 'all', name: '전체' }].concat(lists).map(function (l) {
            var on = (S.pl || 'all') === l.id;
            return '<button type="button" role="option" aria-selected="' + on + '" class="' + (on ? 'on' : '') + '" data-p="plset" data-v="' + esc(l.id) + '"><span>' + esc(l.name || '이름 없음') + '</span>' + (l.sh ? '<i class="shi" title="공유 목록">' + I.share + '</i>' : '') + '<small>' + songsOf(l.id).length + '</small>' + (on ? I.check : '') + '</button>';
        }).join('');
        drawSongs(true);
        placePick();
    }
    function drawSongs(scroll) {   // 설정창 아래: 지금 플레이리스트 노래 (누르면 재생 · 내 목록은 꾹 눌러 순서 바꾸기)
        if (!pick) return; var box = pick.querySelector('.sg'); if (!box) return;
        var mine = !!plOf(S.pl);
        box.innerHTML = list.length ? list.map(function (x, i) {
            return '<div class="sr' + (i === cur ? ' on' : '') + '" role="listitem" data-i="' + i + '"' + (mine ? ' data-drag' : '') + '><span class="th">' + art(x) + '</span><span class="mt"><b>' + esc(x.title || 'YouTube') + '</b><small>' + esc(sub(x)) + '</small></span>' + (i === cur ? '<i class="eq' + (playing ? ' go' : '') + '"><em></em><em></em><em></em></i>' : '') + '</div>';
        }).join('') : '<p class="emp">아직 노래가 없어요 · 위에서 링크나 파일을 넣어요</p>';
        if (scroll) { var on = box.querySelector('.on'); if (on) box.scrollTop = on.offsetTop - box.clientHeight / 2 + on.offsetHeight / 2; }
    }
    function place() {
        if (!card) return;
        var u = ui();
        card.dataset.look = u.look;
        var host = u.mode === 'dock' && S.form !== 'vid' ? slot() : document.body;
        if (!host) host = document.body;
        card.classList.toggle('dock', host !== document.body);
        if (card.parentNode !== host) host.appendChild(card);
        var s = document.getElementById('sb-bgm'); if (s) s.hidden = !(S.on && host === s);
        if (host === document.body && u.x != null) {
            card.classList.add('moved');
            var w = card.offsetWidth, h = card.offsetHeight;
            card.style.left = Math.max(6, Math.min(innerWidth - w - 6, u.x * innerWidth)) + 'px';
            card.style.top = Math.max(6, Math.min(innerHeight - h - 6, u.y * innerHeight)) + 'px';
        } else { card.classList.remove('moved'); card.style.left = card.style.top = ''; }
        screen(); placePick();
    }
    // 영상 고정: 유튜브 창(#bgm-yt-host)은 다른 데로 옮기면 처음부터 다시 켜져서, 늘 그 자리에 두고 브금 창 위에 겹쳐 보이게만 함 (누르기 · 끌기 · 꾹은 밑의 브금 창이 받음)
    function screen() {
        var m = document.getElementById('bgm-md-host'); if (m) over(m, !!(S.on && S.form === 'vid' && card && !card.hidden && isV(list[cur]) && fId === list[cur].id));
        var h = document.getElementById('bgm-yt-host'); if (!h) return;
        var on = !!(S.on && S.form === 'vid' && ready && list.length && card && !card.hidden && !isF(list[cur])); over(h, on);
    }
    function over(h, on) {
        h.classList.toggle('show', on);
        h.style.left = on ? card.offsetLeft + 'px' : ''; h.style.top = on ? card.offsetTop + 'px' : ''; h.style.width = on ? card.offsetWidth + 'px' : ''; h.style.height = on ? card.offsetHeight + 'px' : '';
    }
    function setVid(on) {   // 설정 창의 영상 고정 켜기 · 끄기 (자리는 가까운 구석을 붙들고)
        var a = card.getBoundingClientRect(), w = card.offsetWidth, h = card.offsetHeight, u = ui(), was = card.classList.contains('dock'); S.form = S.last = on ? 'vid' : 'big'; force = true; draw(); if (on && !isF(list[cur])) ensurePlayer();
        if (u.x != null && !was && !card.classList.contains('dock')) { if (a.left + w / 2 > innerWidth / 2) u.x += (w - card.offsetWidth) / innerWidth; if (a.top + h / 2 > innerHeight / 2) u.y += (h - card.offsetHeight) / innerHeight; }
        draft = u; save(); place();
    }
    function placePick() {
        if (!pick || pick.hidden || !card) return;
        var r = card.getBoundingClientRect(), pw = pick.offsetWidth, ph = pick.offsetHeight;
        var L = Math.max(8, Math.min(innerWidth - pw - 8, r.left + r.width / 2 - pw / 2)), up = r.top - ph - 10 > 8 || r.top > innerHeight / 2, ox = r.left + r.width / 2 - L;
        pick.style.left = L + 'px';
        if (up) {   // 브금 창 위: 아래쪽을 붙여 둬서 목록이 펼쳐지면 위로 자람
            pick.style.top = 'auto'; pick.style.bottom = (innerHeight - r.top + 10) + 'px'; pick.style.maxHeight = Math.min(r.top - 18, 540) + 'px';
            pick.style.transformOrigin = ox + 'px calc(100% + ' + (10 + r.height / 2) + 'px)';
        } else {
            pick.style.bottom = 'auto'; pick.style.top = (r.bottom + 10) + 'px'; pick.style.maxHeight = Math.min(innerHeight - r.bottom - 18, 540) + 'px';
            pick.style.transformOrigin = ox + 'px ' + (-10 - r.height / 2) + 'px';
        }   // 브금 창 한가운데에서 펼쳐지고 접힘
    }
    function setForm(f) {   // 모양 바꿀 때 살짝 줄었다 펴지게 (자리는 오른쪽 아래 기준 그대로 · 옮겨 둔 창은 가까운 구석을 붙들고)
        if (!card || f === S.form) return;
        var a = card.getBoundingClientRect(); S.form = f; draw();
        if (S.x != null && !card.classList.contains('dock')) { if (a.left + a.width / 2 > innerWidth / 2) S.x = (a.right - card.offsetWidth) / innerWidth; if (a.top + a.height / 2 > innerHeight / 2) S.y = (a.bottom - card.offsetHeight) / innerHeight; place(); }
        save();
        card.classList.remove('morph'); void card.offsetWidth; card.classList.add('morph');
    }
    function cycle() { setForm(S.form === 'dot' ? S.last || 'big' : FORMS[(FORMS.indexOf(S.form) + 1) % FORMS.length]); }
    function ctl(big) {
        return '<div class="ctl"><button type="button" class="sk" data-b="prev" aria-label="이전">' + I.prev + '</button><button type="button" class="pp" data-b="pp" aria-label="' + (playing ? '멈춤' : '재생') + '">' + (playing ? I.pause : I.play) + '</button><button type="button" class="sk" data-b="next" aria-label="다음">' + I.next + '</button></div>';
    }
    function strip() { return list.slice(0, 30).map(function (y, i) { return '<button type="button" data-b="i" data-i="' + i + '" class="' + (i === cur ? 'on' : '') + '" title="' + esc(y.title || '') + '">' + art(y) + '</button>'; }).join(''); }
    var force = false;   // 설정 열려 있어도 창을 새로 그림 (노래를 넣었을 때)
    function draw() {
        if (!S.on) { if (card) card.hidden = true; screen(); var s0 = document.getElementById('sb-bgm'); if (s0) s0.hidden = true; markBtn(); return; }
        if (!card) build();
        var keep = edit && !card.hidden && !force;   // 설정 열려 있는 동안엔 창 모양 그대로 (설정창이 안 흔들리게) · 제목 · 표지만 바꿈 · 닫을 때 다시 그림
        force = false; card.hidden = false;
        var x = list[cur], f = S.form, isPl = x && ytPl(x.url), vid = isPl && player && ready ? (function () { try { return (player.getVideoData() || {}).video_id; } catch (e) { return ''; } })() : '';
        var tt = esc(x ? (isPl && vTitle) || x.title || 'YouTube' : '목록이 비었어요'), ar = esc(x ? (isF(x) && busy) || (isPl && vTitle ? x.title : sub(x)) || 'YouTube' : '꾹 눌러서 링크 · 파일 넣기');
        var pic = '<span class="art">' + (vid ? '<img src="' + esc(thumb(vid)) + '" alt="">' : x ? art(x) : '') + '</span>';
        if (keep) {
            [['.tt', tt], ['.ar', ar]].forEach(function (v) { var e = card.querySelector('.info ' + v[0]); if (e && e.innerHTML !== v[1]) e.innerHTML = v[1]; });
            var pe = card.querySelector('.art'), tmp = document.createElement('i'); tmp.innerHTML = pic; if (pe && !pe.closest('.strip') && pe.innerHTML !== tmp.firstChild.innerHTML) pe.innerHTML = tmp.firstChild.innerHTML;
            var sp = card.querySelector('.strip'), k = list.slice(0, 30).map(function (y) { return y.id; }).join();
            if (sp && sp.dataset.k !== k) { sp.innerHTML = strip(); sp.dataset.k = k; }   // 지운 · 뺀 · 순서 바꾼 노래도 바로 (자리 번호가 어긋나면 다른 노래가 나옴)
            card.querySelectorAll('.strip [data-i]').forEach(function (b) { b.classList.toggle('on', +b.dataset.i === cur); });
            var yb = card.querySelector('.yt'); if (yb) yb.style.visibility = (yb.classList.contains('vd') ? isF(x) && isV(x) : !isF(x)) ? '' : 'hidden';
            card.classList.toggle('playing', playing); markBtn(); media(); return;
        }
        FORMS.concat('vid').forEach(function (k) { card.classList.toggle('f-' + k, k === f); });
        if (f === 'vid') card.innerHTML = pic;
        else if (f === 'dot') card.innerHTML = pic + '<i class="eq" aria-hidden="true"><b></b><b></b><b></b></i>';
        else if (f === 'bar') card.innerHTML = '<div class="info"><b class="tt">' + tt + '</b><span class="ar">' + ar + '</span></div>' + ctl();
        else {
            card.innerHTML = '<div class="top">' + pic + '<div class="info"><b class="tt">' + tt + '</b><span class="ar">' + ar + '</span>' + ctl() + '</div>' +
                (isF(x) ? (isV(x) ? '<button type="button" class="yt vd" data-b="v" aria-label="영상으로 보기" title="영상으로 보기">' + I.vid + '</button>' : '') : '<button type="button" class="yt" data-b="yt" aria-label="유튜브에서 열기">' + I.yt + '</button>') + '</div>' +
                (list.length > 1 ? '<div class="strip">' + strip() + '</div>' : '');
            var st = card.querySelector('.strip'), on = st && st.querySelector('.on');   // 지금 곡 썸네일이 보이게 (페이지는 안 움직임)
            if (on) st.scrollLeft = on.offsetLeft - st.clientWidth / 2 + on.offsetWidth / 2;
        }
        card.setAttribute('aria-label', '브금: ' + (x ? x.title || '' : ''));
        card.classList.toggle('playing', playing);
        place(); markBtn(); media();
    }
    function media() {   // 잠금화면 · 제어 센터에 곡 이름 (되는 기기에서만)
        var ms = navigator.mediaSession, x = list[cur]; if (!ms || !x || !window.MediaMetadata) return;
        try {
            ms.metadata = new MediaMetadata({ title: x.title || 'YouTube', artist: x.creator || '', artwork: tOf(x) ? [{ src: tOf(x), sizes: isF(x) ? '480x480' : '320x180', type: 'image/jpeg' }] : [] });
            ms.setActionHandler('play', function () { if (!playing) toggle(); });
            ms.setActionHandler('pause', function () { if (playing) toggle(); });
            ms.setActionHandler('previoustrack', function () { step(-1); });
            ms.setActionHandler('nexttrack', function () { step(1); });
        } catch (e) {}
    }
    function drawState() { if (!card) return; card.classList.toggle('playing', playing); try { navigator.mediaSession && (navigator.mediaSession.playbackState = playing ? 'playing' : 'paused'); } catch (e) {} card.querySelectorAll('[data-b="pp"]').forEach(function (b) { b.innerHTML = playing ? I.pause : I.play; }); markBtn(); }
    function markBtn() { document.querySelectorAll('.bgm-btn').forEach(function (b) { b.classList.toggle('on', !!S.on); b.classList.toggle('playing', playing); }); }
    function open() { S.on = true; S.form = S.last || 'big'; save(); if (!list.length) load(); draw(); if (!isF(list[cur])) ensurePlayer(); }
    function close() { S.on = false; save(); wantPlay = false; hush(); if (player && ready) { try { player.pauseVideo(); } catch (e) {} } draw(); }

    /* ---- 플레이리스트 편집 카드: 목록 만들기 · 이름 · 지우기 / 목록 안 노래 순서 · 빼기 · 라이브러리에서 넣기 ---- */
    var ed = null, edAt = 'lists', dragNow = false, dragJust = false;
    // 꾹 누르면(0.38초) 들려서 위아래로 끌어 자리 바꾸기 → done(from, to) (같은 줄의 [data-drag] 끼리)
    function holdDrag(e, it, done) {
        var y0 = e.clientY, x0 = e.clientX, lift = null;
        var hold = setTimeout(function () {
            var box = it.parentNode, rows = Array.prototype.slice.call(box.children).filter(function (r) { return r.hasAttribute('data-drag'); });
            var from = rows.indexOf(it), hgt = it.offsetHeight + 2, to = from;
            lift = true; it.classList.add('lift'); box.classList.add('dragging'); try { navigator.vibrate && navigator.vibrate(10); } catch (er) {}
            // 끄는 줄이 목록 위 · 아래 끝에 닿으면 목록이 같이 스르르 흘러감 (끝에 가까울수록 빠르게)
            var sc = box; while (sc && sc !== document.body && !(sc.scrollHeight > sc.clientHeight + 1 && /(auto|scroll)/.test(getComputedStyle(sc).overflowY))) sc = sc.parentElement;
            if (!sc || sc === document.body) sc = null;
            var st0 = sc ? sc.scrollTop : 0, cy = y0, raf = 0, v = 0;
            var place = function () {
                var dy = cy - y0 + (sc ? sc.scrollTop - st0 : 0); it.style.transform = 'translateY(' + dy + 'px) scale(1.02)';
                to = Math.max(0, Math.min(rows.length - 1, from + Math.round(dy / hgt)));
                rows.forEach(function (r, i) { if (r === it) return; var sh = (from < to && i > from && i <= to) ? -hgt : (from > to && i < from && i >= to) ? hgt : 0; r.style.transform = sh ? 'translateY(' + sh + 'px)' : ''; });
            };
            var tick = function () {
                raf = 0; if (!sc) return;
                var R = sc.getBoundingClientRect(), E = Math.min(64, R.height / 4), want = 0;
                if (cy > R.bottom - E) want = Math.min(1, (cy - (R.bottom - E)) / E);
                else if (cy < R.top + E) want = -Math.min(1, ((R.top + E) - cy) / E);
                want = want * Math.abs(want) * 14;                   // 최대 초당 ~840px · 살짝 들어가면 천천히
                v += (want - v) * .18;                               // 속도도 부드럽게 붙었다 풀림
                if (Math.abs(v) < .1 && !want) { v = 0; return; }
                var b0 = sc.scrollTop; sc.scrollTop = b0 + v;
                if (sc.scrollTop !== b0) place();
                raf = requestAnimationFrame(tick);
            };
            var move = function (ev) {
                cy = ev.clientY; place();
                if (!raf) raf = requestAnimationFrame(tick);
                ev.preventDefault();
            };
            var end = function () {
                cancelAnimationFrame(raf); raf = 0;
                removeEventListener('pointermove', move); removeEventListener('pointerup', end); removeEventListener('pointercancel', end);
                dragNow = false; dragJust = true; setTimeout(function () { dragJust = false; }, 60);   // 끝난 뒤 눌림(재생)으로 안 잡히게
                box.classList.remove('dragging'); it.classList.remove('lift'); rows.forEach(function (r) { r.style.transform = ''; });
                if (to !== from) done(from, to);
            };
            dragNow = true; addEventListener('pointermove', move, { passive: false }); addEventListener('pointerup', end); addEventListener('pointercancel', end);
        }, 380);
        var cancel = function (ev) {
            if (lift) return;
            if (ev.type === 'pointermove' && Math.hypot(ev.clientX - x0, ev.clientY - y0) < 8) return;
            clearTimeout(hold); removeEventListener('pointermove', cancel); removeEventListener('pointerup', cancel); removeEventListener('pointercancel', cancel);
        };
        addEventListener('pointermove', cancel); addEventListener('pointerup', cancel); addEventListener('pointercancel', cancel);
    }
    function edOpen(from) {
        if (ed) return;
        ed = document.createElement('div'); ed.className = 'bgm-ed'; ed.setAttribute('role', 'dialog'); ed.setAttribute('aria-label', '플레이리스트 편집');
        ed.innerHTML = '<div class="eb"></div><div class="ec"></div>';
        document.body.appendChild(ed); edAt = 'lists'; edSnap = JSON.parse(JSON.stringify(lists)); edChanged = false; edDraw(); dropOn(ed, function () { return edAt !== 'lists' ? edAt : S.pl; });
        var c = ed.querySelector('.ec'), r = from && from.getBoundingClientRect(), cr = c.getBoundingClientRect();
        if (r) c.style.transformOrigin = (r.left + r.width / 2 - cr.left) + 'px ' + (r.top + r.height / 2 - cr.top) + 'px';   // + 자리에서 펼쳐짐
        requestAnimationFrame(function () { ed && ed.classList.add('on'); });
        ed.addEventListener('click', edClick);
        // 내 플레이리스트 노래: 꾹 누르면 들려서 위아래로 끌어 자리 바꾸기
        ed.addEventListener('pointerdown', function (e) {
            var it = e.target.closest('.es[data-drag]'); if (!it || e.target.closest('button')) return;
            holdDrag(e, it, function (from, to) { var l = plOf(edAt); if (l) { var ids = l.ids || []; ids.splice(to, 0, ids.splice(from, 1)[0]); edDirty(); rebuild(); draw(); drawSongs(); } edDraw(); });
        });
        ed.addEventListener('contextmenu', function (e) { if (e.target.closest('.es[data-drag]')) e.preventDefault(); });
        ed.addEventListener('touchmove', function (e) { if (dragNow) e.preventDefault(); }, { passive: false });   // 끄는 동안 화면이 같이 안 밀리게
        ed.addEventListener('submit', edSubmit);
        ed.addEventListener('paste', function (e) {   // 링크를 붙여넣으면 바로 넣기
            var inp = e.target.closest && e.target.closest('.enew input'); if (!inp) return;
            setTimeout(function () { if (okUrl(inp.value.trim())) { var f = inp.form; if (f.requestSubmit) f.requestSubmit(); else edSubmit({ preventDefault: function () {}, target: f }); } }, 0);
        });
        ed.addEventListener('input', function (e) { if (e.target.matches('.ename')) edDirty(); });
        ed.addEventListener('change', function (e) {
            if (e.target.matches('.efn')) return rename(e.target.dataset.id, e.target.value);
            if (e.target.matches('.ename')) { var l = plOf(edAt); if (l) { l.name = e.target.value.trim() || l.name; edDirty(); drawPick(); } }
        });
    }
    // 플레이리스트 편집은 '저장'을 눌러야 저장 (닫으면 그 전으로)
    var edSnap = null, edChanged = false;
    function edDirty() { edChanged = true; svOk = 0; svDraw(); }
    /* 저장 버튼 글 · 색: 저장 → 저장 중… → 저장했어요(포인트색 잠깐) · 이 창에서 저장하는 건 전부 svRun 으로 ('전체'에서 지우기 · 이름 · 링크처럼 바로 저장되는 것도) · 화면을 다시 그려도 그대로 */
    var svN = 0, svOk = 0, svT = 0;
    function svRun(p) {
        svN++; svOk = 0; svDraw();
        return p.then(function (r) { svN--; if (!svN) { svOk = 1; clearTimeout(svT); svT = setTimeout(function () { svOk = 0; svDraw(); }, 1600); } svDraw(); return r; }, function (e) { svN--; svDraw(); throw e; });
    }
    function svBtn() { return '<button type="button" class="esave' + (svN ? ' busy' : svOk ? ' ok' : '') + '" data-e="save" aria-live="polite"' + (svN || !edChanged ? ' disabled' : '') + '>' + (svN ? '저장 중…' : svOk ? '저장했어요' : '저장') + '</button>'; }
    function svDraw() {
        var b = ed && ed.querySelector('[data-e="save"]'); if (!b) return; var t = document.createElement('i'); t.innerHTML = svBtn(); var n = t.firstChild;
        b.className = n.className; b.disabled = n.disabled; if (b.textContent !== n.textContent) b.textContent = n.textContent;
    }
    function edSave() {
        if (!edChanged || svN) return; clearTimeout(saveT); edChanged = false;
        commitAll('브금: 플레이리스트').catch(function (er) { edChanged = true; svDraw(); say('저장하지 못했어요.\n' + ((er && er.message) || er)); });
    }
    async function edClose() {
        if (!ed) return;
        if (edChanged) {
            if (!await yes('플레이리스트에 저장 안 한 게 있어요.\n저장하지 않고 닫을까요?')) return;
            if (!ed) return;
            lists = edSnap || lists; edChanged = false; rebuild(); draw(); drawPick(); loadShare();
        }
        var el = ed; ed = null;
        el.classList.remove('on'); el.classList.add('out'); setTimeout(function () { el.remove(); }, 200);
    }
    function rename(id, t) {   // 파일 이름 (공유 목록에 있으면 거기도)
        var x = lib.find(function (y) { return y.id === id; }); t = String(t || '').trim(); if (!x || !t || t === x.title) return;
        var was = x.title, p = null; x.title = t; if (shSongs.some(function (y) { return y.id === id; })) { p = {}; p[id] = { title: t }; }
        draw(); drawPick();
        commitAll('브금: 이름 바꾸기', { only: true, patch: p, fn: function (d) { (((d.bgm || {}).files) || []).forEach(function (y) { if (y.id === id) y.title = t; }); } }).catch(function (e) { x.title = was; draw(); edDraw(); say('저장하지 못했어요.\n' + ((e && e.message) || e)); });
    }
    function row(x, i, n, mine) {
        return '<div class="es" data-id="' + esc(x.id) + '"' + (mine ? ' data-drag' : '') + '><span class="th">' + art(x) + '</span><span class="mt">' + (!mine && isF(x) ? '<input class="efn" data-id="' + esc(x.id) + '" value="' + esc(x.title || '') + '" maxlength="120" aria-label="파일 이름">' : '<b>' + esc(x.title || 'YouTube') + '</b>') + '<small>' + (ytPl(x.url) ? '플레이리스트 · ' : '') + esc(sub(x)) + '</small></span>' +
            (mine ? '<button type="button" class="ib" data-e="up" aria-label="위로"' + (i ? '' : ' disabled') + '>' + I.up + '</button><button type="button" class="ib" data-e="down" aria-label="아래로"' + (i < n - 1 ? '' : ' disabled') + '>' + I.down + '</button>' : '') +
            '<button type="button" class="ib rm" data-e="rm" aria-label="' + (mine ? '목록에서 빼기' : '지우기') + '">' + I.minus + '</button></div>';
    }
    function edDraw() {
        if (!ed) return;
        var c = ed.querySelector('.ec'), h;
        if (edAt === 'lists') {
            h = '<div class="eh"><b>플레이리스트</b>' + svBtn() + '<button type="button" class="ib" data-e="x" aria-label="닫기">' + I.x + '</button></div><div class="el">' +
                [{ id: 'all', name: '전체' }].concat(lists).map(function (l) {
                    return '<div class="er"><button type="button" class="go" data-e="open" data-id="' + esc(l.id) + '"><span>' + esc(l.name || '이름 없음') + '</span>' + (l.sh ? '<i class="shi">' + I.share + '</i>' : '') + '<small>' + (l.sh ? '공유 · ' : '') + songsOf(l.id).length + '곡' + (l.id === 'all' && C.diary ? ' · 다이어리 연동' : '') + '</small>' + I.right + '</button>' +
                        (l.id === 'all' ? '' : '<button type="button" class="ib rm" data-e="del" data-id="' + esc(l.id) + '" aria-label="플레이리스트 지우기">' + I.minus + '</button>') + '</div>';
                }).join('') + '</div><form class="enew" data-f="new"><input name="n" placeholder="새 플레이리스트 · 유튜브 링크" aria-label="새 플레이리스트 이름 또는 유튜브 링크" autocomplete="off"><button type="submit" class="ib" aria-label="새 플레이리스트">' + I.plus + '</button></form>';
        } else {
            var mine = edAt !== 'all', l = plOf(edAt), songs = songsOf(edAt);
            h = '<div class="eh"><button type="button" class="ib" data-e="back" aria-label="뒤로">' + I.back + '</button>' +
                (mine ? '<input class="ename" value="' + esc(l.name || '') + '" maxlength="30" aria-label="플레이리스트 이름">' : '<b>전체</b>') +
                svBtn() + '<button type="button" class="ib" data-e="x" aria-label="닫기">' + I.x + '</button></div>' +
                '<form class="enew" data-f="new"><input name="n" placeholder="유튜브 링크 붙여넣기" aria-label="유튜브 링크" inputmode="url" autocomplete="off"><button type="submit" class="ib" aria-label="넣기">' + I.plus + '</button><button type="button" class="ib" data-e="file" aria-label="파일 올리기" title="파일 올리기 (MP3 · 영상)">' + I.file + '</button></form>' +
                '<div class="bgm-up mini" hidden><small></small></div>' +
                (mine ? '<button type="button" class="esh" data-e="share" role="switch" aria-checked="' + !!l.sh + '"><i class="shi">' + I.share + '</i><span><b>공유 목록</b><small>' + (l.sh ? '뱅 · 토끼굴 둘 다 보여요' : '켜면 뱅 · 토끼굴에서 같이 들어요') + '</small></span><i class="sw2"></i></button>' : '') +
                '<div class="el">' + (songs.length ? songs.map(function (x, i) { return row(x, i, songs.length, mine); }).join('') : '<p class="emp">아직 노래가 없어요</p>') + '</div>';
            if (mine) {
                var rest = lib.filter(function (x) { return (l.ids || []).indexOf(x.id) < 0; });
                if (rest.length) h += '<div class="esub">넣을 수 있는 노래</div><div class="el more">' + rest.map(function (x) {
                    return '<div class="es" data-id="' + esc(x.id) + '"><span class="th">' + art(x) + '</span><span class="mt"><b>' + esc(x.title || 'YouTube') + '</b><small>' + esc(sub(x)) + '</small></span><button type="button" class="ib" data-e="put" aria-label="넣기">' + I.plus + '</button></div>';
                }).join('') + '</div>';
            }
        }
        c.innerHTML = h; drawUp();
    }
    async function edClick(e) {
        if (e.target.classList.contains('eb')) return edClose();
        var b = e.target.closest('[data-e]'); if (!b) return;
        var k = b.dataset.e, l = plOf(edAt), it = b.closest('.es'), id = it && it.dataset.id;
        if (k === 'x') return edClose();
        if (k === 'save') return edSave();
        if (k === 'file') return pickFiles(edAt);
        if (k === 'back') { edAt = 'lists'; return edDraw(); }
        if (k === 'open') { edAt = b.dataset.id; return edDraw(); }
        if (k === 'del') {
            var d = plOf(b.dataset.id); if (!d || !await yes('‘' + (d.name || '이름 없음') + '’ 플레이리스트를 지울까요? (노래는 그대로)')) return;
            lists = lists.filter(function (x) { return x !== d; }); edDirty(); rebuild(); draw(); drawPick(); return edDraw();
        }
        if (k === 'rm' && !l) {   // 전체에서 지우기 (diary 면 다이어리 YouTube 에서도 지워짐)
            var x = lib.find(function (y) { return y.id === id; }), kept = shared().some(function (q) { return q.ids.indexOf(id) >= 0; }), off = function (q) { q.ids = (q.ids || []).filter(function (i) { return i !== id; }); };
            if (!x || !await yes('‘' + (x.title || 'YouTube') + '’ 을(를) 지울까요?' + (isF(x) ? '\n휴지통에 30일 있다가 지워져요.' : C.diary ? '\n다이어리 YouTube 에서도 지워져요.' : '') + (kept ? '\n공유 목록에는 남아 있어요.' : ''))) return;
            if (kept && !shSongs.some(function (y) { return y.id === id; })) shSongs.push(x);
            lib = lib.filter(function (y) { return y !== x; }); lists.forEach(function (q) { if (!q.sh) off(q); }); if (edSnap) edSnap.forEach(function (q) { if (!q.sh) off(q); });
            var bo = JSON.parse(base.own); bo.forEach(off); base.own = JSON.stringify(bo);
            svRun((isF(x) ? import(new URL('trash.js?v=3', ME).href) : Promise.resolve()).then(function (T) {
                return commitAll(isF(x) ? '브금: 파일 지우기' : '브금: YouTube 지우기', { only: true, json: T ? T.part([{ kind: '브금', title: x.title, text: sub(x), path: C.path, key: 'bgm.files', item: x, box: { o: x.f.o, r: x.f.r, d: x.f.d } }]) : null, fn: function (d) {
                    var no = function (y) { return y.id !== id; }; if (d.library) d.library = d.library.filter(no); if (d.bgm && d.bgm.files) d.bgm.files = d.bgm.files.filter(no); if (d.bgm && d.bgm.lists) d.bgm.lists.forEach(off);
                } });
            })).catch(function (er) { say('지우지 못했어요.\n' + (er.message || er)); load(); });
            rebuild(); draw(); drawPick(); return edDraw();
        }
        if (!l) return;
        if (k === 'share') {
            if (shOk < 1) { say(shOk ? '공유하려면 이 기기에서 MAIN 을 한 번 열어 토끼굴 잠금을 풀어 주세요.' : '공유 목록을 불러오는 중이에요. 잠깐 뒤에 다시 눌러 주세요.'); if (shOk) loadShare(); return; }
            l.sh = !l.sh; edDirty(); drawPick(); return edDraw();
        }
        var ids = l.ids = l.ids || [], p = ids.indexOf(id);
        if (k === 'rm' && p >= 0) ids.splice(p, 1);
        else if (k === 'put' && p < 0) ids.push(id);
        else if ((k === 'up' && p > 0) || (k === 'down' && p >= 0 && p < ids.length - 1)) { var q = k === 'up' ? p - 1 : p + 1, t = ids[p]; ids[p] = ids[q]; ids[q] = t; }
        else return;
        edDirty(); rebuild(); draw(); drawPick(); edDraw();
    }
    function edSubmit(e) {
        e.preventDefault();
        if (e.target.dataset.f !== 'new') return;
        var n = (e.target.n.value || '').trim(); if (!n) return;
        if (okUrl(n)) { var f = e.target; f.n.value = ''; svRun(ytInfo(n).then(function (inf) { return addLink(n, inf, edAt !== 'lists' ? edAt : S.pl); })).catch(function (er) { say('저장하지 못했어요.\n' + ((er && er.message) || er)); }); return; }
        if (edAt !== 'lists') return;   // 목록 안 칸은 링크만
        var l = { id: 'pl' + Date.now().toString(36), name: n.slice(0, 30), ids: [] };
        lists.push(l); edDirty(); drawPick(); edAt = l.id; edDraw();
    }

    window.siteBgm = {
        button: function () { if (!S.on) open(); else setForm(S.form === 'big' || S.form === 'vid' ? 'dot' : S.last || 'big'); },
        redraw: function () { if (S.on) draw(); else markBtn(); },
        isOn: function () { return !!S.on; }
    };
    // 웹앱을 뒤로 보냈다 돌아오면 이어서 (아이폰은 유튜브를 백그라운드에서 멈춤)
    document.addEventListener('visibilitychange', function () {
        if (!document.hidden && S.on && wasOn && !playing && isF(list[cur])) { if (fId === list[cur].id) fEl.play().catch(function () {}); return; }
        if (!document.hidden && S.on && wasOn && player && ready && !playing) { try { player.playVideo(); } catch (e) {} }
    });
    // 되돌리기 · 다시 (undo.js): 목록만 다시 읽음 (듣던 노래는 안 끊김 · 브금 전용 파일이면 화면 새로고침도 필요 없음)
    window.addEventListener('ghdb-undo', function (e) {
        var ps = (e.detail || {}).paths || [], SH = 'data/bgm-share.json', my = [C.path, SH]; if (!ps.some(function (p) { return my.indexOf(p) >= 0; })) return;
        if (ps.every(function (p) { return p === SH || (!C.diary && (p === C.path || p === 'data/trash.json')); })) e.preventDefault();
        if (S.on || lib.length) load();
    });
    window.addEventListener('bang-trash', function (e) { if (e.detail && e.detail.restored && e.detail.restored.path === C.path && (S.on || lib.length)) load(); });
    var boot = function () { if (S.on) { load(); draw(); } else markBtn(); };
    if (document.readyState === 'complete') boot(); else window.addEventListener('load', boot);
})();
