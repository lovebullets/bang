"""store.py — 데이터 저장소 엔진 (파이썬판 · 공통 엔진 · store.js 와 같은 규칙)

봇(letter.py · insta.py · usage.py …)과 로테이션 · 정리 워크플로가 씀. bang 저장소에 하나만 두고,
워크플로가 시작할 때 lovebullets/bang 에서 받아 씀 (white 에 복사본 두지 말 것).

규칙 (store.js 머리 주석과 같음)
- 목록 = 코드 저장소 data/stores.json (잠김). 목적(kind)마다 저장소 번호 · 어느 달이 어디 있는지
- 파일 이름에 YYYY-MM 이 있으면 그 달 저장소, 없으면 지금 저장소
- 닫힌 저장소 기록 삭제 = 지금 저장소 tombs.json 에 표시만 → clean 이 모아서 진짜로 지우고 그 저장소 기록을 한 장으로 접음

  python store.py where <kind> <file>      # 그 파일이 있는 저장소 이름
  python store.py rotate                   # 크기 재기 · 알림 · 새 저장소 준비 · 넘어가기 (STORE_ADMIN)
  python store.py pull [이름…]             # 길 바꾼 목적들의 지금 저장소(이름 주면 그것만)를 _data/<이름>/ 에 최신으로 받음 (DATA_TOKEN)
  python store.py push "<메시지>"          # _data/ 에서 바뀐 저장소를 커밋 · 올림 · 끝 코드 0 바뀐 것 없음 · 10 올림 · 1 밀림(최신으로 되돌림 → 다시 적용)
  python store.py clean [--apply] [--fold-current]
                                           # 삭제 표시 반영 + 닫힌 저장소 기록 접기 (기본은 미리보기만)

환경 변수: VAULT_KEY (잠금) · STORE_ADMIN (저장소 만들기 · 쓰기) · STORE_CODE_DIR (코드 저장소 위치, 기본 현재 폴더)
잠금 함수는 부른 쪽 저장소의 .github/scripts/vault.py 를 씀 (open_bytes · seal_text 만).
"""
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import urllib.error
import urllib.request
from datetime import datetime, timedelta, timezone

CODE = os.path.abspath(os.environ.get('STORE_CODE_DIR') or '.')
sys.path.insert(0, os.path.join(CODE, '.github', 'scripts'))
import vault  # noqa: E402  (부른 쪽 저장소의 vault.py)

PATH = 'data/stores.json'
TOMBS = 'tombs.json'
KST = timezone(timedelta(hours=9))
DAY_START_H = 4
MONTH_RE = re.compile(r'(?:^|[/_.-])(\d{4}-\d{2})(?=[/_.-]|$)')
LIMITS = {'warn': 650, 'prepare': 750, 'min': 780, 'max': 880, 'ceil': 900, 'days': 14}


def month_of(f):
    m = MONTH_RE.search(str(f or ''))
    return m.group(1) if m else ''


def this_month(now=None):
    now = now or datetime.now(KST)
    return (now - timedelta(hours=DAY_START_H)).strftime('%Y-%m')


def filter_ids(data, ids):
    if not ids or data is None:
        return data
    gone = {str(i) for i in ids}

    def keep(a):
        return [x for x in a if not (isinstance(x, dict) and x.get('id') is not None and str(x.get('id')) in gone)]
    if isinstance(data, list):
        return keep(data)
    if isinstance(data, dict):
        return {k: keep(v) if isinstance(v, list) else v for k, v in data.items()}
    return data


def _c(v):
    return json.dumps(v, ensure_ascii=False, separators=(',', ':'))


def stringify(v):
    """읽기 쉬운 저장 모양 (store.js stringify 와 같은 결과): 맨 위 칸마다 한 줄 · 기록 배열은 기록 하나에 한 줄"""
    def recs(a):
        return isinstance(a, list) and a and all(isinstance(x, dict) for x in a)

    def ser(x, d):
        if d <= 2 and recs(x):
            return '[\n' + ',\n'.join(_c(i) for i in x) + '\n]'
        if d < 2 and isinstance(x, dict):
            if not x:
                return '{}'
            return '{\n' + ',\n'.join(_c(k) + ':' + ser(val, d + 1) for k, val in x.items()) + '\n}'
        return _c(x)
    return ser(v, 0) + '\n'


