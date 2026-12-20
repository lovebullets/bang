"""bang 데이터 저장소 준비 — .github/workflows/store-setup.yml 이 부름 (white 의 store_setup.py 와 같은 방식 · bang 것)

1) STORE_ADMIN · DATA_TOKEN 확인 (어느 계정 토큰인지만 · 값은 안 찍음)
2) 저장소 만들기: bang-archive (비공개) · bang-post-1 · bang-caveduck-1 · bang-ooc-1 (공개 · 잠긴 데이터 · README)
   이미 있으면 건너뜀
3) bang 전체 기록(모든 브랜치 · 태그)을 bundle 파일 하나로 bang-archive 릴리스에 올림 (이미 있으면 건너뜀) · 되살려 보기
4) DATA_TOKEN 으로 데이터 저장소에 쓸 수 있는지 확인
결과는 .github/store-setup/result.txt (토큰 · 내용 · 파일 이름 없음 · 공개 저장소)
"""
import json
import os
import re
import shutil
import subprocess
import sys
import urllib.error
import urllib.request

OWNER = os.environ.get('GITHUB_REPOSITORY_OWNER', 'lovebullets')
SRC = os.environ.get('GITHUB_REPOSITORY', OWNER + '/bang')
ADMIN = (os.environ.get('STORE_ADMIN') or '').strip()
DATA = (os.environ.get('DATA_TOKEN') or '').strip()
GH = (os.environ.get('GH_TOKEN') or '').strip()
ARCHIVE = 'bang-archive'
DATA_REPOS = ['bang-post-1', 'bang-caveduck-1', 'bang-ooc-1']
OUT = []
REQ = ['']


def hide(t):
    for x in (ADMIN, DATA, GH):
        if x:
            t = t.replace(x, '***')
    return t


def say(s):
    print(s)
    OUT.append(s)


def api(tok, path, method='GET', body=None):
    req = urllib.request.Request('https://api.github.com' + path, method=method,
                                 data=json.dumps(body).encode() if body is not None else None,
                                 headers={'Authorization': 'Bearer ' + tok, 'Accept': 'application/vnd.github+json',
                                          'X-GitHub-Api-Version': '2022-11-28', 'User-Agent': 'store-setup'})
    try:
        with urllib.request.urlopen(req) as r:
            t = r.read()
            return r.status, (json.loads(t) if t else None)
    except urllib.error.HTTPError as e:
        try:
            msg = json.loads(e.read()).get('message', '')
        except Exception:
            msg = ''
        return e.code, {'message': msg}


def who(name, tok):
    if not tok:
        say(f'{name}: 없음 (Secret 이 비어 있어요)')
        return None
    c, me = api(tok, '/user')
    if c != 200:
        say(f'{name}: 안 됨 ({c} {me.get("message", "")})')
        return None
    say(f'{name}: 있음 · 계정 {me.get("login")}')
    return me.get('login')


def run(*a, cwd=None):
    return subprocess.run(list(a), cwd=cwd, capture_output=True, text=True)


def sh(*a, cwd=None):
    p = subprocess.run(list(a), cwd=cwd, capture_output=True, text=True)
    if p.returncode:
        raise RuntimeError(' '.join(a[:3]) + ': ' + hide(p.stderr or '')[-300:])
    return p.stdout




TAG = 'bang-full-2026-12-20'


