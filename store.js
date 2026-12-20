/* ==========================================================================
   store.js — 데이터 저장소 엔진 (공통 엔진 · bang · white 같이 씀, 복사본 금지)
   - 기록을 코드 저장소 밖, 목적별 데이터 저장소에 나눠 둠 (white-hasion-1, bang-ooc-1 …)
   - 어느 목적이 몇 번 저장소를 쓰는지 = 코드 저장소의 data/stores.json (잠김 · 로테이션 워크플로가 고침)
       { v: 1,
         limits: { warn: 650, prepare: 750, min: 780, max: 880, ceil: 900, days: 14 },   ← MB · days = 몇 일 뒤를 내다볼지
         kinds: { <목적>: { prefix: 'white-hasion-', cur: 1,
                            repos: [ { n: 1, from: '0000-00' }, { n: 2, from: '2027-03' } ],   ← 그 달부터 그 저장소
                            moved: { '2026-08': 2 } } },                                     ← 닫힌 저장소에서 옮겨 온 달
         hist: { <저장소 이름>: [ ['2026-12-20', 123.4], … ] },                              ← 로테이션이 잰 크기(MB)
         notices: { <목적>: { id, kind, n, stage: 'soon' | 'ready', resolved } } }            ← 새 저장소 공지 (목적마다)
   - 파일 이름에 YYYY-MM 이 있으면 그 달이 있는 저장소, 없으면(상태 파일) 지금 저장소
   - 닫힌 저장소의 기록을 지울 땐 그 저장소는 안 건드리고 지금 저장소 tombs.json 에 삭제 표시만 (읽을 때 뺌 · store-clean 이 모아서 진짜로 지움)
   - paths: [{ from: 'minjung/letters.json', kind: 'hasion', to: 'letters.json' }, { from: 'minjung/caveduck/', kind: 'caveduck', to: '' }]
       화면 · 봇은 옛 경로 그대로 쓰고, ghdb 가 여기서 길을 바꿈 (from 이 / 로 끝나면 폴더 전체 · on: false 면 아직 옛 자리)
   - stores.json 이 없으면 enabled = false → 부르는 쪽은 예전 경로 그대로
   쓰기: const S = await (await import('https://xn--oi3b.love/store.js?v=1')).open();  S.enabled && S.read('hasion', 'chat/2026-12.json', [])
   ========================================================================== */

const TOMBS = 'tombs.json', DAY_START_H = 4, PART_MAX = 1024 * 1024;
const MONTH_RE = /(?:^|[\/_.-])(\d{4}-\d{2})(?=[\/_.-]|$)/;

// 파일 이름 속 달 ('' = 달 없음 · 상태 파일)
export function monthOf(file) { const m = MONTH_RE.exec(String(file || '')); return m ? m[1] : ''; }

// 지금 달 (한국 시간 · 하루 시작 새벽 4시 · letter.py DAY_START_H 와 같게)
export function month(d) {
    const t = (d ? new Date(d) : new Date()).getTime() + 9 * 3600e3 - DAY_START_H * 3600e3;
    return new Date(t).toISOString().slice(0, 7);
}

// 조각 고르기: sizes = 그 달 조각들 바이트 [1번, 2번 …] · add = 이번에 늘어날 바이트 → 쓸 조각 번호 (1부터)
export function pickPart(sizes, add, max) {
    sizes = sizes || []; max = max || PART_MAX;
    if (!sizes.length) return 1;
    return sizes[sizes.length - 1] + (add || 0) > max ? sizes.length + 1 : sizes.length;
}

// 삭제 표시 반영: id 가 ids 에 든 줄 빼기 (맨 위 배열 · 한 단계 안쪽 배열)
export function filterIds(data, ids) {
    if (!ids || !ids.length || data == null) return data;
    const gone = new Set(ids.map(String));
    const keep = a => a.filter(x => !(x && typeof x === 'object' && x.id != null && gone.has(String(x.id))));
    if (Array.isArray(data)) return keep(data);
    if (typeof data === 'object') {
        const out = {};
        for (const k in data) out[k] = Array.isArray(data[k]) ? keep(data[k]) : data[k];
        return out;
    }
    return data;
}

