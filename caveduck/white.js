/* MAIN: 갠홈(white) 저장소의 케덕 백업을 그대로 읽고 씀
   - 데이터는 white 한 곳뿐 → 갠홈에서 고치든 여기서 고치든 같은 파일 (양쪽 동기화 · 두 번 올릴 일 없음)
   - white 는 잠겨 있음(암호화) → 이 기기에서 white 비밀번호를 한 번 넣으면 키를 기억 (IndexedDB · 비밀번호 자체는 저장 안 함)
   - 고치기(형광펜 · 하트 · 고친 글 …)는 white 용 GitHub 토큰이 있어야 (이 기기 localStorage white_gh_token) */
const OWNER = 'usagiarchiving', NAME = 'white', BRANCH = 'main';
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
async function open(bytes) {
    if (!V().isSealed(bytes)) return bytes;
    if (!key) throw new Error('white 잠금을 먼저 풀어 주세요');
    return V().open(key, bytes);
}
// 읽기 · 쓰기 · 커밋은 드림홈과 같은 틀(ghdb.js Repo) · 다른 점(계정 · 토큰 · 잠금 키)만 넘김
const repo = window.ghdb.makeRepo({
    owner: OWNER, name: NAME, label: 'white',
    token: tok,
    onBadToken: () => setTok(''),
    denyMsg: '이 토큰엔 white 저장소 쓰기 권한이 없어요. 자물쇠 → 갠홈 칸에 usagiarchiving 계정에서 만든 토큰(저장소 white · Contents 읽기/쓰기)을 넣어 주세요.',
    openText: async b => td.decode(await open(b)),
    seal: async (p, t) => (key && priv(p)) ? V().sealText(key, t) : t,
    sealBytes: async (p, b) => (key && (!p || priv(p))) ? V().sealBytes(key, b) : b,
    guard() {
        if (!tok()) throw new Error('white 토큰이 없어요');
        if (!key && cfg !== false) throw new Error('white 잠금을 먼저 풀어 주세요');   // 잠긴 저장소에 평문으로 쓰지 않게
    }
});

async function getCfg() {
    if (!cfg) { const r = await nfetch(RAW + 'vault.json?t=' + Date.now()); cfg = r.ok ? await r.json() : false; }
    return cfg;
}
export const white = {
    name: 'white', base: 'minjung/caveduck/', repo,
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
