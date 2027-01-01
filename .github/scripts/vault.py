"""저장소 암호화 (사이트의 vault-core.js 와 같은 방식 · white 와 같은 규칙)

- 키: GitHub Secret VAULT_KEY (= 사이트에서 잠금 설정할 때 보여 준 복구 키)
- 잠그는 곳: data/ 전부 (README.md 만 평문)
- 잠긴 파일 모양
    글(JSON·HTML): "WENC1." + base64(iv 12바이트 + AES-256-GCM 암호문)
              "WENC2." + base64(iv + 암호문(zlib 압축한 글))   ← 압축판 · 읽기는 늘 둘 다 · 쓰기는 WRITE_V
    그 밖(사진):    b"WENC\\x01" + iv 12바이트 + 암호문
- 사진은 잠그기 전에 항상 새로 그려서 저장 → EXIF·GPS·기기·촬영 시각·색 프로필·주석 등 메타데이터를 모두 버림
- 글 속 외부 이미지 링크(i.ibb.co 등)는 받아서 메타데이터를 버리고 data/images/<무작위>.<확장자> 로 옮긴 뒤 잠금
  → 원래 주소·파일 이름도 남지 않음
- 공개 저장소라 Actions 기록도 누구나 봄 → 주소·파일 이름·내용은 출력하지 않고 개수만

  python vault.py check          # VAULT_KEY 가 vault.json 과 맞는지
  python vault.py localize       # 외부 이미지 → 저장소 안으로 (메타데이터 제거 · 잠금)
  python vault.py encrypt-all    # 아직 안 잠긴 파일을 모두 잠금 (사진은 메타데이터 제거 후)
  python vault.py verify-all     # 잠금 대상인데 평문이 하나라도 있으면 실패
  python vault.py data-push "<메시지>"   # 데이터 저장소(_data/)에 바뀐 게 있으면 올림 · 밀리면 1
  python vault.py assert-sealed 경로…   # 잠금이 켜져 있는데 평문이면 실패
"""
import base64
import io
import json
import os
import re
import secrets
import subprocess
import sys
import zlib
import time
import urllib.request

MAGIC = b'WENC\x01'
TXT = b'WENC1.'
TXT2 = b'WENC2.'   # 압축(zlib) 후 잠금 · vault-core.js 와 같음
WRITE_V = 1   # 글을 잠글 때 모양: 1 = WENC1 · 2 = WENC2 (모든 화면 · 봇이 WENC2 를 읽게 된 뒤에 2 로)
CHECK = 'bang-vault-ok'
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
PRIVATE = ('data/',)
TEXT_EXT = ('.json', '.html', '.htm', '.txt', '.css', '.js', '.svg')
IMG_EXT = ('.jpg', '.jpeg', '.png', '.gif', '.webp', '.bmp', '.tif', '.tiff', '.heic', '.avif')


class VaultError(Exception):
    pass


def rel(p):
    a = os.path.abspath(p if os.path.isabs(p) else os.path.join(ROOT, p))
    r = os.path.relpath(a, ROOT).replace(os.sep, '/')
    return None if r.startswith('../') else r


def is_private(p):
    r = rel(p)
    return bool(r) and r.startswith(PRIVATE) and not r.lower().endswith('.md')


def enabled():
    return os.path.exists(os.path.join(ROOT, 'vault.json'))


_aes = None


def _key():
    global _aes
    if _aes is not None:
        return _aes
    v = ''.join((os.environ.get('VAULT_KEY') or '').split())
    if not v:
        return None
    try:
        raw = base64.urlsafe_b64decode(v.replace('+', '-').replace('/', '_') + '=' * (-len(v) % 4))
    except Exception:
        raise VaultError('VAULT_KEY 모양이 이상해요 (복구 키를 그대로 넣어 주세요)')
    if len(raw) != 32:
        raise VaultError('VAULT_KEY 길이가 맞지 않아요 (복구 키를 그대로 넣어 주세요)')
    from cryptography.hazmat.primitives.ciphers.aead import AESGCM
    _aes = AESGCM(raw)
    return _aes


def need_key():
    k = _key()
    if not k:
        raise VaultError('VAULT_KEY Secret이 없어요')
    return k


def is_sealed(b):
    return b.startswith(MAGIC) or b.startswith(TXT) or b.startswith(TXT2)


