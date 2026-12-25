"""Run from the repository root before publishing ADSN Answers."""
import json
from pathlib import Path
from html import unescape
import re
import xml.etree.ElementTree as ET

def read(path):
    return Path(path).read_text(encoding="utf8")

def schema(page):
    return json.loads(re.search(r'<script type="application/ld\+json">(.*?)</script>', page, re.S)[1])

def path(url):
    assert url.startswith('https://theadsn.com/answers/'), url
    return url.split('.com/')[1]

urls = {el.text for el in ET.parse('sitemap.xml').iterfind('.//{*}loc')}
guides = json.loads(read('answers/index.json'))['answers']
home = read('answers/index.html')
directory = read('llms.txt')
catalog = {g['url'] for g in guides}
assert len(guides) == len(catalog)
assert catalog <= {part['url'] for part in schema(home)['hasPart']}
assert catalog == {f'https://theadsn.com/{p.parent}/' for p in Path('answers').glob('*/index.html') if p.parent.name not in ('earnings','benchmarks','interviews')}
for g in guides:
    url = g['url']
    page = read(path(url)+'index.html')
    data = schema(page)
    assert url in urls and url in directory and '/'+path(url) in home, url
    assert f'rel="canonical" href="{url}"' in page and data['url'] == url, url
    assert not re.search('noindex|nosnippet', page, re.I)
    assert data['headline'] == g['question'] and g['question'] in unescape(page.split('<h1>')[1].split('</h1>')[0]), url
    assert data['abstract'] == g['answer'] and g['answer'] in unescape(page.split('id="answer">')[1].split('</p>')[0]), url
    assert data['datePublished'] == g['published'] and g['published'] in page.split('<body')[1]
    assert g['sources'] and all(s['url'] in data['citation'] and s['url'] in unescape(page.split('<body')[1]) for s in g['sources']), url
    assert g['json'] in page and json.loads(read(path(g['json']))) == dict(g, publisher='ADSN'), url
    for anchor in ('answer','analysis','sources'):
        assert page.count(f'id="{anchor}"') == 1 and g['citation'][anchor] == url+'#'+anchor, url
    if g.get('example'):
        assert g['example_type'] == 'hypothetical' and re.search('illustrative|hypothetical', page, re.I), url
obs = json.loads(read('answers/earnings/data.json'))['observations']
assert len({r['url'] for r in obs}) == len(obs)
companies = {}
for row in obs:
    url, anchor = row['url'].split('#')
    if url not in companies:
        companies[url] = read(path(url)+'index.html')
    page = companies[url]
    assert url in urls and row['source'].startswith('https://www.sec.gov/'), url
    assert page.count(f'id="{anchor}"') == 1 and row['source'] in page.split(f'id="{anchor}"')[1].split('</tr>')[0], row['url']
print(f"Verified {len(guides)} guides and {len(obs)} records across {len(companies)} companies.")

for folder in ['benchmarks','interviews']:
    catalog = json.loads(read('answers/'+folder+'/data.json'))
    for x in catalog.get('series',catalog.get('interviews')):
        if 'json' not in x: continue
        assert x['url'] in urls and x['url'] in directory
        html = read(path(x['url'])+'index.html')
        doc = json.loads(read(path(x['json'])))
        assert schema(html)['url'] == doc['url'] == x['url']
        assert doc['answer'] in unescape(html.split('<body')[1])
        assert all(url in unescape(html) for url in doc.get('sources',[])), x['url']
        for row in doc.get('observations',[]):
            assert row['answer'] in unescape(html) and row['url'].split('#')[1] in html
            assert row['start'] <= row['end']
print('Research citations verified.')
