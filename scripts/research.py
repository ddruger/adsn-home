"""Build ADSN original research from archived public evidence. No network access."""
import trailing
import json, re, statistics, math
from pathlib import Path
from html import escape as e
from datetime import date
from publish_charts import with_charts, manifest
from xml.etree import ElementTree as ET

root=Path('answers')
base='https://theadsn.com/answers/'
home=(root/'index.html').read_text()
header=home[home.index('<body'):home.index('</header>')+9]
footer=home[home.index('<footer>'):]
def read(p): return json.loads(Path(p).read_text())
def dump(x): return json.dumps(x,ensure_ascii=False,indent=2,allow_nan=False)+'\n'
def link(url,label):
    assert url.startswith(('https://','/','#'))
    return f'<a href="{e(url)}">{e(label)}</a>'
share_images=read('social/preview-index.json')
pages=[]
def publish(path,title,desc,body,data,kind='Dataset'):
    folder=root/path
    folder.mkdir(exist_ok=True,parents=True)
    url=base+path+'/'
    pages.append(url)
    img='https://theadsn.com'+share_images.get('/answers/'+path+'/', '/social/research.jpg')
    schema={'@context':'https://schema.org','@type':kind,'name':title,'url':url,'description':desc,'publisher':{'@type':'Organization','name':'ADSN','url':'https://theadsn.com/'},'image':img}
    if kind=='Dataset':
        schema.update(distribution={'@type':'DataDownload','encodingFormat':'application/json','contentUrl':url+'data.json'},citation='https://theadsn.com/answers/earnings/')
    if kind=='Article':
        schema.update(headline=title,author=schema['publisher'],citation=data['sources'],about={'@type':'PodcastEpisode','name':data['episode'],'datePublished':data['date'],'url':data['sources'][0]})
    tags={'og:title':title+' | ADSN','og:url':url,'og:type':'article' if kind=='Article' else 'website','og:site_name':'ADSN','og:image':img,'og:image:width':'1200','og:image:height':'630','og:image:type':'image/png' if img.endswith('.png') else 'image/jpeg','og:image:alt':title,'og:image:secure_url':img,'twitter:image:alt':title,'og:description':desc,'twitter:card':'summary_large_image','twitter:image':img,'twitter:title':title+' | ADSN','twitter:description':desc}
    meta=''.join('<meta '+('property' if k.startswith('og:') else 'name')+'="'+k+'" content="'+e(v)+'">' for k,v in tags.items())
    ld=dump(schema).replace('<',r'\u003c')
    page=f'''<!doctype html><html lang="en"><head><link rel="icon" type="image/png" sizes="96x96" href="/assets/red-a-v2.png"><link rel="apple-touch-icon" sizes="180x180" href="/assets/red-a-touch-v2.png"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{e(title)} | ADSN Research</title><link rel="canonical" href="{url}"><meta name="description" content="{e(desc)}">{meta}
<link rel="alternate" type="application/json" href="{url}data.json"><script type="application/ld+json">{ld}</script>
<link rel="stylesheet" href="/answers/style.css"><link rel="stylesheet" href="/assets/masthead.css?v=watch1"><script defer src="/assets/masthead.js?v=watch1"></script><script defer src="/assets/traffic.js"></script>
<style>table{{width:100%;font-size:15px;border-collapse:collapse;font-variant-numeric:tabular-nums}}td,th{{text-align:right;padding:9px 4px;border-bottom:1px solid #11254444}}td:first-child,th:first-child{{text-align:left}}.scroll{{overflow-x:auto}}main nav{{display:flex;flex-wrap:wrap;gap:14px}}section{{scroll-margin-top:70px}}small{{font-size:15px}}.take a:hover{{color:white}}h3{{line-height:1.2}}.label a{{color:inherit}}</style></head>
{header}<main><div class="label"><a href="/research/">ADSN Research</a> / <a href="/answers/{path.split('/')[0]}/">{path.split('/')[0]}</a></div>
<h1>{e(title)}</h1><p id="answer" class="intro">{e(desc)}</p><nav><a href="data.json">Download JSON</a><a href="#method">Method</a><a href="#cite">Cite</a></nav>{body}
<section id="cite"><h2>Cite this page</h2><p>ADSN Research. {link(url,title)}.</p></section></main>{footer}'''
    page=with_charts(page,'/answers/'+path+'/',read(manifest))
    (folder/'index.html').write_text(page)
    (folder/'data.json').write_text(dump(dict(publisher='ADSN',url=url,title=title,answer=desc,**data)))
