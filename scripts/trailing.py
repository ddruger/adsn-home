"""ADSN trailing results. Only exact, contiguous reporting windows qualify."""
from datetime import date, timedelta
from collections import defaultdict
from html import escape
from fractions import Fraction

DAY=timedelta(days=1)
URL='https://theadsn.com/answers/benchmarks/trailing-12-months/'
metrics={
    'ad_revenue':('Ad revenue',None),
    'ad_expense':('Advertising expense','revenue'),
    'sales_marketing':('Sales and marketing','revenue'),
    'marketing':('Marketing expense','revenue'),
    'marketing_ads':('Marketing and advertising','revenue'),
    'youtube_ads':('YouTube’s share of Google ads','ad_revenue')
}

def windows(obs):
    by=defaultdict(dict)
    for x in obs:
        a,b=map(date.fromisoformat,(x['start'],x['end']))
        if a>b or x['period'] not in ('annual','quarter'): continue
        by[x['ticker'],x['metric']][a,x['period']]=x
    results={}
    for (ticker,metric),items in by.items():
        def save(parts):
            first=str(date.fromisoformat(parts[-2][1]['end'])+DAY) if len(parts)>1 and parts[-2][0]<0 else parts[0][1]['start']
            last=parts[-1][1]['end']
            a,b=map(date.fromisoformat,(first,last))
            if (b-a).days+1 not in (364,365,366):return
            if (b-a).days+1!=364 and (b+DAY).isoformat()!=str(a.year+1)+first[4:]:return
            total=sum(sign*x['usd'] for sign,x in parts)
            if total<0:return
            k=(ticker,metric,first,last)
            if k not in results or len(parts)<len(results[k]['inputs']):
                results[k]=dict(usd=total,inputs=[dict(sign=s,url=x['url'],source=x['source'],start=x['start'],end=x['end'],usd=x['usd']) for s,x in parts])
        quarters={date.fromisoformat(x['start']):x for x in items.values() if x['period']=='quarter'}
        for start in quarters:
            seq=[]
            while start in quarters and len(seq)<4:
                q=quarters[start]
                seq.append((1,q))
                start=date.fromisoformat(q['end'])+DAY
            if len(seq)==4:save(seq)
        for fy in items.values():
            if fy['period']!='annual':continue
            save([(1,fy)])
            old=date.fromisoformat(fy['start'])
            new=date.fromisoformat(fy['end'])+DAY
            parts=[(1,fy)]
            for i in range(3):
                if old not in quarters or new not in quarters:break
                q,r=quarters[old],quarters[new]
                old=date.fromisoformat(q['end'])+DAY
                new=date.fromisoformat(r['end'])+DAY
                if old.isoformat()!=str(new.year-1)+new.isoformat()[4:]:break
                parts.extend([(-1,q),(1,r)])
                # The surviving portion of the fiscal year begins after the removed quarters.
                save(parts)
    return results

def build(obs):
    names={x['ticker']:x['company'] for x in obs}
    totals=windows(obs)
    groups=defaultdict(list)
    for (ticker,m,start,end),x in totals.items():
        if m not in metrics:continue
        denom=metrics[m][1]
        y=totals.get((ticker,denom,start,end))
        if denom and (not y or y['usd']<=0):continue
        groups[m,start,end].append(dict(ticker=ticker,company=names[ticker],amount=x,base=y if denom else None))
    rows=[]
    for m,(label,denom) in metrics.items():
        periods=sorted([(b,a,group) for (metric,a,b),group in groups.items() if metric==m and len(group)>=(1 if m=='youtube_ads' else 2)],reverse=True)
        if not periods:continue
        b,a,group=periods[0]
        if m=='ad_revenue' and len(group)<3:
            complete=[r for r in periods if len(r[2])==3]
            if complete:b,a,group=complete[0]
        def score(x):return Fraction(x['amount']['usd'],x['base']['usd'] if denom else 1)
        group.sort(key=lambda x:(-score(x),x['ticker']))
        for i,x in enumerate(group):
            x['rank']=group[i-1]['rank'] if i and score(x)==score(group[i-1]) else i+1
            if denom:x['share_pct']=round(float(score(x)*100),5)
        anchor=m.replace('_','-')
        leader=group[0]
        if m=='youtube_ads':summary=f"YouTube accounted for {leader['share_pct']:.2f}% of Google’s ad revenue."
        elif denom:summary=f"{leader['company']} ranked first among {len(group)} companies at {leader['share_pct']:.2f}% of revenue."
        else:summary=f"{leader['company']} led the {len(group)} platforms with ${leader['amount']['usd']/1e9:,.2f}B in ad revenue."
        rows.append(dict(period='ttm',metric=m,label=label,start=a,end=b,companies=group,answer=summary,url=URL+'#'+anchor))
    return rows