def open_bytes(b):
    if b.startswith(MAGIC):
        d = b[len(MAGIC):]
    elif b.startswith(TXT):
        d = base64.b64decode(b[len(TXT):].strip())
    elif b.startswith(TXT2):
        try:
            return zlib.decompress(open_bytes(TXT + b[len(TXT2):]))
        except zlib.error:
            raise VaultError('풀었는데 압축이 깨져 있어요')
    else:
        return b
    try:
        return need_key().decrypt(d[:12], d[12:], None)
    except VaultError:
        raise
    except Exception:
        raise VaultError('풀지 못했어요 (VAULT_KEY가 복구 키와 다른가요?)')


def _seal(plain):
    iv = os.urandom(12)
    return iv + need_key().encrypt(iv, plain, None)


def seal_text(plain_bytes):
    if WRITE_V == 2:
        return TXT2 + base64.b64encode(_seal(zlib.compress(plain_bytes, 9))) + b'\n'
    return TXT + base64.b64encode(_seal(plain_bytes)) + b'\n'


def seal_bin(plain_bytes):
    return MAGIC + _seal(plain_bytes)


def seal_for(path, plain):
    return seal_text(plain) if path.lower().endswith(TEXT_EXT) else seal_bin(plain)


# ---------------------------------------------------------------- 사진 메타데이터 제거
def clean_image(data):
    """사진을 픽셀만 남기고 새로 저장 → (바이트, 확장자). 메타데이터(EXIF·GPS·XMP·IPTC·ICC·주석·원래 파일 이름)는 하나도 안 남음.
    회전 정보는 픽셀에 먼저 반영, 색 프로필은 sRGB 로 바꾼 뒤 버림."""
    from PIL import Image, ImageCms, ImageOps
    im = Image.open(io.BytesIO(data))
    animated = getattr(im, 'is_animated', False) and getattr(im, 'n_frames', 1) > 1
    out = io.BytesIO()
    if animated:
        frames, durs = [], []
        for i in range(im.n_frames):
            im.seek(i)
            frames.append(im.convert('RGBA'))
            durs.append(im.info.get('duration', 100))
        frames[0].save(out, 'WEBP', save_all=True, append_images=frames[1:], duration=durs, loop=0, quality=90, exif=b'', icc_profile=None)
        return out.getvalue(), 'webp'
    im = ImageOps.exif_transpose(im)
    icc = im.info.get('icc_profile')
    if icc:
        try:
            src = ImageCms.ImageCmsProfile(io.BytesIO(icc))
            dst = ImageCms.createProfile('sRGB')
            mode = 'RGBA' if im.mode in ('RGBA', 'LA', 'PA') or 'transparency' in im.info else 'RGB'
            im = ImageCms.profileToProfile(im.convert(mode), src, dst, outputMode=mode)
        except Exception:
            pass
    alpha = im.mode in ('RGBA', 'LA', 'PA') or 'transparency' in im.info
    if alpha:
        im = im.convert('RGBA')
        if im.getchannel('A').getextrema()[0] >= 250:   # 눈에 안 보이는 투명도(AI 그림의 숨은 글자 · 255/254)는 투명으로 안 침 → 큰 PNG 대신 JPEG (ghdb.js cleanImage 와 같게)
            bg = Image.new('RGBA', im.size, (255, 255, 255, 255))
            im, alpha = Image.alpha_composite(bg, im), False
    clean = Image.new('RGBA' if alpha else 'RGB', im.size)
    clean.paste(im.convert('RGBA' if alpha else 'RGB'))     # 픽셀만 옮김 (info 는 안 따라옴)
    if alpha:   # 투명도 · 색의 끝자리에 숨긴 AI 정보 지우기 (ghdb.js noHide 와 같게)
        r, g, b, a = clean.split()
        clean = Image.merge('RGBA', [c.point(lambda v: v | 1) for c in (r, g, b)] + [a.point(lambda v: 255 if v > 249 else v & 252)])
    if alpha:
        clean.save(out, 'PNG', optimize=True)
        return out.getvalue(), 'png'
    clean.save(out, 'JPEG', quality=97, optimize=True, progressive=True)
    return out.getvalue(), 'jpg'


# ---------------------------------------------------------------- 외부 이미지 → 저장소 안으로
IMG_HOSTS = ('i.ibb.co', 'i.postimg.cc', 'i.imgur.com', 'img1.daumcdn.net', 'blog.kakaocdn.net', 'postfiles.pstatic.net',
             'pbs.twimg.com', 'cdn.discordapp.com', 'media.discordapp.net', 'blogfiles.pstatic.net')
URL_RE = re.compile(r'https?://[^\s"\'<>()\\]+')


def is_image_url(u):
    host = re.sub(r'^https?://', '', u).split('/')[0].lower()
    path = u.split('?')[0].lower()
    return host in IMG_HOSTS or path.endswith(IMG_EXT)


