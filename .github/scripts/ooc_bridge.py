"""OOC 서랍 다리 (ooc-bridge.yml 이 부름) — 사용자가 채팅에서 시킬 때 Claude 가 OOC 서랍을 읽고 분류를 '제안'. 형식은 .ooc/README.md

  python ooc_bridge.py run      # .ooc/in/*.json 처리 → 결과 .ooc/out/<같은 이름>.json

할 수 있는 것 세 가지뿐:
  read     OOC 서랍(data/caveduck/ooc.json)의 글 · 횟수 · 지금 분류만 → 요청한 세션의 일회용 공개키로 잠가서 돌려줌 (나온 턴 · 답 · 방 이름은 안 보냄)
  propose  분류 제안을 data/caveduck/ai/ooc-claude.json 에 (잠김 · AI 버튼 결과 ooc.json 과 따로 → 서로 안 지움) → 서랍은 사람이 '적용'을 눌러야 바뀜
  history  서랍이 저장된 기록(데이터 저장소 커밋)마다 무엇이 생기고 없어지고 바뀌었는지: id · 분류 · 하트 · 북마크 · 횟수 · 휴지통 표시만 (글은 안 보냄) → read 와 같이 잠가서
서랍 자체 · 다른 글 · 다른 파일은 읽지도 쓰지도 않음. VAULT_KEY 는 이 실행 안에서만 쓰고 어디에도 안 내보냄.
요청할 수 있는 사람 = bang main 에 올릴 수 있는 사람 (push 로만 켜짐 · 포크 PR 로는 안 켜짐).
로그 · 커밋 · 결과의 평문 칸에는 개수와 짧은 이유만 (공개 저장소).
"""
import base64
import gzip
import hashlib
import hmac
import json
import os
import re
import subprocess
import sys
import time

from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.asymmetric.x25519 import X25519PrivateKey, X25519PublicKey
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.hazmat.primitives.kdf.hkdf import HKDF
from cryptography.hazmat.primitives.serialization import Encoding, PublicFormat

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import vault as VLT  # noqa: E402

IN, OUT = '.ooc/in', '.ooc/out'
OOC, AIOUT = 'data/caveduck/ooc.json', 'data/caveduck/ai/ooc-claude.json'
NAME = re.compile(r'^[0-9a-f]{24}$')
DAY = 86400
KEEP = 3 * DAY          # 결과 파일 지우는 때
MAX_IN = 2 * 1024 * 1024


class Bad(Exception):
    """결과에 그대로 나가는 짧은 이유 (내용 넣지 말 것)"""


b64 = lambda x: base64.b64encode(x).decode()
raw = lambda k: k.public_bytes(Encoding.Raw, PublicFormat.Raw)


def seal_to(pk, name, obj):
    """일회용 공개키로 잠그기: X25519(임시) → HKDF-SHA256 → AES-256-GCM · 이름을 같이 묶음 (.ooc/client.py open_env 와 짝)"""
    eph = X25519PrivateKey.generate()
    epk, rpk = raw(eph.public_key()), raw(pk)
    k = HKDF(hashes.SHA256(), 32, epk + rpk, b'ooc-bridge/read').derive(eph.exchange(pk))
    iv = os.urandom(12)
    body = gzip.compress(json.dumps(obj, ensure_ascii=False, separators=(',', ':')).encode())
    return {'epk': b64(epk), 'iv': b64(iv), 'ct': b64(AESGCM(k).encrypt(iv, body, name.encode()))}


def prop_key(name, exp):
    """제안 봉투 열쇠 = 그 읽기에서만 나오는 값 (VAULT_KEY 로는 못 돌아감) · 읽은 세션만 앎 · exp 까지"""
    v = ''.join((os.environ.get('VAULT_KEY') or '').split())
    if not v:
        raise Bad('VAULT_KEY 가 없어요')
    return hmac.new(v.encode(), b'ooc-bridge/propose|%s|%d' % (name.encode(), exp), hashlib.sha256).digest()


def drawer():
    try:
        d = json.loads(VLT.read_bytes(OOC).decode('utf-8'))
    except FileNotFoundError:
        raise Bad('OOC 서랍이 아직 없어요')
    if not isinstance(d, dict) or not isinstance(d.get('items'), dict):
        raise Bad('OOC 서랍 모양이 달라요')
    return d