def read_json(p, default=None):
    if not os.path.exists(p):
        return default
    with open(p, 'rb') as f:
        return json.loads(vault.open_bytes(f.read()).decode('utf-8'))


def write_json(p, obj):
    os.makedirs(os.path.dirname(p) or '.', exist_ok=True)
    raw = stringify(obj).encode('utf-8')
    with open(p, 'wb') as f:
        f.write(vault.seal_text(raw))


def where_in(S, k, f):
    K = S['kinds'][k]
    m = month_of(f)
    if not m:
        return K['cur']
    if (K.get('moved') or {}).get(m):
        return K['moved'][m]
    n = K['repos'][0]['n']
    for r in K['repos']:
        if r['from'] <= m:
            n = r['n']
    return n


# ---------------- 큰 파일 나누기 (store.js splitDoc / joinDoc 와 같은 결과) ----------------
MONTH_AT = re.compile(r'^(\d{4})-(\d{2})')
CHUNK = 32
HASHN = 16


def fnv(s):
    """FNV-1a 32비트 (UTF-8) · store.js fnv 와 같음"""
    h = 0x811c9dc5
    for b in s.encode('utf-8'):
        h = ((h ^ b) * 0x01000193) & 0xffffffff
    return h


def _b36(n):
    d = '0123456789abcdefghijklmnopqrstuvwxyz'
    out = ''
    while True:
        n, r = divmod(n, 36)
        out = d[r] + out
        if not n:
            return out


def split_for(r, rel):
    if r.get('split'):
        return r['split']
    for f in r.get('splitFiles') or []:
        if re.search(f['re'], rel):
            return f['split']
    return None


def _prev_month(m):
    y, mm = map(int, m.split('-'))
    mm -= 1
    if not mm:
        y, mm = y - 1, 12
    return f'{y}-{mm:02d}'


def _get_at(o, key):
    for k in key.split('.'):
        if not isinstance(o, dict):
            return None
        o = o.get(k)
    return o


def _set_rest(base, key, val):
    ks = key.split('.')
    o = base
    for k in ks[:-1]:
        o[k] = dict(o.get(k) or {})
        o = o[k]
    if val is None:
        o.pop(ks[-1], None)
    else:
        o[ks[-1]] = val


def part_file(file, key, name):
    return re.sub(r'\.json$', '', file) + '/' + key + '/' + name + '.json'


def split_doc(doc, spec, cur=None):
    """→ (바탕, {'chat/2026_12': 값 …})"""
    if not isinstance(doc, dict) or not spec:
        return doc, {}
    cur = cur or this_month()
    prev = _prev_month(cur)
    base = dict(doc)
    base.pop('_split', None)
    parts, idx = {}, {}
    for key, mode in spec.items():
        v = _get_at(doc, key)
        if v is None:
            continue
        names = []

        def put(name, val):
            n, i = name, 2
            while n in names:
                n = f'{name}~{i}'
                i += 1
            names.append(n)
            parts[key + '/' + n] = val
        if mode == 'chunks' and isinstance(v, list):
            run, nm = [], 'p0'
            for i, x in enumerate(v):
                xid = str(x['id']) if isinstance(x, dict) and x.get('id') is not None else ''
                if i > 0 and xid and fnv(xid) % CHUNK == 0:
                    put(nm, run)
                    run, nm = [], 'p' + _b36(fnv(xid))
                run.append(x)
            if run or not names:
                put(nm, run)
            _set_rest(base, key, None)
            idx[key] = names
        elif mode == 'hash' and isinstance(v, dict):
            by = {}
            for k, x in v.items():
                by.setdefault(fnv(k) % HASHN, {})[k] = x
            for i in sorted(by):
                put('h' + str(i), by[i])
            _set_rest(base, key, None)
            idx[key] = names
        elif mode == 'list' and isinstance(v, list):
            def m_of(x):
                m = MONTH_AT.match(str(x.get('at') or '')) if isinstance(x, dict) else None
                return f'{m.group(1)}-{m.group(2)}' if m else ''
            cut = next((i for i, x in enumerate(v) if not m_of(x) or m_of(x) >= prev), len(v))
            if cut > 0:
                put('old', v[:cut])
            run, rm = None, ''
            for x in v[cut:]:
                m = m_of(x) or rm or cur
                if run is None or m != rm:
                    if run is not None:
                        put(rm.replace('-', '_'), run)
                    run, rm = [], m
                run.append(x)
            if run is not None:
                put(rm.replace('-', '_'), run)
            _set_rest(base, key, None)
            idx[key] = names
        elif mode == 'dates' and isinstance(v, dict):
            old, per, rest = {}, {}, {}
            for k, x in v.items():
                m = MONTH_AT.match(k)
                mm = f'{m.group(1)}-{m.group(2)}' if m else ''
                if not mm:
                    rest[k] = x
                elif mm < prev:
                    old[k] = x
                else:
                    per.setdefault(mm, {})[k] = x
            if old:
                put('old', old)
            for m in sorted(per):
                put(m.replace('-', '_'), per[m])
            if not names:
                continue
            _set_rest(base, key, rest or None)
            idx[key] = names
    if idx:
        base['_split'] = idx
    return base, parts


