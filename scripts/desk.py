"""Local or CI review build. No network, publication, or messaging."""
import base64,calendar,csv,hashlib,html,json,os,re,statistics,sys
from pathlib import Path
from datetime import date
from urllib.parse import urlparse
ROOT=Path(__file__).resolve().parents[1]
IN=ROOT/'answers/earnings/data.json'
BRAND=ROOT/'assets/network'
PLAT={'META':'Meta','GOOGL':'Google','AMZN':'Amazon'}
PANEL='META AMZN PINS SNAP ROKU UBER DASH NFLX KO ABNB EXPE F'.split()
BASE='https://theadsn.com/answers/benchmarks/'
def require(ok,msg):
    if not ok: raise ValueError(msg)
def window(d):
    latest=max(d['growth'],key=lambda v:(v['end'],v['q']>0))
    return [v for v in d['growth'] if bool(v['q'])==bool(latest['q'])][-3:]
def build(obs):
    db={}
    for x in obs:
        key=x['ticker'],x['metric'],x['period'],x['start'],x['end']
        require(key not in db,'Duplicate record '+str(key))
        db[key]=x
    def get(sym,metric,yr,q=0):
        m=q*3 if q else 12
        key=(sym,metric,'quarter' if q else 'annual',f'{yr}-{m-2 if q else 1:02}-01',f'{yr}-{m:02}-{calendar.monthrange(yr,m)[1]}')
        x=db.get(key)
        if x is None:return
        u=urlparse(x['source'])
        require(u.scheme=='https' and u.hostname=='www.sec.gov' and '/'+x['accession'].replace('-','')+'/' in u.path and '/'+str(int(x['cik']))+'/' in u.path,'Filing mismatch '+str(key))
        require(type(x['usd']) in (int,float) and x['usd']>=0 and date.fromisoformat(x['filed'])>=date.fromisoformat(x['end']),'Invalid input '+str(key))
        return x
    periods=[]; annual=[]; pending=[]
    years=sorted({int(x['end'][:4]) for x in obs})
    for y in years:
        for q in (0,1,2,3,4):
            pair=[(s,get(s,'ad_revenue',y-1,q),get(s,'ad_revenue',y,q)) for s in PLAT]
            label=f'Q{q} {y}' if q else str(y)
            if not all(a and b for s,a,b in pair):
                if any(b for s,a,b in pair):pending.append(label)
                continue
            rows=[dict(name=PLAT[s],prior=a['usd'],current=b['usd'],change=b['usd']-a['usd'],inputs=[a,b]) for s,a,b in pair]
            prev=sum(r['prior'] for r in rows); now=sum(r['current'] for r in rows); net=now-prev
            require(prev>0,'No valid base')
            for r in rows:r['share']=100*r['change']/net if net>0 else None
            periods.append(dict(label=label,q=q,year=y,end=pair[0][2]['end'],prior=prev,current=now,net=net,index=100*now/prev,growth=100*net/prev,rows=sorted(rows,key=lambda r:-r['change'])))
        panel=[]
        for s in PANEL:
            a,b=get(s,'ad_expense',y),get(s,'revenue',y)
            if not a or not b:continue
            require(b['usd']>0,'Invalid denominator')
            panel.append(dict(name=a['company'],ticker=s,pct=100*a['usd']/b['usd'],inputs=[a,b]))
        if len(panel)==len(PANEL):
            annual.append(dict(year=y,median=statistics.median(r['pct'] for r in panel),rows=sorted(panel,key=lambda r:-r['pct'])))
        elif panel:pending.append('Expenses '+str(y))
    quarters=window({'growth':periods}) if periods else []
    require(len(quarters)>=3 and annual,'Incomplete series')
    a=quarters[-1]; top=a['rows'][0]
    require(a['net']>0 and min(r['change'] for r in a['rows'])>=0 and abs(sum(r['share'] for r in a['rows'])-100)<1e-6,'Review contractions before using positive-share artwork')
    require(all(x['growth']>0 for x in quarters),'Review nonpositive trend')
    def slot(x):return x['year']*4+x['q'] if x['q'] else x['year']
    require(all(1<=slot(v)-slot(u)<=2 for u,v in zip(quarters,quarters[1:])),'Insufficient coverage in trend')
    
    require(len({r['change'] for r in a['rows']})==3 and len({round(r['pct'],2) for r in annual[-1]['rows'][:6]})==6,'Review ties')
    return dict(growth=periods,intensity=annual,waiting=pending,methods={
      'index':'Sum of Meta, Google and Amazon ad revenue divided by the same period last year, times 100. Prior-year base resets to 100. Growth is the index minus 100. YouTube is already included in Google.',
      'share':'Company year-over-year ad revenue change divided by the three-company net change when positive. This measures share of incremental dollars within this panel only.',
      'intensity':'Reported advertising expense divided by same-year revenue. Fixed 12-company calendar-year panel, unweighted median. Broader marketing and sales expenses excluded. Accounting policies differ.'})
