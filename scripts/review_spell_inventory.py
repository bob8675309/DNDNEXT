"""Offline Chapter 7 inventory. Only aggregate counts are printed. Requires PyMuPDF."""
import hashlib
import json
from pathlib import Path
import re
import sys

import fitz

# Only apply positional OCR repairs to the identical reference edition.
REFERENCE = "13445b97053298d0b8ed7b6a48e486b81c85588263583692b179230d39f7147f"
REPAIRS = {
    32: "bigbyshand", 68: "conjurefey", 95: "detectevilandgood",
    102: "dispelevilandgood", 106: "divinefavor", 127: "expeditiousretreat",
    174: "hailofthorns", 206: "leomundstinyhut", 214: "locateobject",
    215: "longstrider", 220: "magicmissile", 230: "melfsacidarrow",
    251: "otilukesfreezingsphere", 269: "prayerofhealing",
    277: "protectionfromevilandgood", 281: "rarystelepathicbond",
    334: "summoncelestial", 347: "tashashideouslaughter", 352: "tensersfloatingdisk",
}
# Overlapping text signals only. Never use these as rules, grants or classifications.
CUES = {
    "recast": r"(?:cast|casting)thisspellagain|castthisspellanother",
    "per_turn": r"onceperturn|firsttimeonaturn|firsttimeonanyturn",
    "equipment": r"wearing|wielding|carrying|holding",
    "zero_hp": r"(?:0|o)hitpoints",
    "reactive": r"reaction",
    "later_action": r"onyourlaterturns|onyoursubsequentturns|oneachofyourturns",
    "resource": r"hitpointdice|hitdice|spellslotisnt|charges",
}


def norm(s):
    return re.sub("[^a-z0-9]", "", s.lower())


def extract(doc):
    rows = []
    for number, page in enumerate(doc, 1):
        if number < 5:
            continue
        blocks = page.get_text("dict", flags=0)["blocks"]
        for side in (0, 1):
            lines = []
            for block in blocks:
                for line in block["lines"]:
                    x, _, _, bottom = line["bbox"]
                    if (x >= 300) == side:
                        lines.append((round(bottom), x, "".join(s["text"] for s in line["spans"])))
            for y, _, text in sorted(lines):
                if rows and rows[-1][:2] == [number, side] and abs(rows[-1][2]-y) < 3:
                    rows[-1][3] += " " + text
                else:
                    rows.append([number, side, y, text])
    hits = [j for j, row in enumerate(rows) if "castingtime" in norm(row[3])[:14]]
    starts = [j-3 if re.search("level|cantrip", norm(rows[j-2][3])) else j-2 for j in hits]
    entries = {}
    for i, (start, j, end) in enumerate(zip(starts, hits, starts[1:]+[len(rows)])):
        key = REPAIRS.get(i, norm(rows[start][3]))
        body = " ".join(r[3].strip() for r in rows[j:end])
        if not key or key in entries or "range" not in norm(body[:400]) or len(body) < 160:
            raise ValueError(f"Inspect entry {i} on PDF page {rows[j][0]}")
        entries[key] = (rows[j][0], norm(body))
    return entries


def main(path):
    raw = path.read_bytes()
    if hashlib.sha256(raw).hexdigest() != REFERENCE:
        raise ValueError("Different PDF. Review columns, edition and OCR corrections first.")
    with fitz.open(stream=raw, filetype="pdf") as doc:
        entries = extract(doc)
    ledger = Path(__file__).resolve().parent / "data" / "spell_mechanics_coverage.json"
    keys = [row["key"] for row in json.loads(ledger.read_text(encoding="utf8"))["spells"]]
    prior = {norm(k.split("|")[0]) for k in keys if k.endswith("|XPHB")}
    if len(entries) != 391 or len(prior) != len(keys) or prior - entries.keys():
        raise ValueError("Reconcile PDF boundaries and qualified ledger keys before reporting.")
    pending = entries.keys() - prior
    print("entries", len(entries), "prior", len(prior), "outside_ledger", len(pending))
    for label, pattern in CUES.items():
        print(label, sum(bool(re.search(pattern, entries[k][1])) for k in pending))


if __name__ == "__main__":
    main(Path(sys.argv[1]))
