"""shots-md.py - writes the two shot lists in docs/shots, each from the JSON next to it.

    python3 scripts/shots-md.py

first-version.json -> first-version.md, final-version.json -> final-version.md
"""
import json, os
folder = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "docs", "shots")
# name of the file, title, what the page links to for more, what every shot links to
LISTS = [
    ("first-version", "The first version", "What changed after it, round by round, is in [HISTORY.md](../HISTORY.md).",
     "[video](../../media/first-version/shots/{}.mp4)"),
    ("final-version", "The final version", "How each shot was directed, moment by moment, is in [DIRECTION.md](../DIRECTION.md).",
     "[code](../../remotion/src/shots/{}.tsx)"),
]
for name, title, more, link in LISTS:
    shots = json.load(open(f"{folder}/{name}.json", encoding="utf8"))
    out = [f"# {title}: {len(shots)} shots", "",
           "What the voice says in every shot, and what you see. The voice line is in the quote.", more, ""]
    for s in shots:
        n = s["shot"]
        out += [f"## {n} {s['title']}", "", f"{s['time']} · {link.format(n)}", "", f"> {s['vo'] or '(no voice)'}", "", s["idea"], ""]
        if s.get("note"): out += [f"**Good to know:** {s['note']}", ""]
    open(f"{folder}/{name}.md", "w", encoding="utf8").write("\n".join(out))
    print(f"docs/shots/{name}.md", len(shots), "shots")