def backup(TAG=TAG, LABEL='2026-12-20'):
    """bang 전체 기록(모든 브랜치 · 태그)을 git bundle 파일 하나로 만들어 bang-archive 의 릴리스에 올림
    (토큰에 workflow 권한이 없어 브랜치째 올리기는 막혀서 · 되살리기: git clone bang.bundle)"""
    c, r = api(ADMIN, f'/repos/{OWNER}/{ARCHIVE}/releases/tags/{TAG}')
    if c == 200 and any(a.get('name') == 'bang.bundle' and a.get('state') == 'uploaded' for a in r.get('assets', [])):
        a = next(a for a in r['assets'] if a.get('name') == 'bang.bundle')
        say(f'이미 있음: 릴리스 {TAG} · bang.bundle {a.get("size", 0) / 1048576:.0f}MB')
        return
    p = run('git', 'clone', '-q', '--mirror', f'https://x-access-token:{GH}@github.com/{SRC}.git', 'src.git')
    if p.returncode:
        say('bang 받기 실패')
        return
    p = run('git', 'bundle', 'create', '../bang.bundle', '--branches', '--tags', cwd='src.git')
    if p.returncode or run('git', 'bundle', 'verify', '../bang.bundle', cwd='src.git').returncode:
        say('bundle 만들기 실패')
        return
    nb = len(run('git', 'for-each-ref', 'refs/heads', cwd='src.git').stdout.strip().split('\n'))
    nt = len([x for x in run('git', 'tag', cwd='src.git').stdout.split() if x])
    main_sha = run('git', 'rev-parse', 'main', cwd='src.git').stdout.strip()
    size = os.path.getsize('bang.bundle')
    # 릴리스에는 커밋이 하나 있어야 해서 README 하나 넣음
    c, _ = api(ADMIN, f'/repos/{OWNER}/{ARCHIVE}/contents/README.md')
    if c != 200:
        import base64
        txt = ('# bang-archive\n\n뱅(bang) 전체 기록 백업 (2026-12-20, 저장소 정리 전).\n'
               '릴리스 ' + TAG + ' 의 bang.bundle 하나에 모든 브랜치와 기록이 들어 있음.\n'
               '되살리기: `git clone bang.bundle bang`\n')
        api(ADMIN, f'/repos/{OWNER}/{ARCHIVE}/contents/README.md', 'PUT',
            {'message': 'README', 'content': base64.b64encode(txt.encode()).decode()})
    cr, rel = api(ADMIN, f'/repos/{OWNER}/{ARCHIVE}/releases/tags/{TAG}')
    if cr != 200:
        cr, rel = api(ADMIN, f'/repos/{OWNER}/{ARCHIVE}/releases', 'POST',
                      {'tag_name': TAG, 'name': f'bang 전체 기록 ({LABEL})', 'body': f'main {main_sha[:7]} · 브랜치 {nb}개 · 태그 {nt}개'})
    if cr not in (200, 201):
        say(f'릴리스 못 만듦 ({cr} {rel.get("message", "")})')
        return
    up = rel['upload_url'].split('{')[0] + '?name=bang.bundle'
    p = subprocess.run(['curl', '-sS', '-f', '-X', 'POST', '-H', 'Authorization: Bearer ' + ADMIN,
                        '-H', 'Content-Type: application/octet-stream', '--upload-file', 'bang.bundle', up],
                       capture_output=True, text=True)
    if p.returncode:
        say('올리기 실패: ' + (p.stderr or '').replace(ADMIN, '***')[-200:])
        return
    got = json.loads(p.stdout or '{}').get('size')
    say(f'올림: 릴리스 {TAG} · bang.bundle {size / 1048576:.0f}MB (받은 크기 {"같음" if got == size else "다름"}) · 브랜치 {nb}개 · 태그 {nt}개 · main {main_sha[:7]}')


