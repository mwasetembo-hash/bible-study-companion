"""Builds expo/assets/bible/APOC/NN.json from the published public-domain sources.
Usage: python3 build-apocrypha.py <dir holding web/ (eng-web_usfm.zip unpacked) and enoch.txt (Gutenberg #77935)>
Wording is never changed: only markup, footnotes and headings are removed. Every unusual step is logged."""
import json, os, re, sys

SRC = sys.argv[1]
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "assets", "bible", "APOC")
WEB = "World English Bible"

def usfm(path):
    t = open(path, encoding="utf8").read()
    t = re.sub(r"\\f .*?\\f\*", "", t, flags=re.S)
    t = re.sub(r"\\x .*?\\x\*", "", t, flags=re.S)
    t = re.sub(r"\\\+?w ([^|\\]*)\|[^\\]*\\\+?w\*", r"\1", t)
    chapters, c, v = {}, None, None
    for line in t.split("\n"):
        m = re.match(r"\\c (\d+)", line)
        if m:
            c, v = int(m.group(1)), None
            chapters[c] = {}
            continue
        if c is None or re.match(r"\\(s\d?|ms\d?|mr|r|d|sp|cl|cp|qa|mt\d?|h|toc\d|id|ide|rem|b|is\d?|ip)\b", line):
            continue
        line = re.sub(r"^\\(p|m|q\d?|pi\d?|li\d?|nb|pc|qr|qc|qm\d?|mi|pmo|pm|pmc)\b ?", "", line)
        parts = re.split(r"\\v (\d+) ?", line)
        if v is not None and parts[0].strip():
            chapters[c][v] += " " + parts[0]
        for i in range(1, len(parts), 2):
            v = int(parts[i])
            chapters[c][v] = chapters[c].get(v, "") + " " + parts[i + 1]
    out = []
    for c in sorted(chapters):
        out.append([{"verse": v, "text": re.sub(r"\s+", " ", re.sub(r"\\\+?[a-z0-9]+\*?", "", chapters[c][v])).strip()} for v in sorted(chapters[c])])
    return out

def roman(s):
    val = {"I": 1, "V": 5, "X": 10, "L": 50, "C": 100}
    return sum(-val[ch] if i + 1 < len(s) and val[s[i + 1]] > val[ch] else val[ch] for i, ch in enumerate(s))

VM = re.compile(r"(?:(?<=^)|(?<=\s))\[?(\d{1,3})(?: ?_([a-z])\._|\^([a-z])\.?|\.)(?=\s|$)")

