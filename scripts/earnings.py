"""ADSN Research | Build static financial data from EDGAR. Run from repository root."""
import csv, json, re, time, os, sys, urllib.request, xml.etree.ElementTree as ET
from datetime import date
from html import escape
from pathlib import Path

offline = '--offline' in sys.argv
out = Path('answers/earnings')
base = 'https://theadsn.com/answers/earnings/'
companies = [s.split(' ',2) for s in Path('scripts/companies.txt').read_text().splitlines()]
labels = {'ad_revenue':'Advertising revenue','youtube_ads':'YouTube advertising revenue',
          'ad_expense':'Advertising expense','marketing_ads':'Marketing and advertising expense',
          'sales_marketing':'Selling and marketing expense','marketing':'Marketing expense','revenue':'Total revenue'}
tags = {'AdvertisingExpense':'ad_expense','MarketingAndAdvertisingExpense':'marketing_ads',
        'SellingAndMarketingExpense':'sales_marketing','MarketingExpense':'marketing',
        'RevenueFromContractWithCustomerExcludingAssessedTax':'revenue','Revenues':'revenue'}
segments = {'META':('meta',{'us-gaap:AdvertisingMember':'ad_revenue'}),
            'GOOGL':('goog',{'goog:GoogleAdvertisingRevenueMember':'ad_revenue','goog:YouTubeAdvertisingRevenueMember':'youtube_ads'}),
            'AMZN':('amzn',{'amzn:AdvertisingServicesMember':'ad_revenue','us-gaap:AdvertisingMember':'ad_revenue'})}
def fetch(url,local):
    if offline: return Path(local).read_bytes()
    assert url.startswith(('https://www.sec.gov/','https://data.sec.gov/'))
    for i in range(3):
        time.sleep(.5+3*i)
        try:
            req=urllib.request.Request(url,headers={'User-Agent':'ADSN Research '+os.environ['SEC_CONTACT']})
            with urllib.request.urlopen(req,timeout=40) as r: return r.read()
        except OSError:
            if i==2: raise

def put(metric,start,end,val,tag,source,fact):
    if start<'2021-01-01' or end>fact['filed'] or fact['filed']>str(date.today()): return
    days=(date.fromisoformat(end)-date.fromisoformat(start)).days+1
    kind='annual' if 350<=days<=380 else 'quarter' if 80<=days<=100 else None
    if not kind or (kind=='annual' and fact['form']!='10-K'): return
    assert type(val)==int and 0<=val<10**13 and re.fullmatch(r'\d{10}-\d{2}-\d{6}',fact['accn'])
    row=dict(company=name,ticker=sym,cik=cik,metric=metric,label=('Demand creation expense' if sym=='NKE' and metric=='marketing_ads' else labels[metric]),period=kind,start=start,end=end,
             usd=val,form=fact['form'],filed=fact['filed'],accession=fact['accn'],tag=tag,source=source,
             url=base+sym.lower()+'/#'+metric+'-'+end)
    key=(metric,end)
    old=rows.get(key)
    if old and old['filed']==fact['filed'] and old['usd']!=val:
        raise ValueError((sym,key,'conflicting facts'))
    if not old or old['filed']<fact['filed']: rows[key]=row

def directory(f):
    return 'https://www.sec.gov/Archives/edgar/data/'+cik+'/'+f['accn'].replace('-','')+'/'

