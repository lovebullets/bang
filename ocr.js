/* ==========================================================================
   ocr.js — 사진 속 글자 읽기 (공통 엔진 · gallery.js 찾기에서 씀 · bang · white 같이)
   - 한국어 PP-OCRv5 (PaddleOCR) 모델을 방문자 브라우저 안에서 돌림 (onnxruntime-web · 서버 · API 키 없음)
       글자 자리 찾기 = PP-OCRv5_mobile_det · 글자 읽기 = korean_PP-OCRv5_mobile_rec (+ 한국어 글자 목록)
       모델은 처음 한 번 받아서 기기 Cache Storage 에 둠 (저장소엔 아무것도 안 들어감)
   - 무거운 일은 전부 Worker 안에서 (화면 안 멈춤) · 이 파일 하나가 화면 쪽 · Worker 쪽 둘 다
   - 읽은 글자는 gallery.js 가 잠가서(vault) 기기 IndexedDB 에만 둠 → 다음 찾기는 바로
   ========================================================================== */
const ORT_VER = '1.22.0';
const ORT_BASE = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@' + ORT_VER + '/dist/';
const HF = 'https://huggingface.co/snowfluke/ppu-paddle-ocr-models/resolve/main/';
const GH = 'https://media.githubusercontent.com/media/PT-Perkasa-Pilar-Utama/ppu-paddle-ocr-models/main/';
const GHR = 'https://raw.githubusercontent.com/PT-Perkasa-Pilar-Utama/ppu-paddle-ocr-models/main/';
const FILES = {
    det: 'detection/PP-OCRv5_mobile_det_infer.onnx',
    rec: 'recognition/multi/korean/v5/korean_PP-OCRv5_mobile_rec_infer.onnx',
    dict: 'recognition/multi/korean/v5/ppocrv5_korean_dict.txt'
};
const MODEL_CACHE = 'bang-ocr-models-1';
export const OCR_V = 1;   // 읽는 방법이 바뀌면 +1 (기기에 둔 글자 다시 읽음)

/* ---------------- 그림 다루기 (순수 JS · 화면/Worker/Node 시험 같이) ---------------- */
// RGBA 를 새 크기로 (넓은 영역 평균 · 줄일 때 글자 덜 깨짐)
export function resize(src, sw, sh, dw, dh) {
    const out = new Uint8ClampedArray(dw * dh * 4);
    const fx = sw / dw, fy = sh / dh;
    for (let y = 0; y < dh; y++) {
        const y0 = y * fy, y1 = Math.min(sh, y0 + Math.max(1, fy));
        const ya = Math.floor(y0), yb = Math.max(ya + 1, Math.ceil(y1));
        for (let x = 0; x < dw; x++) {
            const x0 = x * fx, x1 = Math.min(sw, x0 + Math.max(1, fx));
            const xa = Math.floor(x0), xb = Math.max(xa + 1, Math.ceil(x1));
            let r = 0, g = 0, b = 0, n = 0;
            for (let yy = ya; yy < yb && yy < sh; yy++) {
                let p = (yy * sw + xa) * 4;
                for (let xx = xa; xx < xb && xx < sw; xx++, p += 4) { r += src[p]; g += src[p + 1]; b += src[p + 2]; n++; }
            }
            const o = (y * dw + x) * 4;
            out[o] = r / n; out[o + 1] = g / n; out[o + 2] = b / n; out[o + 3] = 255;
        }
    }
    return out;
}
// 잘라서 크기 바꾸기 (글자 줄 하나 → 높이 48) · 양선형
function cropResize(src, sw, sh, bx, by, bw, bh, dw, dh) {
    const out = new Uint8ClampedArray(dw * dh * 4);
    const fx = bw / dw, fy = bh / dh;
    for (let y = 0; y < dh; y++) {
        const sy = Math.min(sh - 1, Math.max(0, by + (y + 0.5) * fy - 0.5));
        const y0 = Math.floor(sy), y1 = Math.min(sh - 1, y0 + 1), wy = sy - y0;
        for (let x = 0; x < dw; x++) {
            const sx = Math.min(sw - 1, Math.max(0, bx + (x + 0.5) * fx - 0.5));
            const x0 = Math.floor(sx), x1 = Math.min(sw - 1, x0 + 1), wx = sx - x0;
            const a = (y0 * sw + x0) * 4, b = (y0 * sw + x1) * 4, c = (y1 * sw + x0) * 4, d = (y1 * sw + x1) * 4, o = (y * dw + x) * 4;
            for (let k = 0; k < 3; k++) out[o + k] = (src[a + k] * (1 - wx) + src[b + k] * wx) * (1 - wy) + (src[c + k] * (1 - wx) + src[d + k] * wx) * wy;
            out[o + 3] = 255;
        }
    }
    return out;
}