def join_doc(base, parts, spec=None):
    if not isinstance(base, dict) or not base.get('_split'):
        return base
    out = json.loads(json.dumps(base))
    out.pop('_split', None)
    for key, names in base['_split'].items():
        vals = []
        for n in names:
            if key + '/' + n not in parts:
                raise KeyError('조각이 없어요: ' + key + '/' + n)
            vals.append(parts[key + '/' + n])
        mode = (spec or {}).get(key) or ('list' if vals and isinstance(vals[0], list) else 'dates')
        ks = key.split('.')
        o = out
        for k in ks[:-1]:
            if not isinstance(o.get(k), dict):
                o[k] = {}
            o = o[k]
        if mode in ('list', 'chunks'):
            o[ks[-1]] = [x for v in vals for x in v]
        else:
            d = {}
            for v in vals:
                d.update(v)
            d.update(o.get(ks[-1]) or {})
            o[ks[-1]] = d
    return out


VER = 8   # store.js VER 와 같게


def all_paths(S):
    """paths (엔진 4부터) + paths2 (엔진 5부터) · need 가 VER 보다 크면 건너뜀"""
    return [r for r in ((S or {}).get('paths') or []) + ((S or {}).get('paths2') or []) if not (r.get('need') or 0) > VER]


def route_in(S, path):
    """옛 경로 → (kind, 데이터 저장소 안 경로) · 길 바꿀 것 없으면 None (store.js routeIn 과 같음)"""
    for r in all_paths(S):
        if r.get('on') is False:
            continue
        frm = r['from']
        if frm.endswith('/'):
            if path.startswith(frm) and any(path[len(frm):].startswith(s) for s in r.get('skip') or []):
                continue   # 폴더 안 남겨 둘 곳 (엔진 8)
            if path.startswith(frm):
                return r['kind'], (r.get('to') or '') + path[len(frm):]
        elif path == frm:
            return r['kind'], r.get('to') or frm
    return None


# ---------------- GitHub ----------------
def token():
    t = (os.environ.get('STORE_ADMIN') or os.environ.get('DATA_TOKEN') or '').strip()
    if not t:
        sys.exit('STORE_ADMIN(또는 DATA_TOKEN) Secret 이 없어요')
    return t


def api(path, method='GET', body=None, ok404=False):
    req = urllib.request.Request('https://api.github.com' + path, method=method,
                                 data=json.dumps(body).encode() if body is not None else None,
                                 headers={'Authorization': 'Bearer ' + token(), 'Accept': 'application/vnd.github+json',
                                          'X-GitHub-Api-Version': '2022-11-28', 'User-Agent': 'store.py'})
    try:
        with urllib.request.urlopen(req) as r:
            t = r.read()
            return json.loads(t) if t else None
    except urllib.error.HTTPError as e:
        if ok404 and e.code == 404:
            return None
        raise SystemExit(f'GitHub {method} {path} → {e.code}')


def git(*a, cwd=None):
    subprocess.run(['git', *a], cwd=cwd, check=True, stdout=subprocess.DEVNULL)


def clone(owner, name, dest):
    url = f'https://x-access-token:{token()}@github.com/{owner}/{name}.git'
    subprocess.run(['git', 'clone', '-q', '--depth', '1', url, dest], check=True)
    git('config', 'user.name', 'store-bot', cwd=dest)
    git('config', 'user.email', 'store-bot@users.noreply.github.com', cwd=dest)


def push(dest, message):
    git('add', '-A', cwd=dest)
    if subprocess.run(['git', 'diff', '--cached', '--quiet'], cwd=dest).returncode == 0:
        return False
    git('commit', '-q', '-m', message, cwd=dest)
    for _ in range(4):
        if subprocess.run(['git', 'push', '-q', 'origin', 'HEAD:main'], cwd=dest).returncode == 0:
            return True
        git('pull', '-q', '--rebase', 'origin', 'main', cwd=dest)
    raise SystemExit('push 실패')