def verify_backup(tag):
    """백업이 진짜 되살아나는지: 릴리스의 bang.bundle 을 받아서 clone → 지금 bang 과 브랜치 · main · 커밋 수 비교"""
    c, r = api(ADMIN, f'/repos/{OWNER}/{ARCHIVE}/releases/tags/{tag}')
    a = c == 200 and next((x for x in r.get('assets', []) if x.get('name') == 'bang.bundle'), None)
    if not a:
        say(f'{tag}: 릴리스 · bang.bundle 없음')
        return False
    d = '/tmp/vb-' + tag
    sh('rm', '-rf', d)
    os.makedirs(d)
    p = subprocess.run(['curl', '-sS', '-f', '-L', '-H', 'Authorization: Bearer ' + ADMIN, '-H', 'Accept: application/octet-stream',
                        '-o', d + '/bang.bundle', f'https://api.github.com/repos/{OWNER}/{ARCHIVE}/releases/assets/{a["id"]}'], capture_output=True, text=True)
    if p.returncode:
        say(f'{tag}: 받기 실패 ' + hide(p.stderr or '')[-200:])
        return False
    if run('git', 'clone', '-q', '--mirror', 'bang.bundle', 'r.git', cwd=d).returncode:
        say(f'{tag}: clone 실패')
        return False
    heads = run('git', 'for-each-ref', '--format=%(refname:short) %(objectname)', 'refs/heads', cwd=d + '/r.git').stdout.split('\n')
    heads = dict(x.split(' ', 1) for x in heads if ' ' in x)
    n = run('git', 'rev-list', '--count', '--all', cwd=d + '/r.git').stdout.strip()
    nm = run('git', 'rev-list', '--count', 'main', cwd=d + '/r.git').stdout.strip()
    fsck = run('git', 'fsck', '--connectivity-only', '--no-dangling', cwd=d + '/r.git').returncode == 0   # 모든 기록이 빠짐없이 이어져 있는지
    live = {}
    for line in run('git', 'ls-remote', '--heads', f'https://x-access-token:{GH}@github.com/{SRC}.git').stdout.split('\n'):
        if '\t' in line:
            sha, ref = line.split('\t')
            live[ref.replace('refs/heads/', '')] = sha
    same = [b for b in live if heads.get(b) == live[b]]
    newer = [b for b in live if b in heads and heads[b] != live[b]]
    say(f'{tag}: {a["size"] / 1048576:.0f}MB · 되살림 됨 · 연결 검사 {"통과" if fsck else "실패"} · 브랜치 {len(heads)}개 · 커밋 {n}개 (main {nm}개)')
    say(f'  지금 bang 과 같은 브랜치 {len(same)}/{len(live)}' + (f' · 그 뒤로 바뀐 것: {", ".join(newer)}' if newer else '') + f' · main {heads.get("main", "")[:7]}')
    sh('rm', '-rf', d)
    return fsck




# ---------------------------------------------------------------- 길 켜기 (white 와 같은 방식)
# 옛 경로 → 목적 · 데이터 저장소 안 이름. 케덕 방(무작위 이름)은 지금 있는 방마다 길 두 개 (방 정보 · 달 폴더)
#   ai/ (AI 제안 요청 · 결과) 는 bang 에 그대로 (사이트가 올리면 cave-ai 봇이 돌아야 해서)
UUID = re.compile(r'^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$')
CAVE = 'data/caveduck/'
MONTHS = [{'re': r'^\d{4}-\d{2}\.json$', 'split': {'turns': 'chunks'}}]


def routes_for(key):
    if key == 'ooc':   # OOC 서랍 2.4MB · 저장마다 통째로 → 글 16묶음
        return [{'from': CAVE + 'ooc.json', 'kind': 'ooc', 'to': 'ooc.json', 'split': {'items': 'hash'}}]
    if key == 'caveduck':   # 케덕 백업 폴더째 (새 방도) · ai/ (AI 제안 · cave-ai 봇) · img/ (프사 사진 blob) 는 bang 에 · OOC 서랍은 위 길이 먼저
        return [{'from': CAVE, 'kind': 'caveduck', 'to': '', 'skip': ['ai/', 'img/'], 'need': 8,
                 'splitFiles': [{'re': r'^[0-9a-f-]{36}/\d{4}-\d{2}\.json$', 'split': {'turns': 'chunks'}},
                                {'re': r'^[0-9a-f-]{36}\.json$', 'split': {'ltmAcc': 'hash'}}]}]
    if key == 'post':   # 글 목록 · 글 본문(.txt) · 갤러리 목록 → bang-post-… (본문 글자 파일은 엔진 8 부터)
        return [{'from': 'data/posts.json', 'kind': 'post', 'to': 'posts.json', 'need': 8},
                {'from': 'data/post/', 'kind': 'post', 'to': 'post/', 'need': 8},
                {'from': 'data/gallery/', 'kind': 'post', 'to': 'gallery/', 'need': 8}]
    return []


