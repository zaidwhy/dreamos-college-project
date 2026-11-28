"""Build the printed caption page map from the final report PDF."""
import json
import re
import sys
from pathlib import Path

from pypdf import PdfReader

HERE = Path(__file__).resolve().parent
HEADER = "IICT, MGM University 2026-2027"
CAPTION = re.compile(r"^\s*((?:Table|Figure) [A-Z0-9]+\.\d+)\s+-\s+", re.MULTILINE)


def caption_pages(pdf: Path) -> dict[str, int]:
    result = {}
    printed = 0
    for page in PdfReader(pdf).pages:
        text = page.extract_text()
        if not printed and HEADER not in text:
            continue
        printed += 1
        for label in CAPTION.findall(text):
            result.setdefault(label, printed)
    if not result:
        raise ValueError(f"No report captions found in {pdf.name}")
    return result


if __name__ == "__main__":
    pdf = Path(sys.argv[1]) if len(sys.argv) > 1 else HERE / "DreamOS-Final-Year-Project-Report.pdf"
    pages = caption_pages(pdf)
    out = HERE / "pages.json"
    old = json.loads(out.read_text(encoding="utf-8")) if out.exists() else {}
    if pages != old:
        out.write_text(json.dumps(pages, indent=2, sort_keys=True), encoding="utf-8")
    print(f"{len(pages)} captions, changed: {pages != old}")