def download(u):
    req = urllib.request.Request(u, headers={'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36', 'Accept': 'image/*,*/*;q=0.8'})
    with urllib.request.urlopen(req, timeout=30) as r:
        return r.read()


# ---------------------------------------------------------------- 데이터 저장소 (white vault.py 와 같은 길 바꾸기 · bang 의 store.py 를 받아 씀)
def should_seal(p):
    """이 경로에 쓸 때 잠가야 하나. 잠금이 켜져 있는데 키가 없으면 오류 (평문으로 덮어쓰지 않게)"""
    if not is_private(p):
        return False
    if _key():
        return True
    if enabled():
        raise VaultError(f'잠금이 켜져 있는데 VAULT_KEY Secret이 없어서 {rel(p)} 을(를) 저장하지 않았어요')
    return False


# ---------------------------------------------------------------- 데이터 저장소 길 바꾸기
# data/stores.json 의 paths 에 있는 옛 경로(data/caveduck/ooc.json …)는 데이터 저장소에서 읽고 씀.
# 읽고 쓰는 길은 bang 공통 엔진 store.py 의 Router 하나 (white · bang 같이) · 여기는 이름만 이어 줌.
# 데이터 저장소는 처음 만질 때 그 저장소만 _data/<이름>/ 에 받음 · paths 가 없으면 예전 그대로.
DATA_DIR = os.path.join(ROOT, '_data')
_S = [None]


def _stores():
    if _S[0] is None:
        try:
            with open(os.path.join(ROOT, 'data', 'stores.json'), 'rb') as f:
                S = json.loads(open_bytes(f.read()).decode('utf-8'))
        except FileNotFoundError:
            S = None
        _S[0] = S if S and any(r.get('on') is not False for r in (S.get('paths') or []) + (S.get('paths2') or [])) else {}
    return _S[0]


_E = [None]


def _engine():
    """공통 엔진 store.py (bang 은 저장소 안에 있음)"""
    if _E[0]:
        return _E[0]
    import importlib.util
    f = os.path.join(ROOT, 'store.py')   # bang 은 엔진이 저장소 안에 있음
    if not os.path.exists(f):
        f = os.path.join(ROOT, '.github', '_engine', 'store.py')
    os.environ.setdefault('STORE_CODE_DIR', ROOT)
    spec = importlib.util.spec_from_file_location('store_engine', f)
    m = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m)
    _E[0] = m
    return m


_R = [None]


def _router():
    if _R[0] is None:
        _R[0] = _engine().Router(sys.modules[__name__], ROOT)
    return _R[0]


def routed(p):
    """옛 경로 → 받아 둔 데이터 저장소 안 경로 (길 바꿀 것 없으면 None)"""
    return _router().routed(p) if _stores() else None


def _read_file_json(f):
    with open(f, 'rb') as fh:
        return json.loads(open_bytes(fh.read()).decode('utf-8'))


def _read_split(q, sp):
    return _router().read_split(q, sp)


def _write_if_changed(f, text):
    _router().write_if_changed(f, text)


def read_bytes(p):
    if not _stores():
        with open(p, 'rb') as f:
            return open_bytes(f.read())
    return _router().read_bytes(p)


def read_json(p):
    return json.loads(read_bytes(p).decode('utf-8'))


def write_text(p, text):
    if _stores():
        return _router().write_text(p, text)
    data = text.encode('utf-8')
    with open(p, 'wb') as f:
        f.write(seal_text(data) if should_seal(p) else data)


def write_bytes(p, raw):
    """파일(사진) 쓰기: 잠금 대상이면 잠가서 · 옮긴 폴더면 데이터 저장소 쪽 (올리는 건 data-push)"""
    if _stores():
        return _router().write_bytes(p, raw)
    os.makedirs(os.path.dirname(p), exist_ok=True)
    with open(p, 'wb') as f:
        f.write(seal_bin(raw) if should_seal(p) else raw)


def exists(p):
    """옮긴 경로면 데이터 저장소 쪽 · 아직 거기 없으면 옛 자리"""
    return _router().exists(p) if _stores() else os.path.exists(p)


def remove(p):
    """파일 지우기 (옮긴 경로면 데이터 저장소 쪽) — 올리는 건 data-push · git add -A"""
    if _stores():
        return _router().remove(p)
    if os.path.exists(p):
        os.remove(p)


def write_json(p, obj):
    write_text(p, json.dumps(obj, ensure_ascii=False, indent=1) + '\n')


