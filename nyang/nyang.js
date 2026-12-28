/* 뱅냥이 — 뼈대로 움직이는 민트 고양이 (라이브러리 없음)
   draw(ctx, w, h, unit, yaw, pose)  : 한 장면 그리기
   new Nyang({ size }).roam()        : 화면을 돌아다니는 뱅냥이
   좌표: 1 = 머리 반지름 · x 오른쪽 · y 위 · z 앞 · 바닥 y = 0 */

import { pawPoses, LONG as LONG1 } from './paw.js?v=4';
import { moves, LONG2, PLAY, EYES } from './moves.js?v=7';   // 놀이 모션 (점프 · 콩콩 · 인사 · 꾸벅 …)
const LONG = { ...LONG1, ...LONG2 }, any = a => a[Math.floor(Math.random() * a.length)];

/* 생김새. 값을 바꾸면 바로 적용 */
export const LOOK = { body: '#8e9e9b', inner: '#f4b4c0', eye: '#5b6f61', line: '#ffffff', eyeGap: .63, eyeY: -.1, eyeSize: .24, lid: .46, slant: 0, pink: 1, fat: .8, limb: .89, rim: .15, size: 65 };

const PITCH = 0.35, SP = Math.sin(PITCH), CP = Math.cos(PITCH), TAU = Math.PI * 2;
const { sin, cos, max, min, abs, hypot, PI } = Math;
const lerp = (a, b, k) => Array.isArray(a) ? a.map((v, i) => lerp(v, b[i], k)) : a + (b - a) * k;
const mix = (a, b, k) => Object.fromEntries(Object.keys(a).map(n => [n, lerp(a[n], b[n], k)]));
const ease = k => k * k * (3 - 2 * k);
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

/* ---------- 자세 ---------- */
// chest 가슴 · hip 엉덩이 · head 머리 · turn 머리 [좌우, 숙임, 기울임] · feet 앞왼 앞오 뒤왼 뒤오
// tail [좌우, 세움, 말림, 옆말림] · lid 눈꺼풀 (0 뜸 ~ 1 감음) · happy 웃는 눈 · ear 귀 눕힘 · lift 뜬 높이 · roll 몸통 옆으로 돌아간 만큼 (목 · 어깨 · 엉덩이 · 꼬리 뿌리가 같이 돎)
const stand = () => ({
    chest: [0, 1.42, .72], hip: [0, 1.4, -.92], head: [0, 2.62, 1.22], turn: [0, 0, 0],
    feet: [[-.4, .3, .85], [.4, .3, .85], [-.42, .3, -1], [.42, .3, -1]],
    tail: [.8, .5, .2, .03], lid: .46, happy: 0, ear: 0, lift: 0, yaw: 0, pitch: 0, roll: 0,
});
const sit = () => ({
    chest: [0, 1.62, .32], hip: [0, .82, -.8], head: [0, 2.95, .5], turn: [0, 0, 0],
    feet: [[-.34, .3, .78], [.34, .3, .78], [-.72, .28, .02], [.72, .28, .02]],
    tail: [1, -1.15, .17, .05], lid: .46, happy: 0, ear: 0, lift: 0, yaw: 0, pitch: 0, roll: 0,
});
const gait = (p, u, reach, duty, high, off) => {
    p.feet.forEach((f, i) => {
        const q = (((u + off[i]) % 1) + 1) % 1;
        if (q < duty) f[2] += reach * (1 - 2 * q / duty);
        else { const s = (q - duty) / (1 - duty); f[2] += reach * (2 * ease(s) - 1); f[1] += sin(s * PI) * high; }
    });
    return p;
};
export const POSES = {
    idle(t) { const p = stand(), b = sin(t * 2.2) * .03; p.chest[1] += b; p.head[1] += b * 1.6; p.turn[0] = sin(t * .7) * .12; p.tail[0] = .85 + sin(t * 1.3) * .22; p.tail[3] = .03 + sin(t * 1.3 - .8) * .06; return p; },
    walk(t, u) { const p = gait(stand(), u, .48, .6, .34, [0, .5, .58, .08]), b = sin(u * TAU * 2); p.chest[1] += b * .04; p.hip[1] -= b * .04; p.head[1] += b * .05; p.head[2] += b * .03; p.hip[0] = sin(u * TAU) * .06; p.tail[0] = .45 + sin(u * TAU) * .2; p.tail[3] = .06 + sin(u * TAU - 1) * .05; return p; },
    run(t, u) {
        const p = gait(stand(), u, .95, .4, .5, [0, .1, .5, .6]), b = sin(u * TAU);
        p.chest[1] += b * .2; p.hip[1] -= b * .2; p.chest[2] += .18 + b * .1; p.hip[2] -= .12; p.head[1] += b * .16 - .25; p.head[2] += .32; p.turn[1] = -b * .08;
        p.tail = [0, .35 - b * .18, .05, 0]; p.ear = .35; p.lift = .16 + b * .12; return p;
    },
    sit(t) { const p = sit(), b = sin(t * 2) * .025; p.chest[1] += b; p.head[1] += b * 1.8; p.turn[0] = sin(t * .5) * .25; p.tail[3] = .05 + max(0, sin(t * 1.4)) * .06; return p; },
    paw(t) { const p = sit(), k = sin(t * 9) * .3; p.feet[1] = [1.45, 2.3 + k, .9]; p.chest[0] = -.08; p.head[0] = -.12; p.turn[2] = .1; p.lid = .4; return p; },
    loaf(t) {
        const p = stand(), b = sin(t * 1.7) * .03; p.chest = [0, .8 + b, .5]; p.hip = [0, .82 + b, -.72]; p.head = [0, 1.75 + b * 1.6, 1.02];
        p.feet = [[-.36, .26, 1.0], [.36, .26, 1.0], [-.62, .28, -.45], [.62, .28, -.45]]; p.tail = [.9, -1.1, .15, .16]; p.lid = .62; return p;
    },
    sleep(t) {
        const p = stand(), b = sin(t * 1.5) * .05; p.chest = [.05, .86 + b, .3]; p.hip = [-.05, 1 + b, -.72]; p.head = [.25, .95 + b * .3, 1.12]; p.turn = [.3, .02, .16];
        p.feet = [[-.45, .24, .85], [.35, .24, .95], [-.6, .26, -.2], [.62, .26, -.2]]; p.tail = [1.1, -1.1, .15, .25]; p.lid = 1; p.ear = .15; return p;
    },
    stretch(t) {
        const k = min(1, t * 1.6), s = sin(t * 5) * .02; const p = stand(); p.chest = [0, .82, .62]; p.hip = [0, 1.62 + s, -.78]; p.head = [0, 1.62, 1.18]; p.turn[1] = -.15;
        p.feet[0] = [-.42, .28, 1.95]; p.feet[1] = [.42, .28, 1.95]; p.tail = [.5, .8, .16, .05]; p.lid = .85 + .15 * k; return p;
    },
    ...pawPoses(stand, sit), ...moves(stand, sit),
};

