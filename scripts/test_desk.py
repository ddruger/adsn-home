import unittest,json
from desk import build,stories,IN,window,ROOT
class Audit(unittest.TestCase):
    def setUp(self):
        self.obs=json.loads(IN.read_text())['observations']
    def test_duplicate(self):
        with self.assertRaises(ValueError):build(self.obs+self.obs[:1])
    def test_source(self):
        x=window(build(self.obs))[-1]['rows'][0]['inputs'][0]
        x['source']='https://example.com/incorrect'
        with self.assertRaises(ValueError):build(self.obs)
    def test_late(self):
        q=window(build(self.obs))[-1]
        self.obs.remove(q['rows'][0]['inputs'][1])
        try:d=build(self.obs)
        except ValueError as e:
            self.assertIn(str(e),['Incomplete series','Insufficient coverage in trend']);return
        self.assertNotEqual(window(d)[-1]['label'],q['label'])
    def test_annual(self):
        d=build([x for x in self.obs if x['period']=='annual'])
        self.assertIn('annual-',stories(d)[0]['url'])
    def test_math(self):
        d=build(self.obs)
        for q in d['growth']:
            if q['net']>0:self.assertAlmostEqual(sum(c['share'] for c in q['rows']),100)
            self.assertAlmostEqual(q['index']-100,q['growth'])
        for a in d['intensity']:
            self.assertEqual(len(a['rows']),12)
            self.assertAlmostEqual((a['rows'][5]['pct']+a['rows'][6]['pct'])/2,a['median'])
        self.assertEqual(stories(d),stories(build(self.obs[::-1])))
        for name,key,field in [('ad-growth','growth','net_growth_usd'),('advertising-intensity','intensity','median_pct')]:
            p=ROOT/'answers/benchmarks'/name/'data.json'
            if p.exists():
                for row in json.loads(p.read_text())['observations']:
                    matches=[x for x in d[key] if x.get('end',str(x['year'])+'-12-31')==row['end'] and bool(x.get('q'))==(row['period']=='quarter')]
                    self.assertTrue(matches)
                    v=matches[0]
                    self.assertEqual(row[field],v['net'] if key=='growth' else round(v['median'],4))
if __name__=='__main__':unittest.main()
