/* MAIN: 갠홈(white) 저장소의 케덕 백업을 그대로 읽고 씀
   - 데이터는 white 한 곳뿐 → 갠홈에서 고치든 여기서 고치든 같은 파일 (양쪽 동기화 · 두 번 올릴 일 없음)
   - white 는 잠겨 있음(암호화) → 이 기기에서 white 비밀번호를 한 번 넣으면 키를 기억 (IndexedDB · 비밀번호 자체는 저장 안 함)
   - 고치기(형광펜 · 하트 · 고친 글 …)는 white 용 GitHub 토큰이 있어야 (이 기기 localStorage white_gh_token) */
const OWNER = 'usagiarchiving', NAME = 'white', BRANCH = 'main';
const API = `https://api.github.com/repos/${OWNER}/${NAME}`;
const RAW = `https://raw.githubusercontent.com/${OWNER}/${NAME}/${BRANCH}/`;
const TK = 'white_gh_token', SCOPE = 'white-remote', CHECK = 'white-vault-ok';
const V = () => window.VaultCore;
const te = new TextEncoder(), td = new TextDecoder();
let key = null, cfg = null, loaded = null;

const tok = () => { try { return localStorage.getItem(TK) || ''; } catch (e) { return ''; } };
const setTok = t => { try { t ? localStorage.setItem(TK, t) : localStorage.removeItem(TK); } catch (e) {} };
// white vault-core 의 잠금 대상과 같게
const priv = p => /^(data|minjung|diary|myhome|capture)\//.test(p || '') && !/\.md$/i.test(p) && (p || '').indexOf('/assets/') < 0;
const nfetch = (u, o) => fetch(u, Object.assign({ cache: 'no-store' }, o || {}));
const headers = extra => Object.assign({ 'Accept': 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' }, tok() ? { Authorization: 'Bearer ' + tok() } : {}, extra || {});
const enc = p => p.split('/').map(encodeURIComponent).join('/');
const safeMsg = m => { const s = String(m || ''), i = s.indexOf(':'); return (i > 0 && i <= 12 ? s.slice(0, i) + ': ' : '') + '저장'; };   // 공개 저장소 · 내용은 안 남김
function b64(bytes) { let s = ''; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000)); return btoa(s); }

async function apiError(res, what) {
    let msg = ''; try { msg = (await res.json()).message || ''; } catch (e) {}
    if (res.status === 401) { setTok(''); msg = 'white 토큰이 올바르지 않거나 만료됐어요. 다시 넣어 주세요.'; }
    const er = new Error(what + ' 실패 (' + res.status + ') ' + msg); er.status = res.status; return er;
}
async function open(bytes) {
    if (!V().isSealed(bytes)) return bytes;
    if (!key) throw new Error('white 잠금을 먼저 풀어 주세요');
    return V().open(key, bytes);
}
const sealText = async (p, t) => (key && priv(p)) ? V().sealText(key, t) : t;
const sealBytes = async (p, b) => (key && (!p || priv(p))) ? V().sealBytes(key, b) : b;
function needTok() { if (!tok()) throw new Error('white 토큰이 없어요'); }

