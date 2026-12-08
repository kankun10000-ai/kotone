"""YomiToku で src/*.pdf を OCR する。
出力: ocr/<名前>/p001.md・p001.json・p001.pdf（ページごと、途中再開できる）
      ocr/<名前>_text.pdf（文字を選べる・検索できるPDF）と ocr/<名前>.md（全文）
使い方: python tools/ocr_yomitoku.py
"""
import glob
import os
import sys
import time

import pymupdf
from PIL import Image
from yomitoku import DocumentAnalyzer
from yomitoku.data.functions import load_pdf
from yomitoku.utils.searchable_pdf import create_searchable_pdf

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "src")
OUT = os.path.join(ROOT, "ocr")


def log(*a):
    print(time.strftime("%H:%M:%S"), *a, flush=True)


def main():
    analyzer = DocumentAnalyzer(configs={}, visualize=False, device="cpu")
    for pdf in sorted(glob.glob(os.path.join(SRC, "*.pdf"))):
        name = os.path.splitext(os.path.basename(pdf))[0]
        od = os.path.join(OUT, name)
        os.makedirs(od, exist_ok=True)
        imgs = load_pdf(pdf, dpi=200)
        n = len(imgs)
        for i, img in enumerate(imgs, 1):
            stem = os.path.join(od, f"p{i:03d}")
            if os.path.exists(stem + ".pdf"):
                continue
            t = time.time()
            outputs = analyzer.analyze_pages(img)
            result = outputs[0][0]
            im = analyzer.processed_imgs[0]
            result.to_json(stem + ".json")
            result.to_markdown(stem + ".md", img=im)
            create_searchable_pdf(
                [Image.fromarray(im[:, :, ::-1])], [result],
                output_path=stem + ".pdf", image_quality="middle",
            )
            log(f"{name} {i}/{n} {time.time() - t:.0f}s")
        # まとめる
        doc = pymupdf.open()
        texts = []
        for i in range(1, n + 1):
            stem = os.path.join(od, f"p{i:03d}")
            doc.insert_pdf(pymupdf.open(stem + ".pdf"))
            with open(stem + ".md", encoding="utf-8") as f:
                texts.append(f"<!-- page {i} -->\n" + f.read())
        doc.save(os.path.join(OUT, f"{name}_text.pdf"), garbage=3, deflate=True)
        with open(os.path.join(OUT, f"{name}.md"), "w", encoding="utf-8") as f:
            f.write("\n\n".join(texts))
        log(f"{name} done")
    log("ALL DONE")


if __name__ == "__main__":
    sys.exit(main())
