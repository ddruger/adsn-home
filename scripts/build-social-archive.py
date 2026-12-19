"""Build a static, no-JavaScript social archive from explicitly public records."""
from pathlib import Path
from html import escape
from urllib.parse import urlparse
import json
import re
import shutil
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
BASE = 'https://theadsn.com'
OUT = ROOT / 'posts'

def page(title, body, canonical, schema=None):
    data = json.dumps(schema, ensure_ascii=False).replace('<', '\\u003c') if schema else '{}'
    return f'''<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>{escape(title)} | ADSN</title><link rel="canonical" href="{escape(canonical, quote=True)}">
<meta name="description" content="ADSN social posts. Where monetization meets marketing.">
<link rel="alternate" type="application/rss+xml" title="ADSN social archive" href="/posts/feed.xml">
<link rel="alternate" type="application/json" title="ADSN social archive data" href="/posts/index.json">
<script type="application/ld+json">{data}</script>
<style>body{{background:#f5f5f2;color:#18202c;font:18px/1.65 system-ui,sans-serif;margin:0}}main,header,footer{{max-width:760px;margin:auto;padding:24px}}header{{border-bottom:2px solid #182d70}}header>a{{color:#c90912;font-size:40px;font-weight:900;font-style:italic;text-decoration:none}}h1{{font-size:clamp(30px,6vw,48px);line-height:1.1;letter-spacing:-.04em}}a{{color:#182d70;overflow-wrap:anywhere}}.caption{{white-space:pre-wrap;overflow-wrap:anywhere}}img{{max-width:100%;height:auto;border-radius:8px}}li{{margin:20px 0}}.note,footer{{font-size:14px;color:#555}}nav{{display:flex;gap:20px;flex-wrap:wrap}}:focus-visible{{outline:3px solid #c90912;outline-offset:4px}}</style></head>
<body><header><a href="/">ADSN</a><p>Where monetization meets marketing.</p><nav><a href="/posts/">Social archive</a><a href="/daily/">Daily</a><a href="/IRL/">IRL</a></nav></header><main>{body}</main><footer>ADSN · <a href="/posts/index.json">JSON</a> · <a href="/posts/feed.xml">RSS</a></footer></body></html>'''

def build():
    records = json.loads((ROOT / 'content/social-posts.json').read_text())['posts']
    posts = [p for p in records if p.get('status') == 'published']
    seen = set()
    for p in posts:
        if not re.fullmatch(r'(?:linkedin|x)-[0-9]+', p['id']) or p['id'] in seen:
            raise ValueError('Invalid or duplicate post ID')
        seen.add(p['id'])
        host = urlparse(p['source_url'])
        if host.scheme != 'https' or host.hostname not in {'www.linkedin.com', 'linkedin.com', 'x.com', 'www.x.com', 'twitter.com', 'www.twitter.com'}:
            raise ValueError('Invalid source URL')
        if not p.get('text') or not p.get('title'):
            raise ValueError('A public record needs text and a title')
        if p.get('image_url') and not p['image_url'].startswith(BASE + '/'):
            raise ValueError('Only owned media is supported')
    # Remove only previously generated post directories, never unrelated files.
    manifest = OUT / '.generated.json'
    if manifest.exists():
        for old in json.loads(manifest.read_text()):
            if re.fullmatch(r'(?:linkedin|x)-[0-9]+', old) and old not in seen:
                shutil.rmtree(OUT / old, ignore_errors=True)
    OUT.mkdir(exist_ok=True)
    catalog = []
    rss = ET.Element('rss', version='2.0')
    channel = ET.SubElement(rss, 'channel')
    for key, value in {'title':'ADSN social archive','link':BASE+'/posts/','description':'Archived public ADSN posts. Where monetization meets marketing.'}.items():
        ET.SubElement(channel, key).text = value
    for p in posts:
        url = f"{BASE}/posts/{p['id']}/"
        folder = OUT / p['id']; folder.mkdir(exist_ok=True)
        schema = {'@context':'https://schema.org','@type':'SocialMediaPosting','headline':p['title'],'articleBody':p['text'],'url':url,'sameAs':p['source_url'],'author':{'@type':'Organization' if p['author']=='ADSN' else 'Person','name':p['author']}}
        if p.get('published_at'): schema['datePublished'] = p['published_at']
        if p.get('image_url'): schema['image'] = p['image_url']
        body = f"<article><p>{escape(p['platform'])} · {escape(p['author'])}</p><h1>{escape(p['title'])}</h1>"
        if p.get('published_at'): body += f"<p><time datetime=\"{escape(p['published_at'],quote=True)}\">{escape(p['published_at'])}</time></p>"
        body += f"<p><a href=\"{escape(p['source_url'],quote=True)}\">View original on {escape(p['platform'])}</a> · <a href=\"./index.md\">Read as Markdown</a></p>"
        if p.get('image_url'): body += f"<img src=\"{escape(p['image_url'],quote=True)}\" alt=\"{escape(p.get('image_alt') or p['title'],quote=True)}\" loading=\"lazy\">"
        body += f"<h2>Archived caption</h2><div class=\"caption\">{escape(p['text'])}</div>"
        if p.get('image_transcription'): body += f"<h2>Text in image</h2><div class=\"caption\">{escape(p['image_transcription'])}</div>"
        body += f"<p class=\"note\">{escape(p['provenance'])}"
        if not p.get('published_at'): body += ' Original publication date is not available in this archive.'
        body += '</p></article>'
        (folder/'index.html').write_text(page(p['title'],body,url,schema))
        (folder/'index.md').write_text(f"# {p['title']}\n\nAuthor: {p['author']}\nSource: {p['source_url']}\nArchive: {url}\n\n{p['text']}\n\nProvenance: {p['provenance']}\n")
        catalog.append({**p,'archive_url':url,'markdown_url':url+'index.md'})
        item=ET.SubElement(channel,'item')
        for key,value in {'title':p['title'],'link':url,'guid':url,'description':p['text']}.items(): ET.SubElement(item,key).text=value
    links=''.join(f'<li><a href="/posts/{p["id"]}/">{escape(p["title"])}</a><br>{escape(p["platform"])}</li>' for p in posts)
    body=f'<h1>The ADSN social archive</h1><p>Posts, announcements, and occasionally questionable artwork.</p><p class="note">This collection starts with {len(posts)} posts recovered from our published archive. It is not a complete LinkedIn or X history.</p><ul>{links}</ul>'
    (OUT/'index.html').write_text(page('Social archive',body,BASE+'/posts/'))
    (OUT/'index.json').write_text(json.dumps({'version':1,'complete_history':False,'posts':catalog},ensure_ascii=False,indent=2)+'\n')
    (OUT/'feed.xml').write_bytes(ET.tostring(rss,encoding='utf-8',xml_declaration=True))
    manifest.write_text(json.dumps(sorted(seen))+'\n')
    urls=[BASE+x for x in ['/','/daily/','/IRL/','/unwrapped/','/ventures/','/posts/']]+[p['archive_url'] for p in catalog]
    sitemap=ET.Element('urlset',xmlns='http://www.sitemaps.org/schemas/sitemap/0.9')
    for url in urls: ET.SubElement(ET.SubElement(sitemap,'url'),'loc').text=url
    (ROOT/'sitemap.xml').write_bytes(ET.tostring(sitemap,encoding='utf-8',xml_declaration=True))
    print(f'Built {len(posts)} public post pages; sitemap has {len(urls)} URLs.')

if __name__ == '__main__': build()
