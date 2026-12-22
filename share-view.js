/* ==========================================================================
   share-view.js — 공유한 공개글 한 장 화면 (공통 엔진 · bang · white 같이)
   - bang: 뱅.love/#카테고리/번호 (루트 index.html) · white: hasion.love/s/#카테고리/번호 (white s/index.html)
   - 읽는 것: 그 사이트의 평문 사본 pub/<번호>.json 만 (share.js 가 올림 · 잠긴 data/ 는 안 읽음)
     사이트에 아직 반영 전이면(공유 직후 1~2분) 저장소 원본(raw)에서 · 사진도 같게
   - 보이는 것: 보기 설정(보는 사람 기기에만 기억) · 제목 · 카테고리 · 날짜 · 설정(AU) · 본문
   - 부르는 법: (await import('https://xn--oi3b.love/share-view.js?v=1')).show({ n, base: 사이트 맨 위 주소, raw: 저장소 원본 주소 })
   ========================================================================== */
const ENG = new URL('./', import.meta.url).href;
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const CSS = `
html.pub, html.pub body { margin: 0; height: auto; min-height: 100%; background: #fff; color: #222; }
html.pub body { display: block; font-family: 'Pretendard Variable', Pretendard, -apple-system, BlinkMacSystemFont, 'Noto Sans KR', sans-serif; letter-spacing: normal; -webkit-text-size-adjust: 100%; }
html.pub[data-theme="dark"], html.pub[data-theme="dark"] body { background: #141416; color: #e8e8ea; }
.sh { max-width: 720px; margin: 0 auto; padding: 12px 20px 80px; box-sizing: border-box; }
.sh-top { display: flex; justify-content: flex-end; height: 30px; }
.sh-view { display: inline-flex; align-items: center; justify-content: center; width: 30px; height: 30px; padding: 0; border: 0; border-radius: 8px; background: transparent; color: #a1a1a6; cursor: pointer; -webkit-tap-highlight-color: transparent; }
html.pub[data-theme="dark"] .sh-view { color: #6e6e73; }
.sh-view:active { transform: scale(.93); }
.sh-view svg { width: 16px; height: 16px; }
.sh-title { margin: 6px 0 6px; font-size: 22px; font-weight: 700; line-height: 1.4; letter-spacing: -.02em; word-break: keep-all; }
.sh-info { margin: 0; font-size: 12.5px; color: #8e8e93; display: flex; flex-wrap: wrap; gap: 0 6px; }
.sh-info i { font-style: normal; opacity: .6; }
.sh-au { margin: 4px 0 0; font-size: 12.5px; color: #8e8e93; }
.sh-body { margin-top: 22px; }
.sh-msg { padding: 30vh 0; text-align: center; font-size: 13px; color: #8e8e93; }
.sh-body img { max-width: 100%; }
.sh-body .tx-html iframe { width: 100%; border: 0; display: block; }
.sh-body .tx-copy { float: right; font-size: 11px; border: 0; background: rgba(120,120,128,.14); color: inherit; border-radius: 999px; padding: 3px 9px; cursor: pointer; }
html.pub h4:has(+ .cv-vsets), html.pub .cv-vsets { display: none !important; }   /* 보기 설정 카드: 서버 저장 · 프사 올리기는 관리 화면에서만 */
html.pub .cv-vav { pointer-events: none; }`;
const SHIM = '<meta name="referrer" content="no-referrer"><base target="_blank">' +
    '<script>try{localStorage.getItem("x")}catch(e){(function(){var m={};try{Object.defineProperty(window,"localStorage",{value:{getItem:function(k){return k in m?m[k]:null},setItem:function(k,v){m[k]=String(v)},removeItem:function(k){delete m[k]},clear:function(){m={}}}})}catch(_){}})()}' +
    '(function(){var n=0,s=function(){if(++n>60)return;parent.postMessage({bangH:Math.max(document.documentElement.scrollHeight,document.body?document.body.scrollHeight:0)},"*")};' +
    'addEventListener("load",s);setTimeout(s,60);setInterval(function(){n=0},3000);try{new ResizeObserver(s).observe(document.documentElement)}catch(e){}})()<\/script>';

