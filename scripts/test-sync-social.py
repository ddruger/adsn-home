import copy
import importlib.util
import json
import os
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

spec=importlib.util.spec_from_file_location('sync',Path(__file__).with_name('sync-social.py'))
sync=importlib.util.module_from_spec(spec);spec.loader.exec_module(sync)
A={'key':'james-x','platform':'x','author':'James Borow','scope':'related','source_id':'42','profile_url':'https://x.com/test','token_env':'TEST_TOKEN'}
X={'id':'123','author_id':'42','text':'ADSN episode','created_at':'2026-12-19T12:00:00Z'}
L={'key':'adsn-linkedin','platform':'linkedin','author':'ADSN','scope':'official','source_id':'urn:li:organization:42','token_env':'TEST_TOKEN'}
LI={'id':'urn:li:share:123','author':L['source_id'],'commentary':'An ADSN post','publishedAt':1797681600000,'lifecycleState':'PUBLISHED','visibility':'PUBLIC','distribution':{'feedDistribution':'MAIN_FEED'}}

class SyncTests(unittest.TestCase):
    def test_personal_scope(self):
        self.assertIsNone(sync.normalize(A,{**X,'text':'My family trip'}))
        self.assertEqual(sync.normalize(A,X)['author'],'James Borow')
        self.assertIsNone(sync.normalize(A,{**X,'referenced_tweets':[{'type':'retweeted','id':'9'}]}))
        with self.assertRaises(sync.SyncError):sync.normalize(A,{**X,'author_id':'99'})
    def test_long_post_and_expanded_link(self):
        raw={**X,'text':'truncated','note_post':{'text':'ADSN full caption https://t.co/example','entities':{'urls':[{'url':'https://t.co/example','expanded_url':'https://theadsn.com/IRL/'}]}}}
        self.assertEqual(sync.normalize(A,raw)['text'],'ADSN full caption https://theadsn.com/IRL/')
    def test_only_public_linkedin(self):
        self.assertIsNotNone(sync.normalize(L,LI))
        for change in [{'visibility':'CONNECTIONS'},{'lifecycleState':'DRAFT'},{'distribution':{'feedDistribution':'NONE'}},{'reshareContext':{'parent':'other'}}]:
            self.assertIsNone(sync.normalize(L,{**LI,**change}))
    def test_edits_deletions_and_deduplication(self):
        original=sync.normalize(A,X)
        edited={**X,'text':'ADSN edited caption'}
        records=sync.update_records([original],A,[edited,edited],[])
        self.assertEqual(len(records),1);self.assertEqual(records[0]['text'],edited['text'])
        self.assertEqual(sync.update_records(records,A,[],[(original['id'],None)]),[])
        self.assertEqual(sync.update_records(records,A,[{**X,'text':'Unrelated personal edit'}],[]),[])
    def test_short_linkedin_page_paginates(self):
        class Fake:
            calls=[]
            def get(self,a,path,params):
                self.calls.append(params['start'])
                return {'elements':[LI],'paging':{'links':[{'rel':'next','href':'https://api.linkedin.com/rest/posts?start=100'}] if params['start']==0 else []}}
        fake=Fake();sync.latest(fake,L,3);self.assertEqual(fake.calls,[0,100])
    def test_api_failure_writes_nothing(self):
        with tempfile.TemporaryDirectory() as folder:
            root=Path(folder);(root/'content').mkdir()
            (root/'content/social-accounts.json').write_text(json.dumps({'enabled':True,'max_requests':60,'max_pages_per_account':2,'reconcile_per_account':5,'accounts':[A]}))
            target=root/'content/social-posts.json';before=json.dumps({'posts':[sync.normalize(A,X)]});target.write_text(before)
            with patch.object(sync,'ROOT',root),patch.dict(os.environ,{'TEST_TOKEN':'fixture'}),patch.object(sync.Client,'get',side_effect=sync.SyncError('HTTP 429')):
                with self.assertRaises(sync.SyncError):sync.run()
            self.assertEqual(target.read_text(),before)
            self.assertFalse((root/'content/social-sync-state.json').exists())

if __name__=='__main__': unittest.main()