# ---------------- 목록 ----------------
class Stores:
    def __init__(self, code=CODE):
        self.code = code
        self.p = os.path.join(code, PATH)
        self.S = read_json(self.p)
        if not self.S or 'kinds' not in self.S:
            self.S = None

    @property
    def enabled(self):
        return self.S is not None

    def owner(self):
        return self.S.get('owner') or os.environ.get('GITHUB_REPOSITORY_OWNER')

    def limits(self):
        return {**LIMITS, **(self.S.get('limits') or {})}

    def name(self, k, n=None):
        K = self.S['kinds'][k]
        return K['prefix'] + str(n or K['cur'])

    def where(self, k, f):
        return self.name(k, where_in(self.S, k, f))

    def route(self, path):
        """옛 경로 → (저장소 이름, 그 안 경로) 또는 None"""
        rt = route_in(self.S, path) if self.S else None
        return None if rt is None else (self.where(rt[0], rt[1]), rt[1])

    def save(self):
        write_json(self.p, self.S)


# ---------------- 로테이션 ----------------
def repo_mb(owner, name):
    r = api(f'/repos/{owner}/{name}', ok404=True)
    return None if r is None else r.get('size', 0) / 1024


def growth(hist, days=7):
    """최근 며칠 하루 평균 몇 MB 늘었나"""
    if not hist or len(hist) < 2:
        return 0.0
    last = hist[-1]
    t_last = datetime.fromisoformat(last[0])
    old = next((h for h in hist if (t_last - datetime.fromisoformat(h[0])).days <= days), hist[0])
    d = max(1, (t_last - datetime.fromisoformat(old[0])).days)
    return max(0.0, (last[1] - old[1]) / d)


def decide(mb, per_day, L, resolved):
    """넘어갈지: 880 이면 무조건 · 780 넘고 days 일 뒤 예상이 900 넘으면 (토큰 해결됐을 때만)"""
    if mb >= L['max']:
        return True
    return resolved and mb >= L['min'] and mb + per_day * L['days'] >= L['ceil']


def create_repo(owner, name):
    me = api('/user')
    path = '/user/repos' if me and me.get('login', '').lower() == owner.lower() else f'/orgs/{owner}/repos'
    api(path, 'POST', {'name': name, 'private': False, 'auto_init': True,
                       'description': '잠긴 데이터 저장소 (store.js 로테이션)'})


def copy_now(owner, src, dst, mon):
    """이번 달 파일 + 달 없는 상태 파일을 새 저장소로 (바이트 그대로 · 잠긴 채)"""
    tmp = tempfile.mkdtemp()
    try:
        a, b = os.path.join(tmp, 'a'), os.path.join(tmp, 'b')
        clone(owner, src, a)
        clone(owner, dst, b)
        for root, dirs, files in os.walk(a):
            dirs[:] = [d for d in dirs if d != '.git']
            for fn in files:
                rel = os.path.relpath(os.path.join(root, fn), a).replace(os.sep, '/')
                if rel.lower() == 'readme.md':
                    continue
                m = month_of(rel)
                if m and m != mon:
                    continue
                os.makedirs(os.path.dirname(os.path.join(b, rel)) or b, exist_ok=True)
                shutil.copy2(os.path.join(a, rel), os.path.join(b, rel))
        push(b, '이어받기')
    finally:
        shutil.rmtree(tmp, ignore_errors=True)


