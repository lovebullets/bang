/* 케덕 엔진 공통 조각 — caveduck.js(케덕 백업 · 글 · MAIN · white 케덕 백업)와 white Log 툴바가 같이 씀
   여기 하나 고치면 다 같이 바뀜: 확인 창(ask) · 줄 메뉴(rowHtml · ICB) · 드래그 바 버튼(B) · 되돌리기/다시(makeHist · undoBar) · 먼저 보이고 뒤에서 저장(later) · 형광펜 모음(hlBox) · 보기 설정 카드(viewCard) · 글꼴
   모양은 caveduck.css (.cv-ask · .cv-row · .cv-ab · .cv-sb · #cv-undo · .cv-hls · .cv-pills · .cv-hlx) */
import { esc } from './common.js?v=1';

export const IC_UNDO = '<svg viewBox="0 0 24 24"><path d="M9 7L5 11l4 4"/><path d="M5 11h9a5 5 0 0 1 0 10h-2"/></svg>';
export const IC_REDO = '<svg viewBox="0 0 24 24"><path d="M15 7l4 4-4 4"/><path d="M19 11h-9a5 5 0 0 0 0 10h2"/></svg>';
export const KSVG = {
    go: '<svg viewBox="0 0 24 24"><path d="M5 12h13M13 7l5 5-5 5"/></svg>',
    swap: '<svg viewBox="0 0 24 24"><path d="M7 7h11l-3-3M17 17H6l3 3"/></svg>',
    trash: '<svg viewBox="0 0 24 24"><path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 12.5h9l1-12.5M10.2 10.5v6M13.8 10.5v6"/></svg>',
    copy: '<svg viewBox="0 0 24 24"><rect x="8.5" y="8.5" width="11" height="11" rx="2"/><path d="M15.5 8.5V6a1.5 1.5 0 0 0-1.5-1.5H6A1.5 1.5 0 0 0 4.5 6v8A1.5 1.5 0 0 0 6 15.5h2.5"/></svg>'
};
export const isDark = () => document.documentElement.getAttribute('data-theme') === 'dark' || document.documentElement.classList.contains('theme-dark') || (document.body && document.body.classList.contains('theme-dark'));

// 드래그 바 · 꾸미기 툴바 버튼 (a: 'act' 바로 저장 · 's' 꾸미기)
export const B = (a, k, lbl, cls, extra) => `<button type="button" data-${a}="${k}"${cls ? ` class="${cls}"` : ''}${extra || ''}>${lbl}</button>`;
// 줄 (누르면 아래 메뉴 열림) · 메뉴 버튼
export const ICB = (act, v, svg, lbl, cls) => `<button class="cv-ab${cls ? ' ' + cls : ''}" data-act="${act}" data-v="${esc(v)}">${svg}<span>${lbl}</span></button>`;
export const rowHtml = (id, body, menu, badge, open) => `<div class="cv-row${open ? ' open' : ''}" data-row="${esc(id)}"><div class="cv-rb">${body}${badge || ''}</div><div class="cv-rm">${menu}</div></div>`;
// 줄 누르기 → 그 줄 메뉴만 열기 (다시 누르면 닫힘) · 누른 줄이면 { id, on } (on = 열림) · 아니면 null
export function rowTap(scope, e) {
    const row = e.target.closest('[data-row]'); if (!row || e.target.closest('[data-act], p.ed')) return null;
    const on = !row.classList.contains('open');
    scope.querySelectorAll('.cv-row.open').forEach(r => r.classList.remove('open'));
    if (on) row.classList.add('open');
    return { id: row.dataset.row, on };
}

