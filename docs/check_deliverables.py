"""Check the files and published counts used by the DreamOS monitoring pack."""
import json
import re
from pathlib import Path
from zipfile import ZipFile

from pypdf import PdfReader

from blackbook.make_pages import caption_pages

DOCS = Path(__file__).resolve().parent


def require(condition, message):
    if not condition:
        raise ValueError(message)


def main():
    checklist = (DOCS / "MONITORING-CHECKLIST.md").read_text(encoding="utf-8")
    for page in (DOCS.parent / "README.md", DOCS / "BUILD.md", DOCS / "MONITORING-CHECKLIST.md"):
        for target in re.findall(r"\]\(([^ )]+)\)", page.read_text(encoding="utf-8")):
            if target.startswith(("https://", "http://", "#")):
                continue
            require((page.parent / target.split("#")[0]).exists(), f"{page.name}: missing {target}")

    report = DOCS / "blackbook/DreamOS-Final-Year-Project-Report.pdf"
    expected = json.loads(report.with_name("pages.json").read_text(encoding="utf-8"))
    require(caption_pages(report) == expected, "The report caption map is stale")
    page_count = len(PdfReader(report).pages)
    require(f"({page_count} pages)" in checklist, "Check the report page count in the checklist")

    deck = DOCS / "deck/DreamOS-Final-Monitoring.pptx"
    with ZipFile(deck) as archive:
        slides = sum(bool(re.fullmatch(r"ppt/slides/slide\d+\.xml", name)) for name in archive.namelist())
    require(slides == len(PdfReader(deck.with_suffix(".pdf")).pages), "Slide and PDF counts differ")
    require(f"({slides} slides)" in checklist, "Check the slide count in the checklist")

    for builder in (DOCS / "blackbook/build_blackbook.js", DOCS / "deck/build_deck_final.js"):
        for name in re.findall(r'"benchmarks", "([^"]+\.json)"', builder.read_text(encoding="utf-8")):
            json.loads((DOCS / "benchmarks" / name).read_text(encoding="utf-8"))
    print(f"Verified report ({page_count} pages, {len(expected)} captions), deck ({slides} slides), links and benchmark inputs")


if __name__ == "__main__":
    main()
