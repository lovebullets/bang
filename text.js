/* ==========================================================================
   text.js — 본문 글(.txt) → 화면 (white caveduck 글 기호 + bang 덧붙임)
   형식은 data/README.md. 빈 줄 = 문단 나누기 · 이어진 나레이션 줄은 한 문단.
   window.bangText.render(글, { chars, me }) → { html, blocks:[html 블록 원문] }
   ========================================================================== */
(function () {
    'use strict';
    function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

    var OK_CSS = /^(color|background-color|background|font-size|font-weight|padding|border-radius)$/;
    function safeStyle(st) {
        return String(st || '').split(';').map(function (x) { return x.split(':'); }).filter(function (x) {
            return x.length === 2 && OK_CSS.test(x[0].trim()) && /^[#\w\s.,()%-]+$/.test(x[1].trim());
        }).map(function (x) { return x[0].trim() + ':' + x[1].trim(); }).join(';');
    }
    function safeUrl(u) {
        u = String(u || '').trim();
        return /^(https?:\/\/|data\/images\/)/i.test(u) ? u : '';
    }

    // 줄 안 꾸미기: **굵게** <i>기울임</i> *기울임* ++밑줄++ ~~취소~~ ==형광== <span style="…">
    function tagOf(o) { return o.charAt(0) === '<' ? 'span' : o.split('|')[0]; }
    function openOf(o) { if (o.charAt(0) === '<') return o; var p = o.split('|'); return '<' + p[0] + (p[1] ? ' class="' + p[1] + '"' : '') + '>'; }
    function inline(s) {
        var out = '', open = [], i = 0, m;
        var closeTo = function (k) {   // k 번째까지 닫고, 그 위에 열려 있던 건 다시 열기
            var again = open.slice(k + 1);
            for (var a = open.length - 1; a >= k; a--) out += '</' + tagOf(open[a]) + '>';
            open.length = k;
            again.forEach(function (o) { out += openOf(o); open.push(o); });
        };
        var tog = function (key) {
            var k = open.lastIndexOf(key);
            if (k > -1) closeTo(k); else { out += openOf(key); open.push(key); }
        };
        var raw = /^[+\-\s]*\+[+\-\s]*$/.test(s);   // + 와 - 만 있는 줄은 밑줄 기호로 안 봄 (caveduck.js runs 와 같게)
        while (i < s.length) {
            var r = s.slice(i);
            if (r.startsWith('**')) { tog('b'); i += 2; continue; }
            if (!raw && r.startsWith('++')) { tog('u'); i += 2; continue; }
            if (r.startsWith('~~')) { tog('s'); i += 2; continue; }
            if (r.startsWith('==')) { tog('mark'); i += 2; continue; }
            if (r.charAt(0) === '*' && (open.indexOf('i|n') > -1 || /^\*[^*\s]/.test(r) && r.indexOf('*', 1) > 1)) { tog('i|n'); i += 1; continue; }
            if ((m = /^<(\/?)(b|i|u|s|strong|em)\s*>/i.exec(r))) {
                var t = { strong: 'b', em: 'i' }[m[2].toLowerCase()] || m[2].toLowerCase();
                if (!m[1] ? open.indexOf(t) < 0 : open.indexOf(t) > -1) tog(t);
                i += m[0].length; continue;
            }
            if ((m = /^<span\s+style\s*=\s*["']([^"']*)["']\s*>/i.exec(r))) {
                var o = '<span style="' + esc(safeStyle(m[1])) + '">'; out += o; open.push(o); i += m[0].length; continue;
            }
            if ((m = /^<\/span\s*>/i.exec(r))) {
                var k = -1; for (var a = open.length - 1; a >= 0; a--) if (open[a].charAt(0) === '<') { k = a; break; }
                if (k > -1) closeTo(k);
                i += m[0].length; continue;
            }
            if ((m = /^!\[([^\]]*)\]\(([^)\s]+)\)/.exec(r))) {
                var u = safeUrl(m[2]);
                out += u ? '<img class="tx-img-i" data-src="' + esc(u) + '" alt="' + esc(m[1]) + '">' : esc(m[0]);
                i += m[0].length; continue;
            }
            if ((m = /^https?:\/\/[^\s<>"')\]]+/.exec(r))) {
                out += '<a href="' + esc(m[0]) + '" target="_blank" rel="noopener noreferrer">' + esc(m[0]) + '</a>'; i += m[0].length; continue;
            }
            out += esc(r.charAt(0)); i++;
        }
        for (var z = open.length - 1; z >= 0; z--) out += '</' + tagOf(open[z]) + '>';
        return out;
    }

    // 나레이션 문단을 끊는 줄 (다른 덩어리의 시작)
    var SPECIAL = /^(```|\+\+\+(\s|$)|-{3,}$|\*{3,}$|_{3,}$|#{1,3}(?!#)\S|#{1,3}\s|@@|!\[[^\]]*\]\([^)\s]+\)$|♪\s|>(\s|$)|\[[^:\]\n]{1,20}[:：]|[\-•]\s|\*\s)/;
    var ROLE_NOW = null;
    function isSpecial(t) { return SPECIAL.test(t) || (ROLE_NOW && ROLE_NOW.test(t)); }
    function render(src, opt) {
        opt = opt || {};
        var chars = opt.chars || {}, me = (opt.me || []).map(function (x) { return String(x).replace(/\s/g, ''); });
        var names = ['민트', '핑크', '모브'].concat(Object.keys(chars).filter(function (k) { return /^[^\s:：\[\]*#>@]{1,12}$/.test(k); }));
        names = names.filter(function (v, i) { return names.indexOf(v) === i; });
        var ROLE = new RegExp('^(' + names.map(function (n) { return n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }).join('|') + ')\\s*[:：]\\s?');
        var CLS = { 민트: 'm', 핑크: 'p', 모브: 'o' };
        ROLE_NOW = ROLE;
        if (chars['핑크'] && chars['핑크'].name) me.push(chars['핑크'].name.replace(/\s/g, ''));
        var meSet = me.concat(['민정', '김민정', '유이', '나']);

        var L = String(src || '').replace(/\r/g, '').split('\n'), out = [], blocks = [], i = 0;
        var depth = 0;
        var push = function (h) { out.push(h); };

        while (i < L.length) {
            var line = L[i], t = line.trim(), m;
            if (!t) { i++; continue; }
            // ``` html 블록 ```
            if (/^```/.test(t)) {
                var buf = []; i++;
                while (i < L.length && !/^```\s*$/.test(L[i].trim())) { buf.push(L[i]); i++; }
                i++;
                blocks.push(buf.join('\n'));
                push('<div class="tx-html" data-b="' + (blocks.length - 1) + '"></div>');
                continue;
            }
            // +++ 접기 제목  …  +++
            if ((m = /^\+\+\+(?:\s+(\S.*))?$/.exec(t))) {
                if (m[1]) { push('<details class="tx-fold"><summary>' + inline(m[1]) + '</summary><div class="tx-fold-in">'); depth++; }
                else if (depth) { push('</div></details>'); depth--; }
                i++; continue;
            }
            if (/^(-{3,}|\*{3,}|_{3,})$/.test(t)) { push('<hr class="tx-hr">'); i++; continue; }
            if ((m = /^(#{1,3})(?!#)\s*(\S.*)$/.exec(t))) { push('<h' + (m[1].length + 2) + ' class="tx-h">' + inline(m[2]) + '</h' + (m[1].length + 2) + '>'); i++; continue; }
            if ((m = /^@@(>?)\s*(.*)$/.exec(t))) { push('<p class="tx-meta' + (m[1] ? ' r' : '') + '">' + inline(m[2]) + '</p>'); i++; continue; }
            if ((m = /^!\[([^\]]*)\]\(([^)\s]+)\)$/.exec(t))) {
                var u = safeUrl(m[2]);
                push('<figure class="tx-fig">' + (u ? '<img data-src="' + esc(u) + '" alt="">' : '') + (m[1] ? '<figcaption>' + inline(m[1]) + '</figcaption>' : '') + '</figure>');
                i++; continue;
            }
            if ((m = /^♪\s*(.*?)\s*\|\s*(https?:\/\/\S+)$/.exec(t))) {
                push('<p class="tx-bgm"><a href="' + esc(m[2]) + '" target="_blank" rel="noopener noreferrer">♪ ' + esc(m[1] || 'BGM') + '</a></p>'); i++; continue;
            }
            // > 상자 (이어진 줄 한 상자)
            if (/^>(\s|$)/.test(t)) {
                var q = [];
                while (i < L.length && /^>(\s|$)/.test(L[i].trim())) { q.push(L[i].trim().replace(/^>\s?/, '')); i++; }
                push('<div class="tx-box">' + q.map(function (x) { return x ? '<p>' + inline(x) + '</p>' : '<p class="sp"></p>'; }).join('') + '</div>');
                continue;
            }
            // 메시지 [이름: 내용] (] 나올 때까지 여러 줄) — 이어진 메시지 · 빈 줄 · @@ 한 묶음
            if (/^\[[^:\]\n]{1,20}[:：]/.test(t)) {
                var rows = [];
                while (i < L.length) {
                    var tl = L[i].trim(), mm;
                    if (!tl) { i++; continue; }
                    if ((mm = /^@@(>?)\s*(.*)$/.exec(tl))) { rows.push({ meta: mm[2], r: !!mm[1] }); i++; continue; }
                    mm = /^\[([^:\]\n]{1,20})[:：]\s?(.*)$/.exec(tl);
                    if (!mm) break;
                    var who = mm[1].replace(/\s/g, ''), body = [mm[2]], closed = /\]$/.test(mm[2]);
                    i++;
                    while (!closed && i < L.length) { body.push(L[i]); closed = /\]\s*$/.test(L[i]); i++; }
                    var txt = body.join('\n').replace(/\]\s*$/, '');
                    rows.push({ me: meSet.indexOf(who) > -1, txt: txt });
                }
                // 묶음 뒤 빈 줄들은 위 while 에서 넘김
                push('<div class="tx-im">' + rows.map(function (r, k) {
                    if (r.meta != null) return '<p class="tx-meta' + (r.r ? ' r' : '') + '">' + inline(r.meta) + '</p>';
                    var nx = rows[k + 1], end = !nx || nx.meta != null || nx.me !== r.me;
                    var img = /^!\[[^\]]*\]\(([^)\s]+)\)$/.exec(r.txt.trim()), u2 = img && safeUrl(img[1]);
                    return '<div class="imr ' + (r.me ? 'me' : 'pt') + (end ? ' end' : '') + '">' + (u2 ? '<img class="imimg" data-src="' + esc(u2) + '" alt="">'
                        : '<p class="imb">' + r.txt.split('\n').map(inline).join('<br>') + '</p>') + '</div>';
                }).join('') + '</div>');
                continue;
            }
            // 목록
            if (/^[\-•]\s+/.test(t) || (/^\*\s+/.test(t) && !/^\*[^*]+\*$/.test(t))) {
                var li = [];
                while (i < L.length && (/^[\-•]\s+/.test(L[i].trim()) || (/^\*\s+/.test(L[i].trim()) && !/^\*[^*]+\*$/.test(L[i].trim())))) { li.push(L[i].trim().replace(/^[*\-•]\s+/, '')); i++; }
                push('<ul class="tx-ul">' + li.map(function (x) { return '<li>' + inline(x) + '</li>'; }).join('') + '</ul>');
                continue;
            }
            // 대사 (민트: · 핑크: · 모브: · 등장인물 이름:) — 이어진 같은 사람 줄은 한 덩어리
            if ((m = ROLE.exec(t))) {
                var who2 = m[1], ls = [t.slice(m[0].length)];
                i++;
                while (i < L.length) { var n2 = ROLE.exec(L[i].trim()); if (!n2 || n2[1] !== who2) break; ls.push(L[i].trim().slice(n2[0].length)); i++; }
                var c = chars[who2] || {}, cls = CLS[who2] || 'c';
                if (c.img) {
                    push('<div class="tx-say has-av t-' + cls + '"><span class="tx-av" data-bg="' + esc(safeUrl(c.img)) + '"></span><div class="tx-say-in">' +
                        (c.name ? '<span class="tx-name">' + esc(c.name) + '</span>' : '') +
                        ls.map(function (x) { return '<p class="tx-bub">' + inline(x) + '</p>'; }).join('') + '</div></div>');
                } else {
                    push(ls.map(function (x) { return '<p class="tx-say t-' + cls + '">' + (CLS[who2] ? '' : '<span class="tx-name">' + esc(c.name || who2) + '</span> ') + inline(x) + '</p>'; }).join(''));
                }
                continue;
            }
            // 나레이션 — 빈 줄 없이 이어진 줄은 한 문단 (줄바꿈만)
            var para = [];
            while (i < L.length) {
                var tn = L[i].trim();
                if (!tn || (para.length && isSpecial(tn))) break;
                para.push(/^\*[^*]+\*$/.test(tn.replace(/\*\*([^*]*)\*\*/g, '$1')) ? '<i class="n">' + inline(tn.slice(1, -1)) + '</i>' : inline(tn));
                i++;
            }
            var allI = para.every(function (x) { return x.indexOf('<i class="n">') === 0; });
            push('<p class="tx-n' + (allI ? ' i' : '') + '">' + (allI ? para.map(function (x) { return x.replace(/^<i class="n">|<\/i>$/g, ''); }) : para).join('<br>') + '</p>');
        }
        while (depth-- > 0) push('</div></details>');
        return { html: out.join('\n'), blocks: blocks };
    }

    // 미리보기 한 줄 (목록 요약 · 검색)
    function plain(src) {
        return String(src || '').replace(/```[\s\S]*?```/g, ' ').split('\n').map(function (l) {
            return l.replace(/^\s*(\[[^:\]]{1,20}[:：]|[^\s:：]{1,12}\s*[:：]|@@>?|>|#{1,3}(?!#)\s*|\+\+\+|♪)/, '').replace(/!\[[^\]]*\]\([^)]*\)/g, '');
        }).join(' ').replace(/<[^>]+>/g, '').replace(/\*+|\+\+|~~|==|\]$/g, '').replace(/\s+/g, ' ').trim();
    }

    window.bangText = { render: render, plain: plain, inline: inline, esc: esc };
})();