// 예쁜 확인 · 입력 창 (기본 confirm/prompt 대신 · fields[].area = 여러 줄 칸 줄 수 · extra [[값, 글자]] = 옆 버튼 → 그 값) → 확인 true / 입력칸 있으면 [값…] · 취소 null
export function ask(o, msg) {
    if (typeof o === 'string') o = { msg: o };
    if (msg) o = Object.assign({}, o, { msg });
    if (document.querySelector('.cv-ask:not(.out)')) return Promise.resolve(null);   // 여러 번 눌러도 창 하나
    const f = o.fields || [], m = /(지울|뺄|버릴)까요/.exec(o.msg || ''), danger = o.danger != null ? o.danger : !!m;
    const ok = o.ok || (m ? { 지울: '지우기', 뺄: '빼기', 버릴: '버리기' }[m[1]] : '확인');
    return new Promise(res => {
        const w = document.createElement('div'); w.className = 'cv-ask' + (isDark() ? ' dark' : '');
        w.innerHTML = `<div class="cv-askc" role="dialog" aria-modal="true">${o.title ? `<b>${esc(o.title)}</b>` : ''}${o.msg ? `<p>${esc(o.msg)}</p>` : ''}`
            + f.map(x => `<label>${x.label ? `<span>${esc(x.label)}</span>` : ''}${x.area ? `<textarea rows="${x.area}" placeholder="${esc(x.ph || '')}">${esc(x.value || '')}</textarea>` : `<input value="${esc(x.value || '')}" placeholder="${esc(x.ph || '')}">`}${x.hint ? `<small>${esc(x.hint)}</small>` : ''}</label>`).join('')
            + (o.choices ? `<div class="cv-askch">${o.choices.map(([v, l]) => `<button type="button" data-ch="${esc(v)}">${esc(l)}</button>`).join('')}</div>` : '')   // 고르기: 누른 것의 값으로 끝
            + `<div class="cv-askb"><button type="button" class="no">${esc(o.no || '취소')}</button>${(o.extra || []).map(([v, l]) => `<button type="button" class="no" data-ch="${esc(v)}">${esc(l)}</button>`).join('')}${o.choices ? '' : `<button type="button" class="ok${danger ? ' danger' : ''}">${esc(ok)}</button>`}</div></div>`;
        document.body.appendChild(w);
        const val = () => f.length ? [...w.querySelectorAll('input, textarea')].map(i => i.value) : true;
        const key = e => { if (e.key === 'Escape') { e.preventDefault(); done(null); } else if (e.key === 'Enter' && !e.isComposing && !o.choices && e.target.tagName !== 'TEXTAREA') { e.preventDefault(); done(val()); } };
        const done = v => { document.removeEventListener('keydown', key, true); w.classList.add('out'); setTimeout(() => w.remove(), 180); res(v); };
        document.addEventListener('keydown', key, true);
        w.addEventListener('click', e => { const c = e.target.closest('[data-ch]'); if (c) done(c.dataset.ch); else if (e.target === w || e.target.closest('.no')) done(null); else if (e.target.closest('.ok')) done(val()); });
        const first = w.querySelector('input, textarea'); if (first) setTimeout(() => { first.focus(); if (first.select && first.tagName === 'INPUT') first.select(); }, 60);
    });
}

