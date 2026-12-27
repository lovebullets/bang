"""?v= 버전 맞추기 (bang · white 같이) — 코드 고친 뒤 올리기 전에 한 번
  python .github/scripts/ver.py          # 고친 js · css 를 부르는 곳의 ?v= 를 전부 +1 (그 파일을 부르는 곳까지 이어서) · 어긋난 숫자는 같게
  python .github/scripts/ver.py check    # 바꾸지 않고 보기만 (어긋난 게 있으면 끝 코드 1)
같은 파일을 다른 ?v= 로 부르면 브라우저가 두 번 받고 두 번 돌림 (기억하는 값도 따로 놂) → 늘 하나로.
고친 파일 = origin/main 과 다른 파일 · 두 저장소가 나란히 있어야 함 (…/bang · …/white · 없으면 있는 것만)."""
import os, re, subprocess, sys

HERE = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
ROOT = {n: d for n, d in (('bang', HERE), ('white', os.path.join(os.path.dirname(HERE), 'white'))) if os.path.isdir(d)}
SKIP = re.compile(r'^(data|vendor|pub|editor|\.claude|\.github|minjung|diary|myhome|(javier/)?luvlog/(p|k|img))/')
VER = re.compile(r'\?v=(lv)?(\d+)')
PATH = re.compile(r'(?:https?://[\w.-]+/)?[\w./-]*\.(?:js|css|html)$')
# ?v= 숫자를 글자로 바로 안 적고 이름으로 둔 곳: (파일, 정규식, 가리키는 파일들)
SHELL = {'style': 'style.css', 'site': 'site.css', 'cvbase': 'caveduck/base.css', 'cv': 'caveduck/caveduck.css', 'write': 'write.css', 'gallery': 'gallery.css', 'ghdb': 'ghdb.js', 'ask': 'ask.js',
         'text': 'text.js', 'writeJs': 'write.js', 'script': 'script.js', 'kinds': 'kinds.js', 'lab': 'lab.js lab.css', 'ooc': 'ooc.js', 'oocCss': 'ooc.css', 'undo': 'undo.js', 'hide': 'scroll-hide.js', 'bgm': 'bgm.js', 'visit': 'visit.js'}
NAMED = [('bang', 'shell.js', r'(?<=[{ ])%s: (\d+)' % k, v.split()) for k, v in SHELL.items()] + [
    ('bang', 'script.js', r'\bCAVE_V = (\d+)', ['caveduck/caveduck.js', 'caveduck/index.html']), ('bang', 'script.js', r'\bGAL_V = (\d+)', ['gallery.js']),
    ('bang', 'script.js', r'\bTRASH_V = (\d+)', ['trash.js']), ('bang', 'script.js', r'\bSHARE_V = (\d+)', ['share.js']),
    ('bang', 'trip.js', r'\bCSS_V = (\d+)', ['trip.css']), ('bang', 'bgm.js', r'\bCSS_V = (\d+)', ['bgm.css'])]


def git(r, *a):
    return subprocess.run(['git', *a], cwd=ROOT[r], capture_output=True, text=True).stdout


def files(r):
    return [f for f in git(r, 'ls-files', '-z', '-co', '--exclude-standard').split('\0') if re.search(r'\.(js|mjs|css|html)$', f) and not SKIP.match(f) and os.path.isfile(os.path.join(ROOT[r], f))]


def target(r, f, path):
    m = re.match(r'https?://([\w.-]+)/(.*)', path)
    if m:
        return ('bang', m.group(2)) if m.group(1) == 'xn--oi3b.love' else None
    p = path.lstrip('/')
    for b in ('' if path.startswith('/') else os.path.dirname(f), '', 'luvlog', 'caveduck'):
        c = os.path.normpath(os.path.join(b, p))
        if os.path.isfile(os.path.join(ROOT[r], c)):
            return (r, c)
    q = re.sub(r'^(\.\.?/)+', '', p)
    for s in ROOT:   # white 화면이 뱅.love 파일을 base 와 따로 적은 것 (new URL('kit.js?v=…', '…뱅.love/caveduck/'))
        for b in ('', 'caveduck', 'luvlog'):
            c = os.path.normpath(os.path.join(b, q))
            if os.path.isfile(os.path.join(ROOT[s], c)):
                return (s, c)
    return None