def cmd_rotate():
    st = Stores()
    if not st.enabled:
        print('data/stores.json 이 없어서 할 일 없음')
        return
    S, L, owner = st.S, st.limits(), st.owner()
    today, mon = datetime.now(KST).strftime('%Y-%m-%d'), this_month()
    out = []
    for k, K in S['kinds'].items():
        cur = st.name(k)
        mb = repo_mb(owner, cur)
        if mb is None:
            out.append(f'{cur}: 저장소가 없어요')
            continue
        h = [x for x in S.setdefault('hist', {}).setdefault(cur, []) if x[0] != today]
        h.append([today, round(mb, 1)])
        S['hist'][cur] = h[-30:]
        per = growth(S['hist'][cur])
        nxt_n = K['cur'] + 1
        nxt = st.name(k, nxt_n)
        N = S.setdefault('notices', {}).get(k)
        mine = bool(N and N.get('n') == nxt_n)
        line = f'{cur}: {mb:.0f}MB · 하루 +{per:.1f}MB'
        if mb >= L['warn'] and not mine:
            S['notices'][k] = N = {'id': f'{nxt}:soon', 'kind': k, 'n': nxt_n, 'stage': 'soon', 'resolved': False, 'at': today}
            mine = True
            line += ' · 알림 시작'
        if mb >= L['prepare'] and repo_mb(owner, nxt) is None:
            create_repo(owner, nxt)
            line += f' · {nxt} 만듦'
        if mine and N.get('stage') == 'soon' and repo_mb(owner, nxt) is not None:
            N.update({'id': f'{nxt}:ready', 'stage': 'ready', 'resolved': False})
        if repo_mb(owner, nxt) is not None and decide(mb, per, L, bool(mine and N.get('resolved'))):
            copy_now(owner, cur, nxt, mon)
            K['repos'].append({'n': nxt_n, 'from': mon})
            K['cur'] = nxt_n
            if mine and N.get('resolved'):
                S['notices'].pop(k, None)
            line += f' · {nxt} 로 넘어감'
        out.append(line)
    st.save()
    summary('\n'.join(out))


# ---------------- 봇: 데이터 저장소 받기 · 올리기 ----------------
DATA = os.path.join(CODE, '_data')


def routed_repos(st):
    ks = sorted({r['kind'] for r in all_paths(st.S) if r.get('on') is not False})
    return [st.name(k) for k in ks]


def cmd_pull(only=None):
    """only = 받을 저장소 이름들 (없으면 길 있는 저장소 전부)"""
    st = Stores()
    if not st.enabled:
        return
    owner = st.owner()
    for name in routed_repos(st):
        if only and name not in only:
            continue
        d = os.path.join(DATA, name)
        if os.path.isdir(os.path.join(d, '.git')):
            git('fetch', '-q', '--depth=1', 'origin', 'main', cwd=d)
            git('reset', '-q', '--hard', 'FETCH_HEAD', cwd=d)
        else:
            os.makedirs(DATA, exist_ok=True)
            clone(owner, name, d)
    # 코드 저장소에 _data/ 가 올라가지 않게
    ex = os.path.join(CODE, '.git', 'info', 'exclude')
    if os.path.isdir(os.path.dirname(ex)):
        cur = open(ex).read() if os.path.exists(ex) else ''
        if '_data/' not in cur:
            with open(ex, 'a') as f:
                f.write('\n_data/\n.github/_engine/\n')


def cmd_push(message):
    """0 = 바뀐 것 없음 · 10 = 올림 · 1 = 밀림 (최신으로 되돌렸으니 다시 적용)"""
    if not os.path.isdir(DATA):
        return 0
    bad = 0
    pushed = False
    for name in sorted(os.listdir(DATA)):
        d = os.path.join(DATA, name)
        if not os.path.isdir(os.path.join(d, '.git')):
            continue
        git('add', '-A', cwd=d)
        if subprocess.run(['git', 'diff', '--cached', '--quiet'], cwd=d).returncode == 0:
            continue
        git('commit', '-q', '-m', message, cwd=d)
        if subprocess.run(['git', 'push', '-q', 'origin', 'HEAD:main'], cwd=d).returncode:
            print(f'{name}: 밀림 → 최신으로 되돌림 (부른 쪽이 다시 적용)')
            git('fetch', '-q', '--depth=1', 'origin', 'main', cwd=d)
            git('reset', '-q', '--hard', 'FETCH_HEAD', cwd=d)
            bad = 1
        else:
            pushed = True
    return 1 if bad else (10 if pushed else 0)