LIVE = [('https://xn--oi3b.love/store.js?v=8', 'r.skip'),
        ('https://xn--oi3b.love/ghdb.js?v=18', 'routedText'),
        ('https://xn--oi3b.love/script.js?v=60', 'routedText'),
        ('https://xn--oi3b.love/shell.js', 'ghdb: 18')]
FENCE = '이 파일은 데이터 저장소 {repo} 로 옮겼어요. 화면을 새로고침해 주세요. (예전 화면이 여기에 쓰지 못하게 막아 둔 것)'


def _setup_vault():
    sys.path.insert(0, os.path.join(os.getcwd(), '.github', 'scripts'))
    import vault
    return vault


def _stores(vault):
    vault._S[0] = {}   # 이 실행에선 길 바꾸기 없이 파일 자체를 읽고 씀
    p = os.path.join(os.getcwd(), 'data', 'stores.json')
    try:
        S = vault.read_json(p)
    except FileNotFoundError:
        S = None
    return p, S or {'v': 2, 'owner': OWNER, 'limits': {'warn': 650, 'prepare': 750, 'min': 780, 'max': 880, 'ceil': 900, 'days': 14},
                    'kinds': {k: {'prefix': f'bang-{k}-', 'cur': 1, 'repos': [{'n': 1, 'from': '0000-00'}]} for k in ('post', 'caveduck', 'ooc')},
                    'paths': [], 'paths2': []}


def _push(message, paths_changed):
    """bang 에 올림. 그 사이 누가 옮길 파일을 바꿨으면 False (처음부터 다시)"""
    sh('git', 'config', 'user.name', 'store-bot')
    sh('git', 'config', 'user.email', 'store-bot@users.noreply.github.com')
    sh('git', 'add', '-A', '--', *paths_changed)
    sh('git', 'commit', '-q', '-m', message)
    for _ in range(4):
        if subprocess.run(['git', 'push', '-q', 'origin', 'HEAD:main']).returncode == 0:
            return True
        sh('git', 'fetch', '-q', 'origin', 'main')
        moved = sh('git', 'diff', '--name-only', 'HEAD~1', 'FETCH_HEAD', '--', *[x for x in paths_changed if x != 'data/stores.json'])
        if moved.strip():
            return False
        sh('git', 'rebase', '-q', 'FETCH_HEAD')
    return False


def _live():
    for url, mark in LIVE:
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={'Cache-Control': 'no-cache'}), timeout=30) as r:
                body = r.read().decode('utf-8', 'replace')
        except Exception as e:
            raise RuntimeError(f'사이트 못 받음 ({type(e).__name__}) → 길 안 켬')
        if mark not in body:
            raise RuntimeError('사이트가 아직 옛 버전 → 길 안 켬 (조금 뒤 다시)')
    say('사이트 확인: 새 엔진')


def _write_doc(vault, eng, q, obj, sp):
    """데이터 저장소 파일 쓰기 · 나눠 저장 규칙이 있으면 바탕 + 조각 (합쳐 읽어 같은지 확인)"""
    os.makedirs(os.path.dirname(q), exist_ok=True)
    if sp and isinstance(obj, dict):
        base, parts = eng.split_doc(obj, sp)
        for nm, v in parts.items():
            k, n = nm.split('/', 1)
            vault._write_if_changed(eng.part_file(q, k, n), eng.stringify(v))
        vault._write_if_changed(q, eng.stringify(base))
        if vault._read_split(q, sp) != obj:
            raise RuntimeError('합쳐 읽은 게 원래와 다름 → 안 올림')
        return len(parts)
    with open(q, 'wb') as f:
        f.write(vault.seal_text(eng.stringify(obj).encode('utf-8')))
    return 0


