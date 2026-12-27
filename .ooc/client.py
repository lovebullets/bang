"""OOC 서랍 다리 — 보내는 쪽 (pip install cryptography · 받을 비밀 키 없음) · 쓰는 순서는 README.md

  python .ooc/client.py read                          → .ooc/in/<이름>.json 을 만들고 이름을 찍음 → 커밋해서 main 에 push
  python .ooc/client.py history 2026-12-20             → 그날부터 서랍이 바뀐 기록 (글 없이 id · 분류 · 하트 · 휴지통 표시만 · 끝에 old = 데이터 저장소로 옮기기 전 기록) → read 처럼 보냄 · 풀면 history.json
  python .ooc/client.py open <이름> /저장소밖/폴더     → 답 풀기 (ooc.json)
  python .ooc/client.py propose /저장소밖/폴더 제안.json → 제안 봉투를 .ooc/in/ 에 만들고 이름을 찍음 → 커밋해서 push
"""
import base64
import gzip
import json
import os
import re
import secrets
import sys

from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.asymmetric.x25519 import X25519PrivateKey, X25519PublicKey
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.hazmat.primitives.kdf.hkdf import HKDF
from cryptography.hazmat.primitives.serialization import Encoding, PublicFormat

HERE = os.path.dirname(os.path.realpath(__file__))
ROOT = os.path.dirname(HERE)
KEYS = os.path.expanduser(os.environ.get('OOC_KEYS') or '~/.ooc-keys')   # 일회용 비밀 키 (저장소 밖 · 답을 풀면 지움)
b64 = lambda x: base64.b64encode(x).decode()
ub = base64.b64decode


def outside(d):
    d = os.path.realpath(d)
    if d == ROOT or d.startswith(ROOT + os.sep):
        sys.exit('저장소 밖 폴더로 해 주세요 (공개 저장소라 푼 내용을 안에 두면 안 됨)')
    os.makedirs(d, mode=0o700, exist_ok=True)
    return d


def private(path, data):
    with os.fdopen(os.open(path, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600), 'wb') as f:
        f.write(data)


def put(obj):
    name = secrets.token_hex(12)
    os.makedirs(os.path.join(HERE, 'in'), exist_ok=True)
    with open(os.path.join(HERE, 'in', name + '.json'), 'w', encoding='utf-8') as f:
        json.dump(obj, f)
    return name


def read(op='read', **kw):
    me = X25519PrivateKey.generate()
    name = put({'op': op, **kw, 'pk': b64(me.public_key().public_bytes(Encoding.Raw, PublicFormat.Raw))})
    private(os.path.join(outside(KEYS), name), me.private_bytes_raw())
    return name


def open_env(env, name, me):
    epk = ub(env['epk'])
    rpk = me.public_key().public_bytes(Encoding.Raw, PublicFormat.Raw)
    k = HKDF(hashes.SHA256(), 32, epk + rpk, b'ooc-bridge/read').derive(me.exchange(X25519PublicKey.from_public_bytes(epk)))
    return json.loads(gzip.decompress(AESGCM(k).decrypt(ub(env['iv']), ub(env['ct']), name.encode())))


def open_reply(name, d):
    if not re.fullmatch(r'[0-9a-f]{24}', name):
        sys.exit('이름: 보낼 때 찍힌 24글자')
    with open(os.path.join(HERE, 'out', name + '.json'), encoding='utf-8') as f:
        r = json.load(f)
    if 'env' not in r:
        return r
    kf = os.path.join(KEYS, name)
    o = open_env(r['env'], name, X25519PrivateKey.from_private_bytes(open(kf, 'rb').read()))
    o['from'] = name
    if 'vers' in o:
        private(os.path.join(outside(d), 'history.json'), json.dumps(o, ensure_ascii=False).encode())
        os.remove(kf)
        return {'ok': True, 'vers': len(o['vers'])}
    private(os.path.join(outside(d), 'ooc.json'), json.dumps(o, ensure_ascii=False, indent=0).encode())
    os.remove(kf)
    return {'ok': True, 'items': len(o['items']), 'cats': len(o['cats'])}


def propose(d, f):
    o = json.load(open(os.path.join(d, 'ooc.json'), encoding='utf-8'))
    p = json.load(open(f, encoding='utf-8'))
    iv = os.urandom(12)
    ct = AESGCM(ub(o['pkey'])).encrypt(iv, json.dumps(p, ensure_ascii=False).encode(), o['from'].encode())
    return put({'op': 'propose', 'from': o['from'], 'exp': o['exp'], 'iv': b64(iv), 'ct': b64(ct)})


if __name__ == '__main__':
    a = sys.argv[1:]
    if a == ['read']:
        print(read())
    elif a[:1] == ['history'] and len(a) in (2, 3):
        print(read('history', since=a[1], **({'old': True} if a[2:] == ['old'] else {})))
    elif a[:1] == ['open'] and len(a) == 3:
        print(json.dumps(open_reply(a[1], a[2]), ensure_ascii=False))
    elif a[:1] == ['propose'] and len(a) == 3:
        print(propose(a[1], a[2]))
    else:
        sys.exit(__doc__)
