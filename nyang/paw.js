/* PawCursor(github.com/miniongk/PawCursor)의 동작을 JS로 옮겨 뱅냥이 뼈대에 맞춘 것

MIT License

Copyright (c) 2026 miniongk

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/
const { sin, cos, sqrt, abs, min, max, floor, ceil, round, PI, hypot, exp, atan2, sign } = Math, TAU = PI * 2;
class Vec {
    constructor(x, y, z) { this.x = x; this.y = y; this.z = z; }
    add(b) { return new Vec(this.x + b.x, this.y + b.y, this.z + b.z); }
    sub(b) { return new Vec(this.x - b.x, this.y - b.y, this.z - b.z); }
    mul(t) { return new Vec(this.x * t, this.y * t, this.z * t); }
    put(x, y, z) { this.x += x; this.y += y; this.z += z; return this; }
    dot(b) { return this.x * b.x + this.y * b.y + this.z * b.z; }
    get len() { return hypot(this.x, this.y, this.z); }
    unit(f) { const d = this.len; return d < 1e-7 ? f : this.mul(1 / d); }
    cross(b) { return new Vec(this.y * b.z - this.z * b.y, this.z * b.x - this.x * b.z, this.x * b.y - this.y * b.x); }
    reject(n) { return this.sub(n.mul(this.dot(n))); }
}
const V = (x = 0, y = 0, z = 0) => new Vec(x, y, z), VX = V(1), VY = V(0, 1), VZ = V(0, 0, 1);
const vmix = (a, b, t) => V(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, a.z + (b.z - a.z) * t), quad = (a, b, c, t) => vmix(vmix(a, b, t), vmix(b, c, t), t);
const lim = x => x < 0 ? 0 : x > 1 ? 1 : x, bound = (x, a, b) => max(a, min(x, b)), L = (a, b, t) => a + (b - a) * t, smooth = t => (t = lim(t), t * t * (3 - 2 * t));
const fade = (t, a, b) => smooth((t - a) / (b - a)), hold = (t, a, b, c, d) => fade(t, a, b) * fade(t, d, c), frac = t => t - floor(t), delta = t => t - TAU * round(t / TAU);
const follow = (r, dt) => 1 - exp(-r * dt), bump = (t, m, r) => smooth(1 - abs(t - m) / r), C = t => cos(TAU * t), S = t => sin(TAU * t), lift = t => sin(PI * lim(t));
const FEET = ['fl', 'fr', 'bl', 'br'], CURL = ['cfl', 'cfr', 'cbl', 'cbr'], TAIL = new Set(['tailRise', 'tailSide', 'bend', 'hook', 'ripple', 'wave', 'ground']);
const stand = () => ({ offset: V(), hips: V(0, 28, -16.5), chest: V(0, 29.5, 14), head: V(0, 53, 23), look: V(), fl: V(10, 0, 17), fr: V(-10, 0, 17), bl: V(10, 0, -17), br: V(-10, 0, -17),
    yaw: 0, pitch: 0, roll: 0, scale: 1, hipTilt: 0, chestTilt: 0, cfl: 0, cfr: 0, cbl: 0, cbr: 0, earL: 0, earR: 0, spreadL: 0, spreadR: 0,
    tailRise: .873, tailSide: 0, bend: .83, hook: 0, ripple: 0, wave: 0, ground: 1, tip: 0, open: 1, gx: 0, gy: 0, happy: 0, blush: 0, hearts: 0, snooze: 0 });
function mix(a, b, t, tail = t) {
    const o = {}; t = lim(t); tail = lim(tail);
    for (const k in a) o[k] = a[k] instanceof Vec ? vmix(a[k], b[k], t) : k === 'yaw' || k === 'roll' ? a[k] + delta(b[k] - a[k]) * t : L(a[k], b[k], TAIL.has(k) ? tail : t);
    return o;
}
const ears = (p, f, s) => { p.earL = p.earR = f; p.spreadL = p.spreadR = s; }, tailTo = (p, r, a, c, h) => { p.tailRise = r; p.tailSide = a; p.bend = c; p.hook = h; };
const M = {
    idle(time) {
        const t = frac(time * .25), w = S(t), b = .5 - .5 * C(t * 2), p = stand(), g = hold(t, .38, .58, .64, .84);
        p.hips.x = p.chest.x = .85 * w; p.hips.y += .65 * b; p.chest.y += 1.15 * b; p.scale = 1 + .016 * b;
        p.head = V(1.1 * w, 53.75 - .82 * C(2 * t - .09), 23.2 + .35 * b); p.look = V(.13 * g, .025 * S(t * 2 - .15), .095 * g); p.open = 1 - hold(t, .265, .293, .311, .35);
        p.earL = .2 * bump(t, .596, .052) + .04 * b; p.spreadL = 1.7 * p.earL; p.earR = .18 * bump(t, .66, .05) + .04 * b; p.spreadR = 1.45 * p.earR;
        tailTo(p, .9, .28 * w, .96 - .16 * C(t * 2 + .07), .58 * S(t - .14)); p.ripple = .08; p.wave = TAU * t; p.tip = .22 * S(t - .22); return p;
    },
    sit(time) {
        const t = frac(time / 4), w = S(t), b = .5 - .5 * C(2 * t), p = stand();
        p.hips = V(0, 14, -6); p.chest = V(0, 33.1 + b * 1.05, 3.5); p.scale = 1 + .014 * b; p.head = V(.6 * w, 63.2 - .75 * C(2 * t - .09), 12.2); p.look = V(.471, -.035 + .025 * b, .15 + .075 * w);
        p.fl = V(7.5, 0, 18); p.fr = V(-7.5, 0, 18); p.bl = V(16, 0, 8); p.br = V(-16, 0, 8);
        tailTo(p, .03, 2.35 + .09 * w, .25 * bump(t, .55, .135), -2.1 + .34 * S(t - .1)); p.tip = .28 * S(t - .25); p.open = 1 - hold(t, .366, .392, .411, .448); return p;
    },
    sleep(time) {
        const p = stand(), t = frac(time / 3.6), b = .5 - .5 * C(t), d = .24 * bump(t, .72, .042) - .09 * bump(t, .77, .035);
        p.hips = V(6, 12 + 1.25 * b, -15); p.chest = V(-2, 12 + 1.55 * b, 5); p.head = V(4, 14.32 - .48 * C(t - .1), 22); p.look = V(.91, .17 + .03 * b, .244);
        p.fl = V(13, 0, 9); p.fr = V(-4, 0, 16); p.bl = V(17, 0, 1); p.br = V(-9, 0, -10); p.cfl = p.cfr = 1; p.cbl = p.cbr = .6; p.scale = 1 + .038 * b;
        tailTo(p, -.174, 1.47, 0, 2.44 + .12 * b); ears(p, .14, .07); p.earL += d; p.spreadL = .1 + d * .8; p.open = 0; p.snooze = 1; return p;
    },
    step(run, t, leg, dist) {
        const front = leg < 2, ph = frac(t - (run ? [.51, .43, 0, .07] : [.25, .75, 0, .5])[leg]), duty = run ? .27 : .62, sw = lim((ph - duty) / (1 - duty)), am = lift(sw);
        const z = (run ? front ? 22 : -16 : front ? 17 : -17) + dist * (duty * .5 - ph + smooth(sw)), wd = run ? front ? 7.5 : 9 : 8.6 - 1.4 * am;
        return [V((leg % 2 ? -1 : 1) * wd, (run ? front ? 13 : 12 : front ? 10.5 : 9) * am * (1.39 - .8 * sw), z), (run ? .9 : .8) * lim(am * am * (1.96 - 2.13 * sw) + .39 * am * (1 - sw))];
    },
    stride(run, ph, dist) {
        const t = frac(ph), p = stand();
        if (run) {
            const a = C(t - .36), b = 2.3 * C(2 * t + .26), e = .15 + .14 * C(t - .08);
            p.hips = V(0, 28 + 4.8 * C(t + .14) + b, -16 - 5.2 * a); p.chest = V(0, 29 + 4.3 * C(t - .3) + b, 14 + 5.6 * a); p.head = V(0, 49.2 + 2.9 * a + b * .85, 27.2 + 5.4 * a); p.scale = 1 + .048 * C(t - .3); p.look.y = .122 + .125 * C(t + .04);
            tailTo(p, .52 + .22 * C(t - .18), .12 * S(t), .62 + .36 * C(t - .42), .3 * S(t - .16)); p.ripple = .36; p.wave = -TAU * t; p.tip = .32 * S(t - .25); ears(p, e, .11 + .08 * S(t - .06));
        } else {
            const b = S(t - .06), l = -C(t - .06);
            p.hips = V(1.9 * b, 27.4 + 1.55 * C(t * 2 + .38), -16.5); p.chest = V(1.65 * l, 29.1 + 1.5 * C(t * 2 - .12), 14); p.head = V(-1.1 * C(t - .12), 52.1 + 1.35 * C(t * 2 - .28), 24.6 + .9 * C(t * 2 - .3)); p.scale = 1 + .018 * C(t * 2 - .15);
            p.hipTilt = .13 * b; p.chestTilt = .105 * l; p.look = V(0, .052 + .048 * C(t * 2 - .22), .048 * C(t - .08));
            tailTo(p, .86 + .09 * C(t * 2 + .2), .24 * S(t - .2), 1.06 + .18 * C(t * 2 - .05), -.56 * S(t + .07)); p.ripple = .14; p.wave = -TAU * t; p.tip = .24 * S(t - .15); p.earL = p.earR = .055 * C(t * 2 - .38);
        }
        for (let i = 0; i < 4; i++) [p[FEET[i]], p[CURL[i]]] = M.step(run, t, i, dist);
        return p;
    },
    swat(p, paw, t, facing, mv) { // 앞발 톡
        const s = paw === 2 ? -1 : 1, hand = s === 1 ? 0 : 1, turn = s * facing, rear = 1 - fade(turn, -.68, .68) * fade(turn, 2.22, 1.53), up = fade(t, 0, .24); let down = lim((t - .24) / .16); down *= down;
        const hi = up * (1 - down), pr = down * (1 - fade(t, .565, .765)), wind = s * .419 * rear * hi, mass = 1 - .55 * mv, push = hold(t, .4, .536, .54, .619), load = down * (1 - fade(t, .54, .87));
        p.yaw += wind * (1 - .6 * mv); p.hips.put(0, (-7 * hi - 1.5 * pr) * mass, (L(1.5, 3.5, rear) * hi + 4.5 * pr) * mass); const cw = 1 - .3 * mv;
        p.chest.put(s * (-4 * hi + 2 * pr) * cw, (6.5 * hi - 9 * pr - .7 * push) * cw, (hi * (-12 + 5 * rear) + 4 * pr) * cw); const hw = 1 - .15 * mv;
        p.head.put(-9 * s * hi * hw, (4 * hi - load * 14 - push) * hw, ((-11 + 2.5 * rear) * hi + 2 * load) * hw); p.look.put(s * ((.07 - .04 * rear) * hi + .105 * pr), .033 * hi + .245 * load, s * (-(.24 + .04 * rear) * hi + .09 * pr));
        p.chestTilt += s * .174 * (hi + .67 * pr); const e = .16 * hi + .46 * load - .08 * bump(t, .64, .08); p.earL += e; p.earR += e; p.spreadL += .17 * load; p.spreadR += .17 * load;
        p.scale *= 1 + .035 * hi - bump(t, .44, .075) * .06 + bump(t, .6, .085) * .022; p.tailRise += .22 * hold(t, .29, .46, .59, .83); p.tailSide += s * (-.19 * hi + .1 * pr); p.hook += s * (-.18 * hi + .28 * pr);
        const pull = lim((t - .55) / .45), rec = 7.4 * lift(pull) ** 1.45, back = 1 - (1 - pull) ** 2.3;
        for (let i = 0; i < 4; i++) {
            const f = p[FEET[i]], sd = i % 2 ? -1 : 1;
            if (i === hand) {
                const a = vmix(f, V((27 + 11 * rear) * sd, 47 + 8 * rear, 25.6 - 15.6 * rear), hi), g = vmix(V(sd * 5, 0, 40 + .6 * push), f, back); g.y += rec;
                p[FEET[i]] = vmix(a, g, down); p[CURL[i]] = (.24 - .06 * rear) * hi + .08 * rec;
            } else { const q = V(f.x * cos(wind) - f.z * sin(wind), f.y, f.z * cos(wind) + f.x * sin(wind)); if (i < 2) q.z -= pr; p[FEET[i]] = vmix(q, f, mv); }
        }
        return p;
    },
    wake(t) { // 일어나며 기지개
        let p = M.sleep(0); const pk = fade(t, .01, .128), r = fade(t, .18, .338), bow = fade(t, .34, .5), up = fade(t, .604, .752);
        p.snooze = 1 - fade(t, 0, .05); p.head.y += 10 * pk; p.look = vmix(p.look, V(.45, 0, .07), pk); const hy = p.head.y; p = mix(p, stand(), r);
        const open = lim(.52 * pk - .45 * bump(t, .175, .042) + .14 * r - .66 * bow + .46 * up + .54 * fade(t, .865, .935) - .43 * bump(t, .85, .057));
        p.hips.y = L(12, 22, fade(t, .209, .367)) + 11.5 * bow - 4.8 * up; p.hips.z = L(-15, -14, r) - 5 * bow + 2.2 * up;
        p.chest = vmix(V(-2, 12, 5), V(0, 19, 7), r); p.chest.y -= 7.2 * bow; p.head = vmix(V(4, hy, 22), V(0, 39.5, 18), r).put(0, -14 * bow, 3.2 * bow); p.look.y += .06 * r - .31 * bow; p.scale = 1 + .04 * bow * (1 - up);
        tailTo(p, -.17 + 1.9 * fade(t, .237, .524), 1.47 * (1 - fade(t, .218, .449)), .98 * fade(t, .21, .419) - .25 * fade(t, .5, .65), 2.44 - 2.88 * fade(t, .225, .421));
        p.fl.z = p.fr.z = 9 + 9 * r + 22 * fade(t, .32, .502); p.fl.y = 4 * bump(t, .3, .07) + 5 * bump(t, .669, .067); p.fr.y = 3 * bump(t, .325, .07) + 4 * bump(t, .695, .063); p.bl.z = p.br.z = L(p.bl.z, -18, r);
        p = mix(p, M.idle(0), up); p.open = open; const sh = hold(t, .747, .785, .875, .923) * S(t * 16.5 + .24); p.look.x += sh * .21; p.look.z += sh * .25; p.earL += sh * .32; p.earR -= sh * .32; p.head.y += bump(t, .766, .132) * 2.2; return p;
    },
    purr(t) { // 한 바퀴 돌기
        const p = stand(), wd = bump(t, .076, .081), up = hold(t, .087, .179, .795, .948), c = 3.9 * (t - .114), tm = bound(t - .083, 0, .814), w = .14;
        p.yaw = TAU * (tm < w ? tm * tm / (2 * w) : tm > .814 - w ? .814 - w - (.814 - tm) ** 2 / (2 * w) : tm - .5 * w) / (.814 - w);
        p.hips.put(-1.3 * up * C(c), up * (2.3 + .8 * S(c + .03)) - 2.5 * wd, 0); p.chest.put(1.3 * up * C(c), up * (3.5 + .9 * S(c - .063)) - 3 * wd, 0); p.hipTilt = .07 * up * C(c); p.chestTilt = -p.hipTilt;
        p.head.put(0, up * (5 + S(c + .06)) - 4.5 * wd, -up); p.look = V(.244 * up, -.12 * up + .12 * wd, .12 * up * S(t - .052)); const wt = hold(t, .115, .164, .834, .917);
        for (let i = 0; i < 4; i++) { const sd = i === 0 || i === 3 ? 1 : -1, ph = c - .017 * i, a = wt * .27 * S(ph * 2) * sd, f = p[FEET[i]]; p[FEET[i]] = V(f.x * cos(a) - f.z * sin(a), wt * 12 * max(0, -sd * C(ph)), f.z * cos(a) + f.x * sin(a)); }
        tailTo(p, .873 + .698 * hold(t, .055, .17, .85, .979), 0, L(.83, .1, up), -.4 - .18 * up + .15 * up * C(c * 2)); p.happy = hold(t, .08, .16, .9, .98); p.hearts = up; return p;
    },
    wash(t) { // 세수
        const p = M.sit(t * 2.45), a = hold(t, .05, .15, .85, .96), cy = frac(lim((t - .12) / .76) * 2), lk = hold(cy, 0, .18, .3, .46), sw = lim((cy - .38) / .56), arc = lift(sw), eb = bump(sw, .48, .22);
        p.chest.y += 2.2 * a; p.head.put(2.8 * a - 1.8 * lk, -4.8 * a - 2.8 * lk + 3 * arc, 3.5 * a + 2 * lk); p.look = V(.32 * a - .14 * lk, .24 * a + .22 * lk - .12 * arc, -.22 * a - .18 * arc);
        p.fl = vmix(p.fl, vmix(V(22 - 4.5 * sw, 46 + 13 * arc, 20.5 + 4.5 * cos(sw * PI)), V(13.5, 35.5, 29.5), lk), a); p.cfl = (.35 + .48 * lk + .35 * arc) * a; p.earL += .78 * eb * a; p.spreadL += .32 * eb * a; p.happy = (.76 * arc + .38 * lk) * a; p.open = 1 - (.85 * arc + .48 * lk) * a; return p;
    },
    knead(t) { // 꾹꾹이
        const p = stand(), a = hold(t, .05, .16, .84, .96), st = t * 4, w = S(st), l = max(0, w), r = max(0, -w);
        p.hips = V(-1.8 * w * a, 30.2 + 2.2 * a, -17.5); p.chest = V(2.2 * w * a, 20.5 - 2.6 * a + 1.8 * abs(w), 13.8); p.head = V(2 * w * a, 42.5 - 2.8 * a + 1.6 * abs(w), 23.8); p.scale = 1 - .028 * abs(w) * a; p.chestTilt = .23 * w * a; p.hipTilt = -.11 * w * a;
        p.look = V(.18 * a, .22 * a + .06 * abs(w), .18 * w * a); p.fl = V(8.8 + 1.2 * r * a, 13.5 * l * a, 21.5 + 6.2 * l * a - 1.2 * r * a); p.fr = V(-8.8 - 1.2 * l * a, 13.5 * r * a, 21.5 + 6.2 * r * a - 1.2 * l * a); p.cfl = (.18 + .8 * l) * a; p.cfr = (.18 + .8 * r) * a;
        p.bl = V(10.5, 0, -18); p.br = V(-10.5, 0, -18); tailTo(p, 1.22, .28 * w, .62, .46 * S(st * .5)); p.ripple = .18; p.wave = TAU * t * 1.5; ears(p, .2 * a, .18 * a); p.happy = .86 * a; p.open = 1 - .86 * a; p.tip = .56 * C(st * .5); return p;
    },
    both(p, t) { // 두 발 펀치
        const coil = hold(t, 0, .084, .086, .27), up = fade(t, .075, .265); let down = lim((t - .27) / .13); down *= down;
        const hi = up * (1 - down), pr = down * (1 - fade(t, .58, .765)), load = down * (1 - fade(t, .56, .87)), pull = lim((t - .57) / .43), back = 1 - (1 - pull) ** 2.3, rec = 7.4 * lift(pull) ** 1.45;
        p.hips.put(0, -7 * lim(coil + hi), 3.1 * hi + 5.5 * pr); p.chest.put(0, 13.5 * hi - 4.5 * coil - 10 * pr, -14 * hi - .5 * coil + 4 * pr); p.head.put(0, 12 * hi - 7 * coil - 16 * load, -14 * hi + 3 * load); p.look.y += .107 * coil - .07 * hi + .28 * load;
        const e = .18 * hi + .14 * coil + .54 * load; p.earL += e; p.earR += e; p.tailRise += -.42 * hold(t, .13, .31, .34, .45) + .44 * hold(t, .29, .46, .59, .83); p.hook += .42 * hi;
        for (const [k, s] of [['fl', 1], ['fr', -1]]) { const f = p[k], a = vmix(f, V(39 * s, 58, 9), hi).put(1.4 * s * coil, 5.2 * coil, 2 * coil), g = vmix(V(7.5 * s, 0, 40), f, back); g.y += rec; p[k] = vmix(a, g, down); }
        return p;
    },
    roll(t) { // 앞구르기
        const q = stand(); q.hips = V(0, 18, -10); q.chest = V(0, 26, 0); q.head = V(0, 21, 14); q.look.y = .56; q.fl = V(7, 3, 6); q.fr = V(-7, 3, 6); q.bl = V(9, 2, -2); q.br = V(-9, 2, -2); tailTo(q, -2.01, 0, -2.09, 0); ears(q, 1, 0); q.open = 0;
        const p = mix(stand(), q, hold(t, 0, .2, .78, 1)); p.pitch = TAU * smooth((t - .1) / .8); return p;
    }
};
/* PawCursor 뼈대 → 뱅냥이 뼈대. 서기 · 앉기에서 달라진 만큼만 얹어 뱅냥이 비율을 지킨다 */
const K = 19, near = p => vmix(p.chest, p.head, .85);
function fit(p, mine, base, calm = 1) {
    const o = mine(), d = (to, a, b) => [to[0] + (a.x - b.x) / K, to[1] + (a.y - b.y) / K, to[2] + (a.z - b.z) / K];
    o.chest = d(o.chest, p.chest, base.chest); o.hip = d(o.hip, p.hips, base.hips); o.head = d(o.head, near(p), near(base));
    o.turn = [(p.look.x - base.look.x) * calm, (p.look.y - base.look.y) * calm, (p.look.z - base.look.z) * calm];
    o.feet = ['fr', 'fl', 'br', 'bl'].map((k, i) => { const f = d(o.feet[i], p[k], base[k]); f[1] = max(.26, f[1]); return f; });
    o.tail = [o.tail[0] + p.tailSide - base.tailSide, o.tail[1] + p.tailRise - base.tailRise, o.tail[2] + (p.bend - base.bend) / 9, o.tail[3] + (p.hook - base.hook) / 9];
    o.lid = L(1, o.lid, bound(p.open, 0, 1)); o.happy = p.happy; if (p.happy > .5) o.lid = 1; o.ear = bound((p.earL + p.earR) * .4, 0, .5); o.yaw = p.yaw; o.pitch = p.pitch; return o;
}
export const LONG = { wash: 3, knead: 3, spin: 2.6, roll: 1.15, punch: .62, both: .74, yawn: 3 };   // 한 번 하는 데 걸리는 초
export const pawPoses = (stand0, sit0) => {
    const S0 = stand(), T0 = M.sit(0), once = (n, f, sit, calm) => t => fit(f(lim(t / LONG[n] % 1.12)), sit ? sit0 : stand0, sit ? T0 : S0, calm);
    return {
        trot: (t, u) => fit(M.stride(false, u, 40), stand0, S0), dash: (t, u) => fit(M.stride(true, u, 100), stand0, S0),
        wash: (f => t => { const p = f(t); if (p.feet[1][1] > 1.2) { p.lid = p.happy = 1; } return p; })(once('wash', M.wash, 1, .45)), knead: once('knead', M.knead), spin: once('spin', M.purr), roll: once('roll', M.roll), yawn: once('yawn', M.wake, 0, .5), both: once('both', t => M.both(stand(), t)),
        punch: t => { const n = LONG.punch, i = floor(t / n / 1.12); return fit(M.swat(stand(), i % 2 + 1, lim(t / n % 1.12), .5, 0), stand0, S0); }
    };
};
