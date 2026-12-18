# 미분류함 AI 제안 (버튼 누를 때만 · 사이트가 data/caveduck/ai/req.json 을 올리면 실행)
#   req {room, at, ids, memo} → data/caveduck/ai/<방>.json {req, at, items:[{from, to, n, title, series, cat}], err}
#   OOC 서랍: req {kind:'ooc', at, ids, cats} → data/caveduck/ai/ooc.json {req, at, cats:[{name, ids}], junk:[ids], err}
#   제안만 함: 원문은 손대지 않음 · 묶는 건 사이트에서 사람이 ✓
#   공개 저장소라 내용 · 주소 · 파일 이름은 로그에 안 남김
import json, os, re, sys, time, urllib.request, urllib.error
from datetime import datetime, timezone

BASE = 'data/caveduck/'
REQ = BASE + 'ai/req.json'
KEYS = ['GEMINI_API_KEY_5', 'GEMINI_API_KEY_4', 'GEMINI_API_KEY_3', 'GEMINI_API_KEY_2']
MODELS = ['gemini-3.6-flash', 'gemini-3.5-flash', 'gemini-2.5-flash']
UUID = re.compile(r'^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$')


sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import vault as VLT   # 저장소 잠금 (VAULT_KEY) · 잠긴 파일 풀고 결과도 잠금


def load(p, fb=None):
    try:
        with open(p, 'rb') as f:
            b = f.read()
    except FileNotFoundError:
        return fb
    if VLT.is_sealed(b):
        try:
            b = VLT.open_bytes(b)
        except Exception:
            raise RuntimeError('잠긴 파일을 못 풀었어요 (VAULT_KEY 확인)')
    return json.loads(b.decode('utf-8'))


def pick(o, prefer):
    if not o:
        return ''
    if isinstance(o, str):
        return o
    for k in prefer:
        if k and isinstance(o.get(k), str) and o[k].strip():
            return o[k]
    for v in o.values():
        if isinstance(v, str) and v.strip():
            return v
    return ''


def text_of(t):
    e = t.get('edit') or {}
    d = t.get('data') or {}
    q = e.get('q') if e.get('q') is not None else ('' if d.get('greeting') else pick(d.get('query'), [d.get('lang_llm_in'), d.get('user_lang'), 'ko']))
    a = e.get('a') if e.get('a') is not None else pick(d.get('answer'), [d.get('fixed_by_user') and d.get('fixed_lang'), d.get('lang_llm_out'), 'ko'])
    return q or '', a or ''


def clean(s, n):
    s = re.sub(r'```[\s\S]*?```', ' ', s or '')
    s = re.sub(r'<[^>]+>', ' ', s)
    s = re.sub(r'[*_#>`]+', '', s)
    s = re.sub(r'\s+', ' ', s).strip()
    return s[:n] + ('…' if len(s) > n else '')


def kst(at):
    if not at:
        return ''
    try:
        if isinstance(at, (int, float)):
            x = at if at < 1e12 else at / 1000
            d = datetime.fromtimestamp(x, timezone.utc)
        else:
            s = at if re.search(r'Z|[+-]\d\d:?\d\d$', at) else at + 'Z'
            d = datetime.fromisoformat(s.replace('Z', '+00:00'))
        return datetime.fromtimestamp(d.timestamp() + 9 * 3600, timezone.utc).strftime('%Y-%m-%d')
    except Exception:
        return ''


def ask(prompt):
    body = json.dumps({
        'contents': [{'role': 'user', 'parts': [{'text': prompt}]}],
        'generationConfig': {'responseMimeType': 'application/json', 'temperature': 0.4},
    }).encode()
    last = 'AI 키가 없어요'
    for kn in KEYS:
        key = os.environ.get(kn, '').strip()
        if not key:
            continue
        for m in MODELS:
            req = urllib.request.Request(
                'https://generativelanguage.googleapis.com/v1beta/models/%s:generateContent' % m,
                data=body, headers={'Content-Type': 'application/json', 'x-goog-api-key': key})
            try:
                with urllib.request.urlopen(req, timeout=240) as r:
                    j = json.loads(r.read().decode())
                parts = ((j.get('candidates') or [{}])[0].get('content') or {}).get('parts') or []
                out = ''.join(p.get('text', '') for p in parts if not p.get('thought'))
                if out.strip():
                    print('ok', kn[-1], m)
                    return out
                last = 'AI 답이 비었어요'
            except urllib.error.HTTPError as e:
                print('fail', kn[-1], m, e.code)
                last = 'AI 오류 %d' % e.code
                if e.code in (401, 403):
                    break   # 이 키는 안 됨 → 다음 키
                time.sleep(2)
            except Exception as e:
                print('fail', kn[-1], m, type(e).__name__)
                last = 'AI 연결 실패'
    raise RuntimeError(last)


