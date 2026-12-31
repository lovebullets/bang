/* 케덕 북마크 3 이 열리자마자 새 턴 수를 보여 주게: 드림홈에 '지금 있는 턴' 목록을 잠가서 올려 둠 (드림홈만 · 부르는 곳 caveduck.js pubKnown · 읽는 곳 grab.js peek)
   - 올리는 곳 = 코드 저장소의 가지 cvd-known · known.txt 하나 (늘 새 커밋 하나로 덮음 → 기록이 안 쌓임 · main 이 아니라서 사이트 배포도 안 돎)
   - 내용 = 있는 곳(방 이름 · 달)마다 글 지문 · 턴 id (글 없음) · 그래도 전용 열쇠로 잠금 (AES-GCM) — 평문으로 올리지 말 것
   - 전용 열쇠 = data/caveduck/known-key.json (드림홈 비밀번호로 잠김) · 북마클릿엔 보내기 때 caveduck.io 창에만 건네거나 북마크 코드에 넣어 줌 · 이 목록 말고는 아무것도 못 여는 열쇠 */
export const REF = 'cvd-known', FILE = 'known.txt', TAG = 'CVDK1.';
const KEYF = 'data/caveduck/known-key.json';
const b64 = u => { let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s); };
let KEY = null;
export function key(repo) {   // 없으면 한 번 만듦 (두 기기가 같이 만들어도 먼저 것 하나)
    return KEY || (KEY = (async () => {
        const cur = await repo.readJSON(KEYF, null); if (cur && cur.k) return cur.k;
        const k = b64(crypto.getRandomValues(new Uint8Array(32)));
        return (await repo.commit('케덕 백업: 목록 열쇠', {}, { [KEYF]: { fallback: null, mutate: c => c && c.k ? c : { k } } }))[KEYF].k;
    })().catch(e => { KEY = null; throw e; }));
}
export async function seal(k, o) {
    const ck = await crypto.subtle.importKey('raw', Uint8Array.from(atob(k), c => c.charCodeAt(0)), 'AES-GCM', false, ['encrypt']), iv = crypto.getRandomValues(new Uint8Array(12));
    const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, ck, new TextEncoder().encode(JSON.stringify(o)))), all = new Uint8Array(12 + ct.length); all.set(iv); all.set(ct, 12);
    return TAG + b64(all);
}
// 바뀌었을 때만 올림 (마지막에 올린 것의 지문을 이 기기에 기억) · to = { ref 가지, file, mark, k 열쇠 } · o = 목록 (글 없음)
export async function post(repo, to, o) {
    const d = b64(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(o)))));
    try { if (localStorage.getItem(to.mark) === d) return false; } catch (e) {}
    const content = await seal(to.k, Object.assign({ v: 2, t: Date.now() }, o)), git = (p, body, method) => repo.api('/git/' + p, { method: method || 'POST', body });
    const tree = await git('trees', { tree: [{ path: to.file, mode: '100644', type: 'blob', content }] }), c = await git('commits', { message: '저장', tree: tree.sha, parents: [] });
    try { await git('refs/heads/' + to.ref, { sha: c.sha, force: true }, 'PATCH'); }
    catch (e) { if (e.status !== 422 && e.status !== 404) throw e; await git('refs', { ref: 'refs/heads/' + to.ref, sha: c.sha }); }   // 처음 = 가지 만들기
    try { localStorage.setItem(to.mark, d); } catch (e) {}
    return true;
}
// 케덕: w = [{ n 경로, r 주소 앞부분, h, i }] (caveduck.js placesOf) · lg = 대화방마다 전에 저장한 기록 (histOf)
export const put = async (repo, w, lg) => post(repo, { ref: REF, file: FILE, mark: 'bang_known_pub', k: await key(repo) }, { w, lg });
// 티팟 (luvlog/tp-known.js): 다른 가지 · 열쇠는 케덕 것에서 만든 딴 열쇠 → 티팟 창엔 티팟 목록만 풀리는 열쇠가 감
export const tpKey = async k => b64(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(k + '|tp'))));
