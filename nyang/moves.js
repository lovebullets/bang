/* 뱅냥이 놀이 모션 — status(시온 · 민정 상태 화면) 모션 목록을 고양이 몸으로 새로 만든 것
   모션 하나 = MOVES 한 줄 [걸리는 초, (p 0~1 진행, t 초, o 자세) => 자세 바꾸기, 앉아서 시작?]
   **뒷발로 서는 모션은 만들지 말 것** (서서 걷기 · 서서 돌기 · 사용자 뜻) — 네 발이나 앉아서만
   더할 땐 여기 한 줄 + 아래 PLAY(저절로 할 것) 에 이름 · 자세 값의 뜻은 nyang.js '자세' */
const { sin, cos, abs, max, min, PI } = Math, TAU = PI * 2;
const lim = x => max(0, min(1, x)), ease = k => (k = lim(k), k * k * (3 - 2 * k)), arc = k => sin(PI * lim(k));
const env = (p, a = .16) => ease(p / a) * ease((1 - p) / a);                 // 들어갔다 나오기
const to = (a, b, k) => a.forEach((v, i) => { a[i] = v + (b[i] - v) * k; });   // 자세 한 곳을 k 만큼 옮기기
const smile = (o, on) => { if (on) o.lid = o.happy = 1; };

const MOVES = {
    jump: [1.05, (p, t, o) => {   // 점프: 웅크렸다가 폴짝
        const load = arc(p / .3) + arc((p - .74) / .24) * .8, up = arc((p - .24) / .52), f = lim((p - .24) / .52);
        o.lift = up * 1.35; o.chest[1] -= load * .5; o.hip[1] -= load * .42; o.head[1] -= load * .62; o.ear = load * .3;
        o.chest[1] += up * (.35 - f * .5); o.head[1] += up * (.4 - f * .4); o.feet.forEach((q, i) => { q[1] += up * .38; q[2] += up * (i < 2 ? .3 : -.3); });
        o.tail[1] += up * .7 - load * .5; smile(o, up > .15);
    }],
    hop: [1.9, (p, t, o) => {   // 콩콩: 네 발로 제자리에서 세 번 · 고개는 좌우로
        const s = env(p, .1), q = p * 3, k = abs(sin(q * PI)) * s, side = Math.floor(min(2.99, q)) % 2 ? -1 : 1, low = (1 - abs(sin(q * PI))) * s;
        o.lift = k * .62; o.chest[1] -= low * .3; o.hip[1] -= low * .26; o.head[1] -= low * .4; o.turn[2] = side * k * .18; o.feet.forEach((f, i) => { f[1] += k * .16; f[2] += k * (i < 2 ? .1 : -.1); }); o.tail[0] += side * k * .4; o.tail[1] += k * .4; smile(o, s > .6);
    }],
    wave: [2.2, (p, t, o) => {   // 인사: 한 손 흔들흔들
        const s = env(p, .17), w = sin(t * 11) * s;
        to(o.feet[1], [1.5 + w * .34, 2.75 + abs(w) * .1, .62], s); o.chest[0] -= .1 * s; o.head[0] -= .16 * s; o.turn[2] = (.17 + w * .03) * s; o.head[1] += .06 * s; to(o.tail, [.95, -.35 + sin(t * 5) * .15, .2, .02], s); smile(o, s > .7);
    }, 1],
    bow: [1.9, (p, t, o) => {   // 꾸벅: 앉은 채로 고개 숙여 인사
        const k = ease((p - .12) / .22) * ease((.88 - p) / .22);
        to(o.chest, [0, 1.36, .5], k); to(o.head, [0, 2.02, 1.32], k); o.turn[1] = k * .55; o.ear = k * .18; if (k > .3) o.lid = 1;
    }, 1],
    sway: [4, (p, t, o) => {   // 흔들흔들: 앉아서 몸 좌우로
        const s = env(p, .1), w = sin(t * 4.7) * s, b = abs(cos(t * 4.7)) * s;
        o.chest[0] = w * .2; o.head[0] = w * .46; o.turn[2] = -w * .24; o.head[1] += b * .1; o.feet[w > 0 ? 0 : 1][1] += abs(w) * .3; to(o.tail, [.95 + w * .3, -.35, .2, .02], abs(s)); smile(o, s > .6);
    }, 1],
    shiver: [2, (p, t, o) => {   // 덜덜
        const s = env(p, .12), j = sin(t * 58) * .055 * s;
        o.chest[0] += j; o.hip[0] -= j; o.head[0] += j * 1.5; o.turn[2] = sin(t * 47) * .05 * s; o.chest[1] -= .32 * s; o.hip[1] -= .3 * s; o.head[1] -= .62 * s; o.head[2] -= .18 * s; o.ear = .45 * s; to(o.tail, [1.5, -1, .1, .2], s);
        o.feet.forEach((f, i) => { f[0] *= 1 - .22 * s; f[2] += (i < 2 ? -.22 : .22) * s; }); o.lid += .2 * s;
    }],
    stomp: [2.4, (p, t, o) => {   // 뽀득뽀득: 제자리걸음
        const s = env(p, .1), w = sin(t * 12.5), a = max(0, w), b = max(0, -w);
        [a, b, b, a].forEach((k, i) => { o.feet[i][1] += k * .62 * s; o.feet[i][2] += (i < 2 ? .14 : 0) * k * s; }); o.chest[0] += w * .09 * s; o.hip[0] -= w * .09 * s; o.head[0] += w * .13 * s; o.turn[2] = -w * .11 * s; o.head[1] += abs(w) * .1 * s; o.chest[1] += abs(w) * .06 * s; o.turn[1] = .16 * s; o.tail[1] += .35 * s; o.tail[0] += w * .25 * s;
    }],
    angel: [4.2, (p, t, o) => {   // 눈천사: 납작 엎드려 팔다리 파닥
        const s = ease(p / .12) * ease((1 - p) / .13), w = (.5 + .5 * sin(t * 6.4)) * ease((p - .12) / .08) * ease((.88 - p) / .06);
        to(o.chest, [0, .68, .4], s); to(o.hip, [0, .7, -.8], s); to(o.head, [0, 1.12, 1.35], s); [-1, 1].forEach((d, i) => { to(o.feet[i], [d * (1.3 + w * .5), .26, 1.15 - w * .95], s); to(o.feet[i + 2], [d * (.8 + w * .6), .26, -1.35 + w * .5], s); }); to(o.tail, [w * .9 - .45, -1.1, .12, .02], s); o.head[1] += w * .06; o.ear = .1 * s; smile(o, s > .7);
    }],
    flop: [5.2, (p, t, o) => {   // 발라당: 옆으로 털썩 → 배 보이며 뒹굴뒹굴 → 일어나기 (머리 · 목 · 몸통이 같이 돎)
        const s = ease(p / .13) * ease((1 - p) / .13), q = lim((p - .16) / .68), w = sin(t * 5) * s, a = -(1.35 + .95 * (.5 - .5 * cos(q * TAU * 2))) * s, r = (x, y) => [x * cos(a) - y * sin(a), x * sin(a) + y * cos(a)];
        o.roll = a; to(o.chest, [0, .68, .42], s); to(o.hip, [0, .7, -.62], s); to(o.head, [-sin(a) * .3, 1.02, 1.16], s); o.turn[2] = a; o.turn[1] = .12 * s; o.turn[0] = w * .06;
        [[-.36, -1.0, .72], [.36, -1.0, .6], [-.44, -.98, -.72], [.44, -.98, -.86]].forEach(([x, y, z], i) => { const [fx, fy] = r(x, y + w * (i % 2 ? .1 : -.1)); to(o.feet[i], [fx, max(.26, .7 + fy), z + w * (i % 3 ? .1 : -.1)], s); });
        to(o.tail, [.5 + w * .4, -1.1, .12, .06], s); smile(o, s > .75);
    }],
    roll: [1.35, (p, t, o) => {   // 앞구르기: 머리를 품에 넣고 공처럼 데굴
        const s = ease(p / .2) * ease((1 - p) / .18), a = TAU * ease((p - .12) / .74);
        to(o.chest, [0, 1.15, .02], s); to(o.hip, [0, .95, -.42], s); to(o.head, [0, 1.3, .4], s); o.turn[1] = .7 * s; to(o.feet[0], [-.5, .42, .62], s); to(o.feet[1], [.5, .42, .62], s); to(o.feet[2], [-.56, .34, .02], s); to(o.feet[3], [.56, .34, .02], s); to(o.tail, [1.35, -1, .14, .24], s);
        const low = (v, r) => 1.1 + (v[1] - 1.1) * cos(a) - v[2] * sin(a) - r; o.pitch = a; o.lift = -min(low(o.head, 1), low(o.hip, .62), low(o.feet[2], .3)) * s; o.ear = .5 * s; if (s > .5) o.lid = 1;   // 늘 바닥에 닿게
    }],
    nuzzle: [2.8, (p, t, o) => {   // 부비부비: 앉아서 볼을 비빔
        const s = env(p, .14), w = sin(t * 4.4) * s, b = abs(cos(t * 4.4)) * s;
        to(o.chest, [0, 1.5, .52], s); to(o.head, [0, 2.45, 1.15], s); o.head[0] += w * .42; o.chest[0] += w * .12; o.head[1] += b * .16; o.turn[2] = -w * .42; o.turn[0] = w * .3; o.turn[1] = -.12 * s; o.ear = .16 * s; to(o.tail, [.95 + w * .2, .1, .2, .02], s); smile(o, s > .5);
    }, 1],
};
export const LONG2 = Object.fromEntries(Object.entries(MOVES).map(([k, m]) => [k, m[0]]));
// 저절로 하는 놀이: 서 있을 때 · 앉아 있을 때 · 눌러서 불렀을 때 와서 · 쓰다듬었을 때
// 여러 번 적은 것 = 더 자주 · 나른한 고양이라 점프 · 콩콩은 가끔만 (사용자 뜻)
const x = (n, k) => Array(k).fill(n);
export const PLAY = { stand: [...x('flop', 8), ...x('angel', 5), ...x('stomp', 3), ...x('shiver', 2), ...x('jump', 3), ...x('hop', 3)], sit: ['wave', 'bow', 'sway', 'nuzzle'], call: [...x('nuzzle', 6), ...x('flop', 5), ...x('wave', 4), ...x('bow', 4), 'jump'], pet: ['flop', 'nuzzle', 'knead', 'sway', 'wave', 'roll'], rare: ['jump', 'hop'] };   // rare = 눌렀을 때 아주 가끔 끼는 것
export const moves = (stand, sit) => ({
    ...Object.fromEntries(Object.entries(MOVES).map(([k, [long, f, low]]) => [k, t => { const o = low ? sit() : stand(); f(lim(t / long), t, o); return o; }])),
    // 스케이트: 미끄러지며 다니기 (걸음 u 에 맞춤)
    skate(t, u) {
        const o = stand(), w = sin(u * TAU), a = max(0, w), b = max(0, -w);
        o.chest[1] -= .2; o.hip[1] -= .16; o.head[1] -= .22; o.head[2] += .16; o.chest[0] = w * .16; o.hip[0] = w * .12; o.head[0] = w * .2; o.turn[2] = -w * .16; o.yaw = w * .16;
        to(o.feet[0], [-.55, .3, 1.2], 1); to(o.feet[1], [.55, .3, 1.05], 1); o.feet[2] = [-.5 - a * .55, .3 + a * .3, -.75 - a * .75]; o.feet[3] = [.5 + b * .55, .3 + b * .3, -.75 - b * .75]; o.tail = [w * .4, .55, .12, -w * .08]; o.ear = .14; return o;
    },
});
/* 눈 = status 하시온 표정표(MOODS · REACT)와 짝 · 여러 개면 랜덤 (여러 번 적은 것 = 더 자주) · 여기 없는 모션 = 자세가 정한 눈 (웃는 눈 · 쿨쿨 등)
   half 반눈(평온 · 기본) · dot 점(깜짝 · 누른 순간) · flat ㅡㅡ(시크 · 지루함 · 버럭) · doze 쿨쿨(졸림) · 땡글 눈은 뺐음 (사용자 뜻) */
export const EYES = {
    idle: [...x('half', 5), ...x('flat', 2)], sit: [...x('half', 5), ...x('flat', 2), 'doze'], loaf: [...x('half', 3), ...x('flat', 2), ...x('doze', 3)],
    walk: [...x('half', 5), 'flat'], stomp: ['flat'], shiver: ['flat'], stretch: ['doze'],
};