def table(labels,rows):
    return '<div class="scroll"><table><thead><tr>'+''.join('<th>'+e(x)+'</th>' for x in labels)+'</tr></thead><tbody>'+''.join('<tr>'+''.join('<td>'+v+'</td>' for v in row)+'</tr>' for row in rows)+'</tbody></table></div>'
obs=read(root/'earnings/data.json')['observations']
db={(x['ticker'],x['metric'],x['period'],x['start'],x['end']):x for x in obs}
assert len(db)==len(obs)
def pct(n,d): return round(100*n/d,4)
def usd(x): return f"$"+format(x/1e9,',.3f')+'B'
def cell(x): return link(x['url'],usd(x['usd']))
def annual(y): return ('annual',str(y)+'-01-01',str(y)+'-12-31')
platforms=['GOOGL','META','AMZN']
names=['Google','Meta','Amazon']
growth=[]; video=[]; intensity=[]
for p,start,end in sorted({k[2:] for k in db if k[1]=='ad_revenue'},key=lambda x:x[2],reverse=True):
    t=p,start,end
    prior=p,str(int(start[:4])-1)+start[4:],str(int(end[:4])-1)+end[4:]
    amounts=[db.get((s,'ad_revenue',*t)) for s in platforms]
    old=[db.get((s,'ad_revenue',*prior)) for s in platforms]
    yt=db.get(('GOOGL','youtube_ads',*t))
    if yt and amounts[0]:
        video.append(dict(period=p,start=start,end=end,share_pct=pct(yt['usd'],amounts[0]['usd']),inputs=[yt,amounts[0]]))
    if not all(amounts+old): continue
    changes=[x['usd']-y['usd'] for x,y in zip(amounts,old)]
    delta=sum(changes)
    if delta<=0: continue
    share=[pct(n,delta) for n in changes]
    assert abs(sum(share)-100)<.001
    growth.append(dict(period=p,start=start,end=end,net_growth_usd=delta,components=[dict(company=n,share_pct=f,change_usd=c,current=x,previous=y) for n,f,c,x,y in zip(names,share,changes,amounts,old)]))
cohort='META AMZN PINS SNAP ROKU UBER DASH NFLX KO ABNB EXPE F'.split()
for y in sorted({int(x['end'][:4]) for x in obs if x['period']=='annual'},reverse=True):
    group=[]
    for s in cohort:
        ad,rev=[db.get((s,m,*annual(y))) for m in ('ad_expense','revenue')]
        if ad and rev and rev['usd']>0:
            group.append(dict(company=ad['company'],share_pct=100*ad['usd']/rev['usd'],inputs=[ad,rev]))
    if len(group)!=len(cohort): continue
    group.sort(key=lambda x:x['share_pct'])
    intensity.append(dict(period='annual',start=annual(y)[1],end=annual(y)[2],median_pct=round(statistics.median(x['share_pct'] for x in group),4),companies=group))
