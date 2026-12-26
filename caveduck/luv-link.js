/* 케덕 턴 ↔ 러브로그 글 겹침 표시 — 러브로그(/luvlog)에 이미 올린 턴이면 그 턴 맨 끝에 글 링크
   - 백업에서 빼거나 지우지 않음 (러브로그와 겹치는 건 중복으로 안 침 · 사용자 뜻) · 볼 때 이 기기에서 견주기만 함 → 저장 · 올림 없음 · 나중에 올린 글도 저절로 뜸
   - 하비에르 러브로그는 안 섞음 · 비공개 글은 드림홈 잠금이 풀린 기기에서만 (data/luvlog/bang.json · bang-s.json)
   - 견주기: 글자 · 숫자만 남겨서 글을 B 자씩 잘라 두고, 턴을 한 칸씩 밀며 찾음 (띄어쓰기 · 따옴표 · 꾸밈이 달라도 됨) */
const B = 10, ROOT = new URL('../', import.meta.url), url = p => new URL(p, ROOT).href;
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const norm = s => String(s || '').normalize('NFC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
const rest = () => new Promise(r => setTimeout(r, 0));

// posts: [{ id, t, x: 본문 글 }] → 조각 표 { 조각: [글 번호…] }
export function index(posts) {
    const m = new Map();
    posts.forEach((p, n) => { const s = norm(p.x); for (let i = 0; i + B <= s.length; i += B) { const k = s.slice(i, i + B), a = m.get(k); if (!a) m.set(k, [n]); else if (a[a.length - 1] !== n) a.push(n); } });
    return m;
}
// 턴 글(내 말 · 답 따로) → 겹치는 글 번호 (많이 겹친 순 · 3개까지) · 내 말이나 답 하나가 절반 넘게 있거나 150자 넘게 겹치면
export function find(m, parts) {
    const best = {};
    for (const part of parts) {
        const s = norm(part), hit = {};
        for (let i = 0; i + B <= s.length; i++) { const a = m.get(s.substr(i, B)); if (a && a.length < 6) for (const n of a) { const h = hit[n] || (hit[n] = [0, -B]); if (i >= h[1] + B) { h[0] += B; h[1] = i; } } }
        for (const n in hit) { const c = hit[n][0]; if (c >= 150 || (c >= 40 && c >= s.length / 2)) best[n] = (best[n] || 0) + c; }
    }
    return Object.keys(best).sort((a, b) => best[b] - best[a]).slice(0, 3).map(Number);
}

let mem = null;
const js = p => fetch(url(p), { cache: 'no-cache' }).then(r => { if (!r.ok) throw Error(p); return r.json(); });
const load = repo => mem || (mem = (async () => {
    const no = d => () => d, priv = f => repo ? repo.readJSON('data/luvlog/' + f, {}).catch(no({})) : {};
    const [D, S, d, s] = await Promise.all([js('luvlog/blog.json'), js('luvlog/search.json'), priv('bang.json'), priv('bang-s.json')]);
    const posts = [...(D.posts || []).map(p => ({ id: p.id, t: p.t, x: S[p.id] })), ...((d && d.posts) || []).map(p => ({ id: p.id, t: p.t, x: (s || {})[p.id] }))].filter(p => p.x);
    return { posts, m: index(posts) };
})().catch(e => { mem = null; throw e; }));

/* box 안 턴들(.cv-t[data-tid])에 링크 달기 · 이미 본 턴은 건너뜀 · 화면이 바뀌면 그만둠 */
export async function mark(box, repo) {
    const by = new Map();
    box.querySelectorAll('.cv-t[data-tid]').forEach(el => { if (el.dataset.lv) return; el.dataset.lv = 1; const k = el.dataset.tid; if (!by.has(k)) by.set(k, []); by.get(k).push(el); });
    if (!by.size) return;
    let L; try { L = await load(repo); } catch (e) { by.forEach(els => els.forEach(el => delete el.dataset.lv)); return; }
    let t0 = performance.now();
    for (const els of by.values()) {
        if (performance.now() - t0 > 12) { await rest(); t0 = performance.now(); }
        if (!box.isConnected) return;
        const ns = find(L.m, els.map(el => (el.querySelector('.cv-x') || el).textContent)); if (!ns.length) continue;
        let at = els[els.length - 1]; while (at.nextElementSibling && at.nextElementSibling.matches('.cv-st, .cv-emo')) at = at.nextElementSibling;
        at.insertAdjacentHTML('afterend', `<div class="cv-luv">${ns.map(n => { const p = L.posts[n]; return `<a href="${esc(url('luvlog/') + '#' + p.id)}" target="_blank" rel="noopener"><small>러브로그에도 있어요</small><span>${esc(p.t || '(제목 없음)')}</span></a>`; }).join('')}</div>`);
    }
}
