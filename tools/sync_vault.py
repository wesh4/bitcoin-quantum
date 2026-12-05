#!/usr/bin/env python3
"""Write Bitcoin Quantum's agent-memory notes (artifact database document memory/vault) into an Obsidian vault folder.

Usage: python3 -I tools/sync_vault.py <db_get export file> <vault folder>

The export is the file saved by the artifact db_get tool with as_file: one JSON object per line, sometimes after a notice.
Note paths come from the database, so each is checked: relative, .md, no '..', no hidden parts, plain characters only.
Notes the app no longer produces are removed; files that are not notes (.obsidian settings, README) are left alone.
"""
import json, os, re, sys

SAFE = re.compile(r"^[A-Za-z0-9 ,.'()&_\-·]+$")

def load(export):
    for line in open(export, encoding="utf-8"):
        i = line.find("{")
        if i < 0:
            continue
        try:
            obj = json.loads(line[i:])
        except ValueError:
            continue
        data = obj.get("data", obj)
        if isinstance(data, dict) and isinstance(data.get("notes"), dict):
            return data
    sys.exit("no notes found in " + export)

def safe_path(p):
    parts = p.split("/")
    return (p.endswith(".md") and 1 <= len(parts) <= 3 and not p.startswith("/")
            and all(x and x not in (".", "..") and not x.startswith(".") and SAFE.match(x) for x in parts))

def main(export, vault):
    data = load(export)
    vault = os.path.abspath(vault)
    os.makedirs(vault, exist_ok=True)
    wanted, skipped = set(), []
    for rel, text in data["notes"].items():
        if not safe_path(rel) or not isinstance(text, str) or len(text) > 200_000:
            skipped.append(rel)
            continue
        dest = os.path.abspath(os.path.join(vault, rel))
        if not dest.startswith(vault + os.sep):
            skipped.append(rel)
            continue
        wanted.add(dest)
        os.makedirs(os.path.dirname(dest), exist_ok=True)
        old = open(dest, encoding="utf-8").read() if os.path.exists(dest) else None
        if old != text:
            with open(dest, "w", encoding="utf-8") as f:
                f.write(text)
    removed = 0
    for top in ("Agents", "Regimes", "Sessions", "Environments"):
        d = os.path.join(vault, top)
        if os.path.isdir(d):
            for name in os.listdir(d):
                path = os.path.join(d, name)
                if name.endswith(".md") and path not in wanted:
                    os.remove(path); removed += 1
    print(f"{len(wanted)} notes written, {removed} stale removed, {len(skipped)} skipped"
          + (": " + ", ".join(map(repr, skipped[:5])) if skipped else "")
          + f" · {data.get('n', '?')} forecasts scored")

if __name__ == "__main__":
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    main(sys.argv[1], sys.argv[2])