// 읽기 쉬운 저장 모양 (풀었을 때): 맨 위 칸마다 한 줄 · 기록 배열은 기록 하나에 한 줄 (세 단계 안쪽까지)
//   { "v":1, "kind":"chat", "month":"2026-12",
//     "items":[ {…},
//               {…} ] }   ← 줄 단위로 바로 복사 · 내보내기 · store.py stringify 와 같은 결과
export function stringify(v) { return ser(v, 0) + '\n'; }
function isRecs(a) { return Array.isArray(a) && a.length > 0 && a.every(x => x && typeof x === 'object' && !Array.isArray(x)); }
function ser(v, d) {
    if (d <= 2 && isRecs(v)) return '[\n' + v.map(x => JSON.stringify(x)).join(',\n') + '\n]';
    if (d < 2 && v && typeof v === 'object' && !Array.isArray(v)) {
        const ks = Object.keys(v).filter(k => v[k] !== undefined && typeof v[k] !== 'function');
        if (!ks.length) return '{}';
        return '{\n' + ks.map(k => JSON.stringify(k) + ':' + ser(v[k], d + 1)).join(',\n') + '\n}';
    }
    return JSON.stringify(v);
}

/* ---------------- 큰 파일 나누기 (칸별 · 달별 조각) ----------------
   길(paths)에 split: { "chat": "list", "status.talk": "list", "days": "dates" } 가 있으면
   letters.json 한 파일을 바탕(letters.json · _split 목록) + 조각(letters/chat/2026_12.json …) 으로 나눠 저장.
   - list: 기록 배열 · 기록의 at 달로 이어진 묶음마다 조각 (순서 그대로) · 지난달보다 옛 앞부분은 old 하나로
   - dates: '2026-12-20' 같은 날짜 칸 사전 · 달마다 조각 · 지난달보다 옛 날짜는 old · 날짜 아닌 칸은 바탕에 그대로
   - 저장할 땐 바뀐 조각 + 바탕만 다시 씀 (대화 하나 붙여도 이번 달 조각만) → 저장소가 천천히 참
   - 조각 이름은 2026_12 (밑줄) → 달 파일로 안 보여서 바탕과 늘 같은 저장소에 있고 로테이션 때 같이 옮겨 감
   - store.py split_doc / join_doc 와 같은 결과 */