/* ---------- 뼈대 → 화면 조각 ---------- */
const spin = (v, [yaw, pit, rol]) => {
    let [x, y, z] = v;
    [x, y] = [x * cos(rol) - y * sin(rol), x * sin(rol) + y * cos(rol)];
    [y, z] = [y * cos(pit) - z * sin(pit), y * sin(pit) + z * cos(pit)];
    return [z * sin(yaw) + x * cos(yaw), y, z * cos(yaw) - x * sin(yaw)];
};
const MID = 1.1, tum = ([x, y, z], a) => a ? [x, y * cos(a) - z * sin(a), y * sin(a) + z * cos(a)] : [x, y, z];   // 앞구르기
const view = (v, yaw) => { const X = v[2] * sin(yaw) + v[0] * cos(yaw), Z = v[2] * cos(yaw) - v[0] * sin(yaw); return [X, v[1] * CP - Z * SP, Z * CP + v[1] * SP]; };

const rz = ([x, y, z], a) => a ? [x * cos(a) - y * sin(a), x * sin(a) + y * cos(a), z] : [x, y, z];   // 옆으로 돌기
// 왼쪽 ↔ 오른쪽 뒤집은 자세
const mirror = p => { const m = v => [-v[0], v[1], v[2]], [a, b, c, d] = p.feet.map(m), t = p.tail; return { ...p, chest: m(p.chest), hip: m(p.hip), head: m(p.head), turn: [-p.turn[0], p.turn[1], -p.turn[2]], feet: [b, a, d, c], tail: [-t[0], t[1], t[2], -t[3]], roll: -p.roll }; };
function layers(p, yaw) {
    const up = [0, p.lift, 0], P = v => view(p.pitch ? add(tum([v[0], v[1] - MID, v[2]], p.pitch), [0, MID + p.lift, 0]) : add(v, up), yaw), H = v => P(add(p.head, spin(v, p.turn)));
    const seg = (a, ra, b, rb, cr = 1) => [a[0], a[1], ra, b[0], b[1], rb, cr];   // cr = 이음선 세기
    const L = [];
    const body = P(lerp(p.chest, p.hip, .5)), fat = LOOK.fat, lg = .45 + fat * .55, lm = LOOK.limb;
    L.push({ d: body[2], crease: .5, k: .3, tone: 1, segs: [
        seg(P(p.chest), .74 * fat, P(p.hip), .78 * fat),
        seg(P(add(p.chest, rz([0, .2, .05], p.roll))), .66 * (fat + .08), P(add(p.head, rz([0, -.3, -.15], p.roll))), .66 * (fat + .08), 0)] });
    // 머리 · 귀
    const e = p.ear, wide = abs(cos(yaw + p.turn[0])), er = .4 + wide * .16, ears = [-1, 1].map(s => [H([s * .62, .42, -.06]), H([s * (.84 + e * .5), 1.56 - e * .45, -.1 - e * .5])]);
    L.push({ head: 1, d: H([0, 0, 0])[2] + .1, crease: 1, k: .16, tone: 1, segs: [
        seg(H([-.18, .04, 0]), 1, H([.18, .04, 0]), 1), seg(H([-.3, -.18, .12]), .8, H([.3, -.18, .12]), .8),
        ...ears.map(([a, b]) => seg(a, er, b, .1))] });
    // 다리
    p.feet.forEach((f, i) => {
        const s = i % 2 ? 1 : -1, front = i < 2, root = front ? add(p.chest, rz([s * .34 * lg, -.28 * fat, .05], p.roll)) : add(p.hip, rz([s * .36 * lg, -.25 * fat, 0], p.roll));
        const knee = add(lerp(root, f, .55), [0, 0, front ? 0 : -.1]);
        const dn = .3 * (lm - .89), a = P(root), k = P(knee), b = P(add(f, [0, dn, 0])), c = P(add(f, [0, dn - .02, .14])), far = b[2] < body[2] - .5 + (f[1]) * SP;
        L.push({ d: (a[2] + b[2]) / 2 + .15, crease: .55, tone: far ? .87 : 1, fade: [b[1] + (a[1] - b[1]) * .35, b[1] + (a[1] - b[1]) * .75], segs: [seg(a, .4 * lm, k, .34 * lm), seg(k, .34 * lm, b, .3 * lm), seg(b, .3 * lm, c, .3 * lm)] });
    });
    // 꼬리
    const T = { crease: .8, tone: .97, k: .002, segs: [] }; const dn = max(0, min(1, (.2 - p.tail[1]) / 1.1)), curl = p.tail[2] * (1 - .75 * dn * max(0, cos(p.tail[0] + .2 - yaw)) ** 6), bk = max(0, Math.atan2(p.chest[1] - p.hip[1], hypot(p.chest[2] - p.hip[2], p.chest[0] - p.hip[0]))) * dn, tk = .5 - .1 * dn, tn = .28 - .2 * dn; let q = add(p.hip, rz([0, tn * cos(bk) - tk * sin(bk), -tk * cos(bk) - tn * sin(bk)], p.roll)), d = 0;   // 뿌리 = 등뼈 끝 (bk 등 기울기 · 앉으면 아래, 엎드리면 가운데) · 내린 꼬리는 몸 안쪽에서 나옴 (안 튀어나오게) · 몸 뒤로 숨은 꼬리는 바닥에 눕힘 · 바닥에 가까울수록 눕혀서 꺾이지 않게
    for (let i = 0; i < 16; i++) {
        const j = i * .56, a = max(p.tail[1] + curl * j, -Math.asin(max(0, min(1, (q[1] - .17) / .8)))), b = p.tail[0] + p.tail[3] * j;
        const n = add(q, [cos(a) * sin(b) * .196, sin(a) * .196, -cos(a) * cos(b) * .196]); n[1] = max(.17, n[1]);
        T.segs.push(seg(P(q), .21 - i * .0062, P(n), .2038 - i * .0062, min(1, max(0, (i - 2) / 5)))); d += P(n)[2] / 16; q = n;
    }
    T.d = d; L.push(T);
    return { list: L.sort((a, b) => a.d - b.d), H, P, ears };
}

