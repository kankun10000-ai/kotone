# 表情シート（横5×縦2）を10枚に切り分ける
#   python split_sheets.py  → images/sheet/<記号>.jpg を images/<フォルダ>/<記号>01〜10.jpg に
#   すき間（白い列・行）を自動で見つけ、見つからなければ等分する。正方形・白背景・360px で保存。
import os, sys, json
from PIL import Image
import numpy as np

ROOT = os.path.join(os.path.dirname(__file__), '..')
SHEETS = [('KT', 'kotone', 2, 5), ('SM', 'shima', 2, 5), ('KM', 'komeo', 2, 5), ('MK', 'makoto', 2, 5), ('HR', 'haruto', 2, 5), ('PT', 'pot', 1, 5), ('IA', 'food', 5, 4), ('IB', 'food', 5, 4), ('IC', 'food', 5, 4), ('ID', 'food', 5, 4), ('DA', 'dish', 5, 4), ('DB', 'dish', 5, 4), ('DC', 'dish', 5, 4), ('DD', 'dish', 1, 5)]  # 記号, フォルダ, 段, 列（PT＝煮込み鍋5段階、IA〜ID＝食材 各20、DA〜DD＝料理 20・20・20・5）
SIZE = 360
FIX = {'HR07': (0, .6, .31, 1)}  # (左, 上, 右, 下) の割合
COLS = {('ID', 0): [[20, 432], [436, 640], [648, 852], [860, 1076]], ('IC', 2): [[0, 306], [306, 560], [560, 800], [800, 1088]], ('DD', 0): [[30, 290], [295, 600], [605, 900], [905, 1207], [1209, 1575]]}  # (記号, 段) → 列の位置を手で指定（ID 1段目：白ごま＋黒ごま＝ごま、ねぎと近すぎて自動では切れない）
SMALL = ('IA', 'IB', 'IC', 'ID', 'DA', 'DB', 'DC', 'DD')  # 食材アイコンは 200px（公開版を軽くするため）

def runs(mask, min_gap):
    """True が続く区間を返す（min_gap 未満のすき間はつなぐ）"""
    segs, start = [], None
    for i, v in enumerate(mask):
        if v and start is None: start = i
        if not v and start is not None: segs.append([start, i]); start = None
    if start is not None: segs.append([start, len(mask)])
    out = []
    for s in segs:
        if out and s[0] - out[-1][1] < min_gap: out[-1][1] = s[1]
        else: out.append(s)
    return out

