"""Render approved batches into static pages. Run from the repository root."""
import json, re, sys
from html import escape
from pathlib import Path

manifest = Path("research/charts.json")
pages = [Path(p) for p in ("index.html","research/index.html","research/archive/index.html")]
start, end = "<!-- chart-feed -->", "<!-- /chart-feed -->"

def grid(cards, archive=False):
    rows = []
    for card in cards:
        src, title, alt, link = [card[k] for k in ("src","title","alt","source")]
        if not re.fullmatch(r"/research/(?:graphics/)?[a-z0-9-]+\.(?:jpg|png|webp)", src):
            raise ValueError(src)
        if not re.fullmatch(r"/(?:answers|research)/[a-zA-Z0-9_./#-]+", link) or ".." in link:
            raise ValueError(link)
        if not title.strip() or not alt.strip():
            raise ValueError("Missing caption")
        stem = src.rsplit(".", 1)[0]
        rows.append(f'<figure><a class="chart-art" href="{escape(link)}"><img loading="{"lazy" if archive else "eager"}" width="1080" height="1350" decoding="async" fetchpriority="{"high" if not rows and not archive else "auto"}" srcset="{stem}-400.webp 1x, {stem}-720.webp 2x" src="{stem}-400.webp" alt="{escape(alt)}"></a><figcaption><a href="{escape(link)}">{escape(title)} ↗</a><a class="chart-original" href="{src}" aria-label="Full-size image for {escape(title)}">Full-size image</a></figcaption></figure>')
    return '<div class="chart-grid'+(' archive' if archive else '')+'">\n'+'\n'.join(rows)+'\n</div>'

def render(batches):
    ids, paths, cards = set(), set(), []
    for batch in batches:
        key = batch["id"]
        if not re.fullmatch("[a-z0-9-]{1,96}", key) or key in ids or not batch["cards"]:
            raise ValueError("Invalid or duplicate batch")
        ids.add(key)
        for card in batch["cards"]:
            if card["src"] in paths:
                raise ValueError("Never overwrite an archived chart")
            paths.add(card["src"])
            cards.append(card)
    if not cards:
        raise ValueError("Empty feed")
    featured = grid(cards[:4])
    result = {}
    for page, markup in zip(pages, [featured, featured, grid(cards, True)]):
        html = page.read_text()
        if html.count(start)!=1 or html.count(end)!=1 or html.index(start)>html.index(end):
            raise ValueError(page)
        result[page] = html.split(start)[0]+start+'\n'+markup+'\n'+end+html.split(end)[1]
    return result

if __name__ == "__main__":
    batches = json.loads(manifest.read_text())
    if len(sys.argv)>1:
        batch = json.loads(Path(sys.argv[1]).read_text())
        prior = next((b for b in batches if b["id"]==batch["id"]), None)
        if prior and prior!=batch:
            raise ValueError("Batch ID conflict")
        if not prior:
            batches.insert(0,batch)
    outputs = render(batches)
    for path, text in outputs.items():
        path.write_text(text)
    manifest.write_text(json.dumps(batches,indent=2,ensure_ascii=False)+'\n')