def ooc_main(r):
    """OOC 서랍 분류: req {kind:'ooc', at, ids, cats} → ai/ooc.json {req, at, cats:[{name, ids}], junk:[ids], err}"""
    at = r.get('at', '')
    out_p = BASE + 'ai/ooc.json'
    res = {'req': at, 'at': datetime.now(timezone.utc).isoformat(timespec='seconds'), 'cats': [], 'junk': [], 'err': ''}
    try:
        old = load(out_p, None)
        if old and old.get('req') == at:
            print('이미 함')
            return
        db = load(BASE + 'ooc.json', {}) or {}
        items = db.get('items') or {}
        ids = [i for i in (r.get('ids') or []) if i in items][:700]
        if not ids:
            raise RuntimeError('분류할 OOC 가 없어요')
        def strip(t):
            t = re.sub(r'^[\[(【（{]\s*', '', str(t or ''))
            t = re.sub(r'^[*_]+\s*', '', t)
            t = re.sub(r'^ooc\s*[:：]\s*', '', t, flags=re.I)
            return re.sub(r'[\])】）}]\s*$', '', t)
        # 이미 있는 분류 (이름 + 그 분류에 든 예시 몇 개) — 옛 요청은 이름만
        have, ex_lines = [], []
        for x in (r.get('cats') or [])[:40]:
            nm = clean(str(x.get('name') if isinstance(x, dict) else x), 20)
            if not nm:
                continue
            have.append(nm)
            exs = [clean(strip(items[e].get('t')), 60) for e in ((x.get('ex') if isinstance(x, dict) else None) or []) if e in items][:6]
            ex_lines.append('- %s%s' % (nm, (' ← 예: ' + ' / '.join(exs)) if exs else ''))
        lines = []
        for n, i in enumerate(ids):
            lines.append('[%d] %s' % (n + 1, clean(strip(items[i].get('t')), 160)))
        prompt = (
            '아래는 내가 롤플레이 채팅에서 AI 에게 준 OOC 지시문 목록이야 (번호 · 앞부분).\n'
            + ('1) 먼저 이미 있는 분류를 봐. 각 지시가 이미 있는 분류 중 하나와 성격이 비슷하면 반드시 그 분류에 넣어 (이름 글자 그대로, 최우선). '
               '이미 있는 어떤 분류와도 정말 안 맞을 때만 새 분류를 만들어. 새 분류는 꼭 필요한 만큼만 적게 (비슷한 것끼리 하나로), 이름은 짧게 (2~10자).\n'
               '이미 있는 분류:\n' + '\n'.join(ex_lines) + '\n'
               if have else
               '1) 성격이 비슷한 것끼리 분류해서 분류 이름을 지어 줘. 이름은 짧게 (2~10자, 예: NSFW, AU 설정, 이미지 프롬프트, 문체 · 서술, 속마음 연출). 분류는 4~15개.\n')
            + '어디에도 안 맞으면 "기타". 모든 번호가 정확히 한 분류에 들어가야 해.\n'
            + '2) 그 장면에서만 쓰고 버릴 일회성 메모 (캐릭터 기분 · 날씨 · 날짜 · 몸 상태 · 지금 한 행동 같은 짧은 상황 설명)는 junk 에 번호를 넣어 줘. 다시 쓸 만한 지시는 넣지 마.\n'
            'JSON 만 답해: {"cats": [{"name": "분류 이름", "items": [번호, ...]}], "junk": [번호, ...]}\n\n'
            + '\n'.join(lines))
        raw = ask(prompt)
        m = re.search(r'\{[\s\S]*\}', raw)
        j = json.loads(m.group(0) if m else raw)
        num = lambda x: ids[int(x) - 1] if str(x).strip().isdigit() and 1 <= int(x) <= len(ids) else None
        used = set()
        for c in j.get('cats') or []:
            name = clean(str(c.get('name') or ''), 20)
            nk = re.sub(r'[\s·・.,/_-]+', '', name).lower()
            for h in have:   # 이름이 거의 같으면 있는 분류로
                hk = re.sub(r'[\s·・.,/_-]+', '', h).lower()
                if nk and hk and (nk == hk or (len(hk) >= 2 and (hk in nk or nk in hk))):
                    name = h
                    break
            got = [num(x) for x in c.get('items') or []]
            got = [x for x in got if x and x not in used]
            used.update(got)
            if name and got:
                res['cats'].append({'name': name, 'ids': got})
        res['junk'] = [x for x in (num(y) for y in j.get('junk') or []) if x]
        if not res['cats'] and not res['junk']:
            res['err'] = 'AI 답을 못 읽었어요'
    except Exception as e:
        res['err'] = str(e)[:80] if isinstance(e, RuntimeError) else 'AI 처리 실패'
        print('err', type(e).__name__)
    os.makedirs(os.path.dirname(out_p), exist_ok=True)
    body = json.dumps(res, ensure_ascii=False).encode('utf-8')
    if VLT.enabled():
        body = VLT.seal_text(body)
    with open(out_p, 'wb') as f:
        f.write(body)
    print('cats', len(res['cats']), 'junk', len(res['junk']))


