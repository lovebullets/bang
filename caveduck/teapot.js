/* 티팟(teapotchat.com) 대화방 — 북마클릿 (같은 북마크 · grab.js 가 티팟 주소면 이 파일을 불러옴)
   하는 일: 화면이 이미 들고 있는 이 방의 대화만 읽음 → 하비에르 러브로그(♥ 비밀 카테고리)로 보냄 (받는 쪽 = luvlog/tp.js · 글 모양은 거기서)
   - 케덕 북마클릿(grab.js)과 같은 규칙: 1턴 = 내 말 + 답 한 세트 (맨 위 도입부는 따로 · 턴으로 안 셈) · 북마크 1 = 최근 턴 (기본 10 · +10 더보기) / 2 = 대화 전부 (window.__cvdMode='all') / 3 = 새 턴만 ('new' · 보낸 적 있는 턴이 3턴 연속이면 그 위는 안 읽음 · 보낸 기억 = 이 기기 localStorage cvd_tp_sent 에 턴 지문만)
   - 티팟 서버에 따로 묻지 않음 · 쿠키 · 토큰 · 요청 머리글 · 티팟의 저장소 값은 아예 안 읽음 · 예전 턴은 화면을 위로 올려서 티팟이 스스로 불러오게 함
   - 찾는 법: 턴 줄([data-turn-key])을 그린 목록의 rows [{serverId, index, userText, response[], responseIdx, timeMs, raw.original_response}] = 티팟 지금 모양 (2026.12) → 그게 없으면 어림: 글 상자(aria-busy)를 그린 값에서 그 글이 든 메시지 하나를 찾고 → 같은 모양인 것 전부 (react 가 들고 있는 값 안에서) → 못 찾으면 화면에 보이는 글 그대로
   - 백업할 곳 = MAIN🃏 · MAIN🌼 · OOC ↳ 채팅방 · AU ↳ 채팅방 (고르는 창 = grab.js 의 __cvdPick 그대로 · 목록 cvd_groups_tp · 방마다 고른 곳 cvd_dest_tp {방:{g, at}} · 사이트가 저장 끝에 채팅방 목록 · 옮긴 곳을 돌려줌)
   - '구조 복사' = 모양만 (한글 → 가 · 영문 → a · 숫자 → 0 · 60자까지) · 어디로도 안 보냄 */