// 되돌리기 · 다시하기 (바로 저장되는 것들: 반대로 한 번 더 저장) · o.note(글) · o.toast(이름표)
// H.on = [함수] 바뀔 때마다 부름 (사이드바 되돌리기 undo.js attach) · rec(…, quiet) = 아래 줄 안 띄움
export function makeHist(o) {
    const H = { back: [], fwd: [], on: [] };
    const tell = () => H.on.forEach(f => { try { f(); } catch (e) {} });
    H.rec = (label, undo, redo, quiet) => { H.back.push({ label, undo, redo, t: Date.now() }); if (H.back.length > 30) H.back.shift(); H.fwd = []; if (!quiet) o.toast(label); tell(); };
    H.step = async (dir, quiet) => {
        const from = dir ? H.fwd : H.back, to = dir ? H.back : H.fwd, h = from.pop();
        if (!h) return o.note(dir ? '다시 할 게 없어요' : '되돌릴 게 없어요');
        try { await (dir ? h.redo : h.undo)(); } catch (e) { from.push(h); throw e; }
        h.ut = Date.now(); if (dir) h.t = h.ut;
        to.push(h); if (!quiet) { o.note((dir ? '다시 했어요 · ' : '되돌렸어요 · ') + h.label); o.toast((dir ? '다시 했어요 · ' : '되돌렸어요 · ') + h.label); } tell();
    };
    return H;
}
// 아래 유리 줄: 방금 한 것 · [되돌리기] [다시하기] → 8초 뒤 사라짐 — 버튼은 data-act="pundo" · "predo" · ✕ = 아예 닫기
export function undoBar(host, H, label) {
    if (!host || !host.isConnected) return;
    let u = host.querySelector('#cv-undo'); if (!u) { u = document.createElement('div'); u.id = 'cv-undo'; host.appendChild(u); }
    const b = H.back[H.back.length - 1], f = H.fwd[H.fwd.length - 1];
    u.classList.toggle('dark', isDark());
    u.innerHTML = `<span>${esc(label)}</span><button type="button" data-act="pundo"${b ? '' : ' disabled'} title="되돌리기${b ? ' · ' + esc(b.label) : ''}">${IC_UNDO}<em>되돌리기</em></button><button type="button" data-act="predo"${f ? '' : ' disabled'} title="다시하기${f ? ' · ' + esc(f.label) : ''}">${IC_REDO}<em>다시하기</em></button><button type="button" class="x" data-act="undo-x" aria-label="닫기">✕</button>`;
    u.hidden = false; clearTimeout(undoBar.t);
    undoBar.t = setTimeout(() => { u.hidden = true; }, 8000);   // 8초 뒤 사라짐 (되돌리기는 찾기 칸 밑 줄 · 사이드바에)
}

/* 먼저 보이고 뒤에서 저장: 화면을 바꾼 다음 later(저장하는 함수) → 위에 유리 알약 '저장 중…' → ✓ '저장했어요' (다른 버튼은 안 막힘)
   실패하면 화면은 그대로 두고 '저장 못 했어요 · 다시' (누르면 못 한 것만 차례로 다시) · o.done(결과, 다 끝났는지) */
const SV = { n: 0, bad: [], err: '', el: null, t: 0 };
const run1 = x => Promise.resolve().then(x.job).then(r => { SV.n--; try { if (x.o.done) x.o.done(r, !SV.n && !SV.bad.length); } catch (e) { console.warn(e); } savePill(); return r; },
    e => { SV.n--; SV.err = (e && e.message) || String(e); SV.bad.push(x); savePill(); });
export function later(job, o) { SV.n++; savePill(); return run1({ job, o: o || {} }); }
export const saving = () => SV.n > 0;
function savePill() {
    clearTimeout(SV.t);
    let el = SV.el;
    if (!el || !el.isConnected) {
        el = SV.el = document.createElement('div'); el.setAttribute('role', 'status'); document.body.appendChild(el);
        el.addEventListener('click', e => { if (e.target.closest('button')) { const xs = SV.bad.splice(0); SV.n += xs.length; savePill(); xs.forEach(run1); } });
    }
    el.className = 'cv-load cv-soft' + (isDark() ? ' dark' : '') + (SV.n ? '' : SV.bad.length ? ' bad' : ' ok');
    el.innerHTML = SV.n ? '<i></i><span>저장 중…</span>' : SV.bad.length ? `<span>저장 못 했어요 · ${esc(SV.err)}</span><button type="button">다시</button>` : '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg><span>저장했어요</span>';
    if (!SV.n && !SV.bad.length) SV.t = setTimeout(() => { el.classList.add('out'); SV.t = setTimeout(() => el.remove(), 260); }, 1100);
}
window.addEventListener('beforeunload', e => { if (SV.n || SV.bad.length) { e.preventDefault(); e.returnValue = ''; } });