def bn(x):return f'${x/1e9:.2f}B'
def stories(d):
    t=window(d); q=t[-1]; a=d['intensity'][-1]
    h=q['rows'][0]; others=' and '.join(x['name'] for x in q['rows'][1:])
    link=BASE+'ad-growth/#'+('quarter-' if q['q'] else 'annual-')+q['end']
    lines=[
    ('By the Numbers',f"{h['name']} captured {h['share']:.1f}% of the {bn(q['net'])} in year-over-year ad revenue growth across Google, Meta and Amazon in {q['label']}.",link),
    ('Head to Head',f"{q['label']} ad revenue gains vs. a year earlier — {h['name']} added {bn(h['change'])}. {others} together added {bn(q['net']-h['change'])}.",link),
    ('Power Rankings',f"In {a['year']}, {a['rows'][0]['name']} led the 12-company ADSN panel with advertising expense equal to {a['rows'][0]['pct']:.2f}% of revenue. The median was {a['median']:.2f}%. Reporting definitions vary.",BASE+f"advertising-intensity/#annual-{a['year']}-12-31"),
    ('Chart of the Week',f"Combined ad revenue at Meta, Google and Amazon reached {bn(q['current'])} in {q['label']}. Year-over-year growth went from {t[0]['growth']:.1f}% in {t[0]['label']} to {q['growth']:.1f}% in {q['label']}.",link)]
    return [dict(series=s,text=x,url=u,period=str(a['year']) if i==2 else q['label'],key=hashlib.sha256(json.dumps([s,x,u,a if i==2 else t if i==3 else q],sort_keys=True).encode()).hexdigest()[:16]) for i,(s,x,u) in enumerate(lines)]
def dump(p,d):p.write_text(json.dumps(d,indent=2,ensure_ascii=False,allow_nan=False)+'\n')
def render(out,d,items):
    from playwright.sync_api import sync_playwright
    def asset(f,kind):return 'data:'+kind+';base64,'+base64.b64encode((BRAND/f).read_bytes()).decode()
    with sync_playwright() as pw:
        b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM') or None,args=['--disable-gpu'])
        page=b.new_page()
        page.set_content('<style>'+''.join('@font-face{font-family:ADSN;font-weight:'+w+';src:url('+asset('Inter_'+name+'.ttf','font/ttf')+')}' for w,name in [('400','400Regular'),('700','700Bold')])+'</style>')
        page.evaluate((ROOT/'scripts/cards.js').read_text())
        for i,item in enumerate(items):
            slug=item['series'].lower().replace(' ','-')
            for fmt,w,h in [('feed',1080,1350),('story',1080,1920),('wide',1600,900),('og',1200,630)]:
                png=page.evaluate('args=>window.printCard(...args)',[d,i,w,h,asset('wordmark.svg','image/svg+xml'),item])
                (out/f'{slug}-{fmt}.png').write_bytes(base64.b64decode(png.split(',')[1]))
            (out/f'{slug}-embed.html').write_text('<!doctype html><meta name="viewport" content="width=device-width"><style>body{margin:0}img{width:100%;display:block}</style><a target="_blank" rel="noopener" href="'+item['url']+'"><img alt="'+html.escape(item['text'],quote=True)+'" src="'+slug+'-wide.png"></a>')
        b.close()