/* ---------- 몸 (WebGL · 스티커 실루엣) ---------- */
const N = 38;
const FS = `precision highp float; uniform vec3 A[${N}],B[${N}]; uniform vec4 M[${N}]; uniform vec2 F[${N}]; uniform vec4 box; uniform vec3 body,line; uniform float px,rim; varying vec2 v;
float sm(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float cone(vec2 p,vec3 a,vec3 b){ vec2 ba=b.xy-a.xy; float h=length(ba),q=a.z-b.z; if(h<=abs(q)+1e-4) return min(length(p-a.xy)-a.z,length(p-b.xy)-b.z);
 vec2 n=ba/h,e=p-a.xy; e=vec2(abs(e.x*n.y-e.y*n.x),dot(e,n)); float s=q/h,c=sqrt(1.-s*s),k=dot(e,vec2(-s,c));
 if(k<0.) return length(e)-a.z; if(k>c*h) return length(e-vec2(0.,h))-b.z; return dot(e,vec2(c,s))-a.z; }
void main(){ vec2 p=mix(box.xy,box.zw,v); float acc=1e3,l=1e3,cr=0.; vec3 col=body;
 for(int i=0;i<${N};i++){ vec4 m=M[i]; if(m.x<0.) break; float d=cone(p,A[i],B[i]); if(d<l) cr=m.y; l=sm(l,d,m.w);
  if(m.x>.5){ float in0=1.-smoothstep(-px,px,l); float c=cr*(1.-smoothstep(F[i].x,F[i].y,p.y));
   float hid=smoothstep(0.,.05,-acc)*(1.-in0); col*=1.-hid*c*(.34*(1.-smoothstep(.022,.022+px*2.,l))+.05*exp(-max(l,0.)*4.));
   col=mix(col,body*m.z,in0); acc=sm(acc,l,.05); l=1e3; } }
 float a=1.-smoothstep(-px,px,acc), o=1.-smoothstep(-px,px,acc-rim);
 gl_FragColor=vec4(mix(line,col,a)*o,o); }`;
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
let gl, cv, U;
function initGL() {
    cv = document.createElement('canvas'); gl = cv.getContext('webgl', { premultipliedAlpha: true, preserveDrawingBuffer: true }); if (!gl) return false;
    cv.addEventListener('webglcontextlost', () => { gl = null; });
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
    const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 p; varying vec2 v; void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}')); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    U = Object.fromEntries(['A', 'B', 'M', 'F', 'box', 'body', 'line', 'px', 'rim'].map(n => [n, gl.getUniformLocation(pr, n)])); return true;
}