def pick(segs, n, total):
    segs = sorted(segs, key=lambda s: s[1] - s[0], reverse=True)[:n]
    if len(segs) < n: return [[total * i // n, total * (i + 1) // n] for i in range(n)], False
    return sorted(segs), True

def split_pot(src, folder):
    """鍋（PT）はパラパラ漫画のように差し替えるので、5コマとも同じ大きさ・同じ位置で切る
    （絵ごとに切ると、湯気や光の広がりで鍋の大きさがコマごとに変わってしまう）"""
    im = Image.open(src).convert('RGB'); a = np.asarray(im).astype(int)
    ink = (a.min(axis=2) < 225); H, W = ink.shape
    segs = sorted(sorted(runs(ink.sum(axis=0) > 2, W // 60), key=lambda s: s[1] - s[0], reverse=True)[:5])
    ys = np.where(ink.sum(axis=1) > 2)[0]; y0, y1 = max(0, ys.min() - 10), min(H, ys.max() + 10)
    step = (segs[-1][0] - segs[0][0]) / 4                     # コマの間隔（鍋の左端どうしの距離）
    width = int(step * .97); left0 = (segs[0][0] + segs[0][1]) / 2 - width / 2
    side = max(width, y1 - y0)
    os.makedirs(os.path.join(ROOT, 'images', folder), exist_ok=True)
    for i in range(5):
        x0 = int(left0 + step * i)
        crop = im.crop((x0, y0, x0 + width, y1))
        sq = Image.new('RGB', (side, side), 'white'); sq.paste(crop, ((side - width) // 2, (side - (y1 - y0)) // 2))
        sq = sq.resize((280, 280), Image.LANCZOS)  # 画面では最大 180px ほどなので小さめ（png は重い）
        to_alpha(sq).save(os.path.join(ROOT, 'images', folder, f'PT{i + 1:02d}.png'), optimize=True)
    return 5, ['同じ枠']

def to_alpha(im):
    """白い背景を透明にする（光や湯気のぼかしは半透明で残す）。
    ふちにつながった明るい部分だけを対象にし、鍋の中の白い光沢は残す。"""
    from PIL import ImageDraw
    a = np.asarray(im).astype(float); mn = a.min(axis=2)
    light = Image.fromarray(((mn > 170) * 255).astype('uint8')).copy()
    W, H = light.size
    for x in range(0, W, 4):
        for y in (0, H - 1):
            if light.getpixel((x, y)) == 255: ImageDraw.floodfill(light, (x, y), 128)
    for y in range(0, H, 4):
        for x in (0, W - 1):
            if light.getpixel((x, y)) == 255: ImageDraw.floodfill(light, (x, y), 128)
    bg = np.asarray(light) == 128
    alpha = np.ones(mn.shape)
    alpha[bg] = np.clip((255 - mn[bg]) / 85, 0, 1)             # 白いほど透明に
    rgb = a.copy(); al = alpha[..., None]
    rgb = np.where(al > 0, (a - (1 - al) * 255) / np.maximum(al, 1e-3), 255)  # 白を差し引いて元の色に戻す
    out = np.dstack([np.clip(rgb, 0, 255), alpha * 255]).astype('uint8')
    return Image.fromarray(out, 'RGBA')

def split(src, code, folder, nr=2, nc=5):
    if code == 'PT': return split_pot(src, folder)
    im = Image.open(src).convert('RGB'); a = np.asarray(im).astype(int)
    ink = (a.min(axis=2) < 225)
    H, W = ink.shape
    rows, okr = pick(runs(ink.sum(axis=1) > 2, H // 40), nr, H)
    os.makedirs(os.path.join(ROOT, 'images', folder), exist_ok=True)
    n, report = 0, []
    for r0, r1 in rows:
        band = ink[r0:r1]
        cols, okc = pick(runs(band.sum(axis=0) > 2, W // 60), nc, W)
        if (code, len(report)) in COLS: cols, okc = COLS[(code, len(report))], True
        report.append(f'{"自動" if okr and okc else "等分"}')
        for c0, c1 in cols:
            n += 1
            cell = ink[r0:r1, c0:c1]
            # となりのコマのはみ出し（端の小さなかけら）を除く：いちばん大きい塊の範囲だけ残す
            cx = max(runs(cell.sum(axis=0) > 0, 3), key=lambda s: cell[:, s[0]:s[1]].sum())
            x0, x1 = cx
            sub = cell[:, x0:x1]
            cy = max(runs(sub.sum(axis=1) > 0, 10), key=lambda s: sub[s[0]:s[1]].sum())
            y0, y1 = cy
            if code in ('PT',) + SMALL:  # 鍋は湯気・泡が離れて描かれるので、コマ内の絵をすべて残す
                ys, xs = np.where(cell); y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
            crop = im.crop((c0 + x0, r0 + y0, c0 + x1, r0 + y1))
            w, h = crop.size; side = int(max(w, h) * 1.08)
            sq = Image.new('RGB', (side, side), 'white')
            sq.paste(crop, ((side - w) // 2, (side - h) // 2))
            sz = 200 if code in SMALL else SIZE
            sq = sq.resize((sz, sz), Image.LANCZOS)
            box = FIX.get(f'{code}{n:02d}')  # となりのしっぽ等が食いこんだコマは、その部分を白でぬる
            if box: sq.paste('white', tuple(int(v * sz) for v in box))
            sq.save(os.path.join(ROOT, 'images', folder, f'{code}{n:02d}.jpg'), quality=82 if code in SMALL else 86, optimize=True)
    return n, report

if __name__ == '__main__':
    cast = {}
    for code, folder, nr, nc in SHEETS:
        src = os.path.join(ROOT, 'images', 'sheet', code + '.jpg')
        if not os.path.exists(src): print('なし', src); continue
        n, rep = split(src, code, folder, nr, nc)
        print(code, n, '枚', rep)
        for i in range(1, n + 1): cast[f'{code}{i:02d}'] = f'{folder}/{code}{i:02d}.' + ('png' if code == 'PT' else 'jpg')  # 鍋は背景が透明な png
    with open(os.path.join(ROOT, 'data', 'cast.json'), 'w', encoding='utf-8') as f:
        json.dump({'images': cast}, f, ensure_ascii=False, indent=1)
    print('cast.json', len(cast))