def render(rows):
    method=('We add four consecutive quarters or use the last full fiscal year plus the new quarters minus the same quarters a year earlier. At year-end we use the annual result. We accept 12 calendar months or 52 weeks and exclude 53-week totals. Only companies with matching start and end dates enter the same ranking. Expense rankings use total expense divided by total revenue over that period. Coverage can change as filings arrive. Sales and marketing can include payroll and other costs beyond advertising.')
    body='<style>summary{cursor:pointer;font-weight:700;padding:12px 0;color:#ae1615}main section{border-top:2px solid;margin-top:32px;padding-top:20px}main section h2{margin:0 0 12px}tbody tr:first-child{background:#1125440c}main details{overflow-wrap:anywhere}@media(max-width:540px){main table{font-size:13px}main td,main th{padding:10px 3px}main td:first-child{overflow-wrap:anywhere}}</style><nav aria-label="Ranking categories">'+''.join(f'<a href="#{r["url"].split("#")[1]}">{r["label"]}</a>' for r in rows)+'</nav>'
    for r in rows:
        m=r['metric']
        youtube=m=='youtube_ads'
        ratio=metrics[m][1]
        anchor=r['url'].split('#')[1]
        fmt=lambda d:date.fromisoformat(d).strftime('%b %d, %Y').replace(' 0',' ')
        money=lambda x:f"${x['usd']/1e9:,.3f}B"
        body+=f'<section id="{anchor}"><h2>{r["label"]}</h2><strong>{fmt(r["start"])} – {fmt(r["end"])}</strong><p>{escape(r["answer"])}</p>'
        if m=='ad_expense':
            body+='<p>Standalone ad expense is often disclosed only annually. See the <a href="/answers/benchmarks/advertising-intensity/">12-company calendar-year comparison</a> for broader coverage.</p>'
        body+='<div class="scroll"><table><thead><tr><th>'+('Business' if youtube else 'Rank · Company')+'</th><th>'+('YouTube ads' if youtube else 'Expense' if ratio else 'Ad revenue')+'</th>'
        if ratio:body+='<th>'+('Google ads' if youtube else 'Revenue')+'</th><th>Share</th>'
        body+='</tr></thead><tbody>'
        sources=[]
        for x in r['companies']:
            name=escape(x['company'])
            body+='<tr><td>'+('YouTube' if youtube else str(x['rank'])+'. '+name)+'</td><td>'+money(x['amount'])+'</td>'
            if ratio:body+=f'<td>{money(x["base"])}</td><td><strong>{x["share_pct"]:.2f}%</strong></td>'
            body+='</tr>'
            for title,key in [(r['label'] if not youtube else 'YouTube ads','amount'),('Google ads' if youtube else 'Revenue','base')]:
                if not x[key]:continue
                terms=' '.join(('−' if v['sign']<0 else '+' if i else '')+f' <a href="{escape(v["source"])}">{v["end"]} ({money(v)})</a>' for i,v in enumerate(x[key]['inputs']))
                sources.append(f'<p><b>{name} · {title}</b><br>{terms}</p>')
        body+='</tbody></table></div><details><summary>Calculation and SEC filings</summary><small>'+''.join(sources)+'</small></details></section>'
    return body+'<section id="method"><h2>How ADSN calculated it</h2><p>'+method+'</p></section>',method