const MONTH_AT = /^(\d{4})-(\d{2})/, CHUNK = 32, HASHN = 16;
// FNV-1a 32비트 (UTF-8) · store.py fnv 와 같음
export function fnv(str) { let h = 0x811c9dc5; for (const b of new TextEncoder().encode(str)) { h ^= b; h = Math.imul(h, 0x01000193) >>> 0; } return h >>> 0; }
// 길 하나에서 이 파일의 split 규칙 (파일 길: split · 폴더 길: splitFiles [{ re, split }])
export function splitFor(r, rel) {
    if (r.split) return r.split;
    for (const f of r.splitFiles || []) if (new RegExp(f.re).test(rel)) return f.split;
    return null;
}
function prevMonth(m) { let [y, mm] = m.split('-').map(Number); mm -= 1; if (!mm) { y -= 1; mm = 12; } return y + '-' + String(mm).padStart(2, '0'); }
function getAt(o, key) { const ks = key.split('.'); let v = o; for (const k of ks) { if (!v || typeof v !== 'object') return undefined; v = v[k]; } return v; }
export function partFile(file, key, name) { return String(file).replace(/\.json$/, '') + '/' + key + '/' + name + '.json'; }
export function splitDoc(doc, spec, cur) {
    if (!doc || typeof doc !== 'object' || Array.isArray(doc) || !spec) return { base: doc, parts: {} };
    const prev = prevMonth(cur || month()), base = Object.assign({}, doc), parts = {}, idx = {};
    delete base._split;
    for (const key of Object.keys(spec)) {
        const v = getAt(doc, key);
        if (v === undefined) continue;
        const mode = spec[key], names = [];
        const put = (name, val) => { let n = name, i = 2; while (names.includes(n)) n = name + '~' + i++; names.push(n); parts[key + '/' + n] = val; };
        if (mode === 'chunks' && Array.isArray(v)) {   // 길이로 나눔: 기록 id 해시로 경계 (중간에 넣거나 고쳐도 그 묶음만 바뀜)
            let run = [], nm = 'p0';
            v.forEach((x, i) => {
                const id = x && typeof x === 'object' && x.id != null ? String(x.id) : '';
                if (i > 0 && id && fnv(id) % CHUNK === 0) { put(nm, run); run = []; nm = 'p' + fnv(id).toString(36); }
                run.push(x);
            });
            if (run.length || !names.length) put(nm, run);
        } else if (mode === 'hash' && v && typeof v === 'object' && !Array.isArray(v)) {   // 큰 사전: 칸 이름 해시로 16묶음 (하나 늘면 그 묶음만)
            const by = {};
            for (const k of Object.keys(v)) (by[fnv(k) % HASHN] = by[fnv(k) % HASHN] || {})[k] = v[k];
            Object.keys(by).map(Number).sort((a, b) => a - b).forEach(i => put('h' + i, by[i]));
        } else if (mode === 'list' && Array.isArray(v)) {
            const mOf = x => { const m = x && typeof x === 'object' && MONTH_AT.exec(String(x.at || '')); return m ? m[1] + '-' + m[2] : ''; };
            let cut = v.findIndex(x => { const m = mOf(x); return !m || m >= prev; });
            if (cut < 0) cut = v.length;
            if (cut > 0) put('old', v.slice(0, cut));
            let run = null, rm = '';
            for (let i = cut; i < v.length; i++) {
                const m = mOf(v[i]) || rm || cur || month();
                if (!run || m !== rm) { if (run) put(rm.replace('-', '_'), run); run = []; rm = m; }
                run.push(v[i]);
            }
            if (run) put(rm.replace('-', '_'), run);
        } else if (mode === 'dates' && v && typeof v === 'object' && !Array.isArray(v)) {
            const old = {}, per = {}, rest = {};
            for (const k of Object.keys(v)) {
                const m = MONTH_AT.exec(k), mm = m ? m[1] + '-' + m[2] : '';
                if (!mm) rest[k] = v[k]; else if (mm < prev) old[k] = v[k]; else (per[mm] = per[mm] || {})[k] = v[k];
            }
            if (Object.keys(old).length) put('old', old);
            Object.keys(per).sort().forEach(m => put(m.replace('-', '_'), per[m]));
            if (!names.length) continue;   // 날짜 칸이 없으면 나누지 않음
            setRest(base, key, Object.keys(rest).length ? rest : undefined);
            idx[key] = names; continue;
        } else continue;
        setRest(base, key, undefined);
        idx[key] = names;
    }
    if (Object.keys(idx).length) base._split = idx;
    return { base, parts };
}
function setRest(base, key, val) {   // 바탕에서 그 칸 빼기 (status.talk → status 를 복사해서 talk 만)
    const ks = key.split('.');
    let o = base;
    for (let i = 0; i < ks.length - 1; i++) { o[ks[i]] = Object.assign({}, o[ks[i]]); o = o[ks[i]]; }
    if (val === undefined) delete o[ks[ks.length - 1]]; else o[ks[ks.length - 1]] = val;
}
// parts: { 'chat/2026_12': 값 … } (없는 조각이 있으면 오류 · 반쪽 데이터로 저장하지 않게)
export function joinDoc(base, parts, spec) {
    if (!base || typeof base !== 'object' || !base._split) return base;
    const out = JSON.parse(JSON.stringify(base));
    delete out._split;
    for (const key of Object.keys(base._split)) {
        const vals = base._split[key].map(n => { const v = parts[key + '/' + n]; if (v === undefined) throw new Error('조각이 없어요: ' + key + '/' + n); return v; });
        const mode = (spec && spec[key]) || (Array.isArray(vals[0]) ? 'list' : 'dates');
        const ks = key.split('.');
        let o = out;
        for (let i = 0; i < ks.length - 1; i++) { if (!o[ks[i]] || typeof o[ks[i]] !== 'object') o[ks[i]] = {}; o = o[ks[i]]; }
        const last = ks[ks.length - 1];
        o[last] = mode === 'list' || mode === 'chunks' ? [].concat(...vals) : Object.assign({}, ...vals, o[last] || {});
    }
    return out;
}

// 길 목록: paths (엔진 4부터) + paths2 (엔진 5부터 · 나눠 저장 split 처럼 옛 엔진이 잘못 읽으면 안 되는 길)
//   need: 이 엔진 번호보다 크면 건너뜀 (앞으로 바뀔 때 옛 화면이 엉뚱하게 따라가지 않게)
export const VER = 8;
export function allPaths(S) { return [].concat((S && S.paths) || [], (S && S.paths2) || []).filter(r => !(r.need > VER)); }