// 형광펜 모음 상자: 전체 · 민트 · 핑크 + 줄 (누르면 [가기] [색 바꾸기] [삭제]) — 줄 메뉴 data-act: hl-go · hl-swap · hl-del · 거르기 hlf
// o = { all:[{id,c:'m'|'p',vis|text,…}], f:'' | 'm' | 'p', open, rowOpen, sub(h) → 줄 아래 작은 글, hint, empty, go:'턴으로' }
export function hlBox(o) {
    const all = (o.all || []).slice().sort((a, b) => (b.at || '') < (a.at || '') ? -1 : 1);
    const f = o.f || '', hs = f ? all.filter(h => h.c === f) : all, n = c => all.filter(h => h.c === c).length;
    const cut = (s, k) => { s = String(s || '').replace(/\s+/g, ' ').trim(); return s.length > k ? s.slice(0, k) + '…' : s; };
    return `<details class="cv-box cv-hls"${o.open ? ' open' : ''}><summary>형광펜 <span class="cv-hint">· ${esc(o.hint || '턴 글을 드래그해서 칠한 좋았던 부분')}</span></summary>
        <div class="cv-pills"><button class="${!f ? 'on' : ''}" data-act="hlf" data-v="">전체 ${all.length}</button><button class="${f === 'm' ? 'on' : ''} mi" data-act="hlf" data-v="m">민트 ${n('m')}</button><button class="${f === 'p' ? 'on' : ''} pk" data-act="hlf" data-v="p">핑크 ${n('p')}</button></div>
        ${hs.length ? hs.map(h => rowHtml('hl:' + h.id, `<p><span class="cv-hlx ${h.c === 'p' ? 'hp' : 'hm'}">${esc(cut(h.vis || h.text, 140))}</span>${o.sub ? `<br><small>${o.sub(h)}</small>` : ''}</p>`,
            ICB('hl-go', h.id, KSVG.go, o.go || '턴으로') + ICB('hl-swap', h.id, KSVG.swap, h.c === 'p' ? '민트로' : '핑크로') + ICB('hl-del', h.id, KSVG.trash, '삭제', 'del'), '', o.rowOpen === 'hl:' + h.id)).join('') : `<p class="cv-hint">${esc(o.empty || '방에 들어가서 글을 꾹 눌러 드래그 → 민트/핑크 형광')}</p>`}
    </details>`;
}

// 글꼴 (보기 설정 공통): 고르면 그때 글꼴 파일을 불러옴
export const FONTS = { sans: ['고딕', ''], serif: ['명조', "'Noto Serif KR', 'Nanum Myeongjo', serif"], gowun: ['고운바탕', "'Gowun Batang', serif"], dodum: ['고운돋움', "'Gowun Dodum', sans-serif"], ridi: ['리디바탕', "'RIDIBatang', serif"], maru: ['마루부리', "'MaruBuri', serif"] };
const FONT_CSS = { serif: 'https://fonts.googleapis.com/css2?family=Noto+Serif+KR:wght@400;600&display=swap', gowun: 'https://fonts.googleapis.com/css2?family=Gowun+Batang:wght@400;700&display=swap', dodum: 'https://fonts.googleapis.com/css2?family=Gowun+Dodum&display=swap', maru: 'https://hangeul.pstatic.net/hangeul_static/css/maru-buri.css' };
export function fontLoad(k) {
    if (k === 'ridi') { if (!document.getElementById('cv-font-ridi')) { const x = document.createElement('style'); x.id = 'cv-font-ridi'; x.textContent = "@font-face{font-family:'RIDIBatang';src:url('https://cdn.jsdelivr.net/gh/projectnoonnu/noonfonts_twelve@1.0/RIDIBatang.woff') format('woff');font-weight:normal;font-display:swap}"; document.head.appendChild(x); } return; }
    const u = FONT_CSS[k]; if (!u || document.querySelector(`link[data-cvf="${k}"]`)) return;
    const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = u; l.dataset.cvf = k; document.head.appendChild(l);
}
/* 보기 설정 카드 (케덕 보기 설정과 같은 모양 · 줄만 넘겨서 씀 — 영어 공부 툴바 등)
   o = { title, sub, v: 지금 값, def: 기본값, rows: [['h', 제목] · ['rng', 키, 이름, 최소, 최대, 간격, 단위] · ['seg', 키, 이름, [[값, 글자]…]] · ['sw', 키, 이름, [색…]] (첫 칸 = 기본) · ['hint', 글]], prev: 미리보기 HTML, prevCls, apply(미리보기 칸, 값), save(값) } — 저장 눌러야 반영 */