def extract_ads(f):
    prefix,members=segments[sym]
    file=prefix+'-'+f['end'].replace('-','')+'.htm'
    url=directory(f)+file
    root=ET.fromstring(fetch(url,file))
    contexts={}
    for c in root.iter('{http://www.xbrl.org/2003/instance}context'):
        parts=[x.strip() for x in c.itertext() if x.strip()]
        if not parts or parts[0]!=cik.zfill(10): continue
        for member in members.keys() & set(parts):
            dims=set(parts[1:-2])
            if dims-{member,'meta:FamilyOfAppsMember','goog:GoogleServicesMember'}: continue
            contexts[c.get('id')]=(member,*parts[-2:])
    for n in root.iter():
        if n.get('contextRef') not in contexts or n.get('name') not in ('us-gaap:RevenueFromContractWithCustomerExcludingAssessedTax','us-gaap:Revenues'): continue
        member,a,b=contexts[n.get('contextRef')]
        assert n.get('unitRef','').lower()=='usd' and n.get('scale')=='6' and not n.get('sign')
        put(members[member],a,b,int(''.join(n.itertext()).replace(',',''))*1000000,n.get('name')+' / '+member,url,f)
    for key in set(members.values()):
        assert (key,f['end']) in rows,(sym,key,f['end'])

allrows=[]
for sym,cik,name in companies:
    rows={}
    reports={}
    data=json.loads(fetch('https://data.sec.gov/api/xbrl/companyfacts/CIK'+cik.zfill(10)+'.json','cache/'+sym+'.json'))
    assert int(data['cik'])==int(cik),sym
    for tag,metric in tags.items():
        if sym=='WMT' and metric=='revenue' and tag!='Revenues': continue
        for f in data['facts']['us-gaap'].get(tag,{}).get('units',{}).get('USD',[]):
            if f['form'] not in ('10-K','10-Q') or 'start' not in f: continue
            put(metric,f['start'],f['end'],f['val'],'us-gaap:'+tag,directory(f)+f['accn']+'-index.html',f)
            if sym in segments and metric=='revenue' and (f['end']=='2022-12-31' or f['end']>='2025-12-31'):
                lag=(date.fromisoformat(f['filed'])-date.fromisoformat(f['end'])).days
                if 0<=lag<=120 and f['filed']<=str(date.today()): reports[f['end']]=f
    for end in sorted(reports): extract_ads(reports[end])
    assert any(k=='revenue' for k,d in rows),sym
    for (metric,end),r in rows.items():
        if metric!='revenue':
            total=rows.get(('revenue',end))
            if total and total['start']==r['start']: assert r['usd']<=total['usd'],r
    allrows.extend(sorted(rows.values(),key=lambda x:(x['end'],x['metric']),reverse=True))
print(len(allrows),'observations')
out.mkdir(exist_ok=True)
def dump(obj):
    return json.dumps(obj,ensure_ascii=False,separators=(',',':'))
def identity(r): return r['ticker'],r['metric'],r['end']
lookup={identity(r):r for r in allrows}
assert len(lookup)==len(allrows)
if (out/'data.json').exists():
    for prior in json.loads((out/'data.json').read_text())['observations']:
        now=lookup.get(identity(prior))
        if not now or now['usd']!=prior['usd'] or now['start']!=prior['start']:
            raise ValueError(('Review missing or changed value',identity(prior)))
method=('ADSN extracts USD amounts from SEC 10-K and 10-Q filings for periods starting in 2021 or later. '
        'Annual periods cover 350–380 days and quarters 80–100 days. Only explicitly reported periods appear. '
        'For matching periods we use the latest filing available at initial collection. A change to a published value stops the update for review. '
        'Company-wide amounts use SEC Company Facts. Platform ad sales use tagged product lines in annual filings and selected quarterly filings from 2026, including comparisons. '
        'Expense categories can overlap and may include production, promotions or payroll. Do not add them together or treat them as media budgets. Missing figures are unknown.')