/* ---------------- 글자 자리 찾기 (DB 후처리 · 연결된 덩어리 → 상자) ---------------- */
const MEAN = [0.485, 0.456, 0.406], STD = [0.229, 0.224, 0.225];
const THRESH = 0.3, BOX_THRESH = 0.6, UNCLIP = 1.5;
export function boxesFromMap(prob, w, h) {
    const seen = new Uint8Array(w * h), stack = new Int32Array(w * h), out = [];
    for (let s = 0; s < w * h; s++) {
        if (seen[s] || prob[s] <= THRESH) continue;
        let top = 0, n = 0, sum = 0, x0 = w, y0 = h, x1 = -1, y1 = -1;
        stack[top++] = s; seen[s] = 1;
        while (top) {
            const p = stack[--top], x = p % w, y = (p - x) / w;
            n++; sum += prob[p];
            if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
            if (x > 0 && !seen[p - 1] && prob[p - 1] > THRESH) { seen[p - 1] = 1; stack[top++] = p - 1; }
            if (x < w - 1 && !seen[p + 1] && prob[p + 1] > THRESH) { seen[p + 1] = 1; stack[top++] = p + 1; }
            if (y > 0 && !seen[p - w] && prob[p - w] > THRESH) { seen[p - w] = 1; stack[top++] = p - w; }
            if (y < h - 1 && !seen[p + w] && prob[p + w] > THRESH) { seen[p + w] = 1; stack[top++] = p + w; }
        }
        const bw = x1 - x0 + 1, bh = y1 - y0 + 1;
        if (Math.min(bw, bh) < 3 || sum / n < BOX_THRESH) continue;
        const d = (bw * bh * UNCLIP) / (2 * (bw + bh));   // 줄어든 글자 자리를 다시 넓힘
        out.push({ x: x0 - d, y: y0 - d, w: bw + 2 * d, h: bh + 2 * d });
    }
    return out;
}

/* ---------------- 읽은 결과 → 글자 (CTC) ---------------- */
function ctc(data, t, c, off, dict) {
    let s = '', last = 0, conf = 0, n = 0;
    for (let i = 0; i < t; i++) {
        const b = off + i * c; let mi = 0, mv = data[b];
        for (let k = 1; k < c; k++) if (data[b + k] > mv) { mv = data[b + k]; mi = k; }
        if (mi && mi !== last) { s += dict[mi] || ''; conf += mv; n++; }
        last = mi;
    }
    return { text: s, conf: n ? conf / n : 0 };
}

