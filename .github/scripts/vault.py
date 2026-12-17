"""저장소 암호화 (사이트의 vault-core.js 와 같은 방식 · white 와 같은 규칙)

- 키: GitHub Secret VAULT_KEY (= 사이트에서 잠금 설정할 때 보여 준 복구 키)
- 잠그는 곳: data/ 전부 (README.md 만 평문)
- 잠긴 파일 모양
    글(JSON·HTML): "WENC1." + base64(iv 12바이트 + AES-256-GCM 암호문)
    그 밖(사진):    b"WENC\\x01" + iv 12바이트 + 암호문
- 사진은 잠그기 전에 항상 새로 그려서 저장 → EXIF·GPS·기기·촬영 시각·색 프로필·주석 등 메타데이터를 모두 버림
- 글 속 외부 이미지 링크(i.ibb.co 등)는 받아서 메타데이터를 버리고 data/images/<무작위>.<확장자> 로 옮긴 뒤 잠금
  → 원래 주소·파일 이름도 남지 않음
- 공개 저장소라 Actions 기록도 누구나 봄 → 주소·파일 이름·내용은 출력하지 않고 개수만

  python vault.py check          # VAULT_KEY 가 vault.json 과 맞는지
  python vault.py localize       # 외부 이미지 → 저장소 안으로 (메타데이터 제거 · 잠금)
  python vault.py encrypt-all    # 아직 안 잠긴 파일을 모두 잠금 (사진은 메타데이터 제거 후)
  python vault.py verify-all     # 잠금 대상인데 평문이 하나라도 있으면 실패
"""
import base64
import io
import json
import os
import re
import secrets
import subprocess
import sys
import urllib.request

MAGIC = b'WENC\x01'
TXT = b'WENC1.'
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
    return b.startswith(MAGIC) or b.startswith(TXT)


def open_bytes(b):
    if b.startswith(MAGIC):
        d = b[len(MAGIC):]
    elif b.startswith(TXT):
        d = base64.b64decode(b[len(TXT):].strip())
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
    clean = Image.new('RGBA' if alpha else 'RGB', im.size)
    clean.paste(im.convert('RGBA' if alpha else 'RGB'))     # 픽셀만 옮김 (info 는 안 따라옴)
    if alpha:
        clean.save(out, 'PNG', optimize=True)
        return out.getvalue(), 'png'
    clean.save(out, 'JPEG', quality=92, optimize=True, progressive=True)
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
        elif a[:1] == ['encrypt-all']:
            cmd_encrypt_all()
        elif a[:1] == ['verify-all']:
            cmd_verify_all()
        else:
            sys.exit(__doc__)
    except VaultError as e:
        sys.exit(str(e))
