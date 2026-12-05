#!/usr/bin/env python3
"""Index the owner's Obsidian notes (wiki/, raw/, output/) so the Bitcoin Quantum app can search them.

Usage: python3 -I tools/vault_index.py <vault folder> <out.json>

The app already holds its own notes live (agents, findings, days), so only the notes it cannot see are indexed.
Note text is data: it is stored as plain text, shown escaped in the app, and never run or followed as instructions.
raw/ notes are marked unverified unless their frontmatter says otherwise.
"""
import json, os, re, subprocess, sys

DIRS = ("wiki", "raw", "output")
MAX_NOTES, MAX_TEXT = 400, 3000
LINK = re.compile(r"\[\[([^\]|\\#]+)")

def front(text):
    meta = {}
    if text.startswith("---\n"):
        end = text.find("\n---\n", 4)
        if end > 0:
            for line in text[4:end].splitlines():
                k, sep, v = line.partition(":")
                if sep and re.fullmatch(r"[A-Za-z_]+", k.strip()):
                    meta[k.strip()] = v.strip().strip('"')
            text = text[end + 5:]
    return meta, text

def updated(vault, rel):
    try:
        out = subprocess.run(["git", "-C", vault, "log", "-1", "--format=%cI", "--", rel], capture_output=True, text=True, timeout=20)
        return out.stdout.strip() or None
    except Exception:
        return None

def main(vault, out):
    notes = []
    for top in DIRS:
        base = os.path.join(vault, top)
        for root, dirs, files in os.walk(base):
            dirs[:] = [d for d in dirs if not d.startswith(".")]
            for name in sorted(files):
                if not name.endswith(".md") or name.startswith("."):
                    continue
                rel = os.path.relpath(os.path.join(root, name), vault).replace(os.sep, "/")
                raw = open(os.path.join(root, name), encoding="utf-8", errors="replace").read()
                meta, body = front(raw)
                title = next((l[2:].strip() for l in body.splitlines() if l.startswith("# ")), name[:-3])
                tags = [t.strip() for t in meta.get("tags", "").strip("[]").split(",") if t.strip()]
                status = meta.get("status") or ("unverified" if top == "raw" else "reference")
                notes.append({"p": rel[:-3], "title": title[:200], "kind": top, "tags": tags[:20], "status": status[:20],
                              "links": sorted(set(l.strip() for l in LINK.findall(body)))[:100],
                              "updated": updated(vault, rel), "text": body.strip()[:MAX_TEXT]})
    notes = notes[:MAX_NOTES]
    with open(out, "w", encoding="utf-8") as f:
        json.dump({"notes": notes, "n": len(notes)}, f, ensure_ascii=False)
    print(f"{len(notes)} notes indexed ({', '.join(f'{sum(n['kind'] == d for n in notes)} {d}' for d in DIRS)}), {os.path.getsize(out)} bytes")

if __name__ == "__main__":
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    main(os.path.abspath(sys.argv[1]), sys.argv[2])