def cmd_data_push(message):
    """데이터 저장소에 바뀐 게 있으면 커밋 · 올림. 밀리면 최신으로 되돌리고 1 (부른 쪽이 다시 적용)"""
    if not os.path.isdir(DATA_DIR):
        return 0
    return _engine().cmd_push(message)

def cmd_assert_sealed(paths):
    if not enabled():
        return
    bad = []
    for p in paths:
        try:
            q = routed(p)   # 옮긴 파일은 데이터 저장소 쪽도 확인
        except Exception:
            q = None
        for x in [p] + ([q] if q else []):
            if is_private(p) and os.path.isfile(x):
                with open(x, 'rb') as f:
                    if not is_sealed(f.read(8)):
                        bad.append(rel(x) or x)
    if bad:
        sys.exit('잠기지 않은 파일이 있어서 올리지 않아요: ' + ', '.join(bad))


def tracked():
    out = subprocess.run(['git', 'ls-files', '-z'], cwd=ROOT, capture_output=True, check=True).stdout
    return [x for x in out.decode().split('\0') if x]


def cmd_localize():
    need_key()
    os.makedirs(os.path.join(ROOT, 'data', 'images'), exist_ok=True)
    done, fail, files = {}, set(), 0
    for r in tracked():
        if not is_private(r) or not r.lower().endswith(TEXT_EXT):
            continue
        p = os.path.join(ROOT, r)
        if not os.path.isfile(p):
            continue
        raw = open(p, 'rb').read()
        text = open_bytes(raw).decode('utf-8')
        urls = [u for u in set(URL_RE.findall(text)) if is_image_url(u)]
        if not urls:
            continue
        changed = text
        for u in sorted(urls, key=len, reverse=True):
            if u not in done and u not in fail:
                try:
                    img, ext = clean_image(download(u.replace('&amp;', '&')))
                    name = 'data/images/%s.%s' % (secrets.token_hex(10), ext)
                    open(os.path.join(ROOT, name), 'wb').write(seal_bin(img))
                    done[u] = name
                except Exception:
                    fail.add(u)
            if u in done:
                changed = changed.replace(u, done[u])
        if changed != text:
            open(p, 'wb').write(seal_for(r, changed.encode('utf-8')))
            files += 1
    print(f'옮긴 이미지 {len(done)}개 · 고친 파일 {files}개 · 못 받은 이미지 {len(fail)}개')


def cmd_localize_data():
    """데이터 저장소(data/stores.json 길)로 옮긴 글 · 케덕 · OOC 도 외부 이미지 링크 → bang data/images (localize 와 같음)
    받아 둔 _data/<이름>/ 에서 고치고 · 올리기는 data-push"""
    if not _stores():
        print('길 없음 · 건너뜀')
        return
    need_key()
    eng = _engine()
    # 지난번 훑은 뒤로 데이터 저장소가 그대로이고 못 받은 이미지도 없었으면 건너뜀 (30분마다 전부 받고 푸는 일 줄이기)
    # LOCALIZE_SEEN = 지난번 기록 (워크플로 캐시) · LOCALIZE_NEXT = 이번 기록 (실행이 끝까지 잘 되면 워크플로가 SEEN 으로 옮김)
    seen_f, next_f = os.environ.get('LOCALIZE_SEEN'), os.environ.get('LOCALIZE_NEXT')
    heads = _data_heads(eng) if next_f else {}
    if seen_f and heads and all(heads.values()):
        try:
            with open(seen_f, encoding='utf-8') as f:
                seen = json.load(f)
        except (OSError, ValueError):
            seen = {}
        # 못 받은 이미지(죽은 링크 등)가 있으면 6시간에 한 번만 다시 해 봄
        if seen.get('heads') == heads and (not seen.get('fail') or time.time() - (seen.get('at') or 0) < 6 * 3600):
            if next_f:
                with open(next_f, 'w', encoding='utf-8') as f:
                    json.dump(seen, f)
            print('데이터 저장소: 지난번 뒤로 바뀐 것 없음 · 건너뜀')
            return
    eng.cmd_pull()
    os.makedirs(os.path.join(ROOT, 'data', 'images'), exist_ok=True)
    done, fail, files = {}, set(), 0
    for name in sorted(os.listdir(DATA_DIR)) if os.path.isdir(DATA_DIR) else []:
        top = os.path.join(DATA_DIR, name)
        for rt, dirs, fs in os.walk(top):
            dirs[:] = [d for d in dirs if d != '.git']
            for fn in fs:
                if fn.lower().endswith('.md') or not fn.lower().endswith(TEXT_EXT):
                    continue
                p = os.path.join(rt, fn)
                raw = open(p, 'rb').read()
                if not is_sealed(raw[:8]):
                    continue
                text = open_bytes(raw).decode('utf-8')
                urls = [u for u in set(URL_RE.findall(text)) if is_image_url(u)]
                if not urls:
                    continue
                changed = text
                for u in sorted(urls, key=len, reverse=True):
                    if u not in done and u not in fail:
                        try:
                            img, ext = clean_image(download(u.replace('&amp;', '&')))
                            iname = 'data/images/%s.%s' % (secrets.token_hex(10), ext)
                            open(os.path.join(ROOT, iname), 'wb').write(seal_bin(img))
                            done[u] = iname
                        except Exception:
                            fail.add(u)
                    if u in done:
                        changed = changed.replace(u, done[u])
                if changed != text:
                    open(p, 'wb').write(seal_text(changed.encode('utf-8')))
                    files += 1
    print(f'데이터 저장소: 옮긴 이미지 {len(done)}개 · 고친 파일 {files}개 · 못 받은 이미지 {len(fail)}개')
    if next_f and heads and all(heads.values()):
        with open(next_f, 'w', encoding='utf-8') as f:
            json.dump({'heads': heads, 'fail': len(fail), 'at': 0 if files else int(time.time())}, f)   # 고친 게 있으면 올린 뒤 머리가 바뀌니 다음에 한 번 더 훑음