index=Path('answers/index.html').read_text()
header=index[index.index('<body'):index.index('</header>')+9]
footer=index[index.index('<footer>'):]
def page(folder,title,desc,body,items):
    folder.mkdir(exist_ok=True)
    url=base+('' if folder==out else folder.name+'/')
    schema={'@context':'https://schema.org','@type':'Dataset','name':title,'description':desc+' '+method,'url':url,
        'creator':{'@type':'Organization','name':'ADSN','url':'https://theadsn.com/'},
        'temporalCoverage':min(i['start'] for i in items)+'/'+max(i['end'] for i in items),
        'variableMeasured':sorted(set(i['label'] for i in items)),
        'distribution':[{'@type':'DataDownload','encodingFormat':mime,'contentUrl':url+'data.'+ext} for mime,ext in [('application/json','json'),('text/csv','csv')]]}
    (folder/'data.json').write_text(dump(dict(publisher='ADSN',url=url,methodology=method,observations=items))+'\n')
    with (folder/'data.csv').open('w',newline='') as f:
        writer=csv.DictWriter(f,fieldnames=list(items[0]))
        writer.writeheader()
        writer.writerows(items)
    card='research-earnings'+('' if folder==out else '-'+folder.name)
    if not Path('social',card+'.jpg').exists(): card='research-earnings'
    image='https://theadsn.com/social/'+card+'.jpg'
    (folder/'index.html').write_text(f'''<!doctype html><html lang="en"><head><link rel="icon" type="image/png" sizes="96x96" href="/assets/red-a-v2.png"><link rel="apple-touch-icon" sizes="180x180" href="/assets/red-a-touch-v2.png"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{escape(title)} | ADSN Research</title><link rel="canonical" href="{url}"><meta name="description" content="{escape(desc)}">
<meta property="og:type" content="article">
<meta property="og:site_name" content="ADSN">
<meta property="og:title" content="{escape(title)} | ADSN">
<meta property="og:description" content="{escape(desc)}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{image}">
<meta property="og:image:secure_url" content="{image}">
<meta property="og:image:type" content="image/jpeg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="ADSN Earnings · {escape(title)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:site" content="@The_ADSN">
<meta name="twitter:title" content="{escape(title)} | ADSN">
<meta name="twitter:description" content="{escape(desc)}">
<meta name="twitter:image" content="{image}">
<meta name="twitter:image:alt" content="ADSN Earnings · {escape(title)}">
<link rel="alternate" type="application/json" href="data.json"><script type="application/ld+json">{dump(schema)}</script>
<link rel="stylesheet" href="/answers/style.css"><link rel="stylesheet" href="/assets/masthead.css"><script defer src="/assets/masthead.js"></script><script defer src="/assets/traffic.js"></script>
<style>body.guides{{margin:auto;width:100%}}main,footer{{width:min(90%,790px);margin:auto}}footer{{margin-top:42px}}table{{width:100%;border-collapse:collapse;font-size:clamp(12px,2.8vw,16px);font-variant-numeric:tabular-nums}}th,td{{padding:11px 0;text-align:right;border-bottom:1px solid #11254444}}th:first-child,td:first-child{{text-align:left}}tr:target{{background:#ffe1af}}small{{font-size:14px;display:block;margin:10px 0 22px}}.data{{border-block:2px solid;padding:12px 0;font-size:14px}}.data a:first-child{{margin-right:auto}}.tick{{display:flex;justify-content:space-between;gap:12px;padding:14px 0;border-bottom:1px solid #11254455;text-decoration:none;align-items:center;line-height:1.25}}.tick span{{font-size:13px;text-align:right;font-weight:400}}.tick b{{display:block;font-size:20px}}.bar{{background:linear-gradient(90deg,#c316111a var(--w),transparent 0)}}.label a{{text-decoration:none}}.take a{{color:white}}h1{{letter-spacing:-.045em}}h2{{letter-spacing:-.035em}}</style></head>
{header}<main><div class="label"><a href="/research/">ADSN Research</a> / <a href="{base}">Earnings</a></div><h1>{escape(title)}</h1>
<p class="intro">{escape(desc)}</p><nav class="data"><a href="#method">Methodology</a><a href="data.json">JSON ↓</a><a href="data.csv">CSV ↓</a></nav>
{body}<h2 id="method">How ADSN calculates these figures</h2><p>{method}</p><p>Tables show USD in millions. The downloads include exact dollar amounts, dates, accession numbers, tags and a permanent link to each figure. Cite ADSN Research and the linked SEC filing.</p>
<a href="{base}">All companies</a> · <a href="/research/">All research</a></main>{footer}''')
def money(n):
    divisor,unit=(1e9,'billion') if n>=1e9 else (1e6,'million')
    return '$'+f'{n/divisor:,.4f}'.rstrip('0').rstrip('.')+' '+unit
