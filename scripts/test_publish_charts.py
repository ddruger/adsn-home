import json, unittest
from publish_charts import render, manifest, pages

class TestCharts(unittest.TestCase):
    def test_rotation(self):
        old=json.loads(manifest.read_text())
        first=old[0]["cards"][0]
        new=dict(first,src='/research/graphics/test-1.png',title='Sample & test')
        batch=dict(id='test-1',cards=[new])
        out=render([batch]+old)
        for p in pages:
            self.assertIn('Sample &amp; test',out[p])
            self.assertNotIn("Full-size image",out[p])
            self.assertIn('class="chart-art" href="'+first['source']+'"',out[p])
            self.assertNotIn('class="chart-art" href="/research/graphics/',out[p])
            self.assertIn('srcset="/research/graphics/test-1-400.webp 400w, /research/graphics/test-1-720.webp 720w"',out[p])
            self.assertEqual(out[p].count('class="chart-art"'),4 if p!=pages[-1] else sum(len(b['cards']) for b in old)+1)
        self.assertEqual(out[pages[0]].count('loading="eager"'), 0)
        self.assertEqual(out[pages[1]].count('loading="eager"'), 1)
        source = manifest.parent.parent / first['source'].split('#')[0].strip('/') / 'index.html'
        self.assertIn('/research/graphics/test-1-720.webp',out[source])
        fourth=[c for b in old for c in b['cards']][3]['src'].rsplit('.',1)[0]+'-400.webp'
        self.assertNotIn(fourth,out[pages[0]])
        self.assertIn(fourth,out[pages[-1]])
        with self.assertRaises(ValueError):
            render([batch,batch]+old)
        with self.assertRaises(ValueError):
            render([dict(id='test-2',cards=[first])]+old)
        for p,html in render(old).items():
            self.assertEqual(html,p.read_text())

if __name__=="__main__":
    unittest.main()