def main():
    r = load(REQ, None)
    if r and r.get('kind') == 'ooc':
        return ooc_main(r)
    if not r or not UUID.match(str(r.get('room', ''))):
        print('요청 없음')
        return
    room, at = r['room'], r.get('at', '')
    out_p = BASE + 'ai/' + room + '.json'
    res = {'req': at, 'at': datetime.now(timezone.utc).isoformat(timespec='seconds'), 'items': [], 'err': ''}
    try:
        old = load(out_p, None)
        if old and old.get('req') == at:
            print('이미 함')
            return
        db = load('data/posts.json', {'boards': [], 'posts': []})
        info = load(BASE + room + '.json', None)
        if not info:
            raise RuntimeError('방을 못 찾았어요')
        turns = []
        if isinstance(info.get('turns'), list):
            turns = info['turns']
        for m in sorted((info.get('months') or {}).keys()):
            turns += (load(BASE + room + '/' + m + '.json', {}) or {}).get('turns') or []
        want = set(str(x) for x in (r.get('ids') or []))
        turns = [t for t in turns if str(t.get('id')) in want]
        turns.sort(key=lambda t: ((kst(t.get('at')) or '9999'), str(t.get('id')).rjust(16, '0')))
        if not turns:
            raise RuntimeError('남은 턴이 없어요')
        turns = turns[:600]

        cats = []
        for b in db.get('boards') or []:
            cats.append((b['id'], b.get('name', b['id'])))
            for c, n in (b.get('cats') or {}).items():
                cats.append((b['id'] + '/' + c, b.get('name', '') + ' › ' + n))
        sers = [s.get('name', '') for s in db.get('series') or [] if s.get('name')]

        lines = []
        for i, t in enumerate(turns):
            q, a = text_of(t)
            lines.append('[%d] %s | 나: %s | 답: %s' % (i + 1, kst(t.get('at')), clean(q, 80), clean(a, 220)))
        prompt = (
            '아래는 롤플레이 채팅방의 턴 목록이야 (번호 · 날짜 · 내 입력 · 답, 앞부분만).\n'
            '이야기가 끊기는 곳을 기준으로 "화" 단위로 나눠 줘. 한 화는 1~30턴 (이야기가 한 턴으로 끝나면 1턴짜리 화도 괜찮아). 모든 턴이 빠짐없이 순서대로 한 화에 들어가야 해.\n'
            '각 화마다 짧은 제목(원문 문장을 바꾸지 말고 내용을 요약한 이름), 시리즈 이름(같은 세계관 · AU 끼리 같은 이름, 없으면 빈칸), 카테고리 id 를 골라.\n'
            + ('방 메모: %s\n' % clean(r.get('memo', ''), 60) if r.get('memo') else '')
            + '카테고리 (id = 이름): ' + ', '.join('%s = %s' % c for c in cats) + '\n'
            + ('이미 있는 시리즈: ' + ', '.join(sers) + '\n' if sers else '')
            + 'JSON 배열만 답해: [{"start": 시작번호, "end": 끝번호, "title": "제목", "series": "시리즈 이름 또는 빈칸", "category": "카테고리 id"}]\n\n'
            + '\n'.join(lines))
        raw = ask(prompt)
        m = re.search(r'\[[\s\S]*\]', raw)
        arr = json.loads(m.group(0) if m else raw)
        ids = set(c[0] for c in cats)
        last = 0
        for x in arr if isinstance(arr, list) else []:
            try:
                s, e = int(x.get('start')), int(x.get('end'))
            except Exception:
                continue
            s = max(s, last + 1)
            e = min(e, len(turns))
            if s > e:
                continue
            last = e
            res['items'].append({
                'from': str(turns[s - 1].get('id')), 'to': str(turns[e - 1].get('id')), 'n': e - s + 1,
                'title': clean(str(x.get('title') or ''), 40), 'series': clean(str(x.get('series') or ''), 30),
                'cat': x.get('category') if x.get('category') in ids else '',
            })
        if not res['items']:
            res['err'] = 'AI 답을 못 읽었어요'
    except Exception as e:
        res['err'] = str(e)[:80] if isinstance(e, RuntimeError) else 'AI 처리 실패'
        print('err', type(e).__name__)
    os.makedirs(os.path.dirname(out_p), exist_ok=True)
    body = json.dumps(res, ensure_ascii=False).encode('utf-8')
    if VLT.enabled():
        body = VLT.seal_text(body)   # 잠금 켜져 있으면 제안도 잠가서 (공개 저장소)
    with open(out_p, 'wb') as f:
        f.write(body)
    print('items', len(res['items']))


if __name__ == '__main__':
    sys.exit(main())