def millions(n):return f'{n/1e6:,.3f}'.rstrip('0').rstrip('.')
def growth(r):
    prev=[v for v in series if v['metric']==r['metric'] and v['period']==r['period'] and 358<=(date.fromisoformat(r['end'])-date.fromisoformat(v['end'])).days<=372]
    if len(prev)!=1 or not prev[0]['usd']:return '—'
    return f"{100*(r['usd']/prev[0]['usd']-1):+.1f}%"
def marketing_share(series):
    """Match only reported periods with identical dates. Link to the source rows."""
    key=lambda r:(r['period'],r['start'],r['end'])
    sales={key(r):r for r in series if r['metric']=='revenue' and r['usd']>0}
    spend=sorted((r for r in series if r['metric']=='marketing_ads' and key(r) in sales),
                 key=lambda r:r['end'],reverse=True)
    if not spend:return ''
    output='<section id="marketing-share"><h2>Marketing as a share of revenue</h2>'
    output+='<p>How much of every $100 in sales goes to marketing? Nike’s marketing expense includes sponsorships and other costs beyond paid media. The share measures spending relative to sales. It cannot tell us how many sales marketing generated.</p>'
    for kind,name in [('quarter','Quarterly'),('annual','Annual')]:
        rows=[r for r in spend if r['period']==kind]
        if not rows:continue
        output+=f'<table aria-label="{name} marketing as a share of revenue"><caption style="text-align:left;padding-top:1em"><strong>{name}</strong> · USD millions</caption><thead><tr><th scope="col">Period end</th><th scope="col">Marketing</th><th scope="col">Revenue</th><th scope="col">Share</th></tr></thead><tbody>'
        for r in rows:
            rev=sales[key(r)]['usd']
            end=r['end']
            amount=r['usd']
            output+=f'<tr id="share-{end}"><th scope="row">{end}</th><td><a href="#marketing_ads-{end}">{millions(amount)}</a></td><td><a href="#revenue-{end}">{millions(rev)}</a></td><td><strong>{amount/rev:.2%}</strong></td></tr>'
        output+='</tbody></table>'
    return output+'<p><small>ADSN divides marketing expense by revenue for the same fiscal period. Select either amount for its filing. Only reported quarters and years appear. A missing quarter is unknown.</small></p></section>'

links=''
for sym,cik,name in sorted(companies,key=lambda x:x[2].lower()):
    series=[r for r in allrows if r['ticker']==sym]
    body=marketing_share(series) if sym=='NKE' else ''
    lead=None
    for metric,label in labels.items():
        if metric=='marketing_ads' and sym=='NKE':label='Marketing expense'
        for kind in ('annual','quarter'):
            obs=[r for r in series if r['metric']==metric and r['period']==kind]
            if not obs:continue
            latest=obs[0]
            if lead is None:
                lead=latest
                title=('Google (Alphabet)' if sym=='GOOGL' else name)+' '+label.lower()
                desc=f"{name} reported {money(lead['usd'])} in {label.lower()} for the {kind if kind=='quarter' else 'fiscal year'} ended {lead['end']}."
                if metric=='ad_revenue':desc+=' This measures ads sold to customers.'
                if metric=='sales_marketing' or sym=='NKE': desc+=' This includes costs beyond paid media.'
                if metric=='ad_expense' and (sym,'revenue',lead['end']) in lookup:
                    rev=lookup[sym,'revenue',lead['end']]
                    if rev['start']==lead['start'] and rev['usd']:
                        desc+=f" ADSN calculates that as {lead['usd']/rev['usd']:.2%} of revenue for the same period."
                links+=f"""<a class="tick" href="{sym.lower()}/"><strong>{name}</strong><span><b>{money(lead['usd'])}</b>{label} · {lead['end']}</span></a>"""
            body+=f'<h2>{label}</h2><small>{kind.capitalize()} · USD millions · YoY compares corresponding period ends within seven days of a year apart.</small>'
            if metric=='youtube_ads':body+='<p>Included in Google advertising revenue.</p>'
            body+='<table><thead><tr><th>Period end</th><th>$ millions</th><th>YoY</th><th>Filing</th></tr></thead><tbody>'
            peak=max(1,max(r['usd'] for r in obs))
            for r in obs:
                anchor=r['url'].split('#')[1]
                body+=f"""<tr id="{anchor}"><td><a href="#{anchor}">{r['end']}</a></td><td class="bar" style="--w:{100*r['usd']/peak:.1f}%">{millions(r['usd'])}</td><td>{growth(r)}</td><td><a href="{r['source']}" title="Filed {r['filed']}">{r['form']}</a></td></tr>"""
            body+='</tbody></table>'
    if sym=='GOOGL':desc+=' YouTube ad revenue is included in Google advertising.'
    page(out/sym.lower(),title,desc,body,series)
