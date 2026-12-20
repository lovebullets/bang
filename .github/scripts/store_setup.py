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
