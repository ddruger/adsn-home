from trailing import build, windows,render
import json,unittest
from pathlib import Path
class TestTrailing(unittest.TestCase):
 def test_windows(self):
    def row(start,end,amount,period='quarter'):
        return dict(start=start,end=end,usd=amount,period=period,metric='ad_revenue',ticker='X',url='path',source='source')
    fy=row('2025-01-01','2025-12-31',100,'annual')
    q1=row('2025-01-01','2025-03-31',15)
    q2=row('2025-04-01','2025-06-30',25)
    a=row('2026-01-01','2026-03-31',35)
    b=row('2026-04-01','2026-06-30',45)
    key=('X','ad_revenue','2025-07-01','2026-06-30')
    self.assertEqual(windows([fy,q1,q2,a,b])[key]['usd'],140)
    self.assertNotIn(key,windows([fy,q1,a,b]))
    self.assertNotIn(key,windows([fy,q1,q2,b]))
    self.assertFalse(windows([row('2024-12-26','2025-12-31',120,'annual')]))
    quarters=[row('2025-07-01','2025-09-30',30),row('2025-10-01','2025-12-31',30),a,b]
    self.assertEqual(windows(quarters)[key]['usd'],140)
 def test_actual(self):
    rows=build(json.loads(Path('answers/earnings/data.json').read_text())['observations'])
    self.assertTrue({'ad_revenue','sales_marketing','ad_expense'} <= {r['metric'] for r in rows})
    html,_=render(rows)
    for r in rows:
        self.assertIn(r['url'].split('#')[1],html)
        for x in r['companies']:
            for item in (x['amount'],x['base']):
                if item:self.assertEqual(item['usd'],sum(t['usd']*t['sign'] for t in item['inputs']))
if __name__=='__main__':unittest.main()
