/* 케이브덕 → 드림홈(bang) · 갠홈(white) 백업 (북마클릿) — 공통 엔진 하나 (bang 저장소 · 두 사이트가 같이 씀)
   사이트만 다름: window.__cvdSite='white' 이면 갠홈(hasion.love) · 없으면 드림홈(뱅.love) → 보낼 주소 · 창 이름 · 보낸 기억 키 · 채팅방 이름 칸
   white 예전 북마크(hasion.love/category/caveduck/grab.js)는 __cvdSite='white' 붙여서 이 파일을 불러옴
   케이브덕 대화방에서 북마크를 누르면 오른쪽 위에 패널이 뜸.
   - 범위: 북마크 1 = 최근 턴 (기본 10턴 · 케덕 화면에서 위로 올려 불러온 만큼은 그만큼 · [+10 더보기] 누를 때마다 더) / 북마크 2 = 대화 전부 (window.__cvdMode='all')
     / 북마크 3 = 새 턴만 (window.__cvdMode='new'): 이미 있는 글이 5턴 연속 나오면 그 위(옛날)는 안 읽음
       · '이미 있는 글' = 글 지문(내 말 + 답)으로만 봄 · 방(uuid)은 안 봄 → 분기 방 · 메인방 · 다른 기기에서 보낸 것도 같은 글이면 멈춤
       · 열면 저절로 5턴 연속 나올 때까지 끝없이 읽음 (이 기기 기억으로 · 처음 보는 방이면 맨 위까지) · 읽는 중에도 보내기 됨 → 보내기 누르면 사이트를 열어 '이미 있는 턴' 지문(그 방 + 드림홈은 메인 · 다른 방 전부)을 먼저 받고 거기서 멈춤
   - 복사 · 드림홈 보내기 · 파일 내보내기 · 구조 확인
   - 백업할 곳: 기본 말고 따로 모으는 묶음 (white = 현대물AU … 추가 · 이름 · 삭제) · 패널 '백업할 곳' 줄 → 고르는 창
     · 방마다 기억(이 기기) → 처음 보는 방은 [보내기] 누를 때 한 번 물어봄 · 보낸 기억 · 이미 있는 턴 = 갠홈은 묶음마다 따로, 드림홈은 기억 하나 · 어디로 보내든 메인 · 토끼굴 AU · 다른 방 전부와 견줘서 뺌
     · 드림홈: 기본 이름 = bang (보통 여기 · 처음부터 골라져 있음) · EVENT · OOC · AU 와 그 하위 = bunny 사이드바 그 칸 (북마클릿 · 카테고리 편집 어느 쪽에서 추가해도 같이)
     · 사이트가 묶음을 모르는 예전 화면이면(ready 에 g 없음) 안 보내고 새로 엶 — 묶음 턴이 기본에 섞이지 않게
   - 글은 고치지 않음: 드림홈으로는 케이브덕이 준 원본(content.data)을 그대로 보냄
   대화 API 참고: AI 채팅 txt 추출기 https://github.com/e-e1ght/text-extraction */