// 이 조각(끝이 둥근 막대)에 가린 자리엔 안 그려지게
const hide = (ctx, [ax, ay, ra, bx, by, rb]) => {
    const h = hypot(bx - ax, by - ay); ctx.beginPath(); ctx.rect(-50, -50, 100, 100);
    if (h <= abs(ra - rb) + 1e-4) { const [x, y, r] = ra > rb ? [ax, ay, ra] : [bx, by, rb]; ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, TAU); }
    else { const t = Math.atan2(by - ay, bx - ax), f = Math.acos((ra - rb) / h); ctx.moveTo(ax + ra * cos(t + f), ay + ra * sin(t + f)); ctx.arc(ax, ay, ra, t + f, t + TAU - f); ctx.arc(bx, by, rb, t - f, t + f); ctx.closePath(); }
    ctx.clip('evenodd');
};

/* w · h = 캔버스 실제 픽셀, unit = 머리 반지름 픽셀, 바닥 가운데 = (w/2, h - foot) */
export function draw(ctx, w, h, unit, yaw, p, { foot = unit * 1.25, colors = LOOK, shadow = true } = {}) {
    if (!gl && !initGL()) return;
    w = Math.round(w); h = Math.round(h); if (cv.width < w || cv.height < h) { cv.width = max(cv.width, w); cv.height = max(cv.height, h); }
    yaw += p.yaw; const { list, H, P, ears } = layers(p, yaw), A = [], B = [], M = [], F = [];
    list.forEach(g => g.segs.forEach((s, i) => { A.push(s[0], s[1], s[2]); B.push(s[3], s[4], s[5]); M.push(i === g.segs.length - 1 ? 1 : 0, g.crease * s[6], g.tone, g.k || .06); F.push(...(g.fade || [98, 99])); }));
    while (M.length < N * 4) { A.push(0, 0, 0); B.push(0, 0, 0); M.push(-1, 0, 0, 0); F.push(0, 1); }
    gl.viewport(0, 0, w, h); gl.uniform3fv(U.A, A); gl.uniform3fv(U.B, B); gl.uniform4fv(U.M, M); gl.uniform2fv(U.F, F);
    gl.uniform4f(U.box, -w / 2 / unit, -foot / unit, w / 2 / unit, (h - foot) / unit);
    gl.uniform3fv(U.body, rgb(colors.body)); gl.uniform3fv(U.line, rgb(colors.line)); gl.uniform1f(U.px, .7 / unit); gl.uniform1f(U.rim, LOOK.rim);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, w, h);
    ctx.setTransform(unit, 0, 0, -unit, w / 2, h - foot);
    if (shadow) {
        const c = view([(p.chest[0] + p.hip[0]) / 2, 0, (p.chest[2] + p.hip[2]) / 2], yaw), k = 1 / (1 + p.lift);
        ctx.save(); ctx.translate(c[0] + .3, c[1]); ctx.scale((1.3 + abs(sin(yaw)) * .75) * k, (.52 + abs(cos(yaw)) * .3) * k);
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, 'rgba(25,40,33,.34)'); g.addColorStop(.55, 'rgba(25,40,33,.17)'); g.addColorStop(1, 'rgba(25,40,33,0)');
        ctx.fillStyle = g; ctx.fillRect(-1, -1, 2, 2); ctx.restore();
    }
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(cv, 0, cv.height - h, w, h, 0, 0, w, h); ctx.restore();

    const dir = n => view(tum(spin(n, p.turn), p.pitch), yaw);
    // 귀 안쪽
    const face = dir([0, .1, 1])[2];
    if (face > .1) {
        ctx.globalAlpha = min(1, (face - .1) * 3); ctx.fillStyle = ctx.strokeStyle = colors.inner; ctx.lineWidth = .08; ctx.lineJoin = 'round';
        const e = p.ear, hi0 = list.findIndex(g => g.head), over = list.slice(hi0 + 1).flatMap(g => g.segs), mid = H([0, 0, 0])[2];
        for (const s of [-1, 1]) {
            const side = dir([s * .75, 0, .66])[2]; if (side < .05) continue;
            const tip = ears[s > 0 ? 1 : 0][1], out = min(...[-.18, .18].map(x => { const c = H([x, .04, 0]); return hypot(tip[0] - c[0], tip[1] - c[1]); })), show = min(1, (out - 1.05) * 8); if (show <= 0) continue;   // 귀 끝이 얼굴 밖으로 안 나오면 (귀 모양이 안 보이면) 안쪽도 안 그림
            ctx.globalAlpha = min(1, (face - .1) * 3) * show;
            // 귀 중심선을 따라 그려서 어느 각도에서도 귀 한가운데에 맞는다
            const k = LOOK.pink, on = (f, w, z) => H([s * (.62 + .22 * f + e * .5 * f + w * .97), .42 + (1.14 - e * .45) * f - w * .2, -.08 - e * .5 * f + z - abs(w) * .3]), lo = .5, hi = lo + .3 * k, wd = .13 * k;
            const a = on(lo, -wd, .24), b = on(lo, wd, .24), t = on(hi, 0, .13), c = on(lo - .04, 0, .27);
            ctx.save(); for (const g of over) hide(ctx, g); if (on((lo + hi) / 2, 0, .2)[2] < mid) for (const g of list[hi0].segs.slice(0, 2)) hide(ctx, g);   // 앞에 있는 발 · 몸 · 꼬리, 귀가 뒤로 넘어갔으면 얼굴에도 가림
            ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(t[0], t[1]); ctx.lineTo(b[0], b[1]); ctx.quadraticCurveTo(c[0], c[1], a[0], a[1]); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
        }
        ctx.globalAlpha = 1;
    }
    // 눈 (입 없음)
    const top = dir([0, 1, 0]);
    ctx.fillStyle = ctx.strokeStyle = colors.eye; ctx.lineCap = 'round';
    for (const s of [-1, 1]) {
        const n = [s * .5, -.05, .86], nd = dir(n)[2]; if (nd < .12) continue;
        const c = H([s * LOOK.eyeGap, LOOK.eyeY, .8 - (abs(LOOK.eyeGap) - .63) * .7]), ux = max(.3, dir([.87, 0, -s * .49])[0]), R = p.roll || p.pitch ? Math.atan2(-top[0], top[1]) : p.turn[2] * cos(yaw), cr = cos(R), sr = sin(R), r = LOOK.eyeSize * (p.eyes === 'dot' ? .62 : 1), lid = p.lid > .9 ? 1 : max(.03, min(.86, p.lid + LOOK.lid - .46));
        if (p.feet.some(f => { const q = P(f); return f[1] > 1 && q[2] > c[2] && hypot(q[0] - c[0], q[1] - c[1]) < .34; })) continue;   // 앞발에 가려진 눈
        ctx.save(); ctx.transform(ux * cr, ux * (sr - s * LOOK.slant), -sr, cr, c[0], c[1]);
        if (p.eyes === 'flat') { ctx.lineWidth = .1; ctx.beginPath(); ctx.moveTo(-r, .01); ctx.lineTo(r, .01); ctx.stroke(); }
        else if (p.lid > .9) { ctx.lineWidth = .085; ctx.beginPath(); const y = p.happy > .5 ? -.12 : .1; ctx.arc(0, y, r * .82, p.happy > .5 ? .35 : PI + .35, p.happy > .5 ? PI - .35 : TAU - .35); ctx.stroke(); }
        else { const q = r * (1 - 2 * lid), a = Math.asin(max(-1, min(1, q / r))); ctx.beginPath(); ctx.arc(0, 0, r, PI - a, TAU + a); ctx.closePath(); ctx.fill();
            ctx.lineWidth = .07; ctx.lineJoin = 'round'; ctx.stroke(); }
        ctx.restore();
    }
    return { H, P };
}