# ---------------- 봇: 옛 경로 ↔ 받아 둔 데이터 저장소 (white · bang vault.py 가 같이 씀) ----------------
class Router:
    """data/stores.json 길이 있는 옛 경로(minjung/letters.json · data/caveduck/ooc.json …)를 _data/<저장소>/ 에서 읽고 씀.
    v = 부른 쪽 vault 모듈 (_stores · is_sealed · open_bytes · seal_text · seal_bin · should_seal · _key · rel · VaultError 를 씀) · root = 코드 저장소.
    저장소는 처음 만질 때 그 저장소만 받음 (cmd_pull only)."""

    def __init__(self, v, root):
        self.v, self.root = v, root
        self.data_dir = os.path.join(root, '_data')

    def stores(self):
        """목록은 vault.py _stores() 가 읽고 기억함 (_S[0] = {} 로 길 바꾸기 끄기 · None 이면 다시 읽기)"""
        return self.v._stores()

    def routed(self, p):
        """옛 경로 → 받아 둔 데이터 저장소 안 경로 (길 바꿀 것 없으면 None)"""
        S = self.stores()
        r = self.v.rel(p) if S else None
        if not r:
            return None
        rt = route_in(S, r)
        if not rt:
            return None
        name = S['kinds'][rt[0]]['prefix'] + str(where_in(S, rt[0], rt[1]))
        d = os.path.join(self.data_dir, name)
        if not os.path.isdir(d):
            cmd_pull([name])   # 처음 쓸 때 그 저장소만 받음 (DATA_TOKEN)
        if not os.path.isdir(d):
            raise self.v.VaultError(f'{r} 은(는) {name} 로 옮겨졌는데 받지 못했어요')
        return os.path.join(d, rt[1])

    def spec(self, p):
        """나눠 저장하는 파일이면 split 규칙 (store.js splitDoc · 바탕 + 칸별 · 달별 조각)"""
        S = self.stores()
        r = self.v.rel(p) if S else None
        for x in all_paths(S) if S and r else []:
            if x.get('on') is False:
                continue
            if x['from'].endswith('/'):
                if r.startswith(x['from']):
                    return split_for(x, r[len(x['from']):])
            elif x['from'] == r:
                return split_for(x, '')
        return None

    def read_file_json(self, f):
        with open(f, 'rb') as fh:
            return json.loads(self.v.open_bytes(fh.read()).decode('utf-8'))

    def read_split(self, q, sp):
        base = self.read_file_json(q)
        parts = {}
        for k, names in ((base.get('_split') or {}) if isinstance(base, dict) else {}).items():
            for n in names:
                f = part_file(q, k, n)
                if os.path.exists(f):
                    parts[k + '/' + n] = self.read_file_json(f)
        return join_doc(base, parts, sp)   # 조각이 없으면 오류 (반쪽으로 저장하지 않게)

    def write_if_changed(self, f, text):
        if os.path.exists(f):
            try:
                if stringify(self.read_file_json(f)) == text:
                    return
            except (ValueError, self.v.VaultError):
                pass
        os.makedirs(os.path.dirname(f), exist_ok=True)
        data = text.encode('utf-8')
        with open(f, 'wb') as fh:
            fh.write(self.v.seal_text(data) if self.v._key() else data)

    def read_bytes(self, p):
        q = self.routed(p)
        if q and os.path.exists(q):   # 데이터 저장소에 아직 없으면 옛 자리 (처음 저장할 때 거기 생김)
            sp = self.spec(p)
            if sp:
                return json.dumps(self.read_split(q, sp), ensure_ascii=False).encode('utf-8')
            p = q
        with open(p, 'rb') as f:
            return self.v.open_bytes(f.read())

    def write_text(self, p, text):
        v = self.v
        data = text.encode('utf-8')
        q = self.routed(p)
        sp = self.spec(p) if q else None
        if sp and text.strip().startswith('{'):   # 나눠 저장: 바뀐 조각 + 바탕만 다시 씀
            base, parts = split_doc(json.loads(text), sp)
            for name, val in parts.items():
                k, n = name.split('/', 1)
                self.write_if_changed(part_file(q, k, n), stringify(val))
            self.write_if_changed(q, stringify(base))
            return
        if q:   # 데이터 저장소는 늘 잠금 · 읽기 쉬운 모양 (stringify)
            os.makedirs(os.path.dirname(q), exist_ok=True)
            if text.strip().startswith(('{', '[')):
                data = stringify(json.loads(text)).encode('utf-8')
            seal = v.should_seal(p) or v._key()
            p = q
        else:
            seal = v.should_seal(p)
        if seal and self.same(p, data):
            return   # 내용이 그대로면 다시 잠가 쓰지 않음 (잠글 때마다 모양이 달라져서 빈 커밋 · 파일 한 벌이 쌓임)
        with open(p, 'wb') as f:
            f.write(v.seal_text(data) if seal else data)

    def same(self, f, plain):
        """잠긴 파일 f 를 풀면 plain 과 같은지 (못 풀면 False)"""
        try:
            with open(f, 'rb') as fh:
                b = fh.read()
            return self.v.is_sealed(b[:8]) and self.v.open_bytes(b) == plain
        except Exception:
            return False

    def write_bytes(self, p, raw):
        """파일(사진) 쓰기: 잠금 대상이면 잠가서 · 옮긴 폴더면 데이터 저장소 쪽 (올리는 건 data-push)"""
        v = self.v
        q = self.routed(p)
        data = v.seal_bin(raw) if (v.should_seal(p) or (q and v._key())) else raw
        t = q or p
        os.makedirs(os.path.dirname(t), exist_ok=True)
        with open(t, 'wb') as f:
            f.write(data)

    def exists(self, p):
        """옮긴 경로면 데이터 저장소 쪽 · 아직 거기 없으면 옛 자리"""
        q = self.routed(p)
        return bool(q and os.path.exists(q)) or os.path.exists(p)

    def remove(self, p):
        """파일 지우기 (옮긴 경로면 데이터 저장소 쪽) — 올리는 건 data-push · git add -A"""
        q = self.routed(p)
        for x in ([q] if q else [p]):
            if os.path.exists(x):
                os.remove(x)

    def data_push(self, message):
        """데이터 저장소에 바뀐 게 있으면 커밋 · 올림. 밀리면 최신으로 되돌리고 1 (부른 쪽이 다시 적용)"""
        if not os.path.isdir(self.data_dir):
            return 0
        return cmd_push(message)


