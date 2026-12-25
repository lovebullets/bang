/* 케덕 백업 목록 카드 — 공통 엔진 하나 (bang · white · 백업 카테고리 전부 · MAIN)
   달 카드 · 채팅방 카드 · 방 안 달 막대를 여기서만 그림 → 목록 모양을 바꿀 땐 여기(HTML) + caveduck.css '목록 카드'(모양)만 고치면 다 같이 바뀜
   부르는 쪽(caveduck.js)은 값만 넘김 · 누르기 = data-room(방) + data-mon(달) */
import { esc } from './common.js?v=1';

export const monName = m => m === '날짜 없음' ? m : `${+m.slice(0, 4)}년 ${+m.slice(5, 7)}월`;
// 묶음(AU · 백업 카테고리) 이름표: 연회색 알약 밑줄
export const tagHtml = name => name ? `<em class="cv-gt">${esc(name)}</em>` : '';
// 카드 하나: { room, mon, title, tag, sub: [글…], cls, g, q(찾기용 글) }
export function card(o) {
    const sub = [tagHtml(o.tag)].concat((o.sub || []).filter(Boolean).map(esc)).filter(Boolean).join(' · ');
    return `<button class="cv-room${o.cls ? ' ' + o.cls : ''}" data-room="${esc(o.room)}"${o.mon ? ` data-mon="${esc(o.mon)}"` : ''}${o.g ? ` data-g="${esc(o.g)}"` : ''}${o.q != null ? ` data-q="${esc(o.q)}"` : ''}><b>${esc(o.title)}</b><span>${sub}</span></button>`;
}
// 달 카드 목록: list = [{ room, char, count, sm: { 'YYYY-MM': 턴 수 }, g, tag }] → 최근 달이 위 · 같은 달이면 기본이 먼저, 그 밑에 AU 카드
export function monthCards(list) {
    const all = [];
    list.forEach(r => {
        const who = r.char || '이름 없음', ms = Object.keys(r.sm || {}), base = { room: r.room, tag: r.tag, g: r.g };
        if (!ms.length) all.push(['', r.g, card(Object.assign({ title: who, sub: [(r.count || 0) + '턴'] }, base))]);
        ms.forEach(m => all.push([m === '날짜 없음' ? '0' : m, r.g, card(Object.assign({ mon: m, title: monName(m), sub: [who, r.sm[m] ? r.sm[m] + '턴' : ''] }, base))]));
    });
    return all.sort((a, b) => a[0] !== b[0] ? (a[0] < b[0] ? 1 : -1) : (a[1] ? 1 : 0) - (b[1] ? 1 : 0)).map(x => x[2]).join('');
}
// 채팅방 카드 목록: list = [{ room, title, tag, sub, q, cls, g }]
export const roomCards = list => list.map(card).join('');
// 방 안 달 막대
export const monthBar = (ms, on) => ms.length > 1 ? `<div class="cv-mons cv-mbar">${ms.map(m => `<button data-mon="${esc(m)}"${m === on ? ' class="on"' : ''}>${m === '날짜 없음' ? m : `${m.slice(2, 4)}.${+m.slice(5, 7)}월`}</button>`).join('')}</div>` : '';