(function () {
    'use strict';
    // 어느 사이트로 보낼지 (여기만 다름) · bang 은 개인 도메인(뱅.love)을 붙이면 github.io 주소가 그리로 넘어가서 둘 다 받음
    var WH = window.__cvdSite === 'white'; window.__cvdSite = undefined;
    var NAME = WH ? '갠홈' : '드림홈';
    var SITES = WH ? ['https://hasion.love'] : ['https://lovebullets.github.io', 'https://xn--oi3b.love', 'https://www.xn--oi3b.love'];
    var HOME = WH ? 'https://hasion.love/#caveduck' : 'https://xn--oi3b.love/bunny/#caveduck', WIN = WH ? 'cvd_home' : 'cvd_bang';
    // 새로 읽은 화면으로 (전에 열어 둔 창이 있으면 주소 # 만 바뀌어서 예전 코드가 그대로 남음 → ?t= 로 새로 염)
    function fresh() { return HOME.replace('#', '?t=' + Date.now() + '#'); }
    /* 고르는 창 '어디에 백업할까요?' — 케덕 · 티팟(teapot.js) 같이 씀 (기본 팝업 아님): 고르기 · 이름 바꾸기 · 빼기(목록에서만) · 추가
       o = { box 창 자리, I {ok pen bin plus x}, name 사이트, base {name, hint}(없으면 기본 줄 없음), free 맨 밑 추가 줄 글(없으면 안 나옴), flat [하위 없는 큰 칸], deep 1(큰 칸 자체는 못 고름 = 누르면 하위 추가), sub 하위 부르는 말, hints {id: 글},
             groups() · set([줄]) · cur() 지금 고른 곳(null = 아직) · draw() 패널 줄 다시 · gone(id) 뺀 뒤 · go(id, then) 고른 뒤 } → { open(then) } · 모양 = PK.css (부르는 쪽 style 에 넣음) */
    function PK(o) {
        var P = null, I = o.I, box = o.box, esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
        var big = function (x) { return !!x.k && x.id === x.k; }, flat = function (id) { return (o.flat || []).indexOf(id) >= 0; }, inp = function () { return box.querySelector('#pkn'); }, sub = o.sub || '하위';
        function adder(k, ph) { return '<div class="ad' + (k ? ' sb' : '') + '"><input type="text" id="pkn" maxlength="20" placeholder="' + esc(ph) + '"><button class="no" data-g="off">취소</button><button class="ok" data-g="add" data-v="' + k + '">추가</button></div>'; }
        function draw() {
            box.hidden = !P; box.style.display = P ? '' : 'none'; if (!P) { box.innerHTML = ''; return; }
            var G = o.groups(), row = function (id, name, hint, t) {   // t: big 하위 있는 큰 칸 · flat 하위 없는 큰 칸 · sub 하위
                var on = o.cur() === id;
                if (id && P.edit === id) return '<div class="gr on"><input type="text" id="pkn" maxlength="20" value="' + esc(name) + '"><button class="no" data-g="off">취소</button><button class="ok" data-g="save" data-v="' + id + '">저장</button></div>';
                if (id && P.del === id) return '<div class="gr on"><div class="dq"><p>「' + esc(name) + '」 목록에서 뺄까요?<br>' + o.name + '에 이미 백업한 턴은 그대로 있어요.</p><div><button class="no" data-g="off">취소</button><button class="ok red" data-g="rm" data-v="' + id + '">빼기</button></div></div></div>';
                return '<div class="gr' + (on ? ' on' : '') + (t === 'sub' ? ' sb' : '') + '"><button class="go" data-g="' + (t === 'big' && o.deep ? 'new' : 'go') + '" data-v="' + id + '"><b>' + esc(name) + '</b>' + (hint ? '<small>' + esc(hint) + '</small>' : '') + (on ? I.ok : '') + '</button>' +
                    (t === 'big' ? '<button class="e" data-g="new" data-v="' + id + '" aria-label="' + esc(name) + ' ' + sub + ' 추가">' + I.plus + '</button>' : id && t !== 'flat' ? '<button class="e" data-g="edit" data-v="' + id + '" aria-label="이름 바꾸기">' + I.pen + '</button><button class="e" data-g="del" data-v="' + id + '" aria-label="목록에서 빼기">' + I.bin + '</button>' : '') + '</div>';
            };
            box.innerHTML = '<div class="pc" role="dialog" aria-modal="true"><button class="r px" data-g="x" aria-label="닫기">' + I.x + '</button><h3>어디에 백업할까요?</h3><p>이 방은 다음부터 고른 곳으로 가요</p>' + (o.base ? row('', o.base.name, o.base.hint) : '') +
                G.filter(big).map(function (b) {   // 큰 칸 + 하위 (들여 쓰기)
                    return row(b.id, b.name, (o.hints || {})[b.id], flat(b.id) ? 'flat' : 'big') + G.filter(function (x) { return !x.del && x.k === b.id && !big(x); }).map(function (x) { return row(x.id, x.name, '', 'sub'); }).join('') + (P.edit === '+' + b.id ? adder(b.id, b.name + ' ' + sub + ' 이름') : '');
                }).join('') +
                G.filter(function (x) { return !x.del && !x.k; }).map(function (x) { return row(x.id, x.name, ''); }).join('') +
                (!o.free ? '' : P.edit === '+' ? adder('', '새 이름') : '<div class="ad"><button class="nw" data-g="new">+ ' + o.free + '</button></div>') + '</div>';
            var i = inp(); if (i) { i.focus(); i.select(); }
        }
        box.addEventListener('keydown', function (e) { e.stopPropagation(); if (e.key === 'Enter' && !e.isComposing && e.target.id === 'pkn') { var ok = box.querySelector('.ok'); if (ok) ok.click(); } });
        box.addEventListener('click', async function (e) {
            if (e.target === e.currentTarget) { P = null; return draw(); }
            var b = e.target.closest('[data-g]'); if (!b || !P) return; e.stopPropagation();
            var a = b.dataset.g, v = b.dataset.v || '', n = inp() ? inp().value.trim() : '', G = o.groups();
            if (a === 'x') { P = null; return draw(); }
            if (a === 'edit') { P.edit = v; P.del = ''; return draw(); }
            if (a === 'del') { P.del = v; P.edit = ''; return draw(); }
            if (a === 'new') { P.edit = '+' + v; P.del = ''; return draw(); }
            if (a === 'off') { P.edit = P.del = ''; return draw(); }
            if (a === 'save' || a === 'add') {
                if (!n) return inp().focus();
                var od = G.find(function (x) { return x.id === v; });
                o.set([Object.assign({ id: a === 'add' ? 'g' + Date.now().toString(36) : v, name: n, at: Date.now() }, a === 'add' ? (v ? { k: v } : {}) : od && od.k ? { k: od.k } : {})]);
                P.edit = ''; o.draw(); if (o.deep && a === 'add') { var nw = o.groups().filter(function (x) { return x.k === v && x.id !== v && x.name === n && !x.del; }).pop(), th = P.then; if (nw) { P = null; draw(); return o.go(nw.id, th); } } return draw();
            }
            if (a === 'rm') { var was = G.find(function (x) { return x.id === v; }) || { name: v }; o.set([Object.assign({ id: v, name: was.name, at: Date.now(), del: 1 }, was.k ? { k: was.k } : {})]); P.del = ''; await o.gone(v); return draw(); }
            if (a === 'go') { var then = P.then; P = null; draw(); return o.go(v, then); }
        });
        return { open: function (then) { P = { then: then }; draw(); } };
    }
    PK.css = '.pk{position:fixed;inset:0;display:flex;align-items:center;justify-content:center;padding:20px;background:rgba(0,0,0,.22);animation:fd .18s ease}@keyframes fd{from{opacity:0}}' +
        '.pc{width:min(300px,100%);max-height:calc(100vh - 60px);overflow:auto;background:#fff;color:#111;border-radius:22px;padding:18px 14px 14px;box-shadow:0 12px 40px rgba(0,0,0,.16);font-size:13px;line-height:1.4;animation:in .26s cubic-bezier(.23,1,.32,1)}' +
        '.pc h3{margin:0 6px 2px;font-size:15px;font-weight:700}.pc p{margin:0 6px 12px;font-size:11.5px;color:#8a8a8e;word-break:keep-all}' +
        '.gr{display:flex;align-items:center;gap:4px;border-radius:14px}.gr.on{background:rgba(127,127,127,.1)}.gr .go{flex:1;min-width:0;display:flex;align-items:center;gap:8px;padding:11px 12px;text-align:left;font-size:13px}.gr .go:active{transform:scale(.98)}.gr .go b{font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.gr .go small{font-size:11px;color:#8a8a8e;flex:none}.gr .go svg{width:16px;height:16px;margin-left:auto;flex:none}' +
        '.gr .e{flex:none;width:30px;height:34px;padding:10px 8px;color:#b4b4b9}.gr .e svg{width:14px;height:14px}' +
        '.gr input[type=text],.ad input[type=text]{flex:1;width:auto;min-width:0;margin:5px 0 5px 6px;font-size:16px;padding:6px 10px}' +
        '.gr.sb,.ad.sb{margin-left:16px}.ad{display:flex;align-items:center;gap:4px;margin-top:2px}.ad .nw{padding:11px 12px;font-size:13px;color:#8a8a8e}.pc .ok{flex:none;padding:7px 12px;border-radius:99px;background:#111;color:#fff;font-size:11.5px;font-weight:600;margin-right:4px}.pc .ok.red{background:#E5484D}.pc .no{flex:none;padding:7px 10px;font-size:11.5px;color:#8a8a8e}' +
        '.pc{position:relative}.px{position:absolute;top:14px;right:12px}.dq{flex:1;padding:9px 12px}.dq p{margin:0 0 8px;color:#111;font-size:12px}.dq div{display:flex;justify-content:flex-end}';
    PK.merge = mergeG; PK.icons = { pen: '<svg viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg>', bin: '<svg viewBox="0 0 24 24"><path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 12.5h9l1-12.5"/></svg>', ok: '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>', plus: '<svg viewBox="0 0 24 24"><path d="M12 6v12M6 12h12"/></svg>', x: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>', down: '<svg viewBox="0 0 24 24"><path d="M6 9.5l6 6 6-6"/></svg>' };
    window.__cvdPick = PK;   // teapot.js 가 씀
    /* 케덕 · 티팟(teapot.js)이 같이 쓰는 창 모양: ico 아이콘 · css · hist(기록 줄) 전에 저장한 방 · where(줄, 고른 턴 수) 겹치는 곳
       기록 줄 = [언제(UTC 분), 북마크, 새로, 바뀐, 가져온, 자리, 지금 방 턴 수] · 겹치는 곳 줄 = { n 경로, c 턴 수, u 여는 주소, k 가져오기 열쇠(없으면 단추 없음), on } */
    var ESC = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
    var UI = window.__cvdUI = { ico: Object.assign({}, PK.icons, {
        copy: '<svg viewBox="0 0 24 24"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/></svg>',
        send: '<svg viewBox="0 0 24 24"><path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/><path d="M12 19v-7M9 15l3-3 3 3"/></svg>',
        file: '<svg viewBox="0 0 24 24"><path d="M12 3v12M7 10l5 5 5-5"/><path d="M5 19h14"/></svg>',
        probe: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6"/><path d="M20 20l-4.5-4.5"/></svg>',
        re: '<svg viewBox="0 0 24 24"><path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3L19.5 9M19.5 4.5V9H15"/></svg>',
        fold: '<svg viewBox="0 0 24 24"><path d="M6 12h12"/></svg>'
    }), css:
        ':host{all:initial}*{box-sizing:border-box;font-family:Pretendard,-apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo",sans-serif;letter-spacing:-.01em}' +
        'button{appearance:none;border:0;background:none;color:inherit;padding:0;margin:0;cursor:pointer;-webkit-tap-highlight-color:transparent;transition:transform .14s cubic-bezier(.23,1,.32,1)}button:active{transform:scale(.92)}' +
        '.p{width:min(288px,calc(100vw - 20px));background:#fff;color:#111;border-radius:22px;box-shadow:0 0 0 1px rgba(0,0,0,.06),0 6px 20px rgba(0,0,0,.10);padding:14px;font-size:13px;line-height:1.4;animation:in .26s cubic-bezier(.23,1,.32,1)}' +
        '@keyframes in{from{opacity:.4;transform:scale(.94)}}' +
        '.h{display:flex;align-items:center;gap:6px;margin:-14px -14px 0;padding:14px 14px 10px;cursor:grab}.h:active{cursor:grabbing}.h b{flex:1;font-size:14px;font-weight:700}' +
        '.r{width:26px;height:26px;padding:5px;border-radius:50%;color:#8a8a8e}.r:active{background:rgba(127,127,127,.12)}' +
        '.lg{border:0;margin:0 0 10px;padding:8px 10px;border-radius:10px;background:rgba(127,127,127,.1);font-size:11px;line-height:1.5;color:#6b6b70}.lg[hidden]{display:none}.lg summary{color:inherit;cursor:pointer;padding:0;margin:0;font-size:11px}.lg b{color:#111;font-weight:600}.lg div{margin-top:6px;padding-top:6px;border-top:1px solid rgba(127,127,127,.18);overflow-wrap:anywhere}' +
        '.wh{display:flex;flex-direction:column;gap:4px;max-height:200px;overflow-y:auto;overscroll-behavior:contain;margin:0 0 10px;font-size:11px;color:#8a8a8e}.wh[hidden]{display:none}.wh span{padding:0 2px}.wh div{flex:none;display:flex;gap:4px}.wh button{flex:none;border:0;border-radius:10px;padding:0 10px;font:inherit;font-size:11px;font-weight:600;background:rgba(127,127,127,.1);color:#111;cursor:pointer}.wh button.on{background:#111;color:#fff}.wh a{flex:1;min-width:0;display:flex;align-items:center;gap:8px;padding:7px 10px;border-radius:10px;background:rgba(127,127,127,.1);color:inherit;text-decoration:none}.wh b{flex:1;min-width:0;color:#111;font-size:12px;font-weight:600;overflow-wrap:anywhere}.wh em{flex:none;font-style:normal}' +
        '.st{padding:0 2px 10px}.st b{font-size:20px;font-weight:700;letter-spacing:-.02em}.st small{display:block;color:#8a8a8e;font-size:11px;margin-top:1px}' +
        '.ch{display:flex;flex-wrap:wrap;align-items:center;gap:4px;margin:-4px 0 10px}.ch button{padding:4px 10px;border-radius:99px;background:rgba(127,127,127,.12);color:#111;font-size:11.5px;font-weight:600}.ch button.on{background:#111;color:#fff}.ch[hidden]{display:none}.ch span{font-size:11px;color:#8a8a8e;padding-left:4px}.ch button.busy{opacity:.5}' +
        '.ic{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-bottom:6px}.ic button{display:flex;flex-direction:column;align-items:center;gap:5px;font-size:10.5px;color:#111}' +
        '.ic i{display:flex;align-items:center;justify-content:center;width:44px;height:44px;border-radius:50%;background:rgba(127,127,127,.12)}.ic .main i{background:#111;color:#fff}' +
        'svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round;display:block}' +
        '.m{display:inline-block;background:#111;color:#fff;border-radius:999px;padding:6px 12px;font-size:11.5px;font-weight:600;margin-top:8px}' +
        '.pg{height:4px;margin:2px 2px 6px;border-radius:4px;background:rgba(127,127,127,.18);overflow:hidden}.pg[hidden]{display:none}.pg i{display:block;height:100%;width:0;border-radius:4px;background:#111;transition:width .3s ease}.pg.err i{background:#E5484D}' +
        '.msg{font-size:11.5px;color:#8a8a8e;min-height:16px;padding:4px 2px;word-break:keep-all}.msg .m{margin:4px 0}' +
        'details{border-top:1px solid rgba(0,0,0,.06);margin-top:4px;padding-top:6px}details summary{font-size:12px;color:#8a8a8e;padding:4px 2px;list-style:none;cursor:pointer}details summary::-webkit-details-marker{display:none}details[open] summary{color:#111}' +
        'label{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 2px;font-size:12.5px}' +
        'input[type=text]{width:56%;border:0;border-radius:10px;background:rgba(127,127,127,.12);padding:7px 9px;font-size:16px;color:#111;outline:none}' +
        'input[type=checkbox]{appearance:none;-webkit-appearance:none;flex:none;width:36px;height:22px;border-radius:99px;background:rgba(127,127,127,.25);position:relative;transition:background .2s;margin:0}' +
        'input[type=checkbox]::after{content:"";position:absolute;top:2px;left:2px;width:18px;height:18px;border-radius:50%;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.2);transition:transform .2s cubic-bezier(.23,1,.32,1)}' +
        'input[type=checkbox]:checked{background:#111}input[type=checkbox]:checked::after{transform:translateX(14px)}' +
        'code{background:rgba(127,127,127,.12);border-radius:5px;padding:0 4px;font-size:11px;font-family:ui-monospace,monospace}' +
        '.dot{display:none;position:relative;width:52px;height:52px;border-radius:50%;background:#111;color:#fff;box-shadow:0 0 0 1px rgba(0,0,0,.06),0 6px 20px rgba(0,0,0,.18);align-items:center;justify-content:center;animation:in .26s cubic-bezier(.23,1,.32,1)}' +
        '.dot svg{width:22px;height:22px}.dot em{position:absolute;right:-4px;top:-4px;min-width:20px;height:20px;padding:0 5px;border-radius:99px;background:#fff;color:#111;font:700 10.5px/20px Pretendard,-apple-system,sans-serif;font-style:normal;box-shadow:0 0 0 1px rgba(0,0,0,.08)}' +
        '.r svg{width:16px;height:16px}.re.busy svg{animation:sp .8s linear infinite}' +
        '.fold .p{display:none}.fold .dot{display:flex}' +
        '.busy button:not(.busy):not(.r):not(.dot):not(.cx){opacity:.45}.cx{margin:2px 0 8px;background:rgba(127,127,127,.14);color:#111}.cx[hidden]{display:none}.ic button.busy i{position:relative}.ic button.busy i svg{opacity:0}' +
        '.ic button.busy i::after,.m.busy::after,.dot::before{content:"";position:absolute;width:18px;height:18px;border-radius:50%;border:2px solid rgba(127,127,127,.3);border-top-color:currentColor;animation:sp .7s linear infinite}' +
        '.dot::before{display:none;width:58px;height:58px;left:-3px;top:-3px;border-color:transparent;border-top-color:#111}.busy .dot::before{display:block}' +
        '.m.busy{position:relative;color:transparent}.m.busy::after{left:50%;top:50%;margin:-9px 0 0 -9px;border-top-color:#fff}' +
        '@keyframes sp{to{transform:rotate(360deg)}}' +
        '.ds{display:flex;align-items:center;width:100%;gap:8px;padding:9px 12px;margin:0 0 10px;border-radius:12px;background:rgba(127,127,127,.1);font-size:12.5px;text-align:left}.ds:active{transform:scale(.98)}.ds span{color:#8a8a8e}.ds b{flex:1;text-align:right;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.ds svg{width:14px;height:14px;color:#8a8a8e;flex:none}' +
        PK.css };
    UI.hist = function (l) {
        var when = function (t) { if (!t) return ''; var d = new Date(Date.parse(t + 'Z') + 9 * 36e5), x = d.toISOString(); return (x.slice(0, 4) === new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 4) ? '' : x.slice(0, 4) + '.') + +x.slice(5, 7) + '.' + +x.slice(8, 10) + ' (' + '일월화수목금토'[d.getUTCDay()] + ') ' + x.slice(11, 16); };
        var how = function (x) { return [x[2] ? '새로 ' + x[2] + '턴' : '', x[4] ? '가져온 ' + x[4] + '턴' : '', x[3] ? '바뀐 ' + x[3] + '턴' : ''].filter(Boolean).join(' · ') || x[6] + '턴 있음'; };
        var by = { r: '북마크 1', a: '북마크 2', n: '북마크 3', p: '붙여넣기' };
        return '<summary><b>전에 저장한 방이에요</b> ' + [ESC(when(l[0][0])), how(l[0])].filter(Boolean).join(' · ') + (l.length > 1 ? ' · 모두 ' + l.length + '번 저장' : '') + '</summary>' +
            l.map(function (x) { return '<div>' + (x[0] ? '<b>' + ESC(when(x[0])) + '</b> ' : '') + ESC([by[String(x[1])[0]] || '', how(x), x[5]].filter(Boolean).join(' · ')) + '</div>'; }).join('');
    };
    UI.where = function (ks, tk) {
        return '<span>겹치는 곳' + (ks.length > 1 ? ' ' + ks.length + '군데' : '') + '</span>' + ks.map(function (k) {
            var x = '<b>' + ESC(k.n) + '</b><em>' + k.c + '턴</em>';
            return '<div>' + (k.u ? '<a href="' + ESC(k.u) + '" target="_blank" rel="noopener">' + x + '</a>' : '<a>' + x + '</a>') +
                (k.k ? '<button data-a="take" data-k="' + ESC(k.k) + '" aria-pressed="' + !!k.on + '"' + (k.on ? ' class="on"' : '') + '>' + (k.on ? '✓ ' : '') + '가져오기</button>' : '') + '</div>';
        }).join('') + (tk ? '<span>보내면 고른 ' + tk + '턴이 이 방으로 옮겨져요 · 원래 방에선 빠져요</span>' : '');
    };
    /* 패널 끌어서 옮기기 (마우스 · 손가락 같이 · 케덕 · 티팟 공통): grips = 잡는 곳 (머리 줄 · 접은 동그라미)
       자리는 이 기기에 기억 — 가까운 쪽 벽(왼 · 오른)에서 잰 거리라 접고 펴도 그쪽에 붙어 있음 · 화면 밖으로는 안 나감 */
    function DRAG(host, grips) {
        var K = 'cvd_grab_pos', G = 6, pos = null;
        try { pos = JSON.parse(localStorage.getItem(K) || 'null'); } catch (e) {}
        if (!pos || !isFinite(pos.x) || !isFinite(pos.y)) pos = null;
        function fit() {
            if (!host.isConnected) { removeEventListener('resize', fit); return; }
            if (!pos) return;
            var r = host.getBoundingClientRect(), W = document.documentElement.clientWidth || innerWidth, lim = function (v, m) { return Math.max(G, Math.min(v, m - G)) + 'px'; };
            host.style.top = lim(pos.y, innerHeight - r.height);
            host.style[pos.l ? 'left' : 'right'] = lim(pos.x, W - r.width); host.style[pos.l ? 'right' : 'left'] = 'auto';
        }
        function put(x, y) {
            var r = host.getBoundingClientRect(), W = document.documentElement.clientWidth || innerWidth, l = x + r.width / 2 < W / 2;
            pos = { l: l ? 1 : 0, x: Math.round(l ? x : W - x - r.width), y: Math.round(y) }; fit();
        }
        grips.forEach(function (g) {
            var d = null, moved = false;
            g.style.touchAction = 'none'; g.style.userSelect = g.style.webkitUserSelect = 'none';
            g.addEventListener('pointerdown', function (e) {
                moved = false; if (e.button || (e.target.closest('button') && e.target.closest('button') !== g)) return;   // 접기 · 닫기는 그대로
                var r = host.getBoundingClientRect(); d = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: e.clientX - r.left, dy: e.clientY - r.top };
                try { g.setPointerCapture(d.id); } catch (er) {}   // 누르자마자 잡음 (마우스를 빨리 끌면 밖으로 나가서 놓침)
            });
            g.addEventListener('pointermove', function (e) {
                if (!d || e.pointerId !== d.id) return;
                if (!moved) { if (Math.abs(e.clientX - d.x) + Math.abs(e.clientY - d.y) < 6) return; moved = true; }
                e.preventDefault(); put(e.clientX - d.dx, e.clientY - d.dy);
            });
            function end(e) {
                if (!d || e.pointerId !== d.id) return; d = null; if (!moved) return;
                var r = host.getBoundingClientRect(); put(r.left, r.top);   // 벽에 막힌 만큼 뺀 진짜 자리
                try { localStorage.setItem(K, JSON.stringify(pos)); } catch (er) {}
            }
            g.addEventListener('pointerup', end); g.addEventListener('pointercancel', end);
            g.addEventListener('click', function (e) { if (moved) { moved = false; e.preventDefault(); e.stopPropagation(); } }, true);   // 끌고 놓은 건 누른 걸로 안 침
        });
        addEventListener('resize', fit); if (window.ResizeObserver) new ResizeObserver(fit).observe(host); fit();
    }
    window.__cvdDrag = DRAG;
    // 티팟이면 티팟 파일로 (같은 북마크 · 드림홈 쪽만)
    if (/(^|\.)teapotchat\.com$/.test(location.hostname)) { var tp = document.createElement('script'); tp.src = 'https://xn--oi3b.love/caveduck/teapot.js?' + Date.now(); tp.onerror = function () { alert('티팟이 막아서 못 불러왔어요.'); }; document.body.appendChild(tp); return; }
    var API = location.origin + '/api/';
    var UUID_RE = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi;
    var OPT_KEY = 'cvd_grab_opts';
    if (!/(^|\.)caveduck\.io$/.test(location.hostname)) { alert('케이브덕 대화방에서 눌러 주세요.'); return; }
    var old = document.getElementById('cvd-grab'); if (old) { if (old._off) old._off(); old.remove(); }   // _off = 앞 패널이 읽던 것 멈춤 (보내는 중이면 그대로 끝까지)
    // 북마크 1: 최근 턴만 (기본 10턴 · 화면에 불러온 만큼 · 더보기) / 북마크 2: 대화 전부
    var MODE = window.__cvdMode === 'all' ? 'all' : window.__cvdMode === 'new' ? 'new' : 'recent'; window.__cvdMode = undefined;
    // 보낸 턴 기억 (케이브덕 이 기기 localStorage · 글 지문 = 내 말 + 답 · 방(uuid)이 달라도 글이 같으면 같은 턴)
    var SIG_BASE = WH ? 'cvd_sent_sigs' : 'cvd_sent_sigs_bang', SIG_KEY = SIG_BASE, STOP_RUN = 5;
    /* ---------- 백업할 곳 (묶음) ---------- */
    var GCAP = WH ? 1 : 2;   // 사이트가 묶음을 이만큼 알아야 보냄 (ready 의 g)
    var LSG = 'cvd_groups_' + (WH ? 'white' : 'bang'), LSD = 'cvd_dest_' + (WH ? 'white' : 'bang');
    var BASE = WH ? { name: '기본', hint: '지금 메인' } : { name: 'bang', hint: '드림홈 케덕 백업' }, SEED = WH ? [{ id: 'modern', name: '현대물AU', at: 0 }] : [{ id: 'event', name: 'EVENT', at: 0, k: 'event' }, { id: 'ooc', name: 'OOC', at: 0, k: 'ooc' }, { id: 'au', name: 'AU', at: 0, k: 'au' }];   // 드림홈 = 큰 칸 셋 (groups.js SEED_BANG 과 같게) · k = 어느 칸 하위인지
    var DEST = '', PICKED = false;   // DEST '' = 기본 · PICKED = 이 방은 고른 적 있음
    function lsJson(k, d) { try { return JSON.parse(localStorage.getItem(k) || '') || d; } catch (e) { return d; } }
    // 사이트 groups.js merge 와 같게 (같은 id 는 at 이 더 큰 것)
    function mergeG(a, b) {
        var out = [];
        (a || []).concat(b || []).forEach(function (x) {
            if (!x || !/^[a-z0-9]{1,24}$/.test(x.id || '') || !String(x.name || '').trim()) return;
            x = Object.assign({ id: x.id, name: String(x.name).trim().slice(0, 20), at: +x.at || 0 }, x.del ? { del: 1 } : {}, x.k ? { k: x.k } : {});
            var i = out.findIndex(function (y) { return y.id === x.id; });
            if (i >= 0 && out[i].k && !x.k) x.k = out[i].k;
            if (i < 0) out.push(x); else if (x.at > out[i].at) out[i] = x;
        });
        return out;
    }
    var GROUPS = mergeG(SEED, lsJson(LSG, []));
    function setGroups(list) { GROUPS = mergeG(GROUPS, list); try { localStorage.setItem(LSG, JSON.stringify(GROUPS)); } catch (e) {} }
    function destName(id) { var g = GROUPS.find(function (x) { return x.id === id; }); return id ? (g ? g.name : id) : BASE.name; }
    // 백업할 곳 바꾸기: 갠홈은 보낸 기억 · 이미 있는 턴도 그 묶음 것만 (기본에 있는 턴이라고 빼지 않게)
    function setDest(id, save) {
        DEST = id || '';
        if (WH) { SIG_KEY = SIG_BASE + (DEST ? ':' + DEST : ''); SENT = readSent(); readKH(); }   // 드림홈은 어디로 보내든 중복은 똑같이 빼니까 기억도 하나 (따로 두면 고른 곳마다 새 턴 수가 다르게 나옴)
        if (save && S.uuid) { PICKED = true; var m = lsJson(LSD, {}); m[S.uuid] = DEST; try { localStorage.setItem(LSD, JSON.stringify(m)); } catch (e) {} }
    }
    function hash(str) {
        var h1 = 0x811c9dc5, h2 = 5381;
        for (var i = 0; i < str.length; i++) { var c = str.charCodeAt(i); h1 = Math.imul(h1 ^ c, 16777619); h2 = (Math.imul(h2, 33) + c) | 0; }
        return (h1 >>> 0).toString(36) + (h2 >>> 0).toString(36);
    }
    // 사이트 caveduck.js hsh 와 똑같게 (사이트가 알려 주는 '이미 있는 턴' 지문 · 메인 · 다른 방 · 분기 방 상관없이 글로만)
    function hsh(s) {
        var a = 0x811c9dc5, b = 0x9747b28c;
        for (var i = 0; i < s.length; i++) { var c = s.charCodeAt(i); a = Math.imul(a ^ c, 16777619); b = Math.imul(b ^ c, 0x5bd1e995); b ^= b >>> 13; }
        return (a >>> 0).toString(36) + (b >>> 0).toString(36);
    }
    function sigStr(c) {
        if (c.__s == null) { var x = textOf(c), t = ((x.q || '') + '\u0001' + (x.a || '')).replace(/\s+/g, ' ').trim(); c.__s = t.length >= 20 ? t : ''; }
        return c.__s;
    }
    // 20자 안 되는 짧은 턴은 글이 우연히 같을 수 있어서 턴 id 까지 같이 (안 하면 볼 때마다 새 턴으로 셈)
    function sigOf(c) { var t = sigStr(c); if (t) return hash(t); var x = textOf(c); return c.id == null ? '' : '#' + c.id + hash(x.q + '\u0001' + x.a); }
    var KH_NOW = false;   // 이번에 사이트랑 맞춰 봤나
    var KH = new Set(), KI = new Set();   // 사이트가 보내기 전에 알려 준 '이미 있는 턴' (KH = 글 지문 hsh · KI = 턴 id)
    function known(c) { var t = sigStr(c); return SENT.has(sigOf(c)) || !!t && KH.has(hsh(t)); }
    function readSent() {
        var out = new Set(lsJson(SIG_KEY, []));
        if (!WH) try { Object.keys(localStorage).forEach(function (k) { if (k.indexOf(SIG_BASE + ':') === 0) localStorage.removeItem(k); }); } catch (e) {}   // 카테고리마다 따로 두던 예전 기억은 버림 (드림홈은 하나)
        return out;
    }
    // 드림홈: 예전 기억엔 드림홈에서 이미 지운 턴도 '보냄'으로 남아 있어서 한 번 비움 → 다음 보내기 때 드림홈에 지금 있는 것으로 새로 채움
    if (!WH) try { if (localStorage.getItem(SIG_KEY + '_v') !== '3') { ['', '_rooms', '_kh'].forEach(function (x) { localStorage.removeItem(SIG_KEY + x); }); localStorage.setItem(SIG_KEY + '_v', '3'); } } catch (e) {}
    var SENT = readSent();
    // 사이트가 알려 준 '이미 있는 턴' 전부를 이 기기에 둠 → 다음엔 어느 방이든 열자마자 중복을 빼고 세고, 이미 있는 데서 멈춤 (드림홈 = 모든 방 것이 한 번에 옴 · 갠홈 = 방마다 옴)
    var KP = [], KW = new Map();   // 겹치는 곳: KP = [{ n 경로, r 주소 앞부분, h, i }] (사이트가 줌) · KW = 지문 또는 '#'+id → [[KP 번호, 사이트 턴 id]…]
    function useW(w) {
        KP = w; KH = new Set(); KI = new Set(); KW = new Map(); var put = function (k, v) { var a = KW.get(k); if (a) a.push(v); else KW.set(k, [v]); };
        w.forEach(function (p, n) { p.i.forEach(function (id, j) { var v = [n, id]; KI.add(String(id)); put('#' + id, v); if (p.h[j]) { KH.add(p.h[j]); put(p.h[j], v); } }); });
    }
    function readKH() { var k = lsJson(SIG_KEY + '_kh', {}) || {}; if (Array.isArray(k.w)) return useW(k.w); KP = []; KW = new Map(); KH = new Set(k.h || []); KI = new Set(k.i || []); }
    function keepKH(h, ids, t, w) {
        if (Array.isArray(w)) { useW(w); try { localStorage.setItem(SIG_KEY + '_kh', JSON.stringify({ w: w, t: t || 0 })); } catch (e) {} return; }
        KH = new Set(WH ? Array.from(KH).concat(h) : h); if (!WH) KI = new Set(); ids.forEach(function (x) { KI.add(String(x)); });
        try { localStorage.setItem(SIG_KEY + '_kh', JSON.stringify({ h: Array.from(KH), i: Array.from(KI), t: t || 0 })); } catch (e) {}
    }
    readKH();
    /* 전에 저장한 방이면 언제 · 몇 턴 (어느 기기에서 보냈든 같은 케덕 대화방 uuid) · 사이트 caveduck.js histOf 가 줌 · 이 기기엔 마지막으로 받은 것 */
    var LGK = 'cvd_hist_' + (WH ? 'white' : 'bang'), HIST = lsJson(LGK, {}) || {};
    function setHist(m, t) { if (!m || typeof m !== 'object' || t < (HIST.t || 0)) return; HIST = { t: t, m: m }; try { localStorage.setItem(LGK, JSON.stringify(HIST)); } catch (e) {} }
    /* 북마크 3 을 열자마자: 드림홈이 잠가서 올려 둔 '지금 있는 턴' 목록(known.js)을 바로 읽음 → 드림홈을 안 열어도 새 턴 수가 나옴 · 열쇠 = 북마크 코드에 든 것 또는 전에 보낼 때 받은 것
       (못 읽으면 이 기기 기억으로 · 보낼 때 드림홈과 한 번 더 맞춰 봄) */
    var KNOWN = 'https://raw.githubusercontent.com/lovebullets/bang/cvd-known/known.txt', KEYK = SIG_KEY + '_key';
    function setKey(k) { if (k && !WH) try { localStorage.setItem(KEYK, k); } catch (e) {} }
    setKey(window.__cvdKey); window.__cvdKey = undefined;
    async function peek() {
        var k = ''; try { k = localStorage.getItem(KEYK) || ''; } catch (e) {}
        if (WH || !k) return;
        var ac = new AbortController(), tm = setTimeout(function () { ac.abort(); }, 8000), u8 = function (x) { return Uint8Array.from(atob(x), function (c) { return c.charCodeAt(0); }); };
        try {
            var r = await fetch(KNOWN + '?t=' + Date.now(), { cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer', signal: ac.signal }); if (!r.ok) return;
            var x = u8((await r.text()).trim().replace(/^CVDK1\./, '')), ck = await crypto.subtle.importKey('raw', u8(k), 'AES-GCM', false, ['decrypt']);
            var d = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: x.subarray(0, 12) }, ck, x.subarray(12))));
            if (!Array.isArray(d.w) && !(Array.isArray(d.h) && Array.isArray(d.i))) return;
            if (d.t > ((lsJson(SIG_KEY + '_kh', {}) || {}).t || 0)) { SENT = new Set(); remember([]); keepKH(d.h, d.i, d.t, d.w); }   // 이 기기가 아는 것보다 새 목록일 때만 (방금 보낸 걸 잊지 않게)
            setHist(d.lg, d.t); KH_NOW = true;
        } catch (e) {} finally { clearTimeout(tm); }
    }
    // 사이트에게 이 방 '이미 있는 턴' 지문을 받은 적 있나 (방마다 한 번 · 그 뒤론 보낸 것만 더함)
    function learned(set) {
        var k = SIG_KEY + '_rooms', r = lsJson(k, {});
        if (!set) return !!r[S.uuid];
        r[S.uuid] = 1; try { localStorage.setItem(k, JSON.stringify(r)); } catch (e) {}
    }
    function remember(chats) {
        chats.forEach(function (c) { var g = c.sig || sigOf(c); if (g) SENT.add(g); });   // sig = 사이트가 알려 준 '이미 있는 턴'
        try { localStorage.setItem(SIG_KEY, JSON.stringify(Array.from(SENT))); } catch (e) {}
    }

    /* ---------- 받아오기 ---------- */
    function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
    async function getJson(url, tries) {
        tries = tries == null ? 4 : tries;
        for (var i = 0; ; i++) {
            var ac = window.AbortController ? new AbortController() : null, tm = ac && setTimeout(function () { ac.abort(); }, 40000), res;   // 답이 안 오면 끊음 (끝없이 도는 것 막기)
            try { res = await fetch(url, ac ? { credentials: 'include', signal: ac.signal } : { credentials: 'include' }); } catch (er) {
                var late = ac && ac.signal.aborted; if (i < (late ? 1 : tries)) { await sleep(Math.pow(2, i) * 500); continue; }   // 잠깐 끊긴 건 다시 (전부 읽다가 한 번 끊겼다고 처음부터 안 하게)
                throw new Error(late ? '케덕에서 답이 안 와요 · 다시 눌러 주세요' : '인터넷이 끊겼거나 케덕이 답을 안 해요 · 다시 눌러 주세요');
            } finally { clearTimeout(tm); }
            if ((res.status === 429 || res.status >= 500) && i < tries) { await sleep(Math.pow(2, i) * 1000); continue; }
            if (!res.ok) { var e = new Error('HTTP ' + res.status); e.status = res.status; throw e; }
            return res.json();
        }
    }
    var OWN = window.__cvdOwn || (window.__cvdOwn = {});   // 북마클릿이 위로 읽은 요청 (케덕 화면이 불러온 것으로 안 세게 · 다시 눌러도 이어짐)
    function chatsUrl(uuid, size, params) {
        var q = new URLSearchParams(Object.assign({ page_size: String(size) }, params || {}));
        return API + 'chat/sessions/' + uuid + '/chats?' + q;
    }
    // 화면이 지금까지 받아 간 대화 요청들 (page_size · 위로 더 불러온 횟수)
    function screenRequests(uuid) {
        var list = (performance.getEntriesByType('resource') || []).map(function (e) { return e.name; })
            .filter(function (n) { return n.indexOf('/chat/sessions/' + uuid + '/chats') > -1 && !OWN[n]; });
        var size = 0, older = {};
        list.forEach(function (n) {
            try {
                var u = new URL(n, location.href), s = +u.searchParams.get('page_size');
                if (s > size) size = s;
                if (u.searchParams.get('direction') === 'older' && u.searchParams.get('chat_id')) older[u.searchParams.get('chat_id')] = 1;
            } catch (e) {}
        });
        return { size: size, older: Object.keys(older).length };
    }
    async function findSession() {
        var c = (location.href.match(UUID_RE) || []).map(function (s) { return s.toLowerCase(); });
        c = c.filter(function (s, i) { return c.indexOf(s) === i; }); var bad = 0;
        for (var i = 0; i < c.length; i++) {
            var req = screenRequests(c[i]);
            try {
                var first = await getJson(chatsUrl(c[i], req.size || 20), 1);
                if (first && Array.isArray(first.chats)) return { uuid: c[i], first: first, req: req, others: c.filter(function (x) { return x !== c[i]; }) };
            } catch (e) { if (e.status === 401 || e.status === 403) bad = 1; else if (!bad && (!e.status || e.status >= 500)) bad = 2; }
        }
        if (bad) throw new Error(bad === 1 ? '케덕이 대화를 안 보여 줘요. 로그인돼 있는지 보고 위 ↻ 를 눌러 주세요.' : '케덕이 지금 답을 안 해요. 조금 뒤에 위 ↻ 를 눌러 주세요.');
        throw new Error('대화방을 못 찾았어요. 케이브덕 대화방 화면에서 눌러 주세요.');
    }
    /* ---------- 턴 → 글 ---------- */
    function pick(obj, prefer) {
        if (!obj) return '';
        if (typeof obj === 'string') return obj;
        for (var i = 0; i < prefer.length; i++) { var l = prefer[i]; if (l && typeof obj[l] === 'string' && obj[l].trim()) return obj[l]; }
        for (var k in obj) if (typeof obj[k] === 'string' && obj[k].trim()) return obj[k];
        return '';
    }
    function textOf(chat) {
        var d = (chat && chat.content && chat.content.data) || {};
        var sp = (d.structured_answer || []).find(function (s) { return s && s.speaker && s.speaker.type === 'char'; });
        return {
            q: d.greeting ? '' : pick(d.query, [d.lang_llm_in, d.user_lang, d.lang_llm_out, 'ko']),
            a: pick(d.answer, [d.fixed_by_user && d.fixed_lang, d.lang_llm_out, d.user_lang, d.lang_llm_in, 'ko']),
            name: sp && sp.speaker && sp.speaker.name || '',
            cuuid: sp && sp.speaker && sp.speaker.character_uuid || '',
            greeting: !!d.greeting
        };
    }
    function timeOf(chat) {
        var d = (chat && chat.content && chat.content.data) || {};
        return chat.created_at || chat.createdAt || chat.created || d.created_at || d.createdAt || chat.updated_at || '';
    }
    function kstDate(t) {
        if (!t) return '';
        var n = typeof t === 'number' ? (t < 1e12 ? t * 1000 : t) : Date.parse(/Z|[+-]\d\d:?\d\d$/.test(t) ? t : t + 'Z');
        if (!isFinite(n)) return '';
        return new Date(n + 9 * 3600e3).toISOString().slice(0, 10);
    }

    /* ---------- 상태 ---------- */
    function blank() { return { uuid: '', url: '', chats: [], size: 20, how: '', userName: '', charName: '', others: [], take: {} }; }   // take = [가져오기] 고른 곳 { 주소 앞부분 + 경로: 1 } (처음엔 늘 비어 있음)
    var S = blank();
    var opts = Object.assign({ userName: '', charName: '', greeting: true, holder: true, comments: false, sep: false, status: true }, (function () { try { return JSON.parse(localStorage.getItem(OPT_KEY)) || {}; } catch (e) { return {}; } })());
    function saveOpts() { try { localStorage.setItem(OPT_KEY, JSON.stringify(Object.assign({}, opts, { charName: '' }))); } catch (e) {} }

    async function load() {
        say('대화방 확인 중…');
        var pk = peek(), f = await findSession();
        S.uuid = f.uuid; S.url = location.href; S.others = f.others; S.size = f.req.size || 20;
        { var dm = lsJson(LSD, {}); PICKED = S.uuid in dm; var dg = GROUPS.find(function (x) { return x.id === dm[S.uuid]; }); if (dm[S.uuid] && (!dg || dg.del)) PICKED = false; setDest(PICKED ? dm[S.uuid] : ''); destRow(); }   // 이 방에 전에 고른 곳 (지운 곳이면 다시 물어봄)
        try { var mm = root.querySelector('#memo'); if (mm && !mm.value) mm.value = localStorage.getItem('cvd_room_' + S.uuid) || ''; } catch (e) {}   // 이 방에 전에 쓴 이름
        // 케덕 화면에서 위로 올려 더 불러왔으면 화면에 나온 만큼 (첫 묶음 + 위로 불러온 묶음들) · 아니면 10턴
        S.screen = f.req.older ? (f.req.size || 20) * (1 + f.req.older) : 0;
        // 같은 턴은 드림홈에서 하나로 합쳐지니까 겹쳐 받아도 괜찮음
        S.page = f.first; S.pool = []; S.seen = {};
        poolPut(f.first);
        var names = WH ? null : roomNames().catch(function () {});   // 갠홈은 캐릭터 이름으로 분기 방을 합치니까 예전 그대로
        if (MODE === 'all') await fillAll(); else if (MODE === 'new') { await pk; await fillNew(); } else await fillN(S.want = Math.max(10, S.screen || 0));
        if (!S.userName) try { S.userName = ((await getJson(API + 'chat/chat-session/asker-info/' + S.uuid, 1)) || {}).asker_name || ''; } catch (e) {}
        await names; await pk;
        if (!S.charName) S.charName = findChar();
        render(S.busy);
    }
    /* 채팅방 이름 = 케덕 방 이름(title · 케덕에서 바꾼 이름) 을 저절로 · 비었으면 캐릭터 이름 (캐릭터 정보 API)
       → 이름 칸에 채움 (직접 친 이름 · 이 기기에 기억한 이름이 있으면 그게 먼저) · 못 받으면 예전처럼 */
    async function roomNames() {
        var str = function (x) { return typeof x === 'string' ? x.replace(/\s+/g, ' ').trim() : ''; }, r = null;
        try { r = await getJson(API + 'chat/chat-session/' + S.uuid, 1); } catch (e) {}
        S.info = r;
        var at = [r, r && r.chat_session, r && r.session, r && r.data].filter(function (x) { return x && typeof x === 'object' && !Array.isArray(x); });
        var title = at.map(function (x) { return str(x.title); }).find(Boolean) || '', ids = [];
        at.forEach(function (x) { ids.push(x.character_uuid, x.character && x.character.uuid); });
        S.pool.forEach(function (c) { ids.push(textOf(c).cuuid); });
        ids = ids.concat(S.others).filter(function (x, i, a) { return typeof x === 'string' && /^[0-9a-f-]{36}$/i.test(x) && a.indexOf(x) === i; }).slice(0, 4);
        for (var i = 0; i < ids.length && !S.charName; i++) try {
            var ch = await getJson(API + 'character/' + ids[i] + '?locale=ko', 1);
            S.charName = str(ch && ch.details && ch.details.char_name) || str(ch && ch.name);
        } catch (e) {}
        S.auto = (title || S.charName).slice(0, 60);
        var m = root.querySelector('#memo'); if (m && !m.value && S.auto) m.value = S.auto;
    }
    // 새로고침 (머리 줄 ↻): 페이지는 그대로 두고 이 방을 처음부터 다시 읽음 · 그새 다른 대화방으로 옮겼으면 그 방으로
    async function reload() {
        if (S.stop) S.stop(); await Promise.resolve(S.loaded).catch(function () {}); await Promise.resolve(S.fill).catch(function () {}); await Promise.resolve(S.ol).catch(function () {});
        var was = S.uuid, m = root.querySelector('#memo'), auto = S.auto, on = ((location.href.match(UUID_RE) || []).join(' ')).toLowerCase();
        if (m && (m.value.trim() === (auto || '') || on.indexOf(was) < 0)) m.value = '';   // 직접 친 이름은 그대로 (방이 바뀌었으면 비움)
        S = Object.assign(blank(), { busy: S.busy, busyBtn: S.busyBtn }); $('cnt').textContent = '…';
        SENT = readSent(); readKH(); $('pg').hidden = true;
        await (S.loaded = load()); say('');   // 처리 중(S.busy)이라 render 가 '읽는 중' 글을 안 지움
    }
    // 캐릭터 이름: 대화 속 화자 → 상태창 'C' 칸 → 장면 인물 중 유저 아닌 가장 비중 큰 사람
    function findChar() {
        var d = S.chats.map(function (c) { return (c.content && c.content.data) || {}; }).reverse();
        var n = S.chats.map(function (c) { return textOf(c).name; }).find(Boolean);
        if (n) return n;
        for (var i = 0; i < d.length; i++) { var w = d[i].player_widget_template_value; if (w && typeof w.C === 'string' && w.C.trim() && w.C.trim().length < 20) return w.C.trim(); }
        var u = (opts.userName.trim() || S.userName || '').replace(/\s/g, ''), cnt = {};
        d.forEach(function (x) {
            var cs = ((x.environment_state || {}).characters || []).filter(function (c) {
                var nm = (c && c.name || '').replace(/\s/g, '');
                return nm && c.role !== 'protagonist' && !(u && (nm.indexOf(u) > -1 || u.indexOf(nm) > -1));
            }).sort(function (a, b) { return (b.importance || 0) - (a.importance || 0); });
            if (cs[0]) cnt[cs[0].name] = (cnt[cs[0].name] || 0) + 1;
        });
        return Object.keys(cnt).sort(function (a, b) { return cnt[b] - cnt[a]; })[0] || '';
    }
    // 받은 턴 모아 두기 (최근 → 옛날 순 · 끝까지)
    function poolPut(p) { (p.chats || []).forEach(function (c) { if (!S.seen[c.id]) { S.seen[c.id] = 1; S.pool.push(c); } }); }
    function older() { return S.ol || (S.ol = older1().finally(function () { S.ol = null; })); }   // 한 번에 하나만 (읽던 걸 멈추고 다시 읽을 때 겹치지 않게)
    async function older1() {
        await sleep(200);
        var id = String(S.page.chats[S.page.chats.length - 1].id), get = function (n) { var u = chatsUrl(S.uuid, n, { chat_id: id, direction: 'older' }); OWN[u] = 1; return getJson(u); };
        try { S.page = await get(S.small ? S.size : Math.max(S.size, 50)); }   // 한 번에 50턴씩 (케덕이 싫다고 하면 화면이 쓰는 크기로)
        catch (e) { if (S.small || e.status !== 400 && e.status !== 422) throw e; S.small = true; S.page = await get(S.size); }
        var n = S.pool.length; poolPut(S.page);
        if (S.pool.length === n) S.page.has_next = false;   // 새 턴이 하나도 안 늘면 끝 (같은 묶음만 계속 와서 멈추지 않던 것)
    }
    // 연 뒤에 새로 친 턴도 (북마크 3 보내기 바로 전에) · 고친 턴은 새 글로 · 그 사이가 한 묶음보다 많이 벌어졌으면 처음부터 다시
    async function newest() {
        var f = await getJson(chatsUrl(S.uuid, S.size), 1), l = f && f.chats || [], add = l.filter(function (c) { return !S.seen[c.id]; }), by = {};
        if (l.length && add.length === l.length) { S.page = f; S.pool = []; S.seen = {}; return poolPut(f); }
        l.forEach(function (c) { by[c.id] = c; S.seen[c.id] = 1; });
        S.pool = add.concat(S.pool.map(function (c) { return by[c.id] || c; }));
    }
    var MAXT = 20000;
    // 북마크 1 · 2 · 3 공통: 위(옛날)로 더 읽는 고리 하나 — 모드마다 '언제 멈출지(enough)' · 보일 말(label)만 다름
    // 끝(has_next 없음) · 빈 묶음 · 2만 턴 · 새 턴 안 늘어남(older) 이면 어느 모드든 멈춤
    async function readOlder(enough, label) {
        var stop, halt = new Promise(function (r) { stop = r; }), own = !S.cut, mine = function () { S.halt = true; stop(); }; S.halt = false; S.stop = mine;
        if (own) cancel(S.stop);   // 읽는 중 취소 = 여기까지 받은 것만 (보내는 중이면 그쪽 취소가 같이 멈춤)
        try { while (!enough() && !S.halt && S.page.has_next && S.page.chats.length && S.pool.length < MAXT) { say(label()); await Promise.race([older(), halt]); } }
        finally { if (S.stop === mine) S.stop = null; if (own && S.cut === mine) cancel(null); }
    }
    // 취소 버튼 (받는 중 · 보내는 중에만 보임)
    function cancel(f) { S.cut = f; var b = root && root.querySelector('#cx'); if (b) b.hidden = !f; }
    async function fillN(n) {   // 1: 최근 n턴
        await readOlder(function () { return S.pool.length >= n; }, function () { return '최근 ' + n + '턴 받는 중… ' + S.pool.length + '턴'; });
        S.chats = S.pool.slice(0, n).reverse();
        S.how = '최근 ' + S.chats.length + '턴' + (S.halt ? ' · 취소해서 여기까지만' : '');
        S.end = !S.page.has_next && S.pool.length <= n;
    }
    // 3: 새 턴만 — 최근부터 읽다가 이미 있는 글이 STOP_RUN 턴 연속이면 멈춤 (그 위는 이미 사이트에 있음)
    // 열 때 = 이 기기 기억으로 · 보낼 때 = 사이트가 알려 준 것(KH · KI)까지 보고 다시 셈 (읽은 건 그대로 씀) · 앞에 읽던 게 있으면 그만두게 하고 이어서
    function fillNew(over) { if (S.stop) S.stop(); return S.fill = (S.fill || Promise.resolve()).catch(function () {}).then(function () { return fillNew1(over); }); }
    var PRE = 120;
    async function fillNew1(over) {
        var run = 0, i = 0, stop = false, out = [], seen = [], un = !KH_NOW && !S.asked && !learned() && (WH || !KH.size);   // un = 이 기기가 사이트랑 아직 안 맞춰 봄 → 뭐가 중복인지 몰라서 끝까지 읽게 됨 → 조금만 미리 읽어 두고(PRE · 아이폰은 사이트 창이 앞에 오면 이 탭이 느려져서) 보내기 누르면 목록을 받아 5턴 이어지는 데까지 읽음
        S.un = false;
        if (over && over()) return;
        await readOlder(function () {
            for (; i < S.pool.length && !stop; i++) {
                var c = S.pool[i], sk = known(c);
                // 같은 턴(id)이 이미 있으면 글이 조금 달라도 (케덕이 저장 뒤 답을 다듬음 · 고침) 있는 턴으로 셈 · 안 보냄 (고친 걸 다시 보내려면 북마크 1)
                if (sk || KI.has(String(c.id))) { seen.push(c); if (++run >= STOP_RUN && !taking()) stop = true; }
                else { run = 0; out.push(c); }
            }
            S.un = un && !seen.length && S.pool.length >= PRE;
            return stop || S.un;
        }, function () { return un && !seen.length ? '준비 중…' : '새 턴 찾는 중… ' + out.length + '턴 (읽은 ' + S.pool.length + ')' + (S.busy ? '' : ' · 이미 있는 글이 ' + STOP_RUN + '턴 이어지면 멈춰요 · 바로 보내기 눌러도 돼요').replace(taking() ? / · 이미 있는 글이.*/ : /$^/, ' · 가져올 턴을 찾느라 끝까지 읽어요'); });
        remember(seen);   // 사이트가 알려 줘서 안 '있는 턴'도 기억 → 다음엔 열자마자 여기서 멈춤
        if (un && !seen.length) S.un = true;
        S.dup = seen;
        S.chats = out.reverse();
        S.how = S.un ? '보내기 한 번이면 돼요 · ' + NAME + '에 이미 있는 턴은 빼고 새 턴만 저장해요 · 이 기기로 한 번 보내고 나면 다음부터는 열자마자 몇 턴인지 나와요' : S.halt ? '새 턴만 · 취소해서 여기까지만' : taking() ? '새 턴만 · 가져올 턴을 찾느라 대화 끝까지 읽음' : stop ? '새 턴만 (이미 있는 ' + STOP_RUN + '턴이 이어져서 멈춤)' + (WH || S.chats.length || KH_NOW ? '' : ' · ' + NAME + '에서 지운 턴이 있으면 보내기를 누르면 다시 맞춰 봐요') : '새 턴만 (끝까지 읽음 · 겹치는 턴이 이어진 데가 없어요)';
        S.end = true;
    }
    async function fillAll() {   // 2: 대화 전부
        await readOlder(function () { return false; }, function () { return '전부 받는 중… ' + S.pool.length + '턴'; });
        S.chats = S.pool.slice().reverse();   // 오래된 순
        S.how = S.halt ? '취소해서 여기까지만' : S.page.has_next && S.pool.length >= MAXT ? '최근 ' + MAXT + '턴까지만 (너무 많아서)' : '대화 전부'; S.end = true;
    }

    /* ---------- 글로 만들기 (복사 · 파일) ---------- */
    // 이야기 속 날짜: 상태창 '날짜' → 장면 정보 date → (없으면) 앞 턴의 날짜 이어받기 → 맨 앞은 실제 저장 날짜
    function pickDate(x) {
        var m = /(\d{4})\s*[-.\/년]\s*(\d{1,2})\s*[-.\/월]\s*(\d{1,2})/.exec(String(x || ''));
        return m ? m[1] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[3]).slice(-2) : '';
    }
    function storyDate(c) {
        var d = (c.content && c.content.data) || {}, w = d.player_widget_template_value || {};
        return pickDate(w['날짜'] || w.date || w.Date) || pickDate((d.inline_scene_context || {}).date) || pickDate((d.environment_state || {}).time);
    }
    function storyDates() {
        var out = [], last = '';
        S.chats.forEach(function (c) { var d = storyDate(c); if (d) last = d; out.push(d || last); });
        var first = out.find(Boolean) || '';   // 앞쪽에 날짜 없는 턴은 처음 나온 날짜로
        return out.map(function (d, i) { return d || first || kstDate(timeOf(S.chats[i])); });
    }
    // 상태창 → 글 (키: 값 · 여러 줄 값은 그대로)
    function statusText(c) {
        var w = c.content && c.content.data && c.content.data.player_widget_template_value;
        if (!w || typeof w !== 'object') return '';
        var ks = Object.keys(w).filter(function (k) { return w[k] != null && String(w[k]).trim() !== ''; });
        return ks.length ? ks.map(function (k) { var v = typeof w[k] === 'string' ? w[k] : JSON.stringify(w[k]); return k + ': ' + v; }).join('\n') : '';
    }
    function transcript() {
        var user = opts.userName.trim() || S.userName || '나', char = opts.charName.trim() || S.charName || '캐릭터';
        var fix = function (t) {
            if (!opts.comments) t = t.replace(/<!--[\s\S]*?-->/g, '');
            t = t.replace(/^[ \t]*\{\{img::[^}]*\}\}[ \t]*(\r?\n|$)/gm, '').replace(/\{\{img::[^}]*\}\}/g, '').replace(/\n{3,}/g, '\n\n').trim();
            if (opts.holder) t = t.replace(/\{\{\s*user\s*\}\}/gi, user).replace(/\{\{\s*char\s*\}\}/gi, char);
            return t;
        };
        var out = [], day = '', days = storyDates();
        S.chats.forEach(function (c, i) {
            var t = textOf(c), d = days[i];
            if (t.greeting && !opts.greeting) return;
            var q = fix(t.q), a = fix(t.a);
            if (!q && !a) return;
            if (d && d !== day) { day = d; out.push('=== ' + d + ' ===', ''); }
            if (q && q !== '...') { out.push('[' + user + ']', q, ''); if (opts.sep) out.push('-----', ''); }
            if (a) { out.push('[' + (opts.charName.trim() || t.name || char) + ']', a, ''); }
            var stx = opts.status ? statusText(c) : '';
            if (stx) out.push('[상태창]', stx, '');
            if (a && opts.sep) out.push('-----', '');
        });
        return out.join('\n').trim() + '\n';
    }
    function fname() {
        var dates = storyDates().filter(Boolean).sort();
        var n = (opts.charName.trim() || S.charName || 'caveduck').replace(/[\\/:*?"<>|\r\n]+/g, '_');
        return n + '_' + (dates.length ? dates[0] + '~' + dates[dates.length - 1] : kstDate(new Date().toISOString())) + '.txt';
    }
    async function copyText(t) {
        try { await navigator.clipboard.writeText(t); return true; } catch (e) {}
        var ta = document.createElement('textarea'); ta.value = t; ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
        document.body.appendChild(ta); ta.focus(); ta.select(); ta.setSelectionRange(0, t.length);
        var ok = false; try { ok = document.execCommand('copy'); } catch (e) {}
        ta.remove(); return ok;
    }
    async function exportFile() {
        var t = transcript(), name = fname();
        var file = new File([t], name, { type: 'text/plain' });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
            try { await navigator.share({ files: [file], title: name }); return say('내보냈어요'); }
            catch (e) { if (e && e.name === 'AbortError') return say(''); }
        }
        var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + t], { type: 'text/plain;charset=utf-8' }));
        a.download = name; document.body.appendChild(a); a.click(); a.remove();
        setTimeout(function () { URL.revokeObjectURL(a.href); }, 5000);
        say('파일로 저장했어요');
    }
    // 구조 확인: 가장 최근 턴의 원본 모양 (긴 글은 앞부분만) → Claude 한테 붙여넣기용
    function shape(v, depth) {
        if (depth > 6) return '…';
        if (typeof v === 'string') return v.length > 80 ? v.slice(0, 80) + '…(' + v.length + '자)' : v;
        if (Array.isArray(v)) return v.slice(0, 3).map(function (x) { return shape(x, depth + 1); }).concat(v.length > 3 ? ['…(' + v.length + '개)'] : []);
        if (v && typeof v === 'object') { var o = {}; for (var k in v) o[k] = shape(v[k], depth + 1); return o; }
        return v;
    }
    function probe() {
        var c = S.chats[S.chats.length - 1], g = S.chats.find(function (x) { return textOf(x).greeting; });
        return JSON.stringify({ url: location.pathname, turns: S.chats.length, how: S.how, session: shape(S.info, 0), latest: shape(c, 0), greeting: g ? shape(g, 0) : null }, null, 1);
    }

    /* ---------- 드림홈으로 보내기 ---------- */
    // 글 아닌 반복 데이터 덜어 내기 (드림홈 caveduck.js 의 slim 과 같게) · 글 · 상태창 값은 그대로
    var DROP = ['stream_request_id', 'client_request_id', 'original_answer_length', 'original_ltm_length', 'original_stm_length', 'player_widget_template_original_lengths', 'post_process_completed', 'dice_rolled', 'ltm_cadence', 'player_widget_template', 'player_widget_template_labels'];
    function slim(d) {
        if (!d || typeof d !== 'object') return d;
        d = Object.assign({}, d);
        DROP.forEach(function (k) { delete d[k]; });
        if (d.media && !(d.media.files || []).length) delete d.media;
        return d;
    }
    // 이름들 (채팅방 이름 = 드림홈 카드 제목 · 직접 친 이름은 이 방에 기억 → 다음에 자동으로 채움 · 케덕 이름으로 되돌리거나 비우면 잊음)
    function info() {
        var m = $('memo'), v = m ? m.value.trim() : '', k = 'cvd_room_' + S.uuid;
        if (m && S.uuid) try { if (v && v !== S.auto) localStorage.setItem(k, v); else localStorage.removeItem(k); } catch (e) {}
        return { charName: opts.charName.trim() || S.charName, userName: opts.userName.trim() || S.userName, memo: v, memoAuto: v && v === S.auto ? 1 : 0 };
    }
    function packet(list, tks) {
        var one = function (c) {
            var d = c.content && c.content.data, up = c.updated_at || (c.content && c.content.updated_at) || '';
            return up ? { id: c.id, at: timeOf(c), up: up, data: slim(d) } : { id: c.id, at: timeOf(c), data: slim(d) };
        }, tt = [], at = {};
        var tk = (tks || []).map(function (x) { var i = at['#' + x[2].id]; if (i == null) { i = at['#' + x[2].id] = tt.length; tt.push(one(x[2])); } return [x[0], x[1], i]; });
        return Object.assign({ g: DEST, groups: GROUPS }, info(), {
            type: 'cvd-data', v: 1, uuid: S.uuid, url: S.url, mode: MODE, want: KH.size || learned() ? 0 : 1,
            grabbed_at: new Date().toISOString(),
            ov: Object.assign({ r: MODE === 'new' ? S.chats.length + (S.dup || []).length : S.chats.length }, overlap()),   // 안 보낸 겹친 턴 (드림홈 작업 타임라인 자세히 보기)
            // 상태창 틀(HTML 2만 자 · 매 턴 같음)은 턴마다 넣지 않고 가장 최근 것 하나만 따로 · 상태창 값은 턴에 그대로
            widget: list.reduce(function (w, c) { var d = c.content && c.content.data; return d && d.player_widget_template ? { template: d.player_widget_template, labels: d.player_widget_template_labels || null } : w; }, null),
            turns: list.map(one)
        }, tk.length ? { take: tk, tt: tt } : {});
    }
    function send() {
        // 북마크 3: 먼저 사이트를 열어 '이미 있는 턴' 지문을 받고 (phase known) → 거기서 멈출 때까지 더 읽고 → 보냄 (phase data)
        // 방(uuid)이 아니라 글로 보니까 처음 보는 분기 방 · 메인방 · 다른 기기에서 보낸 것도 이미 있는 데서 멈춤
        var force = S.force; S.force = false;
        var NEWK = MODE === 'new' && !force, ASK = NEWK || !force && !WH;   // ASK = 지금 사이트에 있는 턴부터 물어봄 (드림홈은 북마크 1 · 2 도 · 기기 기억만 믿으면 드림홈에서 지운 턴을 계속 중복으로 침)
        if (!NEWK && !S.chats.length) { unbusy(); return; }
        var rid = Date.now().toString(36) + Math.random().toString(36).slice(2, 8);   // 이번 보내기 번호: 사이트가 같은 걸 두 번 저장하지 않게 · 중간에 사라지면 다시 보냄
        var list = [], skip = 0, skipTxt = '', pk = null, tks = [];
        // 중복은 맨 처음에 (북마크 1 · 2 · 3 같이): 이미 보낸 · 이미 있는 글(지문 = 내 말 + 답)은 빼고 보냄
        // 케덕에서 고치거나 다시 뽑은 턴은 글이 달라서 그대로 감 · 사이트도 받은 뒤 한 번 더 견줘서 바뀐 게 없으면 아무것도 안 씀
        function build() {
            list = force ? S.chats : S.chats.filter(function (c) { return !known(c); }); skip = S.chats.length - list.length;
            skipTxt = skip && !taking() ? ' · 이미 보낸 ' + skip + '턴은 뺐어요' : '';
            tks = takes(); pk = packet(list, tks); pk.rid = rid; if (gotH) pk.kh = 1;
        }
        if (!ASK) {
            build();
            if (!list.length) { unbusy(); $('msg').innerHTML = esc('보낼 새 턴이 없어요 · ' + skip + '턴 다 이미 ' + NAME + '에 보냈어요') + '<br><button class="m" data-a="force">그래도 다시 보내기</button>'; return; }
        }
        if (NEWK && S.stop) S.stop();   // 열 때 읽던 건 멈추고, 사이트에 있는 턴을 받은 뒤 이어서
        var phase = ASK ? 'known' : 'data', readyN = 0, reloaded = false, gotH = false;
        var reAt = 0, done = false, tries = 0, sent = 0, heard = 0, tick = 0, lastSend = 0;
        var w = window.open(fresh(), WIN);
        if (!w) { unbusy(); say('새 창이 막혔어요. 다시 눌러 주세요.'); return; }
        $('pg').firstChild.style.width = '0'; say(NAME + ' 여는 중… (잠금이 있으면 풀어 주세요)' + (ASK ? ' · 이미 있는 턴부터 확인해요' : ' · 저장될 때까지 기다려 주세요')); bar(0.02);
        function post(src, origin) { lastSend = Date.now(); if (!sent) Object.assign(pk, info()); src.postMessage(pk, origin); say(NAME + (DEST ? ' · ' + destName(DEST) : '') + '에 ' + list.length + '턴 보내는 중…' + (tks.length ? ' · ' + tks.length + '턴 가져오기' : '') + (sent++ ? ' (다시 보냄)' : '') + skipTxt + ' · 저장될 때까지 기다려 주세요'); bar(0.05); }
        // 묶음(AU)을 모르는 예전 화면: 그대로 보내면 기본에 섞이니까 안 보내고 한 번 새로 엶 → 그래도면 멈춤
        function stale() {
            if (reAt && Date.now() - reAt < 9000) return;   // 새로 여는 중에 온 예전 답
            if (!reloaded || !reAt) { reloaded = true; reAt = Date.now(); readyN = 0; tries = 0; say(NAME + ' 창이 예전 화면이라 새로 여는 중…'); try { w.location.replace(fresh()); } catch (er) {} return; }
            done = true; cleanup(); bar(-1); say(NAME + '이 아직 예전 화면이라 안 보냈어요 · ' + destName(DEST) + ' 턴이 기본에 섞이지 않게요 · 그 창을 새로고침하고 다시 눌러 주세요');
        }
        // 사이트가 알려 준 지문 받음 (h 없음 = 예전 사이트 → 이 기기 기억으로만)
        async function gotKnown(h, src, origin, ids, cap, t, w0, lg) {
            phase = 'wait';
            if (h && !WH && cap >= 3) { SENT = new Set(); KH_NOW = true; remember([]); }   // 드림홈이 지금 있는 턴을 전부 알려 줌 → 예전 기억은 버림 (지운 턴이 다시 들어가게)
            setHist(lg, t || Date.now()); drawHist();
            if (h) { keepKH(h, ids || [], t, w0); learned(1); gotH = true; } else S.asked = true;
            say(h ? NAME + '에 이미 있는 턴 ' + h.length + '개 확인 · 새 턴 찾는 중…' : '새 턴 찾는 중…');
            if (NEWK) try { await S.loaded; await newest().catch(function () {}); await fillNew(function () { return done; }); }
            catch (er) { if (done) return; done = true; cleanup(); bar(-1); return say('케덕에서 못 읽었어요: ' + (er && er.message || er)); }
            if (done) return; if (NEWK) render(); else drawWhere(); build();
            if (!list.length && !tks.length) { done = true; cleanup(); bar(1); say('보낼 새 턴이 없어요 · 이미 다 ' + NAME + '에 있어요'); if (!NEWK) $('msg').innerHTML += '<br><button class="m" data-a="force">그래도 다시 보내기</button>'; try { w.close(); } catch (er) {} return; }
            phase = 'data'; heard = Date.now(); post(src, origin);
        }
        function onMsg(e) {
            if (SITES.indexOf(e.origin) < 0 || !e.data || typeof e.data !== 'object' || done) return;
            var d = e.data; if (d.rid && d.rid !== rid) return;
            heard = Date.now();
            if (d.type === 'cvd-error') { done = true; cleanup(); bar(-1); return say((/^취소/.test(d.msg) ? '' : phase === 'data' ? '저장 실패: ' : '확인 실패: ') + d.msg); }
            if (phase !== 'data') {
                if (phase !== 'known') return;
                if (d.type === 'cvd-progress' && d.kh && ((d.g || '') !== DEST || (DEST && !WH && !(d.cap >= GCAP)))) return stale();
                if (d.type === 'cvd-progress' && d.kh && d.groups) syncG(d.groups);
                if (d.type === 'cvd-progress' && d.kh && typeof d.k === 'string') setKey(d.k);   // 다음부터 열자마자 새 턴 수
                if (d.type === 'cvd-progress' && d.kh) return gotKnown(Array.isArray(d.h) ? d.h : [], e.source, e.origin, Array.isArray(d.ids) ? d.ids : [], d.cap, d.t, d.w, d.lg);
                if (d.type === 'cvd-progress') { tries = 0; return say(d.msg); }
                // 예전 사이트는 물어봐도 ready 만 함 (처음 열릴 때 한 번 오는 ready 말고 또 오면)
                if (d.type === 'cvd-ready' && ++readyN >= 3) {
                    if (!reloaded) { reloaded = true; readyN = 0; tries = 0; say(NAME + ' 창이 예전 화면이라 새로 여는 중…'); try { w.location.replace(fresh()); } catch (er) {} return; }   // 예전 코드 → 새로 읽게 한 번
                    if (DEST) return stale();
                    return gotKnown(null, e.source, e.origin);
                }
                return;
            }
            // ready = 사이트가 이번 것을 모름 (처음 · 또는 잠금 풀리기 전에 보낸 게 사라짐) → 보냄 (사이트는 rid 로 한 번만 저장)
            if (d.type === 'cvd-ready' && DEST && !(d.g >= GCAP)) return stale();
            if (d.type === 'cvd-ready' && Date.now() - lastSend > 3000) post(e.source, e.origin);
            if (d.type === 'cvd-progress') { tries = 0; say(d.msg); if (d.p != null) bar(d.p); }
            if (d.type === 'cvd-saved' && d.groups) syncG(d.groups);
            if (d.type === 'cvd-saved' && d.mvg != null && d.mvg !== DEST) { setDest(d.mvg, true); destRow(); }   // 사이트에서 방째 옮긴 방 → 여기 '백업할 곳'도
            if (d.type === 'cvd-saved') { done = true; cleanup(); bar(1); if (MODE === 'new') { S.how = '방금 보낸 턴 · 더 치고 보내기를 누르면 새로 친 것만 가요'; render(true); } remember(S.chats.concat((d.known || []).map(function (g) { return { sig: g }; }))); if (d.known) learned(1); say(NAME + (DEST ? ' · ' + destName(DEST) : '') + (d.none ? '에 이미 다 있어요 · 아무것도 안 썼어요' : '에 저장했어요 · 새로 ' + d.added + '턴' + (d.changed ? ' · 바뀐 ' + d.changed + '턴' : '')) + ' · 중복 ' + d.same + '턴' + (d.ext ? ' · 메인 · 다른 방과 겹쳐서 뺀 ' + d.ext + '턴' : '') + (d.dup ? ' · 글이 같은 ' + d.dup + '턴은 하나로' : '') + skipTxt + (tks.length ? (d.took ? ' · 가져온 ' + d.took.n + '턴' + (d.took.ep ? ' (화로 묶인 ' + d.took.ep + '턴은 원래 방에 그대로)' : '') + (d.took.left ? ' · 못 찾은 ' + d.took.left + '턴' : '') : ' · 가져오기는 안 됐어요 (' + NAME + ' 창이 예전 화면이에요 · 새로고침하고 다시 해 주세요)') : '')); if (d.took) { S.take = {}; $('wh').hidden = true; } if (d.added || d.changed || d.took && d.took.n) { var hm = HIST.m || {}; hm[S.uuid] = [[new Date().toISOString().slice(0, 16), { recent: 'r', all: 'a', 'new': 'n' }[MODE], d.added || 0, d.changed || 0, d.took && d.took.n || 0, NAME + (DEST ? ' · ' + destName(DEST) : ''), 0]].concat(hm[S.uuid] || []).slice(0, 10); setHist(hm, Date.now()); drawHist(); } }
        }
        function hello() {   // 어느 주소로 열렸든 · 북마크 3 첫 단계면 '이미 있는 턴' 물어보기 (사이트는 rid 로 한 번만 셈 · 물어볼 때마다 진행/결과)
            var m = { type: 'cvd-hello', rid: rid };
            if (phase === 'known') { m.ask = 'known'; m.uuid = S.uuid; if (DEST) m.g = DEST; m.charName = opts.charName.trim() || S.charName; }
            SITES.forEach(function (o) { try { w.postMessage(m, o); } catch (e) {} });
        }
        var iv = setInterval(function () {
            if (done) return;
            if (w.closed) { done = true; cleanup(); if (S.stop) S.stop(); sent ? say(NAME + ' 창이 닫혔어요 · 저장이 끝났는지 ' + NAME + '에서 확인해 주세요') : fallback(); return; }
            if (phase === 'wait') return;
            if (sent) {   // 보낸 뒤: 조용하면 가끔 물어봄 → 사이트가 저장 중이면 진행 · 끝났으면 결과 · 못 받았으면 ready (→ 다시 보냄)
                var q = Date.now() - heard;
                if (q > 4000 && ++tick % 4 === 0) hello();
                if (q > 60000) say(NAME + ' 창에서 답이 없어요 · 그 창을 열어 잠금 · 토큰을 확인하거나, 취소하고 다시 눌러 주세요');
                return;
            }
            if (++tries > 400) { done = true; cleanup(); fallback(); return; }
            hello();
        }, 700);
        function cleanup() { clearInterval(iv); window.removeEventListener('message', onMsg); unbusy(); cancel(null); }
        window.addEventListener('message', onMsg);
        cancel(function () {   // 취소: 사이트에도 그만하라고 알림
            if (done) return; done = true; if (S.stop) S.stop();
            SITES.forEach(function (o) { try { w.postMessage({ type: 'cvd-stop', rid: rid }, o); } catch (e) {} });
            cleanup(); $('pg').hidden = true; if (S.chats) render(); say('취소했어요' + (sent ? ' · 그 전에 저장된 턴은 그대로 있어요' : ''));
        });
        function fallback() {
            // 자동 전달이 안 됐을 때: 백업 내용을 복사해서 드림홈 → 케덕 백업 → 붙여넣기 (복사는 버튼을 눌러야 됨)
            if (!pk) build();
            $('pg').hidden = true; if (!list.length && !tks.length) return say(NAME + ' 창이 닫혔어요 · 다시 눌러 주세요');
            S.pk = pk;
            $('msg').innerHTML = '자동으로 못 보냈어요. <button class="m" data-a="pk">백업 내용 복사</button> 눌러서 ' + NAME + ' → 케덕 백업 → 붙여넣기에 넣어 주세요.';
        }
    }

    /* ---------- 패널 ---------- */
    var host = document.createElement('div'); host.id = 'cvd-grab';
    host.style.cssText = 'position:fixed;top:10px;right:10px;z-index:2147483647;';
    var root = host.attachShadow ? host.attachShadow({ mode: 'open' }) : host;
    var I = UI.ico;
    // 브금 창처럼: 하얀 카드 · 검은 알약 버튼 · 접으면 동그라미 (누르면 다시 펼침)
    root.innerHTML = '<style>' +
        UI.css +
        '</style><div class="w" id="w"><button class="dot" data-a="unfold" aria-label="케덕 백업 펼치기">' + I.send + '<em id="cnt">…</em></button><div class="p">' +
        '<div class="h"><b>케덕 백업</b><button class="r re" data-a="re" aria-label="새로고침 (새 턴 다시 읽기)">' + I.re + '</button><button class="r" data-a="fold" aria-label="접기">' + I.fold + '</button><button class="r" data-a="x" aria-label="닫기">' + I.x + '</button></div>' +
        '<button class="ds" id="ds" data-a="dest"></button><div class="st" id="st">준비 중…</div><details class="lg" id="lg" hidden></details><div class="wh" id="wh" hidden></div><div class="ch" id="ch" hidden></div>' +
        '<div class="ic"><button data-a="copy"><i>' + I.copy + '</i>복사</button><button data-a="send" class="main"><i>' + I.send + '</i>' + NAME + ' 보내기</button><button data-a="file"><i>' + I.file + '</i>파일</button><button data-a="probe"><i>' + I.probe + '</i>구조 확인</button></div>' +
        (WH ? '' : '<input id="memo" type="text" placeholder="채팅방 이름 (케덕 방 이름이 저절로)" style="display:block;width:100%;box-sizing:border-box;margin:8px 0 0;padding:8px 10px;border:1px solid rgba(0,0,0,.12);border-radius:10px;font:inherit;font-size:16px;background:transparent;color:inherit">') +
        '<div class="msg" id="msg"></div><div class="pg" id="pg" hidden><i></i></div><button class="m cx" id="cx" data-a="cx" hidden>취소</button>' +
        '<details><summary>옵션 ›</summary>' +
        '<label>유저 이름<input type="text" data-o="userName" placeholder="비우면 페르소나"></label>' +
        '<label>캐릭터 이름<input type="text" data-o="charName" placeholder="비우면 자동"></label>' +
        '<label>첫 인사말 포함<input type="checkbox" data-o="greeting"></label>' +
        '<label><span><code>{{user}}</code> <code>{{char}}</code> 이름으로</span><input type="checkbox" data-o="holder"></label>' +
        '<label><span>주석 <code>&lt;!-- --&gt;</code> 포함</span><input type="checkbox" data-o="comments"></label>' +
        '<label><span>상태창 포함</span><input type="checkbox" data-o="status"></label>' +
        '<label><span>구분선 <code>-----</code></span><input type="checkbox" data-o="sep"></label>' +
        '<small style="display:block;color:#8a8a8e;font-size:10.5px;padding:2px">옵션은 복사·파일에만 · ' + NAME + '에는 원본 그대로</small>' +
        '</details></div></div><div id="pk" class="pk" hidden style="display:none"></div>';
    document.body.appendChild(host);
    try { if (localStorage.getItem('cvd_grab_fold')) root.querySelector('#w').classList.add('fold'); } catch (e) {}
    host._off = function () { if (S.stop && S.cut === S.stop) S.stop(); };   // 읽는 중이면 그만 (보내는 중이면 그대로)
    ['keydown', 'keyup', 'keypress'].forEach(function (t) { root.addEventListener(t, function (e) { e.stopPropagation(); }); });   // 이름 치는 글쇠를 케덕 단축키가 못 듣게
    DRAG(host, [root.querySelector('.h'), root.querySelector('.dot')]);
    var $ = function (id) { return root.querySelector('#' + id); };
    function say(t) { $('msg').textContent = t || ''; }
    // 보내기 진행 막대 (사이트가 알려 주는 0~1 · -1 = 실패)
    function bar(p) { var g = $('pg'); g.hidden = false; g.classList.toggle('err', p < 0); g.firstChild.style.width = (p < 0 ? 100 : Math.round(Math.max(parseFloat(g.firstChild.style.width) / 100 || 0, Math.min(1, p)) * 100)) + '%'; }
    /* 백업할 곳 고르는 창 (기본 팝업 아님): 고르기 · 이름 바꾸기 · 삭제(목록에서만) · 추가 */
    function destRow() { var b = $('ds'); if (b) b.innerHTML = '<span>백업할 곳</span><b>' + esc(PICKED || !WH ? destName(DEST) : '보낼 때 고르기') + '</b>' + I.down; drawWhere(); }
    function syncG(list) { setGroups(list); destRow(); }
    var PICKER = PK({ box: $('pk'), I: I, name: NAME, free: WH ? '추가' : '따로 하나 더', base: BASE, groups: function () { return GROUPS; }, set: setGroups, cur: function () { return PICKED || !WH ? DEST : null; }, draw: destRow,
        gone: async function (v) { if (DEST === v) { PICKED = false; setDest(''); destRow(); await refill(); } },
        go: async function (v, then) {
            var same = PICKED && DEST === v;
            if (!same) { setDest(v, true); destRow(); }
            if (then) return then();   // 바로 보내기: 기다리지 않고 (아이폰은 누른 뒤 기다리면 새 창을 막음) · 새 턴은 보내기가 다시 셈
            if (!same) await refill();
        } });
    var openPick = PICKER.open;
    async function refill() { if (!WH || MODE !== 'new' || !S.pool) return; try { await fillNew(); render(); } catch (e) { say('오류: ' + (e && e.message || e)); } }   // 갠홈 북마크 3: 고른 곳 기준으로 새 턴 다시 셈 (드림홈은 어디든 같음)
    destRow();
    function render(quiet) {   // quiet = 보내는 중 (진행 글을 지우지 않게)
        var dates = storyDates().filter(Boolean).sort();
        var range = dates.length ? (dates[0] === dates[dates.length - 1] ? dates[0] : dates[0] + ' ~ ' + dates[dates.length - 1]) : '날짜 정보 없음';
        $('cnt').textContent = S.un ? '?' : S.chats.length;
        $('st').innerHTML = '<b>' + (S.un ? '새 턴만 보내기' : S.chats.length + '턴') + '</b>' + (S.charName ? ' <span style="color:#8a8a8e">· ' + esc(S.charName) + '</span>' : '') + '<small>' + (S.un ? S.how : esc(range) + ' · ' + S.how + ' · 날짜는 상태창 기준') + '</small>';
        var ch = $('ch'); ch.hidden = MODE !== 'recent';
        if (MODE === 'recent') ch.innerHTML = '<span>' + (S.screen && S.want === Math.max(10, S.screen) ? '화면에 불러온 만큼' : '최근') + ' ' + S.chats.length + '턴</span>' +
            (S.chats.length > 10 ? '<button data-a="less">−10</button>' : '') +
            (S.end ? '<span>끝까지 받았어요</span>' : '<button data-a="more" class="on">+10 더보기</button>');
        drawHist(); drawWhere();
        if (!quiet) say('');
    }
    // 겹치는 곳 (어느 방 · 어느 달에 이미 있나) · 누르면 드림홈에서 그 턴이 열림 · 3 = 읽다가 만난 이미 있는 턴 · 1 · 2 = 받은 턴 중 이미 있는 것
    // → { n 겹친 턴, f 그중 턴 번호만 같고 글은 다른 것 (다시 뽑음 · 고침), m 자리를 모르는 것 (이 기기 기억), p [[경로, 턴 수, 여는 주소]…] 많은 곳부터 }
    function overlap(hits) {
        var list = MODE === 'new' ? S.dup || [] : (S.chats || []).filter(known), by = {}, o = { n: list.length, f: 0, m: 0 };
        list.forEach(function (c) {
            var t = sigStr(c), x = t && KW.get(hsh(t)) || [], a = x.concat(KW.get('#' + c.id) || []), got = {};
            if (!a.length) o.m++; else if (t && !x.length) o.f++;
            a.forEach(function (v) { if (got[v[0]]) return; got[v[0]] = 1; if (hits) hits(c, v); (by[v[0]] = by[v[0]] || { n: 0, id: v[1] }).n++; });
        });
        o.p = Object.keys(by).sort(function (a, b) { return by[b].n - by[a].n; }); if (hits) hits.k = o.p;
        o.p = o.p.map(function (k) { return [KP[k].n, by[k].n, KP[k].r ? KP[k].r + by[k].id : '']; });
        return o;
    }
    /* 겹치는 턴 가져오기 (드림홈만): 고른 곳만 · 보낼 때 그 턴들이 이 방으로 옮겨지고 원래 방에선 빠짐 (사이트 take.js) · MAIN · 토끼굴 AU · 지금 이 방은 못 고름 */
    function keyOf(p) { return p.r + p.n; }
    // 지금 보낼 방 id (사이트 groups.js gid 와 똑같게) → 예전 목록(s · o 없음)이어도 '이 방'인지 앎
    function roomId(g) {
        g = g == null ? DEST : g; if (!g) return S.uuid;
        var s = g + '|' + String(S.uuid).toLowerCase(), h = '';
        for (var k = 0; k < 4; k++) { var a = (0x811c9dc5 ^ Math.imul(k + 1, 0x9e3779b1)) >>> 0; for (var i = 0; i < s.length; i++) { a = Math.imul(a ^ s.charCodeAt(i), 16777619); a ^= a >>> 15; } h += ('0000000' + (a >>> 0).toString(16)).slice(-8); }
        return h.slice(0, 8) + '-' + h.slice(8, 12) + '-' + h.slice(12, 16) + '-' + h.slice(16, 20) + '-' + h.slice(20);
    }
    function mine(p) { return p.r.split('/')[1] === roomId() || p.s === S.uuid && (p.o || '') === DEST; }
    function canTake(p) { return !WH && !!p && /^b\//.test(p.r) && !mine(p); }
    function taking() { return !WH && Object.keys(S.take).length > 0; }
    function takes() {   // → [[원래 방, 그 방 턴 id, 케덕 턴]…]
        var out = [];
        if (taking()) overlap(function (c, v) { var p = KP[v[0]]; if (canTake(p) && S.take[keyOf(p)]) out.push([p.r.split('/')[1], String(v[1]), c]); });
        return out;
    }
    function hist() {   // 이 대화방 기록 (예전 묶음 방은 대화방 uuid 를 안 적어 둬서 방 id 로도 찾음)
        var m = HIST.m || {}, out = []; if (!S.uuid) return out;
        [''].concat((GROUPS || []).map(function (g) { return g.id; })).map(roomId).filter(function (u, i, a) { return a.indexOf(u) === i; }).forEach(function (u) { if (Array.isArray(m[u])) out = out.concat(m[u]); });
        return out.sort(function (a, b) { return a[0] < b[0] ? 1 : -1; });
    }
    function drawHist() {
        var el = $('lg'); if (!el) return; var l = hist(); el.hidden = !l.length; if (!l.length) return;
        el.innerHTML = UI.hist(l);
    }
    function drawWhere() {
        var el = $('wh'); if (!el) return;
        var hit = function () {}, ks = overlap(hit).p, tk = takes().length;
        el.hidden = !ks.length; if (!ks.length) return;
        el.innerHTML = UI.where(ks.map(function (k, i) { var p = KP[hit.k[i]], can = canTake(p); return { n: k[0], c: k[1], u: k[2] ? HOME.replace(/#.*/, '#cvt=' + k[2]) : '', k: can ? keyOf(p) : '', on: can && !!S.take[keyOf(p)] }; }), tk);
    }
    function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
    root.querySelectorAll('[data-o]').forEach(function (el) {
        var k = el.dataset.o;
        if (el.type === 'checkbox') el.checked = !!opts[k]; else el.value = opts[k] || '';
        el.addEventListener(el.type === 'checkbox' ? 'change' : 'input', function () { opts[k] = el.type === 'checkbox' ? el.checked : el.value; saveOpts(); });
    });
    // 케덕에서 다른 방으로 옮겼나 (패널엔 앞 방 턴이 남아 있어서 그대로 보내면 헷갈림)
    function moved() { var u = location.href.toLowerCase(); return !!S.uuid && u.indexOf(S.uuid) < 0 && u.search(/[0-9a-f]{8}-[0-9a-f]{4}-/) >= 0; }
    root.addEventListener('click', async function (e) {
        var b = e.target.closest('[data-a]'); if (!b) return;
        var a = b.dataset.a;
        if (a === 'x') { host._off(); return host.remove(); }
        if (a === 'cx') return S.cut && S.cut();
        if (S.busy && a !== 'fold' && a !== 'unfold') return say('앞에 누른 게 아직 처리 중이에요 · 잠깐만요');
        if ((a === 'send' || a === 'force' || a === 'dest') && moved()) return say('다른 화면으로 옮겼어요 · 보낼 대화방에서 위 ↻ 를 눌러 주세요');
        if (a === 'dest') return S.uuid ? openPick() : say('대화방 확인 중이에요 · 잠깐만요');
        if (!PICKED && (a === 'send' || a === 'force')) return S.uuid ? openPick(function () { root.querySelector('[data-a="send"]').click(); }) : null;   // 처음 보는 방: 어디로 보낼지 먼저
        var long = a === 'more' || a === 'less' || a === 'send' || a === 'force' || a === 'copy' || a === 'file' || a === 'pk' || a === 'probe' || a === 're' || a === 'take';
        if (long) { S.busy = true; S.busyBtn = b; b.classList.add('busy'); $('w').classList.add('busy'); }
        try {
            if (a === 'fold' || a === 'unfold') { var f = a === 'fold'; $('w').classList.toggle('fold', f); try { localStorage.setItem('cvd_grab_fold', f ? '1' : ''); } catch (er) {} return; }
            if (a === 're') { try { await reload(); } catch (er) { $('st').textContent = er.message || String(er); say(''); } return; }
            if (a === 'take') {   // 겹치는 곳 고르기 · 3 은 하나라도 고르면 끝까지 읽어서 겹치는 턴을 다 찾음 (다 풀면 다시 5턴에서 멈춤)
                var was = taking(), tkk = b.dataset.k; if (S.take[tkk]) delete S.take[tkk]; else S.take[tkk] = 1;
                if (MODE === 'new' && S.page && was !== taking()) { drawWhere(); await fillNew(); render(); } else drawWhere();
                return;
            }
            if (a === 'more') { await fillN(S.want = S.chats.length + 10); return render(); }
            if (a === 'less') { await fillN(S.want = Math.max(10, S.chats.length - 10)); return render(); }
            if (a === 'pk') return say((await copyText(JSON.stringify(S.pk))) ? '복사했어요 · ' + NAME + ' → 케덕 백업 → 붙여넣기' : '복사가 안 됐어요');
            if (a === 'send' && MODE === 'new' && !S.page) return say('대화방 확인 중이에요 · 잠깐만요');
            if (S.un && (a === 'copy' || a === 'file' || a === 'pk')) return say('이 기기는 아직 뭐가 중복인지 몰라요 · 한 번 보낸 다음에 눌러 주세요');
            if (!S.chats.length && !(a === 'send' && MODE === 'new')) return say(S.stop ? '아직 읽는 중이에요 · 아래 취소를 누르면 여기까지만 쓸 수 있어요' : S.uuid && !S.how ? '대화방 확인 중이에요 · 잠깐만요' : '받은 대화가 없어요');
            if (a === 'copy') say((await copyText(transcript())) ? '복사했어요 · ' + S.chats.length + '턴' : '복사가 안 됐어요');
            if (a === 'file') await exportFile();
            if (a === 'send') send();
            if (a === 'force') { S.force = true; send(); }   // 이미 보낸 것도 전부 (사이트에서 지웠을 때 등)
            if (a === 'probe') say((await copyText(probe())) ? '구조를 복사했어요 · Claude 한테 붙여넣어 주세요' : '복사가 안 됐어요');
        } catch (err) { say('오류: ' + (err && err.message || err)); }
        finally { if (long && a !== 'send' && a !== 'force') unbusy(); }   // 드림홈 보내기는 저장이 끝날 때까지
    });
    function unbusy() { S.busy = false; if (S.busyBtn) S.busyBtn.classList.remove('busy'); S.busyBtn = null; $('w').classList.remove('busy'); }
    (S.loaded = load()).catch(function (err) { $('st').textContent = err.message || String(err); say(''); });
})();