def bundle(out,d,items,changed):
    from email.message import EmailMessage
    from email.policy import SMTP
    esc=html.escape
    dump(out/'data.json',d)
    dump(out/'manifest.json',items)
    dump(out/'changes.json',[it for it in items if it['key'] in changed])
    dumpsources={x['source'] for v in d['growth']+d['intensity'] for r in v['rows'] for x in r['inputs']}
    require(all(re.fullmatch('https://www[.]sec[.]gov/Archives/edgar/data/[a-zA-Z0-9_./-]+',u) for u in dumpsources),'Unexpected source URL')
    with (out/'growth.csv').open('w',newline='') as f:
        w=csv.writer(f);w.writerow(['period','company','prior_usd','current_usd','change_usd','share_pct','combined_index_prior_100','combined_growth_pct','prior_source','current_source'])
        for q in d['growth']:
            for v in q['rows']:w.writerow([q['label'],v['name'],v['prior'],v['current'],v['change'],v['share'],q['index'],q['growth'],*[x['source'] for x in v['inputs']]])
    with (out/'intensity.csv').open('w',newline='') as f:
        w=csv.writer(f);w.writerow(['year','ticker','rank','expense_usd','revenue_usd','intensity_pct','panel_median_pct','expense_source','revenue_source'])
        for a in d['intensity']:
            for i,v in enumerate(a['rows']):w.writerow([a['year'],v['ticker'],i+1,*[x['usd'] for x in v['inputs']],v['pct'],a['median'],*[x['source'] for x in v['inputs']]])
    page="""<!doctype html><html lang="en"><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1">
<title>ADSN Research | Editorial review</title><style>
*{box-sizing:border-box}body{background:#f7efdf;color:#102543;font:17px/1.48 Arial,sans-serif;margin:4vw auto;width:min(92%,1140px)}header{border-bottom:4px solid;padding-bottom:18px}h1{font-size:clamp(38px,6vw,80px);letter-spacing:-.06em;margin:0;line-height:1}h2{letter-spacing:-.04em;margin-bottom:8px}strong,a{color:#b31917}a{font-weight:bold;text-underline-offset:4px;margin-right:14px}main{display:grid;grid-template-columns:1fr 1fr;gap:36px;margin-block:30px}img{width:100%;display:block}article{min-width:0}section{border-top:2px solid}table{width:100%;text-align:left;border-collapse:collapse}td,th{padding:7px;border-bottom:1px solid #11254433}td+td,th+th{text-align:right}summary{cursor:pointer;font-weight:bold}small{letter-spacing:.08em;font-weight:bold}
@media(max-width:690px){main{grid-template-columns:1fr}table{font-size:14px}}
</style><header><small>ADSN &nbsp; / &nbsp; RESEARCH &nbsp; / &nbsp; PRIVATE REVIEW</small><h1>Earnings desk</h1><p>Open a graphic for the full image. Check source data and draft copy before distribution.</p>
<a href="data.json">Source data</a><a href="growth.csv">Growth CSV</a><a href="intensity.csv">Intensity CSV</a><a href="drafts.md">Editorial drafts</a></header><main>"""
    drafts=[];lead=[]
    for i,it in enumerate(items):
        slug=it['series'].lower().replace(' ','-');url=it['url'];txt=it['text'];s=it['series']
        links=' '.join(f'<a href="{slug}-{fmt}.{ext}">{name}</a>' for fmt,name,ext in [('feed','Feed','png'),('story','Story','png'),('wide','Wide','png'),('og','OG','png'),('embed','Embed','html')])
        page+=f'<article><a style="margin:0" href="{slug}-feed.png"><img alt="{esc(txt)}" src="{slug}-feed.png"></a><h2>{s}</h2>{links}<p>{esc(txt)}</p><a href="{url}">Check the benchmark ↗</a></article>'
        question=['Where did the next dollar of advertising go?','Which grew more in dollars, one platform or its two rivals combined?','Which companies put the largest share of revenue into ads?','How fast is the ad business growing?'][i]
        take=['A bigger slice of growth can coexist with a smaller share of total sales. Compare the two before calling a market leader.','Dollar gains capture scale. Compare percentage growth separately to see which business grew fastest.','A high ratio tells us how much a company spent relative to sales. It says nothing about how many sales the spending caused.','Start with the combined year-over-year rate. Then check each company’s contribution to see which one moved the total.'][i]
        draft=f'## {s} · {it["period"]}\n\n### ADSN Daily candidate\n\n{question}\n\n{txt}\n\n**ADSN’s take** — {take}\n\n[See the data]({url})\n\n### LinkedIn\n\n{question}\n\n{txt}\n\n{take}\n\n{url}\n\n### X\n\n{txt}\n\n{url}\n\n### Alt text\n\n{txt}\n'
        drafts.append(draft)
        if it['key'] in changed:lead.append(draft)
    page+='</main><section><h2>Ad Growth Index</h2><p>'+esc(d['methods']['index'])+'</p><table><tr><th>Period</th><th>Ad sales</th><th>Index</th><th>YoY</th></tr>'
    for q in reversed(d['growth']):
        page+=f"<tr><td>{q['label']}</td><td>{bn(q['current'])}</td><td>{q['index']:.1f}</td><td>{q['growth']:.1f}%</td></tr>"
    page+='</table><h2>Share of Growth</h2><p>'+esc(d['methods']['share'])+'</p>'
    for q in reversed(d['growth']):
        page+=f"<details><summary>{q['label']} · {bn(q['net'])} net change</summary>"
        for v in q['rows']:
            share='n/a' if v['share'] is None else f"{v['share']:.1f}%"
            page+=f"<p>{v['name']} · {share} &nbsp; "+' → '.join(f'<a href="{x["source"]}">{bn(x["usd"])}</a>' for x in v['inputs'])+'</p>'
        page+='</details>'
    page+='<h2>Advertising intensity</h2><p>'+esc(d['methods']['intensity'])+'</p>'
    for a in reversed(d['intensity']):
        page+=f"<details><summary>{a['year']} · Median {a['median']:.2f}%</summary>"
        for v in a['rows']:page+=f'<p><a href="{v["inputs"][0]["source"]}">{esc(v["name"])}</a> {v["pct"]:.2f}%</p>'
        page+='</details>'
    (out/'index.html').write_text(page+'</section></html>')
    (out/'drafts.md').write_text('# ADSN editorial review\n\nChoose one angle per story. The three growth graphics cover overlapping evidence. Verify every destination before release.\n\n'+'\n'.join(drafts))
    (out/'homepage.json').write_text(json.dumps(dict(headline=items[0]['text'],source=items[0]['url'],image='by-the-numbers-og.png',period=items[0]['period'],status='draft'),indent=2))
    if lead:
        mail=EmailMessage(policy=SMTP);mail['Subject']='ADSN Research | Review only | '+items[0]['period']
        mail['X-Unsent']='1'
        mail.set_content('For editorial review only. No automatic publication.\n\n'+'\n'.join(lead))
        for it in items:
            if it['key'] in changed:
                f=out/(it['series'].lower().replace(' ','-')+'-og.png')
                mail.add_attachment(f.read_bytes(),maintype='image',subtype='png',filename=f.name)
        (out/'review.eml').write_bytes(mail.as_bytes())