/* ---------------- 엔진 (ort · 모델 바이트 받아서) ---------------- */
export async function makeEngine(ort, detBytes, recBytes, dictText) {
    const opt = { executionProviders: ['wasm'], graphOptimizationLevel: 'all' };
    const det = await ort.InferenceSession.create(detBytes, opt);
    const rec = await ort.InferenceSession.create(recBytes, opt);
    const chars = dictText.replace(/\r/g, '').split('\n');
    while (chars.length && chars[chars.length - 1] === '') chars.pop();
    if (chars[0] === '') chars.shift();   // 한국어 글자 목록은 첫 줄이 비어 있음 (빈칸 자리)
    const dict = [''].concat(chars, [' ']);   // 0 = 빈칸(blank) · 끝 = 띄어쓰기

    async function detect(src, sw, sh) {
        // 세로로 긴 캡처는 폭 800 기준 · 조각(1536)으로 나눠서
        const s = sh >= sw ? Math.min(1, 800 / sw) : Math.min(1, 1280 / sw);
        const dw = Math.max(32, Math.round(sw * s)), dh = Math.max(32, Math.round(sh * s));
        const img = resize(src, sw, sh, dw, dh);
        const T = 1536, OV = 128, boxes = [];
        for (let t0 = 0; t0 < dh; t0 += T - OV) {
            const th = Math.min(T, dh - t0), last = t0 + th >= dh;
            const W = Math.ceil(dw / 32) * 32, H = Math.ceil(th / 32) * 32, cs = W * H;
            const x = new Float32Array(3 * cs);
            for (let y = 0; y < H; y++) for (let xx = 0; xx < W; xx++) {
                const i = y * W + xx;
                if (y >= th || xx >= dw) { for (let k = 0; k < 3; k++) x[k * cs + i] = -MEAN[k] / STD[k]; continue; }
                const p = ((t0 + y) * dw + xx) * 4;
                for (let k = 0; k < 3; k++) x[k * cs + i] = (img[p + k] / 255 - MEAN[k]) / STD[k];
            }
            const r = await det.run({ [det.inputNames[0]]: new ort.Tensor('float32', x, [1, 3, H, W]) });
            const prob = r[det.outputNames[0]].data;
            const lo = t0 === 0 ? 0 : OV / 2, hi = last ? H : th - OV / 2;
            boxesFromMap(prob, W, H).forEach(b => {
                const cy = b.y + b.h / 2; if (cy < lo || cy >= hi) return;   // 겹친 곳은 한 번만
                const bx = Math.max(0, b.x / s), by = Math.max(0, (b.y + t0) / s);
                boxes.push({ x: bx, y: by, w: Math.min(sw, (b.x + b.w) / s) - bx, h: Math.min(sh, (b.y + t0 + b.h) / s) - by });
            });
            if (last) break;
        }
        return boxes.filter(b => b.w >= 4 && b.h >= 4).sort((a, b) => Math.abs(a.y - b.y) < Math.min(a.h, b.h) / 2 ? a.x - b.x : a.y - b.y);
    }

    async function recognize(src, sw, sh, boxes) {
        const H = 48, lines = boxes.map((b, i) => ({ b, i, w: Math.min(H * 40, Math.max(8, Math.round(H * b.w / b.h))) }));
        const order = lines.slice().sort((a, b) => a.w - b.w), out = new Array(lines.length);
        for (let k = 0; k < order.length; k += 6) {
            const batch = order.slice(k, k + 6), W = Math.max(320, batch[batch.length - 1].w), cs = H * W;
            const x = new Float32Array(batch.length * 3 * cs);   // 남는 오른쪽 = 0 (회색)
            batch.forEach((l, n) => {
                const im = cropResize(src, sw, sh, l.b.x, l.b.y, l.b.w, l.b.h, l.w, H), base = n * 3 * cs;
                for (let y = 0; y < H; y++) for (let xx = 0; xx < l.w; xx++) {
                    const p = (y * l.w + xx) * 4, i = y * W + xx;
                    x[base + i] = im[p + 2] / 127.5 - 1;            // B
                    x[base + cs + i] = im[p + 1] / 127.5 - 1;       // G
                    x[base + 2 * cs + i] = im[p] / 127.5 - 1;       // R
                }
            });
            const r = await rec.run({ [rec.inputNames[0]]: new ort.Tensor('float32', x, [batch.length, 3, H, W]) });
            const o = r[rec.outputNames[0]], [, t, c] = o.dims;
            batch.forEach((l, n) => { out[l.i] = ctc(o.data, t, c, n * t * c, dict); });
        }
        return out;
    }

    return {
        // RGBA → 줄마다 글자 (믿음 0.5 아래는 버림)
        async run(src, sw, sh) {
            const boxes = await detect(src, sw, sh);
            if (!boxes.length) return '';
            const got = await recognize(src, sw, sh, boxes);
            return got.filter(g => g && g.conf >= 0.5 && g.text.trim()).map(g => g.text.trim()).join('\n');
        }
    };
}

