"""Archive public episode evidence, retaining episodes that roll off the feed."""
from pathlib import Path
import json, re, urllib.request, hashlib, html, time
from email.utils import parsedate_to_datetime
from datetime import timezone
from xml.etree import ElementTree as ET

feed='https://anchor.fm/s/100dbf884/podcast/rss'
out=Path('answers/interviews/episodes.json')
out.parent.mkdir(parents=True,exist_ok=True)
def clean(s):
    s=re.sub(r'<(?:br|/p|/div|/li)\b[^>]*>', '\n', html.unescape(s or ''),flags=re.I)
    s=re.sub('<[^>]+>', '',s)
    return '\n'.join(' '.join(line.split()) for line in s.splitlines() if line.strip())
def get():
    for i in range(3):
        try:
            req=urllib.request.Request(feed,headers={'User-Agent':'ADSN-Answers/1.0 (+https://theadsn.com/answers/)'})
            with urllib.request.urlopen(req,timeout=40) as r:
                items=ET.fromstring(r.read(18000000)).findall('./channel/item')
                if items: return items
        except Exception:
            if i==2: raise
        time.sleep(4)
    raise ValueError('Empty podcast feed')
rows={x['id']:x for x in json.loads(out.read_text())['episodes']} if out.exists() else {}
items=get()
for item in items:
    key=item.findtext('guid') or item.findtext('link')
    if not key: continue
    uid=hashlib.sha256(key.encode()).hexdigest()[:16]
    title=clean(item.findtext('title'))
    day=parsedate_to_datetime(item.findtext('pubDate')).astimezone(timezone.utc).date().isoformat()
    link=item.findtext('link') or feed
    if not link.startswith('https://'): link=feed
    notes=clean(item.findtext('description') or item.findtext('{*}summary'))
    notes=re.split(r'(?im)^(?:follow (?:us|james)|subscribe to our|connect with us|links:|socials:|linkedin:|twitter:|show links:)',notes)[0]
    notes='\n'.join(l for l in notes.splitlines() if not re.match(r'(?i)^(?:http|www\.|@|[-—_]{3}|please (?:like|subscribe)|(?:this |our )?(?:episode|show) is (?:sponsored|brought)|sponsored by|subscribe |sign up |check out |leave us )',l))
    tr=[x.get('url') for x in item.findall('{*}transcript') if x.get('url','').startswith('https://') and '?' not in x.get('url')]
    rows[uid]=dict(id=uid,title=title,date=day,source=link,notes=notes[:5000],transcripts=tr)
data=sorted(rows.values(),key=lambda x:(x['date'],x['id']),reverse=True)
print(len(items),'feed entries,',len(rows),'archived,',sum(bool(x['transcripts']) for x in data),'with transcript links')
out.write_text(json.dumps(dict(publisher='ADSN',feed=feed,episodes=data),ensure_ascii=False,indent=2)+'\n')
