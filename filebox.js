/* ==========================================================================
   filebox.js — 파일 저장소(<사이트>-img-N · 공개 저장소 · 안은 전부 암호문) 다루기 (공통 엔진 · 갤러리 gallery.js · 브금 bgm-file.js 가 같이 씀)
   - boxRepo(이름) : 그 저장소에 쓰는 틀 (이미 잠근 바이트만 넘길 것 · 여기서는 잠그지 않음)
   - pickBox(목록에 적힌 용량) : 쓸 저장소 이름 (900MB 넘으면 다음 번호 · 사용자가 만들어 둬야 함)
   - fetchSealed(저장소, 경로, {owner, cache, keep, tries}) : 잠긴 그대로 받기 (기기 보관함 → 원본 주소 → 토큰 API)
   - squash(저장소, 지울 것) : 기록 없이 지금 남은 것만 한 장으로 (사진 저장소만 · 코드 저장소는 강제 push 금지 그대로)
   - 어느 사이트인지 = window.BANG_SITE (white 안 bang 엔진) → 없으면 ghdb 주인 (white 바깥 창 · bang)
   ========================================================================== */
const SP = window.BANG_SITE || {}, G = window.ghdb || {};
export const OWNER = SP.owner || G.owner || 'lovebullets';
export const PRE = SP.imgPre || (OWNER === 'usagiarchiving' ? 'white-img-' : 'bang-img-');
export const REPO_MAX = 900 * 1024 * 1024;
export const wait = ms => new Promise(r => setTimeout(r, ms));
export const hex = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), v => v.toString(16).padStart(2, '0')).join('');
export function tok() { try { return localStorage.getItem(SP.tokenKey || (OWNER === 'usagiarchiving' ? 'gh_token' : 'bang_gh_token')) || ''; } catch (e) { return ''; } }

const BOX = {};
export function boxRepo(name) {
    return BOX[name] || (BOX[name] = !window.ghdb.makeRepo ? window.ghdb.repo(name) : window.ghdb.makeRepo({   // white 바깥 창 ghdb 엔 makeRepo 가 없음 → 같은 계정 틀 (putBlob 셋째 칸 true = 안 잠금)
        name, owner: OWNER, label: '사진 저장소(' + name + ')', token: tok,
        sealBytes: (p, b) => b,   // 여기 오기 전에 이미 잠금
        denyMsg: '이 토큰엔 사진 저장소(' + name + ') 쓰기 권한이 없어요. GitHub 토큰 설정에서 ' + name + ' 에 Contents 읽기/쓰기를 넣어 주세요.'
    }));
}
export async function pickBox(sizes) {
    for (let i = 1; i < 100; i++) {
        const name = PRE + i;
        if (((sizes || {})[name] || 0) >= REPO_MAX) continue;
        const r = await boxRepo(name).api('', { allow404: true });
        if (!r) throw new Error('사진 저장소 ' + name + ' 이 없어요. GitHub(' + OWNER + ')에서 공개 저장소 ' + name + ' 을 README 넣어서 만들어 주세요');
        if ((r.size || 0) * 1024 < REPO_MAX) return name;   // GitHub 이 잰 크기도 같이 (브금 파일처럼 목록에 용량을 안 적는 것까지)
    }
    throw new Error('사진 저장소가 다 찼어요');
}
export const rawUrl = (repo, path, owner) => 'https://raw.githubusercontent.com/' + (owner || OWNER) + '/' + repo + '/main/' + path;
// 잠긴 파일 바이트: 기기 보관함(잠긴 그대로) → 원본 주소 → (토큰 있으면) API · 방금 올린 건 몇 번 기다렸다 다시
export async function fetchSealed(repo, path, o) {
    o = o || {};
    const owner = o.owner || OWNER, url = rawUrl(repo, path, owner), mine = owner === OWNER;
    let box = null;
    if (o.cache) try { box = await caches.open(o.cache); const hit = await box.match(url); if (hit) return new Uint8Array(await hit.arrayBuffer()); } catch (e) {}
    for (const w of [0, 2500, 6000, 12000]) {
        if (w) await wait(w);
        let b = null;
        try { const r = await fetch(url, { cache: w ? 'no-store' : 'default' }); if (r.ok) b = new Uint8Array(await r.arrayBuffer()); } catch (e) {}
        if (!b && mine && tok()) { try { b = await fetchApi(repo, path); } catch (e) {} }
        if (b && window.VaultCore.isSealed(b)) {
            if (box && o.keep !== false) box.put(url, new Response(b)).catch(() => {});   // 잠긴 그대로만 기기에 둠
            return b;
        }
    }
    throw new Error('파일을 못 받았어요');
}
async function fetchApi(repo, path) {
    const r = boxRepo(repo); if (r.fetchRaw) return r.fetchRaw(path);
    const x = await fetch(r.base + '/contents/' + path + '?ref=main&t=' + Date.now(), { cache: 'no-store', headers: { Accept: 'application/vnd.github.raw', Authorization: 'Bearer ' + tok() } });
    return x.ok ? new Uint8Array(await x.arrayBuffer()) : null;
}
export async function listTree(repo) {
    const head = await repo.api('/git/ref/heads/main');
    const c = await repo.api('/git/commits/' + head.object.sha);
    const t = await repo.api('/git/trees/' + c.tree.sha + '?recursive=1');
    const out = {}; (t.tree || []).forEach(e => { if (e.type === 'blob') out[e.path] = e.sha; });
    Object.defineProperty(out, '_head', { value: head.object.sha });
    return out;
}
// 기록 없이 한 장으로: 지울 파일을 뺀 지금 상태로 부모 없는 커밋 → 가지를 그걸로 (지운 파일은 어디에도 안 남음)
export async function squash(repo, shouldDel) {
    for (let k = 0; k < 3; k++) {
        const tree = await listTree(repo), head = tree._head;
        const del = Object.keys(tree).filter(shouldDel);
        const commit = await repo.api('/git/commits/' + head);
        const body = del.length ? { base_tree: commit.tree.sha, tree: del.map(p => ({ path: p, mode: '100644', type: 'blob', sha: null })) } : null;
        const nt = body ? await repo.api('/git/trees', { method: 'POST', body }) : { sha: commit.tree.sha };
        const nc = await repo.api('/git/commits', { method: 'POST', body: { message: '사진: 정리', tree: nt.sha, parents: [] } });
        const now = await repo.api('/git/ref/heads/main');
        if (now.object.sha !== head) continue;   // 그사이 다른 기기가 올렸으면 처음부터 다시
        await repo.api('/git/refs/heads/main', { method: 'PATCH', body: { sha: nc.sha, force: true } });
        return;
    }
    throw new Error('사진 저장소가 계속 바뀌어서 정리를 못 했어요 · 잠시 뒤 다시');
}