// 목적 k 의 파일이 있는 저장소 번호
export function whereIn(S, k, file) {
    const K = S.kinds[k], m = monthOf(file);
    if (!m) return K.cur;
    if (K.moved && K.moved[m]) return K.moved[m];
    let n = K.repos[0].n;
    for (const r of K.repos) if (r.from <= m) n = r.n;
    return n;
}

// 옛 경로 → { kind, file } (데이터 저장소 안 경로) · 길 바꿀 것 없으면 null
export function routeIn(S, path) {
    for (const r of allPaths(S)) {
        if (r.on === false) continue;
        const dir = r.from.slice(-1) === '/';
        if (dir && path.indexOf(r.from) === 0 && (r.skip || []).some(s => path.slice(r.from.length).indexOf(s) === 0)) continue;   // 폴더 안 남겨 둘 곳 (엔진 8 · 예: 케덕 ai/ 는 코드 저장소에)
        if (dir ? path.indexOf(r.from) === 0 : path === r.from)
            return { kind: r.kind, file: dir ? (r.to || '') + path.slice(r.from.length) : (r.to || r.from), split: splitFor(r, dir ? path.slice(r.from.length) : '') };
    }
    return null;
}
// 데이터 저장소 안 경로 → 옛 경로 (실시간 알림을 옛 경로로 보낼 때)
export function unrouteIn(S, kind, file) {
    for (const r of allPaths(S)) {
        if (r.on === false || r.kind !== kind) continue;
        if (r.from.slice(-1) === '/') { const to = r.to || ''; if (file.indexOf(to) === 0) return r.from + file.slice(to.length); }
        else if (file === (r.to || r.from)) return r.from;
        else if (r.split && file.indexOf(String(r.to || r.from).replace(/\.json$/, '') + '/') === 0) return r.from;   // 조각 → 원래 파일
    }
    return null;
}

class Store {
    constructor(cfg) {
        cfg = cfg || {};
        this.g = cfg.ghdb || window.ghdb;
        this.code = cfg.code || this.g.repoName;      // 코드 저장소 (stores.json 있는 곳)
        this.path = cfg.path || 'data/stores.json';
        this.S = null; this.tc = {};
    }
    get enabled() { return !!this.S; }
    async load(force) {
        if (this.S && !force) return this.S;
        const S = await this.g.repo(this.code).readJSON(this.path, null);
        this.S = S && S.kinds ? S : null;
        this.at = Date.now();
        return this.S;
    }
    // 목록을 20초마다 다시 읽음 (열려 있던 화면도 길 바꾸기를 곧 따라가게)
    async fresh() {
        if (Date.now() - (this.at || 0) > 20e3) { try { await this.load(true); } catch (e) { console.warn('[store]', e); } }
        return this;
    }
    K(k) { const K = this.S && this.S.kinds[k]; if (!K) throw new Error('저장소 목록에 없는 종류: ' + k); return K; }
    name(k, n) { const K = this.K(k); return K.prefix + (n || K.cur); }
    where(k, file) { this.K(k); return whereIn(this.S, k, file); }
    repo(k, n) { return this.g.repo(this.name(k, n)); }
    route(path) { return this.S ? routeIn(this.S, path) : null; }
    unroute(k, file) { return unrouteIn(this.S, k, file); }
    // 실시간 알림용: 길이 바뀐 목적들의 지금 저장소 이름
    liveRepos() {
        const ks = {};
        allPaths(this.S).forEach(r => { if (r.on !== false) ks[r.kind] = 1; });
        return Object.keys(ks).map(k => ({ kind: k, name: this.name(k) }));
    }