def _read_doc(vault, eng, q, sp):
    w = vault._read_file_json(q)
    return vault._read_split(q, sp) if sp and isinstance(w, dict) and w.get('_split') else w


def _left(S, eng, r, rel):
    """폴더 길 안에서 옮기지 않는 파일: 설명 .md · skip (ai/ · img/) · 다른 길이 이미 맡은 것 (OOC 서랍 · 예전 방 길 → 이미 옮김 · 막이)"""
    if rel.lower().endswith('.md') or any(rel.startswith(s) for s in r.get('skip') or []):
        return True
    for x in eng.all_paths(S):
        if x.get('on') is False or x['from'] == r['from']:
            continue
        p = r['from'] + rel
        if (x['from'].endswith('/') and p.startswith(x['from'])) or p == x['from']:
            return True
    return False


def routes_on(keys):
    """옮기기 (한 번에): bang 최신 내용을 데이터 저장소에 옮겨 적고(나눠 저장 규칙대로) → 다시 받아 같은지 확인
    → data/stores.json 에 길 → bang 옛 파일엔 '옮겼어요' 막이. 되돌리기: routes-off:<이름>"""
    _live()
    vault = _setup_vault()
    eng = vault._engine()
    for attempt in range(4):
        sh('git', 'fetch', '-q', 'origin', 'main')
        sh('git', 'reset', '-q', '--hard', 'FETCH_HEAD')
        head = sh('git', 'rev-parse', '--short', 'HEAD').strip()
        p, S = _stores(vault)
        S.setdefault('paths', [])
        S.setdefault('paths2', [])
        todo = []
        for k in keys:
            rs = routes_for(k.strip())
            if not rs:
                say(f'모르는 길: {k}')
            for r in rs:
                cur = next((x for x in S['paths'] + S['paths2'] if x['from'] == r['from']), None)
                if cur and cur.get('on') is not False:
                    continue
                if not os.path.exists(r['from']):
                    continue
                todo.append(r)
        if not todo:
            say('켤 길 없음 (이미 켜짐)')
            return
        # 1) 옮겨 적기: 파일 길은 풀어서 읽기 쉬운 모양으로 다시 잠금 (나눌 건 나눠서) · 폴더 길은 안의 파일마다
        jobs = []   # (route, src, to, split)
        for r in todo:
            if r['from'].endswith('/'):
                for root, _, fs in os.walk(r['from']):
                    for fn in fs:
                        rel = os.path.relpath(os.path.join(root, fn), r['from']).replace(os.sep, '/')
                        if _left(S, eng, r, rel):
                            continue
                        jobs.append((r, os.path.join(r['from'], rel), r['to'] + rel, eng.split_for(r, rel)))
            else:
                jobs.append((r, r['from'], r['to'], eng.split_for(r, '')))
        by = {}
        for j in jobs:
            by.setdefault(S['kinds'][j[0]['kind']]['prefix'] + str(eng.where_in(S, j[0]['kind'], j[2])), []).append(j)
        for name, js in by.items():
            d = os.path.join('/tmp', 'cut-' + name)
            sh('rm', '-rf', d)
            eng.clone(OWNER, name, d)
            parts = 0
            for r, src, to, sp in js:
                if src.endswith('.json'):
                    parts += _write_doc(vault, eng, os.path.join(d, to), vault.read_json(src), sp)
                else:
                    raw = open(src, 'rb').read()
                    if vault.should_seal(src) and not vault.is_sealed(raw[:8]):
                        raise RuntimeError('안 잠긴 파일이 있어서 안 옮김')
                    os.makedirs(os.path.dirname(os.path.join(d, to)), exist_ok=True)
                    open(os.path.join(d, to), 'wb').write(raw)
            say(f'옮겨 적음: 파일 {len(js)}개 · 조각 {parts}개 (bang {head}) → {name}')
            if eng.push(d, '옮겨 옴'):
                say(f'{name}: 올림')
            chk = d + '-chk'
            sh('rm', '-rf', chk)
            eng.clone(OWNER, name, chk)
            for r, src, to, sp in js:
                q = os.path.join(chk, to)
                if src.endswith('.json'):
                    same = _read_doc(vault, eng, q, sp) == vault.read_json(src)
                else:
                    same = open(q, 'rb').read() == open(src, 'rb').read()
                if not same:
                    raise RuntimeError(f'{name} 확인 실패 → 길 안 켬')
            bad = [f for rt, ds, fs in os.walk(chk) if '.git' not in rt for f in fs if not f.lower().endswith('.md') and not vault.is_sealed(open(os.path.join(rt, f), 'rb').read()[:8])]
            if bad:
                raise RuntimeError(f'{name} 에 안 잠긴 파일 {len(bad)}개 → 길 안 켬')
            say(f'확인: {name} 파일 {len(js)}개 같음 · 전부 잠김')
        # 2) 길 적기 + 3) 옛 파일 막이 → bang 에 커밋 하나로
        changed = ['data/stores.json']
        for r in todo:
            files = [os.path.join(rt, f).replace(os.sep, '/') for rt, _, fs in os.walk(r['from']) for f in fs] if r['from'].endswith('/') else [r['from']]
            files = [fp for fp in files if not (r['from'].endswith('/') and _left(S, eng, r, fp[len(r['from']):]))]
            if r['from'].endswith('/'):   # 이 폴더 길이 대신하는 예전 길 (같은 목적 · 같은 안 경로) 은 뺌
                for x in [x for x in S['paths'] + S['paths2'] if x['kind'] == r['kind'] and x['from'] != r['from'] and x['from'].startswith(r['from'])]:
                    rel = x['from'][len(r['from']):]
                    if (r.get('to') or '') + rel != (x.get('to') or x['from']):
                        raise RuntimeError('예전 길과 안 경로가 달라서 안 바꿈')
                    (S['paths'] if x in S['paths'] else S['paths2']).remove(x)
            cur = next((x for x in S['paths'] + S['paths2'] if x['from'] == r['from']), None)
            if cur:
                cur.clear()
                cur.update(r)
            else:
                S['paths2'].append(dict(r))
            for fp in files:
                if fp.lower().endswith('.md'):
                    continue
                nm = S['kinds'][r['kind']]['prefix'] + str(eng.where_in(S, r['kind'], r['to']))
                with open(fp, 'wb') as f:
                    f.write(vault.seal_text(FENCE.format(repo=nm).encode('utf-8')))
                changed.append(fp)
        S['v'] = 2
        vault.write_json(p, S)
        if _push('데이터 저장소: 길 켜기', changed):
            say(f'길 켬: {len(todo)}개 (' + ', '.join(sorted({r["kind"] for r in todo})) + ')')
            return
        say(f'그 사이 옮길 파일이 바뀌어서 처음부터 다시 ({attempt + 1})')
    say('길 켜기 실패: 계속 바뀌어서 못 켬 (아무것도 안 바뀜)')


