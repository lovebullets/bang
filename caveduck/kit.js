/* 케덕 엔진 공통 조각 — caveduck.js(케덕 백업 · 글 · MAIN · white 케덕 백업)와 white Log 툴바가 같이 씀
   여기 하나 고치면 다 같이 바뀜: 확인 창(ask) · 줄 메뉴(rowHtml · ICB) · 드래그 바 버튼(B) · 되돌리기/다시(makeHist · undoBar) · 형광펜 모음(hlBox)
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

// 예쁜 확인 · 입력 창 (기본 confirm/prompt 대신) → 확인 true / 입력칸 있으면 [값…] · 취소 null
export function ask(o, msg) {
    if (typeof o === 'string') o = { msg: o };
    if (msg) o = Object.assign({}, o, { msg });
    if (document.querySelector('.cv-ask:not(.out)')) return Promise.resolve(null);   // 여러 번 눌러도 창 하나
    const f = o.fields || [], m = /(지울|뺄|버릴)까요/.exec(o.msg || ''), danger = o.danger != null ? o.danger : !!m;
    const ok = o.ok || (m ? { 지울: '지우기', 뺄: '빼기', 버릴: '버리기' }[m[1]] : '확인');
    return new Promise(res => {
        const w = document.createElement('div'); w.className = 'cv-ask' + (isDark() ? ' dark' : '');
        w.innerHTML = `<div class="cv-askc" role="dialog" aria-modal="true">${o.title ? `<b>${esc(o.title)}</b>` : ''}${o.msg ? `<p>${esc(o.msg)}</p>` : ''}`
            + f.map(x => `<label>${x.label ? `<span>${esc(x.label)}</span>` : ''}<input value="${esc(x.value || '')}" placeholder="${esc(x.ph || '')}">${x.hint ? `<small>${esc(x.hint)}</small>` : ''}</label>`).join('')
            + (o.choices ? `<div class="cv-askch">${o.choices.map(([v, l]) => `<button type="button" data-ch="${esc(v)}">${esc(l)}</button>`).join('')}</div>` : '')   // 고르기: 누른 것의 값으로 끝
            + `<div class="cv-askb"><button type="button" class="no">${esc(o.no || '취소')}</button>${o.choices ? '' : `<button type="button" class="ok${danger ? ' danger' : ''}">${esc(ok)}</button>`}</div></div>`;
        document.body.appendChild(w);
        const val = () => f.length ? [...w.querySelectorAll('input')].map(i => i.value) : true;
        const key = e => { if (e.key === 'Escape') { e.preventDefault(); done(null); } else if (e.key === 'Enter' && !e.isComposing && !o.choices) { e.preventDefault(); done(val()); } };
        const done = v => { document.removeEventListener('keydown', key, true); w.classList.add('out'); setTimeout(() => w.remove(), 180); res(v); };
        document.addEventListener('keydown', key, true);
        w.addEventListener('click', e => { const c = e.target.closest('[data-ch]'); if (c) done(c.dataset.ch); else if (e.target === w || e.target.closest('.no')) done(null); else if (e.target.closest('.ok')) done(val()); });
        const first = w.querySelector('input'); if (first) setTimeout(() => { first.focus(); first.select(); }, 60);
    });
}

// 되돌리기 · 다시하기 (바로 저장되는 것들: 반대로 한 번 더 저장) · o.note(글) · o.toast(이름표)
export function makeHist(o) {
    const H = { back: [], fwd: [] };
    H.rec = (label, undo, redo) => { H.back.push({ label, undo, redo }); if (H.back.length > 30) H.back.shift(); H.fwd = []; o.toast(label); };
    H.step = async dir => {
        const from = dir ? H.fwd : H.back, to = dir ? H.back : H.fwd, h = from.pop();
        if (!h) return o.note(dir ? '다시 할 게 없어요' : '되돌릴 게 없어요');
        try { await (dir ? h.redo : h.undo)(); } catch (e) { from.push(h); throw e; }
        to.push(h); o.note((dir ? '다시 했어요 · ' : '되돌렸어요 · ') + h.label); o.toast((dir ? '다시 했어요 · ' : '되돌렸어요 · ') + h.label);
    };
    return H;
}
// 아래 검은 줄: 방금 한 것 · [되돌리기] [다시하기] → 8초 뒤엔 왼쪽 아래 작은 ↶ ↷ 로 접혀서 계속 남음 (시간 지나도 되돌리기) — 버튼은 data-act="pundo" · "predo" · ✕ = 아예 닫기
export function undoBar(host, H, label) {
    if (!host || !host.isConnected) return;
    let u = host.querySelector('#cv-undo'); if (!u) { u = document.createElement('div'); u.id = 'cv-undo'; host.appendChild(u); }
    const b = H.back[H.back.length - 1], f = H.fwd[H.fwd.length - 1];
    u.innerHTML = `<span>${esc(label)}</span><button type="button" data-act="pundo"${b ? '' : ' disabled'} title="되돌리기${b ? ' · ' + esc(b.label) : ''}">${IC_UNDO}<em>되돌리기</em></button><button type="button" data-act="predo"${f ? '' : ' disabled'} title="다시하기${f ? ' · ' + esc(f.label) : ''}">${IC_REDO}<em>다시하기</em></button><button type="button" class="x" data-act="undo-x" aria-label="닫기">✕</button>`;
    u.classList.remove('mini'); u.hidden = false; clearTimeout(undoBar.t);
    undoBar.t = setTimeout(() => { if (b || f) u.classList.add('mini'); else u.hidden = true; }, 8000);
}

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
