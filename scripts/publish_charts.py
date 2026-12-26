"""Render approved batches into static pages. Run from the repository root."""
import json, re, sys
from html import escape
from pathlib import Path

manifest = Path("research/charts.json")
pages = [Path(p) for p in ("index.html","research/index.html","research/archive/index.html")]
start, end = "<!-- chart-feed -->", "<!-- /chart-feed -->"

def grid(cards, archive=False, home=False):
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
        if link.startswith("/answers/benchmarks/advertising-intensity/#annual-"):
            title += " · " + link.split("#annual-")[1][:4]
        # Use actual slot widths: mobile carousel, tablet two-column, desktop four-column.
        sizes = "(max-width: 520px) 82vw, (max-width: 850px) 47vw, (max-width: 1500px) 23vw, 340px"
        if archive:
            sizes = "(max-width: 520px) 92vw, (max-width: 850px) 47vw, (max-width: 1500px) 23vw, 340px"
        loading = "lazy" if home or archive or rows else "eager"
        priority = "auto" if not home and not archive and not rows else "low"
        rows.append(f'<figure><a class="chart-art" href="{escape(link)}"><img loading="{loading}" width="1080" height="1350" decoding="async" fetchpriority="{priority}" srcset="{stem}-400.webp 400w, {stem}-720.webp 720w" sizes="{sizes}" src="{stem}-400.webp" alt="{escape(alt)}"></a><figcaption><a href="{escape(link)}">{escape(title)} ↗</a></figcaption></figure>')
    return '<div class="chart-grid'+(' archive' if archive else '')+'">\n'+'\n'.join(rows)+'\n</div>'

def with_charts(html, route, batches):
    """Place each approved chart at its cited reporting period."""
    html = re.sub(r'<!-- data-charts -->.*?<!-- /data-charts -->', '', html, flags=re.S)
    groups = {}
    for batch in batches:
        for card in batch['cards']:
            path, _, anchor = card['source'].partition('#')
            if path == route:
                groups.setdefault(anchor, []).append(card)
    for anchor, cards in groups.items():
        grid(cards)  # same path and metadata validation as the feeds
        if anchor:
            match = re.search(r'<[^>]+\bid="'+re.escape(anchor)+r'"[^>]*>', html)
            if not match:
                raise ValueError('Missing chart anchor '+route+'#'+anchor)
            pos = match.end()
            if match[0].startswith('<section'):
                intro = re.match(r'\s*<h2.*?</h2>\s*(?:<p>.*?</p>)?',html[pos:],re.S)
                if intro: pos += intro.end()
            else:
                pos = match.start()
        else:
            pos = html.index('</h1>')+5
        block = '<!-- data-charts -->'
        if route.endswith('/advertising-intensity/') and anchor.startswith('annual-'):
            block += '<p class="annual-note"><strong>Full calendar year.</strong> We add a year once all 12 companies report both advertising expense and revenue for January through December. <a href="/answers/benchmarks/trailing-12-months/#ad-expense">See trailing 12-month rankings →</a></p>'
        block += '<div class="period-charts">'
        for c in cards:
            stem = c['src'].rsplit('.',1)[0]
            block += f'<img loading="lazy" decoding="async" width="1080" height="1350" src="{stem}-720.webp" srcset="{stem}-400.webp 400w, {stem}-720.webp 720w, {c["src"]} 1080w" sizes="(max-width: 540px) 90vw, {"360px" if len(cards)==1 else "238px"}" alt="{escape(c["alt"])}">'
        block += '</div><!-- /data-charts -->'
        html = html[:pos]+block+html[pos:]
    style = '<link rel="stylesheet" href="/assets/research-cards.css?v=3">'
    if groups and style not in html:
        html=html.replace('</head>',style+'</head>')
    return html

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
    result = {}
    for page, markup in zip(pages, [grid(cards[:4], home=True), grid(cards[:4]), grid(cards, True)]):
        html = page.read_text()
        if html.count(start)!=1 or html.count(end)!=1 or html.index(start)>html.index(end):
            raise ValueError(page)
        result[page] = html.split(start)[0]+start+'\n'+markup+'\n'+end+html.split(end)[1]
    for route in sorted({card['source'].split('#')[0] for card in cards}):
        if not route.endswith('/') or route in ('/research/', '/research/archive/'):
            raise ValueError('Use a specific research page: '+route)
        page = Path(route.lstrip('/'))/'index.html'
        result[page] = with_charts(page.read_text(),route,batches)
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
