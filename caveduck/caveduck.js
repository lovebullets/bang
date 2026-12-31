/* ==========================================================================
   케덕 백업 — 케이브덕 대화 보관함
   - 받기: 케이브덕 화면의 북마클릿(grab.js)이 이 화면을 열고 postMessage 로 턴들을 보냄 (또는 붙여넣기)
   - 저장: 턴 id 로 합침 (같은 건 그대로 · 케덕에서 고친 건 새 것으로, 예전 것은 prev 에)
           글은 케이브덕이 준 content.data 원본 그대로 (여기서 고치지 않음)
   - 보기: 방 → 날짜별
   ========================================================================== */
import { esc, KDOW } from './common.js?v=2';

const CAVE = /^https:\/\/([a-z0-9-]+\.)?caveduck\.io$/;
const HOST = (window.BANG_SITE && window.BANG_SITE.cave) || null;   // white 케덕 백업 화면이 이 엔진을 부를 때: { base, grab, vdef } (데이터 = white minjung/caveduck/ 그대로)
const LOC = HOST || (window.BANG_SITE && window.BANG_SITE.cvLocal) || null;   // white 글 카테고리: 케덕 백업과 같은 곳 (보기 설정 · 형광펜 하나로) { base, vdef }
const LOCAL = LOC ? LOC.base : 'data/caveduck/', LIDX = LOCAL + 'index.json';   // 드림홈 자기 백업 · 보기 설정은 늘 여기
let CB = LOCAL, IDX = LIDX;   // MAIN 이면 white 의 minjung/caveduck/ (setSrc)
const roomPath = uuid => `${CB}${uuid}.json`;
import { white } from './white.js?v=3';
import { saved as whiteAus, keep as keepAus } from './white-au.js?v=1';   // 토끼굴 AU → 드림홈 AU 하위 (#wau/묶음)
import { ask, penHtml, glassBar, IC_Q, ICB, rowHtml as kRow, rowTap, IC_UNDO, IC_REDO, makeHist, undoBar, hlBox, later, FONTS, fontLoad } from './kit.js?v=14';   // 공통 조각 (white Log 도 같이 씀)
import { lift, lifting } from './reorder.js?v=1';   // 꾹 눌러 순서 바꾸기
import { monName, monthCards, roomCards, monthBar, tagHtml, sortBtn, listOld, listFlip } from './cards.js?v=5';   // 목록 카드(달 · 채팅방) = 공통 하나 · 모양은 거기서
import { okG, gid, merge as mergeG, nameOf as gName, worth, edit as editG, KINDS, SEED as SEEDG, SEED_BANG } from './groups.js?v=5';
import * as MV from './move.js?v=1';   // 턴 · 채팅방 옮기기 = 공통 하나 (러브로그 티팟 백업도 같이)   // 백업 묶음 (AU · 백업 카테고리)
import { mount as noteEdit } from './note-edit.js?v=2';   // 클린룸 노트 글: 보이는 모양 그대로 고치기
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
let root, main, st = { room: null, data: null, idx: null };

// 저장소: 사이트 저장소(white)의 data/caveduck/ 폴더 (잠금 대상 · 암호화)
let SRC = null, FIX = false;   // SRC: MAIN(white 저장소 · white.js) · FIX: 방 하나 고정(메인 방 · 뒤로 · 방 지우기 없음)
const R = async () => SRC ? SRC.repo : window.ghdb.repo();
const LR = async () => window.ghdb.repo();   // 보기 설정 · 프사 사진: 늘 드림홈
const hasW = () => SRC ? SRC.hasToken() : !!(window.ghdb && window.ghdb.hasToken());
const canW = async () => {   // 없으면 물어봄 (있을 땐 hasW() 로 바로 지나감)
    if (!SRC) return !!(window.ghdb && window.ghdb.hasToken());
    if (!SRC.hasToken()) { const t = await window.bangAsk.get('MAIN 을 고치려면 white(갠홈) 저장소 GitHub 토큰이 필요해요\nusagiarchiving/white · Contents 읽기/쓰기', '', { ph: '토큰 붙여넣기', raw: 1 }); if (t) { SRC.setToken(t); note(''); } }
    return SRC.hasToken();
};
const noTok = () => SRC ? 'white 토큰이 없어요' : '이 기기에 GitHub 토큰이 없어요';
let LV = null;   // MAIN 일 때 드림홈 색인 (보기 설정 · 색 · 저장한 설정)
const vIdx = () => SRC ? LV : st.idx;

/* ---------------- 턴 → 글 (grab.js 와 같게) ---------------- */
function pick(obj, prefer) {
    if (!obj) return '';
    if (typeof obj === 'string') return obj;
    for (const l of prefer) if (l && typeof obj[l] === 'string' && obj[l].trim()) return obj[l];
    return Object.values(obj).find(v => typeof v === 'string' && v.trim()) || '';
}
// 본문 칸 다시 그리기 · 글 화면이면 사진 · 접기 · html 블록도 다시 붙임
function paint(el, html) { el.innerHTML = html; if (POST && POST.hooks.after) POST.hooks.after(el, (PM && PM.blocks) || []); }
let POST = null;   // 글 화면 (bang 글 하나): { text, post, opt, hooks:{ after, save, view }, keep(VIEW) }
function textOf(d) {
    d = d || {};
    const sp = (d.structured_answer || []).find(s => s && s.speaker && s.speaker.type === 'char');
    return {
        q: d.greeting ? '' : pick(d.query, [d.lang_llm_in, d.user_lang, d.lang_llm_out, 'ko']),
        a: pick(d.answer, [d.fixed_by_user && d.fixed_lang, d.lang_llm_out, d.user_lang, d.lang_llm_in, 'ko']),
        name: (sp && sp.speaker && sp.speaker.name) || '',
        greeting: !!d.greeting
    };
}
function kst(t) {
    if (!t) return '';
    const n = typeof t === 'number' ? (t < 1e12 ? t * 1000 : t) : Date.parse(/Z|[+-]\d\d:?\d\d$/.test(t) ? t : t + 'Z');
    return isFinite(n) ? new Date(n + 9 * 3600e3).toISOString() : '';
}
const dayOf = t => kst(t).slice(0, 10);
const hm = t => kst(t).slice(11, 16);
const kDate = k => { const [y, m, d] = k.split('-').map(Number); return `${y}. ${m}. ${d} (${KDOW[new Date(y, m - 1, d).getDay()]})`; };
// 이야기 속 날짜 (grab.js 와 같게): 상태창 '날짜' → 장면 date → 앞 턴 이어받기 → 맨 앞은 실제 저장 날짜
function pickDate(x) {
    const m = /(\d{4})\s*[-.\/년]\s*(\d{1,2})\s*[-.\/월]\s*(\d{1,2})/.exec(String(x || ''));
    return m ? `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}` : '';
}
function rawDate(t) {
    const d = t.data || {}, w = Object.assign({}, d.player_widget_template_value || {}, (t.edit && t.edit.st) || {});
    return pickDate(w['날짜'] || w.date) || pickDate((d.inline_scene_context || {}).date) || pickDate((d.environment_state || {}).time) || pickDate(emoDate(t));
}
// 이야기 속 날짜: 케덕 메모리 줄 맞추기 · 시온 기억에 넣기(putTurns · turnsText)에만 씀 (나누기 · 달 카드 · 에피소드는 실제로 채팅한 날)
function storyDate(t) {
    if (t.edit && t.edit.d) return t.edit.d;   // 예전에 고쳐 둔 날짜
    return rawDate(t);
}
// 실제로 채팅한 날 (케덕 저장 시각 · 한국 시간) · 없으면 이야기 날짜
function chatDays(turns) {
    let s = null;
    return turns.map((t, i) => dayOf(t.at) || (s = s || storyDays(turns))[i]);
}
// 턴 수 · 날짜 범위 · 채팅한 달별 턴 수 (홈에서 달 버튼으로 바로 가기)
function sumOf(turns) {
    const d = chatDays(turns), sm = {};
    d.forEach(k => { const m = k ? k.slice(0, 7) : '날짜 없음'; sm[m] = (sm[m] || 0) + 1; });
    const s = d.filter(Boolean).sort();
    return { count: turns.length, first: s[0] || '', last: s[s.length - 1] || '', sm };
}
function totOf(months) {
    const ms = Object.values(months || {}), f = ms.map(x => x.first).filter(Boolean).sort(), l = ms.map(x => x.last).filter(Boolean).sort(), sm = {};
    Object.entries(months || {}).forEach(([m, x]) => { if (x.count) sm[m === 'none' ? '날짜 없음' : m] = x.count; });   // 달 파일 = 채팅한 달
    return { count: ms.reduce((a, x) => a + (x.count || 0), 0), first: f[0] || '', last: l[l.length - 1] || '', sm };
}
// 방의 이야기 달들 (색인 sm · 예전 색인은 날짜 범위로)
function roomMons(r) {
    let sm = r && r.sm;
    if (!sm || !Object.keys(sm).length) {
        sm = {};
        if (r && r.first && r.last) for (let y = +r.first.slice(0, 4), m = +r.first.slice(5, 7); y * 12 + m <= +r.last.slice(0, 4) * 12 + +r.last.slice(5, 7); m === 12 ? (y++, m = 1) : m++) sm[y + '-' + String(m).padStart(2, '0')] = 0;
    }
    return sm;
}
// 홈: 채팅방마다 카드 하나 (최근에 보낸 방이 위) · 제목 = 채팅방 이름(북마클릿에서 쓴 것 · 꾹 → 이름 바꾸기) · 밑 = 만든 날짜 · 턴 수
//   꾹 = 이름 바꾸기 · 목록에서 빼기(rooms[].hide · 턴 · 글은 그대로 · 다시 보내면 돌아옴)
const roomName = r => (r && (r.memo || r.char)) || '이름 없음';
const roomMade = r => { const d = r && (r.first || '').slice(0, 10); return /^\d{4}-\d{2}-\d{2}$/.test(d) ? d.replace(/-/g, '.') : ''; };
function roomFilter(q) {   // 채팅방 목록 찾기 (이름 · 날짜만)
    const w = String(q || '').toLowerCase().trim().split(/\s+/).filter(Boolean);
    root.querySelectorAll('.cv-hroom').forEach(b => { b.hidden = !w.every(x => (b.dataset.q || '').includes(x)); });
}
const groupsNow = l => mergeG(HOST || SRC ? SEEDG : SEED_BANG, l || (st.idx && st.idx.groups));
const gTag = r => r && r.g ? gName(groupsNow(), r.g) : '';   // 묶음(AU) 이름표
// 지금 보는 묶음 (메뉴 · #caveduck/묶음): '' 기본만 (토끼굴은 메인 + AU 다 같이 · 같은 달이면 메인 → AU 차례 · 메뉴 AU 없음) · 묶음 id 그 묶음만 (EVENT · OOC · AU 큰 칸이면 하위까지) · '@' 묶음 전부 (white AU · bang 은 큰 칸에 안 든 것) — 목록 · 형광펜 · 모은 글 · 타임라인을 다 이걸로 거름
let G = '', GOPT = '';
const grpOf = u => { const r = ((st.idx && st.idx.rooms) || {})[u]; return (r && r.g) || ''; };
const gOff = g => groupsNow().some(x => x.id === g && x.del);   // 지운 묶음
const kOf = g => (groupsNow().find(x => x.id === g) || {}).k || '';
const bigG = g => !HOST && !SRC && !!g && KINDS.some(k => k[0] === g);
const inGrp = g => g === G ? true : HOST && !G ? !gOff(g) : G === '@' ? !!g && !gOff(g) && (HOST || !kOf(g)) : bigG(G) ? kOf(g) === G && !gOff(g) : false;
const inG = u => inGrp(grpOf(u));
/* 옮긴 턴 (✎ → 턴 골라 카테고리 바꾸기): 턴은 원래 방 파일 그대로 · 표시만
   방 파일 mv { 묶음: { 달: [턴 id…] } } ('_' = 기본으로) · 색인 rooms[방].mv { 묶음: { 달: 턴 수 } } (목록 카드용 요약) · 색인 hl[].mg · clips[].mg = 그 턴이 옮겨 간 묶음
   → 목록에선 방 하나가 '남은 것' + '옮긴 묶음마다 하나'로 나뉨 (partsOf) · 방 화면은 st.part 쪽 턴만 · 다시 보내도 턴 id 가 같아서 그대로 · 새 턴은 방 자기 묶음 */
const mgOf = k => k === '_' ? '' : k;
const itemG = x => x && x.mg != null ? mgOf(x.mg) : grpOf(x && x.room);   // 형광펜 · 모은 글이 지금 있는 묶음
const auTag = x => HOST && itemG(x) ? esc(gName(groupsNow(), itemG(x))) + ' · ' : '';   // 토끼굴: 메인과 한 화면이라 AU 것에만 이름
function partsOf(u, r) {
    const sm = Object.assign({}, roomMons(r)), out = []; let left = r.count || 0, moved = 0;
    Object.entries((r && r.mv) || {}).forEach(([k, ms]) => {
        let n = 0; Object.entries(ms || {}).forEach(([m, c]) => { n += c; if (sm[m]) { sm[m] -= c; if (sm[m] <= 0) delete sm[m]; } });
        left -= n; moved += n; if (n) out.push({ u, r, g: mgOf(k), part: k, sm: Object.assign({}, ms), count: n });
    });
    if (!moved || left > 0) out.unshift({ u, r, g: r.g || '', part: '', sm, count: Math.max(0, left) });
    return out;
}
const partNow = () => st.part && st.part.room === st.room ? st.part.k : '';
function mvMap() {   // 턴 id → 묶음
    const mv = (st.data && st.data.mv) || null;
    if (!st.mvm || st.mvm.of !== mv) { const m = new Map(); Object.entries(mv || {}).forEach(([k, ms]) => Object.values(ms || {}).forEach(ids => (ids || []).forEach(i => m.set(String(i), k)))); st.mvm = { of: mv, m }; }
    return st.mvm.m;
}
const mvOf = id => mvMap().get(String(id)) || '';
const gTell = () => { if (HOST && HOST.onGroups && st.idx) try { HOST.onGroups(groupsNow()); } catch (e) {} if (!HOST && !SRC) window.dispatchEvent(new Event('bang-cave')); };   // 부른 사이트 메뉴도 같은 목록으로
// 메인 방 = 기본 묶음에서 턴 제일 많은 방 (AU 방은 메인이 될 수 없음)
const topRoom = idx => Object.entries((idx && idx.rooms) || {}).filter(([, r]) => !(r && r.g)).sort((a, b) => (b[1].count || 0) - (a[1].count || 0))[0];
/* 채팅방 차례 (드림홈 · 카드를 꾹 눌러 끌기 = reorder.js): 색인 ord { 묶음 id('_' = 기본): [방 열쇠…] } → 어느 기기든 같이 · 안 적힌 방(새로 온 방)은 맨 위
   차례 아이콘으로 최신순 · 날짜순으로 잠깐 볼 수 있음 (이 기기만 · cvd_lmy = '0') */
const ordKey = () => G || '_', cardKey = (u, part) => u + (part ? '|' + part : '');
const ordNow = () => { const o = !HOST && !SRC && st.idx && st.idx.ord && st.idx.ord[ordKey()]; return Array.isArray(o) && o.length ? o : null; };
const myOff = v => { try { if (v === undefined) return localStorage.getItem('cvd_lmy') === '0'; if (v) localStorage.setItem('cvd_lmy', '0'); else localStorage.removeItem('cvd_lmy'); } catch (e) { return false; } };
const byOrd = ps => { const o = ordNow(); if (!o || myOff()) return ps; const at = new Map(o.map((k, i) => [k, i])), n = p => { const i = at.get(cardKey(p.u, p.part)); return i == null ? -1 : i; }; return ps.slice().sort((a, b) => n(a) - n(b)); };
function saveOrd(els) {   // 화면은 이미 바뀜 → 저장은 뒤에서
    const k = ordKey(), v = els.map(b => cardKey(b.dataset.room, b.dataset.part)), had = !!ordNow() && !myOff(); myOff(false);
    saveIdx(cur => { cur.ord = Object.assign({}, cur.ord, { [k]: v }); return cur; }, '케덕 방 차례').catch(er => { note('저장 못 했어요: ' + (er.message || er)); if (!st.room) render(); });
    if (!had) { const b = root.querySelector('.cv-lw [data-act="list-sort"]'); if (b) b.outerHTML = sortBtn(true); }
}
function homeCards(ps) {   // 그리는 건 cards.js (공통) · ps = partsOf 들
    // white · 드림홈 MAIN: 방 가리지 않고 달(채팅한 날) 카드
    if (HOST || SRC) return monthCards(ps.map(p => ({ room: p.u, char: p.r.char, count: p.count, sm: p.sm, g: p.g, part: p.part, tag: gTag(p) })));
    // 드림홈: 채팅방 제목 카드 (하위 묶음 이름표는 큰 칸 화면에서만)
    return roomCards(ps.filter(p => !p.r.hide).map(p => ({ room: p.u, part: p.part, title: roomName(p.r), cls: 'cv-hroom', tag: p.g && p.g !== G ? gTag(p) : '', q: (roomName(p.r) + ' ' + roomMade(p.r) + ' ' + (p.r.first || '').slice(0, 10) + ' ' + gTag(p)).toLowerCase(), sub: [roomMade(p.r), p.count + '턴'] })), !!ordNow() && !myOff());
}
// 드림홈 AU 화면: 토끼굴 AU 카드 (누르면 #wau/묶음 · 데이터는 white)
const wauCards = () => HOST || SRC || G !== 'au' ? '' : whiteAus().map(x => `<button type="button" class="cv-room" data-act="wau" data-v="${esc(x.id)}"><b>${esc(x.name)}</b><span>${tagHtml('토끼굴')} · ${x.n}턴</span></button>`).join('');
// 첫 화면 목록: 찾기(bang) · 차례 아이콘 + 카드 (카드 · 차례는 cards.js)
function homeList() {
    let rooms = Object.entries((st.idx && st.idx.rooms) || {}).sort((a, b) => (b[1].at || '') < (a[1].at || '') ? -1 : 1);
    if (FIX) rooms = [topRoom(st.idx)].filter(Boolean);
    const ps = rooms.flatMap(([u, r]) => partsOf(u, r)).filter(p => FIX ? !p.part : inGrp(p.g));
    const html = ps.length ? homeCards(byOrd(ps)) : '', n = (html.match(/class="cv-room/g) || []).length;
    return `<div class="cv-lw">${html && G && !HOST && !SRC ? '<div class="cv-ibh"><span></span><button type="button" class="sub" data-act="ibx-clean">중복 정리</button></div>' : ''}${n > 1 ? `<div class="cv-hfind">${HOST || SRC ? '' : `<input type="search" placeholder="이름 · 날짜" hidden><button type="button" class="cv-ic" data-act="room-find" aria-label="찾기">${SVG.find}</button>`}${sortBtn(ordNow() ? !myOff() : undefined)}</div>` : ''}
            <section class="cv-list">${html || wauCards() ? wauCards() + html : (SRC ? '<p class="cv-empty">아직 백업이 없어요.<br>토끼굴 북마클릿 [백업할 곳]에서 고르고 보내 주세요.</p>' : G ? '<p class="cv-empty">아직 백업이 없어요.<br>북마클릿 맨 위 [백업할 곳]에서 고르고 보내 주세요.</p>' : '<p class="cv-empty">아직 백업이 없어요.<br>아래 [북마크 만들기]부터 해 주세요.</p>')}</section></div>`;
}

/* ---------------- 작업 타임라인 (홈 · 붙여넣기 밑) ----------------
   백업을 저장할 때마다(북마클릿 · 붙여넣기) 한 줄 → 색인(index.json) log 에 같이 (커밋 늘지 않음 · 같이 잠김 · 최근 TL_MAX 줄만)
   줄 = { t: 저장한 때(UTC 분까지), u: 방, f: 분기 방(묶여 들어왔을 때), v: r|a|n = 북마크 1·2·3 · p? = 붙여넣기(+원래 북마크),
          n: 받은 턴, a: 새로, c: 바뀐, d: 중복(같은 턴 · 글 같은 턴 · 메인/다른 방과 겹친 턴), k1 · k2: 받은 턴 처음 · 끝(UTC 분까지),
          tot: 저장 뒤 방 전체 턴, nm: 그때 방 이름, z: 1 = 이미 다 있음,
          w: [새 턴 처음 id, 처음 · 끝(UTC 분까지)], o: 겹친 턴 { r 읽은 턴, n 안 보내고 뺀 턴, g 보냈는데 이미 있던 턴, f 턴 번호만 같고 글은 다른 것, m 자리 모름, p [[경로, 턴 수, #cvt 주소]…] (최근 TL_OV 줄만) } }
   아무것도 안 쓴 저장(z · 커밋 0개)은 이 기기에 두었다가(TLQ) 다음 저장 커밋에 같이 올림 */
const TL_MAX = 100, TL_OV = 40, TLM = { recent: 'r', all: 'a', new: 'n' };
const TLC = { r: '북마크 1', a: '북마크 2', n: '북마크 3', p: '붙여넣기' }, TLW = { r: '최근 턴', a: '대화 전부', n: '새 턴만' };
const tlqKey = () => 'cvd_tlq:' + IDX;
const tlQ = () => { try { const q = JSON.parse(localStorage.getItem(tlqKey()) || '[]'); return Array.isArray(q) ? q : []; } catch (e) { return []; } };
const tlQSet = q => { try { if (q.length) localStorage.setItem(tlqKey(), JSON.stringify(q.slice(-20))); else localStorage.removeItem(tlqKey()); } catch (e) {} };
const tlPush = (log, add) => (Array.isArray(log) ? log : []).concat(add).sort((a, b) => a.t < b.t ? -1 : 1).slice(-TL_MAX).map((x, i, l) => { if (x.o && x.o.p && i < l.length - TL_OV) { x = Object.assign({}, x, { o: Object.assign({}, x.o) }); delete x.o.p; } return x; });   // 경로는 최근 것만 (색인이 커지지 않게)
function tlLine(pk, res, now) {
    const ts = (pk.turns || []).map(t => Date.parse(t && t.at)).filter(x => x > 0).sort((a, b) => a - b);
    const m = x => new Date(x).toISOString().slice(0, 16);
    const o = { t: now.slice(0, 16), u: pk.uuid, v: pk.via === 'p' ? 'p' + (TLM[pk.mode] || '') : (TLM[pk.mode] || 'r'), n: (pk.turns || []).length, a: res.added || 0, c: res.changed || 0, d: (res.same || 0) + (res.dup || 0) + (res.ext || 0) };
    if (pk.from) o.f = pk.from;
    if (pk.src) o.s = pk.src;   // 묶음 방이면 진짜 케덕 대화방 (북마클릿 '전에 저장한 방이에요')
    if (ts.length) { o.k1 = m(ts[0]); o.k2 = m(ts[ts.length - 1]); }
    if (res.none) o.z = 1;
    if (res.fresh && res.fresh.length) { const w = res.fresh.slice().sort((a, b) => tKey(a) < tKey(b) ? -1 : 1), e = w.filter(x => Date.parse(x.at) > 0); o.w = [String(w[0].id)].concat(e.length ? [m(Date.parse(e[0].at)), m(Date.parse(e[e.length - 1].at))] : []); }
    if (res.ov) o.o = res.ov;
    const nm = String(pk.memo || pk.charName || '').slice(0, 30); if (nm) o.nm = nm;
    return o;
}
/* 겹친 턴 기록: 북마클릿이 안 보내고 뺀 것(pk.ov · grab.js overlap) + 보냈는데 드림홈에 글이 똑같은 게 있던 것 (locs = 저장 전에 읽은 지금 있는 턴) */
function ovOf(pk, turns, locs) {
    const v = pk.ov && typeof pk.ov === 'object' ? pk.ov : null, num = x => Math.max(0, Math.floor(+x) || 0), by = new Map(), o = {};
    if (!v && !locs) return null;
    ['r', 'n', 'f', 'm'].forEach(k => { const x = v ? num(v[k]) : 0; if (x) o[k] = x; });
    const put = (n, c, r) => { const k = n + '|' + r.replace(/[^/]*$/, ''), x = by.get(k); if (x) x[1] += c; else by.set(k, [n, c, r]); };
    (v && Array.isArray(v.p) ? v.p : []).forEach(x => { if (Array.isArray(x) && num(x[1])) put(String(x[0]).slice(0, 80), num(x[1]), /^[bw](~[a-z0-9]{1,24})?\/[^/#]+\/[^/#]+$/.test(x[2] || '') ? x[2] : ''); });
    if (locs) {
        const at = new Map(), hit = new Set(); placesOf(locs).forEach(p => p.h.forEach((h, j) => { if (h) at.set(h, (at.get(h) || []).concat([[p, p.i[j]]])); }));
        turns.forEach(t => { const got = new Set(); (at.get(hOf(t)) || []).forEach(([p, id]) => { if (got.has(p)) return; got.add(p); hit.add(t); put(p.n, 1, p.r + id); }); });
        if (hit.size) o.g = hit.size;
    }
    if (by.size) o.p = [...by.values()].sort((a, b) => b[1] - a[1]);
    return o;
}
const tlMD = t => { const k = kst(t); return k ? `${+k.slice(5, 7)}.${k.slice(8, 10)} ${k.slice(11, 16)}` : ''; };
const tlFull = t => kst(t) ? kDate(dayOf(t)) + ' ' + hm(t) : '';
const tlName = x => { const r = ((st.idx && st.idx.rooms) || {})[x.u]; return r ? roomName(r) : (x.nm || '지운 방'); };
const tlTag = x => gTag(((st.idx && st.idx.rooms) || {})[x.u]);
const tlNum = n => Number(n || 0).toLocaleString('ko-KR');
function tlRes(x) {
    if (x.z) return '이미 다 있어요 · 새로 쓴 턴 없음';
    const tk = (x.tk || []).reduce((a, p) => a + (p[1] || 0), 0);
    return [`새로 ${tlNum(x.a)}턴`, tk ? `가져온 ${tlNum(tk)}턴` : '', x.c ? `바뀐 ${tlNum(x.c)}턴` : '', x.d ? `중복 ${tlNum(x.d)}턴` : ''].filter(Boolean).join(' · ');
}
const tlDay = t => { const k = dayOf(t); return k ? `${+k.slice(5, 7)}.${k.slice(8, 10)}` : ''; };
const tlSpan = x => x.k1 ? (dayOf(x.k1) === dayOf(x.k2) ? tlDay(x.k1) : `${tlDay(x.k1)} ~ ${tlDay(x.k2)}`) : '';
function tlAll() {   // 저장된 줄 + 이 기기에 둔 줄 · 정렬 · 거르기
    const log = ((st.idx && st.idx.log) || []).map(x => Object.assign({}, x)).concat(tlQ().map(x => Object.assign({ q: 1 }, x))).filter(x => inG(x.u));
    log.sort((a, b) => a.t < b.t ? -1 : 1);
    if (log.length) log[log.length - 1].last = 1;
    return log;
}
function tlBox() {
    const all = tlAll(), f = st.tlf || '', rf = st.tlr || '', old = localStorage.getItem('cvd_tlsort') === 'old';
    let list = all.filter(x => (!f || x.v[0] === f) && (!rf || x.u === rf));
    if (!old) list.reverse();
    st.tlList = list;
    const cats = ['r', 'a', 'n', 'p'].filter(c => all.some(x => x.v[0] === c));
    const cut = st.tlMore ? list.length : 5, more = list.length - cut;
    const row = (x, i) => `<li><button type="button" class="cv-tli" data-act="tl-open" data-v="${i}"><i class="cv-tld${x.last ? ' on' : ''}"></i>`
        + `<small>${esc(TLC[x.v[0]] || '백업')}<em>·</em>${esc(tlMD(x.t))}${x.q ? '<em>·</em>이 기기' : ''}</small>`
        + `<b>${esc(tlName(x))}${x.f ? ' <u>분기</u>' : ''}${tlTag(x) ? ' ' + tagHtml(tlTag(x)) : ''}</b>`
        + `<span>${esc([tlRes(x), tlSpan(x) ? tlSpan(x) + ' 대화' : '', x.tot ? `총 ${tlNum(x.tot)}턴` : ''].filter(Boolean).join(' · '))}</span></button></li>`;
    return `<section class="cv-box cv-tl">
        <div class="cv-tlh"><div><b>작업 타임라인</b><small>누르거나 꾹 누르면 자세히 보여요</small></div><button type="button" class="cv-ic" data-act="tl-sort" aria-label="${old ? '최신 순으로' : '오래된 순으로'}" title="${old ? '오래된 순' : '최신 순'}">${SVG.sort}</button></div>
        <div class="cv-tlt"><button type="button" class="${!f ? 'on' : ''}" data-act="tl-f" data-v="">전체</button>${cats.map(c => `<button type="button" class="${f === c ? 'on' : ''}" data-act="tl-f" data-v="${c}">${TLC[c]}</button>`).join('')}</div>
        ${rf ? `<div class="cv-tlr"><span>${esc(tlName({ u: rf, nm: (all.find(x => x.u === rf) || {}).nm }))}만</span><button type="button" data-act="tl-room" data-v="">전체 방 보기</button></div>` : ''}
        <div class="cv-tlc">${list.length ? `<ol>${list.slice(0, cut).map(row).join('')}</ol>${more > 0 ? `<button type="button" class="cv-tlm" data-act="tl-more">${more}개 더 보기</button>` : ''}`
            : `<p class="cv-hint">${all.length ? '여기엔 아직 없어요' : '북마크나 붙여넣기로 백업을 저장하면 여기에 한 줄씩 쌓여요'}</p>`}</div>
    </section>`;
}
function tlOv(x) {   // 자세히 보기: 겹친 턴 · 어디서 · 왜
    const o = x.o; if (!o) return ['겹치는 곳  이 기록엔 안 남아 있어요 (지금부터 저장하는 것에 남아요)'];
    const all = (o.n || 0) + (o.g || 0), same = all - (o.f || 0) - (o.m || 0);
    if (!all) return [o.r ? `읽은 턴  ${tlNum(o.r)}턴` : '', '겹친 턴  없음'];
    return [
        o.r ? `읽은 턴  ${tlNum(o.r)}턴${x.v[0] === 'n' ? ' (최근부터 위로 · 겹친 턴이 5턴 이어지면 멈춤)' : ''}` : '',
        `겹쳐서 뺀 턴  ${tlNum(all)}턴`,
        same ? `  글이 똑같음 ${tlNum(same)}턴` : '',
        o.f ? `  같은 턴인데 글이 다름 ${tlNum(o.f)}턴 (다시 뽑았거나 고친 턴)` : '',
        o.m ? `  전에 이 기기로 보낸 턴 ${tlNum(o.m)}턴` : '',
        o.p ? `겹치는 곳  ${tlNum(o.p.length)}군데${o.p.some(p => p[2]) ? ' (누르면 그 턴이 열려요)' : ''}` : ''
    ].concat((o.p || []).filter(p => !p[2]).map(p => `  ${p[0]} · ${tlNum(p[1])}턴`));
}
async function tlOpen(i) {
    const x = (st.tlList || [])[+i]; if (!x) return;
    const rooms = (st.idx && st.idx.rooms) || {}, r = rooms[x.u], c = x.v[0];
    const how = c === 'p' ? '붙여넣기' + (TLC[x.v[1]] ? ` (${TLC[x.v[1]]} 내용)` : '') : `${TLC[c]} · ${TLW[c]}`;
    const lines = [
        `백업한 때  ${tlFull(x.t)}`,
        `보낸 방법  ${how}`,
        x.w && x.a === x.n ? '' : `받은 턴  ${tlNum(x.n)}턴${x.k1 ? `\n  ${tlFull(x.k1)}\n  ~ ${tlFull(x.k2)}` : ''}`,
        `결과  ${tlRes(x)}`,
        x.w && x.a ? `새 턴  ${tlNum(x.a)}턴${x.w[1] ? `\n  ${tlFull(x.w[1])}\n  ~ ${tlFull(x.w[2])}` : ''}` : '',
        ...(x.tk || []).map(p => `가져온 턴  ${tlNum(p[1])}턴 · ${p[0]}에서`),
        ...tlOv(x),
        tlTag(x) ? `묶음  ${tlTag(x)}` : '',
        x.tot ? `그때 방 전체  ${tlNum(x.tot)}턴` : '',
        r && roomMade(r) ? `방 첫 턴  ${roomMade(r)}${r.count ? ` · 지금 ${tlNum(r.count)}턴` : ''}` : '',
        r && r.memo && r.char ? `캐릭터  ${r.char}` : '',
        x.f ? '분기 방에서 보낸 걸 이 방에 묶었어요' : '',
        r ? '' : '이 방은 지금 목록에 없어요',
        x.q ? '이 기기에만 있어요 · 다음 백업 저장 때 같이 올라가요' : ''
    ].filter(Boolean).join('\n');
    const ps = (x.o && x.o.p) || [];
    const tk = x.tk || [];
    const ch = (r && x.w ? [['new', '새 턴 보기']] : []).concat(r ? tk.map((p, n) => ['t' + n, `가져온 턴 보기 · ${p[0]}`]) : []).concat(ps.map((p, n) => ['p' + n, `${p[0]} · ${tlNum(p[1])}턴`]).filter((c, n) => ps[n][2]), r ? [['open', '이 방 열기']] : []).concat(st.tlr === x.u ? [] : [['only', '이 방만 보기']]);
    const v = await ask({ title: tlName(x), msg: lines, choices: ch, no: '닫기' });
    if (v === 'new') return openTurn(x.u, x.w[0]);
    if (/^t\d+$/.test(v || '')) { location.hash = 'cvt=' + tk[+v.slice(1)][2]; return; }
    if (/^p\d+$/.test(v || '')) { location.hash = 'cvt=' + ps[+v.slice(1)][2]; return; }   // 겹치는 곳 → 그 턴
    if (v === 'only') { st.tlr = x.u; st.tlMore = false; redrawHome('cv-tl', tlBox()); }
    if (v === 'open') { st.room = x.u; st.data = null; st.open = null; st.onlyM = null; st.openFor = null; await render(); window.scrollTo(0, 0); }
}
function storyDays(turns) {
    let last = '';
    const out = turns.map(t => { const d = storyDate(t); if (d) last = d; return d || last; });
    const first = out.find(Boolean) || '';
    return out.map((d, i) => d || first || dayOf(turns[i].at));
}
const storyTime = t => { const w = (t.data && t.data.player_widget_template_value) || {}; const m = /(\d{1,2}):(\d{2})/.exec(String(w['시간'] || (t.data && t.data.inline_scene_context || {}).time || emoDate(t) || (t.data && t.data.environment_state || {}).time || '')); return m ? m[1].padStart(2, '0') + ':' + m[2] : ''; };
const tKey = t => { const s = kst(t.at); return (s || '9999') + '|' + String(t.id).padStart(16, '0'); };

/* ---------------- 저장 (합치기) ----------------
   방 파일(data/caveduck/<방>.json): 이름 · 상태창 틀 · 달별 턴 수만
   턴은 달별 파일(data/caveduck/<방>/<YYYY-MM>.json · 케덕에 저장된 실제 날짜 기준) → 백업할 때 바뀐 달만 다시 저장
   글(내 말 · 답 · 상태창 값)은 그대로, 매 턴 반복되는 글 아닌 것만 덜어 냄 (slim) · 케덕 장기기억 요약은 바뀔 때만 */
const monthOf = t => (kst(t.at) || '').slice(0, 7) || 'none';
const monthPath = (uuid, m) => `${CB}${uuid}/${m}.json`;
const DROP = ['stream_request_id', 'client_request_id', 'original_answer_length', 'original_ltm_length', 'original_stm_length', 'player_widget_template_original_lengths', 'post_process_completed', 'dice_rolled', 'ltm_cadence', 'player_widget_template', 'player_widget_template_labels'];
function slim(d) {
    if (!d || typeof d !== 'object') return d;
    d = Object.assign({}, d);
    DROP.forEach(k => { delete d[k]; });
    if (d.media && !(d.media.files || []).length) delete d.media;
    return d;
}
// 케덕 장기기억 요약 · 장면 인물 기억 목록은 앞 턴과 같으면 빼 둠 (바뀔 때만 남음) → 비교할 때는 그 칸들 빼고
const noLtm = d => {
    const x = Object.assign({}, d || {}); delete x.inline_long_term_memory;
    const es = x.environment_state;
    if (es && Array.isArray(es.characters)) x.environment_state = Object.assign({}, es, { characters: es.characters.map(c => { if (!c || typeof c !== 'object') return c; c = Object.assign({}, c); delete c.memories; return c; }) });
    return JSON.stringify(x);
};
function dedupeLtm(turns) {
    let last = null; const mem = {};
    for (const t of turns) {
        const v = t.data && t.data.inline_long_term_memory;
        if (v != null) { if (v === last) delete t.data.inline_long_term_memory; else last = v; }
        const cs = t.data && t.data.environment_state && t.data.environment_state.characters;
        if (Array.isArray(cs)) cs.forEach(c => {
            if (!c || !c.name || c.memories == null) return;
            const k = JSON.stringify(c.memories);
            if (mem[c.name] === k) delete c.memories; else mem[c.name] = k;
        });
    }
}
// 한 달 파일에 턴들 합치기 → { added, changed, same }
const msOf = v => { const x = typeof v === 'number' ? (v < 1e12 ? v * 1000 : v) : Date.parse(/Z|[+-]\d\d:?\d\d$/.test(String(v)) ? v : v + 'Z'); return isFinite(x) ? x : 0; };
function mergeInto(cur, list, now, res) {
    const byId = new Map(cur.turns.map(t => [String(t.id), t]));
    for (const n of list) {
        const o = byId.get(String(n.id));
        if (!o) { byId.set(String(n.id), Object.assign({ got: now }, n, { data: n.data })); if (res) res.added++; continue; }
        o.data = slim(o.data);
        if (n.up && o.up && msOf(n.up) < msOf(o.up)) { if (res) res.same++; continue; }   // 받은 게 더 옛날 것 → 지금 것 그대로
        if (noLtm(o.data) === noLtm(n.data)) { o.data = n.data; if (res) res.same++; if (!o.at && n.at) o.at = n.at; continue; }   // 같은 턴 · 빠졌던 기억 칸은 다시 채움(아래에서 다시 덜어 냄)
        // 케덕에서 고치거나 다시 뽑은 턴 → 새 것으로, 예전 것은 남겨 둠 (최근 3개)
        o.prev = [{ data: o.data, got: o.got }].concat(o.prev || []).slice(0, 3);
        // 내가 드림홈에서 고친 글: 그 뒤 케덕에서 그 글이 또 바뀌었으면 새 케덕 글이 보이게 (내 고침은 prev 에 남김)
        if (o.edit) {
            const a0 = textOf(o.data), a1 = textOf(n.data), ed = Object.assign({}, o.edit), gone = {};
            for (const part of ['q', 'a']) {
                if (ed[part] == null || a0[part] === a1[part]) continue;
                const newer = n.up && ed.at ? msOf(n.up) > msOf(ed.at) : !ed.at || !o.got || msOf(ed.at) < msOf(o.got);
                if (newer) { gone[part] = ed[part]; delete ed[part]; }
            }
            if (Object.keys(gone).length) { o.prev[0].edit = Object.assign({ at: o.edit.at }, gone); if (ed.q == null && ed.a == null && !ed.st && !ed.d) delete o.edit; else o.edit = ed; }
        }
        o.data = n.data; o.got = now; if (n.at) o.at = n.at; if (n.up) o.up = n.up; if (res) res.changed++;
    }
    cur.turns = [...byId.values()].sort((a, b) => tKey(a) < tKey(b) ? -1 : 1);
    dedupeLtm(cur.turns);
    return cur;
}
// 채팅방 이름: 직접 쓴 이름은 그대로 덮고, 저절로 읽은 케덕 방 이름(memoAuto)은 여기서 바꾼 이름을 안 덮음 (mauto = 지난번에 저절로 넣은 이름)
const memoOf = (o, pk) => { const v = String(pk.memo || '').slice(0, 60), was = (o && o.memo) || ''; return !v || (pk.memoAuto && was && was !== o.mauto) ? was : v; };
async function save(pk, onProg) {
    const r = await saveIn(pk, onProg), tl = r.tl; delete r.tl;
    if (SRC || HOST || !Array.isArray(pk.take) || !pk.take.length) return r;
    // 북마클릿에서 고른 겹치는 곳 → 이 방으로 가져옴 (take.js)
    try {
        r.took = await (await import('./take.js?v=1')).take(pk, tl, { repo: await R(), roomPath, monthPath, IDX, CLIPS, monthOf, tKey, hOf, slim, sumOf, totOf, mvPut, mvSum, mvIdx, mergeInto, tlPush, locSigs, posts: async () => (await LR()).readJSON(PJ, { posts: [] }),
            placeName: (idx, u) => { const x = ((idx && idx.rooms) || {})[u] || {}; return placeHead(mergeG(SEED_BANG, idx && idx.groups), x.g || '', roomName(x)); } }, onProg);
    } catch (e) { throw /^취소/.test(e.message || '') ? e : new Error((r.added ? `새 ${r.added}턴은 저장했는데, ` : '') + '고른 곳에서 가져오기를 못 했어요 (원래 방에 그대로 있어요): ' + (e.message || e)); }
    if (r.took.n) { delete r.none; tlQSet(tlQ().filter(x => !(tl && x.t === tl.t && x.u === tl.u))); setTimeout(() => pubKnown([]), 0); }
    return r;
}
// 글이 똑같은 턴 (이어하기 방에 예전 대화가 또 들어온 것 등) → 하나만
const sigOf = t => { const x = textOf(t.data || {}), s = ((x.q || '') + '\u0001' + (x.a || '')).replace(/\s+/g, ' ').trim(); return s.length >= 20 ? s : ''; };
/* ---------------- 중복 막기 (드림홈) ----------------
   새로 받은 턴 중 MAIN(갠홈 메인 방) · 토끼굴 AU · 다른 드림홈 방에 글이 똑같은 게 있으면 아예 안 넣음 (진짜 삭제) — 어디로 받든 (기본 · EVENT · OOC · AU · 하위) 똑같이
   드림홈 방 · 갠홈 메인 방 · AU 방 = 지금 있는 달 파일을 읽어서 견줌 (바뀐 방만 다시 · 이 기기에 기억) → 지운 턴 · 지운 방 · 목록에서 뺀 방 것은 중복으로 안 침
   (예전 sigs.json 표는 지워도 안 줄어서 없는 글을 중복으로 쳤음 → 안 씀 · 다시 만들지 말 것) */
function hsh(s) { let a = 0x811c9dc5, b = 0x9747b28c; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 16777619); b = Math.imul(b ^ c, 0x5bd1e995); b ^= b >>> 13; } return (a >>> 0).toString(36) + (b >>> 0).toString(36); }
const hOf = t => { const g = sigOf(t); return g ? hsh(g) : ''; };
const shown = idx => Object.entries((idx && idx.rooms) || {}).filter(([, r]) => !(r && r.hide)).map(([u]) => u);   // 목록에서 뺀 방은 없는 걸로 (다시 보내면 돌아옴)
// 턴 묶음 f = [[달, [글 지문('' = 짧은 턴)], [턴 id]]] (방의 달 파일마다 · 지문과 id 자리가 같음)
const fOf = (m, ts) => [m, (ts || []).map(hOf), (ts || []).map(t => String(t.id))], fh = f => f.flatMap(x => x[1]).filter(Boolean), fi = f => f.flatMap(x => x[2]);
let MAINX = null, MAINF = {};   // 겹치는 곳 경로용: 색인 · 방 파일 · { 방: f }
let MAINS = null, MAINI = [];   // MAINI = 메인 방 턴 id (북마크 3: 케덕이 나중에 글을 다듬어 지문이 달라져도 같은 턴으로)
async function mainSigs(onProg) {
    if (MAINS) return MAINS;
    if (!await white.ready()) throw new Error('메인이랑 겹치는 턴을 빼야 해서 MAIN 잠금을 먼저 풀어 주세요 (사이드바 MAIN → 갠홈 비밀번호)');
    const r = white.repo, b = white.base;
    const idx = await r.readJSON(b + 'index.json', { rooms: {} });
    const us = shown(idx).sort();   // 메인 + 토끼굴 AU 방 전부 (드림홈에선 #wau 로 같이 보임)
    if (!us.length) return (MAINS = new Set());
    const rs = await Promise.all(us.map(async u => [u, (await r.readJSON(b + u + '.json', {})) || {}]));
    const key = rs.map(([u, x]) => u + '|' + JSON.stringify(x.months || {}) + '|' + (Array.isArray(x.turns) ? x.turns.length : '')).join('\n');
    MAINX = { idx, x: Object.fromEntries(rs) };
    const use = (g, f) => { const all = Object.values(f); MAING = g; MAINF = f; MAINI = [...new Set(all.flatMap(fi))]; return (MAINS = new Set(all.flatMap(fh))); };
    try { const c = JSON.parse(localStorage.getItem('bang_main_sigs') || 'null'); if (c && c.k === key && c.g && c.f) return use(c.g, c.f); } catch (e) {}
    const f = {}, g = new Set(), put = (u, m, ts) => { f[u].push(fOf(m, ts)); (ts || []).forEach(t => { const x = gOf(t); if (x) g.add(x); }); };
    rs.forEach(([u, x]) => { f[u] = []; if (Array.isArray(x.turns)) put(u, '', x.turns); });
    const ms = rs.flatMap(([u, x]) => Object.keys(x.months || {}).map(m => [u, m]));
    for (let i = 0; i < ms.length; i += 4) {
        const n = Math.min(i + 4, ms.length); if (onProg) onProg(`메인 · 토끼굴 AU 턴 확인 중 ${n}/${ms.length}`, n / ms.length);
        (await Promise.all(ms.slice(i, i + 4).map(([u, m]) => r.readJSON(b + u + '/' + m + '.json', { turns: [] })))).forEach((d, j) => put(ms[i + j][0], ms[i + j][1], d && d.turns));
    }
    try { localStorage.setItem('bang_main_sigs', JSON.stringify({ k: key, g: [...g], f })); } catch (e) {}
    return use([...g], f);
}
/* (북마크 1 · 2 로 이 기기에서 처음 보낸 방 · 예전 북마클릿 3 = pk.kh 없을 때만) '이미 있는 턴'을 알게: 저장 뒤 이 방 턴 전부 (드림홈은 + 메인) 의 지문을 북마클릿 해시(grab.js hash)로 돌려줌
   → 케덕 이 기기 localStorage 에만 기억 (저장소엔 아무것도 더 안 씀) */
function gsh(str) { let h1 = 0x811c9dc5, h2 = 5381; for (let i = 0; i < str.length; i++) { const c = str.charCodeAt(i); h1 = Math.imul(h1 ^ c, 16777619); h2 = (Math.imul(h2, 33) + c) | 0; } return (h1 >>> 0).toString(36) + (h2 >>> 0).toString(36); }
const gOf = t => { const g = sigOf(t); return g ? gsh(g) : ''; };
let MAING = null;
async function knownOf(uuid, onProg) {
    const repo = await R(), out = new Set();
    const room = (await repo.readJSON(roomPath(uuid), {}).catch(() => ({}))) || {};
    let turns = Array.isArray(room.turns) ? room.turns : [];
    const ms = Object.keys(room.months || {});
    for (let i = 0; i < ms.length; i++) {
        if (onProg) onProg(`이미 있는 턴 기억시키는 중 ${i + 1}/${ms.length}`, (i + 1) / ms.length);
        const d = await repo.readJSON(monthPath(uuid, ms[i]), { turns: [] }).catch(() => null);
        turns = turns.concat((d && d.turns) || []);
    }
    turns.forEach(t => { const g = gOf(t); if (g) out.add(g); });
    if (!SRC && !HOST) {
        if (!MAING) try { const c = JSON.parse(localStorage.getItem('bang_main_sigs') || 'null'); if (c && c.g) MAING = c.g; } catch (e) {}
        if (!MAING) { MAINS = null; await mainSigs(onProg).catch(() => {}); }
        (MAING || []).forEach(g => out.add(g));
    }
    return [...out];
}
/* 북마크 3 (새 턴만) 이 보내기 전에 묻는 '이미 있는 턴' — 방(uuid)이 아니라 글 지문(hsh)으로:
   이 방(분기면 묶일 방) 턴 전부 + 드림홈은 메인 방 · 다른 방(locSigs) 전부 → 처음 보는 분기 방 · 메인방도 이미 있는 데서 멈춤
   북마클릿은 같은 hsh 로 견줌 (grab.js hsh) · 저장소엔 아무것도 안 씀 */
/* 케덕 대화방마다 전에 저장한 기록 → { 대화방 uuid: [[언제(UTC 분), 북마크, 새로, 바뀐, 가져온, 자리, 지금 방 턴 수]…] 최근부터 10개 } · 작업 타임라인(log)에서 · 거기 없는 옛 방은 마지막 저장한 때만 (북마크 = '') */
function histOf(idx) {
    const rooms = (idx && idx.rooms) || {}, gs = mergeG(HOST ? SEEDG : SEED_BANG, idx && idx.groups), out = {}, seen = new Set(), put = (c, l) => (out[c] = out[c] || []).push(l);
    const at = (u, nm) => { const r = rooms[u]; return !r ? (nm ? nm + ' (지운 방)' : '지운 방') : HOST ? (r.g ? gName(gs, r.g) : 'MAIN') : placeHead(gs, r.g || '', roomName(r)); };
    ((idx && idx.log) || []).forEach(x => {
        const r = rooms[x.u], tk = (x.tk || []).reduce((a, p) => a + (p[1] || 0), 0); if (!(x.a || x.c || tk)) return;   // 새로 쓴 게 없는 건 안 셈
        seen.add(x.u); put(x.s || x.f || (r && r.src) || x.u, [x.t, x.v, x.a || 0, x.c || 0, tk, at(x.u, x.nm), (r && r.count) || 0]);
    });
    Object.entries(rooms).forEach(([u, r]) => { if (r && !seen.has(u) && r.at && r.count) put(r.src || u, [String(r.at).slice(0, 16), '', 0, 0, 0, at(u), r.count]); });
    Object.keys(out).forEach(c => { out[c] = out[c].sort((a, b) => a[0] < b[0] ? 1 : -1).slice(0, 10); });
    return out;
}
async function knownH(d, onProg) {   // → { h: 글 지문, ids: 턴 id } (id = 같은 턴인데 케덕이 저장 뒤 글을 다듬었거나 고친 것도 '있는 턴'으로)
    if (!UUID.test(d.uuid || '')) throw new Error('케덕 방 정보가 없어요');
    const grp = {}, br = await branchOf({ uuid: d.uuid, charName: d.charName || '', g: d.g }, true, grp), to = br.uuid;
    const out = new Set(), ids = new Set(), done = () => ({ h: [...out], ids: [...ids], g: okG(d.g), groups: grp.list || [] });
    if (!SRC && !HOST) {   // 드림홈: 모든 방 + 메인 (메인 잠겨 있으면 여기서 막힘 · 저장도 어차피 못 함)
        MAINS = null; (await mainSigs(onProg)).forEach(h => out.add(h)); MAINI.forEach(i => ids.add(i));
        const L = await locSigs(onProg); Object.values(L).forEach(x => { fh(x.f).forEach(h => out.add(h)); fi(x.f).forEach(i => ids.add(i)); });
        const t = Date.now(); return Object.assign(done(), { t, w: placesOf(L), lg: histOf(LOCX && LOCX.idx), k: await knownKey().catch(() => '') });
    }
    const repo = await R(), room = (await repo.readJSON(roomPath(to), {}).catch(() => ({}))) || {};
    let turns = Array.isArray(room.turns) ? room.turns : [];
    const ms = Object.keys(room.months || {});
    for (let i = 0; i < ms.length; i += 6) {
        if (onProg) onProg(`이미 있는 턴 확인 중 ${Math.min(i + 6, ms.length)}/${ms.length}`);
        const ds = await Promise.all(ms.slice(i, i + 6).map(m => repo.readJSON(monthPath(to, m), { turns: [] }).catch(() => null)));
        ds.forEach(x => { turns = turns.concat((x && x.turns) || []); });
    }
    turns.forEach(t => { const h = hOf(t); if (h) out.add(h); if (t.id != null) ids.add(String(t.id)); });
    return Object.assign(done(), { lg: histOf(await repo.readJSON(IDX, { rooms: {} }).catch(() => null)) });
}
// 드림홈 방마다 지금 있는 턴 → { uuid: { k, n 턴 수, f } } · k(달 요약)가 그대로인 방은 이 기기에 기억한 것 (못 읽으면 멈춤 = 모르고 두 번 넣지 않게)
let LOCS = null, LOCX = null;   // LOCX = 겹치는 곳 경로용 색인 · 방 파일
async function locSigs(onProg) {
    const repo = await LR(), idx = await repo.readJSON(LOCAL + 'index.json', { rooms: {} }), us = shown(idx), X = { idx, x: {} }, out = {}, todo = [];
    if (!LOCS) try { LOCS = JSON.parse(localStorage.getItem('bang_loc_sigs') || '{}') || {}; } catch (e) { LOCS = {}; }
    for (let i = 0; i < us.length; i += 8) await Promise.all(us.slice(i, i + 8).map(async u => {
        const x = (await repo.readJSON(LOCAL + u + '.json', {})) || {}, old = Array.isArray(x.turns) ? x.turns : [], k = (x.updated_at || '') + '|' + JSON.stringify(x.months || {}) + '|' + old.length;
        X.x[u] = x; if (LOCS[u] && LOCS[u].k === k && LOCS[u].f) { out[u] = LOCS[u]; return; }
        const o = out[u] = { k, f: old.length ? [fOf('', old)] : [] }; o.n = old.length + Object.values(x.months || {}).reduce((a, m) => a + (m.count || 0), 0); Object.keys(x.months || {}).forEach(m => todo.push([o, LOCAL + u + '/' + m + '.json', m]));
    }));
    for (let i = 0; i < todo.length; i += 6) {
        if (onProg) { const n = Math.min(i + 6, todo.length); onProg(`이미 있는 턴 확인 중 ${n}/${todo.length}`, n / todo.length); }
        (await Promise.all(todo.slice(i, i + 6).map(([, p]) => repo.readJSON(p, { turns: [] })))).forEach((d, n) => todo[i + n][0].f.push(fOf(todo[i + n][2], d && d.turns)));
    }
    LOCS = {}; Object.keys(out).forEach(u => { const o = out[u]; if (o.n === fi(o.f).length) LOCS[u] = o; }); LOCX = X;   // 턴 수가 안 맞으면 (저장 직후 옛 달 파일) 기억하지 않고 다음에 다시 읽음
    try { localStorage.setItem('bang_loc_sigs', JSON.stringify(LOCS)); } catch (e) {}
    return out;
}
/* 북마클릿 '겹치는 곳': 지금 있는 턴을 경로마다 → [{ n: 'MAIN › 2026-01' · 'OOC › 방 이름 › 2026-01', r: 그 턴 여는 주소(#cvt=) 앞부분, h, i }] (mainSigs · locSigs 다음에) */
const placeHead = (gs, g, name) => { const k = (gs.find(x => x.id === g) || {}).k; return (g ? (k && k !== g ? gName(gs, k) + ' › ' : '') + gName(gs, g) : 'bang') + ' › ' + name; };
function placesOf(locs) {
    const by = new Map();
    const add = (w, X, u, f) => {
        const r = ((X.idx && X.idx.rooms) || {})[u] || {}, gs = mergeG(w ? SEEDG : SEED_BANG, X.idx && X.idx.groups), mv = new Map();
        Object.entries((X.x[u] && X.x[u].mv) || {}).forEach(([k, ms]) => Object.values(ms || {}).forEach(ids => (ids || []).forEach(i => mv.set(String(i), mgOf(k)))));   // 카테고리를 옮긴 턴은 옮긴 곳으로
        const head = g => w ? (g ? '토끼굴 AU › ' + gName(gs, g) : 'MAIN') : placeHead(gs, g, roomName(r));
        f.forEach(([m, h, ids]) => ids.forEach((id, j) => {
            const g = mv.has(id) ? mv.get(id) : r.g || '', key = (w ? 'w' : 'b') + u + '|' + g + '|' + m; let p = by.get(key);
            if (!p) by.set(key, p = Object.assign({ n: head(g) + (m ? ' › ' + (m === 'none' ? '날짜 없음' : m) : ''), r: (w ? 'w' + (g ? '~' + g : '') : 'b') + '/' + u + '/', h: [], i: [] }, w ? {} : { s: r.src || u, o: r.g || '' }));   // s · o = 드림홈 방의 케덕 대화방 · 묶음 (북마클릿이 '지금 이 방'은 가져오기에서 뺌)
            p.h.push(h[j]); p.i.push(id);
        }));
    };
    if (MAINX) Object.entries(MAINF).forEach(([u, f]) => add(1, MAINX, u, f));
    Object.entries(locs).forEach(([u, o]) => add(0, LOCX, u, o.f));
    return [...by.values()];
}
// 이 방에 지금 있는 턴 (room = 방 파일) → { h, i }
async function ownSigs(uuid, room) {
    const repo = await R(), h = new Set(), i = new Set(), ms = Object.keys(room.months || {}), put = ts => (ts || []).forEach(t => { const x = hOf(t); if (x) h.add(x); if (t.id != null) i.add(String(t.id)); });
    put(room.turns);
    for (let n = 0; n < ms.length; n += 6) (await Promise.all(ms.slice(n, n + 6).map(m => repo.readJSON(monthPath(uuid, m), { turns: [] })))).forEach(d => put(d && d.turns));
    return { h, i };
}
async function extSigs(uuid, onProg) {
    const o = new Set(await mainSigs(onProg)), L = o.locs = await locSigs(onProg);
    Object.entries(L).forEach(([u, x]) => { if (u !== uuid) fh(x.f).forEach(h => o.add(h)); });
    return o;
}
/* 북마크 3 이 열리자마자 새 턴 수를 보이게: 지금 있는 턴 목록을 잠가서 올려 둠 (known.js · 드림홈만) · 저장 · 지우기 뒤와 케덕 화면을 열었을 때 뒤에서 · 바뀐 게 없으면 안 올림 */
const KN = () => import('./known.js?v=4');
let KEYC = null, pubRun = null, pubMore = false;   // KEYC = 목록 열쇠 (북마크 코드에 넣을 것 · null = 아직)
async function knownKey() { if (HOST) return ''; return KEYC = await (await KN()).key(await LR()); }
// add = 방금 저장한 턴 (GitHub 은 저장 직후 몇 초는 옛 파일을 줄 수 있어서 바로 더해 올리고, 9초 뒤 진짜 파일로 다시 맞춤) · 지운 뒤엔 add 없이 9초 뒤 것만
let pubAdd = [], pubLate = 0;
function pubKnown(add) {
    if (HOST || !(window.ghdb && window.ghdb.hasToken())) return;
    if (add) { pubAdd = pubAdd.concat(add); clearTimeout(pubLate); pubLate = setTimeout(() => { pubAdd = []; pubKnown(); }, 9000); if (!add.length) return; }
    if (pubRun) { pubMore = true; return; }
    pubRun = (async () => {
        await mainSigs(); const w = placesOf(await locSigs());
        if (pubAdd.length) { const [, h, i] = fOf('', pubAdd.filter(t => t.id != null)); w.push({ n: '드림홈 (방금 저장)', r: '', h, i }); }
        await knownKey(); await (await KN()).put(await LR(), w, histOf(LOCX && LOCX.idx));
    })().catch(e => { console.warn('[known]', e && e.name); }).then(() => { pubRun = null; if (pubMore) { pubMore = false; pubKnown(); } });
}
// 진행 0~1 을 큰 단계 안 a~b 로 (받는 화면 막대 · 북마클릿 막대)
const subProg = (f, a, b) => f && ((m, x) => f(m, x == null ? null : a + (b - a) * x));
async function saveIn(pk, onProg) {
    if (!pk || pk.type !== 'cvd-data' || !UUID.test(pk.uuid || '') || !Array.isArray(pk.turns)) throw new Error('케덕 백업 내용이 아니에요');
    if (!hasW() && !await canW()) throw new Error(noTok());
    const repo = (await R()), now = new Date().toISOString(), uuid = pk.uuid, g = okG(pk.g);
    const resM = {};   // 달별로 따로 셈 (커밋이 다시 시도돼도 두 번 안 셈)
    // 받은 턴 다듬기 (상태창 틀은 방에 하나만)
    const inc = []; let dupN = 0;
    for (const n of pk.turns) {
        if (n == null || n.id == null || !n.data) continue;
        if (n.data.player_widget_template && !pk.widget) pk.widget = { template: n.data.player_widget_template, labels: n.data.player_widget_template_labels || null };
        inc.push(Object.assign({ id: n.id, at: n.at || '', data: slim(n.data) }, n.up ? { up: n.up } : {}));
    }
    // 예전 형식(방 파일 하나에 턴 전부)이면 이번에 달별로 옮김
    const old = await repo.readJSON(roomPath(uuid), null).catch(() => null);
    // 받은 것 안에서 글이 똑같은 턴은 먼저 하나만 (오래된 것 남김)
    { const seen = new Set(), keep = []; inc.sort((a, b) => tKey(a) < tKey(b) ? -1 : 1).forEach(t => { const g = sigOf(t); if (g && seen.has(g)) { dupN++; return; } if (g) seen.add(g); keep.push(t); }); inc.length = 0; inc.push(...keep); }
    // 메인 · 토끼굴 AU · 다른 드림홈 방에 이미 있는 글 → 안 넣음 (묶음으로 받아도 똑같이 · 사용자가 정함: 중복은 맨 먼저 뺌)
    let extN = 0, ov = ovOf(pk, inc, null);
    if (!SRC && !HOST) {
        const ext = await extSigs(uuid, subProg(onProg, .04, .15));
        ov = ovOf(pk, inc, ext.locs);
        const keep = inc.filter(t => { const h = hOf(t); if (h && ext.has(h)) { extN++; return false; } return true; });
        inc.length = 0; inc.push(...keep);
        if (!inc.length && !old && !(pk.take || []).length) { const r = { added: 0, changed: 0, same: 0, dup: dupN, ext: extN, none: 1, ov }; tlQSet(tlQ().concat([tlLine(pk, r, now)])); return r; }
    }
    // 이 방에 이미 있는 글 → 새로 온 쪽을 뺌 (이미 저장된 턴은 저장할 때 절대 안 지움 · 하트 · 고친 글 · 화가 걸려 있을 수 있음 · 있던 것끼리 겹친 건 '중복 정리'만) · 같은 id 는 아래에서 합침
    if (old && inc.length) {
        const own = await ownSigs(uuid, old), keep = inc.filter(t => { const h = hOf(t); if (h && own.h.has(h) && !own.i.has(String(t.id))) { dupN++; return false; } return true; });
        inc.length = 0; inc.push(...keep);
    }
    const mSig = {}, mDup = {}, keptM = {}, newM = {};   // 달 파일 사이 중복 (오래된 달 것 남김 · 커밋 다시 해도 같게 달마다 따로 셈)
    const legacy = old && Array.isArray(old.turns) ? old.turns : [];
    const byMonth = {};
    const add = (m, k, t) => { (byMonth[m] = byMonth[m] || { legacy: [], inc: [] })[k].push(t); };
    legacy.forEach(t => add(monthOf(t), 'legacy', Object.assign({}, t, { data: slim(t.data) })));
    inc.forEach(t => add(monthOf(t), 'inc', t));
    const sums = {};
    // 먼저 견줘 보기 (쓰기 전에): 이미 똑같이 있는 달은 아예 안 씀 — 잠근 파일은 내용이 같아도 다시 쓰면 새 파일이라 저장소만 커짐
    // 같은 id 로 이미 있고 안 바뀐 턴 · 다른 id 인데 글이 똑같은 턴 → 중복 (달 하나라도 새 턴 · 바뀐 턴이 있으면 그 달만 씀)
    let preDup = 0;
    if (!legacy.length) {
        const ms = Object.keys(byMonth).sort();
        for (let i = 0; i < ms.length; i += 6) {
            if (onProg) onProg(`이미 있는 턴과 견주는 중 ${Math.min(i + 6, ms.length)}/${ms.length}`, .15 * Math.min(i + 6, ms.length) / ms.length);
            await Promise.all(ms.slice(i, i + 6).map(async m => {
                const cur = await repo.readJSON(monthPath(uuid, m), null).catch(() => undefined);
                if (!cur || !Array.isArray(cur.turns)) return;   // 새 달 · 못 읽음 → 예전처럼 씀
                const ids = new Set(cur.turns.map(t => String(t.id))), have = new Set(cur.turns.map(sigOf).filter(Boolean));
                const fresh = byMonth[m].inc.filter(t => { const g = sigOf(t); return ids.has(String(t.id)) || !(g && have.has(g)); });
                const r = { added: 0, changed: 0, same: 0 };
                mergeInto(JSON.parse(JSON.stringify(cur)), fresh, now, r);
                if (r.added || r.changed) return;
                preDup += byMonth[m].inc.length - fresh.length;
                resM[m] = r; mSig[m] = have; keptM[m] = new Set(); delete byMonth[m];   // 이 달은 그대로 (뒤 달 중복 거르기엔 이 달 글도 셈)
            }));
        }
    }
    const touched = Object.keys(byMonth).length > 0;
    // 턴이 많으면 달 파일들을 나눠서 저장 (한 번에 1500턴 안팎) → 마지막에 방 파일 · 색인
    const batches = []; let bt = [], bn = 0;
    for (const m of Object.keys(byMonth).sort()) {
        const c = byMonth[m].legacy.length + byMonth[m].inc.length;
        if (bt.length && bn + c > 1500) { batches.push(bt); bt = []; bn = 0; }
        bt.push(m); bn += c;
    }
    if (bt.length) batches.push(bt);
    for (let bi = 0; bi < batches.length; bi++) {
      const j = {};
      for (const m of batches[bi]) j[monthPath(uuid, m)] = { fallback: null, mutate(cur) {
            cur = cur && Array.isArray(cur.turns) ? cur : { turns: [] };
            if (byMonth[m].legacy.length) mergeInto(cur, byMonth[m].legacy, now, null);
            const had = new Set(cur.turns.map(t => String(t.id)));   // 전부터 있던 턴 = 그대로 둠
            mergeInto(cur, byMonth[m].inc, now, resM[m] = { added: 0, changed: 0, same: 0 });
            const prior = new Set(); Object.keys(mSig).forEach(k => { if (k < m) mSig[k].forEach(g => prior.add(g)); });
            const mine = new Set(cur.turns.filter(t => had.has(String(t.id))).map(sigOf).filter(Boolean)); mDup[m] = 0;
            cur.turns = cur.turns.filter(t => { const g = sigOf(t); if (!g || had.has(String(t.id))) return true; if (prior.has(g) || mine.has(g)) { mDup[m]++; resM[m].added--; return false; } mine.add(g); return true; });
            mSig[m] = mine;
            newM[m] = cur.turns.filter(t => !had.has(String(t.id))).map(t => ({ id: t.id, at: t.at }));
            keptM[m] = new Set(cur.turns.map(t => String(t.id)));   // OOC 서랍엔 중복 거른 뒤 남은 턴만
            sums[m] = sumOf(cur.turns);
            return cur;
        } };
      if (onProg) onProg(batches.length > 1 ? `저장 중 ${bi + 1}/${batches.length} · ${batches[bi][0]}${batches[bi].length > 1 ? ' ~ ' + batches[bi][batches[bi].length - 1] : ''}` : `턴 저장 중… ${inc.length}턴`, .16 + .68 * bi / batches.length);
      await repo.commit('케덕 백업 ' + (pk.charName || uuid.slice(0, 8)) + (batches.length > 1 ? ` (${bi + 1}/${batches.length})` : ''), {}, j, onProg && onProg.wait);
    }
    // 바뀐 달이 하나도 없고 방 이름 · 캐릭터도 그대로면 방 정보도 안 씀 (커밋 0개)
    let metaSame = false;
    if (!touched) {
        const i0 = (await repo.readJSON(IDX, { rooms: {} }).catch(() => null)) || {}, r0 = i0.rooms || {};
        const o = r0[uuid];
        metaSame = !!o && !o.hide && memoOf(o, pk) === (o.memo || '') && (!pk.charName || o.char === pk.charName)
            && JSON.stringify(mergeG(i0.groups, worth(pk.groups, g))) === JSON.stringify(mergeG(i0.groups, []));   // 묶음 이름을 북마클릿에서 바꿨으면 그건 저장
    }
    if (onProg) onProg(metaSame ? '이미 다 있어요 · 아무것도 안 써요' : '방 정보 · 메모리 저장 중…', .86);
    const res = { added: 0, changed: 0, same: 0 };
    if (!touched) res.none = 1;   // 쓴 턴 없음 (북마클릿 · 받는 카드에 '이미 다 있어요')
    Object.values(resM).forEach(r => { res.added += r.added; res.changed += r.changed; res.same += r.same; });
    res.dup = dupN + preDup + Object.values(mDup).reduce((a, n) => a + n, 0);
    res.ext = extN; res.ov = ov; res.fresh = Object.values(newM).flat();
    const tl = tlLine(pk, res, now), tlq = tlQ();   // 작업 타임라인 한 줄 (+ 이 기기에 둔 줄)
    const j = {};
    let total = {};
    j[roomPath(uuid)] = { fallback: null, mutate(cur) {
        cur = Object.assign({ uuid }, cur || {});
        delete cur.turns;
        cur.months = Object.assign({}, cur.months || {}, sums);
        cur.ltmAcc = accLtm(cur.ltmAcc, legacy.concat(inc));   // 케덕 메모리 예전 버전도 다 남김
        if (pk.charName) cur.char = pk.charName;
        if (pk.userName) cur.user = pk.userName;
        if (pk.url) cur.url = pk.url;
        if (pk.widget && pk.widget.template) cur.widget = pk.widget;
        cur.updated_at = now;
        total = totOf(cur.months);
        return cur;
    } };
    j[IDX] = { fallback: { rooms: {} }, mutate(cur) {
        cur = cur || {}; cur.rooms = cur.rooms || {};
        const r = cur.rooms[uuid] = Object.assign({}, cur.rooms[uuid] || {});
        if (pk.charName) r.char = pk.charName;
        if (pk.url) r.url = pk.url;
        if (g) { r.g = g; if (pk.src) r.src = pk.src; }   // 묶음(AU) 방
        { const gs = mergeG(cur.groups, worth(pk.groups, g)); if (gs.length) cur.groups = gs; res.groups = groupsNow(gs); }   // 북마클릿 목록도 이걸로 맞춤
        if (pk.memo) { r.memo = memoOf(r, pk); if (pk.memoAuto) r.mauto = String(pk.memo).slice(0, 60); }   // 북마클릿에 쓴 채팅방 이름 (비우면 그대로)
        delete r.hide;   // 목록에서 뺐던 방도 다시 보내면 돌아옴
        Object.assign(r, total, { at: now });   // 달 파일 → 방 파일 순서로 합친 뒤라 턴 수 · 날짜 범위가 들어 있음
        if (total.count) tl.tot = total.count;
        cur.log = tlPush(cur.log, tlq.concat([tl]));   // 작업 타임라인
        return cur;
    } };
    if (!metaSame) { await repo.commit('케덕 백업 ' + (pk.charName || uuid.slice(0, 8)) + ' · 방 정보', {}, j, onProg && onProg.wait); if (tlq.length) tlQSet([]); }
    else { const r0 = ((st.idx && st.idx.rooms) || {})[uuid]; if (r0 && r0.count) tl.tot = r0.count; tlQSet(tlq.concat([tl])); }   // 커밋 0개 → 이 기기에 두었다가 다음 저장 때 같이
    // OOC 서랍: 새로 들어온 턴의 내 인풋 중 OOC: 지시 (ooc.js · 실패해도 백업은 그대로)
    if (!HOST && touched && onProg) onProg('OOC 서랍 정리 중…', .92);
    if (!HOST && touched) try { const o = await import(new URL('../ooc.js?v=' + ((window.BANG_V || {}).ooc || 1), import.meta.url).href); res.ooc = await o.addTurns(SRC ? 'w' : 'b', uuid, pk.memo || pk.charName || '', inc.filter(t => { const k = keptM[monthOf(t)]; return !k || k.has(String(t.id)); }), !!g); } catch (er) { console.warn('[ooc]', er); }
    window.dispatchEvent(new Event('bang-cave'));   // 사이드바 미분류 수
    res.tl = tl; delete res.ov; delete res.fresh;
    return res;
}

/* ---------------- 분기 (케덕에서 갈래를 판 방들) ----------------
   처음 보는 방이면 기존 방에 합칠지 물어봄 → 색인 alias {갈래 uuid: 합칠 방} · 같은 글은 저장할 때 하나로 */
// 분기 방(케덕 uuid 가 달라도) → 같은 캐릭터 메인 방 하나로 자동 합침 (같은 글은 저장할 때 하나로 · 분기 정리는 드림홈에서)
const BANG_SPLIT = !HOST;   // white: 분기 방은 메인 방으로 자동 합침 (예전 그대로)
async function branchOf(pk, dry, grp) {   // dry = 묶을 방만 찾고 색인엔 안 씀 (북마크 3 '이미 있는 턴' 물어볼 때)
    const idx = await (await R()).readJSON(IDX, { rooms: {} }).catch(() => ({ rooms: {} }));
    const rooms = idx.rooms || {}, g = okG(pk.g);
    if (grp) grp.list = mergeG(idx.groups, []);
    if (BANG_SPLIT) {   // 방째 옮긴 방: 옮겨 온 자리로 보내면 그 방에 · 예전 자리로 보내도 옮긴 방에 (둘로 안 갈라지게)
        const mine = Object.entries(rooms).filter(([u, r]) => r && r.was && (r.src || u) === pk.uuid), h = mine.find(([, r]) => (r.g || '') === g) || (!Object.entries(rooms).some(([u, r]) => r && !r.was && (r.src || u) === pk.uuid && (r.g || '') === g) && mine.find(([, r]) => r.was.includes(g)));
        if (h) return Object.assign({}, pk, { uuid: h[0], src: pk.uuid, g: h[1].g || '' }, (h[1].g || '') !== g ? { mvg: h[1].g || '' } : {});
    }
    if (g) pk = Object.assign({}, pk, { uuid: gid(g, pk.uuid), src: pk.uuid });   // 묶음(AU): 기본과 안 섞이는 방 id · 아래 합치기도 그 묶음 안에서만
    let to = (idx.alias || {})[pk.uuid];
    if (BANG_SPLIT) return to && to !== pk.uuid ? Object.assign({}, pk, { uuid: to, from: pk.uuid }) : pk;   // 드림홈: 분기(AU · OOC) 방은 따로 둠 · 묶어 둔 것만 합침
    if (!to && !rooms[pk.uuid]) {
        const list = Object.entries(rooms).filter(([, r]) => ((r && r.g) || '') === g).sort((a, b) => (b[1].count || 0) - (a[1].count || 0));   // 턴 제일 많은 방 = 메인 (AU 는 AU 끼리)
        const same = list.filter(([, r]) => r.char && pk.charName && r.char === pk.charName), cand = (same.length ? same : list.filter(([, r]) => !r.char || !pk.charName))[0];
        if (cand) {
            to = cand[0];
            if (!dry) await saveIdx(cur => { cur.alias = Object.assign({}, cur.alias || {}, { [pk.uuid]: to }); return cur; }, '케덕 백업: 분기 방 → 메인 방');
        }
    }
    return to && to !== pk.uuid ? Object.assign({}, pk, { uuid: to, from: pk.uuid }) : pk;
}

/* ---------------- 북마클릿에서 받기 ---------------- */
const JOBS = window.__cvdJobs || (window.__cvdJobs = {});
const KNOWN = window.__cvdKnown || (window.__cvdKnown = {});   // 북마크 3 '이미 있는 턴' 물음 (rid 별)
/* 받는 화면 진행 카드 (사진 올리기 현황 막대처럼): 위 가운데 · 받은 턴 수 · 지금 하는 일 · 막대 · 걸린 시간 → 끝나면 ✓ 결과 (톡 = 닫기 · 10초 뒤 저절로) */
function recvCard(sub, stop) {
    let c = document.getElementById('cv-recv');
    if (!c) { c = document.createElement('div'); c.id = 'cv-recv'; c.className = 'cv-recv'; document.body.appendChild(c); c.addEventListener('click', e => { if (e.target.closest('button')) { if (c._stop) c._stop(); } else c.remove(); }); }
    c._stop = stop;
    c.innerHTML = '<div class="cv-rv-h"><i></i><b>케덕 백업 받는 중</b><em>0초</em></div><p class="cv-rv-m"></p><div class="cv-rv-bar"><i></i></div><small class="cv-rv-s"></small><button type="button" class="cv-rv-x">취소</button>';
    c.className = 'cv-recv'; clearTimeout(c._t); clearInterval(c._iv);
    const t0 = Date.now(), q = k => c.querySelector(k);
    const sec = () => { const n = Math.round((Date.now() - t0) / 1000); q('em').textContent = n < 60 ? n + '초' : Math.floor(n / 60) + '분 ' + (n % 60) + '초'; };
    let tu = Date.now(); c._iv = setInterval(() => { sec(); if (Date.now() - tu > 60000) { tu = Infinity; q('.cv-rv-m').textContent = '1분째 그대로예요 · 인터넷이 끊겼을 수 있어요 · 취소하고 다시 보내 보세요'; } }, 1000);
    q('.cv-rv-s').textContent = sub || '';
    const end = (cls, title, msg) => { clearInterval(c._iv); sec(); c.classList.add(cls); q('.cv-rv-x').remove(); q('b').textContent = title; q('.cv-rv-m').textContent = msg; if (cls === 'ok') { q('.cv-rv-bar i').style.width = '100%'; c._t = setTimeout(() => c.remove(), 10000); } };
    return {
        set(msg, p) { tu = Date.now(); if (!c.isConnected) document.body.appendChild(c); q('.cv-rv-m').textContent = msg; if (p != null) q('.cv-rv-bar i').style.width = Math.round(p * 100) + '%'; },
        done: (title, msg) => end('ok', '✓ 케덕 백업 ' + title, msg),
        fail: msg => end('err', /^취소/.test(msg) ? '케덕 백업 취소' : '저장 실패', msg)
    };
}
function listen() {
    if (window.__cvdListen) return;
    window.__cvdListen = true;
    window.addEventListener('message', async e => {
        const relay = HOST && e.source === window.parent && e.data && e.data.__cv;   // white: 바깥 화면이 케덕 창 것을 넘겨 줌
        if (!relay && (!CAVE.test(e.origin) || !e.data || typeof e.data !== 'object')) return;
        const reply = relay ? m => { try { window.parent.postMessage({ __cv: 1, m }, location.origin); } catch (er) {} } : m => { try { e.source.postMessage(m, e.origin); } catch (er) {} };
        if (relay) e = { data: e.data.m || {} };
        if (!e.data || typeof e.data !== 'object') return;
        // 보내기 번호(rid)별 상태: 같은 걸 다시 보내도 한 번만 저장 · 물어보면 진행/결과 다시 알려 줌 (중간에 사라진 건 ready → 북마클릿이 다시 보냄)
        const rid = e.data.rid, J = JOBS[rid];
        const tell = j => reply(j.res ? Object.assign({ type: 'cvd-saved', rid }, j.res) : j.err ? { type: 'cvd-error', rid, msg: j.err } : { type: 'cvd-progress', rid, msg: j.msg, p: j.p });
        if (e.data.type === 'cvd-stop') { if (J) { if (J.quit) J.quit(); } else if (rid) { JOBS[rid] = { err: '취소했어요' }; note(''); } return; }   // 북마클릿에서 취소
        // 북마크 3: 보내기 전에 '이미 있는 턴' 물어봄 (hello 에 ask · rid 마다 한 번만 셈 · 물을 때마다 진행/결과 · 답도 progress 에 실어서 — white 바깥 창 중계가 아는 형식 그대로)
        if (e.data.type === 'cvd-hello' && e.data.ask === 'known' && rid && !J) {
            let k = KNOWN[rid];
            const say = () => reply(k.h ? { type: 'cvd-progress', rid, kh: 1, cap: 3, h: k.h, ids: k.ids, g: k.g, groups: k.groups, t: k.t, w: k.w, lg: k.lg, k: relay ? '' : k.k, msg: '이미 있는 턴 ' + k.h.length + '개' } : k.err ? { type: 'cvd-error', rid, msg: k.err } : { type: 'cvd-progress', rid, msg: k.msg, p: null });
            if (!k) {
                k = KNOWN[rid] = { msg: '이미 있는 턴 확인 중…' }; note(k.msg);
                knownH(e.data, m => { k.msg = m; }).then(r => { k.h = r.h; k.ids = r.ids; k.g = r.g; k.groups = r.groups; k.t = r.t; k.k = r.k; k.w = r.w; k.lg = r.lg; note(''); }, er => { k.err = er.message || String(er); note('확인 실패: ' + k.err); }).then(say);
            }
            return say();
        }
        if (e.data.type === 'cvd-hello') return J ? tell(J) : reply({ type: 'cvd-ready', g: 2 });   // g = 묶음(AU)을 아는 화면 (2 = 드림홈 백업 카테고리도) (모르는 예전 화면이면 북마클릿이 안 보내고 새로 엶)
        if (e.data.type !== 'cvd-data' || !Array.isArray(e.data.turns)) return;
        if (J) return tell(J);
        const job = { msg: '받는 중…', p: .03 };
        // 취소 (받는 카드 · 북마클릿): 바로 멈춘 걸로 보이고, 뒤에서 하던 저장은 다음 단계에서 그만둠 (prog · ghdb onWait.stop)
        let cut; const stop = new Promise((_, no) => { cut = no; }); stop.catch(() => {});
        job.quit = () => { if (job.res || job.err || job.off) return; job.off = true; cut(new Error('취소했어요' + (job.p >= .16 ? ' · 그 전에 저장된 턴은 그대로 있어요' : ''))); };
        if (rid) JOBS[rid] = job;
        const card = recvCard(e.data.turns.length + '턴 받았어요', job.quit);
        const prog = (msg, p) => { if (job.off) throw new Error('취소했어요'); job.msg = msg; if (p != null) job.p = Math.max(job.p, p); reply({ type: 'cvd-progress', rid, msg, p: job.p }); card.set(msg, job.p); note(msg); };
        prog.wait = Object.assign(() => {}, { stop: () => !!job.off }); let mine = false;
        try {
          const [pk, r] = await Promise.race([stop, (async () => {
            if (window.__cvdBusy) { prog('앞에 받은 것 저장 끝나면 이어서 저장해요…'); while (window.__cvdBusy) { await new Promise(r => setTimeout(r, 400)); if (job.off) return stop; } }   // 줄 서서 (안 버림)
            window.__cvdBusy = mine = true;
            prog('케덕에서 ' + e.data.turns.length + '턴 받았어요 · 저장 준비 중…', .03);
            const pk = await branchOf(e.data);
            const r = await save(pk, prog);
            if (!e.data.kh && (e.data.want || e.data.mode === 'new')) try { r.known = await knownOf(pk.uuid, subProg(prog, .93, .99)); } catch (er) {}   // 북마클릿 3: 이 방 이미 있는 턴 지문
            return [pk, r]; })()]);
            if (!r.groups) r.groups = groupsNow();
            if (pk.mvg != null) r.mvg = pk.mvg;   // 방째 옮긴 방 → 북마클릿 '백업할 곳'도 따라오게
            if (HOST || pk.g) st.idx = null;   // 색인은 다음에 그릴 때 새로 (새 방 · 새 AU)
            job.res = r; job.p = 1;
            tell(job);
            pubKnown(e.data.turns.filter(t => t && t.data));
            const sum = (HOST && okG(pk.g) ? `${gName(r.groups, pk.g)}에 따로 저장 · 메인은 그대로 (목록에서 같은 달 메인 밑에 있어요) · ` : '') + (r.none ? '아무것도 안 썼어요 · ' : '') + `새로 ${r.added}턴${r.changed ? ` · 바뀐 ${r.changed}턴` : ''} · 중복 ${r.same}턴${r.dup ? ` · 글이 같은 ${r.dup}턴은 하나로` : ''}${r.ext ? ` · 메인 · 다른 방과 겹쳐서 뺀 ${r.ext}턴` : ''}${r.ooc ? ` · OOC 서랍에 ${r.ooc}개` : ''}`;
            const got = r.took ? ` · 가져온 ${r.took.n}턴${r.took.ep ? ` (화로 묶인 ${r.took.ep}턴은 그대로 둠)` : ''}` : '';
            note((r.none ? '이미 다 있어요 · ' : '저장했어요 · ') + sum + got); card.done(r.none ? '이미 다 있어요' : '저장했어요', sum + got);
            if (!SRC && !FIX && !HOST && okG(pk.g)) { const h = 'caveduck/' + pk.g; if (location.hash === '#' + h) { G = pk.g; st.room = null; render(); } else location.hash = h; }   // 백업 카테고리로 받음 → 그 목록
            else if (!SRC && !FIX && !HOST) location.hash = 'inbox/' + pk.uuid;   // 받은 방 → 미분류함에서 바로 묶기
            else if (HOST && okG(pk.g) !== GOPT && !(GOPT === '@' && okG(pk.g))) { G = GOPT; st.room = st.data = null; render().then(gTell, () => {}); }   // 다른 묶음(AU)으로 받음 → 보던 목록 그대로 (메인 밑에 AU 카드) (예전엔 여기서 AU 목록으로 바뀌어 메인이 사라진 것처럼 보였음)
            else { st.room = pk.uuid; st.data = null; render().then(gTell, () => {}); }
        } catch (er) {
            job.err = er.message || String(er);
            tell(job);
            note('저장 실패: ' + job.err); card.fail(job.err);
        } finally { if (mine) window.__cvdBusy = false; }
    });
    // 북마클릿이 연 창이면 먼저 '준비됐어요'
    try { if (window.opener) window.opener.postMessage({ type: 'cvd-ready', g: 2 }, 'https://caveduck.io'); } catch (e) {}
}
function note(t) { const m = root && root.isConnected ? root.querySelector('#cv-msg') : null; if (!m) { if (t && /실패|못 |없어요/.test(t)) window.bangAsk.say(t); return; } m.hidden = !t; m.textContent = t || ''; }
// 한 번에 하나만: 요청이 끝날 때까지 다른 버튼은 안 먹고, 위에 '저장 중' 동그라미 · 누른 버튼에도 동그라미
let BUSY = false;
const DONE = {};   // 방금 끝난 버튼: 1.5초 안에 또 눌린 건 무시 (끝나자마자 한 번 더 눌러 두 번 저장되는 것 막기)
async function work(btn, label, fn) {
    const key = btn && btn.dataset ? (btn.dataset.act || btn.id || '') + '|' + (btn.dataset.v || '') : '';
    if (BUSY && key && key === work.k) return;   // 같은 버튼 두 번 → 한 번만
    if (BUSY) { note('앞에 것 저장 끝나면 바로 이어서 할게요'); while (BUSY) await new Promise(r => setTimeout(r, 120)); }   // 다른 버튼은 줄 서서 (안 버림)
    if (key && Date.now() - (DONE[key] || 0) < 1500) return;
    BUSY = true; work.k = key;
    const on = root && root.isConnected, ld = document.createElement('div');
    ld.className = 'cv-load'; ld.setAttribute('role', 'status'); ld.innerHTML = '<i></i><span></span>'; document.body.appendChild(ld);   // 늘 body 에 (글 칸 안에 두면 화면 머리에 가려짐)
    ld.querySelector('span').textContent = label || '저장 중…';
    if (on) root.classList.add('cv-busy');
    if (btn) btn.classList.add('busy');
    try { return await fn(); }
    catch (er) { note('실패: ' + (er && er.message || er)); }
    finally { BUSY = false; if (key) DONE[key] = Date.now(); ld.remove(); if (on) root.classList.remove('cv-busy'); if (btn && btn.isConnected) btn.classList.remove('busy'); }
}

// 화면이 먼저 바뀌는 것들 (형광펜 · 하트 · 색 · 글 꾸밈 · 되돌리기 …): 막지 않고 바로 하고, 저장은 뒤에서 (keep → 유리 알약 '저장 중…')
let QK = null;
async function quick(btn, fn) {
    if (BUSY) { note('앞에 것 저장 끝나면 바로 이어서 할게요'); while (BUSY) await new Promise(r => setTimeout(r, 120)); }
    while (QK) await QK;   // 연달아 누르면 차례로 (안 버림)
    let free; QK = new Promise(r => { free = r; });
    try { return await fn(); }
    catch (er) { note('실패: ' + (er && er.message || er)); }
    finally { QK = null; free(); }
}
// 화면에 보인 값(v)을 저장 끝날 때까지 잡아 두고(ghdb.hold → 다시 읽어도 그 값) 뒤에서 커밋 · 다 끝나면 받은 최신본으로 adopt
const PN = {};   // 파일마다 아직 저장 안 된 수
function keep(repo, path, v, job, adopt) {
    const k = repo.base + '|' + path, h = window.ghdb && window.ghdb.hold; PN[k] = (PN[k] || 0) + 1;
    let rel = h && v ? h(repo.base, path, v) : null;
    later(job, { done: out => { if (rel) rel(); rel = null; if (--PN[k] <= 0) { delete PN[k]; if (adopt) adopt(out); } } });
}

// 방 · 달 파일을 새로 읽기 전에: 아직 저장 중인 하트 · 글 고침이 있으면 끝날 때까지 (못 했으면 15초만)
async function settled() { const t0 = Date.now(); while (Date.now() - t0 < 15000 && Object.keys(PN).some(k => /\|(room|text):/.test(k))) await new Promise(r => setTimeout(r, 100)); }

/* ---------------- 북마클릿 코드 ---------------- */
function grabUrl() { if (HOST && HOST.grab) return HOST.grab; return new URL('./grab.js', import.meta.url).href.split('?')[0]; }   // bunny/ 는 기준 주소가 위(../)
// mode 'all' = 북마크 2 (대화 전부) · 없으면 북마크 1 (최근 턴)
// white(HOST.site) = 같은 북마클릿 엔진에 사이트만 알려 줌 (grab.js 맨 위 WH)
const siteJs = () => HOST && HOST.site ? "window.__cvdSite='" + HOST.site + "';" : '';
const keyJs = () => !HOST && KEYC ? "window.__cvdKey='" + KEYC + "';" : '';   // 목록 열쇠 (known.js) → 처음 쓰는 기기에서도 열자마자 새 턴 수
function loaderCode(mode) {
    return "javascript:(function(){" + siteJs() + keyJs() + (mode === 'all' || mode === 'new' ? "window.__cvdMode='" + mode + "';" : '') + "var s=document.createElement('script');s.src='" + grabUrl() + "?'+Date.now();s.onerror=function(){alert('케덕이 바깥 코드를 막았어요. " + (HOST ? '갠홈' : '드림홈') + " 케덕 백업에서 [전체 코드]로 북마크를 다시 만들어 주세요.')};document.body.appendChild(s)})()";
}
let FULL = '';   // 전체 코드는 미리 받아 둠 (아이폰은 버튼 누른 뒤 기다렸다 복사하면 막힘)
async function fullCode(u) {
    const src = await (await fetch((u || grabUrl()) + '?t=' + Date.now(), { cache: 'no-store' })).text();
    const slim = src.replace(/^[ \t]*\/\*[\s\S]*?\*\/[ \t]*$/gm, '').split('\n').map(l => l.replace(/\s{2,}\/\/ .*$/, '').trim()).filter(l => l && !l.startsWith('//')).join('\n');   // 설명 글은 다 빼고 (줄 끝 설명은 앞에 빈칸 둘 이상)
    return slim;
}
const fullOf = mode => 'javascript:' + encodeURIComponent(siteJs() + keyJs() + (mode === 'all' || mode === 'new' ? "window.__cvdMode='" + mode + "';" : '') + FULL);
// 복사 버튼: 눌린 표시 (✓ 복사됨 · 안 됨) → 잠깐 뒤 원래대로 · ok=null 이면 코드 받는 중 표시
function flashBtn(b, ok) {
    if (!b) return;
    if (b.dataset.lbl == null) b.dataset.lbl = b.textContent;
    clearTimeout(b._ft); b.classList.remove('cv-ok', 'cv-no', 'cv-wait');
    if (ok === null) {
        b.classList.add('cv-wait'); b.textContent = '받는 중…';
        Promise.all([FULL || fullCode().then(c => { FULL = c; }), KEYC == null ? knownKey().catch(() => { KEYC = ''; }) : 0]).catch(() => {}).then(() => { b.classList.remove('cv-wait'); b.classList.add('cv-ok'); b.textContent = '준비됐어요 · 다시 눌러요'; b._ft = setTimeout(() => { b.classList.remove('cv-ok'); b.textContent = b.dataset.lbl; }, 2500); });
        return;
    }
    b.classList.add(ok ? 'cv-ok' : 'cv-no'); b.textContent = ok ? '✓ 복사됨' : '✕ 안 됐어요';
    b._ft = setTimeout(() => { b.classList.remove('cv-ok', 'cv-no'); b.textContent = b.dataset.lbl; }, 2000);
}
async function copy(t) {
    try { await navigator.clipboard.writeText(t); return true; } catch (e) {}
    const ta = document.createElement('textarea'); ta.value = t; ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
    document.body.appendChild(ta); ta.select(); ta.setSelectionRange(0, t.length);
    let ok = false; try { ok = document.execCommand('copy'); } catch (e) {}
    ta.remove(); return ok;
}

/* ---------------- 미분류함 · 화 (드림홈) ----------------
   방에서 화로 묶은 턴 = posts.json 글 하나 {id, board, category, title, date, series, no, cave:{room, k1, k2, from, to, n}}
   (턴은 방 파일에 그대로 · 글은 범위만 → 하트 · 형광펜도 턴 그대로) · 묶이지 않은 턴 = 미분류 (#inbox)
   시리즈 = posts.json series [{id, name, board, category}] */
let MODE = '', PDB = null, EP = null;   // MODE: '' 케덕 백업 · 'inbox' 미분류함 · 'ep' 화 하나 (글 화면)
const PJ = 'data/posts.json';
const srcOf = () => SRC ? 'white' : '';   // 화가 가리키는 백업: '' 드림홈 · 'white' MAIN
const caveHit = (p, room, k1, k2) => p.cave && p.cave.room === room && (p.cave.src || '') === srcOf() && (k1 == null || !(p.cave.k2 < k1 || p.cave.k1 > k2));
const caveRanges = room => ((PDB && PDB.posts) || []).filter(p => caveHit(p, room)).map(p => p.cave);
const sentOf = ep => ((PDB && PDB.posts) || []).find(p => caveHit(p, st.room) && p.cave.k1 === ep.k1 && p.cave.k2 === ep.k2);
const inRanges = (t, rs) => { const k = tKey(t); return rs.some(r => k >= r.k1 && k <= r.k2); };
const mvN = r => Object.values((r && r.mv) || {}).reduce((a, ms) => a + Object.values(ms).reduce((b, c) => b + c, 0), 0);
const roomLeft = (u, r) => Math.max(0, (r.count || 0) - mvN(r) - caveRanges(u).reduce((a, c) => a + (c.n || 0), 0));
async function commitPosts(msg, fn) {
    if (!window.ghdb || !window.ghdb.hasToken()) throw new Error('이 기기에 GitHub 토큰이 없어요');
    const out = await (await LR()).commit(msg, {}, { [PJ]: { fallback: { boards: [], posts: [] }, mutate: db => {
        db = db || {}; db.boards = db.boards || []; db.posts = db.posts || [];
        return fn(db) || db;
    } } });
    PDB = out[PJ];
    window.dispatchEvent(new CustomEvent('bang-db', { detail: PDB }));
    return PDB;
}
// 카드에서 고른 시리즈 · 카테고리 → 없으면 만들고 {board, category, series}
function applyPick(db, v, sidNew, bidNew) {
    let board, category = '';
    if (v.cat === '+') { const ex = db.boards.find(b => b.name === v.bname); board = ex ? ex.id : bidNew; if (!ex) db.boards.push({ id: bidNew, name: v.bname }); }
    else [board, category = ''] = v.cat.split('/');
    let series = '';
    if (v.sid === '+') {
        db.series = db.series || [];
        const ex = db.series.find(x => x.name === v.sname);
        if (ex) series = ex.id; else { series = sidNew; db.series.push({ id: sidNew, name: v.sname, board, category }); }
    } else if (v.sid) series = v.sid;
    return { board, category, series };
}
// 화로 묶기 · 화 정보 고치기 카드: 제목 · 시리즈(없음 · 고르기 · 새로) · 카테고리(고르기 · 새로)
function bundleCard(o) {
    if (document.querySelector('.cv-ask:not(.out)')) return Promise.resolve(null);
    const db = PDB || {}, ser = db.series || [], cats = [];
    (db.boards || []).forEach(b => { cats.push([b.id, b.name]); Object.entries(b.cats || {}).forEach(([c, n]) => cats.push([b.id + '/' + c, b.name + ' › ' + n])); });
    const cur = o.board ? o.board + (o.category ? '/' + o.category : '') : '';
    const range = o.d1 ? (o.d1 === o.d2 || !o.d2 ? o.d1 : o.d1 + ' ~ ' + o.d2).replace(/-/g, '.') : '';
    return new Promise(res => {
        const w = document.createElement('div');
        w.className = 'cv-ask cv-bund' + (isDark() ? ' dark' : '');
        w.innerHTML = `<div class="cv-askc" role="dialog" aria-modal="true"><b>${o.edit ? '화 정보 고치기' : '화로 묶기'}</b>${o.n ? `<p>${o.n}턴${range ? ' · ' + esc(range) : ''}</p>` : ''}
            <label><span>화 제목</span><input data-f="title" value="${esc(o.title || '')}" placeholder="예: 바다에서"></label>
            <label><span>시리즈</span><select data-f="sid"><option value="">시리즈 없음 (단편)</option>${ser.map(x => `<option value="${esc(x.id)}"${x.id === o.series ? ' selected' : ''}>${esc(x.name)}</option>`).join('')}<option value="+">+ 새 시리즈</option></select></label>
            <label data-new="sid" hidden><span>새 시리즈 이름</span><input data-f="sname" value="${esc(o.sname || '')}" placeholder="예: 인어AU"></label>
            <label><span>카테고리</span><select data-f="cat"><option value="">고르기</option>${cats.map(([v, n]) => `<option value="${esc(v)}"${v === cur ? ' selected' : ''}>${esc(n)}</option>`).join('')}<option value="+">+ 새 카테고리</option></select></label>
            <label data-new="cat" hidden><span>새 카테고리 이름</span><input data-f="bname" placeholder="예: AU"></label>
            <div class="cv-askb"><button type="button" class="no">취소</button><button type="button" class="ok">${o.edit ? '저장' : '묶기'}</button></div></div>`;
        document.body.appendChild(w);
        const F = k => w.querySelector(`[data-f="${k}"]`);
        const sync = () => { w.querySelector('[data-new="sid"]').hidden = F('sid').value !== '+'; w.querySelector('[data-new="cat"]').hidden = F('cat').value !== '+'; };
        const serCat = () => { const x = ser.find(y => y.id === F('sid').value); if (!x) return; const v = x.board + (x.category ? '/' + x.category : ''); if ([...F('cat').options].some(op => op.value === v)) F('cat').value = v; };
        F('sid').addEventListener('change', () => { serCat(); sync(); });
        F('cat').addEventListener('change', sync);
        if (o.sname && !o.series) F('sid').value = '+';
        if (o.series && !cur) serCat();
        sync();
        const done = v => { w.classList.add('out'); setTimeout(() => w.remove(), 180); res(v); };
        w.addEventListener('click', e => {
            if (e.target === w || e.target.closest('.no')) return done(null);
            if (!e.target.closest('.ok')) return;
            const v = { title: F('title').value.trim(), sid: F('sid').value, sname: F('sname').value.trim(), cat: F('cat').value, bname: F('bname').value.trim() };
            const bad = k => { const el = F(k), lb = el.closest('label'); el.focus(); lb.classList.remove('bad'); void lb.offsetWidth; lb.classList.add('bad'); return false; };   // 빈칸 빨갛게
            if (!v.title) return bad('title');
            if (v.sid === '+' && !v.sname) return bad('sname');
            if (!v.cat) return bad('cat');
            if (v.cat === '+' && !v.bname) return bad('bname');
            done(v);
        });
        setTimeout(() => F('title').focus(), 60);
    });
}
const newId = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 4);
async function bundleTurns(a, b, pre) {
    if (tKey(b) < tKey(a)) [a, b] = [b, a];
    const room = st.room, rs = caveRanges(room), k1 = tKey(a), k2 = tKey(b);
    const ts = st.data.turns.filter(t => { const k = tKey(t); return k >= k1 && k <= k2; });
    st.pick = null; markPick();
    if (ts.some(t => inRanges(t, rs))) return note('이미 다른 화에 묶인 턴이 섞여 있어요');
    const rIdx = ((st.idx && st.idx.rooms) || {})[room] || {}, memo = rIdx.memo || '';
    const ex = memo && ((PDB && PDB.series) || []).find(x => x.name === memo);
    const d1 = st.sdMap.get(String(a.id)) || '', d2 = st.sdMap.get(String(b.id)) || '';
    const v = await bundleCard(Object.assign({ title: turnTitle(a), n: ts.length, d1, d2, series: ex ? ex.id : '', sname: ex ? '' : memo }, pre || {}));
    if (!v) return note('');
    return work(null, '묶는 중…', async () => { await epPost(v, { room, k1, k2, from: String(a.id), to: String(b.id), n: ts.length, d1 }); await render(); note(`'${v.title}' 로 묶었어요 · ${ts.length}턴`); });
}
// 화 글 하나 (글은 복사 안 함 · 방 + 턴 범위만 · MAIN 이면 src white) · 이미 화에 든 턴이 섞이면 막음 (중복)
async function epPost(v, c) {
    const pid = newId('cv'), sid = newId('s'), bid = newId('b'), src = srcOf();
    await commitPosts('글: 화 묶기', db => {
        if (db.posts.some(p => caveHit(p, c.room, c.k1, c.k2))) throw new Error('이미 다른 화에 묶인 턴이 섞여 있어요');
        const x = applyPick(db, v, sid, bid);
        const p = { id: x.board + '/' + pid, board: x.board, title: v.title, date: /^\d{4}-\d{2}-\d{2}$/.test(c.d1 || '') ? c.d1 : new Date().toISOString().slice(0, 10), cave: Object.assign({ room: c.room, k1: c.k1, k2: c.k2, from: c.from, to: c.to, n: c.n }, src ? { src } : {}), at: new Date().toISOString() };
        if (x.category) p.category = x.category;
        if (x.series) { p.series = x.series; p.no = db.posts.filter(q => q.series === x.series).length + 1; }
        db.posts.push(p);
        return db;
    });
}
// 케덕 백업 · MAIN 에피소드 → 드림홈 화 (white 에서 온 #sendep 도 여기로)
async function sendEp(ep, btn) {
    if (!ep || !ep.n) return;
    if (HOST) { window.open('https://xn--oi3b.love/bunny/#sendep=' + encodeURIComponent(st.room + '/' + ep.id), '_blank'); return; }
    if (!window.ghdb || !window.ghdb.hasToken()) return note('이 기기에 드림홈 GitHub 토큰이 없어요');
    if (!PDB) await work(null, '글 목록 불러오는 중…', async () => { PDB = await (await LR()).readJSON(PJ, { boards: [], posts: [] }); });
    const was = ((PDB && PDB.posts) || []).find(p => caveHit(p, st.room, ep.k1, ep.k2));
    if (was) return note(`이미 드림홈 화 '${was.title}'에 든 턴이 있어요`);
    const v = await bundleCard({ title: ep.title, n: ep.n, d1: ep.d1, d2: ep.d2 }); if (!v) return note('');
    await work(btn || null, '드림홈에 넣는 중…', async () => { await epPost(v, { room: st.room, k1: ep.k1, k2: ep.k2, from: ep.from, to: ep.to, n: ep.n, d1: ep.d1 }); redrawTools(); note(`드림홈 화 '${v.title}'로 넣었어요 · ${ep.n}턴`); });
}
/* AI 제안 (버튼 누를 때만 · 무료 키 5 → 4 → 3 → 2)
   data/caveduck/ai/req.json {room, at, ids(미분류 턴), memo} → Actions(cave-ai) → data/caveduck/ai/<방>.json {req, items:[{from, to, n, title, series, cat}], err}
   제안은 보기만 · ✓ 누르면 화로 묶기 카드에 미리 채워서 (원문 안 바꿈) */
const AIREQ = LOCAL + 'ai/req.json', aiPath = u => LOCAL + 'ai/' + u + '.json';
async function aiAsk() {
    if (!window.ghdb || !window.ghdb.hasToken()) throw new Error('이 기기에 GitHub 토큰이 없어요');
    const room = st.room, rs = caveRanges(room), at = new Date().toISOString();
    const ids = st.data.turns.slice().sort((a, b) => tKey(a) < tKey(b) ? -1 : 1).filter(t => !inRanges(t, rs)).map(t => String(t.id));
    if (!ids.length) return note('남은 턴이 없어요');
    const memo = (((st.idx && st.idx.rooms) || {})[room] || {}).memo || '';
    await (await LR()).commit('케덕 AI 제안 부탁', {}, { [AIREQ]: { fallback: {}, mutate: () => ({ room, at, ids, memo }) } });
    st.ai = { room, wait: at, items: st.ai && st.ai.room === room ? st.ai.items : null };
    try { localStorage.setItem('cvd_aibx_' + room, at); } catch (e) {}
    redrawAi(); aiPoll(room, at);
    note('AI 가 보는 중이에요 · 1~3분 (다른 거 해도 돼요)');
}
async function aiPoll(room, at) {
    for (let i = 0; i < 40; i++) {
        await new Promise(r => setTimeout(r, 15000));
        if (!st.ai || st.ai.room !== room || st.ai.wait !== at) return;
        const d = await (await LR()).readJSON(aiPath(room), null).catch(() => null);
        if (d && d.req === at) {
            st.ai = { room, items: d.items || [], err: d.err || '' };
            try { localStorage.removeItem('cvd_aibx_' + room); } catch (e) {}
            if (st.room === room && MODE === 'inbox') redrawAi();
            return note(d.err ? 'AI 실패: ' + d.err : `AI 제안 ${(d.items || []).length}개 · ✓ 누르면 묶기 카드에 채워져요`);
        }
    }
    if (st.ai && st.ai.wait === at) { st.ai.wait = null; redrawAi(); note('AI 가 답이 없어요 · 다시 눌러 주세요'); }
}
function aiLoad() {   // 방에 들어올 때: 저장된 제안 · 기다리던 것 이어서
    const room = st.room; if (st.ai && st.ai.room === room) return;
    st.ai = { room, items: null };
    let w = ''; try { w = localStorage.getItem('cvd_aibx_' + room) || ''; } catch (e) {}
    if (w && Date.now() - Date.parse(w) < 10 * 60e3) { st.ai.wait = w; aiPoll(room, w); }
    LR().then(r => r.readJSON(aiPath(room), null)).then(d => { if (d && st.ai && st.ai.room === room && !st.ai.wait) { st.ai.items = d.items || []; st.ai.err = d.err || ''; redrawAi(); } }).catch(() => {});
}
function aiItems() {
    const a = st.ai && st.ai.room === st.room ? st.ai : null; if (!a || !a.items) return [];
    const rs = caveRanges(st.room), byId = new Map(st.data.turns.map(t => [String(t.id), t]));
    return a.items.map((x, i) => Object.assign({ i }, x)).filter(x => { const A = byId.get(String(x.from)), B = byId.get(String(x.to)); if (!A || !B || x.no) return false; const k1 = tKey(A), k2 = tKey(B); return !rs.some(r => !(r.k2 < k1 || r.k1 > k2)); });
}
function aiBox() {
    if (MODE !== 'inbox' || !st.room) return '';
    const a = st.ai && st.ai.room === st.room ? st.ai : null, xs = aiItems();
    const cn = v => { const [b, c] = String(v || '').split('/'), B = ((PDB && PDB.boards) || []).find(y => y.id === b); return B ? B.name + (c && B.cats && B.cats[c] ? ' › ' + B.cats[c] : '') : ''; };
    return `<div class="cv-aibx">${a && a.wait ? '<p class="cv-hint cv-aiing">AI 가 보는 중… (1~3분)</p>' : ''}${xs.map(x => `<div class="cv-ais"><div><b>${esc(x.title || '')}</b><span>${x.series ? esc(x.series) + ' · ' : ''}${esc(cn(x.cat))}${x.n ? ' · ' + x.n + '턴' : ''}</span></div><button type="button" data-act="ai-ok" data-v="${x.i}">묶기</button><button type="button" class="sub" data-act="ai-no" data-v="${x.i}" aria-label="빼기">✕</button></div>`).join('')}</div>`;
}
function redrawAi() { const o = root && root.querySelector('.cv-aibx'); if (!o) return; const t = document.createElement('div'); t.innerHTML = aiBox(); o.replaceWith(t.firstElementChild); }
async function aiAct(a, i) {
    const x = st.ai && st.ai.items && st.ai.items[+i]; if (!x) return;
    if (a === 'ai-no') { x.no = 1; return redrawAi(); }
    const byId = new Map(st.data.turns.map(t => [String(t.id), t])), A = byId.get(String(x.from)), B = byId.get(String(x.to));
    if (!A || !B) return note('그 턴을 못 찾았어요');
    const ser = ((PDB && PDB.series) || []).find(y => y.name === x.series), [bd, ct] = String(x.cat || '').split('/');
    const okB = ((PDB && PDB.boards) || []).some(y => y.id === bd);
    await bundleTurns(A, B, { title: x.title || turnTitle(A), series: ser ? ser.id : '', sname: ser ? '' : (x.series || ''), board: okB ? bd : '', category: okB ? (ct || '') : '' });
}

// 글 화면(화 하나)의 ✎ → 제목 · 시리즈 · 카테고리 고치기
export async function epEdit(p, db) {
    PDB = db;
    const v = await bundleCard({ edit: true, title: p.title, series: p.series || '', board: p.board, category: p.category || '' });
    if (!v) return null;
    const sid = newId('s'), bid = newId('b');
    return work(null, '저장 중…', () => commitPosts('글: 화 정보', db2 => {
        const q = db2.posts.find(y => y.id === p.id); if (!q) throw new Error('이 화를 못 찾았어요');
        const x = applyPick(db2, v, sid, bid);
        q.title = v.title; q.board = x.board;
        if (x.category) q.category = x.category; else delete q.category;
        if (x.series !== (q.series || '')) {
            if (x.series) { q.series = x.series; q.no = db2.posts.filter(y => y.series === x.series && y.id !== q.id).length + 1; }
            else { delete q.series; delete q.no; }
        }
        return db2;
    }));
}
// 미분류함 첫 화면: 남은 턴이 있는 방 (오래된 방부터)
async function renderInbox() {
    root.querySelector('#cv-title').textContent = '미분류';
    root.querySelector('#cv-back').hidden = true; root.querySelector('#cv-fab').hidden = true;
    main.innerHTML = '<p class="cv-empty">불러오는 중…</p>';
    st.idx = await (await R()).readJSON(IDX, { rooms: {} }).catch(() => ({ rooms: {} }));
    if (MODE !== 'inbox' || st.room) return;
    const rooms = Object.entries(st.idx.rooms || {}).filter(([, r]) => !r.g).map(([u, r]) => [u, r, roomLeft(u, r)]).filter(x => x[2] > 0).sort((a, b) => (a[1].first || '9') < (b[1].first || '9') ? -1 : 1);
    const total = rooms.reduce((a, x) => a + x[2], 0);
    const dr = r => r.first ? ' · ' + r.first.replace(/-/g, '.') + (r.last && r.last !== r.first ? ' ~ ' + r.last.replace(/-/g, '.') : '') : '';
    main.innerHTML = `<div class="cv-ibh"><span>${rooms.length}방 · ${total}턴 남음</span><button type="button" class="sub" data-act="ibx-clean">중복 정리</button></div>` +
        (rooms.length ? `<section class="cv-list">${roomCards(rooms.map(([u, r, n]) => ({ room: u, cls: 'cv-ibr', title: roomName(r), sub: [r.memo && r.char ? r.char : '', n + '턴 남음' + dr(r)] })))}</section>`
            : '<p class="cv-empty">미분류가 없어요<br>케덕에서 북마클릿 → 드림홈 보내기로 받으면 여기 모여요</p>') +
        '<p class="cv-hint">방을 누르면 오래된 순으로 쭉 · ✎ → 화로 묶기 (시작 턴 → 끝 턴) · 중복 정리 = 메인 · 토끼굴 AU · 다른 방과 글이 같은 턴 지우기</p>';
    applyCols(); applyView();
}
// 방 안 미분류 첫 덩어리 (다음 묶인 턴 전까지) → 한 화로
async function bundleRest() {
    const rs = caveRanges(st.room), all = st.data.turns.slice().sort((a, b) => tKey(a) < tKey(b) ? -1 : 1);
    const i0 = all.findIndex(t => !inRanges(t, rs)); if (i0 < 0) return note('남은 턴이 없어요');
    let i1 = i0; while (i1 + 1 < all.length && !inRanges(all[i1 + 1], rs)) i1++;
    return bundleTurns(all[i0], all[i1]);
}
// 중복 정리: 드림홈 방들 (기본 방 → 묶음 방 · 오래된 방부터) 에서 메인 · 토끼굴 AU · 앞 방과 글이 같은 턴 지움 (고친 턴 · 하트 · 화에 묶인 턴은 남김)
async function cleanDups() {
    MAINS = null; const ms = await mainSigs(m => note(m));
    const repo = await R(), idx = await repo.readJSON(IDX, { rooms: {} });
    const rooms = Object.entries(idx.rooms || {}).filter(([, r]) => !(r && r.hide)).sort((a, b) => (a[1].g ? 1 : 0) - (b[1].g ? 1 : 0) || ((a[1].first || '9') < (b[1].first || '9') ? -1 : 1));
    const seen = new Set(ms); let gone = 0;
    for (let i = 0; i < rooms.length; i++) {
        const u = rooms[i][0]; note(`중복 찾는 중 ${i + 1}/${rooms.length}`);
        const room = await repo.readJSON(roomPath(u), null); if (!room || Array.isArray(room.turns)) continue;
        const hearts = room.hearts || {}, rs = caveRanges(u), drop = {}, mvd = new Set(Object.values(room.mv || {}).flatMap(ms => Object.values(ms).flat()).map(String));   // 카테고리를 옮긴 턴은 안 지움
        for (const m of Object.keys(room.months || {}).sort()) {
            const d = await repo.readJSON(monthPath(u, m), { turns: [] });
            ((d && d.turns) || []).slice().sort((a, b) => tKey(a) < tKey(b) ? -1 : 1).forEach(t => {
                const h = hOf(t); if (!h) return;
                if (seen.has(h) && !t.edit && !hearts[t.id] && !mvd.has(String(t.id)) && !inRanges(t, rs)) (drop[m] = drop[m] || []).push(String(t.id));
                else seen.add(h);
            });
        }
        const n = Object.values(drop).reduce((a, x) => a + x.length, 0); if (!n) continue;
        gone += n; note(`중복 ${n}턴 지우는 중 ${i + 1}/${rooms.length}`);
        const j = {}, sums = {};
        for (const m in drop) j[monthPath(u, m)] = { fallback: null, mutate: cur => { if (!cur) return cur; const ids = new Set(drop[m]); cur.turns = (cur.turns || []).filter(t => !ids.has(String(t.id))); sums[m] = sumOf(cur.turns); return cur; } };
        await repo.commit('케덕 백업: 중복 정리', {}, j);
        let tot = {};
        await repo.commit('케덕 백업: 중복 정리 · 방 정보', {}, {
            [roomPath(u)]: { fallback: null, mutate: cur => { if (!cur) return cur; cur.months = Object.assign({}, cur.months || {}, sums); tot = totOf(cur.months); return cur; } },
            [IDX]: { fallback: { rooms: {} }, mutate: cur => { if (cur && cur.rooms && cur.rooms[u]) { Object.assign(cur.rooms[u], tot); if (!tot.count) cur.rooms[u].hide = 1; } return cur; } }
        });
    }
    window.dispatchEvent(new Event('bang-cave')); pubKnown([]);
    return gone;
}

/* ---------------- 화면 ---------------- */
// 글 화면: 본문 하나를 턴 하나처럼 (✎ 꾸미기 · 고치기 · 드래그 형광펜이 케덕 백업과 같은 코드)
async function renderPost() {
    root.querySelector('#cv-back').hidden = true; root.querySelector('.cv-top').hidden = true;
    root.querySelector('#cv-fab').hidden = false;
    if (!st.idx) await postIdx();
    if (!POST || !st.data) return;   // 글에서 나가는 중 (goBack 이 st.data 를 비움)
    const t = st.data.turns[0];
    await postRender(main, POST.text, POST.post, POST.opt, marksFor(t, 'a', POST.text));
    if (POST.hooks.after) POST.hooks.after(main, PM ? PM.blocks : []);
}
let pubAt = 0;
async function render() {
    if (!pubAt && !HOST && !ONLY) pubAt = setTimeout(pubKnown, 5000);   // 열 때마다 한 번 (메인이 바뀐 것 · 못 올린 것)
    const back = root.querySelector('#cv-back'), title = root.querySelector('#cv-title');
    back.hidden = (!st.room || MODE === 'ep') && !st.epOnly;
    root.classList.toggle('cv-ibx', MODE === 'inbox'); root.classList.toggle('cv-epm', MODE === 'ep');
    { const eb = root.querySelector('#cv-menu [data-mode="ep"]'); if (eb) { eb.querySelector('b').textContent = MODE === 'inbox' ? '화로 묶기' : '에피소드 만들기'; eb.querySelector('span').textContent = MODE === 'inbox' ? '시작 턴 → 끝 턴 · 제목 · 시리즈 · 카테고리' : '시작 턴 → 끝 턴'; } }
    root.querySelector('#cv-fab').hidden = !st.room;
    if (st.editing) endEdit();
    if (st.styling) endStyle();
    root.querySelector('#cv-menu').hidden = true;
    if (POST) return renderPost();
    if (ONLY) {   // bang 메뉴: 보기 설정 · 상태창 (모든 글 · 케덕 백업 공통)
        back.hidden = true; root.querySelector('#cv-fab').hidden = true;
        title.textContent = { view: '보기 설정', hl: '형광펜 · 하트', hearts: '형광펜 · 하트' }[ONLY] || '상태창';
        main.innerHTML = '<p class="cv-empty">불러오는 중…</p>';
        if (/^(hl|hearts)$/.test(ONLY) && !window.BANG_SITE) { const M = await import('./mark-all.js?v=6'), at = main; applyCols(); applyView(); if (ONLY && at.isConnected) await M.open(at, { only: ONLY, note, forget }); return; }   // 글 · 케덕 · MAIN · 러브로그 · Log 한 목록
        st.idx = await (await R()).readJSON(IDX, { rooms: {} }).catch(() => ({ rooms: {} }));
        if (ONLY === 'view') { const S = window.BANG_SITE, two = S && S.listMode; VK = two === 'b' ? 'b' : ''; VIEW = vRead(st.idx, VK) || VIEW; viewLoaded = Promise.resolve(); applyView.mine = true; applyView(); main.innerHTML = ''; viewSheet(two ? { page: main, title: '보기 설정 · ' + two.toUpperCase(), sub: 'A · B 따로 저장돼요 · 클린룸 노트는 그 카테고리의 조절 아이콘에서' } : { page: main }); return; }
        if (ONLY === 'hl' || ONLY === 'hearts') { st.hlOpen = true; main.innerHTML = homeHl(); applyCols(); applyView(); return; }
        await loadSk(true); st.skinOpen = true; main.innerHTML = skinBar(); return;
    }
    if (MODE === 'inbox' && !st.room) return renderInbox();
    if (SRC && !await SRC.ready()) {   // MAIN: white 비밀번호 한 번 (이 기기에 키 기억)
        back.hidden = true; root.querySelector('#cv-fab').hidden = true; title.textContent = 'MAIN';
        main.innerHTML = `<form class="cv-box cv-unlock" data-form="white-key"><p>MAIN 은 갠홈(white)의 메인 방을 그대로 보여 줘요<br>갠홈 잠금 비밀번호를 이 기기에서 한 번만 넣어 주세요</p><input type="password" autocomplete="current-password" placeholder="갠홈 비밀번호" required><div class="cv-btns"><button data-v="unlock">열기</button></div></form>`;
        return;
    }
    if (FIX && !st.room) {   // MAIN: 턴 제일 많은 방 = 메인 방
        title.textContent = 'MAIN';
        main.innerHTML = '<p class="cv-empty">불러오는 중…</p>';
        try { st.idx = await (await R()).readJSON(IDX, { rooms: {} }); }
        catch (er) { main.innerHTML = `<p class="cv-empty">갠홈 백업을 못 불러왔어요<br>${esc(er.message || er)}</p>`; return; }
        if (!FIX) return;
        keepAus(st.idx);
        const top = topRoom(st.idx);
        if (!top) { main.innerHTML = '<p class="cv-empty">갠홈에 케덕 백업이 아직 없어요</p>'; return; }
        mainMons(partsOf(top[0], top[1])[0].sm);
        if (!st.onlyM) { root.querySelector('#cv-fab').hidden = true; main.innerHTML = homeList(); applyCols(); applyView(); return; }   // #main = 달 카드 목록 · #main/달 = 그 달
        st.room = top[0]; back.hidden = false; root.querySelector('#cv-fab').hidden = false;
        if (!SRC.hasToken()) note('보기만 돼요 · 형광펜 · 하트 · 고치기는 처음 할 때 white 토큰을 물어봐요');
    }
    if (!st.room) {
        title.textContent = G ? (G === '@' ? (HOST ? 'AU' : '따로 백업') : gName(groupsNow(), G)) : '케덕 백업';
        main.innerHTML = '<p class="cv-empty">불러오는 중…</p>';
        st.idx = await (await R()).readJSON(IDX, { rooms: {} }).catch(() => ({ rooms: {} }));
        if (st.room) return;
        if (G && G !== '@') title.textContent = gName(groupsNow(), G);
        if (HOST) gTell();
        if (SRC) { keepAus(st.idx); main.innerHTML = homeList(); applyCols(); applyView(); return; }   // 토끼굴 AU: 달 카드만
        main.innerHTML = `
            ${homeList()}
            ${gBox()}
            ${HOST ? `${homeHl()}${homeClips()}<button type="button" class="cv-box cv-vbtn" data-act="view"><b>보기 설정</b><span>글자 크기 · 행간 · 자간 · 대사 모양 · 간격</span><i>›</i></button>${skinBar()}` : ''}
            <details class="cv-box cv-bm"><summary>북마크 만들기 (아이폰 · 아이패드 사파리)</summary>
                <ol>
                    <li>아래 <b>[북마크 1 복사]</b> (또는 2)</li>
                    <li>사파리에서 아무 페이지나 <b>공유 → 북마크 추가</b> (이름: 케덕 백업 1)</li>
                    <li>책갈피 목록에서 그 북마크를 <b>꾹 → 편집</b> → 주소를 다 지우고 <b>붙여넣기</b></li>
                    <li>케이브덕 대화방에서 주소창 → 북마크 <b>케덕 백업 1</b> (이미 있는 턴은 하나로 합쳐져요 · 내가 고친 건 안 덮어요)</li>
                </ol>
                <div class="cv-bmv"><b>1 · 최근 턴</b><span>기본 10턴 · 케덕에서 위로 올려 불러온 만큼 · +10 더보기 (평소엔 이걸로)</span><div class="cv-btns"><button data-act="loader" data-v="">북마크 1 복사</button><button data-act="full" data-v="" class="sub">전체 코드 1</button></div></div>
                <div class="cv-bmv"><b>2 · 대화 전부</b><span>처음 백업 · 빠진 거 채울 때 (턴이 많으면 나눠서 저장 · 몇 분)</span><div class="cv-btns"><button data-act="loader" data-v="all">북마크 2 복사</button><button data-act="full" data-v="all" class="sub">전체 코드 2</button></div></div>
                <div class="cv-bmv"><b>3 · 새 턴만</b><span>이미 있는 글이 5턴 연속 나오면 그 위는 안 읽어요 · 방이 아니라 글로 봐서 분기 방 · 메인방 · 다른 기기에서 보낸 것도 같은 글에서 멈춤 (보낼 때 사이트에서 이미 있는 턴을 받아 와요)</span><div class="cv-btns"><button data-act="loader" data-v="new">북마크 3 복사</button><button data-act="full" data-v="new" class="sub">전체 코드 3</button></div></div>
                <p class="cv-hint">북마크 코드는 늘 최신 버전을 불러와요. 케덕이 막으면 전체 코드로 (고칠 때마다 다시 붙여넣기). 셋 다 만들어 두고 이름을 '케덕 백업 1' · '2' · '3'으로.${HOST ? '<br>AU 방은 북마클릿 맨 위 [백업할 곳]에서 골라요 (방마다 기억) · AU 추가 · 이름 · 지우기도 거기서' : ''}</p>
            </details>
            <details class="cv-box"><summary>붙여넣기로 넣기</summary>
                <p class="cv-hint">자동으로 못 보냈을 때 북마클릿의 [백업 내용 복사]를 여기에</p>
                <textarea id="cv-paste" rows="4" placeholder="여기에 붙여넣기"></textarea>
                <div class="cv-btns"><button data-act="paste">저장</button></div>
            </details>
            ${tlBox()}`;
        if (BAR.clip) {
            if (st.clipOpen && !st.clips) loadClips().then(() => { if (!st.room) redrawHome('cv-clips', homeClips()); });
            const tc = +(localStorage.getItem('cvd_aiclip') || 0);
            if (Date.now() - tc < 5 * 60e3 && !st.aiClip) { st.aiClip = tc; loadClips().then(() => clipPoll((st.clips && st.clips.cls_at) || '')); }
        }
        applyCols(); applyView();
        return;
    }
    if (!st.idx) st.idx = await (await R()).readJSON(IDX, { rooms: {} }).catch(() => ({ rooms: {} }));
    const rIdx = (st.idx.rooms && st.idx.rooms[st.room]) || {};
    { const g = partNow() ? mgOf(partNow()) : rIdx.g || ''; if ((HOST || (!SRC && !MODE)) && !inGrp(g)) G = g; }   // 다른 묶음 방으로 바로 옴 (형광펜 · 주소) → 뒤로 가면 그 묶음 목록
    const PT = MODE ? null : partsOf(st.room, rIdx).find(p => p.part === partNow());   // 이 화면이 보여 주는 쪽 (남은 것 · 옮긴 묶음)
    if (!st.onlyM) st.onlyM = Object.keys((PT && PT.sm) || roomMons(rIdx)).sort().reverse()[0] || '';
    const rTitle = () => HOST || WG ? (st.onlyM ? monName(st.onlyM) + (HOST && PT && PT.g ? ' · ' + gName(groupsNow(), PT.g) : '') : (rIdx.char || (st.data && st.data.char) || '케덕 백업')) : FIX ? (st.onlyM ? monName(st.onlyM) : 'MAIN') : (rIdx.memo || rIdx.char || (st.data && st.data.char) || (st.onlyM ? monName(st.onlyM) : '케덕 백업'));   // 방 안 제목 = 채팅방 이름
    title.textContent = rTitle();
    if (!st.data) {
        main.innerHTML = '<p class="cv-empty">불러오는 중…</p>';
        const want = st.room;
        await settled();
        const d = await (await R()).readJSON(roomPath(want), null).catch(() => null);
        if (st.room !== want) return;
        st.data = d || {};
        st.mt = {};   // 불러온 달 → 턴들
        if (Array.isArray(st.data.turns)) st.legacy = true;   // 예전 형식 (다음 백업 때 달별로 옮겨짐)
        else { st.legacy = false; st.data.turns = []; await loadMonth(); if (st.room !== want) return; }   // 최근 달 파일은 늘 (케덕 메모리 최신본이 맨 끝 턴에 있어서) · 고른 달은 아래에서
        title.textContent = rTitle();
        const t0 = HOST ? +(localStorage.getItem('cvd_aiep_' + want) || 0) : 0;   // white: AI 에피소드 묶는 중에 나갔다 왔으면 계속 기다림
        if (Date.now() - t0 < 6 * 60e3 && !st.aiEp) { st.aiEp = t0; aiEpPoll(want, st.data.ep_ai_at || ''); }
    }
    if (MODE && moreMonths().length) {   // 미분류함 · 화: 방 전부 (오래된 순으로 쭉)
        main.innerHTML = '<p class="cv-empty">불러오는 중…</p>';
        const want = st.room; await loadAll(); if (st.room !== want) return;
    }
    if (MODE === 'inbox') { title.textContent = rIdx.memo || rIdx.char || st.data.char || '미분류'; aiLoad(); }
    const RS = MODE ? caveRanges(st.room) : null;
    const VIS = MODE === 'inbox' ? (t => !inRanges(t, RS) && !mvOf(t.id)) : MODE === 'ep' ? (t => { const k = tKey(t); return k >= EP.cave.k1 && k <= EP.cave.k2; }) : (t => mvOf(t.id) === partNow());
    let fileM = st.legacy || MODE ? [] : Object.keys(st.data.months || {}).map(m => m === 'none' ? '날짜 없음' : m);   // 달 파일 = 채팅한 달
    if (fileM.length && st.data.mv) { const c = {}, me = partNow(); Object.entries(st.data.mv).forEach(([k, ms]) => Object.entries(ms).forEach(([m, ids]) => { c[m] = (c[m] || 0) + (k === me ? 1e9 : ids.length); if (me && k !== me) c[m] -= ids.length; })); const f2 = fileM.filter(m => me ? c[m] >= 1e9 : ((st.data.months[m === '날짜 없음' ? 'none' : m] || {}).count || 0) > (c[m] || 0)); if (f2.length) fileM = f2; }   // 이쪽 턴이 있는 달만
    if (fileM.length && !fileM.includes(st.onlyM)) { st.onlyM = fileM.sort().reverse()[0]; title.textContent = rTitle(); }   // 예전 색인(이야기 달)으로 들어왔을 때
    if (!MODE && st.onlyM && needFor(st.onlyM).length) {   // 고른 달이 든 파일만 더 불러옴
        main.innerHTML = '<p class="cv-empty">불러오는 중…</p>';
        const want = st.room; await loadFor(st.onlyM); if (st.room !== want) return;
    }
    const user = st.data.user || '나', char = st.data.char || '캐릭터';
    const groups = new Map();
    const sd = chatDays(st.data.turns), story = storyDays(st.data.turns);
    st.data.turns.forEach((t, i) => { if ((VIS && !VIS(t)) || (st.epOnly && !epIn(t))) return; const k = sd[i] || '날짜 없음'; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(t); });
    const keys = [...groups.keys()].sort().reverse();   // 채팅한 날짜 · 최근 날짜가 위
    st.groups = groups;
    st.sdMap = new Map(st.data.turns.map((t, i) => [String(t.id), sd[i] || '날짜 없음']));
    st.stMap = new Map(st.data.turns.map((t, i) => [String(t.id), story[i] || '']));   // 이야기 날짜 (케덕 메모리 맞추기)
    const mOf = k => k === '날짜 없음' ? k : k.slice(0, 7);
    if (!st.onlyM && keys.length) st.onlyM = mOf(keys[0]);
    if (MODE && st.openFor !== '*') { st.open = new Set(keys); st.openFor = '*'; }   // 미분류함 · 화: 다 펼침
    if (!MODE && st.openFor !== st.onlyM) { const k = keys.find(k => mOf(k) === st.onlyM); st.open = new Set(k ? [k] : []); st.openFor = st.onlyM; }   // 그 달 마지막 날만 펼침
    if (!st.open) st.open = new Set(keys.slice(0, 1));
    if (st.epOnly) st.open = new Set(keys);   // 에피소드만: 다 펼침
    unmountSkins();
    const hearts = st.data.hearts || {};
    // 몇 번째 턴인지 (방 전체 · 앞 달 턴 수 + 이 달 안 순서) · 누르면 그 턴 원문(JSON) 복사
    const tno = new Map();
    if (st.legacy) st.data.turns.forEach((t, i) => tno.set(String(t.id), i + 1));
    else { let base = 0; Object.keys(st.data.months || {}).sort().forEach(m => { const ts = st.mt[m]; if (ts) ts.slice().sort((a, b) => tKey(a) < tKey(b) ? -1 : 1).forEach((t, i) => tno.set(String(t.id), base + i + 1)); base += ts ? ts.length : ((st.data.months[m] || {}).count || 0); }); }
    const noB = t => tno.has(String(t.id)) ? `<button class="cv-tno" data-act="tno" data-v="${esc(t.id)}" aria-label="${tno.get(String(t.id))}번째 턴 · 원문 복사">#${tno.get(String(t.id))}</button>` : '';
    const tools = (t, hasA) => `<button class="cv-plc cv-plq" data-act="plain-t" data-v="${esc(t.id)}" aria-label="이 턴 따옴표 없는 줄 대사로 바꾸기">${IC_Q}</button>`
        + `<button class="cv-plc cv-plq" data-act="plain-r" data-v="${esc(t.id)}" aria-label="이 턴 대사로 바꾼 줄 따옴표 빼기">${IC_Q}${IC_UNDO}</button>`
        + (plainLast(t.id) ? `<button class="cv-plc cv-plx" data-act="plain-undo" aria-label="방금 대사로 바꾼 것 취소">${IC_UNDO}취소</button>` : '')
        + (BAR.mem ? `<button class="cv-ic cv-tmem${tmemOn(t.id) ? ' on' : ''}" data-act="tmem" data-v="${esc(t.id)}" aria-label="이 턴 시온 기억에">${SVG.mem}</button>` : '')
        + `<button class="cv-ic cv-heart${hearts[t.id] ? ' on' : ''}" data-act="heart" data-v="${esc(t.id)}" aria-label="하트">${SVG.heart}</button>`
        + `<button class="cv-ic cv-del" data-act="del-turn" data-v="${esc(t.id)}" aria-label="이 턴 지우기">${SVG.trash}</button>`;
    const months = [...new Set(keys.map(mOf))];
    const epD = k => k !== '날짜 없음' ? k.replace(/-0?/g, '. ') + ' ' : '';   // 턴 정보(두 번 누르면)에 날짜
    const dayHtml = k => `
        <details class="cv-day" data-day="${esc(k)}"${st.open.has(k) ? ' open' : ''}><summary><b>${esc(k === '날짜 없음' ? k : kDate(k))}</b><span>${groups.get(k).length}턴</span><button class="cv-ic cv-del" data-act="del-day" data-v="${esc(k)}" aria-label="이 날 지우기">${SVG.trash}</button></summary>
        ${groups.get(k).map(t => { const x = view(t), hasQ = x.q && x.q.trim() !== '...'; return `
            ${hasQ ? `<div class="cv-t me" data-tid="${esc(t.id)}" data-part="q" style="--hm:'${hm(t.at)}'"><i><span>${esc(user)} · ${epD(k)}${hm(t.at) || storyTime(t)}${noB(t)}${t.edit && t.edit.q != null ? ' · 고침' : ''}</span>${tools(t)}</i><div class="cv-x">${fmt(x.q, marksFor(t, 'q', x.q))}</div></div>` : ''}
            ${x.a ? `<div class="cv-t" data-tid="${esc(t.id)}" data-part="a" style="--hm:'${hm(t.at)}'"><i><span>${esc(x.name || char)}${x.greeting ? ' · 첫 인사' : ''}${t.edit && t.edit.a != null ? ' · 고침' : ''}${t.prev ? ' · 케덕에서 바뀐 적 있음' : ''}${!hasQ ? ' · ' + epD(k) + (hm(t.at) || storyTime(t)) : ''}${hasQ ? '' : noB(t)}</span>${hasQ ? '' : tools(t)}</i><div class="cv-x">${fmt(x.a, marksFor(t, 'a', x.a))}</div></div>` : ''}
            ${statusHtml(t) || emoHtml(x)}`; }).join('')}
        </details>`;
    if (MODE) {   // 미분류함 · 화: 달 막대 없이 오래된 순으로 쭉
        const n = keys.reduce((a, k) => a + groups.get(k).length, 0);
        let epInfo = '';
        if (MODE === 'ep') {   // 화 = 소설 본문: 날짜 막대 없이 · 맨 위에 이야기 속 날짜 · 턴 수 · 글자 수
            const ts = keys.slice().reverse().flatMap(k => groups.get(k));
            const sds = ts.map(t => st.stMap.get(String(t.id))).filter(Boolean), fd = d => /^\d{4}-\d{2}-\d{2}$/.test(d) ? d.slice(0, 4) + '. ' + (+d.slice(5, 7)) + '. ' + (+d.slice(8)) : d;
            const d1 = sds[0] || '', d2 = sds[sds.length - 1] || '';
            const chars = ts.reduce((a, t) => { const x = view(t); return a + ((x.q && x.q.trim() !== '...' ? x.q : '') + (x.a || '')).replace(/<[^>]*>|```[\s\S]*?```|[*_~]/g, '').replace(/\s+/g, ' ').trim().length; }, 0);
            const info = [d1 ? fd(d1) + (d2 && d2 !== d1 ? ' ~ ' + fd(d2) : '') : '', n + '턴', chars.toLocaleString() + '자'].filter(Boolean).map(esc).join('<i>·</i>');
            const hd = document.querySelector('.article-header');   // 글 머리 구분선 위 오른쪽 (본문 말고)
            if (hd) { let m = hd.querySelector('.ep-meta'); if (!m) { m = document.createElement('div'); m.className = 'ep-meta'; hd.appendChild(m); } m.innerHTML = info; }
            else epInfo = `<p class="cv-epinfo">${info}</p>`;
        }
        main.innerHTML = epInfo + (MODE === 'inbox' ? `<div class="cv-ibh"><span>${n}턴 남음</span><button type="button" data-act="ibx-ai">AI 제안</button><button type="button" data-act="ibx-all">남은 턴 한 화로</button></div>${aiBox()}` : '') +
            (keys.slice().reverse().map(dayHtml).join('') || `<p class="cv-empty">${MODE === 'inbox' ? '이 방은 다 묶었어요' : '턴이 없어요'}</p>`);
        if (st.pick) markPick();
        applyCols(); applyView(); watchStatus();
        return;
    }
    const allM = [...new Set([...(fileM.length ? fileM : Object.keys((PT && PT.sm) || roomMons(rIdx))), ...months, st.onlyM].filter(Boolean))].sort().reverse(), mk = st.epOnly ? keys : keys.filter(k => mOf(k) === st.onlyM);
    if (FIX && fileM.length) {   // 드림홈 사이드바 MAIN 아래 달 목록 (white 가 잠겨 있어서 열어 본 기기에 기억)
        mainMons(PT ? PT.sm : roomMons(rIdx));
    }
    const bar = st.epOnly ? '' : monthBar(allM, st.onlyM);
    main.innerHTML = toolsHtml() + (BAR.mem ? memBox() : '') + bar + (HOST || SRC ? '' : wentBox()) + epHead() + dupBar() + `<div class="cv-mhead"><span>${partNow() ? tagHtml(gName(groupsNow(), mgOf(partNow())) || BASEN()) + ' · ' : rIdx.g ? tagHtml(gTag(rIdx)) + ' · ' : ''}${esc(char)} · ${mk.length}일 · ${mk.reduce((a, k) => a + groups.get(k).length, 0)}턴</span><button class="cv-sort" data-act="sort" aria-label="정렬 바꾸기">${SVG.sort}<b>${sortOld() ? '오래된순' : '최신순'}</b></button></div>` + partBar(rIdx) +
        ((sortOld() ? mk.slice().reverse() : mk).map(dayHtml).join('') || '<p class="cv-empty">이 달엔 턴이 없어요</p>') +
        (SRC ? '' : `<div class="cv-btns cv-roomdel"><button class="sub" data-act="del-room">이 방 백업 전부 지우기</button></div>`);
    if (st.pick) markPick();
    if (st.msel) markSel();
    if (st.mvs) markMv();
    applyCols(); applyView();
    findMark();
    watchStatus();
    if (SENDEP) { const id = SENDEP, ep = epOf(id); SENDEP = ''; try { history.replaceState(null, '', location.pathname + location.search + '#main'); } catch (e) {} if (ep) sendEp(ep); else note('그 에피소드를 못 찾았어요'); }
}
// 달별 파일: 최근 달부터 하나씩
const moreMonths = () => st.legacy || !st.data ? [] : Object.keys(st.data.months || {}).filter(m => !(m in st.mt)).sort().reverse();
// 채팅한 달 m 의 달 파일
const needFor = m => st.legacy || !st.data ? [] : Object.keys(st.data.months || {}).filter(f => !(f in st.mt) && f === (m === '날짜 없음' ? 'none' : m));
async function loadFor(m) {
    await settled();
    const fs = needFor(m), repo = await R();
    const ds = await Promise.all(fs.map(f => repo.readJSON(monthPath(st.room, f), { turns: [] }).catch(() => ({ turns: [] }))));
    fs.forEach((f, i) => { st.mt[f] = ds[i].turns || []; });
    st.data.turns = Object.values(st.mt).flat().sort((a, b) => tKey(a) < tKey(b) ? -1 : 1);
}
async function loadMonth() {
    const m = moreMonths()[0]; if (!m) return;
    await settled();
    const d = await (await R()).readJSON(monthPath(st.room, m), { turns: [] }).catch(() => ({ turns: [] }));
    st.mt[m] = d.turns || [];
    st.data.turns = Object.values(st.mt).flat().sort((a, b) => tKey(a) < tKey(b) ? -1 : 1);
}
// 내가 고친 글(edit)이 있으면 그걸로 · 케덕 원본(data)은 그대로 둠
function view(t) {
    const x = textOf(t.data);
    if (t.edit) { if (t.edit.q != null) x.q = t.edit.q; if (t.edit.a != null) x.a = t.edit.a; }
    return x;
}

/* ---------------- 글 보기 서식 (보이는 것만 · 저장된 글은 그대로) ----------------
   *나레이션* → 별표 숨김 · "대사" → 굵게 · **굵게** · # 제목 · * 목록 · 줄마다 한 칸 띄움
   🗓 📍 … 로 시작하는 줄(케덕 상태창 쓰기 전 이모지 상태창) → 본문에서 빼고 접힌 상태창 칸으로 */
const EMO = /^\s*(🗓|💍|📍|👕|👥|💭|🔔|🚨|💕|❤|🔥|🔫|✏|📰|💘)/;
const clean = s => String(s || '').replace(/<!--[\s\S]*?-->/g, '').replace(/\{\{\s*img::[^}]*\}\}/gi, '').replace(/\r/g, '');
// ``` 울타리 안 줄(HTML 상태창)은 빼고 — 거긴 그대로 그려지니까 (두 번 나오던 것)
const emoLines = (s, all) => { let f = false; s = clean(s); if (!all) rawHtml(s).reverse().forEach(([a, b]) => { s = s.slice(0, a) + '\n' + s.slice(b); }); return s.split('\n').filter(l => { if (FENCE.test(l)) { f = !f; return false; } return (all || !f) && EMO.test(l); }).map(l => l.trim().replace(/<[^>]+>/g, '')); };
function emoDate(t) { const x = view(t); return emoLines(x.a, 1).find(l => /^\s*🗓/.test(l)) || ''; }
function emoHtml(x) {
    const ls = emoLines(x.q).concat(emoLines(x.a));
    return ls.length ? `<details class="cv-emo"><summary>상태창</summary><div>${ls.map(l => `<p>${esc(l)}</p>`).join('')}</div></details>` : '';
}
const PLAIN = 'cvd_plain_talk';   // 따옴표 없는 줄도 대사로 볼지 (이 기기만)
let plainTalk = (() => { try { return localStorage.getItem(PLAIN) === '1'; } catch (e) { return false; } })();
// 따옴표 없는 줄 → 대사 ("…" 붙임 · 원본은 그대로 · 고친 글로 저장 · 되돌리기 됨) · 이 턴 / 그 날 / 그 달 / 에피소드
const plainLine = l => { if (!l.trim() || msgOf(l) != null || EMO.test(l)) return false; const x = lineSplit(l); return !x.role && !isNarr(x.body) && !/^([#>|<`~=+-]|\d+\.\s|```)/.test(x.body) && !/[*"“”「」『』[\]]/.test(x.body); };
const toTalk = s => s.split('\n').map(l => plainLine(l) ? setRole(l, 'talk', true) : l).join('\n');
// 거꾸로: 대사로 바꿨던 줄(원본엔 따옴표 없던 줄)만 따옴표 뺌 · 원래 따옴표 있던 대사는 그대로
const fromTalk = (s, o) => { const org = new Set(clean(o).split('\n').filter(plainLine).map(l => l.trim())); return s.split('\n').map(l => { if (!l.trim() || msgOf(l) != null) return l; const u = setRole(l, 'talk', false); return u !== l && org.has(u.trim()) && setRole(u, 'talk', true) === l ? u : l; }).join('\n'); };
// one: 턴 머리 아이콘 = 그 턴에 바로 (안 묻고) · ids: 드래그로 여러 턴 고르면 '선택 범위 · n턴' 도 고를 수 있음
async function plainConv(tid, btn, back, one, ids) {
    if (String(tid) === 'post') return note('글에선 줄을 누르고 대사 버튼을 써요');
    if (st.editing || (st.styling && st.dirty.size)) return note('고친 것 먼저 ✓ 저장하고 눌러요');
    if (st.styling) endStyle();
    let t = st.data.turns.find(x => String(x.id) === String(tid)); if (!t) return;
    const d = st.sdMap.get(String(t.id)) || '', eps = (st.data.eps || []).concat(memEps()).filter(e => e.n && tKey(t) >= e.k1 && tKey(t) <= e.k2);
    const sel = ids && ids.length > 1 ? new Set(ids.map(String)) : null;
    const scope = one ? 't' : await ask({ title: back ? '대사 → 따옴표 없는 줄 (거꾸로)' : '따옴표 없는 줄 → 대사', msg: '어디까지 바꿀까요? (원본은 그대로 · 되돌리기 됨)', choices: (sel ? [['s', `선택 범위 · ${sel.size}턴`]] : []).concat([['t', '이 턴']], d && d !== '날짜 없음' ? [['d', '그 날'], ['m', '그 달']] : [], eps.map(e => ['e' + e.id, '에피소드 · ' + e.title])) });
    if (!scope) return;
    const ep = scope[0] === 'e' && eps.find(e => 'e' + e.id === scope);
    if (ep && moreMonths().length) await work(btn, '불러오는 중…', async () => { await loadAll(); await render(); });
    t = st.data.turns.find(x => String(x.id) === String(tid)) || t;
    const dOf = x => st.sdMap.get(String(x.id)) || '';
    const ts = st.data.turns.filter(x => scope === 's' ? sel.has(String(x.id)) : scope === 't' ? x === t : scope === 'd' ? dOf(x) === d : scope === 'm' ? dOf(x).slice(0, 7) === d.slice(0, 7) : ep && tKey(x) >= ep.k1 && tKey(x) <= ep.k2);
    const ch = [], old = [];
    ts.forEach(x => { const v = view(x); ['q', 'a'].forEach(part => { const s = v[part]; if (!s || s.trim() === '...') return; const nv = back ? fromTalk(s, textOf(x.data)[part] || '') : toTalk(s); if (nv !== s) { ch.push({ id: String(x.id), part, val: nv }); old.push({ id: String(x.id), part, val: s }); } }); });
    if (!ch.length) return note(back ? '되돌릴 줄이 없어요 (대사로 바꾼 줄 없음)' : '바꿀 줄이 없어요 (따옴표 없는 줄 없음)');
    const L = back ? '따옴표 빼기' : '대사로';
    const put = async (c, msg) => { await saveTexts(c, msg); const y = window.scrollY; await render(); window.scrollTo(0, y); };
    await quick(btn, async () => {
        PLAST = { tid: String(tid), h: null };   // 누른 턴 옆에 '취소' (되돌리기 시간 놓쳐도)
        await put(ch, '케덕 백업: ' + L);
        popRec(`${L} · ${ch.length}곳`, () => put(old, `케덕 백업: ${L} 되돌림`), () => put(ch, '케덕 백업: ' + L));
        note(back ? `대사로 바꾼 줄 따옴표를 뺐어요 · ${ch.length}곳` : `따옴표 없는 줄을 대사로 바꿨어요 · ${ch.length}곳`);
        PLAST.h = POPH.back[POPH.back.length - 1];
    });
}
let PLAST = null;
const plainLast = id => PLAST && PLAST.tid === String(id) && (!PLAST.h || POPH.back.includes(PLAST.h));
// '취소': 그 기록만 되돌림 (뒤에 다른 걸 했어도)
async function plainUndo(btn) {
    const h = PLAST && PLAST.h; PLAST = null; if (!h) return;
    const i = POPH.back.indexOf(h); if (i < 0) return note('이미 되돌렸어요');
    await quick(btn, async () => { await h.undo(); POPH.back.splice(i, 1); POPH.fwd.push(h); note('되돌렸어요 · ' + h.label); undoToast('되돌렸어요 · ' + h.label); window.dispatchEvent(new CustomEvent('bang-hist')); });
}
// 한 일 → 아래 잠깐 '되돌리기 · 다시하기' (드래그 바 · 툴바와 같은 기록)
function undoToast(label) { undoBar(root, POPH, label); }
// 글이 똑같은 턴 (불러온 것 중) · 있으면 방 위에 '정리' 줄 (가져올 땐 늘 자동으로 걸러짐 · 예전에 들어온 것만)
function dupCount() {
    const ts = st.data.turns, c = st._dup; if (c && c[0] === ts && c[1] === ts.length) return c[2];
    const hearts = st.data.hearts || {}, seen = new Set(); let n = 0;
    for (const t of ts) { const g = sigOf(t); if (!g) continue; if (!seen.has(g)) seen.add(g); else if (!t.edit && !hearts[t.id]) n++; }
    st._dup = [ts, ts.length, n]; return n;
}
const dupBar = () => { const n = dupCount(); return n ? `<div class="cv-dupbar"><span>글이 똑같은 턴 ${n}개</span><button type="button" data-act="dup">정리</button></div>` : ''; };
const QO = '"“「『', QC = '"”」』';
const ROLE = /^(민트|핑크|모브)\s*[:：]\s*/, ROLE_CLS = { 민트: 't-m', 핑크: 't-p', 모브: 't-o' };
// 줄 전체가 나레이션인지: **굵게** 를 빼고 보면 *…* 하나
const isNarr = b => /^\*[^*]+\*$/.test(String(b).replace(/\*\*([^*]*)\*\*/g, '$1'));
const OK_CSS = /^(color|background-color|background|font-size|font-weight|padding|border-radius)$/;
function safeStyle(st) {
    return String(st || '').split(';').map(x => x.split(':')).filter(x => x.length === 2 && OK_CSS.test(x[0].trim()) && /^[#\w\s.,()%-]+$/.test(x[1].trim())).map(x => x[0].trim() + ':' + x[1].trim()).join(';');
}
// 줄 앞 숨는 부분(제목 # · 목록 * · 민트: · 나레이션 별표)과 보이는 범위 — 꾸미기에서 글 위치 셀 때도 씀
function lineParts(s, ls, le) {
    let i = ls, e = le, m;
    while (i < e && /\s/.test(s[i])) i++;
    while (e > i && /\s/.test(s[e - 1])) e--;
    const body = s.slice(i, e), out = { ls, le, i, e, kind: '', role: '', h: 0, narr: false };
    if (!body) return out;
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(body)) { out.kind = 'hr'; return out; }
    if ((m = /^#{1,3}(?!#)\s*(?=\S)/.exec(body))) { out.h = m[0].trim().length; i += m[0].length; }   // # 큰제목 · ## 중간 · ### 작은 (띄어쓰기 없어도)
    else if ((m = /^[*\-•]\s+/.exec(body)) && !isNarr(body)) { out.kind = 'li'; i += m[0].length; }
    if ((m = ROLE.exec(s.slice(i, e)))) { out.role = m[1]; i += m[0].length; }
    if (isNarr(s.slice(i, e))) { out.narr = true; i++; e--; }
    out.i = i; out.e = e;
    return out;
}
// 한 줄에서 '작은따옴표' · ‘ ’ 자리 [시작, 끝] (기울임 · 보기 설정 sq) · don't 같은 영어 ' 와 태그 안 ' 는 아님
function sqOf(s, i, e) {
    const t = s.slice(i, e); if (!/['‘]/.test(t)) return [];
    const x = t.replace(/<[^>]*>/g, m => ' '.repeat(m.length)), out = [], re = /(?<![A-Za-z0-9가-힣])'(?=[^\s'])[^\n]*?[^\s']'(?![A-Za-z0-9'])|(?<![A-Za-z0-9가-힣])'[^\s']'(?![A-Za-z0-9'])|‘[^‘\n]*?’(?![A-Za-z])/g;
    for (const m of x.matchAll(re)) out.push([i + m.index, i + m.index + m[0].length]);
    return out;
}
// 글 한 줄 → 보이는 조각들 (숨는 기호는 빼고, 조각마다 원문 위치 data-o)
function runs(s, i, e, marks) {
    const out = []; let st = { b: 0, i: 0, u: 0, s: 0, hl: 0, q: '' }, spans = [], buf = '', at = i, mk = null;
    const sqs = sqOf(s, i, e); let sq = false;
    const raw = /^[+\-\s]*\+[+\-\s]*$/.test(s.slice(i, e));   // + 와 - 만 있는 줄 (전하 그림 '++++ - -')은 밑줄 기호로 안 봄
    const flush = () => {
        if (buf) {
            const cls = ['r', st.b ? 'b' : '', st.q ? 'q' : '', st.i ? 'i' : '', st.u ? 'u' : '', st.s ? 's' : '', st.hl ? 'hl' : '', sq ? 'sq' : '', mk ? mk.c : ''].filter(Boolean).join(' ');
            const css = spans.filter(Boolean).join(';');
            out.push(`<span class="${cls}"${css ? ` style="${esc(css)}"` : ''}${mk ? ` data-h="${esc(mk.id)}"` : ''} data-o="${at}">${esc(buf)}</span>`);
        }
        buf = '';
    };
    let k = i;
    while (k < e) {
        const m0 = marks && marks.find(x => k >= x.a && k < x.b) || null;   // 형광펜 (보이는 것만)
        if (m0 !== mk) { flush(); mk = m0; at = k; }
        if (sqs.length) { const q = sqs.some(x => k >= x[0] && k < x[1]); if (q !== sq) { flush(); sq = q; at = k; } }
        const r = s.slice(k, Math.min(e, k + 300));
        let m;
        const hid = (n, fn) => { flush(); if (fn) fn(); k += n; at = k; };
        if (r.startsWith('<!--')) { const j = s.indexOf('-->', k); hid(j < 0 || j + 3 > e ? e - k : j + 3 - k); continue; }
        if ((m = /^\{\{\s*img::[^}]*\}\}/i.exec(r))) { hid(m[0].length); continue; }
        if (r.startsWith('**')) { hid(2, () => { st.b ^= 1; }); continue; }
        if (!raw && r.startsWith('++')) { hid(2, () => { st.u ^= 1; }); continue; }
        if (r.startsWith('~~')) { hid(2, () => { st.s ^= 1; }); continue; }
        if (r.startsWith('==')) { hid(2, () => { st.hl ^= 1; }); continue; }
        if (r[0] === '*') { hid(1); continue; }   // 안쪽 나레이션 별표: 숨기기만
        if (r[0] === '\r') { hid(1); continue; }
        if ((m = /^<span\s+style\s*=\s*["']([^"']*)["']\s*>/i.exec(r))) { hid(m[0].length, () => spans.push(safeStyle(m[1]))); continue; }
        if ((m = /^<\/span\s*>/i.exec(r))) { hid(m[0].length, () => spans.pop()); continue; }
        if ((m = /^<(\/?)(b|i|u|s|strong|em)\s*>/i.exec(r))) { const t = { strong: 'b', em: 'i' }[m[2].toLowerCase()] || m[2].toLowerCase(); hid(m[0].length, () => { st[t] = m[1] ? 0 : 1; }); continue; }
        const c = r[0];
        if (!st.q && QO.includes(c)) { flush(); at = k; st.q = QC[QO.indexOf(c)]; buf = c; k++; continue; }
        if (st.q && c === st.q) { buf += c; k++; flush(); st.q = ''; at = k; continue; }
        buf += c; k++;
    }
    flush();
    return out.join('');
}
/* 메시지 (editor/iMessage.html 형식 · 아이메시지 모양 · 프사 없이 옆에 시간)
   [이름: 내용] (] 나올 때까지 여러 줄) · [이름] 내용 · ✉️ 내용 · [14:30] 내용 · (14:30) 내용 → 시간 없으면 그 턴 실제 시간
   이름: 민정(핑크 이름 · 내 이름) → 오른쪽 · 시온(민트 이름 · 캐릭터) → 왼쪽 · 모르는 이름은 메시지 아님
   ✉️ · (시간) 내용 은 답이면 왼쪽 · 내 말이면 오른쪽 (내 말 안 메시지는 다 오른쪽)
   [내용] · [시간] · (시간) 만 혼자 있는 줄은 다른 데서도 써서 메시지로 안 봄 · 날짜도 안 붙임 (날짜로 나눠 보니까) */
const IM_TM = '((?:오전|오후|AM|PM)?\\s*(?:0?\\d|1\\d|2[0-3]):[0-5]\\d)';
const IM_DIARY = new RegExp('^(\\s*[\\[(]\\s*' + IM_TM + '\\s*[\\])]\\s*)(\\S.*)$', 'i');
const IM_TWHO = new RegExp('^(\\s*[\\[(]\\s*' + IM_TM + '\\s*[\\])]\\s*)(?=\\[)', 'i');   // (14:30) [김민정: 내용] · [14:30] [김민정: 내용] = 시간 붙은 이름 메시지   // [14:30] 내용 · (14:30) 내용 (시간만 혼자 있는 줄은 메시지 아님)
function imWho(n) {
    const k = x => String(x || '').replace(/\s/g, '');
    const v = k(n); if (!v) return null;
    if (PM) return PM.me.concat(PM_ME, [chOf('p').name]).map(k).includes(v) ? 'me' : 'pt';
    if ([chOf('p').name, '민정', '김민정', st.data && st.data.user].some(x => x && k(x) === v)) return 'me';
    if ([chOf('m').name, '시온', '하시온', st.data && st.data.char].some(x => x && k(x) === v)) return 'pt';
    return null;
}
// 한 줄 → 메시지 조각 { who, a, b(줄 안 글자 위치), t, cont } · 아니면 null
function imParse(line, cont) {
    let m;
    if (!cont && (m = IM_TWHO.exec(line))) { const r = imParse(' '.repeat(m[1].length) + line.slice(m[1].length), null); if (r && r.who) return Object.assign(r, { t: m[2].replace(/\s+/g, ' ').trim() }); }
    if (cont) {   // [이름: 로 열린 메시지 · ] 나올 때까지
        let a = 0, b = line.length; while (a < b && /\s/.test(line[a])) a++; while (b > a && /\s/.test(line[b - 1])) b--;
        const closed = line[b - 1] === ']'; if (closed) { b--; while (b > a && /\s/.test(line[b - 1])) b--; }
        return { who: cont, a, b, t: '', cont: closed ? null : cont, c: 1 };
    }
    if ((m = /^(\s*\[([^:\]\n]{1,20}):\s*)(.*)$/.exec(line))) {
        const who = imWho(m[2]); if (!who) return null;
        let a = m[1].length, b = line.length; while (b > a && /\s/.test(line[b - 1])) b--;
        const closed = line[b - 1] === ']'; if (closed) b--;
        while (b > a && /\s/.test(line[b - 1])) b--;
        return { who, a, b, t: '', cont: closed ? null : who };
    }
    if ((m = /^(\s*\[([^\]\n]{1,20})\]\s+)(\S.*)$/.exec(line))) { const who = imWho(m[2]); if (!who) return null; return { who, a: m[1].length, b: line.replace(/\s+$/, '').length, t: '', cont: null }; }
    if ((m = /^(\s*\u2709\uFE0F?\s*)(\S.*)$/.exec(line))) return { who: '', a: m[1].length, b: line.replace(/\s+$/, '').length, t: '', cont: null };
    if ((m = IM_DIARY.exec(line))) return { who: '', a: m[1].length, b: line.replace(/\s+$/, '').length, t: m[2].replace(/\s+/g, ' ').trim(), cont: null };
    return null;
}
/* ``` 로 감싼 칸 (예전 로그의 ```markdown 상태창 등): 울타리 줄은 숨기고 안쪽만 칸으로
   안에 HTML 이 있으면 그대로 그려 줌 · 안 감싼 HTML 도 (rawHtml) (그림자 DOM · script · on* · javascript: 는 뺌) · 아니면 줄 그대로 */
const FENCE = /^\s*(`{3,}|~{3,})\s*([\w-]*)\s*$/;
const isHtml = t => /<\s*(div|span|table|tr|td|p|br|b|i|u|strong|em|img|ul|ol|li|h[1-6]|section|style|font|hr|details|summary)\b[^>]*>/i.test(t);
function cleanHtml(t) {
    const d = new DOMParser().parseFromString('<body>' + t + '</body>', 'text/html');
    d.querySelectorAll('script, iframe, object, embed, link, meta, base, form').forEach(x => x.remove());
    d.querySelectorAll('*').forEach(el => [...el.attributes].forEach(a => { if (/^on/i.test(a.name) || (/^(href|src|xlink:href|action)$/i.test(a.name) && /^\s*javascript:/i.test(a.value))) el.removeAttribute(a.name); }));
    return d.body.innerHTML;
}
if (window.customElements && !customElements.get('cv-html')) customElements.define('cv-html', class extends HTMLElement {
    connectedCallback() { if (this.shadowRoot) return; const sh = this.attachShadow({ mode: 'open' }); sh.innerHTML = '<style>:host{display:block;max-width:100%;overflow-x:auto}img{max-width:100%}</style>' + cleanHtml(this.getAttribute('data-src') || ''); }
});
// 상태창 값: ``` 울타리 줄 빼고 · HTML 이면 그려 줌
const valHtml = x => { const t = String(x).split('\n').filter(l => !FENCE.test(l)).join('\n').trim(); return isHtml(t) ? `<cv-html data-src="${esc(t)}"></cv-html>` : esc(t); };
/* HTML 상태창도 형광펜 · 하트 되게: 글자 조각마다 원문 위치(data-o) 붙여서 페이지에 바로 그림 (<style> 있으면 예전처럼 따로 그림) */
function htmlRuns(t, base, marks) {
    let out = '', k = 0;
    const mkAt = q => marks && marks.find(x => base + q >= x.a && base + q < x.b) || null;
    while (k < t.length) {
        if (t[k] === '<') {
            if (t.startsWith('<!--', k)) { const j = t.indexOf('-->', k); k = j < 0 ? t.length : j + 3; continue; }
            const m = /^<\/?[a-zA-Z][^>]*>/.exec(t.slice(k, k + 4000));
            if (m) { out += m[0]; k += m[0].length; continue; }
        }
        let j = t.indexOf('<', k + 1); if (j < 0) j = t.length;
        if (!t.slice(k, j).trim()) { out += t.slice(k, j); k = j; continue; }
        let a = k;
        while (a < j) {
            const mk = mkAt(a); let b = a + 1;
            while (b < j && mkAt(b) === mk) b++;
            out += `<span class="r${mk ? ' ' + mk.c : ''}"${mk ? ` data-h="${esc(mk.id)}"` : ''} data-o="${base + a}">${t.slice(a, b)}</span>`;
            a = b;
        }
        k = j;
    }
    return out;
}
/* ``` 로 안 감싸고 그냥 온 HTML (<div style=…> … </div> · 한 줄이든 여러 줄이든) → [시작, 끝] 자리들 · 붙어 있는 덩어리는 하나로
   닫는 태그가 빠졌거나 중간에 끊긴 것도: 빈 줄 앞(다음 줄에 태그 없음)까지 중 마지막 닫는 태그까지 */
const RAW_TAG = /<(div|table|section|article|details|center|fieldset|figure|header|footer|main|aside|dl|ul|ol|p|h[1-6]|style)\b[^>]*>/gi;
function rawHtml(s) {
    if (!/<(div|table|section|article|details|center|fieldset|figure|header|footer|main|aside|dl|ul|ol|p|h[1-6]|style)\b/i.test(s)) return [];
    const no = []; { let p = 0, f = -1; for (const l of s.split('\n')) { if (FENCE.test(l)) { if (f < 0) f = p; else { no.push([f, p + l.length]); f = -1; } } p += l.length + 1; } if (f >= 0) no.push([f, s.length]); }   // 울타리 안은 원래 길로
    const out = []; let m; RAW_TAG.lastIndex = 0;
    while ((m = RAW_TAG.exec(s))) {
        const a = m.index, f = no.find(x => a >= x[0] && a < x[1]); if (f) { RAW_TAG.lastIndex = f[1]; continue; }
        if (s[a - 1] === '`') continue;   // `<div>` = 코드 얘기
        const re = new RegExp('<(/?)' + m[1] + '\\b[^>]*>', 'gi'); re.lastIndex = a; let n = 0, b = -1, t;
        while ((t = re.exec(s))) { n += t[1] ? -1 : 1; if (!n) { b = re.lastIndex; break; } }
        if (b < 0 || no.some(x => x[0] > a && x[0] < b)) {
            const nx = no.find(x => x[0] > a), t0 = s.slice(a, nx ? nx[0] : s.length), cut = /\n[^\S\n]*\n\s*(?=[^<>\s][^<>\n]*(\n|$))/.exec(t0), t1 = (cut ? t0.slice(0, cut.index) : t0).replace(/\s+$/, ''), c = [...t1.matchAll(/<\/[a-z][^>]*>/gi)].pop();
            b = a + (c ? c.index + c[0].length : t1.length);
        }
        const more = /^(\s*<\/(div|p|table|section|article|details|center)\s*>)+/i.exec(s.slice(b)); if (more) b += more[0].length;   // 남는 닫는 태그
        const la = out[out.length - 1]; if (la && !s.slice(la[1], a).trim()) la[1] = b; else out.push([a, b]);
        RAW_TAG.lastIndex = b;
    }
    return out;
}
function fenceHtml(body, at, base, marks) {
    const lead = (/^\n*/.exec(body) || [''])[0].length;
    const t = body.replace(/^\n+|\n+$/g, '');
    if (!t.trim()) return '';
    if (!isHtml(t)) return `<div class="cv-fence"${at}>${esc(t)}</div>`;
    if (PM) { PM.blocks.push(t); return `<div class="tx-html"${at} data-b="${PM.blocks.length - 1}"></div>`; }
    if (base == null || /<style\b/i.test(t)) return `<div class="cv-fence html"${at}><cv-html data-src="${esc(t)}"></cv-html></div>`;
    return `<div class="cv-fence html lt"${at}>${cleanHtml(htmlRuns(t, base + lead, marks))}</div>`;
}
// 한 줄 → 나레이션 · 대사 조각 [시작, 끝] (줄 안 위치) · 섞여 있지 않으면 null
const SEG_RE = /(?<!\*)\*(?!\*)[^*\n]+?(?<!\*)\*(?!\*)|"[^"\n]*"|“[^”\n]*”/g;
function mixSplit(line) {
    if (/[<\[]/.test(line) || /^\s*([#>-]\s|\*\s|[^\s:：*"“]{1,12}\s*[:：])/.test(line) || EMO.test(line)) return null;
    const ms = [...line.matchAll(SEG_RE)].map(m => ({ a: m.index, t: m[0][0] === '*' ? 'n' : 'd' }));
    if (ms.length < 2 || ms.every(m => m.t === ms[0].t)) return null;
    const cuts = [0];
    for (let i = 1; i < ms.length; i++) if (ms[i].t !== ms[i - 1].t) cuts.push(ms[i].a);
    const out = [];
    cuts.forEach((c, i) => {
        let a = c, b = i + 1 < cuts.length ? cuts[i + 1] : line.length;
        while (a < b && /\s/.test(line[a])) a++; while (b > a && /\s/.test(line[b - 1])) b--;
        if (b > a) out.push([a, b]);
    });
    return out.length > 1 ? out : null;
}
function fmt(s, marks) {
    s = String(s || '');
    const out = []; let ul = null, pos = 0, prevK = null, blank = false;   // blank: 바로 앞이 빈 줄 → 문단 사이 (pb)
    const bub = bubMode();
    const flushUl = () => { if (ul) { out.push(`<ul>${ul.join('')}</ul>`); ul = null; prevK = null; } };
    let im = null, imT = '', imCont = null;   // 메시지 묶음
    const flushIm = () => {
        if (im && im.length) {
            const rows = im.map((r, j) => { const nx = im[j + 1], end = !nx || nx.who !== r.who || (nx.t || '') !== (r.t || ''); return `<div class="imr${r.who ? ' w-' + r.who : ''}${end ? ' end' : ''}"><p class="imb" data-l="${r.at}">${r.html}</p>${end ? `<span class="tm">${esc(r.t)}</span>` : ''}</div>`; }).join('');
            out.push(`<div class="cv-im${blank ? ' pb' : ''}">${rows}</div>`); prevK = null; blank = false;
        }
        im = null; imT = ''; imCont = null;
    };
    const LS = s.split('\n');
    // 케덕 턴: *나레이션* "대사" 가 한 줄에 붙어 있으면 따로 줄로 (글 화면 · 울타리 안은 그대로)
    const RH = rawHtml(s);
    const IT = []; { let p0 = 0, inF = false; for (const l of LS) {
        const hs = RH.filter(h => h[0] <= p0 + l.length && h[1] > p0);
        if (hs.length) {   // 이 줄에 그냥 온 HTML: 덩어리는 통째로 한 칸 · 앞뒤 글은 따로 줄로
            const end = p0 + l.length; let k = p0;
            const txt = (a, b) => { while (a < b && /\s/.test(s[a])) a++; while (b > a && /\s/.test(s[b - 1])) b--; if (b > a) (!PM && mixSplit(s.slice(a, b)) || [[0, b - a]]).forEach(([x, y]) => IT.push({ line: s.slice(a + x, a + y), ls: a + x, sub: true, nx: end + 1 })); };
            hs.forEach(h => { if (h[0] >= p0) { txt(k, h[0]); IT.push({ line: '', html: h, ls: h[0], nx: h[1] }); } k = Math.min(end, h[1]); });
            txt(k, end); p0 = end + 1; continue;
        }
        const sp = !PM && !inF && !FENCE.test(l) ? mixSplit(l) : null;
        if (FENCE.test(l)) inF = !inF;
        if (sp) sp.forEach(([a, b]) => IT.push({ line: l.slice(a, b), ls: p0 + a, sub: true, nx: p0 + l.length + 1 }));
        else IT.push({ line: l, ls: p0, nx: p0 + l.length + 1 });
        p0 += l.length + 1;
    } }
    let fence = null;   // { at, lines }
    for (let li = 0; li < IT.length; li++) {
        const line = IT[li].line, sub = IT[li].sub;
        const ls = IT[li].ls, le = ls + line.length; pos = IT[li].nx;
        if (fence) { if (FENCE.test(line)) { out.push(fenceHtml(fence.lines.join('\n'), ` data-l="${fence.at}"`, fence.b0, marks)); fence = null; } else fence.lines.push(line); continue; }
        if (IT[li].html) { flushIm(); flushUl(); out.push(fenceHtml(s.slice(...IT[li].html), '', ls, marks)); prevK = null; blank = false; continue; }
        if (FENCE.test(line)) { flushIm(); flushUl(); fence = { at: ls, b0: pos, lines: [] }; prevK = null; blank = false; continue; }
        if (/^\s*(document|markdown|html|code|css)\s*[:：]\s*$/i.test(line) && FENCE.test(IT.slice(li + 1).map(x => x.line).find(x => x.trim()) || '')) continue;   // 울타리 바로 위 'document:' 같은 이름표 줄은 숨김
        if (!line.trim()) { imCont = null; if (im) continue; if (out.length || ul) blank = true; continue; }
        if (PM && !imCont) {
            const t = line.trim(), e0 = ls + line.replace(/\s+$/, '').length; let m;
            const cut = () => { flushIm(); flushUl(); prevK = null; const pb = blank ? ' pb' : ''; blank = false; return pb; };
            if ((m = /^([^\s:：]{1,12})\s*[:：]\s*!\[[^\]]*\]\(([^)\s]+)\)$/.exec(t)) && PM.chars[m[1]] && PM.chars[m[1]].img === m[2]) continue;   // 옮길 때 대사마다 붙은 그 사람 프사 사진 줄 → 프사로 이미 나오니 숨김 (원본은 그대로)
            if ((m = /^\+\+\+(?:\s+(\S.*))?$/.exec(t))) { cut(); if (m[1]) { out.push(`<details class="tx-fold"><summary>${runs(s, e0 - m[1].length, e0, marks)}</summary><div class="tx-fold-in">`); PM.depth++; } else if (PM.depth) { out.push('</div></details>'); PM.depth--; } continue; }
            if ((m = /^@@(>?)\s*(.*)$/.exec(t))) { const pb = cut(); out.push(`<p class="tx-meta${m[1] ? ' r' : ''}${pb}" data-l="${ls}">${runs(s, e0 - m[2].length, e0, marks)}</p>`); continue; }
            if ((m = IMG_MD.exec(t)) || (m = /^(?:민트|핑크|모브)\s*[:：]\s*(!\[([^\]]*)\]\(([^)\s]+)\))$/.exec(t)) && (m = [m[0], m[2], m[3]])) { out.push(figHtml(m[2], m[1], cut(), ls)); continue; }
            if ((m = /^♪\s*(.*?)\s*\|\s*(https?:\/\/\S+)$/.exec(t))) { const pb = cut(); out.push(`<p class="tx-bgm${pb}" data-l="${ls}"><a href="${esc(m[2])}" target="_blank" rel="noopener noreferrer">♪ ${esc(m[1] || 'BGM')}</a></p>`); continue; }
            if (/^>(\s|$)/.test(t)) {
                const pb = cut(), ps = []; let L2 = line, s2 = ls;
                for (;;) {
                    const lead = /^\s*>\s?/.exec(L2)[0].length, e2 = s2 + L2.replace(/\s+$/, '').length;
                    ps.push(s2 + lead < e2 ? `<p data-l="${s2}">${runs(s, s2 + lead, e2, marks)}</p>` : '<p class="sp"></p>');
                    const nx = IT[li + 1] && IT[li + 1].line; if (nx == null || !/^\s*>(\s|$)/.test(nx)) break;
                    li++; s2 = pos; L2 = nx; pos = s2 + nx.length + 1;
                }
                out.push(`<div class="tx-box${pb}">${ps.join('')}</div>`); continue;
            }
            const cm = PM.re && PM.re.exec(line);
            if (cm) {   // 등장인물 이름표 (방송: …) · 프사 있으면 말풍선 모드에서 말풍선
                flushIm(); flushUl(); const pb = blank ? ' pb' : ''; blank = false;
                const lab = cm[2], c = PM.chars[lab] || {}, nm = c.name || lab, a = ls + cm[1].length;
                const im2 = IMG_MD.exec(s.slice(a, e0).trim()); if (im2) { prevK = null; out.push(figHtml(im2[2], im2[1], pb, ls)); continue; }
                if (bub && c.img) {
                    let i2 = a, e2 = e0; const qi = QO.indexOf(s[i2]); if (qi >= 0 && e2 - i2 > 2 && s[e2 - 1] === QC[qi]) { i2++; e2--; }
                    const k = 'x:' + lab, same = prevK === k; prevK = k;
                    out.push(`<div class="cv-bb w-o${same ? ' same' : ''}${pb}">${same ? '' : `<i class="av"><img class="ao" src="${esc(c.img)}" alt="" loading="lazy"></i><span class="nm"><span class="nm-o">${esc(nm)}</span></span>`}<p class="t-o" data-l="${ls}">${runs(s, i2, e2, marks)}</p></div>`);
                    continue;
                }
                prevK = null; out.push(`<p class="t-o${pb}" data-l="${ls}"><b class="tx-name">${esc(nm)}</b> ${runs(s, a, e0, marks)}</p>`); continue;
            }
        }
        { const r = imParse(line, imCont);
          if (r) { flushUl(); im = im || []; imCont = r.cont; const mi = PM && IMG_MD.exec(line.slice(r.a, r.b).trim()); const h = mi ? `<img class="imimg" data-src="${esc(mi[2])}" alt="">` : r.b > r.a ? runs(s, ls + r.a, ls + r.b, marks) : ''; if (h) im.push({ who: r.who, html: h, t: r.t || (r.c && im.length ? im[im.length - 1].t : imT), at: ls }); continue; }
          if (im) flushIm(); }
        if ((!PM && EMO.test(line)) || /^\s*(<!--[\s\S]*?-->|\{\{\s*img::[^}]*\}\})\s*$/i.test(line)) continue;
        const p = lineParts(s, ls, le);
        if (p.kind === 'hr') { flushUl(); out.push('<hr>'); blank = false; continue; }
        const html = runs(s, p.i, p.e, marks);
        if (!html) continue;
        const body = s.slice(p.i, p.e).trim();
        const cls = p.role ? ROLE_CLS[p.role] : p.narr ? 't-n' : QO.includes(body[0]) ? 't-d' : plainTalk && !/[*"“「『]/.test(body) ? 't-d t-pl' : PM ? 't-n' : 't-x';
        const at = ` data-l="${ls}"` + (sub ? ` data-e="${le}"` : '');   // 나눠 보인 줄: 줄 끝 (꾸미기 줄 종류 바꾸기가 그 조각만)
        if (p.kind === 'li') { (ul = ul || []).push(`<li class="${cls}"${at}>${html}</li>`); blank = false; continue; }
        flushUl();
        const pb = blank ? ' pb' : ''; blank = false;
        const ln = `<p class="${cls}${p.h ? ' h' + p.h : ''}${pb}"${at}>${html}</p>`;
        if (bub && !p.h && /^t-[dmp]\b/.test(cls) && !(PM && /^t-d/.test(cls))) {   // 글: 이름 없는 "대사" 는 말풍선 안 함 (누구 말인지 몰라서)
            const k = cls === 't-m' ? 'm' : cls === 't-p' ? 'p' : '';
            let i2 = p.i, e2 = p.e, h2 = html; while (i2 < e2 && /\s/.test(s[i2])) i2++; while (e2 > i2 && /\s/.test(s[e2 - 1])) e2--;
            const qi = QO.indexOf(s[i2]);
            if (qi >= 0 && e2 - i2 > 2 && s[e2 - 1] === QC[qi]) h2 = runs(s, i2 + 1, e2 - 1, marks) || html;   // 말풍선엔 큰따옴표 빼고 (원문 위치는 그대로)
            out.push(bubWrap(`<p class="${cls}"${at}>${h2}</p>`, k, prevK === k, pb)); prevK = k;
        }
        else { out.push(ln); prevK = null; }
    }
    if (fence) out.push(fenceHtml(fence.lines.join('\n'), ` data-l="${fence.at}"`, fence.b0, marks));
    flushIm(); flushUl();
    if (PM) while (PM.depth > 0) { out.push('</div></details>'); PM.depth--; }
    return out.join('');
}
// 화면 위치(꾸미기에서 드래그한 곳) → 원문 글자 위치
function rawPoint(node, off) {
    if (node.nodeType === 3) { const r = node.parentElement && node.parentElement.closest('.r'); return r ? +r.dataset.o + Math.min(off, node.data.length) : null; }
    const kids = node.childNodes;
    const firstRun = el => el && (el.classList && el.classList.contains('r') ? el : el.querySelector && el.querySelector('.r'));
    for (let j = off; j < kids.length; j++) { const r = firstRun(kids[j]); if (r) return +r.dataset.o; }
    for (let j = Math.min(off, kids.length) - 1; j >= 0; j--) { const rs = kids[j].querySelectorAll ? kids[j].querySelectorAll('.r') : []; const r = rs.length ? rs[rs.length - 1] : (kids[j].classList && kids[j].classList.contains('r') ? kids[j] : null); if (r) return +r.dataset.o + r.textContent.length; }
    return null;
}
// 줄 종류 바꾸기 (나레이션 · 민트 · 핑크 · 모브 · 대사 · 메시지 · 보통) — 키보드 툴바 · 꾸미기 같이 씀
const NAME = { mint: '민트', pink: '핑크', mob: '모브' };
function lineSplit(l) {
    const lead = (/^\s*/.exec(l) || [''])[0];
    let body = l.trim().replace(/^#{1,3}(?!#)\s*/, '').replace(/^[\-•]\s+/, '');
    if (/^\*\s+/.test(body) && !isNarr(body)) body = body.replace(/^\*\s+/, '');
    const r = ROLE.exec(body);
    return { lead, role: r ? r[1] : '', body: r ? body.slice(r[0].length) : body };
}
const unNarr = b => isNarr(b) ? b.slice(1, -1).trim() : b;
const unQuote = b => { const m = /^["“「『]([\s\S]*)["”」』]$/.exec(b); return m ? m[1].trim() : b; };
// 메시지 줄: [이름: 내용] (내 말이면 핑크 이름 · 답이면 민트 이름) · 다른 종류로 바꾸면 안쪽 글만 남김
const msgOf = l => { const r = imParse(l, null); return r && r.b > r.a ? l.slice(r.a, r.b) : null; };
function hasRole(l, k) {
    if (k === 'msg') return msgOf(l) != null;
    { const m = msgOf(l); if (m != null) l = (/^\s*/.exec(l) || [''])[0] + m; }
    const x = lineSplit(l);
    if (k === 'nar') return !x.role && isNarr(x.body);
    if (NAME[k]) return x.role === NAME[k];
    if (k === 'talk') return QO.includes(x.body[0]);
    return false;
}
function setRole(l, k, on, part) {
    if (!l.trim()) return l;
    { const m = msgOf(l); if (m != null) { l = (/^\s*/.exec(l) || [''])[0] + m; if (k === 'msg') return on ? l.replace(/^(\s*)(.*)$/, (z, a, b) => `${a}[${chOf(part === 'q' ? 'p' : 'm').name}: ${b}]`) : l; } }
    const x = lineSplit(l), pre = x.role ? x.role + ': ' : '';
    if (k === 'msg') return on ? x.lead + `[${chOf(part === 'q' ? 'p' : 'm').name}: ${unQuote(unNarr(x.body))}]` : l;
    if (k === 'plain') return x.lead + unQuote(unNarr(x.body));
    if (k === 'nar') return x.lead + (on ? `*${unQuote(unNarr(x.body))}*` : unNarr(x.body));
    if (NAME[k]) { const b = unNarr(x.body); return x.lead + (on ? `${NAME[k]}: ${k !== 'mob' && !QO.includes(b[0]) ? `"${b}"` : b}` : x.body); }   // 민트 · 핑크 = 그 사람 대사 (큰따옴표 같이)
    if (k === 'talk') { const b = unNarr(x.body); return x.lead + pre + (on ? (QO.includes(b[0]) ? b : `"${b}"`) : unQuote(b)); }
    return l;
}
function roleLines(text, k, part) {
    const has = text.split('\n').filter(l => l.trim());
    const all = k !== 'plain' && has.length && has.every(l => hasRole(l, k));
    return text.split('\n').map(l => l.trim() ? setRole(l, k, !all, part) : l).join('\n');
}
// 내보내기 글: 원문 그대로 + 줄마다 한 칸 띄움 (이모지 상태창 줄은 붙여 둠)
function spaced(s) {
    const out = [];
    clean(s).split('\n').map(l => l.trim()).filter(Boolean).forEach(l => {
        if (EMO.test(l) && out.length && EMO.test(out[out.length - 1].split('\n').pop())) out[out.length - 1] += '\n' + l;
        else out.push(l);
    });
    return out.join('\n\n');
}
const snip = (s, n) => clean(s).split('\n').filter(l => !EMO.test(l)).join(' ').replace(/<[^>]+>/g, '').replace(/\*+|\+\+|~~|==/g, '').replace(/^\s*(민트|핑크|모브)\s*[:：]\s*/, '').replace(/\s+/g, ' ').trim().slice(0, n || 70);
// 턴 제목 기본값: 그 턴 이야기 시간에 맞는 케덕 메모리 한 줄 → 없으면 본문 앞부분
function ltmLine(t) {
    if (!st.data || !st.stMap) return '';
    const d = st.stMap.get(String(t.id)), tm = storyTime(t);
    const xs = ltmItems(true).filter(x => x.d && x.d === d); if (!xs.length) return '';
    const timeOf = x => (/ (\d{1,2}:\d{2})$/.exec(x.key) || [])[1] || '', pad = v => v.padStart(5, '0');
    const fit = tm ? xs.filter(x => timeOf(x) && pad(timeOf(x)) <= pad(tm)).pop() : null;
    const x = fit || xs[0];
    const line = x.text.split('\n').map(l => l.replace(/^\s*\[\d{1,2}:\d{2}\]\s*/, '').replace(/^\s*[-*•#>]+\s*/, '').trim()).find(Boolean) || '';
    const m = /^(.{2,30}?)\s*[:：]\s/.exec(line);   // '[HH:MM] 제목: 행동→…' 이면 제목만
    return snip(m ? m[1] : line, 40);
}
const turnTitle = t => { const x = view(t); return ltmLine(t) || snip(x.a || x.q, 24); };
// 형광펜 (첫 화면 모음 · index.json hl) → 이 턴 글에서 위치 찾기 (저장한 자리에서 가장 가까운 같은 글)
function plainOf(raw) {   // 서식 기호 뺀 글 · 글자마다 원래 자리
    const at = []; let t = '', p = 0;
    const add = e => { for (; p < e; p++) { t += raw[p]; at.push(p); } };
    for (const m of String(raw).matchAll(MARKUP)) { add(m.index); p = m.index + m[0].length; }
    add(raw.length); return { t, at };
}
function marksFor(t, part, raw) {
    const hs = ((st.idx && st.idx.hl) || []).filter(h => h.room === st.room && h.tid === String(t.id) && h.part === part && h.text);
    const out = [];
    for (const h of hs) {
        let best = -1, j = raw.indexOf(h.text);
        while (j >= 0) { if (best < 0 || Math.abs(j - (h.a || 0)) < Math.abs(best - (h.a || 0))) best = j; j = raw.indexOf(h.text, j + 1); }
        if (best < 0) {   // 칠한 뒤에 굵게 · 색 등을 넣어서 기호가 끼었으면 기호 빼고 찾음
            const P = plainOf(raw), q = plainOf(h.text).t; let k = q ? P.t.indexOf(q) : -1, bk = -1;
            while (k >= 0) { if (bk < 0 || Math.abs(P.at[k] - (h.a || 0)) < Math.abs(P.at[bk] - (h.a || 0))) bk = k; k = P.t.indexOf(q, k + 1); }
            if (bk >= 0) out.push({ a: P.at[bk], b: P.at[bk + q.length - 1] + 1, c: h.c === 'p' ? 'hp' : 'hm', id: h.id });
            continue;
        }
        if (best >= 0) out.push({ a: best, b: best + h.text.length, c: h.c === 'p' ? 'hp' : 'hm', id: h.id });
    }
    return out;
}
const SVG = {
    go: '<svg viewBox="0 0 24 24"><path d="M5 12h13M13 7l5 5-5 5"/></svg>',
    swap: '<svg viewBox="0 0 24 24"><path d="M7 7h11l-3-3M17 17H6l3 3"/></svg>',
    sort: '<svg viewBox="0 0 24 24"><path d="M8 5v14M4.5 15.5 8 19l3.5-3.5"/><path d="M16 19V5M12.5 8.5 16 5l3.5 3.5"/></svg>',
    trash: '<svg viewBox="0 0 24 24"><path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 12.5h9l1-12.5M10.2 10.5v6M13.8 10.5v6"/></svg>',
    mem: '<svg viewBox="0 0 24 24"><path d="M7 4.5h10v15l-5-3.6-5 3.6z"/><path d="M12 8.2v5M9.5 10.7h5"/></svg>',
    pen: '<svg viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/></svg>',
    plus: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
    check: '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
    undo: '<svg viewBox="0 0 24 24"><path d="M9 7L5 11l4 4"/><path d="M5 11h9a5 5 0 0 1 0 10h-2"/></svg>',
    x: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    find: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4 4"/></svg>',
    heart: '<svg viewBox="0 0 24 24"><path d="M12 19.5s-7-4.3-7-9.6A3.9 3.9 0 0 1 12 7.6a3.9 3.9 0 0 1 7 2.3c0 5.3-7 9.6-7 9.6z"/></svg>'
};

/* ---------------- 찾기 · ♥ · 에피소드 ----------------
   찾기: 이 방 모든 달을 불러와 글 · 상태창 값에서 찾음 → 누르면 그 턴으로
   ♥ / 에피소드: 방 파일(data/caveduck/<uuid>.json)의 hearts {턴id:{k,d,x}} · eps [{id,title,from,to,k1,k2,d1,d2,n,memo}] */
function toolsHtml() {
    const h = Object.keys(st.data.hearts || {}).length, e = (st.data.eps || []).length;
    return `<div class="cv-tools">
        <form class="cv-search" data-form="search"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4 4"/></svg><input id="cv-q" type="search" enterkeyhint="search" autocomplete="off" placeholder="이 방 전체에서 찾기" value="${esc(st.q || '')}"></form>
        <div class="cv-hbar">${hbarHtml()}</div>
        <div class="cv-pills">
            <button class="${st.pane === 'heart' ? 'on' : ''}" data-act="pane" data-v="heart"><span class="cv-hp">${SVG.heart}</span>${h}</button>
            <button class="${st.pane === 'ep' ? 'on' : ''}" data-act="pane" data-v="ep">에피소드 ${e}</button>
            <button class="cv-plq${plainTalk ? ' on' : ''}" data-act="plain" aria-label="따옴표 없는 줄도 대사">${IC_Q}</button>
        </div>
        <div class="cv-pane">${paneHtml()}</div></div>`;
}
// 찾기 밑 작은 되돌리기 · 다시하기 (이 화면에서 한 큰 작업 전부 · 8초 지나도 언제든)
function hbarHtml() {
    const b = POPH.back[POPH.back.length - 1], f = POPH.fwd[POPH.fwd.length - 1];
    return `<button type="button" data-act="pundo"${b ? '' : ' disabled'} aria-label="되돌리기${b ? ' · ' + esc(b.label) : ''}" title="되돌리기${b ? ' · ' + esc(b.label) : ''}">${IC_UNDO}</button><button type="button" data-act="predo"${f ? '' : ' disabled'} aria-label="다시하기" title="다시하기${f ? ' · ' + esc(f.label) : ''}">${IC_REDO}</button>${b ? `<span>${esc(b.label)}</span>` : ''}`;
}
window.addEventListener('bang-hist', () => { const h = root && root.querySelector('.cv-hbar'); if (h) h.innerHTML = hbarHtml(); });
function hitHtml(id, d, body) { return `<button class="cv-hit" data-act="jump" data-v="${esc(id)}"><i>${esc(d && d !== '날짜 없음' ? kDate(d) : '')}</i><span>${body}</span></button>`; }
function paneHtml() {
    if (st.pane === 'search') {
        const r = st.res || [];
        return `<div class="cv-ph"><b>‘${esc(st.q)}’ ${r.length}곳</b><button data-act="pane" data-v="">닫기</button></div>` + (r.length ? r.slice(0, 200).map(x => {
            const a = Math.max(0, x.i - 28), s = String(x.s);
            const cut = v => esc(v.replace(/\*+/g, '').replace(/\s+/g, ' '));
            return hitHtml(x.id, x.d, (a ? '…' : '') + cut(s.slice(a, x.i)) + '<mark>' + cut(s.slice(x.i, x.i + st.q.length)) + '</mark>' + cut(s.slice(x.i + st.q.length, x.i + st.q.length + 60)) + (x.part === 'st' ? ' <em>상태창</em>' : ''));
        }).join('') : '<p class="cv-hint">없어요</p>');
    }
    if (st.pane === 'heart') {
        const hs = Object.entries(st.data.hearts || {}).sort((a, b) => (b[1].k || '') < (a[1].k || '') ? -1 : 1);
        return `<div class="cv-ph"><b>하트 ${hs.length}개</b><button data-act="pane" data-v="">닫기</button></div>` + (hs.length ? hs.map(([id, h]) => hitHtml(id, h.d, esc(h.x || ''))).join('') : '<p class="cv-hint">턴 옆 하트를 누르면 여기 모여요</p>');
    }
    if (st.pane === 'ep') {
        const eps = st.data.eps || [], me = memEps();
        const mem = id => { const h = st.cm && st.cm.find(y => y.key === 'ep:' + id); return h ? 'on' : ''; };
        const memB = ep => BAR.mem ? `<button class="${mem(ep.id)}" data-act="ep-mem" data-v="${esc(ep.id)}">${mem(ep.id) ? '시온 기억 ✓' : '시온 기억에 넣기'}</button>` : '';
        return `<div class="cv-ph"><b>에피소드 ${eps.length}개</b><button data-act="pane" data-v="">닫기</button></div>
            <div class="cv-btns"><button data-act="ep-new">${st.pick ? '만들기 취소' : '+ 턴 골라서 만들기'}</button>${HOST ? `<button class="sub${st.aiEp ? ' busy' : ''}" data-act="ep-ai">AI로 묶기</button>` : ''}</div>
            ${st.aiEp ? '<p class="cv-hint cv-aiing">AI가 묶는 중… (1~3분 · 다른 거 해도 돼요)</p>' : ''}
            ${me.length ? `<div class="cv-mh"><b>케덕 메모리 에피소드 ${me.length}개</b><span>메모리의 [EP] 줄로 자동 · AI 안 씀</span></div>` + me.map(ep => `<div class="cv-ep">
                <button class="cv-hit" data-act="jump" data-v="${esc(ep.from)}" data-ep="${esc(ep.id)}"${ep.n ? '' : ' disabled'}><i>${esc(ep.d1 === ep.d2 ? kDate(ep.d1) : kDate(ep.d1) + ' ~ ' + kDate(ep.d2))} · ${ep.n}턴</i><span>${ep.kind === 'info' ? '<em class="cv-tag">정보 · OOC</em> ' : '<em class="cv-tag">메모리</em> '}<b>${esc(ep.title)}</b></span></button>
                ${ep.n ? `<div class="cv-epb"><button data-act="ep-copy" data-v="${esc(ep.id)}">글 복사</button><button data-act="ep-send" data-v="${esc(ep.id)}">${sendLbl(ep)}</button>${memB(ep)}</div>` : ''}
            </div>`).join('') + (eps.length ? '<div class="cv-mh"><b>직접 만든 에피소드</b></div>' : '') : ''}
            ${eps.map(ep => `<div class="cv-ep">
                <button class="cv-hit" data-act="jump" data-v="${esc(ep.from)}" data-ep="${esc(ep.id)}"><i>${esc(ep.d1 === ep.d2 ? kDate(ep.d1) : kDate(ep.d1) + ' ~ ' + kDate(ep.d2))} · ${ep.n}턴</i><span>${ep.kind === 'info' ? '<em class="cv-tag">정보 · OOC</em> ' : ''}${ep.auto ? '<em class="cv-tag">AI</em> ' : ''}<b>${esc(ep.title)}</b>${ep.memo ? `<br><small>${esc(ep.memo)}</small>` : ''}</span></button>
                <div class="cv-epb"><button data-act="ep-copy" data-v="${esc(ep.id)}">글 복사</button><button data-act="ep-send" data-v="${esc(ep.id)}">${sendLbl(ep)}</button><button data-act="ep-memo" data-v="${esc(ep.id)}">메모 · 이름</button>${memB(ep)}<button class="cv-ic" data-act="ep-del" data-v="${esc(ep.id)}" aria-label="에피소드 지우기">${SVG.trash}</button></div>
            </div>`).join('')}
            ${st.copyBox ? `<textarea class="cv-copybox" readonly rows="6">${esc(st.copyBox)}</textarea>` : ''}
            <p class="cv-hint">에피소드는 턴 범위에 붙인 이름표예요 · 글은 그대로 · 꾹 누르면 그 턴만 보기</p>`;
    }
    return '';
}
function redrawTools() {
    const old = root.querySelector('.cv-tools'); if (!old) return;
    const tmp = document.createElement('div'); tmp.innerHTML = toolsHtml();
    old.replaceWith(tmp.firstElementChild);
}
async function loadAll() { while (moreMonths().length) await loadMonth(); }
async function search(q) {
    st.q = q = q.trim();
    if (!q) { st.pane = null; return redrawTools(); }
    if (moreMonths().length) { await loadAll(); await render(); }
    const ql = q.toLowerCase(), res = [];
    for (const t of st.data.turns) {
        const x = view(t), v = stVal(t);
        const sv = Object.keys(v).map(k => k + ': ' + (typeof v[k] === 'object' ? JSON.stringify(v[k]) : v[k])).join(' · ');
        for (const [part, s] of [['a', x.a], ['q', x.q], ['st', sv]]) {
            const i = String(s || '').toLowerCase().indexOf(ql);
            if (i >= 0) { res.push({ id: t.id, part, d: st.sdMap.get(String(t.id)), s, i }); break; }
        }
    }
    st.res = res.reverse(); st.pane = 'search';
    redrawTools();
}
async function jump(id, q) {
    id = String(id);
    if (st.epOnly) { const tt = st.data.turns.find(x => String(x.id) === id); if (!tt || !epIn(tt)) { st.epOnly = null; await render(); } }
    if (!MODE && !POST && st.data && mvOf(id) !== partNow()) { const k = mvOf(id); st.part = k ? { room: st.room, k } : null; await render(); }
    if (q) { findClear(); st.sfind = { id, q }; }
    let el = root.querySelector(`.cv-t[data-tid="${CSS.escape(id)}"]`);
    if (!el && moreMonths().length && !(st.sdMap && st.sdMap.has(id))) { await work(null, '불러오는 중…', async () => { await loadAll(); await render(); }); el = root.querySelector(`.cv-t[data-tid="${CSS.escape(id)}"]`); }
    if (!el && st.sdMap && st.sdMap.has(id)) { const k = st.sdMap.get(id); st.onlyM = k === '날짜 없음' ? k : k.slice(0, 7); await render(); el = root.querySelector(`.cv-t[data-tid="${CSS.escape(id)}"]`); }   // 다른 달이면 그 달로
    if (!el) return note('그 턴을 못 찾았어요 (지워졌을 수 있어요)');
    const day = el.closest('.cv-day'); if (day && !day.open) day.open = true;
    if (qOn()) { FOPEN.add(id); foldQ(); }   // 접혀 있으면 그 인풋 펴기
    requestAnimationFrame(() => {
        el.scrollIntoView({ block: 'center', behavior: 'smooth' });
        root.querySelectorAll(`.cv-t[data-tid="${CSS.escape(id)}"]`).forEach(x => { x.classList.remove('flash'); void x.offsetWidth; x.classList.add('flash'); setTimeout(() => x.classList.remove('flash'), 3200); });
        if (q) findMark();
        // 사진 · 글꼴이 늦게 그려져 자리가 밀리면 한 번 더 맞춤 (찾기 쉽게 가운데로)
        setTimeout(() => { if (!el.isConnected) return; const r = el.getBoundingClientRect(), vh = innerHeight; if (r.top < vh * .1 || r.top > vh * .6) el.scrollIntoView({ block: r.height > vh * .8 ? 'start' : 'center', behavior: 'smooth' }); }, 700);
    });
}
// 검색 결과로 간 턴: 찾은 글자에 형광 (화면에만 · 글자 누르면 · 꾸미기 · 고치기 · 다음 검색 때 지움)
function findClear() {
    st.sfind = null;
    root.querySelectorAll('mark.cv-sfind').forEach(m => { const p = m.parentNode; p.replaceChild(document.createTextNode(m.textContent), m); p.normalize(); });
}
function findMark() {
    const f = st.sfind; if (!f || !f.q) return;
    root.querySelectorAll('mark.cv-sfind').forEach(m => { const p = m.parentNode; p.replaceChild(document.createTextNode(m.textContent), m); p.normalize(); });
    const q = f.q.toLowerCase();
    root.querySelectorAll(`.cv-t[data-tid="${CSS.escape(f.id)}"] .cv-x`).forEach(x => {
        const tw = document.createTreeWalker(x, NodeFilter.SHOW_TEXT), list = [];
        for (let n = tw.nextNode(); n; n = tw.nextNode()) if (n.nodeValue.toLowerCase().includes(q)) list.push(n);
        list.forEach(n => {
            let i, t = n;
            while (t && (i = t.nodeValue.toLowerCase().indexOf(q)) >= 0) {
                const hit = t.splitText(i), rest = hit.splitText(q.length), m = document.createElement('mark');
                m.className = 'cv-sfind'; m.title = '누르면 형광 지움'; hit.parentNode.replaceChild(m, hit); m.appendChild(hit);
                m.addEventListener('click', e => { e.stopPropagation(); findClear(); });
                t = rest;
            }
        });
    });
}
async function saveRoom(fn, msg) {
    if (!hasW() && !await canW()) throw new Error(noTok());
    const p = roomPath(st.room), uuid = st.room, KS = ['hearts', 'eps', 'ltmEdit', 'ltmHide'], D = st.data, repo = await R();
    const tmp = Object.assign({}, D); KS.forEach(k => { if (D[k] !== undefined) tmp[k] = JSON.parse(JSON.stringify(D[k])); });
    fn(tmp); KS.forEach(k => { D[k] = tmp[k]; });
    keep(repo, 'room:' + p, null, () => repo.commit(msg, {}, { [p]: { fallback: null, mutate: cur => { cur = cur || { uuid }; fn(cur); return cur; } } }), out => { if (st.data === D && out[p]) KS.forEach(k => { D[k] = out[p][k]; }); });
}
async function toggleHeart(id) {
    id = String(id);
    const t = st.data.turns.find(x => String(x.id) === id); if (!t) return;
    const on = !(st.data.hearts || {})[id], x = view(t);
    await saveRoom(cur => { cur.hearts = cur.hearts || {}; if (on) cur.hearts[id] = { k: tKey(t), d: st.sdMap.get(id) || '', x: snip(x.a || x.q) }; else delete cur.hearts[id]; }, `케덕 백업: 하트 ${on ? '♥' : '뺌'}`);
    root.querySelectorAll(`.cv-heart[data-v="${CSS.escape(id)}"]`).forEach(b => b.classList.toggle('on', on));
    redrawTools();
}
/* 턴 고르는 중 (시온 기억 · 카테고리 · 에피소드 같이): 이미 들어간 턴 티 내기 · 날짜 줄에 고른 수 · 날짜 꾹 = 그날 전부
   이미 들어간 턴 = 시온 기억 고를 땐 기억에 있는 턴 · 에피소드 고를 땐 직접 만든 에피소드에 있는 턴 (카테고리는 옮긴 턴이 이 화면에서 빠져 있어서 표시 없음) */
function hadMap() {
    const m = new Map();
    if (st.msel) (st.cm || []).forEach(x => { if (x.type === 'turns') (x.ids || []).forEach(i => { if (!m.has(String(i))) m.set(String(i), '시온 기억 · ' + (x.title || '')); }); });
    if (st.msel && st.cm) {   // 그 시간 메모리 줄로 넣어 둔 턴 (soft = 표시만 · 톡 눌러서 또 고를 수는 있음)
        const fit = lineFit(), its = new Map(ltmItems(true).map(x => [x.key, x])), where = lineWhere(); m.soft = new Set();
        st.data.turns.forEach(t => { const i = String(t.id), x = !m.has(i) && its.get(fit(t)), w = x && where(x); if (w && w !== 'turn' && w !== 'part') { m.set(i, '메모리 줄로'); m.soft.add(i); } });
        return m;
    }
    else if (st.pick && !MODE && st.data) (st.data.eps || []).forEach(ep => st.data.turns.forEach(t => { const k = tKey(t), i = String(t.id); if (k >= ep.k1 && k <= ep.k2 && !m.has(i)) m.set(i, '에피소드 · ' + ep.title); }));
    return m;
}
const picking = () => !!(st.msel || st.mvs || st.pick);
const dayIds = d => [...new Set([...d.querySelectorAll(':scope > .cv-t[data-tid]')].map(x => x.dataset.tid))];
function markDays() {
    const on = picking(), had = on ? hadMap() : new Map(), pr = st.pick && pickRange(), sel = st.msel || (st.mvs && st.mvs.ids) || new Set(pr ? pr.ts.map(t => String(t.id)) : []), old = root.querySelectorAll('.cv-had, .cv-dn'), k = qAt();
    if (!on && !old.length) return;
    old.forEach(x => x.remove()); root.querySelectorAll('.cv-t.had').forEach(x => x.classList.remove('had'));
    if (on) root.querySelectorAll('#cv-main .cv-day').forEach(d => {
        const ids = dayIds(d), n = ids.filter(i => sel.has(i)).length, h = ids.filter(i => had.has(i)).length, seen = new Set();
        if (h) d.querySelectorAll(':scope > .cv-t[data-tid]').forEach(x => { const i = x.dataset.tid; if (!had.has(i)) return; x.classList.add('had'); if (!seen.has(i)) { seen.add(i); x.insertAdjacentHTML('afterbegin', `<span class="cv-had"><b>이미 넣음</b> ${esc(had.get(i))}</span>`); } });
        const b = (n || h) && d.querySelector(':scope > summary > b'); if (b) b.insertAdjacentHTML('afterend', `<em class="cv-dn">${n ? `<i class="on">${n === ids.length || (st.msel && n + ids.filter(i => had.has(i) && !sel.has(i)).length === ids.length) ? '✓ 전부' : n + '턴'} 고름</i>` : ''}${h ? `<i>${h}턴 이미 넣음</i>` : ''}</em>`);
    });
    if (k && k.top < 200) qTo(k);   // 표시가 붙고 빠져도 보던 줄 그대로
}
function pickDay(d) {
    if (d.matches('.cv-mem')) return pickLines([...d.querySelectorAll('[data-row]')].map(lineKey), true);   // 날짜 꾹: 그날 전부 고르기 · 다 골라져 있으면 전부 빼기 · 에피소드는 그날 처음 ~ 끝 (다른 날 꾹 = 거기까지)
    const ids = dayIds(d); if (!ids.length) return;
    if (st.pick) {
        const ts = ids.map(i => st.data.turns.find(t => String(t.id) === i)).filter(Boolean).sort((a, b) => tKey(a) < tKey(b) ? -1 : 1), a = ts[0], b = ts[ts.length - 1], p = st.pick, f = p.from && st.data.turns.find(t => String(t.id) === p.from);
        if (!a) return;
        const r = pickRange(); if (r && p.to && r.a === a && r.b === b) { p.from = p.to = null; return markPick(); }
        if (!f || (tKey(f) >= tKey(a) && tKey(f) <= tKey(b))) { p.from = String(a.id); p.to = String(b.id); } else p.to = String((tKey(f) < tKey(a) ? b : a).id);
        return markPick();
    }
    const S = st.mvs, set = st.msel || (S && S.ids); if (!set || (S && S.busy)) return;
    const had = st.msel ? hadMap() : new Map(), xs = ((a, b) => a.length ? a : b)(ids.filter(i => !had.has(i)), ids.filter(i => had.soft && had.soft.has(i))); if (!xs.length) return note('이 날은 이미 다 넣었어요');   // 시온 기억: 이미 넣은 턴은 빼고
    const all = xs.every(i => set.has(i)); xs.forEach(i => all ? set.delete(i) : set.add(i)); if (S) S.a = null;
    st.msel ? markSel() : markMv();
}
function dayPress() {
    let tm = 0, x0 = 0, y0 = 0, fired = 0; const at = e => picking() && !e.target.closest('button') && (e.target.closest('#cv-main .cv-day > summary') || (st.msel && e.target.closest('.cv-mems .cv-mem > summary'))), stop = () => { clearTimeout(tm); tm = 0; };
    root.addEventListener('pointerdown', e => { stop(); fired = 0; const s = at(e); if (!s || e.button) return; x0 = e.clientX; y0 = e.clientY; tm = setTimeout(() => { tm = 0; fired = 1; try { navigator.vibrate && navigator.vibrate(12); } catch (er) {} pickDay(s.parentElement); }, 450); });
    root.addEventListener('pointermove', e => { if (tm && Math.hypot(e.clientX - x0, e.clientY - y0) > 10) stop(); });
    ['pointerup', 'pointercancel'].forEach(k => root.addEventListener(k, stop));
    root.addEventListener('contextmenu', e => { if (at(e)) e.preventDefault(); });
    root.addEventListener('click', e => { if (fired && e.target.closest('.cv-day > summary, .cv-mem > summary')) { fired = 0; e.preventDefault(); e.stopImmediatePropagation(); } }, true);   // 꾹 누른 뒤 접히지 않게
}
// 턴 범위 고르기 (에피소드 · 미분류함 화): 시작 턴 → 끝 턴 (다시 누르면 끝만 바뀜) → 아래 바 '날짜 ~ 날짜 · n턴 선택' 누르면 이름
function pickRange() {
    const p = st.pick; if (!p || !p.from || !st.data) return null;
    const byId = i => st.data.turns.find(x => String(x.id) === String(i));
    let a = byId(p.from), b = byId(p.to || p.from); if (!a || !b) return null;
    if (tKey(b) < tKey(a)) [a, b] = [b, a];
    const k1 = tKey(a), k2 = tKey(b);
    return { a, b, k1, k2, ts: st.data.turns.filter(t => { const k = tKey(t); return k >= k1 && k <= k2; }) };
}
function markPick() {
    root.querySelectorAll('.cv-t.pk').forEach(x => x.classList.remove('pk'));
    const r = pickRange();
    if (r) r.ts.forEach(t => root.querySelectorAll(`.cv-t[data-tid="${CSS.escape(String(t.id))}"]`).forEach(x => x.classList.add('pk')));
    root.classList.toggle('cv-picking', !!st.pick); markDays();
    let bar = root.querySelector('#cv-pickbar');
    if (!st.pick) { if (bar) bar.remove(); return; }
    if (!bar) { bar = document.createElement('div'); bar.id = 'cv-pickbar'; root.appendChild(bar); }
    const dd = t => { const d = st.sdMap && st.sdMap.get(String(t.id)); return d && d !== '날짜 없음' ? kDate(d) : ''; }, x = '<button type="button" class="x" data-act="pick-x" aria-label="고르기 취소">✕</button>';
    bar.innerHTML = r ? `<button type="button" class="go" data-act="pick-go"><b>${esc([dd(r.a), dd(r.b)].filter((v, i, l) => v && l.indexOf(v) === i).join(' ~ '))}${dd(r.a) ? ' · ' : ''}${r.ts.length}턴 선택</b><small>${st.pick.to ? '누르면 이름 정하기 · 끝 턴 다시 누르면 바뀜' : '끝 턴을 눌러요 · 한 턴이면 여기 누르기'}</small></button>${x}`
        : `<span>시작 턴을 눌러요 · 날짜 꾹 = 그날 전부</span>${x}`;
}
function pickTurn(id) { if (!st.pick.from) st.pick.from = String(id); else st.pick.to = String(id); markPick(); }
async function pickGo(btn) {
    const r = pickRange(); if (!r) return;
    if (pickHook(r.a, r.b)) return;
    const ex = (st.data.eps || []).find(x => x.k1 === r.k1 && x.k2 === r.k2);
    if (ex) return note(`같은 범위 에피소드가 벌써 있어요 · '${ex.title}'`);   // 중복 막기
    const res = await ask({ title: '에피소드 이름', fields: [{ value: turnTitle(r.a), ph: '예: 바다 데이트' }], ok: '만들기' }), title = res && res[0];
    if (title == null || !title.trim()) return;   // 취소: 고른 범위는 그대로
    const ep = { id: Date.now().toString(36), title: title.trim(), from: String(r.a.id), to: String(r.b.id), k1: r.k1, k2: r.k2, d1: st.sdMap.get(String(r.a.id)) || '', d2: st.sdMap.get(String(r.b.id)) || '', n: r.ts.length, at: new Date().toISOString() };
    await quick(btn, async () => {
        await saveRoom(cur => { cur.eps = (cur.eps || []).filter(x => !(x.k1 === ep.k1 && x.k2 === ep.k2)).concat(ep).sort((x, y) => x.k1 < y.k1 ? 1 : -1); }, '케덕 백업: 에피소드');
        st.pick = null; markPick(); st.pane = 'ep'; redrawTools();
        const del = async () => { await saveRoom(cur => { cur.eps = (cur.eps || []).filter(x => x.id !== ep.id); }, '케덕 백업: 에피소드 지움'); redrawTools(); }, add = async () => { await saveRoom(cur => { cur.eps = (cur.eps || []).filter(x => !(x.k1 === ep.k1 && x.k2 === ep.k2)).concat(ep).sort((x, y) => x.k1 < y.k1 ? 1 : -1); }, '케덕 백업: 에피소드'); redrawTools(); };
        popRec('에피소드 만듦', del, add);
        note(`에피소드 '${ep.title}' · ${ep.n}턴 · 꾹 누르면 그 턴만 보여요`);
    });
}
// 에피소드 꾹 → 그 턴만 보기 (위에 제목 · 전체 보기) · 뒤로 = 케덕 백업 첫 화면
const epIn = t => { const k = tKey(t); return k >= st.epOnly.k1 && k <= st.epOnly.k2; };
async function epShow(ep) {
    if (!ep || !ep.n) return;
    histPush();
    st.epOnly = { id: ep.id, title: ep.title, k1: ep.k1, k2: ep.k2 }; st.pane = null;
    await work(null, '불러오는 중…', async () => { if (moreMonths().length) await loadAll(); await render(); window.scrollTo(0, 0); });
}
const epHead = () => st.epOnly ? `<div class="cv-eponly"><b>${esc(st.epOnly.title)}</b><span>에피소드만 보는 중</span><button type="button" data-act="ep-all">전체 보기</button></div>` : '';
function epLong() {
    let tm = 0, fired = false, x0 = 0, y0 = 0;
    const stop = () => { clearTimeout(tm); tm = 0; };
    root.addEventListener('pointerdown', e => {
        const h = e.target.closest('.cv-ep .cv-hit[data-ep]'); if (!h) return;
        fired = false; x0 = e.clientX; y0 = e.clientY; stop();
        tm = setTimeout(() => { tm = 0; fired = true; if (navigator.vibrate) navigator.vibrate(15); epShow(epOf(h.dataset.ep)); }, 520);
    });
    root.addEventListener('pointermove', e => { if (tm && Math.hypot(e.clientX - x0, e.clientY - y0) > 10) stop(); });
    ['pointerup', 'pointercancel'].forEach(k => root.addEventListener(k, stop));
    root.addEventListener('click', e => { if (fired && e.target.closest('.cv-ep .cv-hit')) { fired = false; e.preventDefault(); e.stopImmediatePropagation(); } }, true);
    root.addEventListener('contextmenu', e => { if (e.target.closest('.cv-ep .cv-hit')) e.preventDefault(); });
}
// 브라우저 뒤로: 방 · 에피소드만 보기 → 케덕 백업 첫 화면 (사이트 밖으로 안 나감)
function histPush() { try { if (!(history.state && history.state.cv)) history.pushState({ cv: 1 }, '', location.href); } catch (e) {} }
function histInit() {
    if (histInit.on) return; histInit.on = true;
    window.addEventListener('popstate', () => { if (root && root.isConnected && (st.epOnly || st.room && !FIX && !MODE)) goBack(); });   // MAIN · 미분류는 주소가 방이라 주소 쪽(route)이 함
}
const pickHook = (a, b) => { if (MODE !== 'inbox') return false; bundleTurns(a, b); return true; };   // 미분류함: 고른 범위 → 화로 묶기 카드
function goBack() {   // 뒤로 (버튼 · 브라우저)
    if (st.epOnly && (FIX || MODE)) { st.epOnly = null; return render(); }
    if (FIX) { location.hash = 'main'; return; }
    if (MODE === 'inbox' && !SRC) { location.hash = 'inbox'; return; }
    if (HOST) G = GOPT;   // 형광펜 등으로 AU 방에 갔다가 뒤로 → 들어왔던 목록 (메인 메뉴가 AU 목록으로 바뀌지 않게)
    Object.assign(st, { room: null, data: null, open: null, onlyM: null, openFor: null, pane: null, q: '', res: null, pick: null, msel: null, mvs: null, part: null, cm: null, aiEp: 0, epOnly: null }); markPick(); markMv(); if (BAR.mem) markSel(); render();
}
const sendLbl = ep => HOST ? '드림홈으로' : sentOf(ep) ? '드림홈 ✓' : '드림홈 화로';
const epOf = id => st.data ? (st.data.eps || []).concat(memEps()).find(x => x.id === id) : null;
// 케덕 메모리의 [EP] 이름 줄 → 에피소드 (AI 없이 · 그 시간부터 다음 [EP] 전까지의 턴)
function memEps() {
    if (!st.data || !st.stMap) return [];
    const gs = [];
    for (const x of ltmItems(true)) { if (!x.d || !x.ep) continue; const g = gs[gs.length - 1]; if (g && g.title === x.ep) g.items.push(x); else gs.push({ title: x.ep, items: [x] }); }
    const nk = k => { const m = /^(\d{4}-\d{2}-\d{2})(?: (\d{1,2}:\d{2}))?/.exec(k) || []; return (m[1] || '') + ' ' + (m[2] || '00:00').padStart(5, '0'); };
    const tk = t => (st.stMap.get(String(t.id)) || '') + ' ' + (storyTime(t) || '00:00').padStart(5, '0');
    return gs.map((g, i) => {
        const k1 = nk(g.items[0].key), k2 = gs[i + 1] ? nk(gs[i + 1].items[0].key) : '9999';
        const ts = st.data.turns.filter(t => { const k = tk(t); return k >= k1 && k < k2; });
        const a = ts[0], b = ts[ts.length - 1];
        return { id: 'm' + k1.replace(/\D/g, ''), title: g.title, mem: true, kind: /^\s*ooc\s*$/i.test(g.title) ? 'info' : 'ep', d1: (a && st.sdMap.get(String(a.id))) || g.items[0].d, d2: (b && st.sdMap.get(String(b.id))) || g.items[g.items.length - 1].d, n: ts.length,
            from: a ? String(a.id) : '', to: b ? String(b.id) : '', k1: a ? tKey(a) : '~', k2: b ? tKey(b) : '' };
    });
}
async function epTurns(ep) {
    const first = st.data.turns[0];
    if (moreMonths().length && (!first || tKey(first) > ep.k1)) await loadAll();
    return st.data.turns.filter(t => tKey(t) >= ep.k1 && tKey(t) <= ep.k2);
}
async function epText(ep) {
    const ts = await epTurns(ep);
    const days = chatDays(st.data.turns), dm = new Map(st.data.turns.map((t, i) => [t, days[i]]));
    const user = st.data.user || '나', char = st.data.char || '캐릭터', out = [`# ${ep.title}`, ''];
    let day = '';
    for (const t of ts) {
        const x = view(t), d = dm.get(t);
        if (d && d !== day) { day = d; out.push(`=== ${d} ===`, ''); }
        if (x.q && x.q.trim() !== '...') out.push(`[${user}]`, '', spaced(x.q), '');
        if (x.a) out.push(`[${x.name || char}]`, '', spaced(x.a), '');
        const v = stVal(t), ks = Object.keys(v).filter(k => v[k] != null && v[k] !== '');
        if (ks.length) out.push('[상태창]', ks.map(k => `${k}: ${typeof v[k] === 'object' ? JSON.stringify(v[k]) : v[k]}`).join('\n'), '');
    }
    return out.join('\n').trim() + '\n';
}

/* ---------------- 상태창 ----------------
   값: 케덕이 따로 준 player_widget_template_value (+ 내가 고친 edit.st)
   모양은 자동: 내가 넣은 상태창(HTML {{키}} / JSX props ← 키)과 케덕 원본 중, 그 턴 값에 쓰는 칸이 다 있는 첫 번째로 그림
                  맞는 게 없으면 기본 목록 (항목 : 값 전부)
   화면 가까이 올 때만 그림 (턴이 많아도 가볍게) · 그림은 shadow 안이라 사이트 모양과 안 섞임 */
const stVal = t => Object.assign({}, (t.data && t.data.player_widget_template_value) || {}, (t.edit && t.edit.st) || {});
function statusHtml(t) {
    if (!Object.keys(stVal(t)).length) return '';
    return `<div class="cv-st" data-st="${esc(t.id)}"><div class="cv-skin"></div></div>`;
}
/* 상태창 모양(skins · caveOff)은 white · bang 공통 한 곳 = white minjung/caveduck/index.json
   white(HOST) · MAIN 은 원래 거기 · bang 드림홈도 white 잠금이 풀린 기기면 거기서 읽고 씀 (못 풀었으면 bang 것만)
   예전 bang 에만 있던 것도 같이 보이고, 저장할 때 white 로 옮겨짐 */
const SKIDX = white.base + 'index.json';
let SK = null, skP = null;   // SK: 공통 목록 { skins, caveOff } (bang 드림홈일 때만 · 나머지는 st.idx 가 곧 공통)
const skShared = () => !!(HOST || SRC);
function loadSk(force) {
    if (skShared()) return Promise.resolve();
    if (force) skP = null;
    if (!skP) skP = (async () => { try { SK = (await white.ready()) ? await white.repo.readJSON(SKIDX, { rooms: {} }) : null; } catch (e) { SK = null; } })();
    return skP;
}
const localSk = () => (!skShared() && st.idx && st.idx.skins) || [];
const skins = () => {
    if (skShared()) return (st.idx && st.idx.skins) || [];
    const w = (SK && SK.skins) || [];
    return w.concat(localSk().filter(x => !w.some(y => y.id === x.id)));
};
const caveOff = () => !!(skShared() ? st.idx && st.idx.caveOff : (SK ? SK.caveOff : st.idx && st.idx.caveOff));
// 저장: 공통 자리(white index.json)에 · 예전 bang 것은 같이 옮기고 bang 에선 뺌
async function saveSk(fn, msg) {
    if (skShared()) return saveIdx(fn, msg);
    await loadSk();
    if (!SK) return saveIdx(fn, msg);   // white 잠금 안 풀린 기기 → bang 것만
    if (!white.hasToken()) { const t = await window.bangAsk.get('상태창은 white 와 같이 써서 white 저장소 GitHub 토큰이 필요해요\nusagiarchiving/white · Contents 읽기/쓰기', '', { ph: '토큰 붙여넣기', raw: 1 }); if (t) white.setToken(t); }
    if (!white.hasToken()) throw new Error('white 토큰이 없어요');
    const old = localSk();
    const out = await white.repo.commit(msg, {}, { [SKIDX]: { fallback: { rooms: {} }, mutate: cur => {
        cur = cur || { rooms: {} };
        cur.skins = (cur.skins || []).concat(old.filter(x => !(cur.skins || []).some(y => y.id === x.id)));
        return fn(cur);
    } } });
    SK = out[SKIDX];
    if (old.length || (st.idx && st.idx.caveOff)) try { await saveIdx(cur => { delete cur.skins; delete cur.caveOff; return cur; }, '케덕 백업: 상태창 white 로 옮김'); } catch (e) {}
}
// 내가 넣은 것(나중에 넣은 게 먼저) + 케덕 원본(방에 저장된 틀 · 지우지 않았고 고친 게 없을 때)
function allSkins() {
    const out = skins().slice().reverse();
    const w = (st.data && st.data.widget) || (!st.room && st.hw);
    if (w && w.template && !caveOff() && !out.some(x => x.id === 'cave')) out.push({ id: 'cave', name: '케덕 원본', kind: 'html', code: w.template, auto: true });
    return out;
}
// 이 상태창이 쓰는 칸들
function skinKeys(sk) {
    if (sk._keys) return sk._keys;
    let ks;
    if (sk.kind === 'html') ks = [...new Set([...sk.code.matchAll(/\{\{\s*([^{}]+?)\s*\}\}/g)].map(m => m[1]))];
    else ks = [...new Set(jsxProps(sk.code).map(p => { const m = sk.map && sk.map[p]; return m && m[0] === '=' ? '' : (m || p); }).filter(Boolean))];
    Object.defineProperty(sk, '_keys', { value: ks });
    return ks;
}
const fits = (sk, v) => { const ks = skinKeys(sk); return ks.length > 0 && ks.every(k => k in v); };
function skinBar() {
    const list = allSkins();
    return `<details class="cv-box cv-skins"${st.skinOpen ? ' open' : ''}><summary>상태창 <span class="cv-hint">· 칸이 맞으면 자동으로 그 모양 · 아니면 기본 목록 · ${skShared() || SK ? 'white · bang 같이 씀' : 'MAIN 에서 white 잠금을 풀면 white 와 같이 씀'}</span></summary>
        <div class="cv-sks">${list.map(x => `<div class="cv-skrow"><div class="cv-sk"><b>${esc(x.name)}</b><span>${x.kind.toUpperCase()} · 칸 ${skinKeys(x).length}개</span></div>
            <button class="cv-skx" data-act="skin-edit" data-v="${esc(x.id)}" aria-label="고치기">✎</button><button class="cv-skx" data-act="skin-del" data-v="${esc(x.id)}" aria-label="지우기">✕</button></div>`).join('')
            || '<p class="cv-hint">아직 없어요 · 없으면 기본 목록으로 보여요</p>'}</div>
        <div class="cv-btns"><button data-act="skin-new">＋ 상태창 추가</button></div>
        <div id="cv-skform"></div></details>`;
}
const mounted = [];
let io = null;
function unmountSkins() { while (mounted.length) { try { mounted.pop().unmount(); } catch (e) {} } if (io) io.disconnect(); }
// 러브로그에 올린 턴이면 턴 끝에 그 글 링크 (luv-link.js · 드림홈만 · 볼 때 견주기만 하고 저장은 안 함)
function luvLinks(box) { if (!HOST && box) import('./luv-link.js?v=1').then(async m => m.mark(box, await LR())).catch(() => {}); }
function watchStatus() {
    root.querySelectorAll('.cv-day[open]').forEach(luvLinks);
    io = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { io.unobserve(e.target); drawStatus(e.target); } }), { rootMargin: '600px 0px' }) : null;
    root.querySelectorAll('.cv-day[open] .cv-st').forEach(el => io ? io.observe(el) : drawStatus(el));
}
async function drawStatus(det) {
    const box = det.querySelector('.cv-skin');
    if (box.dataset.drawn) return;
    box.dataset.drawn = '1';
    const t = st.data.turns.find(x => String(x.id) === det.dataset.st); if (!t) return;
    await loadSk();
    const v = stVal(t), sk = allSkins().find(x => fits(x, v));
    // 맞는 모양이 없으면 기본 목록 · 접어 둠 (누르면 펼침)
    if (!sk) { box.innerHTML = `<details><summary>상태창</summary><dl>${Object.entries(v).map(([k, x]) => `<dt>${esc(k)}</dt><dd>${valHtml(typeof x === 'string' ? x : JSON.stringify(x))}</dd>`).join('')}</dl></details>`; return; }
    const sh = box.attachShadow ? box.attachShadow({ mode: 'open' }) : box;
    try {
        if (sk.kind === 'html') { sh.innerHTML = fillHtml(sk.code, v); return; }
        const R = await loadReact();
        const Comp = compileJsx(sk.code, R);
        const host = document.createElement('div'); sh.appendChild(host);
        const props = {}; for (const p of jsxProps(sk.code)) props[p] = propVal(sk.map && sk.map[p], v, p);
        const r = R.ReactDOM.createRoot(host); r.render(R.React.createElement(Comp, props)); mounted.push(r);
    } catch (e) { sh.innerHTML = `<p style="color:#c33;font-size:12px">상태창을 못 그렸어요: ${esc(e.message || e)}</p>`; }
}
// HTML: {{키}} → 값 (글자로만 넣음)
const fillHtml = (code, v) => code.replace(/\{\{\s*([^{}]+?)\s*\}\}/g, (m, k) => v[k] == null ? '' : esc(typeof v[k] === 'string' ? v[k] : JSON.stringify(v[k])).replace(/\n/g, '<br>'));
// JSX: React · Babel 은 처음 쓸 때 한 번만 받음
let reactP = null;
function loadJs(src) { return new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(new Error('불러오기 실패 ' + src)); document.head.appendChild(s); }); }
function loadReact() {
    if (!reactP) reactP = (async () => {
        if (!window.React) await loadJs('https://cdn.jsdelivr.net/npm/react@18.3.1/umd/react.production.min.js');
        if (!window.ReactDOM) await loadJs('https://cdn.jsdelivr.net/npm/react-dom@18.3.1/umd/react-dom.production.min.js');
        if (!window.Babel) await loadJs('https://cdn.jsdelivr.net/npm/@babel/standalone@7.26.4/babel.min.js');
        return { React: window.React, ReactDOM: window.ReactDOM, Babel: window.Babel };
    })().catch(e => { reactP = null; throw e; });
    return reactP;
}
const compiled = new Map();
function compileJsx(code, R) {
    if (compiled.has(code)) return compiled.get(code);
    const name = jsxName(code);
    if (!name) throw new Error('컴포넌트 함수를 못 찾았어요');
    const js = R.Babel.transform(code, { presets: ['react'] }).code;
    const Comp = new Function('React', js + '\n;return ' + name + ';')(R.React);
    compiled.set(code, Comp); return Comp;
}
function jsxName(code) {
    const m = /function\s+([A-Za-z_$][\w$]*)\s*\(/.exec(code) || /(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*(?:\([^)]*\)|[A-Za-z_$][\w$]*)\s*=>/.exec(code);
    return m && m[1];
}
function jsxProps(code) {
    const m = /function\s+[\w$]+\s*\(\s*\{([^}]*)\}/.exec(code) || /=\s*\(\s*\{([^}]*)\}\s*\)\s*=>/.exec(code);
    return m ? m[1].split(',').map(x => x.trim().split(/[=:]/)[0].trim()).filter(x => /^[A-Za-z_$][\w$]*$/.test(x)) : [];
}
const isJsx = code => /<\/?[A-Za-z][^>]*>/.test(code) && /(function\s+\w+\s*\(|=>)/.test(code) && /return\s*\(?\s*</.test(code);
// 연결: '키' = 상태창 값 · '=글자' = 그대로 (사진 주소 등) · 없으면 같은 이름의 키
const propVal = (m, v, p) => m == null || m === '' ? (v[p] != null ? v[p] : '') : m[0] === '=' ? m.slice(1) : (v[m] != null ? v[m] : '');
// 자주 쓰는 이름 → 케덕 상태창 키 (처음 연결할 때 자동으로 채움 · 고칠 수 있음)
const GUESS = { date: '날짜', time: '시간', location: '장소', place: '장소', relation: '관계', dday: '디데이', npc: 'C', char: 'C', npcKaomoji: 'C카오모지', npcThought: 'C생각', npcMind: '속마음', mind: '속마음', pcKaomoji: 'U카오모지', pcThought: 'U생각', npcCall: 'C의호칭', pcCall: 'U의호칭', npcOutfit: 'C복장', npcPose: 'C자세', pcOutfit: 'U복장', pcPose: 'U자세', interviewQ: '질문', interviewA: '답변', scheduleNow: '일정', scheduleNext: '다음일정', promises: '약속', plan: '계획', genreTags: '현재장르', genre: '현재장르', memo: '메모', diary: '일기', tmi: 'TMI', gift: '선물', weather: '날씨', season: '계절', mood: '기분', npcText: 'C문자', pcText: 'U문자', unsent: '미전송', contact: '연락처명' };
function lastVals() { if (!st.data) return {}; const t = [...(st.data.turns || [])].reverse().find(x => Object.keys(stVal(x)).length); return t ? stVal(t) : {}; }
function skinForm(sk) {
    sk = sk || { id: '', name: '', kind: 'html', code: '', map: {} };
    const box = root.querySelector('#cv-skform');
    box.innerHTML = `<div class="cv-skf" data-id="${esc(sk.id)}">
        <label>이름<input id="cv-skname" value="${esc(sk.name)}" placeholder="예: Petalglass"></label>
        <textarea id="cv-skcode" rows="8" placeholder="HTML ({{키}}) 이나 JSX (function 이름({props}){ return <div>… })">${esc(sk.code)}</textarea>
        <div id="cv-skmap"></div>
        <div class="cv-btns"><button data-act="skin-save">저장</button><button class="sub" data-act="skin-cancel">취소</button></div></div>`;
    const ta = box.querySelector('#cv-skcode'), mapBox = box.querySelector('#cv-skmap');
    const keys = Object.keys(lastVals());
    const drawMap = () => {
        const code = ta.value, jsx = isJsx(code), props = jsx ? jsxProps(code) : [];
        if (!jsx) { const used = [...new Set([...code.matchAll(/\{\{\s*([^{}]+?)\s*\}\}/g)].map(m => m[1]))]; mapBox.innerHTML = code.trim() ? `<p class="cv-hint">HTML · 쓰는 칸 ${used.length}개${used.filter(k => keys.length && !keys.includes(k)).length ? ' · 케덕에 없는 칸: ' + esc(used.filter(k => !keys.includes(k)).join(', ')) : ''}</p>` : ''; return; }
        const cur = {}; mapBox.querySelectorAll('[data-p]').forEach(el => { cur[el.dataset.p] = el.value; });
        mapBox.innerHTML = `<p class="cv-hint">JSX · props 연결 (오른쪽: 케덕 칸 이름, 또는 =글자/주소)</p>` + props.map(p => {
            const v = cur[p] != null ? cur[p] : sk.map && sk.map[p] != null ? sk.map[p] : keys.includes(p) ? p : GUESS[p] && (!keys.length || keys.includes(GUESS[p])) ? GUESS[p] : '';
            return `<label class="cv-pm"><code>${esc(p)}</code><input data-p="${esc(p)}" list="cv-keys" value="${esc(v)}" placeholder="${/img|avatar|photo|pic/i.test(p) ? '=사진 주소' : '칸 이름'}"></label>`;
        }).join('') + `<datalist id="cv-keys">${keys.map(k => `<option value="${esc(k)}">`).join('')}</datalist>`;
    };
    ta.addEventListener('input', drawMap); drawMap();
}
async function skinSave(form) {
    const code = form.querySelector('#cv-skcode').value.trim(), name = form.querySelector('#cv-skname').value.trim() || '상태창';
    if (!code) return note('코드를 넣어 주세요');
    const kind = isJsx(code) ? 'jsx' : 'html';
    if (kind === 'jsx' && !jsxName(code)) return note('JSX 에서 컴포넌트 함수를 못 찾았어요');
    const map = {}; form.querySelectorAll('[data-p]').forEach(el => { if (el.value.trim()) map[el.dataset.p] = el.value.trim(); });
    const id = form.dataset.id || 'sk' + Date.now().toString(36);
    await saveSk(cur => { cur.skins = (cur.skins || []).filter(x => x.id !== id).concat([{ id, name, kind, code, map }]); return cur; }, '케덕 백업: 상태창 ' + name);
    note('상태창을 저장했어요 · ' + name);
}
// 날 · 메모리 정렬 (이 기기 기억): 최신순(기본) / 오래된순
const sortOld = () => { try { const v = localStorage.getItem('cvd_sort'); return v ? v === 'old' : !HOST; } catch (e) { return !HOST; } };   // bang 기본 = 오래된 순
async function saveIdx(fn, msg, loc) {
    const far = !!(loc && SRC);   // MAIN 에서 보기 설정 · 색 → 드림홈 색인
    if (!hasW() && !await canW()) throw new Error(noTok());
    const path = far ? LIDX : IDX, repo = far ? await LR() : await R(), get = () => far ? LV : st.idx, set = v => { if (far) LV = v; else st.idx = v; };
    const job = () => repo.commit(msg, {}, { [path]: { fallback: { rooms: {} }, mutate: cur => fn(cur || { rooms: {} }) } });
    if (!get()) { set((await job())[path]); return; }
    const v = fn(JSON.parse(JSON.stringify(get()))); set(v);
    keep(repo, path, v, job, out => { if (get() === v && out[path]) set(out[path]); });
}

/* ---------------- 케덕 메모리 ----------------
   케덕 '대화 메모리'(자동요약 · inline_long_term_memory) → 턴 제목 기본값 · 메모리 [EP] 에피소드 (읽기만 · 글 안 바꿈) */
function latestLtm() {
    const t = [...(st.data.turns || [])].reverse().find(x => x.data && typeof x.data.inline_long_term_memory === 'string' && x.data.inline_long_term_memory.trim());
    return t ? t.data.inline_long_term_memory : '';
}
// 에피소드 줄: [EP] 이름 · [에피소드] 이름 · [에피소드: 이름]
const EPL = /^\s*\[(?:EP|에피소드|에피)\s*(?:[:：]\s*([^\]]*))?\]\s*(.*)$/i;
// 케덕 메모리 → 날짜·시간 조각들 (에피소드 이름 같이)
function ltmDated(text) {
    const out = []; let d = '', ep = '', cur = null;
    for (const line of String(text || '').split('\n')) {
        const dm = /^\s*\[(\d{4})[.\-\/](\d{1,2})[.\-\/](\d{1,2})\]\s*$/.exec(line);
        if (dm) { d = `${dm[1]}-${dm[2].padStart(2, '0')}-${dm[3].padStart(2, '0')}`; cur = null; continue; }
        const em = EPL.exec(line); if (em) { ep = (em[1] || em[2] || '').trim(); cur = null; continue; }
        const nm = /^\s*\[([^\]]+)\]/.exec(line);
        if (nm && !/^\d{1,2}:\d{2}$/.test(nm[1].trim())) { d = ''; cur = null; continue; }   // [관계] 같은 이름 칸
        if (!d) continue;
        const tm = /^\s*\[(\d{1,2}:\d{2})\]/.exec(line);
        if (tm || !cur) { cur = { d, time: tm ? tm[1] : '', ep, lines: [] }; out.push(cur); }
        cur.lines.push(line);
    }
    const seen = {};
    return out.map(x => { let key = x.d + (x.time ? ' ' + x.time : ''); seen[key] = (seen[key] || 0) + 1; if (seen[key] > 1) key += ' #' + seen[key]; return { key, d: x.d, time: x.time, ep: x.ep, text: x.lines.join('\n').trim() }; }).filter(x => x.text);
}
// 메모리 버전 모으기: 케덕이 나중에 줄이거나 다시 써도 예전 조각은 남김 (같은 날짜·시간은 더 나중 것으로)
function accLtm(acc, turns) {
    acc = Object.assign({}, acc || {});
    turns.slice().sort((a, b) => tKey(a) < tKey(b) ? -1 : 1).forEach(t => {
        const v = t.data && t.data.inline_long_term_memory; if (typeof v !== 'string' || !v.trim()) return;
        for (const x of ltmDated(v)) { const o = acc[x.key]; if (!o || msOf(o.at) <= msOf(t.at)) acc[x.key] = { d: x.d, ep: x.ep || '', text: x.text, at: t.at || '' }; }
    });
    return acc;
}
function parseLtm(text) {
    const out = []; let cur = null;
    const push = (key, title, d) => { cur = { key, title, d, lines: [] }; out.push(cur); };
    for (const line of String(text || '').split('\n')) {
        const dm = /^\s*\[(\d{4})[.\-\/](\d{1,2})[.\-\/](\d{1,2})\]\s*$/.exec(line);
        if (dm) { const d = `${dm[1]}-${dm[2].padStart(2, '0')}-${dm[3].padStart(2, '0')}`; push(d, d, d); continue; }
        const nm = !EPL.test(line) && /^\s*\[([^\]]+)\]\s*(.*)$/.exec(line);
        if (nm && !/^\d{1,2}:\d{2}$/.test(nm[1].trim())) { push('#' + nm[1].trim(), nm[1].trim(), ''); if (nm[2].trim()) cur.lines.push(line); continue; }
        if (!cur) push('#앞', '앞부분', '');
        cur.lines.push(line);
    }
    return out.map(x => Object.assign(x, { text: x.lines.join('\n').trim() })).filter(x => x.text);
}
// 케덕 메모리 칸 → 넣을 수 있는 조각: 날짜 칸은 [시간] 줄마다 하나 · 이름 칸(관계 등)은 통째로 · [🔞]:3 같은 짧은 표시는 숨김
// 내가 고친 글(ltmEdit) · 지운 것(ltmHide)은 방 파일에 따로 (케덕 원본은 그대로)
function ltmItems(all) {
    const out = [], ed = st.data.ltmEdit || {}, hide = st.data.ltmHide || [];
    const last = latestLtm(), now = new Set(ltmDated(last).map(x => x.key));
    const acc = accLtm(st.data.ltmAcc, st.data.turns || []);   // 저장해 둔 모든 버전 + 불러온 턴들
    Object.keys(acc).sort().forEach(k => { const x = acc[k]; out.push({ key: k, d: x.d, sec: x.d, title: k, text: x.text, ep: x.ep || '', kept: !now.has(k) }); });
    for (const s of parseLtm(last)) {
        if (s.d) continue;
        if (/^\s*\[[^\]]*\]\s*[:：]?\s*\S{0,8}\s*$/.test(s.text)) continue;
        out.push({ key: s.key, d: '', sec: s.title, title: s.title, text: s.text, whole: true });
    }
    out.forEach(x => { x.orig = x.text; if (ed[x.key] != null) { x.text = ed[x.key]; x.edited = true; } });
    return all ? out : out.filter(x => !hide.includes(x.key));
}
const rowHtml = (id, body, menu, badge) => kRow(id, body, menu, badge, st.rowOpen === id);
// 드래그 팝업: 턴 글 → [민트 형광] [핑크 형광] [♥]
// 드래그 팝업 되돌리기 · 다시하기 (형광 · ♥ · M P · 상자) — 바로 저장되는 것들이라 반대로 한 번 더 저장
const POPH = makeHist({ note: t => note(t), toast: l => { undoToast(l); window.dispatchEvent(new CustomEvent('bang-hist')); } }), popRec = POPH.rec, popHist = POPH.step;
// 드래그 팝업 B I U S · M P · 지우개(형광도 같이): 고른 글에 서식 (글이 바뀌니까 바로 저장 · 되돌리기 됨)
async function popMP(k) {
    const x = st.tsel; if (!x) return;
    const [id, part] = x.key.split('|'), before = rawKey(x.key), after = wrapSel(before, x.a, x.b, k);
    const t = k === 'clear' && st.data.turns.find(y => String(y.id) === id), ids = t ? marksFor(t, part, before).filter(m => m.a < x.b && m.b > x.a).map(m => m.id) : [];
    const hs = ids.length ? st.idx.hl.filter(h => ids.includes(h.id)) : [];
    if (after === before && !hs.length) { if (k === 'clear') note('지울 서식이 없어요'); return popDone(); }
    const put = async v => {
        if (POST) savePost(v);   // 글 하나: 본문 파일 통째로
        else await saveTexts([{ id, part, val: v }], '케덕 백업: 글 꾸밈');
        redrawX(x.key);
    };
    const run = async (v, on) => { if (after !== before) await put(v); if (hs.length) await (on ? addHls(null, null, hs) : delHls(ids)); };
    await run(after, false);
    popRec({ b: '굵게', i: '기울임', u: '밑줄', s: '취소선', clear: '지우개' }[k] || k.toUpperCase(), () => run(before, true), () => run(after, false));
    popDone();
}
function popShow(ctx) {
    const pop = root.querySelector('#cv-pop'); if (!pop) return;
    pop.hidden = !ctx; root.classList.toggle('cv-popon', !!ctx);
    pop.querySelectorAll('[data-ctx]').forEach(g => { g.hidden = g.dataset.ctx !== ctx; });
}
function memSelWatch() {
    if (!root || !root.querySelector('#cv-pop')) return;
    if (st.styling || st.editing) return popShow('');
    const s = getSelection(), t = s.rangeCount ? s.toString().trim() : '';
    if (!t) { memSel = null; st.tsel = null; return popShow(''); }
    const an = s.anchorNode && (s.anchorNode.nodeType === 1 ? s.anchorNode : s.anchorNode.parentElement);
    const sec = BAR.mem && an && an.closest && an.closest('.cv-mems [data-sec]');
    if (sec && st.cm) { memSel = { text: t, sec: sec.dataset.sec, d: sec.dataset.d || '' }; st.tsel = null; return popShow('mem'); }
    const r0 = s.rangeCount && s.getRangeAt(0), sn = r0 && (r0.startContainer.nodeType === 1 ? r0.startContainer : r0.startContainer.parentElement);
    const x = (sn && sn.closest && sn.closest('.cv-t .cv-x')) || (an && an.closest && an.closest('.cv-t .cv-x'));   // 위로 끌어도 시작 턴 기준
    if (x && st.room) {
        const r = r0, key = xKey(x), raw = rawKey(key);
        let a = rawPoint(r.startContainer, r.startOffset), b = x.contains(r.endContainer) ? rawPoint(r.endContainer, r.endOffset) : raw.length;
        if (a == null || b == null || b <= a) return;
        while (a < b && /\s/.test(raw[a])) a++;
        while (b > a && /\s/.test(raw[b - 1])) b--;
        // 여러 턴에 걸쳐 드래그하면 걸친 턴들 (따옴표 버튼 '선택 범위')
        const ids = x.contains(r.endContainer) ? [] : [...new Set([...root.querySelectorAll('.cv-t[data-tid]')].filter(el => r.intersectsNode(el)).map(el => el.dataset.tid).filter(v => v && v !== 'post'))];
        st.tsel = { key, a, b, vis: t, ids };
        return popShow('turn');
    }
}
function popDone() { try { getSelection().removeAllRanges(); } catch (e) {} memSel = null; st.tsel = null; popShow(''); }
// 형광펜 (index.json hl · 보이는 것만 · 글은 안 바뀜)
async function addHl(c) {
    const x = st.tsel; if (!x) return [];
    const hs = await addHls([x], c);
    popDone();
    note((c === 'p' ? '핑크' : '민트') + ' 형광펜 · 첫 화면 형광펜 모음에 있어요');
    return hs;
}
async function addHls(sels, c, given) {
    const room = st.room, now = Date.now();
    const hs = given || sels.map((x, i) => {
        const [tid, part] = x.key.split('|');
        return { id: 'h' + (now + i).toString(36), room, char: st.data.char || '', tid, part, a: x.a, text: rawKey(x.key).slice(x.a, x.b), vis: x.vis, c, d: st.sdMap.get(tid) || '', at: new Date().toISOString() };
    }).filter(h => h.text.trim());
    if (!hs.length) return [];
    hs.forEach(h => { const k = mvOf(h.tid); if (k) h.mg = k; else delete h.mg; });   // 카테고리를 옮긴 턴
    const same = (y, h) => y.room === h.room && y.tid === h.tid && y.part === h.part && y.text === h.text;
    await saveIdx(cur => { cur.hl = (cur.hl || []).filter(y => !hs.some(h => same(y, h))).concat(hs); return cur; }, '케덕 형광펜 ' + (hs[0].c === 'p' ? '핑크' : '민트'));
    new Set(hs.map(h => h.tid + '|' + h.part)).forEach(redrawX);
    return hs;
}
async function delHls(ids) {
    const hs = ((st.idx && st.idx.hl) || []).filter(y => ids.includes(y.id));
    await saveIdx(cur => { cur.hl = (cur.hl || []).filter(y => !ids.includes(y.id)); return cur; }, '케덕 형광펜 지움');
    new Set(hs.filter(h => h.room === st.room).map(h => h.tid + '|' + h.part)).forEach(redrawX);
}
function redrawX(key) {
    const el = xEl(key); if (!el) return;
    const [tid, part] = key.split('|'), t = st.data.turns.find(y => String(y.id) === tid);
    const txt = st.styling ? rawKey(key) : (t ? view(t)[part] || '' : '');
    if (t) paint(el, fmt(txt, marksFor(t, part, txt)));
}
async function delHl(id) {
    const h = ((st.idx && st.idx.hl) || []).find(y => y.id === id);
    await saveIdx(cur => { cur.hl = (cur.hl || []).filter(y => y.id !== id); return cur; }, '케덕 형광펜 지움');
    if (h && st.room === h.room) redrawX(h.tid + '|' + h.part);
}
// 첫 화면: 형광펜 모음 · 모은 글 상자 → 누르면 메뉴 (턴으로 · 바꾸기 · 삭제)
function homeHl() {   // 형광펜 모음 (kit.hlBox · white Log 도 같은 상자)
    return hlBox({ all: ((st.idx && st.idx.hl) || []).filter(h => ONLY || inGrp(itemG(h))), f: st.hlF, open: st.hlOpen, rowOpen: st.rowOpen, sub: h => `${auTag(h)}${esc(h.char || '')}${h.d && h.d !== '날짜 없음' ? ' · ' + esc(kDate(h.d)) : ''}` });
}
function redrawHome(cls, html) { const old = root.querySelector('.' + cls); if (!old) return; const tmp = document.createElement('div'); tmp.innerHTML = html; old.replaceWith(tmp.firstElementChild); }
const wentTo = tid => { const w = (st.data && st.data.went) || {}; for (const u in w) if (w[u][tid] != null) return [u, String(w[u][tid])]; return null; };
const wentBox = () => Object.entries((st.data && st.data.went) || {}).filter(([u]) => u !== st.room && ((st.idx && st.idx.rooms) || {})[u]).map(([u, m]) => { const ids = Object.values(m); return `<a class="cv-hint cv-went" href="#cvt=b/${encodeURIComponent(u)}/${encodeURIComponent(ids[0])}">${ids.length}턴은 「${esc(roomName(st.idx.rooms[u]))}」에 있어요 ›</a>`; }).join('');
async function openTurn(room, tid) {
    st.room = room; st.data = null; st.open = null; st.onlyM = null; st.openFor = null; st.pane = null; st.q = ''; st.res = null; st.pick = null; st.msel = null; st.mvs = null; st.part = null; st.cm = null; st.aiEp = 0;
    await render(); window.scrollTo(0, 0);
    if (st.room !== room) return;
    const w = wentTo(tid); if (w && !(w[0] === room && w[1] === String(tid))) return openTurn(w[0], w[1]);   // 다른 방으로 가져간 턴 (take.js)
    await jump(tid);
}
// 메뉴(형광펜 · 하트)에서 턴으로: 케덕 백업 화면으로 가서 그 턴 · 글 형광펜이면 그 글
let JUMP = null;
function jumpTo(room, tid) {
    if (/^p:/.test(room)) { location.hash = 'p=' + encodeURIComponent(room.slice(2)); return; }
    JUMP = { room, tid }; location.hash = 'caveduck';
}
async function homeAct(a, b) {
    const id = b.dataset.v;
    if (a === 'hlf') { st.hlF = id; return redrawHome('cv-hls', homeHl()); }
    const h = ((st.idx && st.idx.hl) || []).find(y => y.id === id);
    if (a === 'hl-go' && h) return ONLY || /^p:/.test(h.room) ? jumpTo(h.room, h.tid) : openTurn(h.room, h.tid);   // 글 형광펜은 그 글로
    const c = st.clips && (st.clips.items || []).find(y => y.id === id);
    if (a === 'clip-go' && c) return openTurn(c.room, c.tid);
    if (a === 'hl-del' && h) return quick(b, async () => { await delHl(id); st.rowOpen = null; redrawHome('cv-hls', homeHl()); });
    if (a === 'hl-swap' && h) return quick(b, async () => { await saveIdx(cur => { const y = (cur.hl || []).find(z => z.id === id); if (y) y.c = y.c === 'p' ? 'm' : 'p'; return cur; }, '케덕 형광펜 색'); redrawHome('cv-hls', homeHl()); });
    if ((a === 'clip-del' || a === 'clip-swap') && c) return work(b, '저장 중…', async () => {
        const out = await (await R()).commit('케덕 모은 글 ' + (a === 'clip-del' ? '지움' : '바꿈'), {}, { [CLIPS]: { fallback: { items: [] }, mutate: cur => {
            cur = cur && Array.isArray(cur.items) ? cur : { items: [] };
            if (a === 'clip-del') cur.items = cur.items.filter(y => y.id !== id);
            else { const y = cur.items.find(z => z.id === id); if (y) { y.kind = (y.kind || y.want) === 'ex' ? 'mem' : 'ex'; y.me = 1; } }   // 내가 바꾼 건 AI가 다시 안 건드림
            return cur;
        } } });
        st.clips = out[CLIPS]; if (a === 'clip-del') st.rowOpen = null; redrawHome('cv-clips', homeClips());
    });
    if (a === 'clip-ai') {
        const t0 = +(localStorage.getItem('cvd_aiclip') || 0);
        if (st.aiClip || Date.now() - t0 < 5 * 60e3) return note('AI가 이미 분류하는 중이에요');
        if (!(st.clips && (st.clips.items || []).length)) return note('상자가 비어 있어요');
        return work(b, 'AI에게 부탁하는 중…', async () => {
            await (await R()).api('/actions/workflows/letter.yml/dispatches', { method: 'POST', body: { ref: 'main', inputs: { mode: 'caveclip', date: '', id: '' } } });
            try { localStorage.setItem('cvd_aiclip', String(Date.now())); } catch (er) {}
            st.aiClip = Date.now(); redrawHome('cv-clips', homeClips());
            clipPoll(st.clips.cls_at || '');
            note('AI가 분류하는 중이에요 · 1~2분');
        });
    }
}
/* ---------------- 턴 골라 카테고리 바꾸기 (공통 · bang · white) ----------------
   시작 턴 → 끝 턴 = 그 사이 전부 (여러 번 = 구간 여러 개 · 고른 턴을 다시 누르면 그 구간이 빠짐) → 아래 막대 [옮기기] → 어디로 (그 자리에서 새 하위도) */
const BASEN = () => HOST ? '기본' : 'bang';
const mvKey = t => { const m = monthOf(t); return m === 'none' ? '날짜 없음' : m; };
function mvPut(cur, list) {   // list = [[턴 id, 묶음('' = 원래 방으로), 달]]
    const mv = JSON.parse(JSON.stringify(cur.mv || {})), ids = new Set(list.map(x => String(x[0])));
    Object.keys(mv).forEach(k => { Object.keys(mv[k]).forEach(m => { mv[k][m] = mv[k][m].filter(i => !ids.has(String(i))); if (!mv[k][m].length) delete mv[k][m]; }); if (!Object.keys(mv[k]).length) delete mv[k]; });
    list.forEach(([id, k, m]) => { if (!k) return; const a = mv[k] = mv[k] || {}; (a[m] = a[m] || []).push(String(id)); });
    if (Object.keys(mv).length) cur.mv = mv; else delete cur.mv;
}
const mvSum = mv => { const o = {}; Object.entries(mv || {}).forEach(([k, ms]) => { o[k] = {}; Object.entries(ms).forEach(([m, ids]) => { o[k][m] = ids.length; }); }); return o; };
const mvIdx = (r, s) => { if (s && Object.keys(s).length) r.mv = s; else delete r.mv; };
async function moveTurns(list, groups, msg) {
    if (!hasW() && !await canW()) throw new Error(noTok());
    await settled();
    const repo = await R(), uuid = st.room, to = new Map(list.map(x => [String(x[0]), x[1]])), j = {}; let s = null;
    const stamp = x => { if (!x || x.room !== uuid || !to.has(String(x.tid))) return; const k = to.get(String(x.tid)); if (k) x.mg = k; else delete x.mg; };
    j[roomPath(uuid)] = { fallback: null, mutate: cur => { cur = cur || { uuid }; mvPut(cur, list); s = mvSum(cur.mv); return cur; } };
    j[IDX] = { fallback: { rooms: {} }, mutate: cur => { cur = cur || { rooms: {} }; const r = (cur.rooms || {})[uuid]; if (r) mvIdx(r, s); (cur.hl || []).forEach(stamp); const w = groups || []; if (w.length) cur.groups = mergeG(cur.groups, w); return cur; } };
    if (HOST) {   // 시온 기억 · 모은 글도 옮긴 이름으로 읽히게
        const nm = k => k === '_' ? '' : gName(mergeG(groupsNow(), groups || []), k);
        if (!st.clips) await loadClips();
        if ((st.clips.items || []).some(x => x.room === uuid && to.has(String(x.tid)))) j[CLIPS] = { fallback: { items: [] }, mutate: cur => { cur = cur && Array.isArray(cur.items) ? cur : { items: [] }; cur.items.forEach(stamp); return cur; } };
        if (!st.cm) await loadCm();
        const hit = x => x && x.room === uuid && x.type === 'turns' && (x.ids || []).length && x.ids.every(i => to.has(String(i)));
        if ((st.cm || []).some(hit)) j[LETTERS] = { fallback: {}, mutate: cur => { cur = cur || {}; (cur.cave_mem || []).filter(hit).forEach(x => { const k = to.get(String(x.ids[0])); if (k) { x.mg = k; x.au = nm(k); if (!x.au) delete x.au; } else { delete x.mg; delete x.au; } }); return cur; } };
    }
    const out = await repo.commit(msg, {}, j);
    st.idx = out[IDX]; if (st.room === uuid && st.data) st.data.mv = (out[roomPath(uuid)] || {}).mv; if (out[CLIPS]) st.clips = out[CLIPS]; if (out[LETTERS]) { st.cm = (out[LETTERS].cave_mem || []).filter(x => x && x.room === uuid); mixSoon(); }
    if (st.room === uuid) await render();
    gTell();
}
const mvVis = () => st.data.turns.filter(t => mvOf(t.id) === partNow() && (MODE !== 'inbox' || !inRanges(t, caveRanges(st.room)))).slice().sort((a, b) => tKey(a) < tKey(b) ? -1 : 1);
function markMv() {
    if (!root) return;
    const bar = root.querySelector('#cv-mvbar'); if (!bar) return;
    if (!st.msel) { root.querySelectorAll('.cv-t.sel').forEach(x => x.classList.remove('sel')); root.classList.toggle('cv-msel', !!st.mvs); }
    bar.hidden = !st.mvs; if (!st.msel && !st.pick) markDays(); if (!st.mvs) return;
    root.querySelectorAll('.cv-t[data-tid]').forEach(x => { if (st.mvs.ids.has(x.dataset.tid)) x.classList.add('sel'); });
    bar.querySelector('span').textContent = st.mvs.ids.size ? MV.label(st.mvs) : '시작 턴 · 날짜 꾹 = 하루';
    bar.querySelector('[data-act=mv-go]').disabled = !MV.ready(st.mvs);
}
async function tapMv(id) {   // 고르는 규칙 = move.js (러브로그 티팟 백업과 같이)
    const S = st.mvs; if (!S || S.busy) return;
    if (!S.a) S.m = st.onlyM;
    else if (S.m !== st.onlyM && moreMonths().length) { S.busy = true; try { await work(null, '불러오는 중…', async () => { await loadAll(); await render(); }); } finally { S.busy = false; } }   // 달을 넘어 고르면 사이 달까지
    MV.tap(S, id, mvVis().map(t => String(t.id))); markMv();
}
function mvStart() {
    if (st.msel) { st.msel = null; markSel(); } if (st.pick) { st.pick = null; markPick(); }
    st.mvs = MV.start(); markMv(); note('');
}
async function mvGo() {
    const S = st.mvs; if (!S || !S.ids.size || S.a) return;
    const own = grpOf(st.room), here = partNow(), cur = here ? mgOf(here) : own;
    const d = await MV.dest(ask, Object.assign({ title: `${S.ids.size}턴을 어디로 옮길까요?`, msg: '글은 그대로 두고 보이는 곳만 바뀌어요 · 하트 · 형광펜 · 고친 글도 같이 가요', groups: groupsNow(), cur, skip: here ? [own] : [], back: !!here, base: own && cur !== '' ? BASEN() : '' }, HOST ? { fresh: { t: '+ 새 AU', title: '새 AU 이름' } } : { kinds: KINDS }));
    if (!d) return;
    const add = d.add; let k = d.id === '=' ? '' : d.id;
    if (k === own && k) k = '';   // 원래 방이 그 묶음
    const byId = new Map(st.data.turns.map(t => [String(t.id), t])), ids = [...S.ids].filter(i => byId.has(i)), to = ids.map(i => [i, k, mvKey(byId.get(i))]), was = ids.map(i => [i, mvOf(i), mvKey(byId.get(i))]);
    const nm = k === '_' ? BASEN() : k ? gName(mergeG(groupsNow(), add), k) : own ? gName(groupsNow(), own) : '원래 자리';
    await work(root.querySelector('#cv-mvbar [data-act=mv-go]'), '옮기는 중…', async () => {
        await moveTurns(to, add, '케덕 턴 카테고리 바꿈');
        st.mvs = null; markMv(); note(`${ids.length}턴을 ${nm}(으)로 옮겼어요`);
        const uuid = st.room, back = l => async () => { if (st.room !== uuid) { st.room = uuid; st.data = null; st.part = null; st.onlyM = null; await render(); } await moveTurns(l, [], '케덕 턴 카테고리 되돌림'); };
        popRec('카테고리 바꿈', back(was), back(to));
    });
}
// 방 화면 위: 이 방에서 옮겨 간 턴들 · 옮긴 화면에선 원래 방
function partBar(r) {
    if (MODE) return '';
    const ps = partsOf(st.room, r), me = partNow(); if (ps.length < 2 && !me) return '';
    const rest = ps.filter(p => p.part !== me && (HOST || !SRC || !p.part)); if (!rest.length) return '';
    return `<div class="cv-parts"><small>${me ? '같은 방' : '옮긴 턴'}</small>${rest.map(p => `<button type="button" data-act="part-go" data-v="${esc(p.part)}">${esc(p.g ? gName(groupsNow(), p.g) : BASEN())}<i>${tlNum(p.count)}</i></button>`).join('')}</div>`;
}
function mainMons(sm) {   // 드림홈 사이드바 MAIN 아래 달 목록 (white 가 잠겨 있어서 열어 본 기기에 기억)
    const ml = JSON.stringify(Object.keys(sm).sort().reverse().map(m => ({ m, n: sm[m] || 0 })));
    try { if (localStorage.getItem('bang_main_months') !== ml) { localStorage.setItem('bang_main_months', ml); window.dispatchEvent(new Event('bang-main-months')); } } catch (e) {}
}
/* ================= white 케덕 백업에서만 (BAR.mem · BAR.clip · HOST) =================
   white 화면이 이 엔진을 불러 쓸 때 켜짐: 시온 기억(letters.json cave_mem · mem.json) · 모은 글 상자(clips.json) · 턴 골라 넣기 · AI 에피소드
   bang 에선 안 씀 (BAR 가 false 면 화면에 안 나옴) */
async function aiEpPoll(room, prev) {
    const t0 = Date.now();
    while (st.room === room && Date.now() - t0 < 6 * 60e3) {
        await new Promise(r => setTimeout(r, 12000));
        if (st.room !== room) break;
        const d = await (await R()).readJSON(roomPath(room), null).catch(() => null);
        if (d && d.ep_ai_at && d.ep_ai_at !== prev) {
            st.data.eps = d.eps; st.data.ep_ai_at = d.ep_ai_at; st.aiEp = 0;
            try { localStorage.removeItem('cvd_aiep_' + room); } catch (e) {}
            st.pane = 'ep'; redrawTools();
            return note(`AI가 에피소드 ${(d.eps || []).filter(e => e.auto).length}개로 묶었어요`);
        }
    }
    st.aiEp = 0;
    if (st.room === room) { redrawTools(); note('AI 묶기가 아직 안 끝났어요 · 조금 뒤 다시 들어와 보세요'); }
}
async function epMem(ep) {
    if (!st.cm) await loadCm();
    const key = 'ep:' + ep.id;
    if (st.cm.find(y => y.key === key)) { await memPut(key, null, ep.title); return redrawTools(); }
    // 턴 원문은 따로 두고, 시온이는 제목(+메모)만 늘 앎 → 얘기 나오면 원문 읽음
    await putTurns(key, await epTurns(ep), ep.title, ep.memo || '');
    redrawTools();
}
const LETTERS = 'minjung/letters.json';
const tmemOn = id => !!(st.cm && st.cm.some(x => x.type === 'turns' && (x.ids || []).includes(String(id))));
function memBox() {
    const items = ltmItems(), had = st.cm || null;   // 넣어 둔 것 (펼칠 때 불러옴)
    const stOf = x => { const h = had && had.find(y => y.key === x.key); return !h ? '' : h.text === x.text ? 'on' : 'diff'; };
    const ltmRow = x => {
        const s = stOf(x), id = 'ltm:' + x.key, ed = st.rowEdit === id;
        return rowHtml(id, `<p${ed ? ' contenteditable="plaintext-only" class="ed"' : ''}>${esc(x.text)}</p>`,
            ed ? ICB('ltm-save', x.key, SVG.check, '저장') + ICB('ltm-cancel', x.key, SVG.x, '취소')
               : (had ? ICB('mem', x.key, s === 'on' ? SVG.check : SVG.plus, s === 'on' ? '빼기' : s === 'diff' ? '다시 넣기' : '넣기', s === 'on' ? 'on' : '') : '')
                 + ICB('ltm-go', x.key, SVG.go, '턴으로') + ICB('ltm-edit', x.key, SVG.pen, '수정') + ICB('ltm-hide', x.key, SVG.trash, '삭제', 'del'),
            (s ? `<em class="cv-badge ${s}">${s === 'on' ? '넣음' : '바뀜'}</em>` : '') + (x.edited ? '<em class="cv-badge">고침</em>' : ''));
    };
    // 이 달(채팅한 달) 턴들의 이야기 날짜에 해당하는 메모리만 · 맞는 턴이 없는 날은 날짜의 달로
    const inM = new Set(), anyD = new Set();
    if (st.sdMap && st.stMap) st.data.turns.forEach(t => { const id = String(t.id), sd = st.stMap.get(id); if (!sd) return; anyD.add(sd); if ((st.sdMap.get(id) || '').slice(0, 7) === st.onlyM) inM.add(sd); });
    const days = [...new Set(items.filter(x => x.d).map(x => x.d))].filter(d => !st.onlyM || inM.has(d) || (!anyD.has(d) && d.slice(0, 7) === st.onlyM)).sort();
    if (!sortOld()) days.reverse();
    const ltm = days.map(d => { const xs = items.filter(x => x.d === d); return `<details class="cv-mem" data-sec="${esc(d)}" data-d="${esc(d)}"${st.memDay && st.memDay.has(d) ? ' open' : ''}><summary><b>${esc(kDate(d))}</b><span>${xs.length}개</span></summary>${xs.map(ltmRow).join('')}</details>`; }).join('')
        + items.filter(x => x.whole).map(x => `<details class="cv-mem" data-sec="${esc(x.title)}"${st.memDay && st.memDay.has(x.title) ? ' open' : ''}><summary><b>${esc(x.title)}</b><span>${x.text.split('\n').length}줄</span></summary>${ltmRow(x)}</details>`).join('');
    const kind = x => x.type === 'turns' ? `턴 ${x.n || ''}개 · 얘기 나오면 원문` : String(x.key).startsWith('sel:') ? '고른 부분' : '케덕 메모리';
    const list = (had || []).slice().sort((a, b) => (b.at || '') < (a.at || '') ? -1 : 1);
    const hadRow = x => { const id = 'had:' + x.key, ed = st.rowEdit === id;
        return rowHtml(id, `<p${ed ? ' contenteditable="plaintext-only" class="ed"' : ''}>${ed ? esc(x.text || '') : `<b>${esc(x.title || '')}</b> <small>${esc(kind(x))}${x.kw && x.kw.length ? ' · ' + esc(x.kw.join(', ')) : ''}</small><br>${esc(snip(x.memo || x.text || '', 90))}${x.note ? `<br><small>&lt;${esc(snip(x.note, 80))}&gt;</small>` : ''}`}</p>`,
            ed ? ICB('had-save', x.key, SVG.check, '저장') + ICB('ltm-cancel', x.key, SVG.x, '취소')
               : ICB('had-go', x.key, SVG.go, '턴으로') + ICB('had-edit', x.key, SVG.pen, '수정') + ICB('mem-del', x.key, SVG.trash, '빼기', 'del')); };
    const hid = (st.data.ltmHide || []).length, last = (st.memHist || [])[st.memHist ? st.memHist.length - 1 : 0];
    return `<details class="cv-box cv-mems"${st.memOpen ? ' open' : ''}><summary>시온 기억</summary>
        ${last ? `<div class="cv-mtop"><button class="cv-undo" data-act="mem-undo">${SVG.undo}<span>실행취소 · ${esc(last.label)}</span></button></div>` : ''}
        ${had ? '' : '<p class="cv-hint">불러오는 중…</p>'}
        ${items.length || hid ? `<div class="cv-mh"><b>케덕 메모리</b></div>${ltm}${hid ? `<p class="cv-hint cv-unhide"><a href="#" data-act="ltm-unhide">지운 줄 ${hid}개 되살리기</a></p>` : ''}` : ''}
        <div class="cv-mh"><b>턴 고르기</b></div>
        <div class="cv-btns"><button class="sub" data-act="msel">${st.msel ? '턴 고르기 그만' : '+ 턴 골라서 넣기'}</button></div>
        ${list.length ? `<div class="cv-mh"><b>넣은 기억 ${list.length}개</b></div>` + list.map(hadRow).join('') : ''}
    </details>`;
}
async function loadCm() {
    const L = await (await R()).readJSON(LETTERS, {}).catch(() => ({}));
    st.cm = (L.cave_mem || []).filter(x => x && x.room === st.room);
    st.cmo = (L.cave_mem || []).filter(x => x && x.room !== st.room && x.type !== 'turns').map(x => nrm(x.text)).filter(Boolean);   // 다른 방(갈라진 방)에서 넣은 글
}
const bare = x => { const o = Object.assign({}, x); ['room', 'char', 'key', 'at'].forEach(k => delete o[k]); return o; };
function pushUndo(label, fn) { (st.memHist = st.memHist || []).push({ label, fn }); if (st.memHist.length > 30) st.memHist.shift(); }
// 넣기 · 바꿔 넣기 (되돌리기 기억)
async function memPut(key, entry, title, full) {
    const before = (st.cm || []).find(y => y.key === key);
    const p = memPlan(st.cm || [], st.room, key, entry);
    if (p.skip) return note(`이미 시온 기억에 들어 있어요 · ${p.skip.title || ''}`);
    let bfull = null;
    if (before && before.type === 'turns' && full == null) bfull = await memFull(key);
    const dfull = {};   // 겹쳐서 빠지는 턴 기억 원문 (되돌릴 때)
    for (const d of p.drop) if (d.type === 'turns') dfull[d.key] = await memFull(d.key);
    await putMem(key, entry, title, full);
    if (p.drop.length) note(`시온 기억에 넣었어요 · ${title} (겹치던 ${p.drop.length}개는 이걸로 합침)`);
    pushUndo((entry ? '넣음 ' : '뺌 ') + title, async () => {
        if (before) await putMem(key, bare(before), before.title, before.type === 'turns' ? (bfull != null ? bfull : await memFull(key)) : undefined); else await putMem(key, null, title);
        for (const d of p.drop) await putMem(d.key, bare(d), d.title, d.type === 'turns' ? dfull[d.key] : undefined);
    });
}
// 넣을 때 겹침 정리: 이미 더 큰 기억 안에 있으면 안 넣음(skip) · 새 것 안에 들어가는 예전 것들은 빼고 새 것 하나로(drop)
const nrm = v => String(v || '').replace(/\s+/g, ' ').trim();
function memPlan(list, room, key, entry) {
    const mine = list.filter(x => x && x.room === room && x.key !== key);
    if (!entry) return { skip: null, drop: [] };
    if (entry.type === 'turns') {
        const ids = (entry.ids || []).map(String), has = x => (x.ids || []).map(String);
        const sub = x => x.type === 'turns' && has(x).length && has(x).every(i => ids.includes(i));
        return { skip: mine.find(x => x.type === 'turns' && !sub(x) && ids.every(i => has(x).includes(i))) || null, drop: mine.filter(sub) };
    }
    const t = nrm(entry.text);
    const sub = x => x.type !== 'turns' && nrm(x.text) && t.includes(nrm(x.text));
    return { skip: mine.find(x => x.type !== 'turns' && !sub(x) && nrm(x.text).includes(t)) || null, drop: mine.filter(sub) };
}
async function memFull(key) { const m = await (await R()).readJSON(MEMF, { items: {} }).catch(() => ({ items: {} })); const x = (m.items || {})[st.room + '|' + key]; return x ? x.text : null; }
async function toggleMem(key) {
    const sec = ltmItems().find(x => x.key === key); if (!sec) return;
    const h = st.cm.find(y => y.key === key), off = h && h.text === sec.text;
    await memPut(key, off ? null : { type: 'ltm', d: sec.d, title: sec.title, text: sec.text }, sec.title);
    redrawMem();
}
// 시온 기억(letters.json cave_mem)에 넣기/빼기 · entry 가 null 이면 뺌
// 턴 기억(type turns)은 원문을 mem.json 에 따로 (letters.json 은 가볍게 · letter.py 가 얘기 나올 때만 읽음)
const MEMF = LOCAL + 'mem.json';
async function putMem(key, entry, title, full) {
    if (!hasW() && !await canW()) throw new Error(noTok());
    const room = st.room, char = st.data.char || '', at = new Date().toISOString(), mg = entry && (entry.ids || []).length ? mvOf(entry.ids[0]) : partNow(), au = mg ? (mg === '_' ? '' : gName(groupsNow(), mg)) : gTag(((st.idx && st.idx.rooms) || {})[room]);
    const old = (st.cm || []).find(y => y.key === key);
    const j = {};
    const gone = memPlan(st.cm || [], room, key, entry).drop.filter(x => x.type === 'turns').map(x => x.key);   // 합쳐져 빠지는 턴 기억 원문도 지움
    if (full != null || gone.length || (!entry && old && old.type === 'turns')) j[MEMF] = { fallback: { items: {} }, mutate: cur => {
        cur = cur && cur.items ? cur : { items: {} };
        if (full != null && entry) cur.items[room + '|' + key] = { text: full, at }; else if (full != null || !entry) delete cur.items[room + '|' + key];
        gone.forEach(k => { delete cur.items[room + '|' + k]; });
        return cur;
    } };
    j[LETTERS] = { fallback: {}, mutate: cur => {
        cur = cur || {};
        const drop = new Set(memPlan(cur.cave_mem || [], room, key, entry).drop);
        const list = (cur.cave_mem || []).filter(x => !(x && x.room === room && x.key === key) && !drop.has(x));   // 같은 · 안에 들어가는 기억은 새 것 하나로
        if (entry) list.push(Object.assign({ room, char, key, at }, entry, mg ? { mg } : {}, au ? { au } : {}));   // au = AU 이름 (letter.py 가 시온한테 [현대물AU] 로 붙여 읽힘)
        cur.cave_mem = list.sort((a, b) => (a.d || '9') < (b.d || '9') ? -1 : 1);
        return cur;
    } };
    const out = await (await R()).commit(`케덕 기억 ${entry ? '넣음' : '뺌'} ${title}`, {}, j);
    st.cm = (out[LETTERS].cave_mem || []).filter(x => x && x.room === room);
    note(entry ? `시온 기억에 넣었어요 · ${title}` : `뺐어요 · ${title}`);
    if ((entry && entry.type === 'turns') || (old && old.type === 'turns') || gone.length) mixSoon();
}
// 턴 기억이 바뀌면 그날 하루 결산 최종본도 (letter.py cavemerge · 원본 결산은 그대로) — 잇달아 바꾸면 한 번만
let mixT = 0;
function mixSoon() {
    clearTimeout(mixT);
    mixT = setTimeout(async () => { try { await (await R()).api('/actions/workflows/letter.yml/dispatches', { method: 'POST', body: { ref: 'main', inputs: { mode: 'cavemerge', date: '' } } }); } catch (e) { console.warn('cavemerge', e); } }, 4000);
}
function redrawMem() {
    const old = root.querySelector('.cv-mems'); if (!old) return;
    st.memDay = new Set([...old.querySelectorAll('.cv-mem[open]')].map(d => d.dataset.sec));
    const tmp = document.createElement('div'); tmp.innerHTML = memBox();
    const nw = tmp.firstElementChild; if (!nw) return;
    old.replaceWith(nw);
    root.querySelectorAll('.cv-tmem').forEach(b => b.classList.toggle('on', tmemOn(b.dataset.v)));
    if (st.msel) markLines();
}
// 케덕 메모리 글이 처음 나온 턴 (턴으로 가기)
async function ltmTurn(text) {
    const t1 = String(text || '').split('\n')[0].trim(); if (!t1) return null;
    const find = () => st.data.turns.find(t => t.data && String(t.data.inline_long_term_memory || '').includes(t1));
    let t = find();
    if (!t && moreMonths().length) { await loadAll(); await render(); t = find(); }
    return t;
}
async function memAct(a, b) {
    const key = b.dataset.v;
    if (a === 'mem') return work(b, '시온 기억 저장 중…', () => toggleMem(key));
    if (a === 'mem-undo') { const H = st.memHist || [], h = H[H.length - 1]; if (!h) return; return work(b, '되돌리는 중…', async () => { await h.fn(); const i = H.indexOf(h); if (i >= 0) H.splice(i, 1); redrawMem(); note('되돌렸어요 · ' + h.label); undoBar(root, { back: [], fwd: [] }, '되돌렸어요 · ' + h.label); }); }
    if (a === 'ltm-go' || a === 'had-go') {
        const x = a === 'ltm-go' ? ltmItems(true).find(y => y.key === key) : (st.cm || []).find(y => y.key === key);
        if (!x) return;
        if (x.type === 'turns' && x.ids && x.ids.length) return jump(x.ids[0]);
        const t = await ltmTurn(x.orig || x.text);
        return t ? jump(t.id) : note('이 메모리가 처음 나온 턴을 못 찾았어요');
    }
    if (a === 'ltm-edit' || a === 'had-edit') {
        const x = (st.cm || []).find(y => y.key === key);
        if (a === 'had-edit' && x && x.type === 'turns') {
            const r = await ask({ title: '시온 기억 고치기', fields: [{ label: '제목', value: x.title || '', hint: '시온이가 늘 아는 한 줄' }, { label: '떠올릴 단어', value: (x.kw || []).join(', '), hint: '쉼표로 · 이 이야기에만 나오는 말로 두세 개면 충분 · 비우면 그 날짜 얘기할 때만' }, { label: '메모', value: x.memo || '', hint: '제목 옆에 늘 붙는 한 줄 · 비워도 돼요' }, { label: '결산 지시사항', value: x.note || '', ph: '안 넣으면 비워 두기', hint: NOTE_HINT }], ok: '저장' });
            if (!r) return; const [title, kw, memo, nt] = r;
            return work(b, '저장 중…', async () => { await memPut(key, Object.assign(bare(x), { title: title.trim() || x.title, kw: kwOf(kw), kv: 2, memo: memo.trim(), note: (nt || '').trim() }), title.trim() || x.title); redrawMem(); });
        }
        st.rowEdit = (a === 'ltm-edit' ? 'ltm:' : 'had:') + key; st.rowOpen = st.rowEdit; redrawMem();
        const p = root.querySelector('.cv-mems .cv-row.open p.ed'); if (p) { if (p.contentEditable !== 'plaintext-only') p.contentEditable = 'true'; p.focus(); }
        return;
    }
    if (a === 'ltm-cancel') { st.rowEdit = null; return redrawMem(); }
    if (a === 'ltm-save') {
        const p = b.closest('.cv-row').querySelector('p.ed'), val = p.innerText.replace(/\u00a0/g, ' ').trim();
        const x = ltmItems(true).find(y => y.key === key); if (!x) return;
        const prev = (st.data.ltmEdit || {})[key];
        return quick(b, async () => {
            await saveRoom(cur => { cur.ltmEdit = cur.ltmEdit || {}; if (val === x.orig) delete cur.ltmEdit[key]; else cur.ltmEdit[key] = val; }, '케덕 메모리 고침');
            pushUndo('고침 ' + x.title, () => saveRoom(cur => { cur.ltmEdit = cur.ltmEdit || {}; if (prev == null) delete cur.ltmEdit[key]; else cur.ltmEdit[key] = prev; }, '케덕 메모리 고침 되돌림'));
            const h = (st.cm || []).find(y => y.key === key);
            if (h) await putMem(key, Object.assign(bare(h), { text: val }), x.title);   // 이미 넣은 거면 시온 기억도 같이
            st.rowEdit = null; redrawMem(); note('고쳤어요 (케덕 원본은 그대로)');
        });
    }
    if (a === 'had-save') {
        const p = b.closest('.cv-row').querySelector('p.ed'), val = p.innerText.replace(/\u00a0/g, ' ').trim();
        const x = (st.cm || []).find(y => y.key === key); if (!x || !val) return;
        return work(b, '저장 중…', async () => { await memPut(key, Object.assign(bare(x), { text: val }), x.title); st.rowEdit = null; redrawMem(); });
    }
    if (a === 'ltm-hide') {
        const x = ltmItems(true).find(y => y.key === key); if (!x) return;
        return work(b, '지우는 중…', async () => {
            await saveRoom(cur => { cur.ltmHide = [...new Set((cur.ltmHide || []).concat(key))]; }, '케덕 메모리 숨김');
            pushUndo('삭제 ' + x.title, () => saveRoom(cur => { cur.ltmHide = (cur.ltmHide || []).filter(k => k !== key); }, '케덕 메모리 다시 보임'));
            st.rowOpen = null; redrawMem();
        });
    }
    if (a === 'ltm-unhide') return quick(b, async () => { const prev = st.data.ltmHide || []; await saveRoom(cur => { cur.ltmHide = []; }, '케덕 메모리 다시 보임'); pushUndo('다시 보기', () => saveRoom(cur => { cur.ltmHide = prev; }, '케덕 메모리 숨김')); redrawMem(); });
    if (a === 'mem-del') { const x = (st.cm || []).find(y => y.key === key); if (!x) return; return work(b, '빼는 중…', async () => { await memPut(x.key, null, x.title); st.rowOpen = null; redrawMem(); redrawTools(); }); }
}
let memSel = null;
async function memSelPut() {
    if (!memSel) return;
    const x = memSel, title = (x.d ? x.d : x.sec) + ' 일부';
    await memPut('sel:' + Date.now().toString(36), { type: 'ltm', d: x.d, title, text: x.text }, title);
    popDone();
    redrawMem();
}
// 모은 글 상자 (minjung/caveduck/clips.json): 기억 · 대사 예시 → 첫 화면에서 AI(무료 키)가 분류 → letter.py 가 시온한테
const CLIPS = LOCAL + 'clips.json';
async function addClip(want) {
    const x = st.tsel; if (!x) return;
    if (!hasW() && !await canW()) throw new Error(noTok());
    const [tid, part] = x.key.split('|'), room = st.room, char = st.data.char || '';
    if (want === 'mem') {   // 이미 시온 기억(케덕 메모리 · 고른 부분)에 있는 글이면 또 안 넣음
        if (!st.cm) await loadCm().catch(() => {});
        const hit = (st.cm || []).find(y => y.type !== 'turns' && nrm(y.text).includes(nrm(x.vis)));
        if (hit) { popDone(); return note(`이미 시온 기억에 들어 있어요 · ${hit.title || ''}`); }
    }
    const it = { id: 'c' + Date.now().toString(36), room, char, tid, part, d: st.sdMap.get(tid) || '', text: x.vis, want, at: new Date().toISOString() };
    { const mg = mvOf(tid), au = mg ? (mg === '_' ? '' : gName(groupsNow(), mg)) : gTag(((st.idx && st.idx.rooms) || {})[room]); if (mg) it.mg = mg; if (au) it.au = au; }
    const out = await (await R()).commit('케덕 모은 글 ' + (want === 'ex' ? '대사 예시' : '기억'), {}, { [CLIPS]: { fallback: { items: [] }, mutate: cur => {
        cur = cur && Array.isArray(cur.items) ? cur : { items: [] };
        cur.items = cur.items.filter(y => !(y.room === room && y.tid === tid && y.text === it.text)).concat(it);   // 같은 글은 하나만
        return cur;
    } } });
    st.clips = out[CLIPS];
    popDone();
    note(`${want === 'ex' ? '대사 예시' : '기억'} 상자에 넣었어요 · 첫 화면 '모은 글 상자'에서 AI가 분류해요`);
}
function homeClips() {
    const c = st.clips, items = c ? (c.items || []).filter(x => inGrp(itemG(x))).sort((a, b) => (b.at || '') < (a.at || '') ? -1 : 1) : null;
    const kindL = x => (x.kind || x.want) === 'ex' ? '대사 예시' : '기억';
    const left = items ? items.filter(x => !x.kind).length : 0, ai = st.aiClip;
    return `<details class="cv-box cv-clips"${st.clipOpen ? ' open' : ''}><summary>모은 글 상자 <span class="cv-hint">· 드래그로 넣은 기억 · 대사 예시 → 시온이가 참고</span></summary>
        ${!items ? '<p class="cv-hint">불러오는 중…</p>' : `
        <div class="cv-btns"><button class="sub${ai ? ' busy' : ''}" data-act="clip-ai">AI로 분류${left ? ` · 새로 ${left}개` : ''}</button></div>
        ${ai ? '<p class="cv-hint cv-aiing">AI가 분류하는 중… (1~2분 · 다른 거 해도 돼요)</p>' : ''}
        ${items.length ? items.map(x => rowHtml('clip:' + x.id, `<p>${esc(snip(x.text, 160))}<br><small>${auTag(x)}${esc(x.char || '')}${x.d && x.d !== '날짜 없음' ? ' · ' + esc(kDate(x.d)) : ''}${x.tag ? ' · ' + esc(x.tag) : ''}</small></p>`,
            ICB('clip-go', x.id, SVG.go, '턴으로') + ICB('clip-swap', x.id, SVG.swap, (x.kind || x.want) === 'ex' ? '기억으로' : '대사 예시로') + ICB('clip-del', x.id, SVG.trash, '삭제', 'del'),
            `<em class="cv-badge${x.kind ? ' on' : ''}">${kindL(x)}${x.kind ? '' : ' ?'}</em>`)).join('') : '<p class="cv-hint">방에 들어가서 글을 꾹 눌러 드래그 → 기억 상자 · 대사 예시</p>'}`}
    </details>`;
}
async function loadClips() { st.clips = await (await R()).readJSON(CLIPS, { items: [] }).catch(() => ({ items: [] })); }
async function clipPoll(prev) {
    const t0 = Date.now();
    while (Date.now() - t0 < 5 * 60e3) {
        await new Promise(r => setTimeout(r, 12000));
        const c = await (await R()).readJSON(CLIPS, null).catch(() => null);
        if (c && c.cls_at && c.cls_at !== prev) {
            st.clips = c; st.aiClip = 0; try { localStorage.removeItem('cvd_aiclip'); } catch (e) {}
            if (!st.room) redrawHome('cv-clips', homeClips());
            return note('AI가 모은 글을 분류했어요');
        }
    }
    st.aiClip = 0; if (!st.room) redrawHome('cv-clips', homeClips());
}
// 턴 골라 넣기: 누를 때마다 골라짐/빠짐 → 아래 막대에서 넣기
function markSel() {
    root.querySelectorAll('.cv-t.sel').forEach(x => x.classList.remove('sel'));
    if (st.msel) st.msel.forEach(id => root.querySelectorAll(`.cv-t[data-tid="${CSS.escape(id)}"]`).forEach(x => x.classList.add('sel')));
    root.classList.toggle('cv-msel', !!st.msel); markDays();
    const bar = root.querySelector('#cv-selbar');
    bar.hidden = !st.msel;
    if (!st.msel) st.mln = null;
    markLines();
}
/* 케덕 메모리 줄도 같이 고르기 (턴 고르는 중 · st.mln = 고른 줄 key): 줄 누름 = 고르기/빼기 · 날짜 꾹 = 그날 줄 전부 · 이미 넣은 줄은 흐리게 (또 안 골라짐) */
// 턴 → 그 이야기 시간에 맞는 메모리 줄 key (그 줄 시간 ~ 다음 줄 시간 전)
function lineFit() {
    const by = {}, pad = v => v.padStart(5, '0'); ltmItems(true).forEach(x => { const m = x.d && / (\d{1,2}:\d{2})$/.exec(x.key); if (m) (by[x.d] = by[x.d] || []).push([pad(m[1]), x.key]); });
    Object.values(by).forEach(a => a.sort((p, q) => p[0] < q[0] ? -1 : 1));
    return t => { const a = by[st.stMap && st.stMap.get(String(t.id))], tm = a && storyTime(t); if (!tm) return ''; const f = a.filter(p => p[0] <= pad(tm)).pop(); return f ? f[1] : ''; };
}
/* 메모리 줄이 이미 들어 있는지: line 그 줄(또는 그걸 품은 더 긴 글) · turn 그 시간 턴 원문으로 · part 드래그한 일부만 · room 다른 방에서 같은 글로 · '' 없음 */
const LINE_AT = { line: '이미 넣음', turn: '턴으로 넣음', part: '일부 넣음', room: '다른 방에서 넣음' };
function lineWhere() {
    const cm = st.cm || [], tx = cm.filter(y => y.type !== 'turns' && nrm(y.text)), ids = new Set(cm.filter(y => y.type === 'turns').flatMap(y => (y.ids || []).map(String))), byT = new Set(), left = {}, fit = lineFit();
    st.data.turns.forEach(t => { const i = String(t.id), d = (st.stMap && st.stMap.get(i)) || '', on = ids.has(i); if (on) { const k = fit(t); if (k) byT.add(k); } if (d) left[d] = (left[d] !== false) && on; });   // left[날] = 그날 턴을 전부 넣음
    return x => { const t = nrm(x.text); return cm.some(y => y.key === x.key && y.text === x.text) || tx.some(y => y.key !== x.key && nrm(y.text).includes(t)) ? 'line' : byT.has(x.key) || (x.d && left[x.d]) ? 'turn' : tx.some(y => String(y.key).startsWith('sel:') && t.includes(nrm(y.text))) ? 'part' : (st.cmo || []).includes(t) ? 'room' : ''; };
}
const lineIn = x => !!(st.cm && st.cm.some(y => y.key === x.key && y.text === x.text));
const lineKey = row => row && row.dataset.row.startsWith('ltm:') ? row.dataset.row.slice(4) : '';
function markLines() {
    const bar = root.querySelector('#cv-selbar'), box = root.querySelector('.cv-mems'), on = st.msel && st.mln; if (!bar) return;
    if (box) {
        box.querySelectorAll('.cv-dn').forEach(x => x.remove());
        const its = on ? new Map(ltmItems().map(x => [x.key, x])) : null, where = on && st.cm ? lineWhere() : () => '';
        box.querySelectorAll('.cv-lb').forEach(x => x.remove());
        box.querySelectorAll('.cv-mem').forEach(d => {
            const rows = [...d.querySelectorAll('[data-row]')]; let n = 0, h = 0;
            rows.forEach(w => { const k = lineKey(w), x = its && its.get(k), w0 = x ? where(x) : '', had = !!w0 && w0 !== 'part', sel = !!on && on.has(k); if (w0) w.querySelector('.cv-rb').insertAdjacentHTML('beforeend', `<em class="cv-lb">${LINE_AT[w0]}</em>`); w.classList.toggle('had', had); w.classList.toggle('sel', sel); if (sel) n++; else if (had) h++; });
            const b = (n || h) && d.querySelector(':scope > summary > b'); if (b) b.insertAdjacentHTML('afterend', `<em class="cv-dn">${n ? `<i class="on">${n + h === rows.length ? '✓ 전부' : n + '줄'} 고름</i>` : ''}${h ? `<i>${h}줄 이미 넣음</i>` : ''}</em>`);
        });
    }
    if (st.msel) { const t = st.msel.size, l = on ? on.size : 0; bar.querySelector('span').textContent = t || l ? [l ? `메모리 ${l}줄` : '', t ? `${t}턴` : ''].filter(Boolean).join(' · ') + ' 골랐어요' : '턴 · 메모리 줄 누르기 · 날짜 꾹 = 하루'; }
}
function pickLines(keys, day) {
    const where = lineWhere(), its = ltmItems().filter(x => keys.includes(x.key)).map(x => [x, where(x)]), can = its.filter(([, w]) => w !== 'line'), fresh = can.filter(([, w]) => !w || w === 'part');
    const xs = (day && fresh.length ? fresh : can).map(p => p[0]); if (!xs.length) return its.length && note('이미 시온 기억에 넣은 거예요');   // 날짜 꾹: 안 넣은 것부터
    const S = st.mln = st.mln || new Set(), all = xs.every(x => S.has(x.key)); xs.forEach(x => all ? S.delete(x.key) : S.add(x.key)); markLines();
}
// 고른 줄 한꺼번에 넣기 (커밋 하나 · 실행취소도 한 번에)
async function putLines(keys) {
    if (!st.cm) await loadCm();
    if (!hasW() && !await canW()) throw new Error(noTok());
    const xs = ltmItems().filter(x => keys.has(x.key) && !lineIn(x)); if (!xs.length) return 0;
    const room = st.room, char = st.data.char || '', at = new Date().toISOString(), mg = partNow(), au = mg ? (mg === '_' ? '' : gName(groupsNow(), mg)) : gTag(((st.idx && st.idx.rooms) || {})[room]);
    const was = st.cm.slice(), sort = l => l.sort((a, b) => (a.d || '9') < (b.d || '9') ? -1 : 1), t = `${xs[0].title}${xs.length > 1 ? ` 외 ${xs.length - 1}줄` : ''}`;
    const save = async (fn, msg) => { const out = await (await R()).commit(msg, {}, { [LETTERS]: { fallback: {}, mutate: cur => { cur = cur || {}; cur.cave_mem = sort(fn(cur.cave_mem || [])); return cur; } } }); st.cm = (out[LETTERS].cave_mem || []).filter(x => x && x.room === st.room); };
    await save(list => { xs.forEach(x => { const en = { type: 'ltm', d: x.d, title: x.title, text: x.text }, p = memPlan(list, room, x.key, en); if (p.skip) return; const dr = new Set(p.drop); list = list.filter(y => !(y && y.room === room && y.key === x.key) && !dr.has(y)); list.push(Object.assign({ room, char, key: x.key, at }, en, mg ? { mg } : {}, au ? { au } : {})); }); return list; }, `케덕 기억 넣음 ${xs.length}줄`);
    const now = new Set(st.cm.map(x => x.key)), add = new Set(xs.map(x => x.key)), back = was.filter(x => add.has(x.key) || !now.has(x.key)), bk = new Set(back.map(x => x.key));
    pushUndo('넣음 ' + t, () => save(list => list.filter(y => !(y && y.room === room && (add.has(y.key) || bk.has(y.key)))).concat(back), '케덕 기억 되돌림'));
    return xs.length;
}
function turnsText(ts) {   // 날짜 = 상태창(이야기) 날짜 · Log · 결산이 이 '=== 날짜 ===' 로 나눔
    const days = storyDays(st.data.turns), dm = new Map(st.data.turns.map((t, i) => [t, days[i]]));
    const user = st.data.user || '나', char = st.data.char || '캐릭터', out = [];
    let day = '';
    for (const t of ts) {
        const x = view(t), d = dm.get(t);
        if (d && d !== day) { day = d; out.push(`=== ${d} ===`, ''); }
        if (x.q && x.q.trim() !== '...') out.push(`[${user}]`, '', spaced(x.q), '');
        if (x.a) out.push(`[${x.name || char}]`, '', spaced(x.a), '');
        const v = stVal(t), ks = Object.keys(v).filter(k => v[k] != null && v[k] !== '');
        if (ks.length) out.push('[상태창]', ks.map(k => `${k}: ${typeof v[k] === 'object' ? JSON.stringify(v[k]) : v[k]}`).join('\n'), '');
    }
    return out.join('\n').trim() + '\n';
}
const NOTE_HINT = '비우면 안 넣어요 · 적으면 그날 하루 결산에 <이 글> 그대로 들어가고 시온이가 감안해서 이어가요 (예: 어제까진 부대였어도 오늘 같이 지내는 게 자연스럽게)';
// 떠올릴 단어: 대화에 나오면 이 턴 원문을 시온이가 읽음 (white letter.py cave_recall ↔ 규칙 같이 볼 것)
//   kwOf = 적은 그대로 (쉼표로만 나눔 → '바다 여행' 은 한 단어 · 두 글자부터 · 8개까지)
//   kwPick = 처음 채워 주는 것: 제목에서 이름 · 흔한 말 · 서술어 · 조사를 빼고 3개까지 (제목이 본문 앞부분일 뿐이면 안 채움)
const kwOf = s => [...new Set(String(s || '').split(/[,，·/\n]+/).map(w => w.replace(/\s+/g, ' ').trim()).filter(w => w.length >= 2))].slice(0, 8);
const KW_STOP = new Set('오늘 어제 내일 그날 이날 아침 점심 저녁 새벽 오전 오후 하루 지금 이제 다시 같이 함께 서로 둘이 혼자 우리 자기 여보 너무 정말 진짜 계속 조금 모두 전부 처음 마지막 다음 그리고 그러나 하지만 때문 사람 시간 생각 마음 이야기 얘기 대화 시작 이후 이전 위해 대해 대한 위로 아래로 모습 상황 사이 순간 하고 보고 가고 오고 먹고 자고 울고 웃고 안고 보러 하러 먹으러 하며 보며'.split(' '));
function kwPick(title) {
    const names = [st.data && st.data.user, st.data && st.data.char, '민정', '시온'].filter(Boolean).flatMap(n => [n, /^[가-힣]{3}$/.test(n) ? n.slice(1) : n]);
    return [...new Set(String(title || '').split(/[^0-9A-Za-z가-힣]+/).map(w => w.replace(/^([가-힣]{2,}?)(에서|에게|한테|으로|까지|부터|의|을|를|은|는|에|와|과)$/, '$1'))
        .filter(w => w.length >= 2 && !/^\d+$/.test(w) && !KW_STOP.has(w) && !names.some(n => w.startsWith(n)) && !/^[가-힣]+(다|요|며|면서|고|서|는|던|한|된|할|하게|지만|니까)$/.test(w.length > 2 ? w : '')))].slice(0, 3);
}
// 제목(늘 아는 한 줄) · 떠올릴 단어(대화에 나오면 원문 읽음) 묻고 넣기
async function putTurns(key, ts, defTitle, memo) {
    if (!ts.length) return;
    // 중복 막기: 다른 기억에 이미 있는 턴은 빼고 넣음 (그 기억이 통째로 이번 것 안에 들면 memPlan 이 하나로 합침)
    const want = new Set(ts.map(t => String(t.id))), dup = new Set();
    (st.cm || []).forEach(x => { const ids = (x.ids || []).map(String); if (x.type === 'turns' && x.key !== key && !ids.every(i => want.has(i))) ids.forEach(i => { if (want.has(i)) dup.add(i); }); });
    if (dup.size) ts = ts.filter(t => !dup.has(String(t.id)));
    if (!ts.length) return note('고른 턴이 이미 다 시온 기억에 있어요');
    const all = storyDays(st.data.turns), dm = new Map(st.data.turns.map((t, i) => [t, all[i]]));   // 상태창 날짜 기준 (사용자 뜻 · 상태창에 날짜가 없으면 앞 턴 것 → 방에 하나도 없으면 채팅한 날)
    const ds = [...new Set(ts.map(t => dm.get(t)).filter(Boolean))].sort(), dd = d => d.replace(/-/g, '.');
    const r = await ask({ title: '시온 기억에 넣기', msg: ds.length ? `상태창 날짜 ${dd(ds[0])}${ds.length > 1 ? ' ~ ' + dd(ds[ds.length - 1]) : ''} 로 들어가요${dup.size ? ` · 이미 넣은 ${dup.size}턴은 빼고 ${ts.length}턴` : ''}` : dup.size ? `이미 넣은 ${dup.size}턴은 빼고 ${ts.length}턴 넣어요` : '', fields: [{ label: '제목', value: defTitle || '', hint: '시온이가 늘 아는 한 줄' }, { label: '떠올릴 단어', value: (key.startsWith('ep:') || ltmLine(ts[0]) ? kwPick(defTitle) : []).join(', '), ph: '예: 바다 여행, 반지', hint: '쉼표로 · 이 중 하나가 대화에 나오면 원문을 읽어요 · 이 이야기에만 나오는 말로 두세 개면 충분 · 비우면 그 날짜 얘기할 때만' }, { label: '결산 지시사항 (넣을 때만)', value: '', ph: '안 넣으면 비워 두기', hint: NOTE_HINT }], ok: '넣기' });
    if (!r || !r[0].trim()) return; const [title, kw, nt] = r;
    await memPut(key, { type: 'turns', d: ds[0] || '', d2: ds[ds.length - 1] || '', days: ds, title: title.trim(), memo: memo || '', kw: kwOf(kw), kv: 2, note: (nt || '').trim(), n: ts.length, ids: ts.map(t => String(t.id)) }, title.trim(), turnsText(ts));
}
function mselOn() {   // 고르기 시작 · 이미 넣은 턴 표시하려고 기억 목록도 불러옴
    st.msel = new Set(); st.mln = new Set(); st.rowOpen = st.rowEdit = null; markSel(); redrawMem();
    if (st.cm) return; const u = st.room;
    loadCm().then(() => { if (st.room !== u || !root.isConnected) return; const k = qAt(); redrawMem(); if (st.msel) markSel(); if (k && k.top < 200) qTo(k); }).catch(() => {});
}
async function mselPut() {
    const ts = st.data.turns.filter(t => st.msel.has(String(t.id))), ln = new Set(st.mln || []);
    if (!ts.length && !ln.size) return note('넣을 턴이나 메모리 줄을 먼저 눌러 주세요');
    if (!st.cm) await loadCm();
    if (ts.length) {
        const key = 't:' + Date.now().toString(36);
        await putTurns(key, ts, turnTitle(ts[0]));
        if (!st.cm.some(x => x.key === key)) return;   // 취소: 고른 건 그대로
        st.msel = new Set(); markSel();
    }
    if (ln.size) { const n = await putLines(ln); note(`시온 기억에 넣었어요 · 메모리 ${n}줄${ts.length ? ` · ${ts.length}턴` : ''}`); }
    st.msel = null; markSel(); redrawMem();
}
/* ================= (white 전용 끝) ================= */

/* ---------------- 지우기 (테스트용 · 케덕에서 다시 받으면 다시 생김) ---------------- */
async function delTurns(ids) {
    ids = ids.map(String);
    const repo = await R(), uuid = st.room, now = new Date().toISOString();
    const byPath = {};
    for (const t of st.data.turns) if (ids.includes(String(t.id))) { const m = st.legacy ? '' : monthOf(t); (byPath[m] = byPath[m] || []).push(String(t.id)); }
    const j = {}, sums = {};
    let total = {}, mvs = null;
    if (st.legacy) {
        j[roomPath(uuid)] = { fallback: null, mutate: cur => { cur.turns = (cur.turns || []).filter(t => !ids.includes(String(t.id))); if (cur.hearts) ids.forEach(i => delete cur.hearts[i]); total = sumOf(cur.turns); return cur; } };
    } else {
        for (const m in byPath) j[monthPath(uuid, m)] = { fallback: null, mutate: cur => {
            cur = cur || { turns: [] }; cur.turns = (cur.turns || []).filter(t => !byPath[m].includes(String(t.id)));
            sums[m] = sumOf(cur.turns);
            return cur;
        } };
        j[roomPath(uuid)] = { fallback: null, mutate: cur => {
            cur = cur || { uuid }; cur.months = Object.assign({}, cur.months || {}, sums); if (cur.hearts) ids.forEach(i => delete cur.hearts[i]);
            total = totOf(cur.months); if (cur.mv) { mvPut(cur, ids.map(i => [i, '', ''])); mvs = mvSum(cur.mv); }
            cur.updated_at = now; return cur;
        } };
    }
    j[IDX] = { fallback: { rooms: {} }, mutate: cur => { cur = cur || { rooms: {} }; if (cur.rooms && cur.rooms[uuid]) { Object.assign(cur.rooms[uuid], total); if (mvs) mvIdx(cur.rooms[uuid], mvs); } return cur; } };
    const out = await repo.commit(`케덕 백업: ${ids.length}턴 지움`, {}, j);
    st.idx = out[IDX];
    st.data.turns = st.data.turns.filter(t => !ids.includes(String(t.id)));
    if (!st.legacy) { for (const m in byPath) st.mt[m] = out[monthPath(uuid, m)].turns; st.data.months = out[roomPath(uuid)].months; st.data.mv = out[roomPath(uuid)].mv; }
    st.data.hearts = out[roomPath(uuid)].hearts;
    note(`${ids.length}턴 지웠어요 · 케덕에서 다시 보내면 다시 들어와요`); if (!SRC) pubKnown([]);
}
async function delRoom() {
    const repo = await R(), uuid = st.room;
    const files = { [roomPath(uuid)]: null };
    if (!st.legacy) Object.keys(st.data.months || {}).forEach(m => { files[monthPath(uuid, m)] = null; });
    await repo.commit('케덕 백업: 방 지움 ' + (st.data.char || uuid.slice(0, 8)), files, { [IDX]: { fallback: { rooms: {} }, mutate: cur => { cur = cur || { rooms: {} }; if (cur.rooms) delete cur.rooms[uuid]; return cur; } } });
    st.room = null; st.data = null; st.open = null; st.onlyM = null; st.openFor = null; st.idx = null;
    note('방 백업을 지웠어요'); if (!SRC) pubKnown([]);
}

/* ---------------- 바로 고치기 ----------------
   떠 있는 ✎ → 펼친 날의 글이 그 자리에서 원문(별표 · 따옴표 보임)으로 바뀜 → 고치고 ✓ 저장 (스크롤 그대로)
   키보드 위 툴바: 되돌리기 · 굵게(**) · 나레이션(*) · 대사("") · 보통 · 제목(#) · 목록(*) · 줄 지우기 — 글자 기호로만 넣음 (드림홈에 글로 넘기기 좋게)
   고친 글은 turn.edit 에 (케덕 원본 data 는 그대로 · 케덕에서 다시 받아도 내 고침 유지) */
function rawOf(el) {
    const w = el.closest('.cv-t'), t = w && st.data.turns.find(x => String(x.id) === w.dataset.tid);
    return t ? (view(t)[w.dataset.part] || '') : '';
}
let NE = null;   // 노트 글 고치는 중 (note-edit.js)
const noteRaw = t => /^(\+\+\+(\s|$)|♪|<!--|\{\{|\[[^:\]\n]{1,20}[:：])/.test(t) || ROLE.test(t) || isNarr(t) || !!imParse(t, null);
// 지난번 글을 먼저 보여 준 상태면 최신 글을 받은 다음에 고치기 시작 (옛 글로 덮어쓰지 않게)
function waitNew(go) {
    const w = POST && POST.hooks.wait && POST.hooks.wait(); if (!w) return false;
    note('최신 글을 확인하는 중…');
    const id = POST.post.id;
    w.then(() => { note(''); if (POST && POST.post.id === id && !st.editing && !st.styling) setTimeout(go, 0); }, () => note('최신 글을 못 받았어요 · 연결을 확인하고 새로고침해 주세요'));
    return true;
}
export function editNow() { if (POST && root && root.isConnected && !st.editing && !st.styling) startEdit(); }   // 글 머리 ✎ (script.js)
function editable(el) {
    const raw = rawOf(el);
    if (POST && POST.post.note) { el.dataset.orig = raw; NE = noteEdit(el, raw, { runs, isRaw: noteRaw, note, paint: x => { if (POST.hooks.after) POST.hooks.after(x, []); } }); return; }
    el.dataset.orig = raw; el.textContent = raw;
    try { el.contentEditable = 'plaintext-only'; } catch (e) {}
    if (el.contentEditable !== 'plaintext-only') el.contentEditable = 'true';
    el.spellcheck = false;
}
function startEdit() {
    if (waitNew(startEdit)) return;
    findClear();
    if (st.msel) { st.msel = null; markSel(); }
    const xs = [...root.querySelectorAll('.cv-day[open] .cv-t .cv-x')];
    if (!xs.length) return note('고칠 글이 없어요 · 날짜를 펼쳐 주세요');
    if (st.pick) { st.pick = null; markPick(); }
    xs.forEach(editable);
    qKeep(() => { st.editing = true; root.classList.add('cv-editing'); });
    root.querySelector('#cv-fab').classList.add('on');
    root.querySelector('#cv-fabx').hidden = false;
    note('글을 눌러서 바로 고치고 ✓');
}
function endEdit(keep) {
    if (!st.editing) return;
    root.querySelectorAll('.cv-t .cv-x[contenteditable]').forEach(el => { const v = keep ? (NE && NE.el === el ? NE.value() : el.innerText) : el.dataset.orig; if (NE && NE.el === el) { NE.off(); NE = null; } paint(el, fmt(v)); el.removeAttribute('contenteditable'); delete el.dataset.orig; });
    qKeep(() => { st.editing = false; root.classList.remove('cv-editing'); });
    root.querySelector('#cv-fab').classList.remove('on');
    root.querySelector('#cv-fabx').hidden = true;
    kbShow(false);
}
const valOf = el => NE && NE.el === el ? NE.value() : flat(el).replace(/\u00a0/g, ' ').replace(/\n$/, '');
// 중복 턴 정리: 글이 똑같은 턴 → 오래된 것 하나만 (고친 글 · 하트 있는 건 남김)
async function dupClean() {
    await work(null, '전부 불러오는 중…', async () => { if (moreMonths().length) await loadAll(); });
    const hearts = st.data.hearts || {}, seen = new Map(), drop = [];
    st.data.turns.slice().sort((a, b) => tKey(a) < tKey(b) ? -1 : 1).forEach(t => {
        const g = sigOf(t); if (!g) return;
        if (seen.has(g) && !t.edit && !hearts[t.id]) drop.push(String(t.id)); else if (!seen.has(g)) seen.set(g, t);
    });
    if (!drop.length) return note('글이 똑같은 턴이 없어요');
    if (!await ask({ title: '중복 턴 정리', msg: `글이 똑같은 턴 ${drop.length}개를 지우고 오래된 것 하나씩만 남겨요.\n(내가 고친 턴 · 하트 턴은 그대로)`, ok: `${drop.length}턴 지우기`, danger: true })) return;
    await work(null, `중복 ${drop.length}턴 지우는 중…`, async () => { endEdit(true); await delTurns(drop); st.onlyM = null; st.openFor = null; await render(); });
}
// 고친 글 저장: 턴마다 edit 에 (케덕 원본은 그대로) → 화면 데이터도 바꿈
function putEdit(t, c) {   // 고친 글을 턴에 (원본과 같으면 뺌)
    const orig = textOf(t.data)[c.part], ed = Object.assign({}, t.edit || {});
    if (c.val === orig) delete ed[c.part]; else ed[c.part] = c.val;
    ed.at = new Date().toISOString();
    if (ed.q == null && ed.a == null && !ed.st && !ed.d) delete t.edit; else t.edit = ed;
}
async function saveTexts(ch, msg) {
    const byPath = {}, D = st.data, MT = st.mt, legacy = st.legacy, room = roomPath(st.room), repo = await R();
    for (const c of ch) {
        const t = D.turns.find(x => String(x.id) === c.id); if (!t) continue;
        const path = legacy ? room : monthPath(st.room, monthOf(t));
        (byPath[path] = byPath[path] || []).push(c);
        putEdit(t, c);   // 화면 먼저
    }
    const j = {};
    for (const path in byPath) j[path] = { fallback: null, mutate: cur => {
        for (const c of byPath[path]) { const t = cur && cur.turns.find(x => String(x.id) === c.id); if (t) putEdit(t, c); }
        return cur;
    } };
    keep(repo, 'text:' + room, null, () => repo.commit(msg, {}, j), out => {
        if (st.data !== D || st.styling || st.editing) return;
        if (legacy) { D.turns = out[room].turns; return; }
        for (const path in out) { const m = path.split('/').pop().replace('.json', ''); if (MT[m]) MT[m] = out[path].turns; }
        D.turns = Object.values(MT).flat().sort((a, b) => tKey(a) < tKey(b) ? -1 : 1);
    });
}
function savePost(v) { const P = POST; P.text = v; st.data.turns[0].data.answer.ko = v; if (P.hooks.fresh) P.hooks.fresh(v); later(() => P.hooks.save(v)); }
async function saveEdit() {
    if (!st.editing && !st.styling) return;
    const ch = [];
    if (st.styling) st.dirty.forEach((val, key) => { const [id, part] = key.split('|'); if (val !== origOf(key)) ch.push({ id, part, val }); });
    else root.querySelectorAll('.cv-t .cv-x[contenteditable]').forEach(el => {
        const val = valOf(el);
        if (val !== el.dataset.orig) { const w = el.closest('.cv-t'); ch.push({ id: w.dataset.tid, part: w.dataset.part, val }); }
    });
    if (!ch.length) { endEdit(); endStyle(); return note(''); }
    if (POST) {   // 글 하나: 본문 파일 통째로 (✎ 버튼 quick 안에서 불림 → 또 감싸면 스스로 막힘)
        const val = ch[ch.length - 1].val, y = window.scrollY;
        savePost(val);
        endEdit(true); endStyle(true); await render(); window.scrollTo(0, y);
        return note('');
    }
    if (!hasW() && !await canW()) return note(noTok());
    const y = window.scrollY, k = qOn() ? qAt() : null; if (k) ch.forEach(c => { if (c.part === 'q') FOPEN.add(String(c.id)); });   // 접어 둔 채 고침 → 고친 인풋은 펴 둠
    try {
        await saveTexts(ch, '케덕 백업: 글 고침 ' + ch.length + '곳');
        endEdit(true); endStyle(true);
        await render();
        if (k) qTo(k); else window.scrollTo(0, y);
        note('고쳤어요 · ' + ch.length + '곳');
    } catch (er) { note('저장 실패: ' + (er.message || er)); }
}

/* ---- 키보드 위 툴바 ----
   글 위치는 글자 수로 셈 (줄바꿈이 <br> 이든 \n 이든 같게) · 바꿀 때는 insertText 로 넣어 되돌리기가 먹게 */
function segs(el) {
    const out = [];
    (function walk(n) {
        for (const c of n.childNodes) {
            if (c.nodeType === 3) out.push({ n: c, len: c.data.length });
            else if (c.nodeName === 'BR') out.push({ n: c, len: 1, br: 1 });
            else if (c.nodeType === 1) { if (/^(DIV|P)$/.test(c.nodeName) && out.length) out.push({ n: c, len: 1, blk: 1 }); walk(c); }
        }
    })(el);
    return out;
}
const flat = el => segs(el).map(x => x.br || x.blk ? '\n' : x.n.data).join('');
function offOf(el, node, off) {
    const r = document.createRange(); r.selectNodeContents(el); r.setEnd(node, off);
    const d = document.createElement('div'); d.appendChild(r.cloneContents());
    return flat(d).length;
}
function pointAt(el, off) {
    for (const x of segs(el)) {
        if (x.br || x.blk) { if (off === 0) return x.blk ? [x.n, 0] : [x.n.parentNode, [...x.n.parentNode.childNodes].indexOf(x.n)]; off -= 1; continue; }
        if (off <= x.len) return [x.n, off];
        off -= x.len;
    }
    return [el, el.childNodes.length];
}
function setSel(el, a, b) {
    const r = document.createRange(), p = pointAt(el, a), q = pointAt(el, b);
    r.setStart(p[0], p[1]); r.setEnd(q[0], q[1]);
    const s = getSelection(); s.removeAllRanges(); s.addRange(r);
}
function getSel(el) {
    const s = getSelection(); if (!s.rangeCount) return null;
    const r = s.getRangeAt(0); if (!el.contains(r.startContainer) || !el.contains(r.endContainer)) return null;
    return [offOf(el, r.startContainer, r.startOffset), offOf(el, r.endContainer, r.endOffset)];
}
function putText(el, a, b, txt) {
    const before = flat(el);
    setSel(el, a, b);
    let ok = false;
    try { ok = txt ? document.execCommand('insertText', false, txt) : document.execCommand('delete'); } catch (e) {}
    if (!ok || flat(el) === before && before.slice(a, b) !== txt) el.textContent = before.slice(0, a) + txt + before.slice(b);
}
let kbEl = null, kbRange = null;
function kbDo(k) {
    const el = kbEl; if (!el || !el.isConnected) return;
    if (document.activeElement !== el) { el.focus(); if (kbRange) { const s = getSelection(); s.removeAllRanges(); s.addRange(kbRange); } }
    if (k === 'ok') { kbShow(false); return root.querySelector('#cv-fab').click(); }   // 노트: 키보드 툴바의 ✓
    if (NE && NE.el === el) return NE.act(k);
    if (k === 'undo' || k === 'redo') { try { document.execCommand(k); } catch (e) {} return; }
    const full = flat(el), sel = getSel(el) || [full.length, full.length];
    let [a, b] = sel;
    if (k === 'b') {
        if (a === b) return note('굵게 할 글을 먼저 골라 주세요');
        while (a < b && /\s/.test(full[a])) a++;
        while (b > a && /\s/.test(full[b - 1])) b--;
        const t = full.slice(a, b), m = /^\*\*([\s\S]+)\*\*$/.exec(t), nt = m ? m[1] : `**${t}**`;
        putText(el, a, b, nt); setSel(el, a, a + nt.length); return;
    }
    // 줄 단위: 커서가 있는 줄 (여러 줄 골랐으면 그 줄들)
    const ls = full.lastIndexOf('\n', a - 1) + 1;
    let le = full.indexOf('\n', b > a && full[b - 1] === '\n' ? b - 1 : b); if (le < 0) le = full.length;
    if (k === 'del') {
        const [x, y] = le < full.length ? [ls, le + 1] : ls > 0 ? [ls - 1, le] : [ls, le];
        putText(el, x, y, ''); setSel(el, Math.min(x, flat(el).length), Math.min(x, flat(el).length)); return;
    }
    if (k === 'h' || k === 'l') {
        const lines = full.slice(ls, le).split('\n'), has = lines.filter(l => l.trim());
        let f;
        if (k === 'h') { const lv = (/^(#{1,3})(?!#)\s*\S/.exec((has[0] || '').trim()) || ['', ''])[1].length; f = l => { const r = l.trim().replace(/^#{1,3}(?!#)\s*/, ''); return lv >= 3 ? r : '#'.repeat(lv + 1) + ' ' + r; }; }
        else f = has.every(l => /^[*\-•]\s+/.test(l.trim())) ? l => l.trim().replace(/^[*\-•]\s+/, '') : l => '* ' + l.trim().replace(/^#{1,3}(?!#)\s*/, '');
        const nt = lines.map(l => l.trim() ? f(l) : l).join('\n');
        if (nt !== full.slice(ls, le)) { putText(el, ls, le, nt); setSel(el, ls, ls + nt.length); }
        return;
    }
    const nt = roleLines(full.slice(ls, le), k, ((el.closest('.cv-t') || {}).dataset || {}).part);   // nar · mint · pink · mob · talk · msg · plain
    if (nt === full.slice(ls, le)) return;
    putText(el, ls, le, nt); setSel(el, ls, ls + nt.length);
}
function kbPlace() {
    const kb = root && root.querySelector('#cv-kb'); if (!kb || kb.hidden) return;
    const vv = window.visualViewport;
    if (!vv) { kb.style.top = ''; kb.style.bottom = '6px'; return; }
    kb.style.bottom = 'auto';
    kb.style.top = Math.round(vv.offsetTop + vv.height - kb.offsetHeight - 6) + 'px';
}
function kbShow(on) {
    const kb = root && root.querySelector('#cv-kb'); if (!kb) return;
    kb.hidden = !on; root.classList.toggle('cv-kbon', on);
    if (on) kbPlace();
}
function kbInit() {
    const kb = root.querySelector('#cv-kb');
    ['pointerdown', 'mousedown'].forEach(ev => kb.addEventListener(ev, e => e.preventDefault()));   // 누를 때 글에서 커서 안 빠지게
    kb.addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (b) kbDo(b.dataset.k); });
    const sm = root.querySelector('#cv-pop'); ['pointerdown', 'mousedown'].forEach(ev => sm.addEventListener(ev, e => { if (e.target.closest('button')) e.preventDefault(); }));
    root.addEventListener('focusin', e => { const el = e.target.closest && e.target.closest('.cv-x[contenteditable]'); if (el) { kbEl = el; kbShow(true); } });
    root.addEventListener('focusout', () => setTimeout(() => { const a = document.activeElement; if (!(a && a.closest && a.closest('.cv-x[contenteditable]'))) kbShow(false); }, 120));
    if (kbInit.once) return; kbInit.once = true;   // 문서 · 화면 크기 듣기는 한 번만 (메뉴 다시 들어와도)
    document.addEventListener('selectionchange', () => { if (root && root.isConnected) { memSelWatch(); styleSel(); } });
    document.addEventListener('selectionchange', () => {
        const s = getSelection(); if (!s.rangeCount || !kbEl) return;
        const r = s.getRangeAt(0); if (kbEl.contains(r.startContainer)) kbRange = r.cloneRange();
    });
    if (window.visualViewport) { visualViewport.addEventListener('resize', kbPlace); visualViewport.addEventListener('scroll', kbPlace); }
}

/* ---- 꾸미기 (키보드 없이) ----
   글을 꾹 눌러 드래그 → 아래 툴바: B I U S · M P(민트/핑크 글자) · 형광 · 글자색 · 배경색 · 지우개
   줄을 탭 → 아래 툴바: 나레 · 민트 · 핑크 · 모브 · 대사 · 보통 · 이 턴 대사 전부 민트/핑크 · 줄 지우기
   전부 글자 기호로 들어감 (**, ++, ~~, ==, <i>, <span style>, 민트: …) — 원본은 그대로, 고친 글만 edit 에 */
const xKey = el => { const w = el.closest('.cv-t'); return w ? w.dataset.tid + '|' + w.dataset.part : ''; };
const xEl = key => { const [tid, part] = key.split('|'); return root.querySelector(`.cv-t[data-tid="${CSS.escape(tid)}"][data-part="${part}"] .cv-x`); };
function origOf(key) { const [tid, part] = key.split('|'); const t = st.data.turns.find(x => String(x.id) === tid); return t ? (view(t)[part] || '') : ''; }
const rawKey = key => st.dirty && st.dirty.has(key) ? st.dirty.get(key) : origOf(key);
function startStyle() {
    if (waitNew(startStyle)) return;
    findClear();
    if (st.msel) { st.msel = null; markSel(); }
    if (!root.querySelector('.cv-day[open] .cv-t .cv-x')) return note('꾸밀 글이 없어요 · 날짜를 펼쳐 주세요');
    if (st.pick) { st.pick = null; markPick(); }
    st.styling = true; st.dirty = new Map(); st.hist = []; st.fut = []; st.sr = null; st.sl = null;
    qKeep(() => root.classList.add('cv-styling'));
    root.querySelector('#cv-fab').classList.add('on');
    root.querySelector('#cv-fabx').hidden = false;
    sbMode('none');
    note('글을 꾹 눌러 드래그하면 글자 서식 · 줄을 누르면 민트/핑크 · 다 하면 ✓');
}
function endStyle(keep) {
    if (!st.styling) return;
    if (!keep) st.dirty.forEach((raw, key) => { const el = xEl(key); if (el) paint(el, fmt(origOf(key))); });
    st.styling = false; st.sr = null; st.sl = null;
    qKeep(() => root.classList.remove('cv-styling'));
    root.querySelectorAll('.cv-x .on-l').forEach(x => x.classList.remove('on-l'));
    root.querySelector('#cv-sb').hidden = true;
    root.querySelector('#cv-fab').classList.remove('on');
    root.querySelector('#cv-fabx').hidden = true;
}
function sbMode(m) {
    const sb = root.querySelector('#cv-sb'); sb.hidden = false;
    sb.querySelectorAll('.cv-sbr').forEach(r => { r.hidden = r.dataset.for !== m; });
}
function markLine() {
    root.querySelectorAll('.cv-x .on-l').forEach(x => x.classList.remove('on-l'));
    if (!st.sl) return;
    const el = xEl(st.sl.key), ln = el && el.querySelector(`[data-l="${st.sl.ls}"]`);
    if (ln) ln.classList.add('on-l'); else { st.sl = null; sbMode('none'); }
}
function setRaw(key, raw) {
    const prev = rawKey(key); if (prev === raw) return;
    st.hist.push([key, prev]); st.fut = [];
    st.dirty.set(key, raw);
    const el = xEl(key); if (el) paint(el, fmt(raw));
}
function styleSel() {
    if (!st.styling) return;
    const s = getSelection(); if (!s.rangeCount || s.isCollapsed) return;
    const r = s.getRangeAt(0), x1 = r.startContainer.parentElement && r.startContainer.parentElement.closest('.cv-x');
    const n1 = r.startContainer.nodeType === 1 ? r.startContainer.closest && r.startContainer.closest('.cv-x') : x1;
    if (!n1 || !root.contains(n1)) return;
    const key = xKey(n1); if (!key) return;
    let a = rawPoint(r.startContainer, r.startOffset), b = n1.contains(r.endContainer) ? rawPoint(r.endContainer, r.endOffset) : rawKey(key).length;
    if (a == null || b == null || b <= a) return;
    st.sr = { key, a, b, vis: s.toString().trim() }; st.sl = null; markLine(); sbMode('sel');
}
const MP = { m: 'color:#1d6f60;background-color:#eef8f3;padding:0 2px;border-radius:3px', p: 'color:#9b3e61;background-color:#fdf2f6;padding:0 2px;border-radius:3px' };
const WRAP = { b: ['**', '**'], i: ['<i>', '</i>'], u: ['++', '++'], s: ['~~', '~~'], hl: ['==', '=='], m: [`<span style="${MP.m}">`, '</span>'], p: [`<span style="${MP.p}">`, '</span>'] };
const MARKUP = /\*\*|\+\+|~~|==|<span\b[^>]*>|<\/span\s*>|<\/?(?:b|i|u|s|strong|em)\s*>/gi;
/* 색 바꾸기: M P 형광 · 민트/핑크 형광 버튼을 꾹 → 색 고르기 (색인 colors · 이 기기에도 기억)
   M P 형광 → 앞으로 칠하는 글에 (이미 칠한 건 그대로) · 민트/핑크 형광(표시만) → 칠해 둔 것도 다 바뀜 */
const COLDEF = { m: { fg: '#1d6f60', bg: '#eef8f3' }, p: { fg: '#9b3e61', bg: '#fdf2f6' }, hl: { bg: '#C4F0E9' }, hm: { bg: '#E1F9F1' }, hp: { bg: '#FDEDF4' } };
const COLNAME = { m: '민트 (M)', p: '핑크 (P)', hl: '형광', hm: '민트 형광', hp: '핑크 형광' };
const SW = { bg: ['#E1F9F1', '#eef8f3', '#C4F0E9', '#FDEDF4', '#fdf2f6', '#FFF3A8', '#DDEEFF', '#EEE6FF'], fg: ['#0E865E', '#1d6f60', '#D04978', '#9b3e61', '#c2410c', '#3b6fd4', '#7a52c7', '#111111'] };
let COLS = (() => { try { return JSON.parse(localStorage.getItem('cvd_colors') || '{}'); } catch (e) { return {}; } })();
const colOf = k => Object.assign({}, COLDEF[k], COLS[k] || {});
function applyCols() {
    if (vIdx() && vIdx().colors && !applyCols.mine) COLS = vIdx().colors;
    const m = colOf('m'), p = colOf('p'), h = colOf('hl');
    MP.m = `color:${m.fg};background-color:${m.bg};padding:0 2px;border-radius:3px`; MP.p = `color:${p.fg};background-color:${p.bg};padding:0 2px;border-radius:3px`;
    WRAP.m = [`<span style="${MP.m}">`, '</span>']; WRAP.p = [`<span style="${MP.p}">`, '</span>'];
    WRAP.hl = h.bg.toLowerCase() === COLDEF.hl.bg.toLowerCase() ? ['==', '=='] : [`<span style="background-color:${h.bg};padding:0 2px;border-radius:2px">`, '</span>'];
    if (!root) return;
    root.style.setProperty('--cv-hm', colOf('hm').bg); root.style.setProperty('--cv-hp', colOf('hp').bg);
    root.querySelectorAll('[data-col]').forEach(b => { const k = b.dataset.col, c = colOf(k); if (b.closest('.cv-sb')) { if (COLS[k]) { if (k[0] === 'h') b.style.setProperty('--hu', c.bg); else if (c.fg) b.style.color = c.fg; } else { b.style.removeProperty('--hu'); b.style.color = ''; } return; } b.style.background = c.bg; if (c.fg) b.style.color = c.fg; });
}
function colorSheet(k) {
    document.querySelectorAll('.cv-cs').forEach(x => x.remove());
    const before = JSON.stringify(COLS[k] || null), dark = isDark();
    const w = document.createElement('div'); w.className = 'cv-cs' + (dark ? ' dark' : '');
    const row = (part, lbl) => `<div class="cv-csr" data-part="${part}"><span>${lbl}</span>${SW[part].map(c => `<button type="button" class="cv-csw" data-c="${c}" style="background:${c}"></button>`).join('')}<label class="cv-csw add"><input type="color"></label></div>`;
    const draw = () => {
        const c = colOf(k);
        w.innerHTML = `<b><span>${COLNAME[k]} 색</span><span class="cv-csp" style="background:${c.bg};${c.fg ? 'color:' + c.fg : ''}">가나다 Aa</span></b>${COLDEF[k].fg ? row('fg', '글자') : ''}${row('bg', '배경')}
            <p class="cv-hint" style="margin:0 2px 8px;font-size:10.5px">${k === 'hm' || k === 'hp' ? '칠해 둔 형광펜도 다 이 색으로 보여요' : '앞으로 칠하는 글부터 (칠한 건 그대로)'}</p>
            <div class="cv-csb"><button type="button" class="reset">기본 색</button><button type="button" class="ok">완료</button></div>`;
        w.querySelectorAll('.cv-csr').forEach(r => { const v = (c[r.dataset.part] || '').toLowerCase(); r.querySelectorAll('[data-c]').forEach(b => b.classList.toggle('on', b.dataset.c.toLowerCase() === v)); const inp = r.querySelector('input'); if (inp) inp.value = /^#[0-9a-f]{6}$/i.test(v) ? v : '#ffffff'; });
    };
    const set = (part, c) => { COLS = Object.assign({}, COLS, { [k]: Object.assign({}, COLS[k] || {}, { [part]: c }) }); applyCols.mine = true; applyCols(); draw(); };
    const close = async () => {
        w.classList.add('out'); setTimeout(() => w.remove(), 170); document.removeEventListener('pointerdown', away, true);
        if (JSON.stringify(COLS[k] || null) === before) return;
        try { localStorage.setItem('cvd_colors', JSON.stringify(COLS)); } catch (e) {}
        if (window.ghdb.hasToken()) { const cols = COLS; await saveIdx(cur => { cur.colors = cols; return cur; }, '케덕 백업: 색 바꿈', 1).catch(() => {}); }
        note(`${COLNAME[k]} 색 바꿨어요`);
    };
    const away = e => { if (!w.contains(e.target)) close(); };
    ['pointerdown', 'mousedown'].forEach(ev => w.addEventListener(ev, e => { if (e.target.closest('button')) e.preventDefault(); }));   // 드래그한 글 안 풀리게
    w.addEventListener('click', e => {
        const sw = e.target.closest('[data-c]'); if (sw) return set(sw.closest('.cv-csr').dataset.part, sw.dataset.c);
        if (e.target.closest('.reset')) { COLS = Object.assign({}, COLS); delete COLS[k]; applyCols.mine = true; applyCols(); return draw(); }
        if (e.target.closest('.ok')) close();
    });
    w.addEventListener('input', e => { if (e.target.type === 'color') { const part = e.target.closest('.cv-csr').dataset.part, c = e.target.value; COLS = Object.assign({}, COLS, { [k]: Object.assign({}, COLS[k] || {}, { [part]: c }) }); applyCols.mine = true; applyCols(); } });
    w.addEventListener('change', e => { if (e.target.type === 'color') draw(); });
    draw(); document.body.appendChild(w);
    setTimeout(() => document.addEventListener('pointerdown', away, true), 0);
}
/* ---------------- 보기 설정 (글자 · 간격 · 대사 모양 · 캐릭터) ----------------
   CSS 변수 · 클래스로만 바꿈 (글 · 원본은 그대로) · 색인 view + 이 기기 localStorage cvd_view
   캐릭터는 에디터(editor/github)와 같게: 민트 = 하시온 · 핑크 = 김민정 · 말풍선 1(동그란 프사) · 2(네모 프사 + 이름 + 꼬리)
   대사 주인: 민트:/핑크: 줄은 그대로 · 아니면 케덕 답(시온) = 민트 · 내 말 = 핑크
   프사: 기본 · 일상 두 벌 · 내가 올린 사진(data/caveduck/img/ · 1:1 로 잘라서) 중에서 고름 */
const IBB = { m: 'https://i.ibb.co/VYrHdHd8/IMG-6825.jpg', p: 'https://i.ibb.co/Rkb6NzhF/IMG-0550.jpg' };
const VDEF = { fs: 15, lh: 1.6, ls: 0, g1: .8, gn: .8, gd: .8, gp: .8, g2: 1.15, bw: 90, sg: 16, ig: 18, mg: 14, nc: '', ni: 0, sq: 1, ds: 'color', ff: 'sans', ta: 'left', pre: 'base', mb: 'on', ti: 'tap' };
if (LOC && LOC.vdef) Object.assign(VDEF, LOC.vdef);
const CHDEF = { m: { name: '하시온', nc: '#237768', bt: '#1d6f60', bb: '#eef8f3' }, p: { name: '김민정', nc: '#b5476f', bt: '#9b3e61', bb: '#fdf2f6' } };
const PRES = [['base', '기본'], ['daily', '일상']];
const VNC = ['#6b6b70', '#8a7a6a', '#5b6b82', '#6f7f6a', '#8a6a7c'];
let VIEW = (() => { try { return JSON.parse(localStorage.getItem('cvd_view') || '{}'); } catch (e) { return {}; } })();
const vOf = k => { if ((NOTEV || (POST && POST.post && POST.post.note)) && VIEW[k] == null && NDEF[k] != null) return NDEF[k]; if (k === 'gm' && VIEW.gm == null) return vOf('g2'); const v = VIEW[k] != null ? VIEW[k] : VDEF[k]; return k === 'ds' && v === 'bubble' ? 'b1' : v; };
const chOf = w => Object.assign({}, CHDEF[w], (VIEW.ch || {})[w] || {});
const avOf = (w, pre) => (((VIEW.av || {})[pre || vOf('pre')] || {})[w]) || IBB[w];
const LOCALIMG = {};   // 방금 올린 사진 (사이트에 올라가기 전까지 이 기기 blob 으로)
const imgSrc = p => LOCALIMG[p] || p;
const bubMode = () => /^b[12]$/.test(vOf('ds'));
/* ---------------- bang 글 보기 (script.js 가 부름) ----------------
   케덕 백업과 같은 엔진(fmt) · 같은 보기 설정: 색인 view = 모든 글 기본 ← 글의 등장인물(post.chars 민트·핑크 이름·프사) ← 글마다 고친 것(post.view)
   글 기호(+++ 접기 · @@ · 사진 · ♪ · > 상자 · 등장인물 이름표 · ``` html)는 글 그릴 때만 (PM) */
let PM = null;
const PM_ME = ['민정', '김민정', '유이', '나'];
const IMG_MD = /^!\[([^\]]*)\]\(([^)\s]+)\)$/;
const figHtml = (u, cap, pb, ls) => `<figure class="tx-fig${pb || ''}" data-l="${ls}">${/^(https?:\/\/|data\/images\/)/.test(u) ? `<img data-src="${esc(u)}" alt="">` : ''}${cap ? `<figcaption>${esc(cap)}</figcaption>` : ''}</figure>`;
let viewLoaded = null;
// 색인(보기 설정 · 형광펜 …) 받기: 여기저기서 동시에 불러도 한 번만 (받은 뒤 5초 같이 씀 · 저장하면 비움)
let IDXP = null;
const PEEKM = () => import(new URL('../peek.js?v=1', import.meta.url).href);
function idxNet() {
    if (IDXP) return IDXP;
    const p = IDXP = LR().then(r => r.readJSON(LIDX, { rooms: {} })), off = () => { if (IDXP === p) IDXP = null; };
    p.then(x => { setTimeout(off, 5000); PEEKM().then(m => m.put('idx:' + LIDX, JSON.stringify(x))).catch(() => {}); }, off);
    return p;
}
window.addEventListener('ghdb-commit', () => { IDXP = null; });
// 글 화면: 지난번 색인으로 바로 그리고, 새 색인이 다르면(보기 설정 · 이 글 형광펜) 그때 다시 그림
const idxSig = x => JSON.stringify([x && x.view, x && x.viewM, ((x && x.hl) || []).filter(h => POST && h.room === 'p:' + POST.post.id)]);
async function postIdx() {
    if (st.idx) return;
    const net = idxNet(); net.catch(() => {});
    const t = await Promise.race([net.then(() => null, () => null), PEEKM().then(m => m.get('idx:' + LIDX)).catch(() => null)]);
    if (st.idx) return;
    let q = null; try { q = t && JSON.parse(t); } catch (e) {}
    if (!q || !q.rooms) { const n = await net.catch(() => ({ rooms: {} })); if (!st.idx) st.idx = n; return; }
    const setV = x => { if (x.view) { if (POST) POST.keep = x.view; else VIEW = x.view; } };
    st.idx = q; if (q.view) { VIEW = q.view; if (POST) POST.keep = q.view; } viewLoaded = Promise.resolve();
    net.then(async n => {
        if (st.idx !== q && st.idx !== n) return;   // 그 사이 저장함 → 저장한 것이 최신
        const same = idxSig(q) === idxSig(n); st.idx = n; setV(n);
        if (same || !POST || !root || !root.isConnected || st.editing || st.styling || LOCALV || document.querySelector('.cv-vw') || !getSelection().isCollapsed) return;
        const y = window.scrollY; await renderPost(); window.scrollTo(0, y);
    }).catch(() => {});
}
export function warm() { idxNet().catch(() => {}); }   // 글로 바로 들어올 때 미리 받기 (script.js start)
function loadView() {
    if (!viewLoaded) viewLoaded = (async () => { try { const idx = await idxNet(); if (SRC) LV = idx; else if (!st.idx) st.idx = idx; if (idx && idx.view) { VIEW = idx.view; if (POST) POST.keep = idx.view; } } catch (e) {} })();   // 글로 바로 들어와도 메뉴 보기 설정이 기본 (예전엔 이 기기에 남은 것만 씀)
    return viewLoaded;
}
/* 보기 설정 자리 (색인 index.json): A = view (예전 그대로) · B = viewM.b (아직 없으면 A 것) · 클린룸 노트 = viewM['lab-a'] · viewM['lab-b'] (카테고리 전체 · 모드마다 · 없으면 노트 기본 NDEF)
   올린 프사 목록(imgs)은 view 것 하나로 같이 */
const NDEF = { sq: 0, fs: 14, lh: 1.6, ls: -.02, gn: 0, gp: 1.05, sx: 12, ds: 'plain', ff: 'sans', ta: 'left' };
const isLabK = k => /^lab-/.test(k || '');
const vRead = (idx, k) => { const o = idx || {}; if (!k) return o.view; const v = Object.assign({}, (o.viewM && o.viewM[k]) || (isLabK(k) ? {} : o.view) || {}); if (o.view && o.view.imgs) v.imgs = o.view.imgs; return v; };
const vWrite = (cur, k, v) => { if (!k) { cur.view = v; return cur; } const x = JSON.parse(JSON.stringify(v)), im = x.imgs; delete x.imgs; cur.viewM = Object.assign({}, cur.viewM || {}, { [k]: x }); if (im) cur.view = Object.assign({}, cur.view || {}, { imgs: im }); return cur; };
let VK = '';   // 지금 열린 보기 설정 화면(#view)이 고치는 자리
let NOTEV = false;   // 노트 보기 설정 창이 열려 있음
// 클린룸 노트 보기 설정: 노트 전부 한꺼번에 (lab.js 조절 아이콘 · 노트 글 화면의 같은 아이콘) · k = 'lab-a' | 'lab-b'
export async function noteView(k, name, tag) {
    await loadView();
    const was = VIEW, back = () => { NOTEV = false; LOCALV = false; VIEW = was; };
    NOTEV = true; LOCALV = true; VIEW = vRead(vIdx(), k); delete VIEW.imgs;
    viewSheet({ note: true, title: (name || '노트') + ' 보기 설정', sub: '노트 전부 같이 바뀌어요' + (tag ? ' · ' + tag + ' 모드에서만' : ''), reset: {}, cancel: back, done: async v => {
        back(); const x = JSON.parse(JSON.stringify(v)); delete x.imgs;
        await saveIdx(cur => vWrite(cur, k, x), '보기 설정: 노트', 1);
        if (POST && POST.post.vk === k && !st.editing && !st.styling) { const y = window.scrollY; await render(); window.scrollTo(0, y); }
    } });
}
// 다른 화면(러브로그 글 '읽기')에서 같은 보기 설정 카드 쓰기: o = { title, sub, def: 그 화면 기본값, v: 지금 바꾼 것, done(기본과 다른 칸만), tabs: [[값, 글자, 켜짐]] · tab(값, 지금까지 바꾼 것) = 위 단추로 다른 자리 (이 글만 ↔ 기본) } · 저장 · 입히기는 부른 쪽에서 (색인 · 저장소 안 씀)
export function readView(o) {
    const was = VIEW, back = () => { NOTEV = false; LOCALV = false; VIEW = was; };
    NOTEV = true; LOCALV = true; VIEW = Object.assign({}, o.def, o.v);
    const diff = v => { const d = {}; ['fs', 'ff', 'ta', 'nc', 'lh', 'ls', 'gn', 'gp', 'sx'].forEach(k => { const a = v[k] == null ? o.def[k] : v[k]; if (String(a == null ? '' : a) !== String(o.def[k] == null ? '' : o.def[k])) d[k] = a; }); return d; };
    viewSheet({ note: true, title: o.title, sub: o.sub, reset: o.def, cancel: back, tabs: o.tabs, tab: k => { const d = diff(VIEW); back(); o.tab(k, d); }, done: v => { back(); return o.done(diff(v)); } });
}
function postBase(post) {
    const v = JSON.parse(JSON.stringify((post && post.vk && vRead(vIdx(), post.vk)) || (POST ? POST.keep : VIEW))), c = (post && post.chars) || {};
    [['민트', 'm'], ['핑크', 'p']].forEach(([lab, w]) => {
        const x = c[lab]; if (!x) return;
        if (x.name) { v.ch = Object.assign({}, v.ch || {}); v.ch[w] = Object.assign({}, v.ch[w] || {}, { name: x.name }); }
        if (x.img) { const pre = v.pre || VDEF.pre; v.av = Object.assign({}, v.av || {}); v.av[pre] = Object.assign({}, v.av[pre] || {}, { [w]: x.img }); }
    });
    return v;
}
function viewMerge(base, over) {
    const v = Object.assign({}, base, over || {});
    ['ch', 'av'].forEach(k => { if (over && over[k] && base[k]) { v[k] = Object.assign({}, base[k]); Object.keys(over[k]).forEach(w => { v[k][w] = Object.assign({}, base[k][w] || {}, over[k][w]); }); } });
    return v;
}
export async function postRender(box, text, post, opt, marks) {
    await loadView();
    const keep = POST ? POST.keep : VIEW; VIEW = viewMerge(postBase(post), post && post.view);
    const chars = (post && post.chars) || {}, labs = Object.keys(chars).filter(k => !/^(민트|핑크|모브)$/.test(k) && /^[^\s:：\[\]*#>@]{1,12}$/.test(k));
    PM = { me: ((opt && opt.me) || []).map(x => String(x).replace(/\s/g, '')), chars, blocks: [], depth: 0,
        re: labs.length ? new RegExp('^(\\s*(' + labs.map(x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')\\s*[:：]\\s*)') : null };
    try {
        const html = fmt(text, marks);
        box.innerHTML = `<div class="cv cv-post"><div class="cv-day cv-pday" open><div class="cv-t" data-tid="post" data-part="a"><div class="cv-x">${html || '<p class="tx-meta">본문이 비어 있어요.</p>'}</div></div></div></div>`;
        applyView(box.firstChild);
        if (POST) applyView();
        return { blocks: PM.blocks };
    } finally { if (!POST) { PM = null; VIEW = keep; } }   // 글 화면: 꾸미기 중 다시 그릴 때도 같은 모양
}
// 글마다 보기 설정 (팝업 카드 그대로) → onSave(diff: 모든 글 기본과 다른 것만)
export async function postViewSheet(post, onSave) {
    await loadView();
    const G = POST ? POST.keep : VIEW, base = postBase(post), was = VIEW;
    VIEW = viewMerge(base, post.view);
    LOCALV = true;
    viewSheet({ title: '이 글 보기 설정', sub: '이 글만 · 다른 글은 메뉴의 보기 설정 그대로', reset: base, cancel: () => { LOCALV = false; const im = VIEW.imgs; VIEW = Object.assign({}, was); if (im) VIEW.imgs = im; }, done: async v => {
        LOCALV = false;
        const imgs = JSON.stringify(v.imgs || []) !== JSON.stringify(G.imgs || []);
        VIEW = Object.assign({}, G); if (v.imgs) VIEW.imgs = v.imgs;
        const diff = {}; Object.keys(v).forEach(k => { if (k !== 'imgs' && k !== 'set' && JSON.stringify(v[k]) !== JSON.stringify(base[k])) diff[k] = v[k]; });
        if (imgs && window.ghdb && window.ghdb.hasToken()) { const im = VIEW.imgs; await saveIdx(cur => { cur.view = Object.assign({}, cur.view || {}, { imgs: im }); return cur; }, '보기 설정: 사진', 1).catch(() => {}); }
        if (JSON.stringify(diff) !== JSON.stringify(post.view || {})) { await onSave(diff); post.view = Object.keys(diff).length ? diff : undefined; }
        if (POST && POST.post.id === post.id) { POST.post.view = post.view; const y = window.scrollY; await render(); window.scrollTo(0, y); }
    } });
}
let LOCALV = false;   // 글 하나 보기 설정 중 (색인 view 에는 사진 목록만)
// 대사 줄 → 말풍선 틀 (말풍선 모드일 때만) · same: 바로 앞 줄도 같은 사람 대사면 프사 · 이름 생략
function bubWrap(line, k, same, pb) {
    const av = same ? '' : `<i class="av"><img class="am" src="${esc(imgSrc(avOf('m')))}" alt="" loading="lazy"><img class="ap" src="${esc(imgSrc(avOf('p')))}" alt="" loading="lazy"></i><span class="nm"><span class="nm-m">${esc(chOf('m').name)}</span><span class="nm-p">${esc(chOf('p').name)}</span></span>`;
    return `<div class="cv-bb${k ? ' w-' + k : ''}${same ? ' same' : ''}${pb || ''}">${av}${line}</div>`;
}
// 말풍선 색 → 글자 색 (옅은 색이면 같은 계열 진한 색 · 진하면 흰색)
function inkOn(hex) {
    const m = /^#?([0-9a-f]{6})$/i.exec(hex || ''); if (!m) return '#fff';
    const n = parseInt(m[1], 16), r = (n >> 16 & 255) / 255, g = (n >> 8 & 255) / 255, b = (n & 255) / 255;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
    let h = 0; if (d) h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    h = Math.round(h * 60 + 360) % 360;
    const sat = d ? d / (1 - Math.abs(2 * l - 1)) : 0, lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    return lum > 0.6 ? `hsl(${h}, ${Math.round(Math.min(1, Math.max(.35, sat)) * 55)}%, 30%)` : '#fff';
}
function applyView(el) {
    el = el || root; if (!el) return;
    if (el === root && !POST && vIdx() && vIdx().view && !applyView.mine) VIEW = vIdx().view;
    const set = (v, x) => x == null ? el.style.removeProperty(v) : el.style.setProperty(v, x);
    set('--cv-fs', VIEW.fs != null ? VIEW.fs + 'px' : null); set('--cv-lh', VIEW.lh != null ? String(VIEW.lh) : null);
    set('--cv-ls', VIEW.ls ? VIEW.ls + 'em' : null); ['g1', 'gn', 'gd', 'gp', 'g2', 'gm'].forEach(k => set('--cv-' + k, VIEW[k] != null ? VIEW[k] + 'em' : null)); el.classList.toggle('cv-vgp', VIEW.gp != null);
    set('--cv-bw', VIEW.bw != null ? VIEW.bw + '%' : null); ['sg', 'ig', 'mg'].forEach(k => set('--cv-' + k, VIEW[k] != null ? VIEW[k] + 'px' : null));   // 말풍선 너비 · 상태창/마크다운 위아래 여백
    set('--cv-sx', VIEW.sx != null ? VIEW.sx + 'px' : null); const art = el === root && el.closest('.article'); if (art) art.style.setProperty('--cv-sx', vOf('sx') != null ? vOf('sx') + 'px' : '0px');   // 노트 양옆 여백 (제목 줄도 같이)
    set('--cv-nc', VIEW.nc || null); set('--cv-imc', VIEW.imc || null); set('--cv-imt', VIEW.imc ? inkOn(VIEW.imc) : null);
    ['m', 'p'].forEach(w => { const c = chOf(w); set(`--cv-${w}-nc`, c.nc); set(`--cv-${w}-bt`, c.bt); set(`--cv-${w}-bb`, c.bb); });
    ['plain', 'color', 'b1', 'b2'].forEach(d => el.classList.toggle('cv-vd-' + d, vOf('ds') === d));
    el.classList.toggle('cv-mb-off', vOf('mb') === 'off'); el.classList.toggle('cv-ti-tap', vOf('ti') === 'tap');   // 내 입력 회색 배경 · 턴 정보(이름 · 시간 · 턴수 · 버튼)는 눌러야
    el.classList.toggle('cv-vn-i', !!VIEW.ni); el.classList.toggle('cv-vs-i', !!vOf('sq')); const ff = FONTS[vOf('ff')] ? vOf('ff') : 'sans'; if (ff !== 'sans') fontLoad(ff); set('--cv-ff', FONTS[ff][1] || null); el.classList.toggle('cv-vff', ff !== 'sans'); el.classList.toggle('cv-vt-j', vOf('ta') === 'justify');
    if (el === root && main) foldQ();
}
const VSAMPLE_Q = '[김민정: 내 메시지1\n내 메시지2]\n\n*나레이션*\n\n"내 대사"';   // 예시글: 실제 글 순서 (내 인풋 → 하시온) · 줄 종류 이름 그대로
const VSAMPLE = '*나레이션*\n[하시온: 메시지]\n*나레이션*\n*나레이션*\n"대사1"\n"대사2"\n*나레이션 \'속마음\' 나레이션*';
const vprevNote = () => { const pm = PM; PM = PM || { me: [], chars: {}, blocks: [], depth: 0, re: null }; try { return `<div class="cv-t"><div class="cv-x">${fmt('**소제목**\n- ==칠한 글==\n- 목록 한 줄\n\n**목표**: 문단이 바뀌면 이만큼 띄어요. 글이 길어서 다음 줄로 넘어가면 행간이 보여요.\n이어 쓴 줄')}</div></div>`; } finally { PM = pm; } };
const vprevIn = () => { const pm = PM; PM = null; try { return `<div class="cv-t me" style="--hm:'21:04'"><div class="cv-x">${fmt(VSAMPLE_Q)}</div></div><div class="cv-t" style="--hm:'21:05'"><div class="cv-x">${fmt(VSAMPLE)}</div></div>`; } finally { PM = pm; } };   // 글 화면 중이어도 미리보기는 기본 규칙 (말풍선 보이게)
// 저장한 보기 설정: 색인 viewSets [{id, name, v, at}] · v = 그때 VIEW (올린 사진 목록 · 고른 세트 표시는 빼고)
const vSets = () => (vIdx() && vIdx().viewSets) || [];
const vSnap = () => { const v = JSON.parse(JSON.stringify(VIEW)); delete v.imgs; delete v.set; return v; };
async function setAct(act, id, redraw) {
    if (!window.ghdb || !window.ghdb.hasToken()) return note('이 기기에 GitHub 토큰이 없어요');
    if (SRC) await loadView(); else if (!st.idx) st.idx = await (await R()).readJSON(IDX, { rooms: {} }).catch(() => ({ rooms: {} }));
    const x = vSets().find(s => s.id === id), at = new Date().toISOString();
    if (act === 'use' && x) { VIEW = Object.assign({}, x.v, { imgs: VIEW.imgs, set: x.id }); if (!VIEW.imgs) delete VIEW.imgs; redraw(); return note(`'${x.name}' 불러왔어요 · 저장 눌러야 반영`); }
    let msg = '', fn = null;
    if (act === 'add') {
        const r = await ask({ title: '지금 설정 저장', fields: [{ label: '이름', value: '설정 ' + (vSets().length + 1), ph: '예: 말풍선 · 명조' }], ok: '저장' }); if (!r || !r[0].trim()) return;
        const n = { id: 's' + Date.now().toString(36), name: r[0].trim().slice(0, 30), v: vSnap(), at };
        fn = list => list.concat(n); msg = '저장'; VIEW = Object.assign({}, VIEW, { set: n.id });
    } else if (!x) return;
    else if (act === 'over') { if (!await ask(`'${x.name}'을 지금 설정으로 덮어쓸까요?`)) return; const v = vSnap(); fn = list => list.map(s => s.id === id ? Object.assign({}, s, { v, at }) : s); msg = '덮어씀'; VIEW = Object.assign({}, VIEW, { set: id }); }
    else if (act === 'ren') { const r = await ask({ title: '이름 바꾸기', fields: [{ label: '이름', value: x.name }], ok: '저장' }); if (!r || !r[0].trim()) return; const nm = r[0].trim().slice(0, 30); fn = list => list.map(s => s.id === id ? Object.assign({}, s, { name: nm }) : s); msg = '이름 바꿈'; }
    else if (act === 'del') { if (!await ask(`저장한 설정 '${x.name}'을 지울까요? (지금 보이는 모양은 그대로)`)) return; fn = list => list.filter(s => s.id !== id); msg = '지움'; if (VIEW.set === id) { VIEW = Object.assign({}, VIEW); delete VIEW.set; } }
    applyView.mine = true;
    await quick(null, async () => { await saveIdx(cur => { cur.viewSets = fn(cur.viewSets || []); return cur; }, '케덕 백업: 보기 설정 ' + msg, 1); redraw(); note('설정 ' + msg + '했어요'); });
}
function isDark() { return document.documentElement.getAttribute('data-theme') === 'dark'; }
const FONT_OPTS = Object.entries(FONTS).map(([k, x]) => [k, x[0]]);
const vsRows = seg => seg('ti', '턴 정보', [['tap', '두 번 누르면'], ['on', '늘 보기']]);   // 보기 설정: 이 사이트만 있는 줄
// 내 인풋: 회색 배경 켜기 · 끄기 (끄면 위아래 간격은 줄 종류 간격 그대로 자동 · caveduck.css '내 인풋 회색 배경 끔')
const inRows = (seg, rng) => seg('mb', '회색 배경', [['on', '켜기'], ['off', '끄기']]) + (vOf('mb') === 'off' ? '<p class="cv-hint" style="margin:2px 2px 0;font-size:10.5px">끄면 내 첫 줄 · 마지막 줄과 앞뒤 본문 사이도 아래 간격(나레↔대사 …) 그대로</p>' : rng('ig', '위아래 여백', 0, 48, 1));
function viewSheet(o = {}) {
    document.querySelectorAll('.cv-vw').forEach(x => x.remove());
    let before = JSON.stringify(VIEW);
    const w = document.createElement('div'); w.className = 'cv-vw' + (isDark() ? ' dark' : '') + (o.page ? ' page' : '');
    const num = (k, v) => { const sp = { fs: .5, lh: .05, ls: .01, bw: 1, sg: 1, ig: 1, mg: 1, sx: 1 }[k] || .05; return (+v).toFixed(sp < 1 ? (sp < .1 ? 2 : 1) : 0) + (k === 'bw' ? '%' : /^(fs|sg|ig|mg|sx)$/.test(k) ? 'px' : k === 'lh' ? '' : 'em'); };
    const rng = (k, lbl, min, max, step) => `<label class="cv-vr"><span>${lbl}</span><input type="range" data-k="${k}" min="${min}" max="${max}" step="${step}" value="${vOf(k)}"><em data-o="${k}">${num(k, vOf(k))}</em></label>`;
    const seg = (k, lbl, opts) => `<div class="cv-vr"><span>${lbl}</span><div class="cv-vseg">${opts.map(([v, t]) => `<button type="button" data-k="${k}" data-v="${v}"${String(vOf(k)) === String(v) ? ' class="on"' : ''}>${t}</button>`).join('')}</div></div>`;
    const sw = (k, lbl, list) => `<div class="cv-vr"><span>${lbl}</span><div class="cv-vsw"><button type="button" class="cv-csw none${!VIEW[k] ? ' on' : ''}" data-k="${k}" data-v="" aria-label="기본"></button>${list.map(c => `<button type="button" class="cv-csw${String(VIEW[k] || '').toLowerCase() === c.toLowerCase() ? ' on' : ''}" data-k="${k}" data-v="${c}" style="background:${c}"></button>`).join('')}<label class="cv-csw add"><input type="color" data-k="${k}" value="${/^#[0-9a-f]{6}$/i.test(VIEW[k] || '') ? VIEW[k] : '#6b6b70'}"></label></div></div>`;
    const col = (who, f, lbl) => `<label class="cv-vcol" title="${lbl}"><input type="color" data-ch="${who}" data-f="${f}" value="${chOf(who)[f]}"><i style="background:${chOf(who)[f]}"></i><small>${lbl}</small></label>`;
    const chRow = (who, lbl) => { const c = chOf(who); return `<div class="cv-vch"><button type="button" class="cv-vav" data-pick="${who}" aria-label="${lbl} 프사 고르기"><img src="${esc(imgSrc(avOf(who)))}" alt=""></button>
        <div class="cv-vchb"><div class="cv-vchn"><em>${lbl}</em><input type="text" data-ch="${who}" data-f="name" value="${esc(c.name)}" maxlength="20"></div>
        <div class="cv-vcols">${col(who, 'nc', '소설 색')}${col(who, 'bt', '말풍선 글자')}${col(who, 'bb', '말풍선 배경')}</div></div></div>`; };
    const draw = () => {
        const y = (w.querySelector('.cv-vbody') || {}).scrollTop || 0;
        w.innerHTML = `<div class="cv-vwh"><b>${esc(o.title || '보기 설정')}</b><span>${esc(o.sub || '원본은 그대로 · 보이는 모양만 · 저장 눌러야 반영')}</span></div>
            ${o.tabs ? `<div class="cv-vseg" style="margin:0 0 10px">${o.tabs.map(([v, t, on]) => `<button type="button" data-tab="${v}"${on ? ' class="on"' : ''}>${t}</button>`).join('')}</div>` : ''}
            <div class="cv-vprev cv${o.note ? ' cv-post' : ''}">${o.note ? vprevNote() : vprevIn()}</div>
            <div class="cv-vbody">${o.note ? `
                <h4>글자</h4>
                ${rng('fs', '크기', 11, 21, 0.5)}
                ${seg('ff', '글꼴', FONT_OPTS)}
                ${seg('ta', '정렬', [['left', '왼쪽'], ['justify', '양쪽']])}
                ${sw('nc', '색', VNC)}
                <h4>간격</h4>
                ${rng('lh', '행간', 1.2, 2.4, 0.05)}
                ${rng('ls', '자간', -0.08, 0.12, 0.01)}
                ${rng('gn', '줄 사이', 0, 1.5, 0.05)}
                ${rng('gp', '문단 사이', 0, 3, 0.05)}
                ${rng('sx', '양옆 여백', 0, 36, 1)}
                <p class="cv-hint" style="margin:2px 2px 0;font-size:10.5px">제목은 글자 크기를 따라 같이 커져요 · 문단 사이 = 빈 줄이 있던 곳</p>` : `
                <h4>대사</h4>
                ${seg('ds', '모양', [['bold', '굵게'], ['plain', '보통'], ['color', '소설 색'], ['b1', '말풍선1'], ['b2', '말풍선2']])}
                ${rng('bw', '말풍선 너비', 60, 100, 1)}
                ${vsRows(seg)}
                ${sw('imc', '내 메시지', ['#007aff', '#34c759', '#ffd3df', '#ffe1cc', '#fff1b8', '#d3f1e3', '#d6e8ff', '#e5dcff'])}
                <h4>내 인풋</h4>
                ${inRows(seg, rng)}
                <h4>캐릭터 <small>답은 민트 · 내 말은 핑크 (민트:/핑크: 줄은 그대로)</small></h4>
                ${seg('pre', '프사', PRES)}
                ${chRow('m', '민트')}${chRow('p', '핑크')}
                <h4>글자</h4>
                ${rng('fs', '크기', 12, 21, 0.5)}
                ${seg('ff', '글꼴', FONT_OPTS)}
                ${seg('ta', '정렬', [['left', '왼쪽'], ['justify', '양쪽']])}
                ${rng('lh', '행간', 1.2, 2.4, 0.05)}
                ${rng('ls', '자간', -0.08, 0.12, 0.01)}
                <h4>나레이션</h4>
                ${sw('nc', '색', VNC)}
                ${seg('ni', '기울임', [[0, '안 함'], [1, '기울임']])}
                <h4>'작은따옴표'</h4>
                ${seg('sq', '기울임', [[1, '켜기'], [0, '끄기']])}
                <h4>간격</h4>
                ${rng('gn', '나레↔나레', 0, 2.5, 0.05)}
                ${rng('gd', '대사↔대사', 0, 2.5, 0.05)}
                ${rng('g2', '나레↔대사', 0, 2.5, 0.05)}
                ${rng('gm', '메시지↔나레', 0, 2.5, 0.05)}
                ${rng('gp', '문단 사이', 0, 3, 0.05)}
                ${rng('sg', '상태창 위아래', 0, 48, 1)}
                ${rng('mg', '마크다운 위아래', 0, 48, 1)}
                <p class="cv-hint" style="margin:2px 2px 0;font-size:10.5px">행간 = 한 줄 안에서 넘어간 줄 사이 · 문단 사이 = 원문에 빈 줄이 있던 곳</p>
                <h4>저장한 설정 <small>서버에 저장 · 어느 기기에서나 같이</small></h4>
                <div class="cv-vsets">${vSets().map(x => `<div class="cv-vset${x.id === VIEW.set ? ' on' : ''}"><button type="button" data-set="use" data-id="${esc(x.id)}">${esc(x.name)}</button><button type="button" data-set="over" data-id="${esc(x.id)}">덮어쓰기</button><button type="button" data-set="ren" data-id="${esc(x.id)}" aria-label="이름 바꾸기">✎</button><button type="button" data-set="del" data-id="${esc(x.id)}" aria-label="지우기">✕</button></div>`).join('')}
                    <button type="button" class="cv-vsadd" data-set="add">＋ 지금 설정 저장</button></div>`}
            </div>
            <div class="cv-csb"><button type="button" class="cancel">취소</button><button type="button" class="reset">기본으로</button><button type="button" class="ok">저장</button></div>`;
        applyView(w.querySelector('.cv-vprev'));
        w.querySelector('.cv-vbody').scrollTop = y;
    };
    const prev = () => applyView(w.querySelector('.cv-vprev'));
    const put = (k, v) => { VIEW = Object.assign({}, VIEW, { [k]: v }); if (v === '' || v == null) delete VIEW[k]; prev(); };
    const putCh = (who, f, v) => { const ch = Object.assign({}, VIEW.ch || {}); ch[who] = Object.assign({}, ch[who] || {}, { [f]: v }); VIEW = Object.assign({}, VIEW, { ch }); prev(); };
    const undo = () => { const im = VIEW.imgs; VIEW = JSON.parse(before); if (im) VIEW.imgs = im; else delete VIEW.imgs; };   // 올린 사진 목록은 남김
    const shut = () => { if (o.page) return; w.classList.add('out'); setTimeout(() => w.remove(), 170); document.removeEventListener('pointerdown', away, true); };
    const close = async (save, btn) => {
        if (document.querySelector('.cv-crop, .cv-ipk')) return;
        if (!save) { undo(); if (o.page) return draw(); shut(); return o.cancel && o.cancel(); }
        if (o.done) { shut(); const v = VIEW; return work(btn || null, '저장 중…', () => o.done(v)); }
        if (JSON.stringify(VIEW) === before) { shut(); return note('바뀐 게 없어요'); }
        const ov = JSON.parse(before || '{}'); before = JSON.stringify(VIEW); shut();
        applyView.mine = true; applyView();
        if (!VK) try { localStorage.setItem('cvd_view', JSON.stringify(VIEW)); } catch (e) {}
        await quick(o.page ? btn : null, async () => {
            if (st.room && st.data && ['ds', 'ch', 'av', 'pre'].some(k => JSON.stringify(ov[k]) !== JSON.stringify(VIEW[k]))) { const y = window.scrollY; await render(); window.scrollTo(0, y); }   // 말풍선 · 프사 · 이름은 다시 그림
            if (window.ghdb && window.ghdb.hasToken()) { const v = VIEW, k = ONLY === 'view' ? VK : ''; await saveIdx(cur => vWrite(cur, k, v), '케덕 백업: 보기 설정', 1).catch(() => {}); }
            note('보기 설정 저장했어요');
        });
    };
    const away = e => { if (!w.contains(e.target) && !e.target.closest('.cv-crop, .cv-ipk, .cv-ask')) close(false); };
    w.addEventListener('click', e => {
        const tb = e.target.closest('[data-tab]'); if (tb) { if (tb.classList.contains('on')) return; document.removeEventListener('pointerdown', away, true); w.remove(); return o.tab(tb.dataset.tab); }
        const sb = e.target.closest('[data-set]'); if (sb) return setAct(sb.dataset.set, sb.dataset.id, draw);
        const pk = e.target.closest('[data-pick]'); if (pk) return imgPicker(pk.dataset.pick, vOf('pre'), src => { const av = Object.assign({}, VIEW.av || {}); av[vOf('pre')] = Object.assign({}, av[vOf('pre')] || {}, { [pk.dataset.pick]: src }); put('av', av); draw(); });
        const b = e.target.closest('button[data-k]');
        if (b) { const k = b.dataset.k, v = b.dataset.v; put(k, k === 'ni' || k === 'sq' ? +v : v); return draw(); }
        const cb = e.target.closest('.cancel, .ok'); if (cb) return close(cb.classList.contains('ok'), cb);
        if (e.target.closest('.reset')) {   // 글 하나: 모든 글 기본으로 · 아니면 기본값 (캐릭터 · 프사 · 올린 사진은 남김)
            const keep = o.reset ? JSON.parse(JSON.stringify(o.reset)) : { ch: VIEW.ch, av: VIEW.av };
            keep.imgs = VIEW.imgs; VIEW = {}; Object.keys(keep).forEach(k => { if (keep[k]) VIEW[k] = keep[k]; }); return draw();
        }
    });
    w.addEventListener('input', e => {
        const t = e.target;
        if (t.dataset.ch) { putCh(t.dataset.ch, t.dataset.f, t.value); if (t.type === 'color') { const i = t.parentNode.querySelector('i'); if (i) i.style.background = t.value; } else if (bubMode()) { w.querySelector('.cv-vprev').innerHTML = vprevIn(); } return; }
        const k = t.dataset.k; if (!k) return;
        if (t.type === 'color') return put(k, t.value);
        put(k, +t.value);
        const o = w.querySelector(`[data-o="${k}"]`); if (o) o.textContent = num(k, t.value);
    });
    w.addEventListener('change', e => { if (e.target.type === 'color' && e.target.dataset.k) draw(); });
    draw(); (o.page || document.body).appendChild(w);
    if (!o.page) setTimeout(() => document.addEventListener('pointerdown', away, true), 0);
}
// 프사 고르기: 에디터 기본 사진 + 내가 올린 사진 (＋ 올리기 → 1:1 자르기)
function imgPicker(who, pre, done) {
    document.querySelectorAll('.cv-ipk').forEach(x => x.remove());
    const dark = isDark();
    const p = document.createElement('div'); p.className = 'cv-ipk' + (dark ? ' dark' : '');
    const cur = avOf(who, pre), name = chOf(who).name, preName = (PRES.find(x => x[0] === pre) || [, ''])[1];
    const draw = () => {
        const list = [IBB.m, IBB.p].concat(VIEW.imgs || []);
        p.innerHTML = `<div class="cv-ipkc"><b>${esc(name)} 프사 · ${esc(preName)}</b>
            <div class="cv-ipkg"><label class="cv-ipkt add"><input type="file" accept="image/*"><span>＋<small>올리기</small></span></label>
            ${list.map(src => `<div class="cv-ipkt${src === cur ? ' on' : ''}"><button type="button" data-src="${esc(src)}"><img src="${esc(imgSrc(src))}" alt="" loading="lazy"></button>${(VIEW.imgs || []).includes(src) ? `<button type="button" class="x" data-del="${esc(src)}" aria-label="사진 지우기">✕</button>` : ''}</div>`).join('')}</div>
            <div class="cv-csb"><button type="button" class="cancel">닫기</button></div></div>`;
    };
    const shut = () => { p.classList.add('out'); setTimeout(() => p.remove(), 170); };
    p.addEventListener('click', async e => {
        if (e.target === p || e.target.closest('.cancel')) return shut();
        const d = e.target.closest('[data-del]');
        if (d) {
            if (!await ask('이 사진을 지울까요? (이 사진을 쓰던 프사는 기본으로)')) return;
            const src = d.dataset.del;
            VIEW = Object.assign({}, VIEW, { imgs: (VIEW.imgs || []).filter(x => x !== src) });
            if (VIEW.av) { const av = JSON.parse(JSON.stringify(VIEW.av)); Object.values(av).forEach(o => Object.keys(o).forEach(k => { if (o[k] === src) delete o[k]; })); VIEW.av = av; }
            applyView.mine = true; draw();
            if (window.ghdb.hasToken() && !/^https?:/.test(src)) {   // 저장소에서도 파일 지우고 색인 view 도 바로 저장
                const v = VIEW, k = ONLY === 'view' ? VK : ''; if (!k) try { localStorage.setItem('cvd_view', JSON.stringify(v)); } catch (er) {}
                await work(null, '사진 지우는 중…', () => (async () => { const repo = await LR(); await repo.commit('케덕 백업: 프사 사진 지움', { [src]: null }, { [LIDX]: { fallback: { rooms: {} }, mutate: cur => { cur = cur || { rooms: {} }; if (LOCALV) { cur.view = Object.assign({}, cur.view || {}, { imgs: v.imgs }); return cur; } return vWrite(cur, k, v); } } }); })()).catch(() => note('저장소에서 못 지웠어요'));
                if (LOCALIMG[src]) { URL.revokeObjectURL(LOCALIMG[src]); delete LOCALIMG[src]; }
            }
            return;
        }
        const b = e.target.closest('[data-src]'); if (b) { shut(); return done(b.dataset.src); }
    });
    p.addEventListener('change', e => {
        const f = e.target.files && e.target.files[0]; if (!f) return; e.target.value = '';
        cropSquare(f, async blob => {
            if (!window.ghdb || !window.ghdb.hasToken()) return note('이 기기에 GitHub 토큰이 없어요');
            await work(null, '사진 올리는 중…', async () => {
                const path = 'data/caveduck/img/' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5) + '.jpg';
                LOCALIMG[path] = URL.createObjectURL(blob);
                const repo = await LR(), sha = await repo.putBlob(new Uint8Array(await blob.arrayBuffer()));
                await repo.commit('케덕 백업: 프사 사진 올림', { [path]: sha }, {});
                VIEW = Object.assign({}, VIEW, { imgs: (VIEW.imgs || []).concat(path) }); applyView.mine = true;
                shut(); done(path);
            });
        });
    });
    draw(); document.body.appendChild(p);
}
// 1:1 정사각형 자르기: 끌어서 옮기기 · 두 손가락 / 막대로 확대 축소 → 480px JPEG
function cropSquare(file, done) {
    const url = URL.createObjectURL(file), img = new Image();
    img.onerror = () => note('사진을 못 열었어요');
    img.onload = () => {
        const c = document.createElement('div'); c.className = 'cv-crop';
        c.innerHTML = `<div class="cv-cropb"><b>1:1 로 자르기</b><span>끌어서 옮기기 · 두 손가락으로 확대</span></div>
            <div class="cv-cropf"><img src="${url}" alt="" draggable="false"></div>
            <input type="range" class="cv-cropz" min="1" max="4" step="0.01" value="1">
            <div class="cv-csb"><button type="button" class="cancel">취소</button><button type="button" class="ok">자르기</button></div>`;
        document.body.appendChild(c);
        const fr = c.querySelector('.cv-cropf'), im = fr.querySelector('img'), zr = c.querySelector('.cv-cropz');
        const F = () => fr.clientWidth, base = () => F() / Math.min(img.naturalWidth, img.naturalHeight);
        let z = 1, x = 0, y = 0;   // x,y: 사진 왼쪽 위 (틀 기준 px)
        const fit = () => { const s = base() * z, w = img.naturalWidth * s, h = img.naturalHeight * s; x = Math.min(0, Math.max(F() - w, x)); y = Math.min(0, Math.max(F() - h, y)); im.style.width = w + 'px'; im.style.height = h + 'px'; im.style.transform = `translate(${x}px,${y}px)`; };
        const zoomTo = (nz, cx, cy) => { nz = Math.min(4, Math.max(1, nz)); const r = nz / z; x = cx - (cx - x) * r; y = cy - (cy - y) * r; z = nz; zr.value = z; fit(); };
        { const s = base(); x = (F() - img.naturalWidth * s) / 2; y = (F() - img.naturalHeight * s) / 2; fit(); }
        const pts = new Map(); let last = null;
        fr.addEventListener('pointerdown', e => { fr.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); last = null; e.preventDefault(); });
        fr.addEventListener('pointermove', e => {
            if (!pts.has(e.pointerId)) return;
            const old = pts.get(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]);
            if (pts.size === 1) { x += e.clientX - old[0]; y += e.clientY - old[1]; fit(); return; }
            const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), r = fr.getBoundingClientRect();
            if (last) zoomTo(z * d / last, (a[0] + b[0]) / 2 - r.left, (a[1] + b[1]) / 2 - r.top);
            last = d;
        });
        const up = e => { pts.delete(e.pointerId); last = null; };
        fr.addEventListener('pointerup', up); fr.addEventListener('pointercancel', up);
        fr.addEventListener('wheel', e => { e.preventDefault(); const r = fr.getBoundingClientRect(); zoomTo(z * (e.deltaY < 0 ? 1.08 : 1 / 1.08), e.clientX - r.left, e.clientY - r.top); }, { passive: false });
        zr.addEventListener('input', () => zoomTo(+zr.value, F() / 2, F() / 2));
        const end = () => { c.remove(); URL.revokeObjectURL(url); };
        c.querySelector('.cancel').onclick = end;
        c.querySelector('.ok').onclick = () => {
            const s = base() * z, N = 480, cv = document.createElement('canvas'); cv.width = cv.height = N;
            cv.getContext('2d').drawImage(img, -x / s, -y / s, F() / s, F() / s, 0, 0, N, N);
            cv.toBlob(b => { end(); if (b) done(b); else note('자르기가 안 됐어요'); }, 'image/jpeg', 0.88);
        };
    };
    img.src = url;
}
// 꾹 누르기 (0.45초) → 색 고르기 · 그때는 눌림(click) 안 함
// 스크롤 내리면 떠 있는 ✎ 가 스르르 숨고 올리면 다시 (고치는 중 · 드래그 바 떠 있을 땐 그대로) — 케덕 백업 · MAIN · 글 본문 같이 · 언제 숨을지는 공통 엔진 scroll-hide.js
let fabOn = false;
function fabScroll() {
    if (fabOn) return; fabOn = true;   // 한 번만 (화면을 다시 그려도 root 만 바뀜)
    document.addEventListener('sc-hide', e => { if (root && root.isConnected) root.classList.toggle('cv-sdown', e.detail.off && !(st.styling || st.editing || root.classList.contains('cv-popon'))); });
}
/* ---- 내 인풋 접기 (✎ 메뉴 '내 인풋 접기') ----
   내 인풋만 전부 한 줄로 · 답 · 상태창은 그대로 · 줄을 누르면 그 인풋만 펴짐 · 편 인풋을 누르면 다시 한 줄 · 타닥 = 턴 정보 그대로
   보던 자리 = 화면 맨 위쪽 칸(qAt) 기준으로 그대로 (qTo) · 접었다 바로 펴면 읽던 줄로 정확히 · 접어 둔 건 이 기기에 기억 · 고치기 · 꾸미기 중엔 다 펴짐 · 글 · 화 화면엔 없음 */
const QTOP = 70, FOPEN = new Set(); let QF = (() => { try { return localStorage.getItem('cvd_fold') === '1'; } catch (e) { return false; } })(), QY = null, qTap = {}, qT = 0;
const qLine = x => [...x.childNodes].map(n => n.nodeName === 'STYLE' || (n.querySelector && n.querySelector('style')) ? '' : n.textContent).join(' ').replace(/\s+/g, ' ').trim().slice(0, 160);
const qOn = () => QF && !POST && MODE !== 'ep';
function foldQ() {
    const heads = [...root.querySelectorAll('#cv-main .cv-t.me[data-tid]')]; heads.forEach(h => h.classList.toggle('qo', FOPEN.has(h.dataset.tid)));
    root.classList.toggle('cv-qf', qOn()); const b = root.querySelector('#cv-menu [data-mode="fold"]'); if (b) { b.style.display = heads.length && !POST && MODE !== 'ep' ? '' : 'none'; b.querySelector('b').textContent = QF ? '내 인풋 펴기' : '내 인풋 접기'; b.querySelector('span').textContent = QF ? '전부 원래대로' : '한 줄만 남기기 · 누르면 펴짐'; }
    if (qOn()) heads.forEach(h => { let l = h.querySelector(':scope > .cv-q1'); if (!l) { h.classList.add('qh'); l = document.createElement('div'); l.className = 'cv-q1'; h.appendChild(l); } l.textContent = qLine(h.querySelector('.cv-x')) || '…'; });
}
const qEl = (tid, part) => root.querySelector(`#cv-main .cv-t[data-tid="${CSS.escape(tid)}"]${part ? `[data-part="${part}"]` : ''}`);
function qAt() { const e = [...root.querySelectorAll('#cv-main .cv-t[data-tid]')].find(x => x.offsetHeight && x.getBoundingClientRect().bottom > QTOP); return e ? { tid: e.dataset.tid, part: e.dataset.part, top: e.getBoundingClientRect().top } : null; }
function qTo(k) {
    const e = k && qEl(k.tid, k.part); let top = k && k.top; if (!e) return;
    if (root.classList.contains('cv-qf') && e.matches('.qh:not(.qo)') && !st.editing && !st.styling) top = Math.max(top, QTOP);
    const d = e.getBoundingClientRect().top - top; if (Math.abs(d) > 1) window.scrollTo({ top: window.scrollY + d, behavior: 'instant' });
}
const qKeep = fn => { const k = qOn() ? qAt() : null; fn(); if (k) qTo(k); };
function qAll() {
    const k = qAt(), back = QY && Math.abs(QY.y - window.scrollY) < 3 ? QY.k : null;
    QF = !QF; FOPEN.clear(); try { localStorage.setItem('cvd_fold', QF ? '1' : '0'); } catch (e) {} foldQ();
    qTo(back || k); QY = { k, y: window.scrollY };
}
function qOne(tid, on) { const e = qEl(tid); if (!e) return; const k = { tid, part: e.dataset.part, top: e.getBoundingClientRect().top }; if (on) FOPEN.add(tid); else FOPEN.delete(tid); QY = null; foldQ(); qTo(k); }
function qInit() {
    root.addEventListener('click', e => {
        if (!qOn() || st.styling || st.editing || st.pick || st.msel || st.mvs) return;
        const t = e.target.closest('#cv-main .cv-t.qh'); if (!t || !e.target.closest('.cv-x, .cv-q1') || e.target.closest('button, a, input, textarea, summary, label, [data-h]')) return;
        clearTimeout(qT); const s = getSelection(), id = t.dataset.tid, now = Date.now(), two = qTap.id === id && now - qTap.at < 400; qTap = { id, at: now };
        if ((s && !s.isCollapsed) || two) return;   // 드래그 · 타닥(턴 정보)
        if (!FOPEN.has(id)) return qOne(id, true);
        qT = setTimeout(() => { if (getSelection().isCollapsed && root && root.isConnected && qOn()) qOne(id, false); }, 320);
    });
}
// 채팅방 카드 꾹: 끌면 차례 바꾸기 · 안 끌고 떼면 메뉴 (이름 · 옮기기 · 빼기) · 찾는 중이거나 카드가 하나면 메뉴만
function roomLift(b, y) {
    const all = [...b.parentElement.querySelectorAll('.cv-hroom')], menu = () => roomMenu(b.dataset.room);
    if (all.length < 2 || all.some(x => x.hidden)) return menu();
    lift(b, all, y, { tap: menu, done: saveOrd });
}
function roomPress() {
    root.addEventListener('touchmove', e => { if (lifting() && e.cancelable) e.preventDefault(); }, { passive: false });   // 끄는 동안 화면이 같이 안 밀리게
    let tm = null, x0 = 0, y0 = 0, fired = false;
    root.addEventListener('pointerdown', e => {
        const b = e.target.closest('.cv-hroom, .cv-room[data-g], .cv-tli'); if (!b) return;
        fired = false; x0 = e.clientX; y0 = e.clientY; clearTimeout(tm);
        tm = setTimeout(() => { fired = true; try { navigator.vibrate && navigator.vibrate(8); } catch (er) {} if (b.classList.contains('cv-tli')) tlOpen(b.dataset.v); else if (b.dataset.g) groupMenu(b.dataset.g); else roomLift(b, y0); }, 450);
    });
    const stop = () => clearTimeout(tm);
    root.addEventListener('pointermove', e => { if (Math.abs(e.clientX - x0) + Math.abs(e.clientY - y0) > 10) stop(); });
    root.addEventListener('pointerup', stop); root.addEventListener('pointercancel', stop);
    root.addEventListener('contextmenu', e => { if (e.target.closest('.cv-hroom, .cv-room[data-g], .cv-tli')) e.preventDefault(); });
    root.addEventListener('click', e => { if (fired && e.target.closest('.cv-hroom, .cv-room[data-g], .cv-tli')) { e.preventDefault(); e.stopImmediatePropagation(); fired = false; } }, true);
}
/* 채팅방째 옮기기 (드림홈): 방 자리(rooms[].g)만 바꿈 · 턴 파일 · 글은 그대로 · 새로 백업하는 턴도 옮긴 데로 (was = 전에 있던 자리 → 북마클릿이 예전 자리로 보내도 이 방으로) */
async function moveRoom(u, r) {
    const own = r.g || '', d = await MV.dest(ask, { title: `「${roomName(r)}」 어디로 옮길까요?`, msg: '채팅방째 옮겨요 · 하트 · 형광펜 · 고친 글도 같이 · 다음에 백업하는 턴도 거기로 가요', groups: groupsNow(), kinds: KINDS, cur: own, base: own ? BASEN() : '' }); if (!d) return;
    const g = d.id === '_' ? '' : d.id, key = g || '_', none = { rooms: {} };
    await work(null, '옮기는 중…', async () => {
        if (!hasW() && !await canW()) throw new Error(noTok());
        const unmv = o => { if (o && o.mv && o.mv[key]) { delete o.mv[key]; if (!Object.keys(o.mv).length) delete o.mv; } };   // 거기로 먼저 옮겨 둔 턴은 다시 한 덩어리로
        const j = { [IDX]: { fallback: none, mutate: cur => { cur = cur || { rooms: {} }; const x = (cur.rooms || {})[u]; if (x) { x.src = x.src || u; x.was = [...new Set([...(x.was || []), x.g || ''])].filter(y => y !== g); if (g) x.g = g; else delete x.g; unmv(x); } (cur.hl || []).forEach(h => { if (h && h.room === u && h.mg === key) delete h.mg; }); if (d.add.length) cur.groups = mergeG(cur.groups, d.add); return cur; } } };
        if (r.mv && r.mv[key]) j[roomPath(u)] = { fallback: null, mutate: cur => { cur = cur || { uuid: u }; unmv(cur); return cur; } };
        st.idx = (await (await R()).commit('케덕 채팅방 카테고리 바꿈', {}, j))[IDX];
        note(`「${roomName(r)}」 ${g ? gName(groupsNow(), g) : BASEN()}(으)로 옮겼어요`); await render(); gTell(); window.dispatchEvent(new Event('bang-cave'));
    });
}
async function roomMenu(u) {
    const r = ((st.idx && st.idx.rooms) || {})[u]; if (!r) return;
    const c = await ask({ title: roomName(r), choices: [['ren', '이름 바꾸기'], ...(HOST || SRC ? [] : [['mv', '카테고리 옮기기 (채팅방째)']]), ['hide', '목록에서 빼기']] });
    if (!c) return;
    if (c === 'mv') return moveRoom(u, r);
    const save = async fn => {   // 화면 먼저 바꾸고 저장은 뒤에서 (saveIdx → 유리 알약 '저장 중…') — 저장을 기다렸다 다시 읽으면 GitHub 이 잠깐 옛 목록을 줘서 새로고침해야 바뀐 것처럼 보였음
        try { await saveIdx(cur => { const x = (cur.rooms || {})[u]; if (x) fn(x); return cur; }, '케덕 방 목록'); }
        catch (er) { return note('저장 못 했어요: ' + (er.message || er)); }
        if (!st.room) render();
    };
    if (c === 'ren') {
        const v = await ask({ title: '채팅방 이름', fields: [{ value: r.memo || '', ph: r.char || '채팅방 이름' }], ok: '저장' });
        if (!v) return; const n = String(v[0] || '').trim().slice(0, 60);
        return save(x => { if (n) x.memo = n; else delete x.memo; });
    }
    if (c === 'hide') {
        if (!await ask({ title: '목록에서 뺄까요?', msg: '카드만 빠져요 · 턴 · 미분류함 · 카테고리 글은 그대로 · 이 방을 다시 보내면 돌아와요', ok: '빼기', danger: true })) return;
        { const r0 = await save(x => { x.hide = 1; }); pubKnown([]); return r0; }
    }
}
async function saveGroup(e, msg) {
    if (!hasW() && !await canW()) throw new Error(noTok());
    st.idx = (await (await R()).commit(msg, {}, { [IDX]: { fallback: { rooms: {} }, mutate(cur) { cur = cur || { rooms: {} }; cur.groups = mergeG(cur.groups, [e]); return cur; } } }))[IDX];
}
// 묶음(AU) 카드 꾹 → 이름 바꾸기 (카드 전부 같이 · 북마클릿 목록도 다음에 보낼 때 따라옴)
async function groupMenu(g) {
    const v = await ask({ title: HOST ? 'AU 이름' : '백업 카테고리 이름', fields: [{ value: gName(groupsNow(), g), ph: '이름', hint: '달 카드 · 메뉴 전부 같이 바뀌어요' }], ok: '저장' });
    const n = v && String(v[0] || '').trim().slice(0, 20); if (!n) return;
    try { const e = editG(groupsNow(), { id: g, name: n }); await saveIdx(cur => { cur.groups = mergeG(cur.groups, [e]); return cur; }, '케덕 AU 이름'); }
    catch (er) { return note('저장 못 했어요: ' + (er.message || er)); }
    if (!st.room) render(); gTell();
}
// 지운 묶음 되살리기 (토끼굴 = 케덕 백업 첫 화면 · 드림홈 = 큰 칸 화면 · 추가 · 이름 · 지우기는 카테고리 편집으로)
function gBox() {
    if (!HOST && G !== '@' && !bigG(G)) return '';
    const ps = Object.entries((st.idx && st.idx.rooms) || {}).flatMap(([u, r]) => partsOf(u, r)), off = groupsNow().filter(x => x.del && (HOST || (x.k || '') === (G === '@' ? '' : G)));
    return (!HOST ? '<button type="button" class="cv-box cv-vbtn" data-act="g-cats"><b>카테고리 편집</b><span>하위 추가 · 이름 · 순서 · 지우기</span><i>›</i></button>' : '')
        + (off.length ? `<section class="cv-box"><p class="cv-hint">지운 ${HOST ? 'AU' : '하위'} · 저장한 턴은 그대로 있어요</p>${off.map(x => `<button type="button" class="cv-vbtn cv-gback" data-act="g-back" data-v="${esc(x.id)}"><b>${esc(x.name)}</b><span>${tlNum(ps.filter(p => p.g === x.id).reduce((a, p) => a + p.count, 0))}턴</span><i>되살리기</i></button>`).join('')}</section>` : '');
}
async function groupBack(g) {
    const e = editG(groupsNow(), { id: g });
    await saveGroup(e, '케덕 AU 되살림');
    note(e.name + ' 되살렸어요'); if (!st.room) await render(); gTell();
}
function colInit() {
    let tm = null, x0 = 0, y0 = 0, fired = false;
    root.addEventListener('pointerdown', e => {
        const b = e.target.closest('[data-col]'); if (!b) return;
        fired = false; x0 = e.clientX; y0 = e.clientY; clearTimeout(tm);
        tm = setTimeout(() => { fired = true; try { navigator.vibrate && navigator.vibrate(8); } catch (er) {} colorSheet(b.dataset.col); }, 450);
    });
    const stop = () => clearTimeout(tm);
    root.addEventListener('pointermove', e => { if (Math.abs(e.clientX - x0) + Math.abs(e.clientY - y0) > 10) stop(); });
    root.addEventListener('pointerup', stop); root.addEventListener('pointercancel', stop);
    root.addEventListener('contextmenu', e => { if (e.target.closest('[data-col]')) e.preventDefault(); });
    root.addEventListener('click', e => { if (fired && e.target.closest('[data-col]')) { e.preventDefault(); e.stopImmediatePropagation(); fired = false; } }, true);
}
function eachLine(raw, fn) {   // 줄마다 (뒤에서부터 · 위치 안 꼬이게)
    const ls = []; let pos = 0;
    for (const line of raw.split('\n')) { ls.push([pos, pos + line.length]); pos += line.length + 1; }
    for (let j = ls.length - 1; j >= 0; j--) raw = fn(raw, ls[j][0], ls[j][1]);
    return raw;
}
// 마지막에 고른 서식만 남김 (겹겹이 안 쌓이게): 안쪽 같은 종류는 풀고, 바로 바깥 같은 종류는 새 것으로 바꿈 · 똑같은 걸 또 누르면 풂
function wrapOnce(raw, ls, x, y, w) {
    const span = w[0].startsWith('<span'), loop = (s, re) => { let o; do { o = s; s = s.replace(re, '$1'); } while (o !== s); return s; };
    let inner = raw.slice(x, y);
    if (span) inner = loop(inner, /<span\b[^>]*>((?:(?!<\/?span\b)[\s\S])*?)<\/span\s*>/gi);
    else if (w[0] === w[1]) { const ps = inner.split(w[0]); if (ps.length % 2) inner = ps.join(''); }
    else inner = loop(inner, /<i>((?:(?!<\/?i>)[\s\S])*?)<\/i>/gi);
    let X = x, Y = y, same = false, m, c;
    for (;;) {
        if (span) { m = /<span\b[^>]*>$/i.exec(raw.slice(ls, X)); c = /^<\/span\s*>/i.exec(raw.slice(Y)); if (!m || !c) break; if (m[0] === w[0]) same = true; X -= m[0].length; Y += c[0].length; }
        else { if (raw.slice(X - w[0].length, X) !== w[0] || raw.slice(Y, Y + w[1].length) !== w[1] || X - w[0].length < ls) break; same = true; X -= w[0].length; Y += w[1].length; }
    }
    return raw.slice(0, X) + (same ? inner : w[0] + inner + w[1]) + raw.slice(Y);
}
// 꾸미기 범위: 이 줄(보이는 글 · 큰따옴표 안) · 이 턴 대사 줄 전부
function lineEnd(raw, ls) { const e = raw.indexOf('\n', ls); return e < 0 ? raw.length : e; }
function lineSpan(raw, ls, le) {
    const p = lineParts(raw, ls, le); let x = p.i, y = p.e;
    if (y - x > 1 && QO.includes(raw[x]) && QC.includes(raw[y - 1])) { x++; y--; }
    return x < y ? [x, y] : null;
}
function talkSpans(raw) {
    const out = []; let pos = 0;
    for (const l of raw.split('\n')) {
        const x = lineSplit(l);
        if (l.trim() && (x.role || QO.includes(x.body[0]))) { const s = lineSpan(raw, pos, pos + l.length); if (s) out.push(s); }
        pos += l.length + 1;
    }
    return out;
}
function wrapSpans(raw, spans, w) {   // 뒤에서부터 (위치 안 꼬이게)
    for (const [x, y] of spans.slice().sort((a, b) => b[0] - a[0])) raw = wrapOnce(raw, raw.lastIndexOf('\n', x - 1) + 1, x, y, w);
    return raw;
}
// 지우개: 고른 곳(x~y)에 걸친 서식만 벗김 (기호 짝 단위 · 같은 줄의 다른 서식은 그대로)
function unwrapIn(raw, i, e, x, y) {
    const open = [], cut = [];
    for (const m of raw.slice(i, e).matchAll(MARKUP)) {
        const s = m[0].toLowerCase(), tag = (/^<\/?([a-z]+)/.exec(s) || [])[1], a = i + m.index, end = a + m[0].length, id = tag || s;
        let k = -1; if (!tag || s[1] === '/') for (k = open.length - 1; k >= 0 && open[k].id !== id; k--);
        if (k < 0) { if (!tag || s[1] !== '/') open.push({ id, a, end }); continue; }
        const o = open.splice(k, 1)[0]; if (o.end < y && a > x) cut.push([o.a, o.end], [a, end]);
    }
    cut.sort((p, q) => q[0] - p[0]).forEach(([a, b]) => { raw = raw.slice(0, a) + raw.slice(b); });
    return raw;
}
// 드래그한 범위에 서식 (줄마다 · 숨는 기호 밖으로 안 나감) — 꾸미기 · 드래그 팝업 같이 씀
function wrapSel(before, a, b, k, val) {
    const w = k === 'fg' ? [`<span style="color:${val}">`, '</span>'] : k === 'bg' ? [`<span style="background-color:${val};padding:0 2px;border-radius:2px">`, '</span>'] : WRAP[k];
    return eachLine(before, (raw, ls, le) => {
        const p = lineParts(raw, ls, le);
        let x = Math.max(a, p.i), y = Math.min(b, p.e);
        while (x < y && /\s/.test(raw[x])) x++;
        while (y > x && /\s/.test(raw[y - 1])) y--;
        if (x >= y) return raw;
        if (k === 'clear') return unwrapIn(raw, p.i, p.e, x, y);
        return wrapOnce(raw, ls, x, y, w);
    });
}
// 꾸미기 중 형광: 드래그한 글 / 이 줄 / 이 턴 대사 전부 (t…)
async function styleHl(k) {
    const c = k.endsWith('m') ? 'm' : 'p';
    let sels = [];
    if (st.sr) sels = [{ key: st.sr.key, a: st.sr.a, b: st.sr.b, vis: st.sr.vis }];
    else if (st.sl) {
        const { key } = st.sl, raw = rawKey(key);
        const sp = k[0] === 't' ? talkSpans(raw) : [lineSpan(raw, st.sl.ls, st.sl.le != null ? st.sl.le : lineEnd(raw, st.sl.ls))].filter(Boolean);
        sels = sp.map(([a, b]) => ({ key, a, b, vis: raw.slice(a, b).replace(MARKUP, '') }));
    }
    if (!sels.length) return note('글을 드래그하거나 줄을 먼저 눌러 주세요');
    await addHls(sels, c);
    if (st.sr) { st.sr = null; try { getSelection().removeAllRanges(); } catch (e) {} sbMode('none'); } else markLine();
    note((c === 'p' ? '핑크' : '민트') + ' 형광펜 · 첫 화면 형광펜 모음에 있어요');
}
function styleOp(k, val) {
    if (k === 'clipmem' || k === 'clipex') {   // 꾸미기 중 드래그한 글 → 모은 글 상자 (white)
        if (!st.sr || !st.sr.vis) return note('글을 먼저 드래그해 주세요');
        st.tsel = { key: st.sr.key, a: st.sr.a, b: st.sr.b, vis: st.sr.vis };
        return work(null, '상자에 넣는 중…', async () => { await addClip(k === 'clipex' ? 'ex' : 'mem'); st.sr = null; sbMode('none'); });
    }
    if (k === 'undo' || k === 'redo') {   // 되돌리기 · 다시하기 (앞으로)
        const from = k === 'undo' ? st.hist : st.fut, to = k === 'undo' ? st.fut : st.hist;
        const h = from.pop(); if (!h) return note(k === 'undo' ? '되돌릴 게 없어요' : '다시 할 게 없어요');
        const [key, prev] = h; to.push([key, rawKey(key)]);
        if (prev === origOf(key)) st.dirty.delete(key); else st.dirty.set(key, prev);
        const el = xEl(key); if (el) paint(el, fmt(prev));
        markLine(); return;
    }
    if (/^t?hl[mp]$/.test(k)) return work(null, '형광펜 칠하는 중…', () => styleHl(k));   // 민트 · 핑크 형광 (표시만 · 글은 그대로)
    const LW = /^([lt])(b|i|u|s|m|p)$/.exec(k);   // l = 이 줄 · t = 이 턴 대사 전부 → B I U S M P
    if (LW && st.sl) {
        const { key } = st.sl, raw = rawKey(key);
        const sp = LW[1] === 'l' ? [lineSpan(raw, st.sl.ls, st.sl.le != null ? st.sl.le : lineEnd(raw, st.sl.ls))].filter(Boolean) : talkSpans(raw);
        if (!sp.length) return note(LW[1] === 'l' ? '이 줄엔 글이 없어요' : '이 턴엔 대사 줄이 없어요');
        setRaw(key, wrapSpans(raw, sp, WRAP[LW[2]]));
        return markLine();
    }
    if (st.sr && (WRAP[k] || k === 'fg' || k === 'bg' || k === 'clear')) {
        const { key, a, b } = st.sr;
        setRaw(key, wrapSel(rawKey(key), a, b, k, val));
        st.sr = null; try { getSelection().removeAllRanges(); } catch (e) {}
        return sbMode('none');
    }
    if (st.sl) {
        const { key } = st.sl, raw = rawKey(key), ls = st.sl.ls;
        let le = st.sl.le != null ? st.sl.le : raw.indexOf('\n', ls); if (le < 0) le = raw.length;
        if (k === 'del' && st.sl.le != null) { let y = le; while (y < raw.length && raw[y] === ' ') y++; setRaw(key, raw.slice(0, ls) + raw.slice(y)); st.sl = null; markLine(); return sbMode('none'); }
        if (k === 'del') {
            const [x, y] = le < raw.length ? [ls, le + 1] : ls > 0 ? [ls - 1, le] : [ls, le];
            setRaw(key, raw.slice(0, x) + raw.slice(y)); st.sl = null; markLine(); return sbMode('none');
        }
        if (k === 'allmint' || k === 'allpink') {
            const rk = k === 'allmint' ? 'mint' : 'pink';
            setRaw(key, raw.split('\n').map(l => { const x = lineSplit(l); return l.trim() && (x.role || QO.includes(x.body[0])) ? setRole(l, rk, true) : l; }).join('\n'));
            return markLine();
        }
        if (['nar', 'mint', 'pink', 'mob', 'talk', 'msg', 'plain'].includes(k) && st.sl.le != null) {   // 나눠 보인 조각: 그 조각을 제 줄로 꺼내서 바꿈
            const pre = raw.slice(0, ls).replace(/[ \t]+$/, ''), post = raw.slice(le).replace(/^[ \t]+/, '');
            const nl = pre && !pre.endsWith('\n') ? '\n' : '';
            setRaw(key, pre + nl + roleLines(raw.slice(ls, le), k, key.split('|')[1]) + (post && !post.startsWith('\n') ? '\n' : '') + post);
            st.sl = { key, ls: pre.length + nl.length }; return markLine();   // 꺼낸 줄을 계속 고른 채로 (이어서 서식)
        }
        if (['nar', 'mint', 'pink', 'mob', 'talk', 'msg', 'plain'].includes(k)) { setRaw(key, raw.slice(0, ls) + roleLines(raw.slice(ls, le), k, key.split('|')[1]) + raw.slice(le)); return markLine(); }
    }
    note('글을 드래그하거나 줄을 먼저 눌러 주세요');
}
const BAR = { clip: !!HOST, mem: !!HOST };   // 이 사이트 툴바에 있는 것: 모은 글 상자 · 시온 기억 (bang 은 안 씀)
// 툴바(✎ · 메뉴 · 드래그 바 · 꾸미기 바)는 공통 조각 kit.js penHtml
const PEN = [['style', '꾸미기', '드래그 → 색·형광 · 줄 → 민트/핑크'], ['edit', '글 고치기', '키보드로 직접'], ['ep', '에피소드 만들기', '시작 턴 → 끝 턴'], ['fold', '내 인풋 접기', '한 줄만 남기기 · 누르면 펴짐'], ['view', '보기 설정', '글자 · 행간 · 대사 모양 · 미리보기']];
function sbInit() {
    const sb = root.querySelector('#cv-sb'); glassBar(sb); glassBar(root.querySelector('#cv-pop'));
    if (window.ResizeObserver) { const r0 = root; new ResizeObserver(() => r0.style.setProperty('--cv-sbh', (sb.hidden ? 0 : sb.offsetHeight) + 'px')).observe(sb); const pb = root.querySelector('#cv-pop'); new ResizeObserver(() => { if (!pb.hidden) r0.style.setProperty('--cv-pbh', pb.offsetHeight + 'px'); }).observe(pb); }
    ['pointerdown', 'mousedown'].forEach(ev => sb.addEventListener(ev, e => { if (e.target.closest('button')) e.preventDefault(); }));   // 드래그한 글 안 풀리게 (색 고르기 칸은 그대로)
    sb.addEventListener('click', e => {
        const b = e.target.closest('button[data-s]'); if (!b) return;
        const k = b.dataset.s;
        styleOp(k);
    });
    sb.addEventListener('change', e => { const t = e.target; if (t.dataset && t.dataset.s) styleOp(t.dataset.s, t.value); });
    // ✎ 메뉴
    const menu = root.querySelector('#cv-menu');
    menu.addEventListener('click', e => {
        const b = e.target.closest('[data-mode]'); if (!b) return;
        menu.hidden = true;
        const m = b.dataset.mode;
        if (m === 'style') return startStyle();
        if (m === 'edit') return startEdit();
        if (m === 'info') return POST && POST.hooks.info && POST.hooks.info();
        if (m === 'view') return POST ? POST.hooks.view() : viewSheet();
        if (m === 'mv') return mvStart();
        if (m === 'fold') return qAll();
        if (m === 'msel') { const k = qAt(); root.querySelector('.cv-mems') && (root.querySelector('.cv-mems').open = true); if (st.pick) { st.pick = null; markPick(); } if (st.mvs) { st.mvs = null; markMv(); } mselOn(); if (k && k.top < 200) qTo(k); return note('넣을 턴이나 메모리 줄을 눌러요 (여러 개 가능 · 날짜를 꾹 누르면 그날 전부)'); }
        if (st.mvs) { st.mvs = null; markMv(); }
        if (m === 'ep') { if (st.msel) { st.msel = null; markSel(); } st.pane = 'ep'; st.pick = {}; markPick(); redrawTools(); return note('에피소드 시작 턴을 눌러요'); }
    });
    document.addEventListener('click', e => { if (!menu.hidden && !e.target.closest('#cv-menu, #cv-fab, #emb-tb [data-t=write]')) menu.hidden = true; }, true);
}

let ONLY = '', SENDEP = '';
// 어디 백업을 보나: '' = 드림홈(data/caveduck/) · 'white' = MAIN (갠홈 저장소 메인 방 · 양쪽 같은 파일)
let WG = '';   // MAIN 말고 white 의 AU 하나를 볼 때 그 묶음 (#wau/묶음)
function setSrc(w, g) {
    const nx = w === 'white' ? white : null, wg = nx && okG(g) || '';
    if (nx !== SRC || wg !== WG) {
        Object.assign(st, { room: null, data: null, idx: null, open: null, onlyM: null, openFor: null, pane: null, q: '', res: null, pick: null, hw: undefined, mt: null, legacy: false });
        viewLoaded = null; LV = null;
    }
    SRC = nx; WG = wg; FIX = !!nx && !wg;
    CB = SRC ? SRC.base : LOCAL; IDX = CB + 'index.json';
}
// bang 글 하나: 케덕 백업 틀(✎ · 툴바)을 넣고 본문을 그 안에
/* 다른 사이트(white) 글 카테고리의 떠 있는 툴바 (Log 툴바처럼): 형광펜 모음 · 되돌리기 · 다시 — script.js tb* */
export async function tbHls() {
    if (SRC) return [];
    if (!st.idx) { const x = await idxNet().catch(() => ({ rooms: {} })); if (!st.idx || !SRC) st.idx = st.idx || x; }
    return (st.idx && st.idx.hl) || [];
}
export async function tbHlAct(a, id) {
    const hs = ((st.idx && st.idx.hl) || []).filter(y => y.id === id); if (!hs.length) return;
    if (a === 'hl-del') { await delHls([id]); popRec('형광펜 지움', () => addHls(null, null, hs), () => delHls([id])); }
    if (a === 'hl-swap') {
        const h = hs[0], was = h.c, to = was === 'p' ? 'm' : 'p';
        const set = c => saveIdx(cur => { const y = (cur.hl || []).find(z => z.id === id); if (y) y.c = c; return cur; }, '케덕 형광펜 색').then(() => { if (st.room === h.room) redrawX(h.tid + '|' + h.part); });
        await set(to); popRec('형광펜 색', () => set(was), () => set(to));
    }
}
export function forget() { st.idx = null; LV = null; if (!POST) st.data = null; }   // 다음에 그릴 때 저장소에서 다시 (사이드바 되돌리기)
export const tbStep = dir => popHist(dir);
export const tbHist = () => [POPH.back.length, POPH.fwd.length];
export async function postMount(box, frag, text, post, opt, hooks) {
    box.innerHTML = frag;
    return init({ post: { text, post, opt, hooks } });
}
export function init(opt) {
    if (POST) { VIEW = POST.keep; PM = null; POST = null; Object.assign(st, { room: null, data: null, sdMap: null, open: null, onlyM: null, openFor: null }); }
    if (opt && opt.post) {
        setSrc('');
        POST = Object.assign({}, opt.post); POST.keep = VIEW;
        const p = POST.post;
        Object.assign(st, { room: 'p:' + p.id, data: { char: p.title || '', turns: [{ id: 'post', at: '', data: { answer: { ko: POST.text } } }] }, sdMap: new Map([['post', p.date || '']]), onlyM: null, open: null, pick: null, msel: null });
    }
    ONLY = (opt && opt.only) || '';
    if (opt && opt.jump) JUMP = Object.assign({ src: opt.src || '' }, opt.jump);   // OOC 서랍 → 그 턴 (#cvt=)
    if (!POST) setSrc(ONLY ? '' : (opt && opt.src) || '', opt && opt.g);
    { const was = MODE; MODE = POST || ONLY ? '' : opt && opt.inbox ? 'inbox' : opt && opt.ep ? 'ep' : '';
      if (opt && opt.db) PDB = opt.db;
      EP = MODE === 'ep' ? opt.ep : null;
      const want = MODE === 'ep' ? EP.cave.room : MODE === 'inbox' ? (opt.room || null) : (was ? null : st.room);
      if (want !== st.room || was !== MODE || MODE === 'ep') Object.assign(st, { room: want, data: null, open: null, onlyM: null, openFor: null, pick: null, msel: null, pane: null, q: '', res: null }); }
    if (!POST && !ONLY) { const ng = (opt && opt.g) || ''; if (ng !== GOPT) { G = GOPT = ng; Object.assign(st, { room: null, data: null, open: null, onlyM: null, openFor: null, pane: null, q: '', res: null, pick: null, msel: null, cm: null }); } }   // 묶음 (#caveduck/묶음)
    if (FIX) { st.onlyM = (opt && opt.mon) || null; st.openFor = null; if (!st.onlyM && !(opt && opt.sendEp)) { st.room = null; st.data = null; } }   // #main/2026-01 → 그 달 · #main → 달 카드 목록
    if (opt && opt.sendEp) { const i = opt.sendEp.lastIndexOf('/'); st.room = opt.sendEp.slice(0, i); SENDEP = opt.sendEp.slice(i + 1); }   // white 에피소드 → 드림홈 화
    root = document.getElementById('cv'); main = root.querySelector('#cv-main');
    if (!root.querySelector('#cv-fab')) main.insertAdjacentHTML('afterend', penHtml(PEN, Object.assign({ turn: true }, BAR)));
    root.classList.toggle('cv-pm', !!POST);
    root.classList.toggle('cv-note', !!(POST && POST.post.note));
    if (POST && POST.post.note) {   // 클린룸 노트: ✎ 메뉴 · 키보드 툴바를 노트에 맞게
        const mE = root.querySelector('#cv-menu [data-mode="edit"]'); mE.querySelector('span').textContent = '보이는 모양 그대로 · 사진도 옮기기';
        root.querySelector('#cv-menu [data-mode="view"] span').textContent = '노트 전체 같이';
        mE.insertAdjacentHTML('afterend', '<button type="button" data-mode="info"><b>제목 · 날짜 · 태그</b><span>글쓰기 화면에서 · 사진 넣기</span></button>');
        root.querySelector('#cv-kb [data-k="b"]').insertAdjacentHTML('afterend', '<button data-k="hl" aria-label="칠하기"><span class="r hl">칠</span></button>');
        root.querySelector('#cv-kb').insertAdjacentHTML('beforeend', '<button data-k="ok" aria-label="저장"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></button>');
    }
    if (BAR.mem && !root.querySelector('#cv-selbar')) {
        const ep = root.querySelector('#cv-menu [data-mode="ep"]');
        if (ep) ep.insertAdjacentHTML('beforebegin', '<button type="button" data-mode="msel"><b>턴 골라 시온 기억</b><span>제목만 늘 · 얘기 나오면 원문</span></button>');
        root.querySelector('#cv-menu').insertAdjacentHTML('beforebegin', '<div class="cv-selbar" id="cv-selbar" hidden><span>넣을 턴을 눌러요</span><button type="button" class="sub" data-act="msel-off">취소</button><button type="button" data-act="msel-put">시온 기억에 넣기</button></div>');
    }
    if (!POST && !SRC && MODE !== 'ep' && !root.querySelector('#cv-mvbar')) {   // 턴 골라 카테고리 바꾸기
        const ep = root.querySelector('#cv-menu [data-mode="ep"]');
        if (ep) ep.insertAdjacentHTML('beforebegin', '<button type="button" data-mode="mv"><b>카테고리 바꾸기</b><span>시작 턴 → 끝 턴 · 여러 구간</span></button>');
        root.querySelector('#cv-menu').insertAdjacentHTML('beforebegin', '<div class="cv-selbar" id="cv-mvbar" hidden><span></span><button type="button" class="sub" data-act="mv-off">취소</button><button type="button" data-act="mv-go">옮기기</button></div>');
    }
    listen();
    qInit();
    dayPress();
    kbInit();
    sbInit();
    colInit(); roomPress(); root.addEventListener('input', e => { if (e.target.matches('.cv-hfind input')) roomFilter(e.target.value); }); applyCols(); applyView(); fabScroll(); epLong(); histInit();
    root.querySelector('#cv-back').addEventListener('click', () => { if (history.state && history.state.cv) return history.back(); goBack(); });   // 방 열 때 쌓은 기록 하나 → 브라우저 뒤로와 같게
    root.querySelector('#cv-fab').addEventListener('click', e => {
        if (st.editing || st.styling) return quick(e.currentTarget, saveEdit);
        const m = root.querySelector('#cv-menu'); m.hidden = !m.hidden;
    });
    // 소설 모양 · 턴 정보 '두 번 누르면 보기': 채팅을 두 번 누르면 이름 · 시간 · 턴수 · 하트 · 버튼, 다시 누르면 숨김 (같은 턴의 내 입력 · 답 같이)
    root.addEventListener('click', e => {
        if (POST || st.styling || st.editing || st.pick) return;
        if (!root.classList.contains('cv-ti-tap') || root.matches('.cv-vd-b1, .cv-vd-b2')) return;
        const t = e.target.closest('#cv-main .cv-t[data-tid]'); if (!t || e.target.closest('button, a, input, textarea, summary, label, .cv-st')) return;
        const s = getSelection(), now = Date.now(), tid = t.dataset.tid, last = root._tap || {}, two = last.tid === tid && now - last.at <= 400;
        if (s && !s.isCollapsed) { if (!two || e.detail !== 2) return; popDone(); }   // 컴퓨터는 두 번 누르면 낱말이 저절로 골라짐 → 풀고 턴 정보
        root._tap = { tid, at: now };
        if (!two) return;   // 두 번 눌러야 (한 번은 글 읽다 그냥 닿는 거)
        root._tap = {};
        const on = !t.classList.contains('tap');
        root.querySelectorAll(`#cv-main .cv-t[data-tid="${CSS.escape(t.dataset.tid)}"]`).forEach(x => x.classList.toggle('tap', on));
    });
    root.querySelector('#cv-fabx').addEventListener('click', async () => { if (st.styling && st.dirty.size && !await ask('꾸민 것을 버릴까요?')) return; endEdit(); endStyle(); note(''); });
    root.addEventListener('submit', e => {
        if (e.target.matches('[data-form="white-key"]')) {
            e.preventDefault();
            const f = e.target, pw = f.querySelector('input').value;
            if (!pw || !SRC) return;
            return work(f.querySelector('button'), '여는 중…', async () => { await SRC.unlock(pw); f.querySelector('input').value = ''; note(''); await render(); });
        }
        if (!e.target.matches('[data-form="search"]')) return;
        e.preventDefault();
        if (st.editing) return note('고치는 중이에요 · ✓ 저장이나 ✕ 하고 찾아 주세요');
        const q = e.target.querySelector('input').value;
        document.activeElement && document.activeElement.blur();
        work(null, '찾는 중…', () => search(q));
    });
    root.addEventListener('toggle', e => {
        const d = e.target;
        if (d.classList.contains('cv-day')) { if (d.open) st.open.add(d.dataset.day); else st.open.delete(d.dataset.day); }
        if (d.classList.contains('cv-day') && d.open) {
            d.querySelectorAll('.cv-st').forEach(el => io ? io.observe(el) : drawStatus(el));
            luvLinks(d);
            if (st.editing) d.querySelectorAll('.cv-t .cv-x:not([contenteditable])').forEach(editable);
        }
        if (d.classList.contains('cv-bm') && d.open && !FULL) fullCode().then(c => { FULL = c; }, () => {}); if (d.classList.contains('cv-bm') && d.open && !HOST && KEYC == null) knownKey().catch(() => { KEYC = ''; });   // 전체 코드는 이 칸 열 때 미리 받아 둠
        if (d.classList.contains('cv-skins')) {
            st.skinOpen = d.open;
            if (d.open && !st.room && st.hw === undefined) {   // 첫 화면: 최근 방의 케덕 원본 상태창 틀
                const r = Object.entries((st.idx && st.idx.rooms) || {}).sort((a, b) => (b[1].at || '') < (a[1].at || '') ? -1 : 1)[0];
                st.hw = null;
                if (r) R().then(repo => repo.readJSON(roomPath(r[0]), null)).then(x => { st.hw = (x && x.widget) || null; if (st.hw && !st.room) redrawHome('cv-skins', skinBar()); }).catch(() => {});
            }
        }
        if (d.classList.contains('cv-hls')) st.hlOpen = d.open;
        if (d.classList.contains('cv-clips')) { st.clipOpen = d.open; if (d.open && !st.clips) loadClips().then(() => { if (!st.room) redrawHome('cv-clips', homeClips()); }); }
        if (d.classList.contains('cv-mems')) { st.memOpen = d.open; if (d.open && !st.cm) loadCm().then(redrawMem, er => note('시온 기억을 못 불러왔어요: ' + (er.message || er))); }
    }, true);
    root.addEventListener('click', async e => {
        const room = e.target.closest('[data-room]');
        if (room) {
            if (MODE === 'inbox' && !SRC) { location.hash = 'inbox/' + room.dataset.room; return; }   // 주소에 방 → 새로 고쳐도 그 방
            if (FIX && room.dataset.mon) { location.hash = 'main/' + room.dataset.mon; return; }
            st.room = room.dataset.room; st.part = room.dataset.part ? { room: st.room, k: room.dataset.part } : null; st.data = null; st.open = null; st.onlyM = null; st.openFor = null; st.pane = null; st.q = ''; st.res = null; st.pick = null; st.epOnly = null; st.msel = null; st.cm = null; st.aiEp = 0; if (BAR.mem) markSel();
            if (!FIX && !MODE) histPush();
            st.onlyM = room.dataset.mon || null; st.openFor = null;
            window.scrollTo(0, 0); render();
            return;
        }
        const mb = e.target.closest('.cv-mbar [data-mon]');
        if (mb) { if (mb.dataset.mon === st.onlyM) return; st.onlyM = mb.dataset.mon; endEdit(true); render(); return; }
        const b = e.target.closest('[data-act]');
        if (st.styling && !b) {   // 꾸미기: 줄 탭 → 줄 종류 툴바
            const x = e.target.closest('.cv-x'), ln = e.target.closest('.cv-x [data-l]');
            if (x && ln && getSelection().isCollapsed) { st.sl = { key: xKey(x), ls: +ln.dataset.l, le: ln.dataset.e != null ? +ln.dataset.e : null }; st.sr = null; markLine(); sbMode('line'); }
            return;
        }
        if (!b && st.msel) { const k = lineKey(e.target.closest('.cv-mem [data-row]')); if (k) { if (getSelection().isCollapsed) pickLines([k]); return; } }   // 고르는 중: 메모리 줄 여러 개
        if (!b) {   // 줄 누르면 아래 메뉴 · 다시 누르면 닫힘
            const row = e.target.closest('[data-row]');
            if (row && !e.target.closest('p.ed')) { const r = rowTap(root, e); if (r) { st.rowOpen = r.on ? r.id : null; return; } }
        }
        if (!b && !st.pick && !st.editing) { const hEl = e.target.closest('.cv-x [data-h]'); if (hEl && getSelection().isCollapsed) { if (await ask('이 형광펜을 지울까요?')) { const id = hEl.dataset.h, hs = ((st.idx && st.idx.hl) || []).filter(y => y.id === id); quick(null, async () => { await delHls([id]); popRec('형광펜 지움', () => addHls(null, null, hs), () => delHls([id])); }); } return; } }
        if (st.mvs && !b) { const tEl = e.target.closest('.cv-t'); if (tEl) { e.preventDefault(); return tapMv(tEl.dataset.tid); } }
        if (st.msel && !b) { const tEl = e.target.closest('.cv-t'); if (tEl) { const id = tEl.dataset.tid; st.msel.has(id) ? st.msel.delete(id) : st.msel.add(id); markSel(); } return; }
        if (st.pick && !b) { const tEl = e.target.closest('.cv-t'); if (tEl) return pickTurn(tEl.dataset.tid); return; }
        if (!b) return;
        const a = b.dataset.act;
        const again = async () => { const y = window.scrollY; await render(); window.scrollTo(0, y); };
        if (a === 'del-day' || a === 'mem') e.preventDefault();   // 접는 줄 안 버튼: 펼치고 접히지 않게
        if ((st.editing || st.styling) && ['tmem', 'msel', 'heart', 'pane', 'plain', 'jump', 'ep-new', 'ep-copy', 'ep-memo', 'ep-mem', 'ep-del'].includes(a)) return note('고치는 중이에요 · ✓ 저장이나 ✕ 하고 눌러 주세요');
        if (a === 'theart') { const x = st.tsel; if (!x) return; const tid = x.key.split('|')[0]; return quick(b, async () => { await toggleHeart(tid); popRec('♥', () => toggleHeart(tid), () => toggleHeart(tid)); popDone(); note((st.data.hearts || {})[tid] ? '이 턴에 ♥ · 위 ♥ 칸에 모여요' : '♥ 뺐어요'); }); }
        if (a === 'hlm' || a === 'hlp') return quick(b, async () => { const hs = await addHl(a === 'hlm' ? 'm' : 'p'); if (hs.length) popRec(a === 'hlm' ? '민트 형광' : '핑크 형광', () => delHls(hs.map(h => h.id)), () => addHls(null, null, hs)); });
        if (a === 'undo-x') { b.closest('#cv-undo').hidden = true; return; }
        if (a === 'pundo' || a === 'predo') return quick(b, () => popHist(a === 'predo'));
        if (/^(p[mp]|f[bius]|erase)$/.test(a)) return quick(b, () => popMP(a === 'erase' ? 'clear' : a[1]));
        if (BAR.mem && a === 'msel') {
            if (st.msel) { st.msel = null; markSel(); return redrawMem(); }
            if (st.pick) { st.pick = null; markPick(); }
            mselOn();
            return note('넣을 턴이나 메모리 줄을 눌러요 (여러 개 가능 · 날짜를 꾹 누르면 그날 전부)');
        }
        if (a === 'msel-put') return work(b, '시온 기억 저장 중…', mselPut);
        if (a === 'msel-off') { st.msel = null; markSel(); redrawMem(); return note(''); }
        if (a === 'selmem') return work(b, '시온 기억 저장 중…', memSelPut);
        if (a === 'clip') return work(b, '상자에 넣는 중…', () => addClip(b.dataset.v));
        if (['hlf', 'hl-go', 'hl-del', 'hl-swap', 'clip-go', 'clip-del', 'clip-swap', 'clip-ai'].includes(a)) return homeAct(a, b);
        if (a === 'tmem') return work(b, '시온 기억 저장 중…', async () => {
            if (!st.cm) await loadCm();
            const id = String(b.dataset.v), t = st.data.turns.find(x => String(x.id) === id); if (!t) return;
            const h = st.cm.find(x => x.type === 'turns' && (x.ids || []).length === 1 && x.ids[0] === id);
            if (h) { if (!await ask(`'${h.title}' 을 시온 기억에서 뺄까요?`)) return; await memPut(h.key, null, h.title); }
            else await putTurns('t:' + Date.now().toString(36), [t], turnTitle(t));
            redrawMem();
        });
        if (['mem', 'mem-undo', 'ltm-go', 'had-go', 'ltm-edit', 'had-edit', 'ltm-cancel', 'ltm-save', 'had-save', 'ltm-hide', 'ltm-unhide', 'mem-del'].includes(a)) { e.preventDefault(); return memAct(a, b); }
        if (a === 'tno') { const t = st.data.turns.find(x => String(x.id) === b.dataset.v); if (!t) return; const no = (b.dataset.lbl || b.textContent).replace(/\D/g, ''), ok = await copy(JSON.stringify({ id: t.id, at: t.at, edit: t.edit, data: t.data }, null, 1)); flashBtn(b, ok); return note(ok ? `${no}번째 턴 원문 복사했어요 · Claude 한테 붙여넣기` : '복사가 안 됐어요'); }
        if (a === 'heart') { const id = b.dataset.v; return quick(b, async () => { await toggleHeart(id); popRec('하트', () => toggleHeart(id), () => toggleHeart(id)); }); }
        if (a === 'plain-t') return plainConv(b.dataset.v, b, 0, 1);
        if (a === 'plain-undo') return plainUndo(b);
        if (a === 'plain-r') return plainConv(b.dataset.v, b, 1, 1);
        if (a === 'tplain' || a === 'tplainx') { const x = st.tsel || st.sl; if (!x) return note('턴 안의 글을 고르거나 줄을 눌러요'); const ids = st.tsel && st.tsel.ids; popDone && st.tsel && popDone(); return plainConv(x.key.split('|')[0], b, a === 'tplainx' ? 1 : 0, 0, ids); }
        if (a === 'dup') return dupClean();
        if (a === 'pane') {
            st.pane = st.pane === b.dataset.v ? null : (b.dataset.v || null); st.copyBox = null;
            if (!st.pane && st.pick) { st.pick = null; markPick(); }
            if (st.pane === 'ep' && (moreMonths().length || (BAR.mem && !st.cm))) return work(b, '불러오는 중…', async () => {   // 에피소드는 전 달에 걸쳐 있어서 다 불러옴
                if (BAR.mem && !st.cm) await loadCm().catch(() => { st.cm = []; });
                if (moreMonths().length) { await loadAll(); await again(); } else redrawTools();
            });
            return redrawTools();
        }
        if (a === 'plain') { plainTalk = !plainTalk; try { localStorage.setItem(PLAIN, plainTalk ? '1' : '0'); } catch (er) {} return again(); }
        if (a === 'jump') return jump(b.dataset.v, st.pane === 'search' ? st.q : '');
        if (a === 'ep-new') {
            if (st.pick) { st.pick = null; markPick(); redrawTools(); return note(''); }
            st.pick = {}; markPick(); redrawTools(); return note('에피소드 시작 턴을 눌러요 (아무 데나)');
        }
        if (a === 'pick-go') return pickGo(b);
        if (a === 'pick-x') { st.pick = null; markPick(); redrawTools(); return note(''); }
        if (a === 'ep-all') { st.epOnly = null; return render(); }
        const ep = b.dataset.v && epOf(b.dataset.v);
        if (a === 'ep-send' && ep) return sendEp(ep, b);
        if (a === 'ep-copy' && ep) return work(b, '글 모으는 중…', async () => {
            const n0 = st.data.turns.length, t = await epText(ep), ok = await copy(t);
            st.copyBox = ok ? null : t;
            if (st.data.turns.length !== n0) await again(); else redrawTools();
            note(ok ? `복사했어요 · ${ep.title} (${ep.n}턴)` : '자동 복사가 막혔어요 · 아래 칸을 꾹 눌러 전체 선택 → 복사');
        });
        if (a === 'ep-memo' && ep) {
            const r = await ask({ title: '에피소드 고치기', fields: [{ label: '이름', value: ep.title }, { label: '메모', value: ep.memo || '', hint: '시온 기억에 넣으면 제목 옆에 늘 붙는 한 줄' }], ok: '저장' });
            if (!r) return; const [title, memo] = r;
            return quick(b, async () => { await saveRoom(cur => { const e = (cur.eps || []).find(x => x.id === ep.id); if (e) { e.title = title.trim() || e.title; e.memo = memo.trim(); } }, '케덕 백업: 에피소드 고침'); redrawTools(); });
        }
        if (a === 'ep-ai' && HOST) {
            const lk = 'cvd_aiep_' + st.room, t0 = +(localStorage.getItem(lk) || 0);
            if (st.aiEp || Date.now() - t0 < 6 * 60e3) return note('AI가 이미 묶는 중이에요 · 1~3분');
            if (!await ask({ title: 'AI로 에피소드 묶기', ok: '부탁하기' }, 'AI(무료 키)가 이 방 턴들을 시간대 · 내용 · 내 입력(새 에피소드 · OOC)을 보고 에피소드로 묶어요.\n글은 안 바꾸고 범위 · 제목만 정해요. OOC 는 "정보"로 따로.\n예전에 AI가 묶은 건 새로 바뀌고, 내가 만든 건 그대로예요.')) return;
            return work(b, 'AI에게 부탁하는 중…', async () => {
                await (await R()).api('/actions/workflows/letter.yml/dispatches', { method: 'POST', body: { ref: 'main', inputs: { mode: 'caveep', date: '', id: st.room } } });
                try { localStorage.setItem(lk, String(Date.now())); } catch (er) {}
                st.aiEp = Date.now(); redrawTools();
                aiEpPoll(st.room, st.data.ep_ai_at || '');
                note('AI가 묶는 중이에요 · 1~3분 (끝나면 여기 나와요)');
            });
        }
        if (a === 'ep-mem' && ep && BAR.mem) return work(b, '시온 기억 저장 중…', () => epMem(ep));
        if (a === 'ep-del' && ep) { if (!await ask(`에피소드 '${ep.title}'을 지울까요? (턴은 그대로)`)) return; return quick(b, async () => { const epDel = async () => { await saveRoom(cur => { cur.eps = (cur.eps || []).filter(x => x.id !== ep.id); }, '케덕 백업: 에피소드 지움'); redrawTools(); }, epAdd = async () => { await saveRoom(cur => { cur.eps = (cur.eps || []).filter(x => x.id !== ep.id).concat(ep).sort((x, y) => x.k1 < y.k1 ? 1 : -1); }, '케덕 백업: 에피소드'); redrawTools(); }; await epDel(); popRec('에피소드 지움', epAdd, epDel); }); }
        if (a === 'del-turn') { if (!await ask('이 턴(내 말 + 답 + 상태창)을 지울까요?')) return; return work(b, '지우는 중…', async () => { endEdit(true); await delTurns([b.dataset.v]); await again(); }); }
        if (a === 'tl-open') return tlOpen(b.dataset.v);
        if (a === 'tl-f') { st.tlf = b.dataset.v; st.tlMore = false; return redrawHome('cv-tl', tlBox()); }
        if (a === 'tl-room') { st.tlr = b.dataset.v || ''; st.tlMore = false; return redrawHome('cv-tl', tlBox()); }
        if (a === 'tl-more') { st.tlMore = true; return redrawHome('cv-tl', tlBox()); }
        if (a === 'tl-sort') { try { if (localStorage.getItem('cvd_tlsort') === 'old') localStorage.removeItem('cvd_tlsort'); else localStorage.setItem('cvd_tlsort', 'old'); } catch (er) {} return redrawHome('cv-tl', tlBox()); }
        if (a === 'mv-off') { st.mvs = null; return markMv(); }
        if (a === 'mv-go') return mvGo();
        if (a === 'part-go') { st.part = b.dataset.v ? { room: st.room, k: b.dataset.v } : null; st.onlyM = null; st.openFor = null; st.mvs = null; await render(); return window.scrollTo(0, 0); }
        if (a === 'list-sort') {
            if (!ordNow()) listFlip(); else if (!myOff()) { myOff(true); if (listOld()) listFlip(); } else if (listOld()) { listFlip(); myOff(false); } else listFlip();   // 내 순서 → 최신순 → 날짜순
            return redrawHome('cv-lw', homeList());
        }
        if (a === 'room-find') { const w = b.parentNode, i = w.querySelector('input'); i.hidden = !i.hidden; if (i.hidden) { i.value = ''; roomFilter(''); } else i.focus(); return; }
        if (a === 'sort') { try { localStorage.setItem('cvd_sort', sortOld() ? 'new' : 'old'); } catch (er) {} return again(); }
        if (a === 'del-day') { const ts = (st.groups && st.groups.get(b.dataset.v)) || []; if (!ts.length || !await ask(`${b.dataset.v} 의 ${ts.length}턴을 지울까요?`)) return; return work(b, '지우는 중…', async () => { endEdit(true); await delTurns(ts.map(t => t.id)); await again(); }); }
        if (a === 'ibx-all') return bundleRest();   // 카드 먼저 · 저장할 때 로딩 (bundleTurns)
        if (a === 'ibx-clean') { if (!await ask({ title: '중복 정리', msg: '드림홈 방들을 오래된 방부터 훑어서, 메인 · 토끼굴 AU · 앞 방과 글이 똑같은 턴을 지워요. (EVENT · OOC · AU 방도)\n(고친 턴 · 하트 턴 · 화에 묶인 턴은 남겨요)', ok: '정리하기', danger: true })) return; return work(b, '중복 찾는 중…', async () => { const n = await cleanDups(); await render(); note(n ? `겹친 ${n}턴을 지웠어요` : '겹친 턴이 없어요'); }); }
        if (a === 'ibx-ai') return work(b, 'AI 한테 부탁하는 중…', aiAsk);
        if (a === 'ai-ok' || a === 'ai-no') return aiAct(a, b.dataset.v);
        if (a === 'del-room') { if (!await ask('이 방 백업을 전부 지울까요? (케덕에서 다시 보내면 다시 생겨요)')) return; return work(b, '지우는 중…', async () => { endEdit(true); await delRoom(); await render(); }); }
        try {
            if (a === 'view') return viewSheet();
            if (a === 'skin-new') return skinForm();
            if (a === 'skin-edit') { const sk = allSkins().find(x => x.id === b.dataset.v); return skinForm(sk && { id: sk.id, name: sk.name, kind: sk.kind, code: sk.code, map: sk.map || {} }); }
            if (a === 'skin-cancel') { root.querySelector('#cv-skform').innerHTML = ''; return; }
            if (a === 'skin-save') return work(b, '상태창 저장 중…', async () => { await skinSave(b.closest('.cv-skf')); await again(); });
            if (a === 'skin-del') {
                const id = b.dataset.v, sk = allSkins().find(x => x.id === id);
                if (!await ask(`상태창 '${sk ? sk.name : ''}'을 지울까요?`)) return;
                return work(b, '지우는 중…', async () => { await saveSk(cur => { cur.skins = (cur.skins || []).filter(x => x.id !== id); if (id === 'cave') cur.caveOff = true; return cur; }, '케덕 백업: 상태창 지움'); await again(); });
            }
        } catch (er) { return note('저장 실패: ' + (er.message || er)); }
        if ((a === 'loader' || a === 'full') && !HOST && KEYC == null) return flashBtn(b, null);   // 열쇠 받는 중 → 받으면 다시 누르기
        if (a === 'loader') { const ok = await copy(loaderCode(b.dataset.v)); flashBtn(b, ok); return note(ok ? `북마크 ${{ all: 2, new: 3 }[b.dataset.v] || 1} 복사했어요 · 북마크 주소에 붙여넣기` : '복사가 안 됐어요'); }
        if (a === 'full') {
            const code = FULL && fullOf(b.dataset.v);
            if (!code) { flashBtn(b, null); return; }   // 아직 코드 받는 중 → 받으면 다시 누르기 (아이폰은 기다렸다 복사하면 막혀서)
            const ok = await copy(code); flashBtn(b, ok);
            return note(ok ? `전체 코드 ${{ all: 2, new: 3 }[b.dataset.v] || 1} 복사했어요` : '복사가 안 됐어요');
        }
        if (a === 'wau') { location.hash = 'wau/' + b.dataset.v; return; }
        if (a === 'g-cats') { location.hash = 'cats'; return; }
        if (a === 'g-back') return work(b, '되살리는 중…', () => groupBack(b.dataset.v));
        if (a === 'paste') {
            const ta = root.querySelector('#cv-paste');
            let pk; try { pk = JSON.parse(ta.value.trim()); } catch (er) { return note('케덕 백업 내용이 아니에요'); }
            if (pk && typeof pk === 'object') { pk.via = 'p'; if (!SRC && G && G !== '@' && !pk.g) pk.g = G; }   // 작업 타임라인 '붙여넣기'
            return work(b, '케덕 백업 저장 중…', async () => { pk = await branchOf(pk); const r = await save(pk); if (HOST || pk.g) st.idx = null; ta.value = ''; note(`저장했어요 · 새로 ${r.added}턴${r.changed ? ` · 바뀐 ${r.changed}턴` : ''} · 중복 ${r.same}턴${r.ooc ? ` · OOC 서랍에 ${r.ooc}개` : ''}`); st.room = pk.uuid; st.data = null; st.open = null; st.onlyM = null; st.openFor = null; if (!SRC) G = okG(pk.g); await render(); gTell(); });
        }
    });
    if (JUMP && !ONLY && !MODE && !POST && !!JUMP.src === !!SRC) { const j = JUMP; JUMP = null; openTurn(j.room, j.tid); }
    else return render();
}
