# 背景に色やぼかしが入ってしまったシートを白背景にする
#   python clean_bg.py 入力.png 出力.jpg
#   なめらかな（色の変化が小さい）部分のうち、画像のふちにつながっている所を背景とみなして白にする。
import sys
from PIL import Image, ImageDraw, ImageFilter
import numpy as np

src, dst = sys.argv[1], sys.argv[2]
im = Image.open(src).convert('RGB')
a = np.asarray(im).astype(int)
g = np.zeros(a.shape[:2], int)
g[:, 1:] = np.maximum(g[:, 1:], np.abs(a[:, 1:] - a[:, :-1]).sum(axis=2))
g[1:, :] = np.maximum(g[1:, :], np.abs(a[1:] - a[:-1]).sum(axis=2))
edge = Image.fromarray(((g > 24) * 255).astype('uint8')).filter(ImageFilter.MaxFilter(5))  # 線のすき間をふさぐ
m = Image.fromarray(np.where(np.asarray(edge) > 0, 0, 255).astype('uint8')).copy()  # copy しないと floodfill が効かない
W, H = m.size
for x in range(0, W, 8):
    for y in (0, H - 1):
        if m.getpixel((x, y)) == 255: ImageDraw.floodfill(m, (x, y), 128)
for y in range(0, H, 8):
    for x in (0, W - 1):
        if m.getpixel((x, y)) == 255: ImageDraw.floodfill(m, (x, y), 128)
bg = Image.fromarray(((np.asarray(m) == 128) * 255).astype('uint8')).filter(ImageFilter.MaxFilter(3))
out = im.copy()
out.paste('white', mask=bg)
out.save(dst, quality=92)
print('背景', round((np.asarray(bg) > 0).mean() * 100, 1), '%')
