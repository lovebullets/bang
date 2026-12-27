/* 흰토끼 — 뱅냥이 뼈대(nyang.js)를 같이 쓰는 동글동글한 토끼 · 긴 귀 · 솜꼬리 · 까만 콩 눈 (status 민정 토끼 눈)
   new Tokki({ parent }).roam() · 걷지 않고 깡총깡총 · 뒷발로 서는 모션은 만들지 말 것 (사용자 뜻)
   생김새 = WHITE · 모션 = POSES · 자주 할 것 = PLAY · 자세 값의 뜻은 nyang.js '자세' (earS = 귀 하나씩 까딱) */
import { Nyang } from './nyang.js?v=10';

export const WHITE = { body: '#fdfcfb', inner: '#f6c3cb', eye: '#3b3634', line: '#c9c3c0', eyeGap: .6, eyeY: -.14, eyeSize: .19, lid: .46, slant: 0, pink: 1, fat: 1.22, limb: .82, rim: .06, long: 1.6, paw: .5, size: 60 };

const { sin, cos, abs, max, min, PI } = Math, TAU = PI * 2;
const lim = x => max(0, min(1, x)), ease = k => (k = lim(k), k * k * (3 - 2 * k)), arc = k => sin(PI * lim(k)), env = (p, a = .16) => ease(p / a) * ease((1 - p) / a);
const to = (a, b, k) => a.forEach((v, i) => { a[i] = v + (b[i] - v) * k; });
const base = (chest, hip, head, feet, more) => ({ chest, hip, head, turn: [0, 0, 0], feet, tail: [0, 0, 0, 0], lid: 0, happy: 0, ear: .06, earS: [0, 0], lift: 0, yaw: 0, pitch: 0, ...more });
const stand = () => base([0, 1.08, .38], [0, 1.12, -.52], [0, 2.2, .8], [[-.36, .27, .98], [.36, .27, .98], [-.68, .27, -.42], [.68, .27, -.42]]);
const sit = () => base([0, 1.26, .16], [0, 1.04, -.5], [0, 2.55, .42], [[-.32, .27, .78], [.32, .27, .78], [-.74, .27, -.06], [.74, .27, -.06]]);
const loaf = () => base([0, 1.0, .3], [0, 1.03, -.5], [0, 1.86, .74], [[-.34, .25, .86], [.34, .25, .86], [-.7, .25, -.3], [.7, .25, -.3]], { ear: .5 });
const flick = (t, a, w = .16) => max(0, sin(t * a)) ** 24 * w * 2;   // 가끔 귀 까딱
const smile = (o, on) => { if (on) o.lid = o.happy = 1; };
// 한 번 깡총 (q 0~1): 웅크림 → 뒷발로 밀기 → 공중 → 앞발부터 내려앉기
const G = .36;
const hop = (u, high, far) => {
    const o = stand(), q = ((u % 1) + 1) % 1, a = lim((q - G) / (1 - G)), up = arc(a), sq = arc(q / G), tilt = q > G ? cos(a * PI) : 0;
    o.lift = up * high; o.chest[1] += tilt * .26 - sq * .2; o.hip[1] -= tilt * .2 + sq * .14; o.head[1] += tilt * .2 - sq * .28; o.head[2] += up * .1; o.turn[1] = -tilt * .1;
    const push = q > G ? ease(a / .25) * ease((1 - a) / .5) : 0;   // 뒷발이 뒤로 뻗었다가 앞으로
    for (const i of [2, 3]) { o.feet[i][2] += -push * far + up * .25; o.feet[i][1] += up * .12; }
    for (const i of [0, 1]) { o.feet[i][2] += -up * .1 + max(0, -tilt) * .35; o.feet[i][1] += up * .3; }
    o.ear = .12 + up * .34 - max(0, -tilt) * .12; o.tail[2] = up * .08; return o;
};
const MOVES = {
    binky: [1.15, (p, t, o) => {   // 빙키: 신나서 공중에서 몸 비틀기
        const sq = arc(p / .26) + arc((p - .78) / .22) * .8, up = arc((p - .2) / .6), w = sin(lim((p - .2) / .6) * TAU);
        o.lift = up * 1.25; o.chest[1] -= sq * .24; o.hip[1] -= sq * .18; o.head[1] -= sq * .34; o.yaw = w * .55; o.turn[0] = -w * .6; o.turn[2] = w * .3; o.hip[0] = w * .22;
        for (const i of [2, 3]) { o.feet[i][2] -= up * .55; o.feet[i][0] += w * .5; o.feet[i][1] += up * .2; } for (const i of [0, 1]) o.feet[i][1] += up * .35; o.ear = .1 + up * .3; smile(o, up > .15);
    }],
    hops: [1.8, (p, t, o) => {   // 제자리 콩콩콩
        const s = env(p, .1), k = abs(sin(p * 3 * PI)) * s, d = Math.floor(min(2.99, p * 3)) % 2 ? -1 : 1;
        o.lift = k * .6; const low = (s - k) * .22; o.chest[1] -= low; o.hip[1] -= low * .8; o.head[1] -= low * 1.3; o.turn[2] = d * k * .16; o.feet.forEach(f => { f[1] += k * .14; }); o.ear = .08 + k * .28; smile(o, s > .5);
    }],
    wash: [3, (p, t, o) => {   // 두 손으로 세수
        const s = env(p, .13), w = sin(t * 9) * s; to(o.feet[0], [-.42 + w * .05, 1.75 + w * .28, 1.42], s); to(o.feet[1], [.42 + w * .05, 1.75 + w * .28, 1.42], s); o.head[1] -= .16 * s - w * .03; o.turn[1] = .2 * s + w * .07; o.earS = [flick(t, 3), flick(t + 1, 3)]; if (s > .6) o.lid = o.happy = 1;
    }, sit],
    ears: [2.8, (p, t, o) => {   // 귀 잡아당겨 빗기
        const s = env(p, .16), w = sin(t * 5) * s; o.turn[2] = -.34 * s; o.turn[0] = .16 * s; o.turn[1] = .12 * s; o.earS = [0, .3 * s + w * .1]; to(o.feet[1], [1.0, 2.5 + w * .5, 1.12], s); to(o.feet[0], [.55, 2.15 + w * .5, 1.4], s); if (s > .6) o.lid = o.happy = 1;
    }, sit],
    flop: [4, (p, t, o) => {   // 옆으로 털썩 눕기
        const s = ease(p / .12) * ease((1 - p) / .14), w = sin(t * 2) * s; to(o.chest, [.1, .92, .35], s); to(o.hip, [-.1, .96, -.6], s); to(o.head, [.62, 1.08, .92], s); o.turn[2] = -1.2 * s; o.turn[0] = .12 * s;
        to(o.feet[0], [-.2, 1.35 + w * .06, 1.3], s); to(o.feet[1], [.75, .8, 1.35], s); to(o.feet[2], [-.55, 1.45 + w * .05, -1.0], s); to(o.feet[3], [.5, 1.0, -1.15], s); o.ear = .06 + .3 * s; smile(o, s > .7);
    }],
    nuzzle: [2.6, (p, t, o) => {   // 부비부비
        const s = env(p, .14), w = sin(t * 4.6) * s; o.head[0] += w * .34; o.head[1] -= .16 * s - abs(w) * .05; o.head[2] += .28 * s; o.chest[0] += w * .1; o.turn[2] = -w * .34; o.turn[0] = w * .26; o.ear = .06 + .26 * s; smile(o, s > .5);
    }, sit],
    nod: [2, (p, t, o) => {   // 까딱까딱: 귀 하나씩
        const s = env(p, .14), w = sin(t * 7) * s; o.turn[2] = w * .2; o.earS = [max(0, w) * .45, max(0, -w) * .45]; o.head[1] += abs(w) * .05;
    }, sit],
    shake: [1.3, (p, t, o) => {   // 부르르 털기
        const s = env(p, .2), w = sin(t * 34) * s; o.turn[2] = w * .2; o.turn[0] = w * .14; o.head[1] -= .1 * s; o.ear = .06 + .24 * s; o.earS = [w * .14, -w * .14]; o.hip[0] = -w * .06; if (s > .4) o.lid = 1;
    }],
    stretch: [2, (p, t, o) => {   // 쭈욱
        const s = env(p, .26); to(o.chest, [0, .98, .55], s); to(o.hip, [0, 1.3, -.72], s); to(o.head, [0, 1.75, 1.25], s); to(o.feet[0], [-.4, .27, 1.75], s); to(o.feet[1], [.4, .27, 1.75], s); o.turn[1] = -.16 * s; o.ear = .06 + .5 * s; if (s > .5) o.lid = 1;
    }],
};
const LONG = Object.fromEntries(Object.entries(MOVES).map(([k, m]) => [k, m[0]]));
export const POSES = {
    idle(t) { const o = stand(), b = sin(t * 2.6) * .03; o.chest[1] += b; o.head[1] += b * 1.5; o.turn[0] = sin(t * .8) * .16; o.earS = [flick(t, 1.3), flick(t + 1.7, 1.1)]; o.tail[3] = max(0, sin(t * 1.1)) ** 12 * sin(t * 30) * .06; return o; },
    sit(t) { const o = sit(), b = sin(t * 2.4) * .028; o.chest[1] += b; o.head[1] += b * 1.7; o.turn[0] = sin(t * .55) * .26; o.earS = [flick(t, 1.2), flick(t + 2.1, .9)]; return o; },
    loaf(t) { const o = loaf(), b = sin(t * 1.9) * .03; o.chest[1] += b; o.hip[1] += b; o.head[1] += b * 1.6; o.earS = [flick(t, .8, .12), 0]; return o; },
    sleep(t) { const o = loaf(), b = sin(t * 1.6) * .045; o.chest[1] += b - .04; o.hip[1] += b; o.head = [.12, 1.42 + b * .5, .9]; o.turn = [.12, .16, .1]; o.ear = .86; o.lid = 1; return o; },
    hop1: (t, u) => hop(u, .62, .5), hop2: (t, u) => hop(u, .95, .95),
    ...Object.fromEntries(Object.entries(MOVES).map(([k, [long, f, from = stand]]) => [k, t => { const o = from(); f(lim(t / long), t, o); return o; }])),
};
const x = (n, k) => Array(k).fill(n), any = a => a[Math.floor(Math.random() * a.length)], rnd = (a, b) => a + Math.random() * (b - a);
// 여러 번 적은 것 = 더 자주
export const PLAY = { stand: [...x('flop', 5), ...x('shake', 3), 'binky', 'hops'], sit: [...x('wash', 4), ...x('ears', 3), ...x('nod', 2), 'nuzzle'], call: ['nuzzle', 'nuzzle', 'nod', 'binky', 'hops'], pet: ['binky', 'flop', 'nuzzle', 'hops', 'ears', 'nod'], rare: ['wash'] };
const KIT = {
    name: '흰토끼', look: WHITE, poses: POSES, long: LONG, play: PLAY, eyes: { idle: ['bean'], loaf: ['bean', 'bean', 'doze'] }, stride: { hop1: 1.75, hop2: 3.1 }, speed: [3.1, 6.6], low: [1.06, 1.08, 1.3],
    front: ['idle', 'sit', ...Object.keys(MOVES)], air: u => (u % 1) > G, pulse: u => (u % 1) > G ? 1 / (1 - G) : 0,
};
export class Tokki extends Nyang {
    constructor(o = {}) { super({ kit: KIT, ...o }); }
    go(x, y, run) { const [a, b, c, d] = this.bounds(); this.goal = [max(a, min(c, x)), max(b, min(d, y))]; this.fast = run; this.gait = run ? 'hop2' : 'hop1'; this.rig.u = 0; this.ready = this.rig.name === 'sleep' || this.rig.name === 'loaf' ? .7 : 0; if (this.ready) this.rig.set('stretch', .4); }
    next() {
        const r = Math.random(), now = this.rig.name, [a, b, c, d] = this.bounds();
        if (this.still.matches) { this.rig.set('sit'); this.wait = 9; return; }
        if (now === 'loaf' && r < .6) { this.rig.set('sleep', .9); this.wait = rnd(8, 14); return; }
        if (now === 'sleep') { this.act('stretch'); return; }
        if (now === 'sit' && r < .5) { this.act(any(PLAY.sit)); return; }
        if (now === 'idle' && r < .45) { this.act(any(PLAY.stand)); return; }
        if (now === 'hop1' || now === 'hop2' || r < .25) { const [n, s, e] = any([['sit', 3, 6], ['idle', 1.5, 3.5], ['loaf', 4, 7]]); if (n !== now) { this.rig.set(n, .4); this.wait = rnd(s, e); return; } }
        this.go(rnd(a, c), rnd(b, d), Math.random() < .15);
    }
    face(p, dt) { p = super.face(p, dt); return p.lid > .9 || p.eyes === 'dot' ? p : { ...p, eyes: 'bean' }; }
}
