/* 겹치는 턴 가져오기 (드림홈만 · 북마클릿 '겹치는 곳'에서 [가져오기]를 고른 곳만 · 안 고르면 이 파일은 안 불림)
   다른 드림홈 방에 이미 있는 턴 → 지금 백업하는 방으로 옮김 (원래 방에선 빠짐 = 중복은 늘 한 곳에만) · MAIN · 토끼굴 AU 는 안 건드림
   - pk.take = [[원래 방, 그 방 턴 id, pk.tt 번호]…] · pk.tt = 케덕에서 읽은 그 턴들 (새 방의 id · 시각은 이걸로 → 차례가 맞고 다음 백업 때 같은 턴으로 알아봄)
   - 넣기 · 빼기 · 색인이 커밋 하나 → 다 되거나 다 안 되거나 (도중에 끊겨도 글이 안 없어짐 · 되돌리기도 한 번)
   - 내가 고친 글 · 하트 · 형광펜 · 모은 글도 같이 · 화로 묶은 턴은 그대로 둠 (화가 비지 않게)
   - 원래 방 파일 went { 옮겨 간 방: { 예전 id: 새 id } } → 예전 링크(OOC 서랍 · 러브로그 …)가 옮긴 자리로 따라감 (caveduck.js openTurn)
   X = caveduck.js 가 넘겨 주는 것들 */