def enoch(path):
    lines = open(path, encoding="utf8").read().split("\n")
    start = max(i for i, l in enumerate(lines) if l.strip() == "THE BOOK OF ENOCH")
    end = next(i for i, l in enumerate(lines) if l.startswith("PRINTED IN GREAT BRITAIN"))
    paras, cur = [], []
    for l in lines[start + 1 : end] + [""]:
        if l.strip() == "":
            if cur:
                paras.append(cur)
            cur = []
        else:
            cur.append(l)
    ch, C, V, maxC, col, colstart, log = {}, 0, 0, 0, None, 0, []
    for p in paras:
        ind = len(p[0]) - len(p[0].lstrip())
        txt = " ".join(x.strip() for x in p)
        if txt in ("E", "G^g"):
            if txt == "E":
                colstart = V
            else:
                V = colstart
            col = txt
            continue
        if col and ind < 5:
            col = None
        if txt.endswith("—EDD.]") or not re.search(r"[a-z]", txt):
            log.append(("skip", txt)); continue
        if txt.startswith("_") and txt.rstrip(".").endswith("_") and not VM.search(txt):
            log.append(("skip", txt)); continue
        hm = re.match(r"^([IVXLC]+)([-.,\sIVXLC\d]*?)\s*[_=]", txt)
        if hm:
            n = roman(hm.group(1))
            vm = re.match(r"^\.\s*(\d+)-", hm.group(2))
            if vm:
                C, V, maxC = n, int(vm.group(1)) - 1, max(maxC, n)
            elif maxC < n <= maxC + 2:
                C, V, maxC = n, 0, n
            log.append(("head", txt)); continue
        implicit = False
        cm = re.match(r"^(\[?)([IVXLC]+)\. (?=\S)", txt)
        if cm:
            n = roman(cm.group(2))
            if maxC < n <= maxC + 2 or n == 91 or n == C:
                C, V, colstart, maxC = n, 0, 0, max(maxC, n)
                txt = cm.group(1) + txt[cm.end():]
                implicit = not re.match(r"^\[?\d", txt)
            else:
                log.append(("roman ignored", C, txt[:50]))
        if C == 60 and txt.startswith("5. When the punishment"):
            txt = "2" + txt  # the source prints "5." for verse 25, which Charles places after verse 6
            log.append(("renumbered 60:25",))
        if implicit:
            V = 1
        pos, pieces, pre, curV = 0, [], "", V
        for m in VM.finditer(txt):
            n, letter = int(m.group(1)), m.group(2) or m.group(3)
            have = n in ch.get(C, {}) or any(pv == n for pv, _ in pieces) or n == curV
            if letter:
                ok = have or curV < n <= curV + 4
            elif n == curV + 1:
                ok = True
            elif have:
                ok = bool(col) and n >= colstart
            elif m.start() == 0:
                ok = True
            else:
                ok = curV < n <= curV + 4 or curV - 4 <= n < curV
            if not ok:
                log.append(("not a verse number", C, curV, n, txt[max(0, m.start() - 30) : m.start() + 30])); continue
            if n != curV + 1:
                log.append(("verse order", C, curV, n))
            pieces.append((curV, pre + txt[pos : m.start()]))
            curV = n
            pre = "[" if m.group(0).startswith("[") and not letter else ""
            pos = m.start() if letter else m.end()
        pieces.append((curV, pre + txt[pos:]))
        for v, t in pieces:
            if t.strip() and t.strip() != "[":
                ch.setdefault(C, {}).setdefault(v, []).append((col, t.strip()))
            elif t.strip() == "[":
                pre_open = True
        V = curV
    def clean(t):
        t = re.sub(r"(\d+) ?_([a-z])\._", r"\1\2.", t)
        t = re.sub(r"(?<![\w.])_([a-z])\._", r"\1.", t)
        t = re.sub(r"(\d+)\^([a-z])", r"\1\2", t)
        t = re.sub(r"[⌜⌝〚〛‹›]", "", t)
        t = re.sub(r"=([^=]+)=", r"\1", t)
        t = re.sub(r"_([^_]+)_", r"\1", t)
        t = re.sub(r"\s+", " ", t)
        t = re.sub(r" ([,.;:?!])", r"\1", t)
        return t.replace("[ ", "[").strip()
    out = []
    for c in range(1, 109):
        vs = []
        for v in sorted(ch.get(c, {})):
            parts, last = [], "x"
            for colname, t in ch[c][v]:
                if colname != last and colname:
                    parts.append({"E": "E:", "G^g": "Gg:"}[colname])
                last = colname
                parts.append(t)
            vs.append({"verse": v, "text": clean(" ".join(parts))})
        out.append(vs)
    return out, log

BOOKS = [
    (101, "TOB", "Tobit", "41-TOB"), (102, "JDT", "Judith", "42-JDT"), (103, "ESG", "Esther (Greek)", "43-ESG"),
    (104, "WIS", "Wisdom of Solomon", "45-WIS"), (105, "SIR", "Sirach", "46-SIR"), (106, "BAR", "Baruch", "47-BAR"),
    (107, "1MA", "1 Maccabees", "52-1MA"), (108, "2MA", "2 Maccabees", "53-2MA"), (109, "1ES", "1 Esdras", "54-1ES"),
    (110, "MAN", "Prayer of Manasseh", "55-MAN"), (111, "PS2", "Psalm 151", "56-PS2"), (112, "3MA", "3 Maccabees", "57-3MA"),
    (113, "2ES", "2 Esdras", "58-2ES"), (114, "4MA", "4 Maccabees", "59-4MA"), (115, "DAG", "Daniel (Greek)", "66-DAG"),
]
os.makedirs(OUT, exist_ok=True)
index = []
def write(number, code, name, source, chapters):
    meta = {"number": number, "code": code, "name": name, "testament": "Other ancient books", "chapterCount": len(chapters),
            "verseCounts": [max(v["verse"] for v in c) for c in chapters]}
    index.append({**meta, "source": source})
    json.dump({**meta, "version": "APOC", "source": source, "chapters": chapters}, open(os.path.join(OUT, f"{number}.json"), "w"), ensure_ascii=False, separators=(",", ":"))
    print(number, name, len(chapters), "chapters", sum(len(c) for c in chapters), "verses")
for number, code, name, f in BOOKS:
    write(number, code, name, WEB, usfm(os.path.join(SRC, "web", f + "eng-web.usfm")))
chapters, log = enoch(os.path.join(SRC, "enoch.txt"))
write(116, "ENO", "1 Enoch", "R. H. Charles, 1917", chapters)
json.dump(index, open(os.path.join(OUT, "index.json"), "w"), ensure_ascii=False, separators=(",", ":"))
for entry in log:
    if entry[0] not in ("skip", "head"):
        print("  enoch:", entry)