const repo = {
    name: 'white',
    async api(path, opts) {
        opts = opts || {};
        for (let attempt = 0; ; attempt++) {
            const res = await nfetch(API + path, { method: opts.method || 'GET', headers: headers(opts.body ? { 'Content-Type': 'application/json' } : {}), body: opts.body ? JSON.stringify(opts.body) : undefined });
            if ((res.status === 403 || res.status === 429) && attempt < 5) {
                const wait = Number(res.headers.get('retry-after')) || 20 * (attempt + 1);
                let txt = ''; try { txt = await res.clone().text(); } catch (e) {}
                if (res.status === 429 || /rate limit/i.test(txt)) { if (opts.onWait) opts.onWait(wait); await new Promise(r => setTimeout(r, wait * 1000)); continue; }
            }
            if (opts.allow404 && res.status === 404) return null;
            if (!res.ok) throw await apiError(res, 'white' + path);
            return res.status === 204 ? null : res.json();
        }
    },
    // 토큰 있으면 API 최신본 · 없으면 공개 원본 주소 (몇 분 늦을 수 있음)
    async readText(path, atRef) {
        let r;
        if (tok()) {
            r = await nfetch(API + '/contents/' + enc(path) + '?ref=' + (atRef || BRANCH) + '&t=' + Date.now(), { headers: headers({ 'Accept': 'application/vnd.github.raw' }) });
            if (r.status === 404) return null;
            if (!r.ok) throw await apiError(r, path + ' 읽기');
        } else {
            r = await nfetch(RAW + enc(path) + '?t=' + Date.now());
            if (!r.ok) return null;
        }
        return td.decode(await open(new Uint8Array(await r.arrayBuffer())));
    },
    async readJSON(path, fallback, atRef) { const t = await this.readText(path, atRef); return t == null ? fallback : JSON.parse(t); },
    async readBytes(path) {
        const r = tok() ? await nfetch(API + '/contents/' + enc(path) + '?ref=' + BRANCH + '&t=' + Date.now(), { headers: headers({ 'Accept': 'application/vnd.github.raw' }) }) : await nfetch(RAW + enc(path) + '?t=' + Date.now());
        if (!r.ok) throw await apiError(r, path + ' 읽기');
        return new Uint8Array(await r.arrayBuffer());
    },
    async putBlob(bytes, onWait, path) {
        needTok();
        bytes = await sealBytes(path || null, bytes);
        return (await this.api('/git/blobs', { method: 'POST', body: { content: b64(bytes), encoding: 'base64' }, onWait })).sha;
    },
    commit(message, files, json, onWait, text) {
        const job = (this.queue || Promise.resolve()).then(() => this._commit(message, files, json, onWait, text));
        this.queue = job.catch(() => {});
        return job;
    },
    async _commit(message, files, json, onWait, text) {
        needTok();
        if (!key && cfg !== false) throw new Error('white 잠금을 먼저 풀어 주세요');   // 잠긴 저장소에 평문으로 쓰지 않게
        files = files || {}; json = json || {}; text = text || {};
        for (let attempt = 0; attempt < 4; attempt++) {
            const head = (await this.api('/git/ref/heads/' + BRANCH, { onWait })).object.sha;
            const jks = Object.keys(json), tks = Object.keys(text);   // 한꺼번에 (하나씩 기다리면 느림)
            const [cm, curs, txs] = await Promise.all([this.api('/git/commits/' + head, { onWait }), Promise.all(jks.map(p => this.readJSON(p, json[p].fallback, head))), Promise.all(tks.map(p => sealText(p, text[p])))]);
            const baseTree = cm.tree.sha, tree = [], results = {};
            for (const p in files) tree.push({ path: p, mode: '100644', type: 'blob', sha: files[p] });
            tks.forEach((p, i) => tree.push({ path: p, mode: '100644', type: 'blob', content: txs[i] }));
            jks.forEach((p, i) => { results[p] = json[p].mutate(JSON.parse(JSON.stringify(curs[i]))); });
            const sealed = await Promise.all(jks.map(p => sealText(p, JSON.stringify(results[p], null, 1) + '\n')));
            jks.forEach((p, i) => tree.push({ path: p, mode: '100644', type: 'blob', content: sealed[i] }));
            try {
                const t = await this.api('/git/trees', { method: 'POST', body: { base_tree: baseTree, tree }, onWait });
                const c = await this.api('/git/commits', { method: 'POST', body: { message: safeMsg(message), tree: t.sha, parents: [head] }, onWait });
                await this.api('/git/refs/heads/' + BRANCH, { method: 'PATCH', body: { sha: c.sha, force: false }, onWait });
                return results;
            } catch (e) {
                if ((e.status === 422 || e.status === 409) && attempt < 3) continue;
                throw e;
            }
        }
    }
};

async function getCfg() {
    if (!cfg) { const r = await nfetch(RAW + 'vault.json?t=' + Date.now()); cfg = r.ok ? await r.json() : false; }
    return cfg;
}
export const white = {
    name: 'white', base: 'minjung/caveduck/', letters: 'minjung/letters.json', repo,
    hasToken: () => !!tok(),
    setToken: t => setTok((t || '').trim()),
    // 이 기기에 기억한 키 꺼내기 → true: 바로 볼 수 있음
    async ready() {
        if (!loaded) loaded = (async () => {
            const c = await getCfg().catch(() => null);
            if (c === false) return true;   // white 가 안 잠겨 있으면 그냥
            key = await V().loadKey(SCOPE).catch(() => null);
            return !!key;
        })();
        const ok = await loaded; if (!ok) loaded = null;
        return ok;
    },
    async unlock(pw) {
        const c = await getCfg();
        if (!c) throw new Error('white 잠금 정보를 못 불러왔어요');
        let raw;
        try { raw = await V().unwrapWithPassword(c, pw); } catch (e) { throw new Error('비밀번호가 달라요'); }
        const k = await V().saveKey(SCOPE, raw);
        let ok = false; try { ok = (await V().openText(k, te.encode(c.check))) === CHECK; } catch (e) {}
        if (!ok) { await V().forgetKey(SCOPE).catch(() => {}); throw new Error('비밀번호가 달라요'); }
        key = k; loaded = Promise.resolve(true);
    },
    async lock() { key = null; loaded = null; await V().forgetKey(SCOPE).catch(() => {}); }
};
