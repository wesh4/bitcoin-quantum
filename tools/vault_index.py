#!/usr/bin/env python3
"""Index the owner's Obsidian notes (wiki/, raw/, output/) so the Bitcoin Quantum app can search them.

Usage: python3 -I tools/vault_index.py <vault folder> <out.json>

The app already holds its own notes live (agents, findings, days), so only the notes it cannot see are indexed.
Note text is data: it is stored as plain text, shown escaped in the app, and never run or followed as instructions.
raw/ notes are marked unverified unless their frontmatter says otherwise.
If the Smart Connections plugin's index (.smart-env/) is in the vault, its semantic neighbours are included ("sc").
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

def smart_connections(vault, k=5, floor=0.5, cap=800):
    """Semantic neighbours from the Obsidian Smart Connections plugin's own index, if it is in the vault.

    Smart Connections keeps note embeddings in .smart-env/ (one .ajson append-log per file: lines of
    "smart_sources:<path>": {..., "embeddings": {<model>: {"vec": [...]}}},). Nothing is re-embedded here: its vectors
    are read and the closest notes by cosine similarity are kept, so the app retrieves the same neighbours Connections shows.
    Returns ({note path without .md: [[neighbour, score], ...]}, model name) or ({}, None) when the index is not there."""
    roots = [os.path.join(vault, d) for d in (".smart-env", ".smart-connections")]
    roots += [os.path.join(os.path.dirname(vault), ".smart-env")]
    root = next((r for r in roots if os.path.isdir(r)), None)
    if not root:
        return {}, None
    src, model = {}, None
    for base, dirs, files in os.walk(root):
        for name in sorted(files):
            if not name.endswith(".ajson"):
                continue
            for line in open(os.path.join(base, name), encoding="utf-8", errors="replace"):
                line = line.strip().rstrip(",")
                if not line.startswith('"smart_sources:'):
                    continue
                try:
                    key, val = next(iter(json.loads("{" + line + "}").items()))
                except (ValueError, StopIteration):
                    continue
                path = key[len("smart_sources:"):]
                if val is None:                       # a deleted note
                    src.pop(path, None)
                    continue
                emb = (val or {}).get("embeddings") or {}
                for m, e in emb.items():
                    vec = (e or {}).get("vec")
                    if isinstance(vec, list) and vec and all(isinstance(x, (int, float)) for x in vec):
                        src[val.get("path") or path] = vec
                        model = model or m
                        break
    items = []
    for path, vec in src.items():
        p = path[6:] if path.startswith("brain/") else path
        if not p.endswith(".md") or any(x.startswith(".") for x in p.split("/")):
            continue
        n = sum(x * x for x in vec) ** 0.5 or 1.0
        items.append((p[:-3], [x / n for x in vec]))
    items = items[:cap]
    out = {}
    for i, (p, a) in enumerate(items):
        sims = []
        for j, (q, b) in enumerate(items):
            if i != j and len(a) == len(b):
                d = sum(x * y for x, y in zip(a, b))
                if d >= floor:
                    sims.append([q, round(d, 3)])
        sims.sort(key=lambda x: -x[1])
        if sims:
            out[p] = sims[:k]
    return out, model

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
    sc, model = smart_connections(vault)
    with open(out, "w", encoding="utf-8") as f:
        json.dump({"notes": notes, "n": len(notes), "sc": sc, "scModel": model}, f, ensure_ascii=False)
    print(f"{len(notes)} notes indexed ({', '.join(f'{sum(n['kind'] == d for n in notes)} {d}' for d in DIRS)}), {os.path.getsize(out)} bytes"
          + (f"; Smart Connections: {len(sc)} notes with neighbours ({model})" if model else "; Smart Connections index not found"))

if __name__ == "__main__":
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    main(os.path.abspath(sys.argv[1]), sys.argv[2])