const cl = x => JSON.parse(JSON.stringify(x));
export async function take(pk, tl, X, onProg) {
    const T = pk.uuid, now = new Date().toISOString(), none = { rooms: {} };
    if (onProg) onProg('고른 곳에서 가져오는 중…', .93);
    const tt = (pk.tt || []).map(n => n && n.id != null && n.data ? Object.assign({ id: n.id, at: n.at || '', data: X.slim(n.data) }, n.up ? { up: n.up } : {}) : null);
    const locs = await X.locSigs(), src = {}, want = new Set(); let left = 0, ep = 0;
    const mAt = {}; Object.entries(locs).forEach(([u, o]) => { const a = mAt[u] = new Map(); o.f.forEach(([m, , ids]) => ids.forEach(i => a.set(i, m))); });
    (pk.take || []).forEach(x => {
        const u = String(x && x[0]), sid = String(x && x[1]), n = x && tt[x[2]], m = mAt[u] && mAt[u].get(sid);
        if (!n || u === T) return;
        if (!m) { left++; return; }   // 그새 없어졌거나 예전 형식(달 파일이 아닌 방)
        const a = (src[u] = src[u] || {}), b = (a[m] = a[m] || new Map()); if (!b.has(sid)) { b.set(sid, n); want.add(X.monthOf(n)); }
    });
    const us = Object.keys(src); if (!us.length) return { n: 0, left, ep, from: [] };
    const db = await X.posts(), rs = {}; us.forEach(u => { rs[u] = ((db && db.posts) || []).filter(p => p.cave && p.cave.room === u && !p.cave.src).map(p => p.cave); });
    const clips = await X.repo.readJSON(X.CLIPS, null).catch(() => null);
    const got = {}, epN = {}, sums = {}, tsum = {}, nid = {}, key = {}, heart = {}, tot = {}, mvs = {}, j = {}; let ttot = {}, out = null;
    const all = () => Object.values(got).flat();
    // 1. 원래 방에서 꺼냄
    us.forEach(u => Object.keys(src[u]).forEach(m => { j[X.monthPath(u, m)] = { fallback: null, mutate(cur) {
        cur = cur && Array.isArray(cur.turns) ? cur : { turns: [] }; const k = u + '|' + m, g = got[k] = []; epN[k] = 0;
        cur.turns = cur.turns.filter(t => {
            const n = src[u][m].get(String(t.id)); if (!n) return true;
            const h = X.hOf(t); if (!(h && h === X.hOf(n)) && String(t.id) !== String(n.id)) return true;   // 진짜 같은 턴일 때만
            const tk = X.tKey(t); if (rs[u].some(r => tk >= r.k1 && tk <= r.k2)) { epN[k]++; return true; }
            g.push({ u, s: t, n }); return false;
        });
        (sums[u] = sums[u] || {})[m] = X.sumOf(cur.turns); return cur;
    } }; }));
    // 2. 이 방에 넣음
    [...want].forEach(m => { j[X.monthPath(T, m)] = { fallback: null, mutate(cur) {
        cur = cur && Array.isArray(cur.turns) ? cur : { turns: [] };
        const byId = new Map(cur.turns.map(t => [String(t.id), t])), byH = new Map(cur.turns.map(t => [X.hOf(t), t]).filter(x => x[0]));
        all().filter(x => X.monthOf(x.n) === m).forEach(({ u, s, n }) => {
            let b = cl(s); b.id = n.id; if (n.at) b.at = n.at;
            const h = X.hOf(n);
            if (h && h === X.hOf(s)) { b.data = cl(n.data); if (n.up) b.up = n.up; } else { const q = { turns: [b] }; X.mergeInto(q, [cl(n)], now, null); b = q.turns[0]; }
            const ex = byId.get(String(n.id)) || h && byH.get(h);
            if (!ex) { cur.turns.push(b); byId.set(String(b.id), b); if (h) byH.set(h, b); }
            else { if (ex.edit && b.edit && JSON.stringify(ex.edit) !== JSON.stringify(b.edit)) ex.prev = (ex.prev || []).concat([{ data: b.data, edit: b.edit, got: b.got }]); Object.keys(b).forEach(k => { if (!(k in ex)) ex[k] = b[k]; }); }
            const e = ex || b; nid[u + '|' + s.id] = String(e.id); key[u + '|' + s.id] = X.tKey(e);
        });
        X.mergeInto(cur, [], now, null);   // 차례 맞추기
        tsum[m] = X.sumOf(cur.turns); return cur;
    } }; });
    // 3. 방 정보
    us.forEach(u => { j[X.roomPath(u)] = { fallback: null, mutate(cur) {
        cur = cur || { uuid: u }; const ids = all().filter(x => x.u === u).map(x => String(x.s.id)); heart[u] = {};
        cur.months = Object.assign({}, cur.months || {}, sums[u]); if (ids.length) cur.updated_at = now;
        const w = {};
        ids.forEach(i => { if (cur.hearts && cur.hearts[i]) { heart[u][i] = cur.hearts[i]; delete cur.hearts[i]; } w[i] = nid[u + '|' + i]; });
        if (ids.length) { cur.went = cur.went || {}; cur.went[T] = Object.assign(cur.went[T] || {}, w); }
        if (cur.mv) { X.mvPut(cur, ids.map(i => [i, '', ''])); mvs[u] = X.mvSum(cur.mv); }
        tot[u] = X.totOf(cur.months); return cur;
    } }; });
    j[X.roomPath(T)] = { fallback: null, mutate(cur) {
        cur = cur || { uuid: T }; cur.months = Object.assign({}, cur.months || {}, tsum); cur.updated_at = now;
        us.forEach(u => Object.entries(heart[u] || {}).forEach(([i, h]) => { const id = nid[u + '|' + i]; cur.hearts = cur.hearts || {}; if (!cur.hearts[id]) cur.hearts[id] = Object.assign({}, h, { k: key[u + '|' + i] }); }));
        // 예전에 여기서 나갔던 턴이 돌아옴
        if (cur.went) { all().forEach(({ u, s }) => { const w = cur.went[u]; if (w) Object.keys(w).forEach(o => { if (w[o] !== String(s.id)) return; delete w[o]; const id = nid[u + '|' + s.id]; if (o !== id) (cur.went[T] = cur.went[T] || {})[o] = id; }); }); Object.keys(cur.went).forEach(u => { if (!Object.keys(cur.went[u]).length) delete cur.went[u]; }); if (!Object.keys(cur.went).length) delete cur.went; }
        ttot = X.totOf(cur.months); return cur;
    } };
    const move = () => { const ok = new Set(all().map(x => x.u + '|' + x.s.id)); return x => { const k = x && x.room + '|' + x.tid; if (!x || !ok.has(k)) return; x.room = T; x.tid = nid[k]; delete x.mg; }; };
    // 4. 색인 (턴 수 · 형광펜 · 작업 타임라인)
    j[X.IDX] = { fallback: none, mutate(cur) {
        cur = cur || {}; const R = cur.rooms = cur.rooms || {}, from = [];
        us.forEach(u => {
            const n = all().filter(x => x.u === u), r = R[u]; if (!n.length) return;
            from.push([X.placeName(cur, u), n.length, 'b/' + T + '/' + nid[u + '|' + n[0].s.id]]);
            if (r) { Object.assign(r, tot[u]); if (mvs[u]) X.mvIdx(r, mvs[u]); if (!tot[u].count) r.hide = 1; }   // 다 가져와서 빈 방은 목록에서만 뺌
        });
        if (from.length) {
            const r = R[T] = Object.assign({}, R[T] || {}, ttot, { at: now }); delete r.hide;
            (cur.hl || []).forEach(move());
            const log = cur.log = Array.isArray(cur.log) ? cur.log : []; const me = y => y.t === tl.t && y.u === tl.u && y.v === tl.v && y.a === tl.a && y.n === tl.n && !y.tk; let x = tl && log.slice().reverse().find(me);
            if (!x && tl) cur.log = X.tlPush(log, [x = Object.assign({}, tl)]);
            if (x) { x = cur.log.slice().reverse().find(me) || x; x.tk = from; x.tot = ttot.count; delete x.z; }
        }
        out = from; return cur;
    } };
    if (clips && (clips.items || []).some(x => x && src[x.room])) j[X.CLIPS] = { fallback: { items: [] }, mutate(cur) { cur = cur && Array.isArray(cur.items) ? cur : { items: [] }; cur.items.forEach(move()); return cur; } };
    await X.repo.commit('케덕 겹치는 턴 가져오기', {}, j, onProg && onProg.wait);
    ep = Object.values(epN).reduce((a, b) => a + b, 0);
    return { n: all().length, ep, left, from: out || [], tot: ttot.count };
}