def label(r): return r['end'][:4] if r['period']=='annual' else 'Q'+str(int(r['end'][5:7])//3)+' '+r['end'][:4]
rolling=trailing.build(obs)
rolling_body,rolling_method=trailing.render(rolling)
rolling_title="Trailing 12-month rankings"
rolling_intro="Compare ad revenue and spending across companies with matching reporting dates. Each ranking shows its latest comparable period."
publish('benchmarks/trailing-12-months',rolling_title,rolling_intro,rolling_body,dict(method=rolling_method,observations=rolling))
def benchmark(slug,title,method,rows,render):
    assert rows
    body='<section id="method"><h2>How ADSN calculated it</h2><p>'+e(method)+'</p><small>Dollar amounts are in billions. Select any amount for the filing. Percentages use unrounded inputs.</small></section>'
    category={'ad-growth':'ad_revenue','advertising-intensity':'ad_expense','youtube-share':'youtube_ads'}[slug]
    latest=next((v for v in rolling if v['metric']==category),None)
    if latest:
        notice='<p class="take" style="padding:18px 22px"><a href="'+latest['url']+'"><b>Trailing 12 months through '+date.fromisoformat(latest['end']).strftime('%B %Y')+' →</b></a><br>'+e(latest['answer'])+'</p>'
        body=notice+body
    for r in rows:
        anchor=r['period']+'-'+r['end']
        r['url']=base+'benchmarks/'+slug+'/#'+anchor
        r['answer'],values=render(r)
        body+=f'<section id="{anchor}"><h2>{link("#"+anchor,label(r))}</h2><p>{e(r["answer"])}</p>{values}</section>'
    publish('benchmarks/'+slug,title,rows[0]['answer'],body,dict(method=method,observations=rows))
    return dict(title=title,url=base+'benchmarks/'+slug+'/',latest=rows[0]['answer'],json=base+'benchmarks/'+slug+'/data.json')
def dollars(r):
    top=max(r['components'],key=lambda v:v['change_usd'])
    return (f"{label(r)} · {top['company']} accounted for {top['share_pct']:.1f}% of the {usd(r['net_growth_usd'])} year-over-year increase in combined Google, Meta and Amazon ad revenue.",table(['Company','Prior year','Current','Share of growth'],[[v['company'],cell(v['previous']),cell(v['current']),f"{v['share_pct']:.1f}%"] for v in r['components']]))
def mix(r):
    yt,google=r['inputs']
    return (f"{label(r)} · YouTube generated {r['share_pct']:.2f}% of Google’s advertising revenue.",table(['YouTube ads','Google ads'],[[cell(yt),cell(google)]]))
def ratio(r):
    return (f"{label(r)} · The median company in ADSN’s fixed panel of 12 reported advertising expense equal to {r['median_pct']:.2f}% of revenue.",table(['Company','Ad expense','Revenue','Ratio'],[[e(x['company']),*map(cell,x['inputs']),f"{x['share_pct']:.2f}%"] for x in r['companies']]))
bench=[dict(title=rolling_title,url=trailing.URL,latest=rolling_intro,json=trailing.URL+'data.json'),
benchmark('ad-growth','Who captured the growth in ad revenue?','Each company’s change in advertising revenue divided by the combined change for Google, Meta and Amazon. We compare identical calendar periods a year apart and show periods of positive net growth only. A decline can produce a negative share. YouTube is already in Google. This measures growth within the three companies, not global market share.',growth,dollars),
benchmark('youtube-share','How much of Google’s ad revenue comes from YouTube?','YouTube advertising revenue divided by Google advertising revenue for the same reporting period. Excludes YouTube subscriptions and other non-ad sales. The denominator includes YouTube.',video,mix),
benchmark('advertising-intensity','How much revenue goes to advertising?','Unweighted median of advertising expense divided by total revenue. We use the same twelve companies with continuous calendar-year data since 2021. Only complete years appear. We exclude broader marketing measures. Accounting policies vary. This selected panel does not estimate media spend or an industry norm.',intensity,ratio)]
publish('benchmarks','ADSN Benchmarks','Follow the growth in ad sales, YouTube’s share of Google ads and advertising costs at 12 public companies.',''.join('<a class="link" href="'+b['url']+'">'+e(b['title'])+'</a><p>'+e(b['latest'])+'</p>' for b in bench)+'<h2 id="method">Method and sources</h2><p>ADSN calculates each series from <a href="/answers/earnings/">SEC filings</a>. Every observation links to its inputs. Missing periods stay empty. Quarterly and full-year observations overlap.</p>',dict(series=bench),'CollectionPage')

archive=read('answers/interviews/episodes.json')
passages=read('answers/interviews/passages.json')
editor=read('scripts/insights.json')
types=read('scripts/episode-types.json')
entries=[]; pending=[]; clips=0
byid={ep['id']:ep for ep in archive['episodes']}
for uid,target in types.items():
    if target in byid and byid.get(uid,{}).get('platform')=='youtube':
        byid[target]['video']=byid[uid]['source']
def clock(t):return f'{t//60}:{t%60:02d}'
for ep in archive['episodes']:
    uid=ep['id']
    assert re.fullmatch('[a-f0-9]{16}',uid)
    kind=types.get(uid)
    if not kind and ep.get('platform')=='youtube':kind='review'
    if not kind:
        kind='interview' if re.search(r'30 minutes|no permission|\bft\.? |guest|sit down with|joins? (?:us|james|daniel|the show)|joined by|interview with',ep['title']+' '+ep['notes'][:1200],re.I) else 'review'
    if kind=='hold':kind='interview'
    if kind!='interview':
        if kind=='review':pending.append(uid)
        continue
    evidence=passages.get(uid,{})
    marks=evidence.get('passages',[])
    clips+=len(marks)
    title=ep['title']
    path='interviews/'+uid
    data=dict(episode=title,date=ep['date'],id=uid,sources=[ep['source']],timestamps=[dict(seconds=m['seconds'],topic=m['topic']) for m in marks])
    if marks:data['sources'].append(evidence['source'])
    if ep.get('video'):data['video']=ep['video']
    feature=editor.get(uid)
    if feature:
        sec=feature.get('seconds')
        if sec is not None:assert any(x['seconds']==sec for x in marks),uid
        data.update(feature)
        data['basis']='transcript' if sec is not None else 'episode notes'
        data['url']=base+path+'/'
        data['json']=data['url']+'data.json'
        description=feature['insight']
        body=f'<aside class="take" id="analysis"><h2>ADSN’s take</h2><p>{e(feature["take"])}</p></aside>'
        body+='<h2 id="method">From the interview</h2><p>'+link(ep['source'],title)+' · '+ep['date']+'</p>'
        if sec is not None:
            body+='<p>Listen at '+clock(sec)+' · '+link(evidence['source'],'Spotify transcript (SRT)')+'</p><p>ADSN paraphrased the discussion at the timestamp above. Automated captions can contain errors. Check the recording before quoting a speaker.</p>'
        else:
            body+='<p>ADSN summarized the published episode notes. The analysis above is our own. This summary is not a verbatim quote.</p>'
        if ep.get('video'):body+='<p>'+link(ep['video'],'Watch on YouTube')+'</p>'
        body+='<p>'+link('/answers/interviews/','More interview insights')+'</p>'
        output={k:v for k,v in data.items() if k not in ('url','json')}
        publish(path,feature['question'],description,body,output,'Article')
    else:
        data.update(url=base+'interviews/#ep-'+uid,basis='topic index' if marks else 'episode listing')
    entries.append(data)
features=[r for r in entries if 'question' in r]
assert len(features)==len(editor)
for f in features:
    assert all(8<len(f[k])<1200 for k in ['insight','question','take'])
    assert f['question'].endswith('?') and f['guest'].strip()
body='<h2>From the interviews</h2>'
for f in features:
    body+=f'''<a class="link" href="{f['url']}"><span class="label">{e(f['guest'])} · {f['date']}</span>{e(f['question'])}</a>'''
body+='<h2 id="method">How to use this archive</h2><p>ADSN links each analysis to the original episode and identifies its source. The listening index includes earlier Taking Inventory conversations. Dates refer to publication. Topic markers come from automated captions and identify places to listen, not verified statements by a guest. A replay links to the original discussion when identified.</p>'
body+='<h2 id="archive">Listening index</h2><nav>'+ ' '.join(link('#year-'+y,y) for y in sorted({x['date'][:4] for x in entries},reverse=True))+'</nav>'
year=''
for row in entries:
    if row['date'][:4]!=year:
        year=row['date'][:4]
        body+=f'<h2 id="year-{year}">{year}</h2>'
    body+='<section id="ep-'+row['id']+'"><div class="label">'+link('#ep-'+row['id'],row['date'])+'</div><h3>'+link(row['sources'][0],row['episode'])+'</h3>'
    if row.get('video'):body+='<p>'+link(row['video'],'Watch on YouTube')+'</p>'
    if row['timestamps']:
        body+='<small>'+e(' · '.join(clock(t['seconds'])+' '+t['topic'] for t in row['timestamps']))+' · '+link(row['sources'][1],'Transcript')+'</small>'
    body+='</section>'
publish('interviews','ADSN Interview Insights',f'{len(features)} questions answered from interviews, with a listening index covering {len(entries)} episodes. Follow each insight back to the original conversation.',body,dict(interviews=entries),'CollectionPage')
Path('answers/interviews/queue.json').write_text(dump(dict(needs_classification=pending,needs_analysis=[x['id'] for x in entries if 'question' not in x and types.get(x['id'])!='hold'],transcript_failures=[x['id'] for x in archive['episodes'] if x['transcripts'] and x['id'] not in passages])))
site=Path('sitemap.xml')
s=site.read_text()
s=re.sub(r' *<url><loc>https://theadsn.com/answers/(?:interviews|benchmarks)/[^<]*</loc></url>\n?','',s)
s=s.replace('</urlset>',''.join('  <url><loc>'+u+'</loc></url>\n' for u in sorted(set(pages)))+'</urlset>')
ET.fromstring(s)
site.write_text(s)
llms=Path('llms.txt')
s=llms.read_text()
block='## ADSN original research\n- [Interview index]('+base+'interviews/data.json): Episode dates, source links and listening markers. Topic markers do not attribute remarks to speakers.\n- [Benchmarks]('+base+'benchmarks/data.json): Calculations include source observations and SEC filing URLs.\n'
block+=''.join('- ['+x['title']+']('+x['url']+')\n' for x in bench)
block+=''.join('- ['+x['question']+']('+x['url']+'): '+x['guest']+' · '+x['basis']+'\n' for x in features)
s=re.sub(r'(?ms)^## ADSN original research\n.*?(?=^## |\Z)','',s)
llms.write_text(s.replace('## ADSN earnings and advertising data',block+'\n## ADSN earnings and advertising data'))
print(len(entries),'interviews,',clips,'listening markers,',len(features),'analyses,',len(growth)+len(video)+len(intensity),'benchmark periods')
