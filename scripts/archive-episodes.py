"""Archive public episode evidence, retaining episodes that roll off the feed."""
from pathlib import Path
import json, re, urllib.request, hashlib, html, time
from email.utils import parsedate_to_datetime
from datetime import timezone
from urllib.parse import urlparse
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
def episode_art(item, old):
    # Only use HTTPS artwork explicitly supplied by the official ADSN podcast RSS.
    for tag in item.findall('{*}image') + item.findall('{*}thumbnail'):
        url=tag.get('href') or tag.get('url') or tag.findtext('url') or ''
        try:
            p=urlparse(url)
            host=(p.hostname or '').lower()
            if p.scheme=='https' and not p.username and not p.password and len(url)<2048 and (host.endswith('.cloudfront.net') or host.endswith('.spotifycdn.com') or host=='i.scdn.co' or host.endswith('.spotify.com') or host.endswith('.anchor.fm') or host=='anchor.fm'):
                return url
        except ValueError:
            pass
    return old.get('image')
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
    old=rows.get(uid,{})
    video=old.get("video")
    image=episode_art(item,old)
    rows[uid]=dict(id=uid,title=title,date=day,source=link,notes=notes[:5000],transcripts=tr)
    if video: rows[uid]['video']=video
    if image: rows[uid]['image']=image
# Keep full-length YouTube releases in the review queue even if the podcast feed lags.
# Do not infer that every new video is an interview.
from difflib import SequenceMatcher
from datetime import date
latest=json.loads(Path('latest.json').read_text())
videos={v['id']:v for v in latest['videos']+list(latest['shows'].values()) if v and v.get('id')}
try:
    req=urllib.request.Request('https://www.youtube.com/feeds/videos.xml?channel_id=UCzjdJt8Z0W657e_afeyxAxQ',headers={'User-Agent':'ADSN-Answers/1.0'})
    with urllib.request.urlopen(req,timeout=20) as res:
        for entry in ET.fromstring(res.read(4000000)).findall('{*}entry'):
            vid=entry.findtext('{*}videoId','')
            if not re.fullmatch(r'[\w-]{11}',vid) or not any('watch?v='+vid in tag.get('href','') for tag in entry.findall('{*}link')):continue
            videos[vid]=dict(id=vid,title=entry.findtext('{*}title',''),published=entry.findtext('{*}published',''),notes=clean(entry.findtext('{*}group/{*}description',''))[:2500])
except Exception as err:
    print('Using latest.json for YouTube coverage:',str(err)[:100])
def norm(s):return re.sub(r'[^a-z0-9]+','',s.lower())
for vid,v in videos.items():
    if not re.fullmatch(r'[\w-]{11}',vid) or not v.get('title') or not v.get('published'): continue
    uid=hashlib.sha256(('youtube:'+vid).encode()).hexdigest()[:16]
    day=v['published'][:10]
    url='https://www.youtube.com/watch?v='+vid
    matches=[x for x in rows.values() if x.get('platform')!='youtube' and abs((date.fromisoformat(day)-date.fromisoformat(x['date'])).days)<=10 and SequenceMatcher(None,norm(x['title']),norm(v['title'])).ratio()>=.92]
    if len(matches)==1 and uid not in rows:
        matches[0]['video']=url
        continue
    rows[uid]=dict(id=uid,title=v['title'],date=day,source=url,notes=v.get('notes') or rows.get(uid,{}).get('notes',''),transcripts=[],platform='youtube')
data=sorted(rows.values(),key=lambda x:(x['date'],x['id']),reverse=True)
print(len(items),'feed entries,',len(rows),'archived,',sum(bool(x['transcripts']) for x in data),'with transcript links,',sum(bool(x.get('image')) for x in data),'with official feed artwork')
out.write_text(json.dumps(dict(publisher='ADSN',feed=feed,episodes=data),ensure_ascii=False,indent=2)+'\n')
