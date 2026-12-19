"""Check public text parity, safe rendering, private-record exclusion and removals."""
import importlib.util
import json
from pathlib import Path
import tempfile
import unittest
import xml.etree.ElementTree as ET

spec=importlib.util.spec_from_file_location('archive',Path(__file__).with_name('build-social-archive.py'))
archive=importlib.util.module_from_spec(spec);spec.loader.exec_module(archive)

class ArchiveTests(unittest.TestCase):
    def test_publication_boundary_and_text(self):
        source=json.loads((archive.ROOT/'content/social-posts.json').read_text())
        with tempfile.TemporaryDirectory() as folder:
            root=Path(folder);(root/'content').mkdir()
            public={**source['posts'][0],'text':'Literal <script> & "caption"\nLine two'}
            private={**source['posts'][1],'status':'draft','text':'DO NOT PUBLISH'}
            data=root/'content/social-posts.json'
            data.write_text(json.dumps({'posts':[public,private]}))
            previous_root,previous_out=archive.ROOT,archive.OUT
            try:
                archive.ROOT=root;archive.OUT=root/'posts';archive.build()
                html=(archive.OUT/public['id']/'index.html').read_text()
                self.assertIn('Literal &lt;script&gt;',html)
                self.assertNotIn('<script> &',html)
                self.assertNotIn('datePublished',html)
                self.assertFalse((archive.OUT/private['id']).exists())
                catalog=json.loads((archive.OUT/'index.json').read_text())
                self.assertEqual(catalog['posts'][0]['text'],public['text'])
                self.assertFalse(catalog['complete_history'])
                self.assertEqual(ET.parse(archive.OUT/'feed.xml').findtext('./channel/item/description'),public['text'])
                self.assertNotIn('/imran/',(root/'sitemap.xml').read_text())
                data.write_text(json.dumps({'posts':[]}));archive.build()
                self.assertFalse((archive.OUT/public['id']).exists())
            finally: archive.ROOT,archive.OUT=previous_root,previous_out

if __name__=='__main__': unittest.main()