def do_read(r, name, now):
    try:
        pk = X25519PublicKey.from_public_bytes(base64.b64decode(r['pk'], validate=True))
    except Exception:
        raise Bad('pk 가 이상해요 (.ooc/client.py 로 만들어 주세요)')
    d = drawer()
    cats = {c.get('id'): c.get('name') for c in d.get('cats') or []}
    items = []
    for i, it in d['items'].items():
        x = {'id': i, 't': it.get('t') or '', 'n': it.get('n') or 0, 'z': str(it.get('z') or '')[:10]}
        if it.get('c') in cats:
            x['c'] = cats[it['c']]
        for k in ('m', 'j', 'keep', 'h', 'b'):
            if it.get(k):
                x[k] = 1
        items.append(x)
    exp = now + 3 * DAY
    out = {'items': items, 'cats': list(cats.values()), 'opt': d.get('opt') or {}, 'exp': exp, 'pkey': b64(prop_key(name, exp))}
    print('읽기 · 글', len(items), '· 분류', len(cats))
    return {'ok': True, 'act': 'read', 'env': seal_to(pk, name, out)}


def state(d):
    d = d if isinstance(d, dict) else {}
    it = {i: [x.get('c') or '', 1 if x.get('h') else 0, 1 if x.get('b') else 0, 1 if x.get('keep') else 0, 1 if x.get('j') else 0,
              x.get('n') or 0, x.get('se') or '', len(x.get('v') or []), 1 if x.get('o') else 0, str(x.get('add') or '')]
          for i, x in (d.get('items') or {}).items() if isinstance(x, dict)}
    gone = {k: [str(g.get('d') or ''), g.get('al') or ''] if isinstance(g, dict) else ['', ''] for k, g in (d.get('gone') or {}).items()}
    return {'items': it, 'gone': gone, 'alias': dict(d.get('alias') or {}), 'cats': {c.get('id'): c.get('name') for c in d.get('cats') or []}}


def delta(a, b):
    return {k: {'add': {i: v for i, v in b[k].items() if i not in a[k]}, 'del': [i for i in a[k] if i not in b[k]],
                'ch': {i: v for i, v in b[k].items() if i in a[k] and a[k][i] != v}} for k in b}