def routes_off(keys):
    """되돌리기: 데이터 저장소의 최신 내용을 bang 옛 자리로 (나눈 건 합쳐서) 돌려 적고 길을 끔 (on: false)"""
    vault = _setup_vault()
    eng = vault._engine()
    for attempt in range(4):
        sh('git', 'fetch', '-q', 'origin', 'main')
        sh('git', 'reset', '-q', '--hard', 'FETCH_HEAD')
        p, S = _stores(vault)
        want = {r['from'] for k in keys for r in routes_for(k.strip())} | {x['from'] for x in S.get('paths2') or [] if any(x['kind'] == k.strip() for k in keys)}
        changed = ['data/stores.json']
        n = 0
        for cur in (S.get('paths') or []) + (S.get('paths2') or []):
            if cur['from'] not in want or cur.get('on') is False:
                continue
            for rp in S['kinds'][cur['kind']]['repos']:
                name = S['kinds'][cur['kind']]['prefix'] + str(rp['n'])
                d = os.path.join('/tmp', 'back-' + name)
                if not os.path.isdir(d):
                    eng.clone(OWNER, name, d)
                if cur['from'].endswith('/'):
                    src = os.path.join(d, cur['to'])
                    rels = []
                    for rt, dirs, fs in os.walk(src):
                        dirs[:] = [x for x in dirs if x != '.git']
                        rels += [os.path.relpath(os.path.join(rt, fn), src).replace(os.sep, '/') for fn in fs]
                    bases = set()   # 나눠 저장한 파일 (바탕) → 그 이름 폴더 안은 조각
                    for rel in rels:
                        if rel.endswith('.json') and eng.split_for(cur, rel):
                            try:
                                for k in (vault._read_file_json(os.path.join(src, rel)).get('_split') or {}):
                                    bases.add(rel[:-5] + '/' + k + '/')   # 조각 자리: <파일>/<칸>/<이름>.json
                            except Exception:
                                pass
                    for rel in rels:
                        if any(rel.startswith(x) for x in bases) or rel.lower().endswith('.md') or any(rel.startswith(s) for s in cur.get('skip') or []):
                            continue   # 조각 (바탕 파일에서 합침) · 설명
                        dst = os.path.join(cur['from'], rel)
                        sp = eng.split_for(cur, rel)
                        os.makedirs(os.path.dirname(dst), exist_ok=True)
                        if sp and rel.endswith('.json'):
                            with open(dst, 'wb') as f:
                                f.write(vault.seal_text(eng.stringify(_read_doc(vault, eng, os.path.join(src, rel), sp)).encode('utf-8')))
                        else:
                            shutil.copyfile(os.path.join(src, rel), dst)
                        changed.append(dst)
                elif os.path.exists(os.path.join(d, cur['to'])):
                    obj = _read_doc(vault, eng, os.path.join(d, cur['to']), eng.split_for(cur, ''))
                    with open(cur['from'], 'wb') as f:
                        f.write(vault.seal_text(eng.stringify(obj).encode('utf-8')))
                    changed.append(cur['from'])
            cur['on'] = False
            n += 1
        if not n:
            say('끌 길 없음')
            return
        vault.write_json(p, S)
        if _push('데이터 저장소: 길 끄기 (되돌리기)', changed):
            say(f'길 끔: {n}개 · 옛 자리로 돌려 적음')
            return
    say('되돌리기 실패')