def main():
    import argparse,tempfile,shutil
    parser=argparse.ArgumentParser()
    parser.add_argument('--out',type=Path,default=ROOT/'review')
    parser.add_argument('--previous',type=Path,help='Prior successful review folder')
    args=parser.parse_args()
    out=args.out.resolve()
    require(not out.exists(),'Use a fresh output directory')
    d=build(json.loads(IN.read_text())['observations']);items=stories(d)
    old=set()
    if args.previous:
        previous=json.loads((args.previous/'data.json').read_text())
        for key,field in [('growth','label'),('intensity','year')]:
            rows={r[field]:r for r in d[key]}
            for r in previous[key]:require(rows.get(r[field])==r,'Historical change needs editorial review')
        old={r['key'] for r in json.loads((args.previous/'manifest.json').read_text())}
    changed={v['key'] for v in items}-old
    out.parent.mkdir(parents=True,exist_ok=True)
    with tempfile.TemporaryDirectory(dir=out.parent) as tmp:
        folder=Path(tmp)/'output';folder.mkdir()
        render(folder,d,items);bundle(folder,d,items,changed)
        require(len(list(folder.glob('*.png')))==16,'Missing artwork')
        folder.rename(out)
    print(len(changed),'new cards. Review bundle at',out)
if __name__=='__main__':main()