def _data_heads(eng):
    """길 있는 데이터 저장소들의 main 커밋 (받지 않고 ls-remote 로만) · 모르면 None"""
    st = eng.Stores()
    out = {}
    for name in eng.routed_repos(st):
        r = subprocess.run(['git', 'ls-remote', f'https://x-access-token:{eng.token()}@github.com/{st.owner()}/{name}.git', 'refs/heads/main'],
                           capture_output=True, text=True)
        out[name] = (r.stdout.split() or [None])[0] if r.returncode == 0 else None
    return out


def cmd_check():
    if not enabled():
        sys.exit('vault.json 이 없어요 (사이트에서 잠금 설정을 먼저)')
    with open(os.path.join(ROOT, 'vault.json'), encoding='utf-8') as f:
        cfg = json.load(f)
    try:
        ok = open_bytes(cfg['check'].encode()).decode() == CHECK
    except VaultError as e:
        sys.exit(str(e))
    if not ok:
        sys.exit('VAULT_KEY 가 vault.json 과 맞지 않아요')
    print('VAULT_KEY 확인 완료')


def cmd_encrypt_all():
    need_key()
    n = cleaned = 0
    for r in tracked():
        if not is_private(r):
            continue
        p = os.path.join(ROOT, r)
        if not os.path.isfile(p):
            continue
        b = open(p, 'rb').read()
        if is_sealed(b):
            continue
        if r.lower().endswith(IMG_EXT):
            try:
                b, _ = clean_image(b)       # 확장자는 그대로 둠 (글이 이 경로를 가리킴) · 브라우저는 내용으로 형식을 앎
                cleaned += 1
            except Exception:
                raise VaultError('사진을 읽지 못해서 잠그지 않았어요 (파일 %d번째)' % (n + 1))
        open(p, 'wb').write(seal_for(r, b))
        n += 1
    print(f'잠근 파일 {n}개 (그중 사진 {cleaned}개는 메타데이터 제거)')


def cmd_verify_all():
    bad = 0
    for r in tracked():
        p = os.path.join(ROOT, r)
        if is_private(r) and os.path.isfile(p):
            with open(p, 'rb') as f:
                if not is_sealed(f.read(8)):
                    bad += 1
    if bad:
        sys.exit(f'평문 파일이 {bad}개 있어요')
    print('모두 잠겨 있어요')


if __name__ == '__main__':
    a = sys.argv[1:]
    try:
        if a[:1] == ['check']:
            cmd_check()
        elif a[:1] == ['localize']:
            cmd_localize()
        elif a[:1] == ['localize-data']:
            cmd_localize_data()
        elif a[:1] == ['encrypt-all']:
            cmd_encrypt_all()
        elif a[:1] == ['verify-all']:
            cmd_verify_all()
        elif a[:1] == ['assert-sealed']:
            cmd_assert_sealed(a[1:])
        elif a[:1] == ['data-push'] and len(a) == 2:
            sys.exit(cmd_data_push(a[1]))
        else:
            sys.exit(__doc__)
    except VaultError as e:
        sys.exit(str(e))
