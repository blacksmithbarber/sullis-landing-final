"""Copy the story page from the sullis-story-landing project into this site as /story/.

The story project serves from its own root (/app.js, /assets/...), so its page is copied
here with every root path rewritten to /story/... . Its links to /venture/ and /studio/
already match this site; links to pages this site does not have go to the home sections.

Run again after changing the story:  python tools/sync_story.py
"""
import re, shutil
from pathlib import Path

SRC = Path(r"D:\Portfolio\GreenTech\Sullis\sullis-story-landing\dist")
DST = Path(__file__).resolve().parent.parent / "story"

# files the story page needs (the 14 MB assets/generated folder is home-page photography only)
ROOT_FILES = [p.name for p in SRC.glob("*.js")] + ["styles.css", "enhancements.css"]
EXTRA = ["components/foundation.css", "components/navigation.js",
         "assets/brain-fallback.png", "assets/brain-mesh.bin", "assets/brain-LICENSE.txt",
         "assets/favicon.svg", "assets/foundation-grain.svg", "assets/sullis-logo.svg"]

# links to story-project pages that this site does not have
LINKS = {"/": "/", "/method/": "/#route", "/pricing": "/#pricing", "/company/": "/#rules", "/story/": "/story/"}


def copy(rel):
    out = DST / rel
    out.parent.mkdir(parents=True, exist_ok=True)
    shutil.copy2(SRC / rel, out)


def main():
    for rel in ROOT_FILES + EXTRA:
        copy(rel)

    # CSS: root asset urls → /story/assets/...
    for css in ["styles.css", "enhancements.css", "components/foundation.css"]:
        p = DST / css
        p.write_text(re.sub(r"url\((['\"]?)/assets/", r"url(\1/story/assets/", p.read_text(encoding="utf-8")), encoding="utf-8")

    html = (SRC / "story" / "index.html").read_text(encoding="utf-8")
    # assets, styles and scripts → /story/...
    html = re.sub(r'(src|href)="/(assets/|styles\.css|enhancements\.css|app\.js|components/)', r'\1="/story/\2', html)
    # page links the landing does not have
    html = re.sub(r'href="(/[a-z]*/?)"', lambda m: f'href="{LINKS.get(m.group(1), m.group(1))}"', html)
    (DST / "index.html").write_text(html, encoding="utf-8")
    print(f"story synced to {DST}")


if __name__ == "__main__":
    main()