/* ---------- 자세 이어 붙이기 ---------- */
export class Rig {
    constructor(pose = 'idle') { this.name = pose; this.t = 0; this.u = 0; this.from = null; this.k = 1; this.blink = 2; this.now = POSES[pose](0, 0); }
    set(name, dur = .35) { if (name === this.name) return; const wrap = a => a - TAU * Math.round(a / TAU); this.from = { ...this.now, yaw: wrap(this.now.yaw), pitch: wrap(this.now.pitch) }; this.k = 0; this.dur = dur; this.name = name; this.t = 0; }
    step(dt, speed = 0) {
        this.t += dt; if (this.name === 'walk') this.u += speed * dt / 1.6; if (this.name === 'run') this.u += speed * dt / 4.75; if (this.name === 'trot') this.u += speed * dt / 2.1; if (this.name === 'dash') this.u += speed * dt / 5.26; if (this.name === 'skate') this.u += speed * dt / 5.4;
        let p = POSES[this.name](this.t, this.u); if (this.flip && p.roll) p = mirror(p);
        if (this.k < 1) { this.k = min(1, this.k + dt / this.dur); p = mix(this.from, p, ease(this.k)); }
        this.now = p;
        if ((this.blink -= dt) < 0) this.blink = 2.5 + Math.random() * 4;
        return this.blink < .13 ? { ...p, lid: 1, happy: p.happy } : p;
    }
}

