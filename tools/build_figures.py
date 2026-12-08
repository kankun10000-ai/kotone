"""OCR結果(JSON)から、PCだけで次を作る（Claude は画像を見ない）。
- ocr/<名前>_full.md : 本文＋図の中の文字（[図] で始まる行）
- ocr/figures/<名前>/pNNN_K.jpg : 図の切り抜き（小さいアイコンは除く）
- ocr/図版一覧.html : 切り抜いた図の一覧（ブラウザで開いて目で確認する）
使い方: python tools/build_figures.py
"""
import glob
import html
import json
import os
import re

import pymupdf

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OCR = os.path.join(ROOT, "ocr")
SRC = os.path.join(ROOT, "src")
MIN_SIDE = 150  # これより小さい図（アイコン・飾り）は切り抜かない（200dpi の画素）


def fig_text(fig):
    words = [p["contents"].strip() for p in fig.get("paragraphs", [])]
    words = [w for w in words if len(w) >= 2]
    return "　".join(words)


def main():
    gallery = []
    for pdf in sorted(glob.glob(os.path.join(SRC, "*.pdf"))):
        name = os.path.splitext(os.path.basename(pdf))[0]
        src = pymupdf.open(pdf)
        fdir = os.path.join(OCR, "figures", name)
        os.makedirs(fdir, exist_ok=True)
        out = []
        for i, page in enumerate(src, 1):
            stem = os.path.join(OCR, name, f"p{i:03d}")
            with open(stem + ".json", encoding="utf-8") as f:
                data = json.load(f)
            with open(stem + ".md", encoding="utf-8") as f:
                md = f.read()
            md = re.sub(r'<img src="figures/[^"]*"[^>]*><br>\n?', "", md)
            figs = data.get("figures", [])
            lines = []
            pix = None
            for k, fig in enumerate(figs, 1):
                x1, y1, x2, y2 = fig["box"]
                t = fig_text(fig)
                big = (x2 - x1) >= MIN_SIDE and (y2 - y1) >= MIN_SIDE
                if not big:
                    if t:
                        lines.append(f"[図] {t}")
                    continue
                if pix is None:
                    pix = page.get_pixmap(dpi=200)
                fn = f"p{i:03d}_{k}.jpg"
                clip = pymupdf.Rect(x1, y1, x2, y2) * (72 / 200)
                page.get_pixmap(dpi=150, clip=clip).save(os.path.join(fdir, fn), jpg_quality=80)
                lines.append(f"[図 {name}/{fn}] {t}")
                gallery.append((name, i, fn, t))
            if lines:
                md += "\n\n" + "\n".join(lines)
            out.append(f"<!-- page {i} -->\n" + md)
        with open(os.path.join(OCR, f"{name}_full.md"), "w", encoding="utf-8") as f:
            f.write("\n\n".join(out))
        print(name, "ok")

    rows = []
    for name, i, fn, t in gallery:
        rows.append(
            f'<figure><img loading="lazy" src="figures/{name}/{fn}">'
            f"<figcaption><b>{name} p{i}</b> {fn}<br>{html.escape(t)}</figcaption></figure>"
        )
    with open(os.path.join(OCR, "図版一覧.html"), "w", encoding="utf-8") as f:
        f.write(
            "<!doctype html><meta charset=utf-8><title>図版一覧</title><style>"
            "body{font-family:sans-serif;display:flex;flex-wrap:wrap;gap:12px}"
            "figure{width:300px;margin:0;border:1px solid #ccc;padding:6px}"
            "img{max-width:100%}figcaption{font-size:12px}</style>"
            f"<h1 style='width:100%'>図版 {len(gallery)} 点</h1>" + "".join(rows)
        )
    print("figures", len(gallery))


if __name__ == "__main__":
    main()
