/* 케덕 백업 목록 카드 — 공통 엔진 하나 (bang · white · 백업 카테고리 전부 · MAIN)
   달 카드 · 채팅방 카드 · 방 안 달 막대를 여기서만 그림 → 목록 모양을 바꿀 땐 여기(HTML) + caveduck.css '목록 카드'(모양)만 고치면 다 같이 바뀜
   부르는 쪽(caveduck.js)은 값만 넘김 · 누르기 = data-room(방) + data-mon(달) */
import { esc } from './common.js?v=2';

// 목록 차례 (작고 옅은 아이콘 하나): 최신순(기본) ↔ 날짜순(오래된 것부터) · 이 기기에 기억 · 모든 목록 같이
export const listOld = () => { try { return localStorage.getItem('cvd_lsort') === 'old'; } catch (e) { return false; } };
export const listFlip = () => { try { localStorage.setItem('cvd_lsort', listOld() ? 'new' : 'old'); } catch (e) {} };
// my = 이 목록에 꾹 눌러 정한 차례가 있을 때 (true 그 차례로 보는 중 · false 잠깐 다른 차례로) → 누를 때마다 내 순서 → 최신순 → 날짜순
export const sortBtn = my => { if (my) return `<button type="button" class="cv-ic cv-ls my" data-act="list-sort" aria-label="내 순서 · 최신순으로 바꾸기" title="내 순서"><svg viewBox="0 0 24 24"><path d="M5 9h14M5 15h14"/><path d="M9.5 5.5 12 3l2.5 2.5M9.5 18.5 12 21l2.5-2.5"/></svg></button>`; const now = listOld() ? '날짜순' : '최신순', to = listOld() ? (my === false ? '내 순서' : '최신순') : '날짜순'; return `<button type="button" class="cv-ic cv-ls${listOld() ? ' old' : ''}" data-act="list-sort" aria-label="${now} · ${to}${to === '내 순서' ? '로' : '으로'} 바꾸기" title="${now}"><svg viewBox="0 0 24 24"><path d="M5 7h9M5 12h6M5 17h3"/><path d="M17.5 6v12M14.5 15l3 3 3-3"/></svg></button>`; };

export const monName = m => m === '날짜 없음' ? m : `${+m.slice(0, 4)}년 ${+m.slice(5, 7)}월`;
// 묶음(AU · 백업 카테고리) 이름표: 연회색 알약 밑줄
export const tagHtml = name => name ? `<em class="cv-gt">${esc(name)}</em>` : '';
// 카드 하나: { room, mon, title, tag, sub: [글…], cls, g, q(찾기용 글) }
export function card(o) {
    const sub = [tagHtml(o.tag)].concat((o.sub || []).filter(Boolean).map(esc)).filter(Boolean).join(' · ');
    return `<button class="cv-room${o.cls ? ' ' + o.cls : ''}" data-room="${esc(o.room)}"${o.mon ? ` data-mon="${esc(o.mon)}"` : ''}${o.g ? ` data-g="${esc(o.g)}"` : ''}${o.part ? ` data-part="${esc(o.part)}"` : ''}${o.q != null ? ` data-q="${esc(o.q)}"` : ''}><b>${esc(o.title)}</b><span>${sub}</span></button>`;
}
// 달 카드 목록: list = [{ room, char, count, sm: { 'YYYY-MM': 턴 수 }, g, tag, part(옮긴 턴 묶음) }] → 최근 달이 위 (날짜순이면 옛 달이 위) · 같은 달이면 기본이 먼저, 그 밑에 AU 카드
export function monthCards(list) {
    const all = [], old = listOld();
    list.forEach(r => {
        const who = r.char || '이름 없음', ms = Object.keys(r.sm || {}), base = { room: r.room, tag: r.tag, g: r.g, part: r.part };
        if (!ms.length) all.push(['', r.g, card(Object.assign({ title: who, sub: [(r.count || 0) + '턴'] }, base))]);
        ms.forEach(m => all.push([m === '날짜 없음' ? '0' : m, r.g, card(Object.assign({ mon: m, title: monName(m), sub: [who, r.sm[m] ? r.sm[m] + '턴' : ''] }, base))]));
    });
    return all.sort((a, b) => a[0] !== b[0] ? ((a[0] < b[0]) === !old ? 1 : -1) : (a[1] ? 1 : 0) - (b[1] ? 1 : 0)).map(x => x[2]).join('');
}
// 채팅방 카드 목록: list = [{ room, title, tag, sub, q, cls, g }]
export const roomCards = (list, my) => (!my && listOld() ? list.slice().reverse() : list).map(card).join('');
// 방 안 달 막대
export const monthBar = (ms, on) => ms.length > 1 ? `<div class="cv-mons cv-mbar">${ms.map(m => `<button data-mon="${esc(m)}"${m === on ? ' class="on"' : ''}>${m === '날짜 없음' ? m : `${m.slice(2, 4)}.${+m.slice(5, 7)}월`}</button>`).join('')}</div>` : '';