let O = null;
const fd = d => d ? d.replace(/-/g, '. ') : '';
// 사이트 주소 → 저장소 원본 (사이트에 아직 안 올라온 사진)
const toRaw = u => O && O.raw && O.base && typeof u === 'string' && u.indexOf(O.base + 'pub/') === 0 ? O.raw + u.slice(O.base.length) : '';
function home(html) { const h = document.getElementById('home') || document.body.appendChild(document.createElement('main')); h.outerHTML = '<main class="sh" id="home">' + html + '</main>'; }
function css(href) { return new Promise(ok => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = href; l.onload = l.onerror = ok; document.head.appendChild(l); }); }
async function getSnap(n) {
    for (const u of [O.base + 'pub/' + n + '.json', O.raw && O.raw + 'pub/' + n + '.json'].filter(Boolean)) {
        try { const r = await fetch(u + '?t=' + Date.now(), { cache: 'no-store' }); if (r.ok) return await r.json(); } catch (e) {}
    }
    return null;
}
export async function show(o) {
    O = Object.assign({}, o); O.base = new URL(O.base || './', location.href).href;
    document.documentElement.classList.add('pub');
    try { const t = localStorage.getItem('bang_theme') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'); document.documentElement.setAttribute('data-theme', t); } catch (e) {}
    const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    // 사진이 사이트에서 안 뜨면 (공유 직후) 저장소 원본으로 한 번
    document.addEventListener('error', e => { const im = e.target; if (!im || im.tagName !== 'IMG' || im.dataset.raw) return; const r = toRaw(im.getAttribute('src')); if (r) { im.dataset.raw = 1; im.src = r; } }, true);
    try { await paintAll(String(o.n)); } catch (e) { console.error('[share]', e); home('<div class="sh-msg">글을 불러오지 못했어요</div>'); }
}
async function paintAll(n) {
    const snap = await getSnap(n);
    if (!snap || String(snap.n) !== n) return home('<div class="sh-msg">볼 수 없는 글이에요</div>');
    if (snap.b) { const want = snap.b + '/' + n; try { if (decodeURIComponent(location.hash.slice(1)) !== want) history.replaceState(null, '', location.pathname + location.search + '#' + want); } catch (e) {} }
    document.title = snap.title || document.title;
    await Promise.all([
        css('https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css'),
        css(ENG + 'caveduck/base.css?v=' + ((snap.css || {}).base || 1)),
        css(ENG + 'caveduck/caveduck.css?v=' + ((snap.css || {}).cv || 1))
    ]);
    // 케덕 엔진(글 그리기 · 보기 설정 카드)은 저장소를 안 씀: 빈 자리만
    if (!window.ghdb) window.ghdb = { repo: () => ({ readJSON: async (p, f) => f }), makeRepo: () => ({}), hasToken: () => false };
    const m = await import(ENG + 'caveduck/caveduck.js?v=' + (snap.cv || 1));
    const info = [snap.c, fd(snap.d)].filter(Boolean).map(esc).join('<i>&bull;</i>');
    home('<div class="sh-top"><button type="button" class="sh-view" title="보기 설정" aria-label="보기 설정">' +
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/></svg></button></div>' +
        '<h1 class="sh-title">' + esc(snap.title || '(제목 없음)') + '</h1>' +
        (info ? '<p class="sh-info">' + info + '</p>' : '') +
        (snap.au ? '<p class="sh-au">' + esc(snap.au) + '</p>' : '') +
        '<article class="sh-body post-body"></article>');
    const VK = 'bang_pub_view:' + (O.raw || '') + n;
    let mine = null; try { mine = JSON.parse(localStorage.getItem(VK) || 'null'); } catch (e) {}
    const post = { id: 'pub-' + n, title: snap.title || '', date: snap.d || '', chars: snap.chars || {}, view: mine || snap.view || {} };
    const body = document.querySelector('.sh-body');
    const paint = async () => { const r = await m.postRender(body, snap.text || '', post, { me: snap.me || [] }); after(body, (r && r.blocks) || []); };
    await paint();
    document.querySelector('.sh-view').addEventListener('click', () => m.postViewSheet(post, async diff => {
        try { localStorage.setItem(VK, JSON.stringify(diff)); } catch (e) {}
        post.view = diff; const y = scrollY; await paint(); scrollTo(0, y);
    }));
}
// 그린 뒤: 사진(https 만) · 접기 복사 · html 블록(막힌 iframe)
function after(box, blocks) {
    box.querySelectorAll('img[data-src]').forEach(im => { const u = im.getAttribute('data-src'); if (/^https?:\/\//.test(u)) { im.referrerPolicy = 'no-referrer'; im.loading = 'lazy'; im.src = u; } });
    box.querySelectorAll('.tx-fold-in').forEach(f => {
        if (f.querySelector(':scope > .tx-copy')) return;
        const b = document.createElement('button'); b.type = 'button'; b.className = 'tx-copy'; b.textContent = '복사';
        b.addEventListener('click', () => {
            const t = Array.prototype.filter.call(f.children, c => c !== b).map(c => c.innerText).join('\n');
            navigator.clipboard.writeText(t).then(() => { b.textContent = '복사됨'; setTimeout(() => { b.textContent = '복사'; }, 1500); });
        });
        f.insertBefore(b, f.firstChild);
    });
    box.querySelectorAll('.tx-html').forEach(el => {
        if (el.firstChild) return;
        let html = blocks[+el.dataset.b] || '';
        if (O.raw) html = html.split(O.base + 'pub/').join(O.raw + 'pub/');   // 막힌 iframe 안 사진은 바꿔 끼울 수 없어서 처음부터 원본으로
        const f = document.createElement('iframe');
        f.setAttribute('sandbox', 'allow-scripts allow-popups allow-popups-to-escape-sandbox'); f.setAttribute('title', 'html');
        if (/<(html|body)[\s>]/i.test(html)) f.style.minHeight = 'min(80vh, 820px)';
        f.srcdoc = /<head[^>]*>/i.test(html) ? html.replace(/<head[^>]*>/i, h => h + SHIM)
            : SHIM + '<style>body{margin:0;font-family:-apple-system,BlinkMacSystemFont,"Noto Sans KR",sans-serif;font-size:15px;line-height:1.7}</style>' + html;
        el.appendChild(f);
    });
}
addEventListener('message', e => {
    if (!e.data || typeof e.data.bangH !== 'number') return;
    document.querySelectorAll('.tx-html iframe').forEach(f => { if (f.contentWindow === e.source) f.style.height = Math.min(e.data.bangH, 20000) + 'px'; });
});
addEventListener('hashchange', () => location.reload());