def check():
    """켠 길 상태 (파일 이름 · 내용은 안 남김): 길 수 · 데이터 저장소 파일 수 · 잠김 · 크기 · 옛 자리 막이"""
    vault = _setup_vault()
    eng = vault._engine()
    p, S = _stores(vault)
    allp = (S.get('paths') or []) + (S.get('paths2') or [])
    for k in sorted({x['kind'] for x in allp}):
        xs = [x for x in allp if x['kind'] == k]
        say(f"길 {k}: 켜짐 {sum(1 for x in xs if x.get('on') is not False)} · 꺼짐 {sum(1 for x in xs if x.get('on') is False)} · 나눠 저장 {sum(1 for x in xs if x.get('split') or x.get('splitFiles'))}")
    for name in sorted({S['kinds'][x['kind']]['prefix'] + str(eng.where_in(S, x['kind'], x['to'])) for x in allp}):
        d = os.path.join('/tmp', 'chk-' + name)
        sh('rm', '-rf', d)
        sh('git', 'clone', '-q', f'https://x-access-token:{DATA}@github.com/{OWNER}/{name}.git', d)
        n = sh('git', 'rev-list', '--count', 'HEAD', cwd=d).strip()
        c, r = api(DATA, f'/repos/{OWNER}/{name}')
        fs = [os.path.join(rt, f) for rt, ds, ff in os.walk(d) if '.git' not in rt for f in ff if not f.lower().endswith('.md')]
        sealed = sum(1 for f in fs if vault.is_sealed(open(f, 'rb').read()[:8]))
        mb = sum(os.path.getsize(f) for f in fs) / 1048576
        say(f"{name}: 커밋 {n}개 · 파일 {len(fs)}개 (잠김 {sealed}) · {mb:.1f}MB · GitHub 집계 {(r.get('size') or 0) / 1024:.1f}MB")
    fenced = left = 0
    for x in allp:
        if x.get('on') is False:
            continue
        files = [os.path.join(rt, f) for rt, _, ff in os.walk(x['from']) for f in ff if not _left(S, eng, x, os.path.join(rt, f)[len(x['from']):])] if x['from'].endswith('/') else [x['from']]
        for f in files:
            if not os.path.isfile(f):
                continue
            try:
                json.loads(vault.open_bytes(open(f, 'rb').read()).decode('utf-8'))
                left += 1
            except ValueError:
                fenced += 1
    say(f'bang 옛 자리: 막이 {fenced}개 · 아직 데이터 {left}개')