def do_history(r, name, now):
    try:
        pk = X25519PublicKey.from_public_bytes(base64.b64decode(r['pk'], validate=True))
    except Exception:
        raise Bad('pk 가 이상해요 (.ooc/client.py 로 만들어 주세요)')
    since = r.get('since')
    if not isinstance(since, str) or not re.match(r'^\d{4}-\d\d-\d\d$', since):
        raise Bad('since 는 YYYY-MM-DD')
    drawer()
    q, sp = VLT.routed(OOC), VLT._router().spec(OOC)
    if r.get('old') is True:   # 데이터 저장소로 옮기기 전 = 이 저장소 기록
        q, sp = os.path.join(VLT.ROOT, OOC), None
    if not q:
        raise Bad('서랍이 데이터 저장소에 없어요')
    eng, top = VLT._engine(), subprocess.check_output(['git', 'rev-parse', '--show-toplevel'], cwd=os.path.dirname(q), text=True).strip()
    subprocess.run(['git', 'fetch', '-q', '--filter=blob:none', '--shallow-since=' + since, 'origin', 'main'], cwd=top, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    rel = lambda f: os.path.relpath(os.path.realpath(f), os.path.realpath(top)).replace(os.sep, '/')
    show = lambda sha, f: json.loads(VLT.open_bytes(subprocess.check_output(['git', 'show', sha + ':' + rel(f)], cwd=top, stderr=subprocess.DEVNULL)).decode('utf-8'))
    log = subprocess.check_output(['git', 'log', '--format=%H %ct', '-n', '400', 'FETCH_HEAD', '--', os.path.dirname(rel(q)) + '/ooc*'], cwd=top, text=True).split('\n')
    vers, prev, last, bad = [], None, None, 0
    for ln in reversed([x for x in log if x]):
        sha, ct = ln.split(' ')
        tree = subprocess.check_output(['git', 'ls-tree', '-r', sha, '--', os.path.dirname(rel(q)) or '.'], cwd=top, text=True)
        if tree == last:
            continue
        last = tree
        try:
            d = show(sha, q)
            if sp:
                parts = {k + '/' + n: show(sha, eng.part_file(q, k, n)) for k, names in (d.get('_split') or {}).items() for n in names}
                d = eng.join_doc(d, parts, sp)
        except Exception:
            bad += 1
            continue
        s = state(d)
        dl = delta(prev or state({}), s)
        if prev is None or any(x for k in dl.values() for x in k.values()):
            vers.append({'sha': sha, 'at': int(ct), 'n': {k: len(v) for k, v in s.items()}, 'd': dl})
        prev = s
    print('기록 · 저장본', len(vers), '· 못 읽음', bad)
    return {'ok': True, 'act': 'history', 'n': len(vers), 'env': seal_to(pk, name, {'vers': vers, 'bad': bad})}


def do_propose(r, name, now):
    src, exp = r.get('from'), r.get('exp')
    if not isinstance(src, str) or not NAME.match(src) or isinstance(exp, bool) or not isinstance(exp, int):
        raise Bad('제안 봉투가 이상해요')
    if not now < exp <= now + 3 * DAY + 600:
        raise Bad('읽은 지 사흘이 지났어요 (다시 읽고 제안해 주세요)')
    try:
        ct = AESGCM(prop_key(src, exp)).decrypt(base64.b64decode(r['iv']), base64.b64decode(r['ct']), src.encode())
        p = json.loads(ct.decode('utf-8'))
        assert isinstance(p, dict)
    except Bad:
        raise
    except Exception:
        raise Bad('제안 봉투를 못 열었어요 (읽은 세션에서만 보낼 수 있어요)')
    items = drawer()['items']
    ok = lambda i: isinstance(i, str) and i in items and not items[i].get('m')   # 직접 넣은 글은 손대지 않음
    used, cats, drop = set(), [], 0
    for c in p.get('cats') or []:
        nm = re.sub(r'\s+', ' ', str(c.get('name') or '')).strip()[:20]
        ids = [i for i in dict.fromkeys(c.get('ids') or []) if ok(i) and i not in used]
        drop += len(c.get('ids') or []) - len(ids)
        used.update(ids)
        if nm and ids:
            cats.append({'name': nm, 'ids': ids})
    junk = [i for i in dict.fromkeys(p.get('junk') or []) if ok(i) and not items[i].get('keep')]
    # 지웠는데 다시 들어온 글 빼기 (사람이 서랍에서 눌러야 휴지통으로 · 손댄 글은 뺌)
    dl = [i for i in dict.fromkeys(p.get('del') or []) if ok(i) and i not in used and not any(items[i].get(k) for k in ('keep', 'h', 'b', 'se', 'c'))]
    if not cats and not junk and not dl:
        raise Bad('제안할 게 없어요')
    at = time.strftime('%Y-%m-%dT%H:%M:%S', time.gmtime(now)) + '.000Z'
    res = {'req': at, 'at': at, 'by': 'claude', 'cats': cats, 'junk': junk, 'del': dl, 'err': ''}
    if not VLT.enabled():
        raise Bad('잠금이 꺼져 있어서 저장하지 않았어요')
    os.makedirs(os.path.dirname(AIOUT), exist_ok=True)
    with open(AIOUT, 'wb') as f:
        f.write(VLT.seal_text(json.dumps(res, ensure_ascii=False).encode('utf-8')))
    print('제안 · 분류', len(cats), '· 글', len(used), '· 삭제 후보', len(junk), '· 뺀 것', drop)
    return {'ok': True, 'act': 'propose', 'cats': len(cats), 'items': len(used), 'junk': len(junk), 'del': len(dl), 'drop': drop}


def run():
    os.chdir(VLT.ROOT)
    now = int(time.time())
    os.makedirs(OUT, exist_ok=True)
    for f in sorted(os.listdir(IN)) if os.path.isdir(IN) else []:
        path, name = os.path.join(IN, f), f[:-5]
        if f.endswith('.json') and NAME.match(name) and os.path.isfile(path) and not os.path.islink(path):
            try:
                if os.path.getsize(path) > MAX_IN:
                    raise Bad('요청이 너무 커요')
                try:
                    r = json.load(open(path, encoding='utf-8'))
                    assert isinstance(r, dict)
                except Exception:
                    raise Bad('요청을 못 읽었어요')
                op = {'read': do_read, 'history': do_history, 'propose': do_propose}.get(r.get('op'))
                if not op:
                    raise Bad('op 는 read · history · propose 만')
                res = op(r, name, now)
            except Bad as e:
                res = {'ok': False, 'error': str(e)}
                print('못 함:', e)
            except Exception as e:   # 내용이 섞일 수 있는 오류 글은 안 남김
                res = {'ok': False, 'error': '처리 실패 (%s)' % type(e).__name__}
                print('처리 실패', type(e).__name__)
            res['at'] = now
            with open(os.path.join(OUT, f), 'w', encoding='utf-8') as fh:
                json.dump(res, fh, ensure_ascii=False)
        if not os.path.isdir(path):
            os.remove(path)
    for f in os.listdir(OUT):   # 오래된 결과 지우기
        p = os.path.join(OUT, f)
        try:
            at = json.load(open(p, encoding='utf-8')).get('at') or 0
        except Exception:
            at = 0
        if at < now - KEEP:
            os.remove(p)


if __name__ == '__main__':
    if sys.argv[1:] != ['run']:
        sys.exit(__doc__)
    run()