    // 지금 저장소의 삭제 표시 (30초 기억)
    async tombs(k, fresh) {
        const c = this.tc[k];
        if (c && !fresh && Date.now() - c.at < 30e3) return c.list;
        const T = await this.repo(k).readJSON(TOMBS, { list: [] });
        const list = (T && T.list) || [];
        this.tc[k] = { at: Date.now(), list: list };
        return list;
    }
    // 나눠 저장한 파일 읽기 (바탕 + 조각 합침) · 없으면 none
    async readDoc(k, file, spec, none) {
        const base = await this.read(k, file, none);
        if (base === none || !spec || !base || !base._split) return base;
        return joinDoc(base, (await this.readParts(k, file, base)).vals, spec);
    }
    async readParts(k, file, base, repo, at) {
        const keys = [], out = { vals: {}, texts: {} }, NO = {};
        Object.keys((base && base._split) || {}).forEach(key => base._split[key].forEach(n => keys.push([key, n])));
        const vals = await Promise.all(keys.map(([key, n]) => { const f = partFile(file, key, n); return repo ? repo.readJSON(f, NO, at) : this.read(k, f, NO); }));
        keys.forEach(([key, n], i) => { if (vals[i] !== NO) { out.vals[key + '/' + n] = vals[i]; out.texts[key + '/' + n] = stringify(vals[i]); } });
        return out;
    }
    // 나눠 저장: 지금 값을 합쳐 읽고 → 고치고 → 다시 나눠서 바뀐 조각 + 바탕만 커밋 하나로 (repo.commitFiles · 그 사이 누가 쓰면 처음부터)
    //   first(): 데이터 저장소에 아직 없을 때 쓸 옛 내용 · 돌려줌 { before, after }
    async writeDoc(k, file, spec, mutate, message, first) {
        await this.load();
        const repo = this.repo(k, this.where(k, file)), NO = {}, out = {};
        if (!repo.commitFiles) throw new Error('이 화면의 저장 코드가 옛 버전이에요. 새로고침해 주세요.');
        await repo.commitFiles(message, async head => {
            const base = await repo.readJSON(file, NO, head);
            let cur, old = { texts: {} }, baseText = null;
            if (base === NO) cur = await first();
            else { old = await this.readParts(k, file, base, repo, head); cur = joinDoc(base, old.vals, spec); baseText = stringify(base); }
            out.before = cur;
            const next = mutate(JSON.parse(JSON.stringify(cur == null ? null : cur)));
            out.after = next;
            const sp = splitDoc(next, spec, month()), files = {};
            Object.keys(sp.parts).forEach(key => { const t = stringify(sp.parts[key]), i = key.indexOf('/'); if (old.texts[key] !== t) files[partFile(file, key.slice(0, i), key.slice(i + 1))] = t; });
            const bt = stringify(sp.base);
            if (bt !== baseText) files[file] = bt;
            return files;
        });
        return out;
    }
    async read(k, file, fallback) {
        await this.load();
        const n = this.where(k, file), nm = this.name(k, n);
        const d = await this.repo(k, n).readJSON(file, fallback);
        if (n === this.K(k).cur) return d;
        const ids = [];
        (await this.tombs(k)).forEach(t => { if (t.r === nm && t.p === file) (t.ids || []).forEach(i => ids.push(i)); });
        return filterIds(d, ids);
    }
    // 고치기: mutate(지금 값) → 새 값 · 닫힌 저장소의 달이면 그 달 파일만 지금 저장소로 옮겨서 고침
    async write(k, file, mutate, message, fallback) {
        await this.load();
        const K = this.K(k), n = this.where(k, file), j = {};
        if (n === K.cur) {
            j[file] = { fallback: fallback, mutate: mutate, text: stringify };
            return this.repo(k).commit(message, {}, j);
        }
        const old = await this.read(k, file, fallback);
        j[file] = { fallback: old, mutate: mutate, text: stringify };
        const out = await this.repo(k).commit(message, {}, j);
        await this.setMoved(k, monthOf(file), K.cur);
        return out;
    }
    async setMoved(k, m, n) {
        const self = this, j = {};
        j[this.path] = { fallback: this.S, mutate: function (S) {
            S = S && S.kinds ? S : self.S;
            const K = S.kinds[k]; K.moved = K.moved || {}; K.moved[m] = n;
            self.S = S; return S;
        } };
        return this.g.repo(this.code).commit('저장소 목록: 달 옮김', {}, j);
    }
    // 지우기 표시: 닫힌 저장소 파일이면 true (표시만 남김) · 지금 저장소 파일이면 false (부르는 쪽이 그냥 고치면 됨)
    async tomb(k, file, ids) {
        await this.load();
        const n = this.where(k, file);
        if (n === this.K(k).cur || !ids || !ids.length) return false;
        const row = { r: this.name(k, n), p: file, ids: ids.map(String), at: new Date().toISOString() }, j = {};
        j[TOMBS] = { fallback: { list: [] }, text: stringify, mutate: function (T) { T = T && T.list ? T : { list: [] }; T.list.push(row); return T; } };
        await this.repo(k).commit('삭제 표시', {}, j);
        delete this.tc[k];
        return true;
    }