/* ---------- 돌아다니기 ---------- */
const rnd = (a, b) => a + Math.random() * (b - a);
export class Nyang {
    constructor({ size = LOOK.size, parent = document.body, z = 50, onMove } = {}) {
        this.onMove = onMove; this.parent = parent; this.rig = new Rig('sit'); this.yaw = .5; this.fx = [];
                const c = this.el = document.createElement('canvas'); c.setAttribute('role', 'img'); c.setAttribute('aria-label', '뱅냥이');
        c.style.cssText = `position:absolute;left:0;top:0;pointer-events:none;z-index:${z}`;
        parent.appendChild(c); this.parent = parent; this.ctx = c.getContext('2d'); this.scale(size);
        this.x = parent.clientWidth * .5; this.y = parent.clientHeight * .68; this.wait = 1.6; this.goal = null; this.still = matchMedia('(prefers-reduced-motion: reduce)');
    }
    /* size = 폰에서의 키(px). 화면이 넓으면 최대 1.8배까지 자동으로 커진다 */
    scale(size = this.size) { this.size = size; const w = min(this.parent.clientWidth, this.parent.clientHeight * 1.6), s = this.S = size / 4.3 * max(1, min(1.8, 1 + (w - 500) * .0006)); this.w = s * 8.4; this.h = s * 8; this.foot = s * 1.6; this.el.style.width = this.w + 'px'; this.el.style.height = this.h + 'px'; return this; }
    act(n, times = 1) { this.goal = null; this.rig.flip = sin(this.yaw) < 0; this.rig.set(n, .2); this.wait = LONG[n] * times + .02; }
    bounds() { const s = this.S; return [s * 2.6, s * 5, this.parent.clientWidth - s * 2.6, this.parent.clientHeight - s * 1.6]; }
    go(x, y, run) { const [a, b, c, d] = this.bounds(); this.goal = [max(a, min(c, x)), max(b, min(d, y))]; this.fast = run; this.gait = !run && Math.random() < .17 ? 'skate' : Math.random() < .5 ? run ? 'dash' : 'trot' : run ? 'run' : 'walk'; this.ready = this.rig.name === 'sleep' || this.rig.name === 'loaf' ? .55 : 0; if (this.ready) this.rig.set('stretch', .4); }
    hit(x, y) { return hypot(x - this.x, y - (this.y - this.S * 1.9)) < this.S * 2.5; }
    pet() {   // 누르면: 기분 좋은 모션(PLAY.pet) 중 하나씩 랜덤 · 한 바퀴 다 나오기 전엔 같은 것 안 나옴
        if (this.petted === this.rig.name && this.rig.t < .8) return;
        if (!this.bag?.length) this.bag = [...PLAY.pet, ...(Math.random() < .3 ? [any(PLAY.rare)] : [])].sort(() => Math.random() - .5);
        if (this.bag[0] === this.rig.name) this.bag.push(this.bag.shift());
        this.act(this.petted = this.bag.shift()); this.wow = .4;   // 깜짝 → 기분 좋은 눈
    }
    roam() {
        const box = () => this.parent.getBoundingClientRect();
        this.down = e => { if (e.target.closest?.('a,button,input,textarea,select,label,summary,[data-ui]')) return; const r = box(), x = e.clientX - r.left, y = e.clientY - r.top; if (x < 0 || y < 0 || x > r.width || y > r.height) return; this.hit(x, y) ? this.pet() : this.go(x, y + this.S, hypot(x - this.x, y - this.y) > 260), this.hunt = true; };
        this.look = e => { const r = box(); this.eye = [e.clientX - r.left, e.clientY - r.top]; };
        this.fitted = () => { this.scale(); const [a, b, c, d] = this.bounds(); this.x = max(a, min(c, this.x)); this.y = max(b, min(d, this.y)); };
        addEventListener('resize', this.fitted); addEventListener('pointerdown', this.down); addEventListener('pointermove', this.look);
        let last = 0; const loop = n => { this.raf = requestAnimationFrame(loop); const dt = min(.05, (n - last) / 1000); last = n; if (!this.off) this.step(dt); }; this.raf = requestAnimationFrame(loop); return this;
    }
    stop() { cancelAnimationFrame(this.raf); removeEventListener('resize', this.fitted); removeEventListener('pointerdown', this.down); removeEventListener('pointermove', this.look); this.el.remove(); }
    next() {   // 다음에 뭐 할지
        const r = Math.random(), now = this.rig.name, [a, b, c, d] = this.bounds();
        if (this.still.matches) { this.rig.set('sit'); this.wait = 9; return; }
        if (now === 'loaf' && r < .82) { this.rig.set('sleep', .9); this.wait = rnd(8, 15); return; }
        if (now === 'sleep') { this.act('yawn'); return; }
        if (now === 'sit' && r < .5) { if (r < .3) this.act(any(PLAY.sit)); else this.act('wash', 1); return; }
        if (now === 'idle' && r < .5) { this.act(r < .1 ? any(['knead', 'roll']) : any(PLAY.stand)); return; }
        if (['walk', 'run', 'trot', 'dash', 'skate'].includes(now) || r < .2) { const [n, s, e] = [['sit', 3, 6], ['idle', 1.5, 3], ['loaf', 4, 7], ['stretch', 1.4, 1.8]][min(3, Math.floor(Math.random() * 4))]; if (n !== now) { this.rig.set(n, .5); this.wait = rnd(s, e); return; } }
        this.go(rnd(a, c), rnd(b, d), Math.random() < .15);
    }
    step(dt) {
        let speed = 0, want = this.yaw;
        if (this.goal) {
            const dx = this.goal[0] - this.x, dy = this.goal[1] - this.y, far = hypot(dx, dy);
            if ((this.ready -= dt) > 0) { /* 기지개부터 */ }
            else if (far < 4) { this.goal = null; if (this.hunt) { this.hunt = false; this.act(any(PLAY.call)); } else this.next(); }
            else {
                want = Math.atan2(dx, dy / .62); speed = this.fast ? 9.5 : this.gait === 'skate' ? 4.4 : 3.1; this.rig.set(this.gait, .25);
                const off = abs(((want - this.yaw + PI) % TAU + TAU) % TAU - PI), v = min(far, speed * this.S * dt * max(.12, cos(min(off, 1.5))));
                this.x += dx / far * v; this.y += dy / far * v;
            }
        } else if ((this.wait -= dt) < 0) this.next();
        else if (this.rig.name === 'roll') { const [a, b, c, d] = this.bounds(), v = this.S * 3.4 * dt; this.x = max(a, min(c, this.x + sin(this.yaw) * v)); this.y = max(b, min(d, this.y + cos(this.yaw) * v * .5)); }
        else if (['sit', 'idle', 'paw', 'wash', 'knead', ...Object.keys(LONG2)].includes(this.rig.name) && abs(sin(this.yaw)) + max(0, -cos(this.yaw)) > .95) want = Math.sign(sin(this.yaw) || 1) * .75;   // 쉴 땐 얼굴 보이게
        const turn = ((want - this.yaw + PI) % TAU + TAU) % TAU - PI; this.yaw += turn * min(1, dt * 7);
        const p = this.rig.step(dt, speed);
        if (this.eye && ['sit', 'idle', 'loaf'].includes(this.rig.name)) {   // 커서 쪽 보기
            const g = Math.atan2(this.eye[0] - this.x, (this.eye[1] - this.y + this.S * 2) / .8 + 90) - this.yaw, y = max(-.8, min(.8, ((g + PI) % TAU + TAU) % TAU - PI)); this.gz = (this.gz || 0) + (y - (this.gz || 0)) * min(1, dt * 4);
        } else this.gz = (this.gz || 0) * .9;
        this.p = this.face({ ...p, turn: [p.turn[0] + this.gz, p.turn[1], p.turn[2]] }, dt);
        if (this.rig.name === 'sleep' && this.rig.t > 1 && (this.zz = (this.zz || 0) - dt) < 0) { this.zz = 1.5; this.fx.push({ k: 'z', t: 0, x: .9 }); }
        this.render(dt); this.onMove?.(this);
    }
    /* 눈 고르기 (moves.js EYES) · 쉬는 동안엔 몇 초마다 바뀜 */
    face(p, dt) {
        const n = this.rig.name, set = EYES[n]; this.wow = (this.wow || 0) - dt;
        if (n !== this.eyeOf || (this.eyeT -= dt) < 0) { this.eyeOf = n; this.eyeT = rnd(2.5, 6); this.eyes = set && any(set); }
        const e = this.wow > 0 ? 'dot' : this.eyes;
        if (e === 'dot') return { ...p, eyes: e, lid: 0, happy: 0 };
        if (e === 'flat') return { ...p, eyes: e, happy: 0 };
        if (e === 'doze') return { ...p, lid: 1, happy: 0 };
        return p;
    }
    /* 바닥에 닿은 곳들 [{ x, y 화면 자리, r 반지름(px), k 얼마나 눌렀나 0~1 }] = 네 발 (든 발 · 점프 중엔 빠짐) + 누웠을 땐 몸 · 머리 */
    touch() {
        const p = this.p, S = this.S, yaw = this.yaw + p.yaw, out = [], on = (v, r, k) => { if (k <= .02) return; const q = view([v[0], 0, v[2]], yaw); out.push({ x: this.x + q[0] * S, y: this.y - q[1] * S, r: r * S, k: min(1, k) }); };
        const at = v => { const q = p.pitch ? add(tum([v[0], v[1] - MID, v[2]], p.pitch), [0, MID, 0]) : v; return [q[0], q[1] + p.lift, q[2]]; };
        for (const f of p.feet) { const v = at(f); on([v[0], 0, v[2] + .07], .4, 1 - (v[1] - .3) / .32); }
        for (const [n, h, r] of [['chest', 1.02, .7], ['hip', 1.05, .7], ['head', 1.2, .85]]) { const v = at(p[n]); on(v, r, (h - v[1]) / .15); }
        return out;
    }
    render(dt) {
        const dpr = min(3, devicePixelRatio || 1), w = Math.round(this.w * dpr), h = Math.round(this.h * dpr), c = this.el; if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
        draw(this.ctx, w, h, this.S * dpr, this.yaw, this.p, { foot: this.foot * dpr });
        effects(this.ctx, this.fx, dt, this.S * dpr, w, h - this.foot * dpr, this.rig.name === 'sleep' ? 1.7 : 3.6);
        c.style.transform = `translate(${this.x - this.w / 2}px,${this.y - this.h + this.foot}px)`;
    }
}
export function effects(ctx, fx, dt, u, w, ground, base) {
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.textAlign = 'center';
    for (const f of [...fx]) {
        f.t += dt; if (f.t > 1.9) { fx.splice(fx.indexOf(f), 1); continue; } if (f.t < 0) continue;
        const x = w / 2 + (f.x + sin(f.t * 3) * .15 + (f.k === 'z' ? f.t * .4 : 0)) * u, y = ground - (base + f.t * .8) * u, s = u * (.28 + min(f.t, .5) * .4);
        ctx.globalAlpha = min(1, (1.9 - f.t) * 1.6);
        ctx.fillStyle = LOOK.eye; ctx.font = `700 ${s * 1.6}px ui-rounded, sans-serif`; ctx.fillText('z', x, y);
    }
    ctx.globalAlpha = 1;
}