def main():
    say('== 토큰')
    admin_login = who('STORE_ADMIN', ADMIN)
    who('DATA_TOKEN', DATA)
    if admin_login and admin_login.lower() != OWNER.lower():
        say(f'STORE_ADMIN 이 {OWNER} 계정 것이 아님 → 저장소 안 만듦')
        admin_login = None

    req = open('.github/store-setup/request.txt', encoding='utf-8').read() if os.path.exists('.github/store-setup/request.txt') else ''
    REQ[0] = req

    say('== 저장소')
    if admin_login:
        for name, private in [(ARCHIVE, True)] + [(n, False) for n in DATA_REPOS]:
            c, r = api(ADMIN, f'/repos/{OWNER}/{name}')
            if c == 200:
                say(f'{name}: 이미 있음 ({r.get("visibility")})')
                continue
            body = {'name': name, 'private': private, 'auto_init': not private,
                    'description': '뱅 전체 기록 백업 (2026-12-20)' if private else '잠긴 데이터 저장소'}
            c, r = api(ADMIN, '/user/repos', 'POST', body)
            say(f'{name}: ' + ('만듦' if c == 201 else f'못 만듦 ({c} {r.get("message", "")})'))

    say('== 백업 (bang → bang-archive)')
    if admin_login and GH:
        backup()
    for tag in re.findall(r'verify:(\S+)', req):
        if ADMIN and GH:
            say('== 백업 되살려 보기 ' + tag)
            verify_backup(tag)

    if 'routes-on:' in req:
        say('== 길 켜기 (옮겨 적기 → data/stores.json → 옛 파일 막이)')
        try:
            routes_on(req.split('routes-on:', 1)[1].split()[0].split(','))
        except Exception as e:
            say('길 켜기 멈춤: ' + hide(str(e)))
    if 'routes-off:' in req:
        say('== 길 끄기 (되돌리기)')
        try:
            routes_off(req.split('routes-off:', 1)[1].split()[0].split(','))
        except Exception as e:
            say('되돌리기 멈춤: ' + hide(str(e)))
    if 'check' in req and DATA:
        say('== 길 상태')
        try:
            check()
        except Exception as e:
            say('상태 보기 멈춤: ' + hide(str(e)))

    say('== DATA_TOKEN 쓰기 권한')
    if DATA:
        for name in DATA_REPOS + ['bang-img-1']:
            c, r = api(DATA, f'/repos/{OWNER}/{name}')
            if c != 200:
                say(f'{name}: 못 봄 ({c})')
            else:
                say(f'{name}: ' + ('쓰기 됨' if (r.get('permissions') or {}).get('push') else '읽기만 됨'))
    os.makedirs('.github/store-setup', exist_ok=True)
    with open('.github/store-setup/result.txt', 'w', encoding='utf-8') as f:
        f.write('\n'.join(OUT) + '\n')


if __name__ == '__main__':
    main()