shared=set.intersection(*[{r['end'] for r in allrows if r['ticker']==s and r['metric']=='ad_revenue' and r['period']=='annual'} for s in segments])
bench=[]
for period in ('annual','quarter'):
    common=set.intersection(*[{r['end'] for r in allrows if r['ticker']==s and r['metric']=='ad_revenue' and r['period']==period} for s in segments])
    for end in sorted(common,reverse=True):
        matched=[lookup[s,'ad_revenue',end] for s in segments]
        assert len({r['start'] for r in matched})==1
        bench.append(dict(period=period,start=matched[0]['start'],end=end,usd=sum(r['usd'] for r in matched),components=matched))
(out/'benchmark.json').write_text(dump(dict(publisher='ADSN',url=base+'#benchmark',metric='Google, Meta and Amazon combined advertising revenue, including YouTube once',observations=bench)))
body='<h2>How much do Google, Meta and Amazon make from ads?</h2>'
for end in sorted(shared,reverse=True):
    group=[lookup[s,'ad_revenue',end] for s in ('GOOGL','META','AMZN')]
    assert len(set(i['start'] for i in group))==1
    total=sum(r['usd'] for r in group)
    if end==max(shared):
        desc=f"Google, Meta and Amazon reported a combined {money(total)} in advertising revenue in {end[:4]}, according to ADSN’s analysis of their annual filings."
        body+='<p>ADSN adds Google advertising, Meta advertising and Amazon advertising services. YouTube is already in Google’s number. The sum measures these companies’ sales, not global ad spend.</p><table><tr><th>Year</th><th>Google</th><th>Meta</th><th>Amazon</th><th>Sum</th></tr>'
    body+='<tr><td>'+end[:4]+'</td>'+''.join(f"""<td><a href="{i['url']}">{millions(i['usd'])}</a></td>""" for i in group)+f'<td>{millions(total)}</td></tr>'
last=next(i for i in bench if i['period']=='quarter')
yearago=next((i for i in bench if i['period']=='quarter' and str(int(last['end'][:4])-1)+last['end'][4:]==i['end']),None)
comparison=f", {100*(last['usd']/yearago['usd']-1):+.1f}% year over year" if yearago else ''
body+='</table><small>USD millions · Select a figure for its source.</small>'
body+=f'''<section class="take" id="benchmark"><h2>ADSN quarterly comparison</h2><p>For the quarter ended {last['end']}, the three companies reported {money(last['usd'])} in combined ad sales{comparison}.</p><ul>'''
for r in last['components']:
    body+=f'''<li><a href="{r['url']}">{r['company']}</a> · {money(r['usd'])}</li>'''
body+='</ul><a href="benchmark.json">Get the calculation and sources (JSON)</a></section><h2>Company filings</h2><p>Ad sales and marketing costs answer different questions. Each company’s latest highlighted measure appears below. Open a company for the full history.</p>'+links
page(out,'Advertising revenue and brand spending',desc,body,allrows)