export function viewCard(o) {
    document.querySelectorAll('.cv-vw').forEach(x => x.remove());
    let v = Object.assign({}, o.v || {});
    const w = document.createElement('div'); w.className = 'cv-vw' + (isDark() ? ' dark' : '');
    const val = k => v[k] != null ? v[k] : o.def[k], num = (x, n) => (+n).toFixed(x[5] < .1 ? 2 : x[5] < 1 ? 1 : 0) + (x[6] || '');
    const row = x => x[0] === 'h' ? `<h4>${esc(x[1])}</h4>` : x[0] === 'hint' ? `<p class="cv-hint" style="margin:2px 2px 0;font-size:10.5px">${esc(x[1])}</p>`
        : x[0] === 'sw' ? `<div class="cv-vr"><span>${esc(x[2])}</span><div class="cv-vsw"><button type="button" class="cv-csw none${val(x[1]) ? '' : ' on'}" data-k="${x[1]}" data-v="" aria-label="기본"></button>${x[3].map(c => `<button type="button" class="cv-csw${String(val(x[1]) || '').toLowerCase() === c.toLowerCase() ? ' on' : ''}" data-k="${x[1]}" data-v="${c}" aria-label="${c}" style="background:${c}"></button>`).join('')}<label class="cv-csw add${val(x[1]) && !x[3].some(c => c.toLowerCase() === String(val(x[1])).toLowerCase()) ? ' on' : ''}"><input type="color" data-k="${x[1]}" value="${/^#[0-9a-f]{6}$/i.test(val(x[1]) || '') ? val(x[1]) : '#6b6b70'}"></label></div></div>`
        : x[0] === 'rng' ? `<label class="cv-vr"><span>${esc(x[2])}</span><input type="range" data-k="${x[1]}" min="${x[3]}" max="${x[4]}" step="${x[5]}" value="${val(x[1])}"><em data-o="${x[1]}">${num(x, val(x[1]))}</em></label>`
        : `<div class="cv-vr"><span>${esc(x[2])}</span><div class="cv-vseg">${x[3].map(([a, t]) => `<button type="button" data-k="${x[1]}" data-v="${esc(a)}"${String(val(x[1])) === String(a) ? ' class="on"' : ''}>${esc(t)}</button>`).join('')}</div></div>`;
    const prev = () => o.apply(w.querySelector('.cv-vprev'), v);
    const draw = () => {
        const y = (w.querySelector('.cv-vbody') || {}).scrollTop || 0;
        w.innerHTML = `<div class="cv-vwh"><b>${esc(o.title || '보기 설정')}</b><span>${esc(o.sub || '저장 눌러야 반영')}</span></div><div class="cv-vprev ${o.prevCls || ''}">${o.prev}</div><div class="cv-vbody">${o.rows.map(row).join('')}</div>` +
            '<div class="cv-csb"><button type="button" class="cancel">취소</button><button type="button" class="reset">기본으로</button><button type="button" class="ok">저장</button></div>';
        prev(); w.querySelector('.cv-vbody').scrollTop = y;
    };
    const shut = () => { w.classList.add('out'); setTimeout(() => w.remove(), 170); document.removeEventListener('pointerdown', away, true); };
    const away = e => { if (!w.contains(e.target)) shut(); };
    w.addEventListener('click', e => {
        const b = e.target.closest('button'); if (!b) return;
        if (b.dataset.k) { v[b.dataset.k] = b.dataset.v; return draw(); }
        if (b.matches('.reset')) { v = {}; return draw(); }
        if (b.matches('.ok')) { Object.keys(v).forEach(k => { if (v[k] === '' || v[k] == null || String(v[k]) === String(o.def[k])) delete v[k]; }); shut(); return o.save(v); }
        if (b.matches('.cancel')) shut();
    });
    w.addEventListener('input', e => { const k = e.target.dataset.k; if (!k) return; if (e.target.type === 'color') { v[k] = e.target.value; return prev(); } v[k] = +e.target.value; prev(); w.querySelector(`[data-o="${k}"]`).textContent = num(o.rows.find(x => x[1] === k && x[0] === 'rng'), v[k]); });
    draw(); document.body.appendChild(w);
    setTimeout(() => document.addEventListener('pointerdown', away, true), 0);
}