# ---------------- 정리 (삭제 표시 반영 · 기록 접기) ----------------
def fold(dest, message='정리'):
    """기록을 커밋 한 장으로 접기 (지금 파일 그대로 · 옛 버전 전부 사라짐) — 되돌릴 수 없음"""
    git('checkout', '-q', '--orphan', '_fold', cwd=dest)
    git('add', '-A', cwd=dest)
    git('commit', '-q', '-m', message, cwd=dest)
    git('push', '-q', '-f', 'origin', '_fold:main', cwd=dest)


def cmd_clean(apply=False, fold_current=False):
    st = Stores()
    if not st.enabled:
        print('data/stores.json 이 없어서 할 일 없음')
        return
    owner, out = st.owner(), []
    tmp = tempfile.mkdtemp()
    try:
        for k in st.S['kinds']:
            cur = st.name(k)
            cdir = os.path.join(tmp, cur)
            clone(owner, cur, cdir)
            T = read_json(os.path.join(cdir, TOMBS), {'list': []}) or {'list': []}
            by = {}
            for t in T.get('list', []):
                by.setdefault(t['r'], []).append(t)
            done = []
            for r, ts in by.items():
                if r == cur:
                    continue
                d = os.path.join(tmp, r)
                clone(owner, r, d)
                for t in ts:
                    p = os.path.join(d, t['p'])
                    if os.path.exists(p):
                        write_json(p, filter_ids(read_json(p), t.get('ids')))
                out.append(f'{r}: 삭제 표시 {len(ts)}개' + (' 반영 · 기록 접음' if apply else ' (미리보기)'))
                if apply:
                    git('add', '-A', cwd=d)
                    fold(d)
                    done += ts
            if apply and done:
                T['list'] = [t for t in T['list'] if t not in done]
                write_json(os.path.join(cdir, TOMBS), T)
                push(cdir, '삭제 표시 정리')
            if apply and fold_current:
                fold(cdir)
                out.append(f'{cur}: 기록 접음')
    finally:
        shutil.rmtree(tmp, ignore_errors=True)
    summary('\n'.join(out) or '정리할 것 없음')


def summary(text):
    print(text)
    p = os.environ.get('GITHUB_STEP_SUMMARY')
    if p:
        with open(p, 'a', encoding='utf-8') as f:
            f.write(text + '\n')


if __name__ == '__main__':
    a = sys.argv[1:]
    if not a:
        sys.exit(__doc__)
    if a[0] == 'where' and len(a) == 3:
        print(Stores().where(a[1], a[2]))
    elif a[0] == 'rotate':
        cmd_rotate()
    elif a[0] == 'pull':
        cmd_pull(a[1:] or None)
    elif a[0] == 'push' and len(a) == 2:
        sys.exit(cmd_push(a[1]))
    elif a[0] == 'clean':
        cmd_clean('--apply' in a, '--fold-current' in a)
    else:
        sys.exit(__doc__)
