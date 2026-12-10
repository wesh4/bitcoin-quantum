#!/usr/bin/env python3
"""Index the owner's Obsidian notes (wiki/, raw/, output/) and the Autopilot's Research/ notes so the Bitcoin Quantum app can search them.

Usage: python3 -I tools/vault_index.py <vault folder> <out.json>
       python3 -I tools/vault_index.py --save-sc <vault folder>   (saves Smart Connections neighbours to smart-connections.json)

The app already holds its own notes live (agents, findings, days), so only the notes it cannot see are indexed.
Note text is data: it is stored as plain text, shown escaped in the app, and never run or followed as instructions.
raw/ notes are marked unverified unless their frontmatter says otherwise.
If the Smart Connections plugin's index (.smart-env/) is in the vault, its semantic neighbours are included ("sc").
"""
import json, os, re, struct, subprocess, sys

DIRS = ("wiki", "raw", "output", "Research")   # Research/: the Autopilot's notes (Days/ logs and .data/ are skipped)
MAX_NOTES, MAX_TEXT = 400, 3000
SC_FILE = "smart-connections.json"   # saved neighbours, written with --save-sc on the computer that has .smart-env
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
        # .smart-env stays on the owner's computer (not in git); a saved copy of its neighbours is committed instead
        try:
            saved = json.load(open(os.path.join(vault, SC_FILE), encoding="utf-8"))
            if isinstance(saved.get("sc"), dict) and isinstance(saved.get("model"), str):
                return saved["sc"], saved["model"]
        except (OSError, ValueError, AttributeError):
            pass
        return {}, None
    src, model = {}, None
    dims, bin_model = 0, None   # from embedding_models.ajson, used for the binary vector files
    try:
        for line in open(os.path.join(root, "embedding_models", "embedding_models.ajson"), encoding="utf-8"):
            line = line.strip().rstrip(",")
            if line.startswith('"embedding_models:'):
                m = next(iter(json.loads("{" + line + "}").values())) or {}
                if isinstance(m.get("dims"), int):
                    dims, bin_model = m["dims"], m.get("model_key")
    except (OSError, ValueError, StopIteration):
        pass
    cache = {}
    def binary_vec(base, name, i, n):
        if not (n and isinstance(i, int) and i >= 0 and isinstance(name, str) and re.fullmatch(r"[A-Za-z0-9_]+", name)):
            return None
        if name not in cache:
            try:
                cache[name] = open(os.path.join(base, name), "rb").read()
            except OSError:
                cache[name] = b""
        raw = cache[name]
        if (i + 1) * 4 * n > len(raw):
            return None
        return list(struct.unpack_from("<%df" % n, raw, i * 4 * n))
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
                # newer Smart Connections: vectors live in a binary file next to the .ajson (float32 rows, row = file_i)
                for e in (((val or {}).get("embedding") or {}).get("default") or {}).values():
                    vec = binary_vec(base, (e or {}).get("file"), (e or {}).get("file_i"), dims)
                    if vec:
                        src[val.get("path") or path] = vec
                        model = model or bin_model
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
            dirs[:] = [d for d in dirs if not d.startswith(".") and not (top == "Research" and d == "Days")]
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
    if len(sys.argv) == 3 and sys.argv[1] == "--save-sc":     # refresh the saved copy from .smart-env
        sc, model = smart_connections(sys.argv[2])
        if not model:
            sys.exit("no Smart Connections index found")
        json.dump({"sc": sc, "model": model}, open(os.path.join(sys.argv[2], SC_FILE), "w", encoding="utf-8"), ensure_ascii=False, indent=0)
        sys.exit(f"saved {len(sc)} notes' neighbours ({model}) to {SC_FILE}")
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    main(os.path.abspath(sys.argv[1]), sys.argv[2])