SEEN = {}


def refs_in(r, f, s):
    k = (r, f)
    if k not in SEEN or SEEN[k][0] is not s:
        L = []
        for m in VER.finditer(s):
            p = PATH.search(s[max(0, m.start() - 160):m.start()])
            t = p and target(r, f, p.group(0))
            if t and t != k:
                L.append((t, m.start(2), m.end(2), int(m.group(2))))
        SEEN[k] = (s, L)
    return SEEN[k][1]


def scan(text, old=False):
    """{ 가리키는 파일: [(파일, 시작, 끝, 숫자)] }"""
    out = {}
    for (r, f), s in text.items():
        for t, a, b, n in refs_in(r, f, s):
            out.setdefault(t, []).append(((r, f), a, b, n))
    for r, f, rx, ts in NAMED:
        if (r, f) in text:
            m = re.search(rx, text[(r, f)])
            if not m and old:   # 이번에 새로 생긴 이름표
                continue
            if not m:
                sys.exit('이름표를 못 찾음: %s %s' % (f, rx))
            for t in ts:
                out.setdefault((r, t), []).append(((r, f), m.start(1), m.end(1), int(m.group(1))))
    return out


def main(check):
    text = {(r, f): open(os.path.join(ROOT[r], f), encoding='utf-8').read() for r in ROOT for f in files(r)}
    base = dict(text)
    for r in ROOT:
        for f in git(r, '-c', 'core.quotepath=off', 'diff', '--name-only', 'origin/main').split('\n') + git(r, 'ls-files', '-o', '--exclude-standard').split('\n'):
            if (r, f) in base:
                base[(r, f)] = git(r, 'show', 'origin/main:' + f)
    was, orig = scan({k: v for k, v in base.items() if v}, True), dict(text)
    SEEN.clear()
    changed = {k for k in text if text[k] != base[k]}
    link = lambda a, b: any({a, b} <= {(r, t) for t in ts} for r, f, x, ts in NAMED)   # 이름표 하나를 같이 쓰는 파일
    for _ in range(60):
        refs, edit = scan(text), None
        for t, L in sorted(refs.items()):
            hi, old = max(x[3] for x in L), max([x[3] for x in was.get(t, [])] or [0])
            group = [t] + [u for u in refs if u != t and link(t, u)]
            want = max(hi, old + 1) if any(g in changed for g in group) and old else hi
            if any(x[3] != want for x in L):
                edit = (t, L, want)
                break
        if not edit:
            break
        t, L, want = edit
        print('%s:%s → v%d  (%s)' % (t[0], t[1], want, ', '.join(sorted({'%s %s v%d' % (x[0][0], x[0][1], x[3]) for x in L if x[3] != want}))))
        by = {}
        for x in L:
            by.setdefault(x[0], set()).add((x[1], x[2]))
        for k, sp in by.items():
            for a, b in sorted(sp, reverse=True):
                text[k] = text[k][:a] + str(want) + text[k][b:]
            changed.add(k)
    # 책 화면(book.html): 메뉴로만 옮겨 다니던 기기도 새 코드로 다시 열리게 번호도 +1
    k = ('white', 'category/english/book.html')
    if k in text and text[k] != base[k]:
        rx = r'(EN_BOOK_V = v; \}\)\()(\d+)(\))'
        o, n = re.search(rx, base[k]), re.search(rx, text[k])
        if o and n and o.group(2) == n.group(2):
            text[k] = re.sub(rx, lambda m: m.group(1) + str(int(m.group(2)) + 1) + m.group(3), text[k])
            print('white:book.html EN_BOOK_V +1')
    diff = [k for k in text if text[k] != orig[k]]
    if not check:
        for r, f in diff:
            with open(os.path.join(ROOT[r], f), 'w', encoding='utf-8') as fh:
                fh.write(text[(r, f)])
    print('%s %d개 파일' % ('어긋남' if check else '고침', len(diff)))
    return 1 if check and diff else 0


if __name__ == '__main__':
    sys.exit(main('check' in sys.argv[1:]))