/* ---------------- Worker 쪽 ---------------- */
async function fetchModel(path, hosts) {
    let box = null;
    try { box = await caches.open(MODEL_CACHE); const hit = await box.match(HF + path); if (hit) return new Uint8Array(await hit.arrayBuffer()); } catch (e) {}
    let last = null;
    for (const h of hosts) {
        try {
            const r = await fetch(h + path);
            if (!r.ok) throw new Error('HTTP ' + r.status);
            const b = new Uint8Array(await r.arrayBuffer());
            if (box) box.put(HF + path, new Response(b)).catch(() => {});
            return b;
        } catch (e) { last = e; }
    }
    throw last || new Error('모델을 못 받았어요');
}
let ENGINE = null;
function engine() {
    return ENGINE || (ENGINE = (async () => {
        const ort = await import(ORT_BASE + 'ort.wasm.min.mjs');
        ort.env.wasm.wasmPaths = ORT_BASE;
        ort.env.wasm.numThreads = self.crossOriginIsolated ? Math.min(4, navigator.hardwareConcurrency || 1) : 1;
        const [d, r, t] = await Promise.all([fetchModel(FILES.det, [HF, GH]), fetchModel(FILES.rec, [HF, GH]), fetchModel(FILES.dict, [HF, GHR])]);
        return makeEngine(ort, d, r, new TextDecoder().decode(t));
    })().catch(e => { ENGINE = null; throw e; }));
}
async function decode(bytes, type) {
    const bmp = await createImageBitmap(new Blob([bytes], { type: type || 'image/png' }));
    const s = Math.min(1, 1440 / bmp.width), w = Math.max(1, Math.round(bmp.width * s)), h = Math.max(1, Math.round(bmp.height * s));
    const cv = new OffscreenCanvas(w, h), g = cv.getContext('2d', { willReadFrequently: true });
    g.fillStyle = '#fff'; g.fillRect(0, 0, w, h);   // 투명한 곳은 흰 바탕
    g.drawImage(bmp, 0, 0, w, h); bmp.close && bmp.close();
    return { data: g.getImageData(0, 0, w, h).data, w, h };
}
const IS_WORKER = typeof WorkerGlobalScope !== 'undefined' && typeof self !== 'undefined' && self instanceof WorkerGlobalScope;
if (IS_WORKER) {
    let chain = Promise.resolve();
    self.onmessage = e => {
        const { id, bytes, type, warm } = e.data || {};
        chain = chain.then(async () => {
            try {
                const eng = await engine();
                if (warm) return self.postMessage({ id, text: '' });
                const im = await decode(bytes, type);
                self.postMessage({ id, text: await eng.run(im.data, im.w, im.h) });
            } catch (err) { self.postMessage({ id, err: String((err && err.message) || err) }); }
        });
    };
}

/* ---------------- 화면 쪽 ---------------- */
let W = null, SEQ = 0;
const WAIT = {};
function worker() {
    if (W) return W;
    // 다른 사이트(white)가 불러 써도 되게: blob Worker 가 이 파일을 import (GitHub Pages 는 CORS 허용)
    const src = 'import ' + JSON.stringify(import.meta.url) + ';';
    W = new Worker(URL.createObjectURL(new Blob([src], { type: 'text/javascript' })), { type: 'module' });
    W.onmessage = e => { const m = e.data || {}, w = WAIT[m.id]; if (!w) return; delete WAIT[m.id]; m.err ? w[1](new Error(m.err)) : w[0](m.text || ''); };
    W.onerror = e => { const err = new Error((e && e.message) || '글자 읽기를 시작하지 못했어요'); Object.keys(WAIT).forEach(k => { WAIT[k][1](err); delete WAIT[k]; }); try { W.terminate(); } catch (x) {} W = null; };
    return W;
}
function ask(msg, tr) { return new Promise((ok, no) => { const id = ++SEQ; WAIT[id] = [ok, no]; worker().postMessage(Object.assign({ id }, msg), tr || []); }); }
export function warm() { return ask({ warm: 1 }); }   // 모델 받기 · 준비만
export function read(bytes, type) { const b = new Uint8Array(bytes).slice(); return ask({ bytes: b, type }, [b.buffer]); }
export function stop() { if (W) { try { W.terminate(); } catch (e) {} W = null; } Object.keys(WAIT).forEach(k => { WAIT[k][1](new Error('멈춤')); delete WAIT[k]; }); }
// 찾기용으로 다듬기: 소문자 · 띄어쓰기 · 줄바꿈 다 뺌 (OCR 띄어쓰기는 자주 틀려서)
export const norm = s => String(s || '').toLowerCase().replace(/\s+/g, '');

/* ---------------- 기기 보관 (IndexedDB · 값은 부르는 쪽이 잠가서 줌) ---------------- */
function idb() {
    return new Promise((ok, no) => { const r = indexedDB.open('bang-ocr', 1); r.onupgradeneeded = () => r.result.createObjectStore('t'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
}
export async function idbGet(k) { const db = await idb(); return new Promise((ok, no) => { const q = db.transaction('t').objectStore('t').get(k); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); }); }
export async function idbSet(k, v) { const db = await idb(); return new Promise((ok, no) => { const tx = db.transaction('t', 'readwrite'); tx.objectStore('t').put(v, k); tx.oncomplete = () => ok(); tx.onerror = () => no(tx.error); }); }