(function () {
    'use strict';
    var old = document.getElementById('cvd-grab'); if (old) { if (old._off) old._off(); old.remove(); }
    if (!window.__cvdPick) { alert('북마클릿이 예전 것이에요 · 이 화면을 새로고침하고 다시 눌러 주세요'); return; }
    var MODE = window.__cvdMode === 'all' ? 'all' : window.__cvdMode === 'new' ? 'new' : 'recent', WANT = 10, STOP_RUN = 5, END = false; window.__cvdMode = undefined;
    var SITE = 'https://xn--oi3b.love', PAGE = SITE + '/javier/luvlog/';
    /* ---------- 읽기 ---------- */
    var TXT = /^(content|contents|text|message|body|msg|value|response|output|answer|markdown|raw|rawContent|originalContent)$/i, BAD = /token|cookie|secret|password|auth|email|phone|session|credential/i;
    var plainObj = function (v) { if (!v || typeof v !== 'object' || v.nodeType || v.$$typeof || v === window) return false; try { return !('stateNode' in v && 'return' in v); } catch (e) { return false; } };
    var norm = function (s) { return String(s || '').replace(/[^0-9A-Za-z가-힣]+/g, ''); };
    var fiberOf = function (el) { var k = Object.keys(el).find(function (x) { return /^__react(Fiber|InternalInstance)\$/.test(x); }); return k ? el[k] : null; };
    function boxes() { return [].filter.call(document.querySelectorAll('[aria-busy]'), function (e) { return !e.closest('#cvd-grab') && !(e.parentElement && e.parentElement.closest('[aria-busy]')) && norm(e.textContent).length >= 2; }); }
    // 화면에서 글자만 (html 덩어리 말고 문단) → 이 글이 든 값을 찾는 열쇠
    function snips(el) { var o = []; [].forEach.call(el.querySelectorAll('p,li,em,strong,div'), function (p) { [].forEach.call(p.childNodes, function (n) { if (n.nodeType === 3) { var t = norm(n.nodeValue); if (t.length >= 8) o.push(t.slice(0, 24)); } }); }); if (!o.length) { var a = norm(el.textContent); if (a.length >= 2) o.push(a.slice(0, 24)); } return o.sort(function (a, b) { return b.length - a.length; }).slice(0, 4); }
    function vals(f) {   // 이 조각이 들고 있는 값들 (props · 상태)
        var o = []; if (f.memoizedProps && typeof f.memoizedProps === 'object') o.push(f.memoizedProps);
        for (var h = f.memoizedState, i = 0; h && typeof h === 'object' && i < 40; h = h.next, i++) { if (!('memoizedState' in h)) break; var v = h.memoizedState; if (v && typeof v === 'object') { o.push(v); if (v.current && typeof v.current === 'object') o.push(v.current); } if (!h.next) break; }
        return o;
    }
    function strs(o, path, d, out) {   // [길, 글] · 메시지 하나 안에서만
        out = out || []; Object.keys(o).slice(0, 60).forEach(function (k) { if (BAD.test(k)) return; var v; try { v = o[k]; } catch (e) { return; } if (typeof v === 'string') { if (v) out.push([path.concat(k), v]); } else if (d < 3 && plainObj(v)) strs(v, path.concat(Array.isArray(o) ? '*' : k), d + 1, out); }); return out;
    }
    var at = function (o, p) { for (var i = 0; i < p.length && o != null; i++) { if (p[i] === '*') { if (!Array.isArray(o)) return; var r = p.slice(i + 1); return o.map(function (x) { return at(x, r); }).filter(function (x) { return typeof x === 'string'; }).join('\n\n'); } o = o[p[i]]; } return o; };
    var idOf = function (o) { var k = ['id', '_id', 'messageId', 'message_id', 'msgId', 'uid', 'uuid', 'key'].find(function (k) { return typeof o[k] === 'string' && o[k] || typeof o[k] === 'number'; }); return k ? String(o[k]) : ''; };
    var W = { me: /^(user|human|me|player|persona|sender_user|customer)$/i, ai: /^(assistant|ai|bot|model|char|character|npc|agent)$/i, sys: /^(system|notice|tool)$/i };
    function roleOf(o) {
        var ks = ['role', 'senderType', 'sender_type', 'authorType', 'author_type', 'sender', 'author', 'from', 'speaker', 'type', 'messageType', 'kind'], i, v;
        for (i = 0; i < ks.length; i++) { v = o[ks[i]]; if (v && typeof v === 'object') v = v.role || v.type || v.kind; if (typeof v === 'string') { if (W.me.test(v)) return 'me'; if (W.ai.test(v)) return 'ai'; if (W.sys.test(v)) return 'sys'; } }
        var y = ['isUser', 'is_user', 'fromUser', 'isMine', 'isMe', 'mine'], n = ['isAI', 'isAi', 'isBot', 'isCharacter', 'isAssistant'];
        for (i = 0; i < y.length; i++) if (typeof o[y[i]] === 'boolean') return o[y[i]] ? 'me' : 'ai';
        for (i = 0; i < n.length; i++) if (typeof o[n[i]] === 'boolean') return o[n[i]] ? 'ai' : 'me';
        return '';
    }
    function timeOf(o) {
        var ks = ['createdAt', 'created_at', 'createTime', 'timestamp', 'sentAt', 'sent_at', 'createdDate', 'time', 'date', 'updatedAt', 'updated_at'];
        for (var i = 0; i < ks.length; i++) { var v = o[ks[i]], n = 0; if (v == null || v === '') continue; if (typeof v === 'object') { if (v instanceof Date) n = +v; else if (typeof v.toMillis === 'function') try { n = v.toMillis(); } catch (e) {} else n = (v.seconds || v._seconds || 0) * 1000; } else if (typeof v === 'number' || /^\d{10,16}$/.test(v)) { n = +v; if (n < 1e11) n *= 1000; if (n > 1e14) n /= 1000; } else { var s = String(v); if (/^\d{4}-\d\d-\d\dT[\d:.]+$/.test(s)) s += 'Z'; n = Date.parse(s); } if (n > 1.5e12 && n < 4e12) return new Date(n).toISOString(); }
        return '';
    }
    var roomKey = function (o) { return ['chatId', 'chat_id', 'roomId', 'room_id', 'conversationId', 'conversation_id', 'chatRoomId', 'threadId', 'thread_id'].find(function (k) { return typeof o[k] === 'string' || typeof o[k] === 'number'; }); };
    // 글 상자 하나 → 그 글이 든 메시지 값과 글이 있는 길
    function anchor(el) {
        var sn = snips(el), f = fiberOf(el), best = null; if (!f || !sn.length) return null;
        for (var i = 0; f && i < 60; i++, f = f.return) {
            var vs = vals(f);
            for (var j = 0; j < vs.length; j++) {
                var c = []; if (plainObj(vs[j]) && !Array.isArray(vs[j])) { c.push(vs[j]); Object.keys(vs[j]).slice(0, 60).forEach(function (k) { if (k === 'node' || k === 'children' || BAD.test(k)) return; var v; try { v = vs[j][k]; } catch (e) { return; } if (plainObj(v) && !Array.isArray(v)) c.push(v); }); }
                for (var q = 0; q < c.length; q++) {
                    if (c[q].tagName && c[q].properties) continue;
                    var hit = strs(c[q], [], 0).filter(function (x) { var t = norm(x[1]); return sn.some(function (s) { return t.indexOf(s) >= 0; }); }); if (!hit.length) continue;
                    hit.sort(function (a, b) { return TXT.test(b[0][b[0].length - 1]) - TXT.test(a[0][a[0].length - 1]) || a[0].length - b[0].length || b[1].length - a[1].length; });
                    var sc = (idOf(c[q]) ? 4 : 0) + (roleOf(c[q]) ? 3 : 0) + (timeOf(c[q]) ? 3 : 0) + (q ? 1 : 0); if (!best || sc > best.sc) best = { o: c[q], path: hit[0][0], sc: sc };
                }
            }
            if (best && best.sc >= 10) break;
        }
        return best;
    }
    // react 가 들고 있는 값 전부 훑기 (한 번 본 값은 다시 안 봄 · 너무 크면 멈춤)
    function walk(fn) {
        var seen = new WeakSet(), left = 600000, roots = [];
        [].forEach.call(document.querySelectorAll('body, body > *, #__next, #root'), function (e) { var k = Object.keys(e).find(function (x) { return /^__reactContainer\$/.test(x); }); if (k) roots.push(e[k]); var f = fiberOf(e); if (f) { while (f.return) f = f.return; roots.push(f); } }); { var dk = Object.keys(document).find(function (x) { return /^__reactContainer\$/.test(x); }); if (dk) roots.push(document[dk]); boxes().slice(0, 1).forEach(function (e) { var f = fiberOf(e); if (f) { while (f.return) f = f.return; roots.push(f); } }); }
        function look(v, d) {
            if (left-- < 0 || d > 9 || !v || typeof v !== 'object' || v.nodeType || v.$$typeof || v === window || seen.has(v)) return; seen.add(v); if ('stateNode' in v && 'return' in v) return;
            if (typeof v.getQueryCache === 'function') { try { v.getQueryCache().getAll().forEach(function (q) { look(q.state && q.state.data, d + 1); }); } catch (e) {} return; }
            if (typeof v.getState === 'function') { try { look(v.getState(), d + 1); } catch (e) {} }
            if (v instanceof Map) { v.forEach(function (x) { look(x, d + 1); }); return; }
            if (Array.isArray(v)) { for (var i = 0; i < v.length && i < 20000; i++) look(v[i], d + 1); return; }
            if (v.tagName && v.properties) return; fn(v);
            var ks; try { ks = Object.keys(v); } catch (e) { return; } for (var j = 0; j < ks.length && j < 200; j++) { if (BAD.test(ks[j]) || ks[j] === '_owner') continue; var x; try { x = v[ks[j]]; } catch (e) { continue; } if (x && typeof x === 'object') look(x, d + 1); }
        }
        var fs = new WeakSet(), st = roots.slice(), n = 0; while (st.length && n++ < 200000) { var f = st.pop(); if (!f || fs.has(f)) continue; fs.add(f); vals(f).forEach(function (v) { look(v, 0); }); if (f.child) st.push(f.child); if (f.sibling) st.push(f.sibling); if (f.current && f.current !== f) st.push(f.current); }
    }
    var hash = function (s) { var h = 5381, g = 52711; for (var i = 0; i < s.length; i++) { var c = s.charCodeAt(i); h = (h * 33 ^ c) >>> 0; g = (g * 31 + c) >>> 0; } return h.toString(36) + g.toString(36); };
    var MS = new Map(), KWS = {}, SEQ = 0, ROOM = (location.pathname.match(/\/chat(?:s|room)?\/([^/?#]+)/) || [])[1] || location.pathname;
    function add(o, path, role) {
        if (o.isDeleted === true || o.deleted === true || o.deletedAt) return 0; var t = at(o, path); if (typeof t !== 'string' || !t.trim()) return 0; var r = role || roleOf(o); if (r === 'sys') return 0;
        var i = (idOf(o) || 'h' + hash(t)) + (role === 'me' ? '-q' : ''), was = MS.get(i), num = ['order', 'index', 'seq', 'turn', 'sequence', 'number'].map(function (k) { return o[k]; }).find(function (x) { return typeof x === 'number'; });
        if (was && was.t === t && was.at) return 0; MS.set(i, { i: i, r: r, t: t, at: timeOf(o) || (was && was.at) || '', n: num == null ? null : num, q: was ? was.q : SEQ++ }); return was ? 0 : 1;
    }
    /* 티팟 지금 모양: 목록 하나가 chatId · rows 를 들고 있음 (보이는 것만 그리고 멀어진 턴은 비우니까 올리면서 모음) */
    function listProps() {
        var el = document.querySelector('[data-turn-key]') || document.querySelector('[data-message-id]'), f = el && fiberOf(el);
        for (var i = 0; f && i < 80; i++, f = f.return) { var p = f.memoizedProps; if (p && Array.isArray(p.rows) && (p.chatId || p.onStartReached)) return p; } return null;
    }
    var IMG = /\{\{\s*img\s*::\s*([^{}]+?)\s*\}\}/gi, imgsOf = function (t) { return (String(t).match(IMG) || []).map(function (x) { return x.replace(/^\{\{\s*img\s*::\s*|\s*\}\}$/gi, ''); }); };
    function put(i, r, t, ms, n) { if (typeof t !== 'string' || !t.trim()) return 0; var was = MS.get(i); MS.set(i, { i: i, r: r, t: t, at: ms ? new Date(ms).toISOString() : '', n: n, q: was ? was.q : SEQ++ }); return was ? 0 : 1; }
    function rows(p) {
        var add = 0; p.rows.forEach(function (o) {
            if (!o || typeof o !== 'object') return; var raw = o.raw || {}, id = o.serverId || raw.id || o.clientKey, k = +o.responseIdx || 0, n = +o.index || 0, ms = +o.timeMs || Date.parse(timeOf(raw) || timeOf({ time: raw.time_created })) || 0; if (!id || raw.is_deleted) return;
            var a = Array.isArray(o.response) ? o.response[k] != null ? o.response[k] : o.response[0] : o.response, org = (raw.original_response || [])[k]; org = org && org.response;
            add += put(id + '-q', 'me', o.userText != null ? o.userText : raw.user_chat, ms, n * 2); if (o.status && /^(pending|loading|streaming|sending|error|failed)$/i.test(o.status)) return; add += put(id, 'ai', a, ms, n * 2 + 1);
            var u = imgsOf(a || ''), w = imgsOf(org || ''); if (u.length && u.length === w.length) u.forEach(function (x, i) { if (/^https:\/\//.test(x) && !/^https?:/.test(w[i])) KWS[w[i].toLowerCase()] = x; });
        }); return add;
    }
    var SIG = null, RAW = [];
    function scan() {
        var lp = listProps(); if (!lp && SIG && SIG.rows) return 0; if (lp) { SIG = { rows: lp.rows.length, keys: Object.keys(lp.rows[0] || {}).join(',') }; return rows(lp); }
        var bs = boxes(), as = bs.map(anchor).filter(function (a) { return a && a.sc >= 4; }), before = MS.size;
        if (as.length) {
            var top = as.sort(function (a, b) { return b.sc - a.sc; })[0], rk = roomKey(top.o), rv = rk && top.o[rk], has = ['id', '_id', 'messageId', 'message_id', 'msgId', 'uid', 'uuid', 'key'].find(function (k) { return top.o[k] != null; }), rl = roleOf(top.o);
            SIG = { path: top.path.join('.'), room: rk || '', id: has || '', role: rl, keys: Object.keys(top.o).slice(0, 40).join(',') }; RAW = as.map(function (a) { return a.o; });
            var ask = Object.keys(top.o).find(function (k) { return /^(user|input|prompt|question|human)(Message|Input|Text|Content|Prompt)?$/i.test(k) && k !== top.path[0] && (typeof top.o[k] === 'string' || top.o[k] && typeof top.o[k].content === 'string'); });
            var take = function (o) {
                if (has && o[has] == null) return; if (rk && o[rk] !== rv) return; if (rl && !roleOf(o)) return; if (typeof at(o, top.path) !== 'string') return;
                if (!rk && !timeOf(o) !== !timeOf(top.o)) return; if (ask) add(o, typeof o[ask] === 'string' ? [ask] : [ask, 'content'], 'me'); add(o, top.path, ask && !roleOf(o) ? 'ai' : '');
            };
            as.forEach(function (a) { if (a.path.join('.') === SIG.path) take(a.o); else add(a.o, a.path); }); walk(take);
        }
        // 글 상자 안 그림 ↔ {{img::키워드}} 짝 (그림 주소만)
        bs.forEach(function (el) { var a = anchor(el); if (!a) return; var t = at(a.o, a.path) || '', ks = (t.match(/\{\{\s*img\s*::\s*[^{}]+?\s*\}\}/gi) || []).map(function (x) { return x.replace(/^\{\{\s*img\s*::\s*|\s*\}\}$/gi, '').toLowerCase(); }), im = [].map.call(el.querySelectorAll('img'), function (x) { return x.currentSrc || x.src; }).filter(function (x) { return /^https:/.test(x); }), other = (t.match(/<img\b|!\[[^\]]*\]\(/gi) || []).length; if (ks.length && im.length === ks.length + other && !other) ks.forEach(function (k, i) { KWS[k] = im[i]; }); });
        // 값에서 못 찾으면: 화면에 보이는 글 그대로 (html)
        if (!MS.size && bs.length) bs.forEach(function (el) { var h = el.innerHTML.replace(/<!--[\s\S]*?-->/g, '').replace(/\sclass="[^"]*"/g, ''), i = 'd' + hash(norm(el.textContent)); if (!MS.has(i)) MS.set(i, { i: i, r: '', t: h, h: 1, at: '', n: null, q: SEQ++ }); });
        return MS.size - before;
    }
    function list() { return Array.from(MS.values()).sort(function (a, b) { return a.at && b.at && a.at !== b.at ? (a.at < b.at ? -1 : 1) : a.n != null && b.n != null && a.n !== b.n ? a.n - b.n : (/-q$/.test(b.i) && b.i === a.i + '-q') ? 1 : (/-q$/.test(a.i) && a.i === b.i + '-q') ? -1 : a.q - b.q; }); }
    /* 도입부: 맨 위까지 올라갔을 때 첫 턴보다 위에 있는 긴 글 (목록 밖에 따로 그려지는 것) · 원문 값이 있으면 원문으로 */
    function intro() {
        var ts = [].slice.call(document.querySelectorAll('[data-turn-key]')), sc = scroller(); if (!ts.length || !sc || !listProps()) return;
        var top = Math.min.apply(null, ts.map(function (e) { return e.getBoundingClientRect().top; })), first = turns()[0], out = [], fb = [], tw = document.createTreeWalker(sc, 4), n;
        while ((n = tw.nextNode())) {
            var e = n.parentElement, w = norm(n.nodeValue); if (!e || w.length < 8 || e.closest('[data-turn-key],#cvd-grab,nav,button,a,textarea,script,style') || !e.getClientRects().length || e.getBoundingClientRect().bottom > top + 2) continue;
            var sn = w.slice(0, 24); if (out.some(function (t) { return t.k.indexOf(sn) >= 0; })) continue; var best = '';
            for (var o = e; o && o !== sc && !fiberOf(o);) o = o.parentElement; for (var f = o && fiberOf(o), i = 0; f && i < 40; i++, f = f.return) { if (f.stateNode && f.stateNode.nodeType === 1 && f.stateNode.querySelector('[data-turn-key]')) break; var p = f.memoizedProps; if (p && typeof p === 'object') strs(p, [], 0).forEach(function (x) { if (x[1].length > best.length && x[0].indexOf('node') < 0 && x[0].indexOf('children') < 0 && norm(x[1]).indexOf(sn) >= 0) best = x[1]; }); }
            if (!best) { if (!fb.length || !fb[0].contains(e)) { var box = e; while (box.parentElement && box.parentElement !== sc && !box.parentElement.querySelector('[data-turn-key]') && norm(box.textContent).length < 40) box = box.parentElement; if (norm(box.textContent).length >= 40) fb.unshift(box); } continue; }   // 원문을 못 찾은 글 = 원문이 하나도 없을 때만 화면 글자로
            if (norm(best).length >= 40) out.push({ t: best.trim(), k: norm(best) + '|' + norm(new DOMParser().parseFromString(best, 'text/html').body.textContent) });   // k = 원문 + 화면 글자 (같은 글을 두 번 안 넣게)
        }
        if (!out.length) out = fb.reverse().map(function (b) { return { t: b.innerText.trim() }; });
        if (out.length && first) put('intro', 'ai', out.map(function (x) { return x.t; }).join('\n\n'), first.ms[0].at ? Date.parse(first.ms[0].at) - 1 : 0, -1);
    }
    /* 턴 = 내 말 + 답 한 세트 (옛날 → 최근) · 보낸 기억 = 턴 지문 (받는 쪽 tp.js 와 같은 지문) */
    var base = function (i) { return i.replace(/-q$/, ''); }, key = function (i) { return hash(base(i)).slice(0, 9); };
    function turns() { var o = [], m = {}; list().forEach(function (x) { var b = base(x.i); if (!m[b]) o.push(m[b] = { i: b, k: key(b), ms: [] }); m[b].ms.push(x); }); if (o.length && (o[0].i === 'intro' || END && SIG && SIG.rows && !o[0].ms.some(function (x) { return /-q$/.test(x.i); }))) o[0].g = 1; return o; }   // g = 도입부 (턴으로 안 셈)
    var cnt = function (t) { return t.filter(function (x) { return !x.g; }).length; };
    var LS = 'cvd_tp_sent', LP = 'cvd_tp_pend', mem = function (k) { try { return JSON.parse(localStorage.getItem(k || LS)) || {}; } catch (e) { return {}; } }, SENT = new Set(mem()[ROOM] || []);
    /* 넘겼지만 '저장됐어요' 답을 못 받은 턴 (티팟이 새로고침되면 답을 못 들음): 보낸 걸로 치지는 않고 다시 같이 보냄(러브로그가 중복은 뺌) · 어디까지 읽을지만 이걸로 앎 */
    var PEND = new Set(mem(LP)[ROOM] || []); function pend(ks) { ks.forEach(function (k) { PEND.add(k); }); var m = mem(LP); if (ks.length) m[ROOM] = Array.from(PEND); else { PEND.clear(); delete m[ROOM]; } try { localStorage.setItem(LP, JSON.stringify(m)); } catch (e) {} }
    function remember(ks) { ks.forEach(function (k) { SENT.add(k); }); var m = mem(); m[ROOM] = Array.from(SENT); try { localStorage.setItem(LS, JSON.stringify(m)); } catch (e) {} }
    function fresh() {   // 새 턴만: 최근부터 보다가 보낸 턴이 5턴 연속이면 거기서 멈춤
        var t = turns(), run = 0, out = [], stop = false; for (var i = t.length - 1; i >= 0 && !stop; i--) { if (t[i].g) { if (!SENT.has(t[i].k)) out.unshift(t[i]); } else if (SENT.has(t[i].k)) { if (++run >= STOP_RUN) stop = true; } else { run = 0; out.unshift(t[i]); } } return { t: out, stop: stop, all: cnt(t) };
    }
    function pickT() { return MODE === 'all' ? turns() : MODE === 'new' ? fresh().t : (function (t) { return cnt(t) > WANT ? t.slice(-WANT) : t; })(turns()); }
    function seenP() { var h = new Set(turns().map(function (x) { return x.k; })); return Array.from(PEND).every(function (k) { return h.has(k); }); }
    var enough = function () { if (MODE === 'all') return false; if (MODE === 'new') { var f = fresh(); return f.stop || !SENT.size && PEND.size > 0 && seenP(); } return cnt(turns()) > WANT; };
    /* 예전 턴: 위로 올리면 티팟이 불러옴 → 더 안 늘 때까지 */
    function scroller() { var lp = listProps(); if (lp && lp.customScrollParent && lp.customScrollParent.scrollHeight) return lp.customScrollParent; var e = boxes()[0]; while (e && e !== document.body) { var s = getComputedStyle(e); if (/auto|scroll/.test(s.overflowY) && e.scrollHeight > e.clientHeight + 40) return e; e = e.parentElement; } return document.scrollingElement; }
    /* 지금 모양: 새 턴이 보이는 순간 바로 다음 것 (30ms 마다 봄) · 부르기 = 맨 위로 올리기 + 티팟의 onStartReached · 첫 턴까지 왔으면 오래 안 기다림 */
    var STOP = false, STUCK = false, TOT = 0, sig = function (p) { var o = p && p.rows[0]; return o ? (o.clientKey || o.serverId || o.index) + '|' + p.rows.length : ''; };
    var ends = function (p) { return p.rows.reduce(function (a, o) { return o && typeof o.index === 'number' ? [Math.min(a[0], o.index), Math.max(a[1], o.index)] : a; }, [Infinity, 0]); };
    // 돌려줌: true = 맨 위까지 옴 · false = 그만 눌렀거나 충분함 · 'stuck' = 첫 턴이 아닌데 오래 답이 없음 (끝이라고 안 함)
    var LOW = Infinity, SLOW = false, listWait = async function () { for (var i = 0, p; i < 100 && !STOP; i++) { if ((p = listProps()) && p.rows.length) return p; await wait(50); } return null; };   // 올리는 동안 목록이 잠깐 비는 것도 기다림
    async function fast(tell, enough, up) {
        for (var quiet = 0, lp; !STOP && !enough();) {
            if (!(lp = await listWait())) return STOP ? false : 'stuck';
            var was = sig(lp), e = ends(lp), t0 = Date.now(), got = false, plan = [[0, up], [180, 0], [800, up], [980, 0], [1900, up], [2100, 0], [3300, up], [3500, 0]], lim = e[0] <= 1 ? 700 : [1500, 2500, 4000, 5000, 6000, 6000][quiet]; TOT = Math.max(TOT, e[1]); LOW = Math.min(LOW, e[0]);
            while (!STOP && !got && Date.now() - t0 < lim) {
                while (plan.length && Date.now() - t0 >= plan[0][0]) { var f = plan.shift()[1]; if (f) f(quiet); else { var q = listProps(); if (q && typeof q.onStartReached === 'function') try { q.onStartReached(0); } catch (x) {} } }
                await wait(30); lp = listProps(); got = !!lp && !!sig(lp) && sig(lp) !== was;
            }
            if (scan() || got && ends(lp)[0] < e[0]) { quiet = 0; SLOW = false; } else if (!STOP) {
                if (e[0] <= 1 && Date.now() - t0 >= 700) return true;
                if (quiet === 2 && !isFinite(e[0])) return true;   // 턴 번호가 없는 모양
                if (quiet >= 1) { try { intro(); } catch (x) {} if (MS.has('intro')) return true; SLOW = true; }
                if (++quiet > 5) { SLOW = false; return 'stuck'; }
            }
            tell();
        }
        return false;
    }
    async function older(tell, enough, stay) {
        STOP = STUCK = SLOW = false; var quiet = 0, sc = scroller(), rev = sc && getComputedStyle(sc).flexDirection === 'column-reverse', home = sc ? sc.scrollTop : 0;
        if (listProps()) { var res = await fast(tell, enough, function (again) { var s = scroller(); if (!s) return; var d = again ? 600 : 60; s.scrollTop = rev ? d - s.scrollHeight : d; setTimeout(function () { s.scrollTop = rev ? -s.scrollHeight : 0; try { s.dispatchEvent(new Event('scroll', { bubbles: true })); } catch (x) {} }, again ? 200 : 40); }); STUCK = res === 'stuck'; quiet = res === true ? 6 : 0; }
        else while (!STOP && quiet < 6 && !enough()) { sc = scroller(); if (!sc) break; var h = sc.scrollHeight; sc.scrollTop = rev ? 60 - sc.scrollHeight : 60; await wait(60); sc.scrollTop = rev ? -sc.scrollHeight : 0; try { sc.dispatchEvent(new Event('scroll', { bubbles: true })); } catch (e) {} await wait(850); var n = scan(), lp = listProps(); if (!n && quiet && quiet % 2 && lp && typeof lp.onStartReached === 'function') { try { lp.onStartReached(0); } catch (e) {} await wait(900); n = scan(); } quiet = n > 0 || Math.abs(sc.scrollHeight - h) > 40 ? 0 : quiet + 1; tell(); }
        if (quiet >= 6) { END = true; try { intro(); } catch (e) { console.warn('[tp]', e); } } if ((stay || STUCK) && !END) return;
        var end = listProps(); if (end && end.hasNewer && typeof end.onGoLatest === 'function') { try { end.onGoLatest(); return; } catch (e) {} }
        if (sc) sc.scrollTop = rev ? 0 : home || sc.scrollHeight;
    }
    var wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
    /* ---------- 구조 복사 (모양만) ---------- */
    var mask = function (s, n) { s = String(s); var t = s.slice(0, n || 60).replace(/[가-힣ㄱ-ㅎㅏ-ㅣ]/g, '가').replace(/[A-Z]/g, 'A').replace(/[a-z]/g, 'a').replace(/[0-9]/g, '0').replace(/[^\x00-\x7f가…「」『』“”‘’·—–]/g, '□'); return t + (s.length > (n || 60) ? '…(' + s.length + '자)' : ''); };
    var idish = function (p) { return p.split('/').map(function (x) { return /\d|[A-Z].*[a-z].*[A-Z]|^.{24,}$/.test(x) ? ':id(' + x.length + ')' : x; }).join('/'); };
    // 값의 모양만 (키 이름은 그대로 · 글은 가림)
    function shape(v, d, seen) {
        if (v == null || typeof v === 'boolean') return v;
        if (typeof v === 'number') return '숫자(' + String(v).length + '자리)';
        if (typeof v === 'string') return /^(user|assistant|model|system|bot|ai|char|character|human|narrator|text|image|message)$/i.test(v) ? v : mask(v);   // 누구 말인지 표시만 그대로
        if (typeof v === 'function') return 'fn';
        if (typeof v !== 'object') return typeof v;
        if (v instanceof Date) return 'Date';
        if (v.nodeType || v.$$typeof || v.stateNode) return '(화면 조각)';
        if (seen.indexOf(v) >= 0) return '(위와 같음)';
        if (d > 5) return '…';
        seen = seen.concat([v]);
        if (Array.isArray(v)) return v.length ? [shape(v[0], d + 1, seen)].concat(v.length > 1 ? [shape(v[v.length - 1], d + 1, seen), '…(' + v.length + '개)'] : []) : [];
        var o = {}, ks = Object.keys(v).slice(0, 40); ks.forEach(function (k) { if (/token|cookie|secret|password|auth|email|phone/i.test(k)) { o[k] = '(안 봄)'; return; } try { o[k.length > 30 || /\d{4,}/.test(k) ? mask(k, 12) : k] = shape(v[k], d + 1, seen); } catch (e) {} }); return o;
    }
    function hasText(v, d) { if (typeof v === 'string') return v.length >= 40; if (!v || typeof v !== 'object' || v.nodeType || v.$$typeof || d > 3) return false; return Object.keys(v).slice(0, 40).some(function (k) { try { return hasText(v[k], d + 1); } catch (e) { return false; } }); }
    function tag(el) { var c = String(el.getAttribute && el.getAttribute('class') || '').split(/\s+/).slice(0, 4).join('.'), at = [].filter.call(el.attributes || [], function (a) { return /^(role|data-|aria-label$|id$)/.test(a.name); }).slice(0, 5).map(function (a) { return a.name + '=' + mask(a.value, 20); }).join(' '); return el.tagName.toLowerCase() + (c ? '.' + c : '') + (at ? ' [' + at + ']' : ''); }
    function tree(el, d) { var kids = [].slice.call(el.children, 0, 6), own = [].filter.call(el.childNodes, function (n) { return n.nodeType === 3 && n.nodeValue.trim(); }).map(function (n) { return mask(n.nodeValue.trim(), 40); }).join(' | '); var o = tag(el) + (own ? ' "' + own + '"' : ''); return d > 5 || !kids.length ? o : [o].concat(kids.map(function (k) { return tree(k, d + 1); }), el.children.length > 6 ? ['…(' + el.children.length + '개)'] : []); }
    // 글이 제일 많은 '줄줄이 있는' 상자 = 대화 목록
    function lists() {
        return [].map.call(document.querySelectorAll('main *, body *'), function (el) { return el; }).filter(function (el) { return el.children.length >= 2 && el.id !== 'cvd-grab'; }).map(function (el) {
            var ls = [].map.call(el.children, function (k) { return (k.textContent || '').length; }).filter(function (n) { return n >= 30; }); return [el, ls.length, ls.reduce(function (a, b) { return a + Math.min(b, 2000); }, 0)];
        }).filter(function (x) { return x[1] >= 2; }).sort(function (a, b) { return b[1] * b[2] - a[1] * a[2]; }).slice(0, 2).map(function (x) { return x[0]; });
    }
    function react(el) {   // 이 글 조각을 그린 값들 (위로 12단계 · 긴 글이 든 것만)
        var k = Object.keys(el).find(function (x) { return /^__reactFiber\$|^__reactInternalInstance\$/.test(x); }), f = k && el[k], out = [];
        for (var i = 0; f && i < 14 && out.length < 4; i++, f = f.return) { var p = f.memoizedProps; if (!p || typeof p !== 'object') continue; var o = {}; Object.keys(p).forEach(function (n) { if (n !== 'children' && hasText(p[n], 0)) o[n] = shape(p[n], 0, []); }); if (Object.keys(o).length) out.push({ up: i, props: o, others: Object.keys(p).slice(0, 25).join(',') }); }
        return out;
    }
    function probe(F) {
        var seen = {}, req = [];
        (performance.getEntriesByType('resource') || []).forEach(function (e) { if (!/fetch|xmlhttprequest/.test(e.initiatorType)) return; try { var u = new URL(e.name), k = u.host + idish(u.pathname) + (u.search ? '?' + Array.from(u.searchParams.keys()).join('&') : ''); if (!seen[k]) { seen[k] = 1; req.push(k); } } catch (er) {} });
        var L = lists();
        return JSON.stringify({ v: 2, site: 'teapot', found: F ? { n: F.ms.length, key: F.sig, sample: F.raw.slice(0, 2).map(function (x) { return shape(x, 1, []); }) } : null, anchors: anchorShapes(), stores: storeShapes(), path: idish(location.pathname), query: Array.from(new URLSearchParams(location.search).keys()), requests: req.slice(0, 40), lists: L.map(function (el) {
            var ks = [].slice.call(el.children), pick = ks.filter(function (k) { return (k.textContent || '').length >= 30; }), some = pick.length > 3 ? [pick[0], pick[pick.length - 2], pick[pick.length - 1]] : pick;
            return { box: tag(el), n: ks.length, scroll: el.scrollHeight > el.clientHeight + 20, rows: some.map(function (r) { var deep = r; for (var i = 0; i < 6 && deep.children.length === 1; i++) deep = deep.children[0]; return { tree: tree(r, 0), react: react(deep).concat(react(r)).slice(0, 4) }; }) };
        }) });
    }
    // 메시지로 보이는 값의 모양 · 화면이 들고 있는 목록들의 모양
    function anchorShapes() { return boxes().slice(-2).map(function (el) { var a = anchor(el), f = fiberOf(el), up = [], i = 0; for (; f && i < 40 && up.length < 14; i++, f = f.return) { var p = f.memoizedProps; if (p && typeof p === 'object') { var ks = Object.keys(p).filter(function (k) { return k !== 'node'; }).slice(0, 18); if (ks.length && typeof f.type !== 'string') up.push(i + ':' + ks.map(function (k) { var v = p[k]; return k + (typeof v === 'string' ? '=s' + v.length : Array.isArray(v) ? '=[' + v.length + ']' : v && typeof v === 'object' && !v.$$typeof ? '={' + Object.keys(v).slice(0, 14).join(' ') + '}' : ''); }).join(',')); } } return { hit: a ? { path: a.path.join('.'), sc: a.sc, o: shape(a.o, 1, []) } : null, up: up }; }); }
    function storeShapes() { var m = {}; walk(function (o) { var ks = Object.keys(o); if (ks.length < 2 || ks.length > 60) return; var big = ks.filter(function (k) { return typeof o[k] === 'string' && o[k].length > 80 && !BAD.test(k) && !/url|image|src|class|style/i.test(k); }); if (!big.length) return; var s = ks.slice(0, 24).join(','); (m[s] = m[s] || { n: 0, long: big.join(','), room: roomKey(o) || '' }).n++; }); return Object.keys(m).sort(function (a, b) { return m[b].n - m[a].n; }).slice(0, 12).map(function (k) { return Object.assign({ keys: k }, m[k]); }); }
    async function copy(t) { try { await navigator.clipboard.writeText(t); return true; } catch (e) {} var a = document.createElement('textarea'); a.value = t; a.style.cssText = 'position:fixed;top:0;left:0;opacity:0'; document.body.appendChild(a); a.select(); a.setSelectionRange(0, t.length); var ok = false; try { ok = document.execCommand('copy'); } catch (e) {} a.remove(); return ok; }

    /* ---------- 백업할 곳 ---------- */
    var PK = window.__cvdPick, LSG = 'cvd_groups_tp', LSD = 'cvd_dest_tp', js = function (k, f) { try { return JSON.parse(localStorage.getItem(k)) || f; } catch (e) { return f; } }, keep = function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
    var SEED = [['main1', 'MAIN🃏'], ['main2', 'MAIN🌼'], ['ooc', 'OOC'], ['au', 'AU']].map(function (x) { return { id: x[0], name: x[1], at: 0, k: x[0] }; }), GROUPS = PK.merge(SEED, js(LSG, [])), DEST = js(LSD, {})[ROOM] || null;   // groups.js SEED_TP 와 같게
    function setGroups(l) { GROUPS = PK.merge(GROUPS, l); keep(LSG, GROUPS); }
    function setDest(g, at) { DEST = g ? { g: g, at: at || Date.now() } : null; var m = js(LSD, {}); if (DEST) m[ROOM] = DEST; else delete m[ROOM]; keep(LSD, m); }
    function destG() { var g = DEST && GROUPS.find(function (x) { return x.id === DEST.g; }); return g && !g.del ? g : null; }
    function destRow() { var g = destG(), k = g && g.k && g.k !== g.id && GROUPS.find(function (x) { return x.id === g.k; }); $('ds').innerHTML = '<span>백업할 곳</span><b>' + (g ? (k ? esc(k.name) + ' › ' : '') + esc(g.name) : '고르기') + '</b>' + PK.icons.down; }

    /* ---------- 창 ---------- */
    var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
    var host = document.createElement('div'); host.id = 'cvd-grab'; host.style.cssText = 'position:fixed;top:10px;right:10px;z-index:2147483647;';
    var root = host.attachShadow({ mode: 'open' }), $ = function (i) { return root.getElementById(i); };
    root.innerHTML = '<style>:host{all:initial}*{box-sizing:border-box;font-family:Pretendard,-apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo",sans-serif;letter-spacing:-.01em}button{appearance:none;border:0;background:none;color:inherit;padding:0;margin:0;cursor:pointer;font-size:13px;-webkit-tap-highlight-color:transparent}' +
        '.p{width:min(300px,calc(100vw - 20px));background:#fff;color:#111;border-radius:22px;box-shadow:0 0 0 1px rgba(0,0,0,.06),0 6px 20px rgba(0,0,0,.10);padding:14px;font-size:13px;line-height:1.5;animation:in .26s cubic-bezier(.23,1,.32,1)}@keyframes in{from{opacity:.4;transform:scale(.94)}}' +
        '.h{display:flex;align-items:center;margin:-14px -14px 0;padding:14px 14px 6px;cursor:grab}.h:active{cursor:grabbing}.h b{flex:1;font-size:14px}.r{width:26px;height:26px;color:#8a8a8e;font-size:15px}.s{margin:0 2px 10px;color:#8a8a8e;font-size:12px;word-break:keep-all}' +
        '.v{border-radius:14px;background:#f6f6f8;padding:4px 12px;margin-bottom:10px}.v div{display:flex;gap:8px;padding:6px 0;font-size:12px}.v div+div{border-top:1px solid #ececef}.v i{flex:none;width:38px;font-style:normal;color:#8a8a8e;white-space:nowrap}.v span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
        '.h small{font-size:11.5px;font-weight:400;color:#8a8a8e;margin-left:3px}.n{display:flex;align-items:center;gap:6px;padding:0 4px 10px;font-size:12px;color:#8a8a8e}.n span:first-child{flex:1}.n button{padding:5px 10px;border-radius:99px;background:#f2f2f5;color:#333;font-size:11.5px}' +
        '.o{display:flex;justify-content:space-between;padding:2px 4px 10px;font-size:12px;color:#8a8a8e}.o b{color:#111;font-weight:600}.m,.g{display:block;width:100%;border-radius:999px;padding:11px;font-size:13px;font-weight:600}.m{background:#111;color:#fff}.g{background:#f2f2f5;color:#333;margin-bottom:7px}.m:active,.g:active{transform:scale(.98)}.m:disabled,.g:disabled{opacity:.4}.l{display:flex;justify-content:center;gap:16px;margin-top:9px;color:#a0a0a5}.l button{font-size:11.5px;padding:3px}' +
        '.b{height:3px;border-radius:3px;background:#ececef;overflow:hidden;margin:0 2px 10px}.b i{display:block;height:100%;width:0;background:#111;transition:width .3s}[hidden]{display:none!important}' +
        '.ds{display:flex;align-items:center;width:100%;gap:8px;padding:10px 12px;margin:0 0 10px;border-radius:12px;background:#f2f2f5;font-size:12.5px;text-align:left}.ds:active{transform:scale(.98)}.ds span{color:#8a8a8e}.ds b{flex:1;text-align:right;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}svg{fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}.ds svg{width:14px;height:14px;color:#8a8a8e;flex:none}input[type=text]{border:0;border-radius:10px;background:rgba(127,127,127,.12);color:#111;outline:none}.pk{letter-spacing:-.01em}.r svg{width:14px;height:14px}' + PK.css + '</style>' +
        '<div class="p"><div class="h"><b>티팟 백업 <small>' + { recent: '최근 턴', all: '대화 전부', 'new': '새 턴만' }[MODE] + '</small></b><button class="r" data-a="x" aria-label="닫기">✕</button></div><div class="s" id="t"></div><div class="v" id="v" hidden></div><div class="n" id="n" hidden></div><div class="b" id="b" hidden><i></i></div><button class="ds" id="ds" data-a="dest" hidden></button><button class="g" data-a="old" hidden>그만 불러오기</button><button class="m" data-a="go" hidden>보내기</button><button class="g" data-a="cx" hidden style="margin:0">취소</button><div class="l"><button data-a="sw" hidden>나 ↔ 상대 바꾸기</button><button data-a="ct" hidden>글 복사</button><button data-a="cp">구조 복사</button></div></div><div id="pk" class="pk" hidden style="display:none"></div>';
    document.body.appendChild(host); if (window.__cvdDrag) window.__cvdDrag(host, [root.querySelector('.h')]); destRow();   // 끌어서 옮기기 = grab.js DRAG 공통
    var openPick = PK({ box: $('pk'), I: PK.icons, name: '러브로그', flat: ['main1', 'main2'], deep: 1, sub: '채팅방', groups: function () { return GROUPS; }, set: setGroups, cur: function () { var g = destG(); return g ? g.id : null; }, draw: destRow,
        gone: function (v) { if (DEST && DEST.g === v) setDest(''); destRow(); }, go: function (v, then) { setDest(v); destRow(); if (then) then(); } }).open;
    var T = $('t'), B = function (a) { return root.querySelector('[data-a=' + a + ']'); }, busy = false, SWAP = false, say = function (h) { T.innerHTML = h; };
    var rOf = function (m) { return SWAP && m.r ? (m.r === 'me' ? 'ai' : 'me') : m.r; }, day = function (s) { if (!s) return ''; var d = new Date(s); return (d.getMonth() + 1) + '월 ' + d.getDate() + '일'; };
    var plain = function (s) { return String(s).replace(/<style[\s\S]*?<\/style>/gi, '').replace(/<[^>]+>/g, ' ').replace(/\{\{[^{}]*\}\}|[*#_]/g, '').replace(/\s+/g, ' ').trim(); };
    function draw(msg) {
        var t = pickT(), n = cnt(t), g = t.length > n, l = t.length ? t[0].ms.concat(t.length > 1 ? t[t.length - 1].ms : []) : [], dom = l.length && l[0].h, a = l[0], z = l[l.length - 1], f = MODE === 'new' ? fresh() : null;
        var how = STUCK ? '티팟이 여기서 더 안 불러와요 · 이어서 불러오기를 누르면 이 위부터 다시 해요' : MODE === 'recent' ? '최근 ' + n + '턴' : MODE === 'all' ? (END ? '대화 전부' : STOP ? '여기까지만 불러왔어요' : '지금까지 불러온 만큼') : f.stop ? '새 턴만 · 보낸 데서 멈췄어요' : END ? '새 턴만 · 처음까지 봤어요' : PEND.size && !SENT.size && seenP() ? '새 턴 + 지난번에 넘긴 턴 · 이미 저장된 건 러브로그에서 빠져요' : '새 턴만 · 아직 처음까지 못 갔어요 · 최근 ' + f.all + '턴까지 봤어요';
        say(msg || (t.length ? '<b style="color:#111">' + (g ? '도입부' + (n ? ' + ' : '') : '') + (n ? n + '턴' : '') + '</b>' + (a.at ? ' · ' + day(a.at) + (day(a.at) === day(z.at) ? '' : ' ~ ' + day(z.at)) : '') + '<br>' + (dom ? '화면에 보이는 글만 읽혔어요 · 보내기 전에 구조 복사도 Claude 한테 주세요' : how) : MS.size ? '보낼 새 턴이 없어요 · 이미 다 보냈어요' : '대화 글을 못 찾았어요. 대화방을 연 채로 구조 복사를 눌러서 Claude 한테 붙여넣어 주세요.'));
        $('v').hidden = !t.length; if (t.length) $('v').innerHTML = [a].concat(l.length > 1 ? [z] : []).map(function (m) { return '<div><i>' + (g && t[0].ms[0] === m ? '도입부' : { me: '나', ai: '상대' }[rOf(m)] || '?') + '</i><span>' + esc(plain(m.t).slice(0, 80) || '(그림 · 상태창)') + '</span></div>'; }).join('');
        $('n').hidden = MODE !== 'recent' || !n; $('n').innerHTML = '<span>최근 ' + n + '턴</span>' + (n > 10 ? '<button data-a="less">−10</button>' : '') + (STUCK ? '<button data-a="old">이어서</button>' : END && n <= WANT ? '<span>여기가 처음이에요</span>' : '<button data-a="more">+10 더보기</button>');
        B('old').hidden = MODE === 'recent' ? !RUN : !MS.size || !RUN && (END || f && f.stop); B('go').hidden = $('ds').hidden = !t.length; B('sw').hidden = !n || !l.some(function (m) { return m.r; }); B('ct').hidden = !t.length; if (t.length && !RUN) prep();
    }
    var RUN = false; async function load() {   // 모드가 필요한 만큼 위로
        if (RUN || END || enough()) return draw(); RUN = true; B('old').textContent = '그만 불러오기'; B('go').disabled = true; var tell = function () { draw('위로 올리며 불러오는 중… <b style="color:#111">' + cnt(turns()) + '턴</b>' + (TOT > cnt(turns()) && MODE === 'all' ? ' / 전체 ' + TOT + '턴쯤' : '') + (SLOW ? '<br>티팟 답이 늦어서 기다리는 중이에요' : '')); }; tell();
        try { await older(tell, enough, MODE === 'recent'); } catch (e) { console.warn('[tp]', e); } RUN = false; B('old').textContent = '이어서 불러오기'; B('go').disabled = false; draw();
    }
    var off = null, cut = null; host._off = function () { STOP = true; if (off) off(); };
    /* 넘기기: 티팟에서 다 모아서 잠깐 줄여 두고(prep) → 보내기를 누르면 러브로그 창을 열면서 주소 # 뒤에 통째로 실어 보냄
       창 이름에도 똑같이 실음 (주소가 너무 길거나 브라우저가 # 뒤를 버려도) · (# 뒤는 서버로 안 감 · 러브로그가 읽자마자 둘 다 지움) → 창이 열린 뒤 티팟 탭이 잠들거나 새로고침돼도 상관없음
       다 담기 전엔 보내기가 안 눌림 (ready) · 그래도 안 넘어오면 '글 복사' → 러브로그 카드 '붙여넣어 받기' */
    var HMAX = 800000, PACK = { k: null, z: '' }, READYK = null, prepT = 0, TODAY = new Date().toISOString();
    var b64 = function (u) { var s = ''; for (var i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
    function goods() { var pt = pickT(), gi = pt.length && pt[0].g ? pt[0].i : '', l = pt.reduce(function (a, t) { return a.concat(t.ms); }, []); return { l: l, o: { v: 1, room: ROOM, imgs: KWS, ms: l.map(function (m) { var o = { i: m.i, r: rOf(m), t: m.t, at: m.at || TODAY }; if (!m.at) o.na = 1; if (m.h) o.h = 1; if (m.i === gi) o.g = 1; return o; }) } }; }
    async function pack(k) { READYK = k; var u = new TextEncoder().encode(k), z; try { z = 'z' + b64(new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer())); } catch (e) { z = 'j' + b64(u); } PACK = { k: k, z: z }; }
    function ready(on) { B('go').disabled = !on; B('go').textContent = on ? '보내기' : '글 담는 중…'; }
    function prep() { clearTimeout(prepT); if (RUN || busy) return; ready(false); prepT = setTimeout(function () { if (RUN || busy || !host.isConnected) return; var k = JSON.stringify(goods().o); if (k === PACK.k) return ready(true); pack(k).catch(function () {}).then(function () { if (!RUN && !busy && READYK === k) ready(true); }); }, 60); }
    function meta() { return { g: DEST.g, gat: DEST.at, groups: GROUPS.filter(function (x) { return x.at > 0; }), n: PACK.z.length }; }
    function load1(to) { return b64(new TextEncoder().encode(JSON.stringify(to))) + '.' + PACK.z; }
    function send() {
        if (!destG()) return openPick(send);
        var gd = goods(), l = gd.l, k = JSON.stringify(gd.o); if (!l.length) return;
        if (PACK.k !== k) { say('보낼 준비 하는 중…'); return pack(k).then(send); }
        var rid = Date.now().toString(36) + Math.random().toString(36).slice(2, 8), to = meta(), all = load1(to), big = PACK.z.length > HMAX, pk = Object.assign({ type: 'tp-data', rid: rid }, gd.o, to);
        var w = window.open(PAGE + '?tp=' + rid + '#tp' + (big ? '' : '=' + all), 'tp:' + rid + ':' + all); if (!w) return say('준비 다 됐어요 · 보내기를 한 번 더 눌러 주세요');
        pend(l.map(function (m) { return key(m.i); }));
        busy = true; B('go').hidden = B('old').hidden = true; B('cx').hidden = false; $('b').hidden = false; $('b').firstChild.style.width = '4%'; say('글을 다 넘겼어요 · 이제 러브로그에서 올라가요 (이 탭은 닫아도 돼요)'); var sent = 1, n = 0;
        var end = function (h) { clearInterval(iv); window.removeEventListener('message', on); off = cut = null; busy = false; B('cx').hidden = true; $('b').hidden = true; draw(h); };
        cut = function () { try { w.postMessage({ type: 'tp-stop', rid: rid }, SITE); } catch (e) {} end('취소했어요 · 그 전에 올라간 글은 그대로 있어요'); };
        var on = function (e) { if (e.origin !== SITE || !e.data || e.data.rid !== rid) return; var d = e.data; n = 0; if (d.type === 'tp-ready' && !(d.cap >= 2)) { try { w.close(); } catch (er) {} return end('러브로그가 아직 예전 화면이라 안 보냈어요 · 러브로그를 새로고침하고 다시 눌러 주세요'); } if (d.type === 'tp-ready' && Date.now() - sent > 4000) { sent = Date.now(); e.source.postMessage(pk, SITE); say('보내는 중…'); } if (d.type === 'tp-say') { say(esc(d.msg)); if (d.p) $('b').firstChild.style.width = d.p * 100 + '%'; } if (d.type === 'tp-ok') { pend([]); remember(l.map(function (m) { return key(m.i); }).concat(d.known || [])); if (d.dest) { if (Array.isArray(d.dest.groups)) setGroups(d.dest.groups); if (d.dest.g) setDest(d.dest.g, d.dest.at); destRow(); } } if (d.type === 'tp-ok') end('<b style="color:#111">' + esc(d.msg) + '</b>'); if (d.type === 'tp-no') end((/^취소/.test(d.msg) ? '' : '저장이 안 됐어요: ') + esc(d.msg)); };
        var iv = setInterval(function () { if (w.closed) return end(sent ? '러브로그 창이 닫혔어요 · 저장됐는지 거기서 확인해 주세요' : '러브로그 창이 닫혔어요 · 다시 눌러 주세요'); try { w.postMessage({ type: 'tp-hello', rid: rid }, SITE); } catch (e) {} if (++n === 90) say('러브로그 창에서 답이 없어요 · 그 창을 열어 잠금을 풀어 주세요'); }, 800);
        window.addEventListener('message', on); off = function () { clearInterval(iv); window.removeEventListener('message', on); };
    }
    root.addEventListener('click', async function (e) {
        var b = e.target.closest('[data-a]'), a = b && b.dataset.a; if (!b) return; if (a === 'x') { host._off(); return host.remove(); }
        if (a === 'cp') { var s; try { s = probe({ ms: list(), sig: SIG, raw: RAW }); } catch (er) { return say('못 읽었어요: ' + esc(er && er.message || er)); } return say((await copy(s)) ? '복사했어요 (' + Math.ceil(s.length / 1000) + '천 자) · 글은 가려졌어요 · Claude 한테 붙여넣어 주세요' : '복사가 안 됐어요 · 다시 눌러 주세요'); }
        if (a === 'cx') return cut && cut();
        if (a === 'ct') { if (!destG()) return openPick(function () { draw('백업할 곳을 골랐어요 · 글 복사를 한 번 더 눌러 주세요'); }); if (B('go').disabled && !busy) return say('글 담는 중이에요 · 잠깐만요'); return say((await copy('TP1:' + load1(meta()))) ? '글을 복사했어요 · 러브로그 카드에서 <b style="color:#111">붙여넣어 받기</b>를 눌러 주세요' : '복사가 안 됐어요 · 다시 눌러 주세요'); }
        if (a === 'sw') { SWAP = !SWAP; return draw(); }
        if (a === 'old') { if (RUN) { STOP = true; return; } return load(); }
        if ((a === 'more' || a === 'less') && !RUN && !busy) { WANT = Math.max(10, a === 'more' ? Math.max(WANT, 10) + 10 : Math.min(WANT, cnt(turns())) - 10); return load(); }
        if (a === 'dest' && !busy) openPick();
        if (a === 'go' && !busy) send();
    });
    var go = function () { try { scan(); } catch (e) { console.warn('[tp]', e); } if (MS.size) load(); else draw(); };
    go(); if (!MS.size) setTimeout(go, 1200);
})();