    // 새 저장소 공지 (브라우저마다 한 번 · '다시 안 보기' · 토큰이 새 저장소에 쓸 수 있으면 '해결' → 어디서도 안 뜸)
    async notice() {
        await this.load();
        // 지금 쓰는 데이터 저장소에 이 기기 토큰이 쓸 수 있는지 (고른 저장소만 토큰이면 새 저장소를 넣어야 함)
        if (this.S && this.g.hasToken()) {
            const miss = [];
            for (const r of this.liveRepos()) {
                try { const x = await this.g.repo(r.name).api('', { allow404: true }); if (!(x && x.permissions && x.permissions.push)) miss.push(r.name); } catch (e) { miss.push(r.name); }
            }
            if (miss.length) {
                showBar('이 기기 GitHub 토큰으로는 ' + miss.join(', ') + ' 에 저장할 수 없어요. GitHub → Settings → Developer settings → Fine-grained tokens → 이 토큰 → Repository access 에 추가해 주세요 (Contents 읽기 · 쓰기).', null);
                return;
            }
        }
        const all = (this.S && this.S.notices) || {};
        const N = Object.keys(all).map(k => all[k]).find(x => x && !x.resolved);
        if (!N) return;
        const nm = this.name(N.kind, N.n), key = 'store-notice-' + N.id;
        if (N.stage === 'ready' && this.g.hasToken()) {
            let ok = false;
            try { const r = await this.g.repo(nm).api('', { allow404: true }); ok = !!(r && r.permissions && r.permissions.push); } catch (e) {}
            if (ok) {
                const self = this, j = {};
                j[this.path] = { fallback: this.S, mutate: function (S) { const x = S && S.notices && S.notices[N.kind]; if (x && x.id === N.id) x.resolved = true; self.S = S; return S; } };
                try { await this.g.repo(this.code).commit('저장소 공지 해결', {}, j); } catch (e) { console.warn('[store]', e); }
                return;
            }
        }
        try { if (localStorage.getItem(key)) return; } catch (e) {}
        const msg = N.stage === 'ready'
            ? '새 저장소 ' + nm + ' 가 생겼어요. GitHub 토큰 설정(Fine-grained tokens → 이 토큰 → Repository access)에 ' + nm + ' 를 추가해 주세요. 곧 기록이 그쪽에 저장돼요.'
            : '저장소가 곧 차요. 며칠 안에 ' + nm + ' 가 생기면 GitHub 토큰에 추가해 달라고 다시 알려 드릴게요.';
        showBar(msg, function () { try { localStorage.setItem(key, '1'); } catch (e) {} });
    }
}

function showBar(msg, never) {
    if (document.getElementById('store-bar')) return;
    const b = document.createElement('div');
    b.id = 'store-bar';
    b.style.cssText = 'position:fixed;left:12px;right:12px;bottom:12px;z-index:99999;padding:12px 14px;border-radius:12px;background:rgba(30,30,34,.92);color:#fff;font-size:13px;line-height:1.5;box-shadow:0 6px 24px rgba(0,0,0,.25);display:flex;gap:10px;align-items:flex-start';
    const t = document.createElement('div'); t.style.flex = '1'; t.textContent = msg;
    const btn = (label, fn) => { const x = document.createElement('button'); x.textContent = label; x.style.cssText = 'flex:none;background:none;border:1px solid rgba(255,255,255,.4);color:#fff;border-radius:8px;padding:3px 8px;font:inherit;cursor:pointer'; x.onclick = fn; return x; };
    b.appendChild(t);
    if (never) b.appendChild(btn('다시 안 보기', function () { never(); b.remove(); }));
    b.appendChild(btn('닫기', function () { b.remove(); }));
    document.body.appendChild(b);
}

export async function open(cfg) {
    const s = new Store(cfg);
    try { await s.load(); } catch (e) { console.warn('[store] 목록을 못 읽음', e); }
    return s;
}
