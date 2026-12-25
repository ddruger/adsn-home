"""Find timestamped evidence in publisher-linked Spotify transcripts only."""
import json,re,hashlib,urllib.request,html,time
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
out=Path('answers/interviews/passages.json')
episodes=json.loads(out.with_name('episodes.json').read_text())['episodes']
cache=json.loads(out.read_text()) if out.exists() else {}
topics={
'Attribution and measurement':r'incremental\w*|attribution|holdout|conversion lift|return on ad spend|roas|media mix|last click|measur\w+',
'Creators and distribution':r'creators?|influencers?|subscribers?|distribution|audience|sponsorships?',
'Retail and commerce':r'retail media|commerce|shoppers?|checkout|retailers?|marketplaces?',
'AI and search':r'ai|agents?|llms?|chatgpt|search|generative|openai',
'Media economics':r'cpms?|margins?|revenue|monetiz\w+|ad load|pricing|ad supported|unit economics',
'Acquisition and growth':r'customer acquisition|cac|retention|lifetime value|churn|acquir\w+|performance marketing|customer[s]?',
'Market structure':r'auctions?|ad networks?|supply chain|publishers?|platforms?|exchanges?|programmatic|dsp[s]?',
'Building companies':r'founders?|startups?|business model|product market fit|entrepreneur\w*|investors?|fundraising',
'Creative and brand':r'creative|branding|brand awareness|brands?|storytelling|content',
'Streaming and video':r'connected tv|streaming|youtube|television|ctv|linear tv'}
patterns={k:re.compile(r'\b(?:'+p+r')\b',re.I) for k,p in topics.items()}
def extract(s):
    cues=[]
    for m in re.finditer(r'(?m)^(\d+):(\d+):(\d+)[.,]\d+ --> [^\n]+\n([\s\S]+?)(?=\n\s*\n|\Z)',s.replace('\r','')):
        h,mi,sec=map(int,m.groups()[:3])
        text=' '.join(re.sub('<[^>]*>','',html.unescape(m[4])).split())
        cues.append((3600*h+60*mi+sec,text))
    if len(cues)<5: raise ValueError('no timed captions')
    choices=[]
    for i,(stamp,line) in enumerate(cues):
        if stamp<45 or stamp>cues[-1][0]-35: continue
        if i and not re.search(r'[.!?]["”]?$',cues[i-1][1]): continue
        words=''
        for t,v in cues[i:i+18]:
            words=(words+' '+v).strip()
            if len(words)>580 or t-stamp>55:break
            if len(words)<160 or not re.search(r'[.!]["”]?$',v):continue
            if re.search(r'sponsor|promo code|\.com|subscribe|brought to you|thank you|thanks for|this episode|welcome back|sign up|ad break|check out|newsletter|fuck|shit|@\w+',words,re.I):break
            hits={k:len(p.findall(words)) for k,p in patterns.items()}
            topic=max(hits,key=hits.get)
            reason=re.findall(r'\b(?:because|instead|problem|means|reason|difference|if|unless|example|trade.off|but|cost|why|therefore|so that|compared)\b',words,re.I)
            if hits[topic] and reason:
                score=min(hits[topic],4)+min(sum(hits.values()),5)+min(len(reason),3)-words.lower().count('you know')-words.count('?')*2
                choices.append((score,stamp,topic,words))
            if len(words)>315:break
    picks=[]
    for score,t,topic,words in sorted(choices,reverse=True):
        if score<4 or any(abs(t-x['seconds'])<90 or topic==x['topic'] for x in picks):continue
        picks.append(dict(seconds=t,topic=topic,text=words))
        if len(picks)==4:break
    return sorted(picks,key=lambda x:x['seconds'])
def fetch(ep):
    url=ep['transcripts'][0]
    if not re.fullmatch(r'https://transcript-files\.spotifycdn\.com/[A-Za-z0-9_/-]+/transcript\.srt',url):return
    if cache.get(ep['id'],{}).get('source')==url:return
    for i in range(3):
        try:
            with urllib.request.urlopen(url,timeout=22) as r:
                evidence=extract(r.read(4000000).decode('utf-8-sig','replace'))
            cache[ep['id']]=dict(source=url,passages=evidence)
            return
        except Exception as ex:
            if i==2:print(ep['id'],str(ex)[:100])
            time.sleep(2+i)
with ThreadPoolExecutor(max_workers=4) as pool:
    list(pool.map(fetch,[x for x in episodes if x['transcripts']]))
print('parsed:',len(cache),'passages:',sum(len(x['passages']) for x in cache.values()))
out.write_text(json.dumps(cache,sort_keys=True,ensure_ascii=False,indent=2)+'\n')
