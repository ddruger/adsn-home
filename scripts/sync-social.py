"""Pull public ADSN posts using authorized read APIs. Never logs response bodies/tokens.

Disabled until configured and live-tested. API errors leave the last archive intact.
Unrelated personal posts and private API records are never persisted.
"""
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urlencode, quote, urlparse
from urllib.request import Request, build_opener, HTTPRedirectHandler
from urllib.error import HTTPError
import json
import os
import re
import sys

ROOT = Path(__file__).resolve().parents[1]
RELEVANCE = re.compile(r'\bADSN\b|\btheadsn\b|\bthe_adsn\b|\badsnventures\b', re.I)
FIELDS = 'id,text,created_at,note_post,conversation_id,entities'

class SyncError(Exception): pass
class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        raise SyncError('API redirect rejected')

class Client:
    def __init__(self, limit): self.remaining=limit
    def get(self, account, path, params=None, missing_ok=False):
        if self.remaining <= 0: raise SyncError('Request budget reached; archive unchanged')
        self.remaining-=1
        host='api.x.com' if account['platform']=='x' else 'api.linkedin.com'
        if not path.startswith('/') or path.startswith('//'): raise SyncError('Invalid API path')
        url='https://'+host+path+('?' + urlencode(params) if params else '')
        token=os.environ.get(account['token_env'])
        if not token: raise SyncError('Missing authorized API token for '+account['key'])
        headers={'Authorization':'Bearer '+token,'Accept':'application/json'}
        if account['platform']=='linkedin':
            version=os.environ.get('LINKEDIN_API_VERSION','')
            if not re.fullmatch(r'20\d{4}',version): raise SyncError('Set a supported LINKEDIN_API_VERSION')
            headers.update({'Linkedin-Version':version,'X-Restli-Protocol-Version':'2.0.0'})
        try:
            with build_opener(NoRedirect).open(Request(url,headers=headers),timeout=25) as r:
                return json.load(r)
        except HTTPError as e:
            if e.code == 404 and missing_ok: return None
            raise SyncError(f'{account["key"]}: API returned HTTP {e.code}; archive unchanged') from None
        except (OSError, ValueError):
            raise SyncError(account['key']+': API read failed; archive unchanged') from None

def eligible(account, text):
    return account['scope']=='official' or bool(RELEVANCE.search(text))

def timestamp(ms):
    return datetime.fromtimestamp(ms/1000,timezone.utc).isoformat().replace('+00:00','Z') if ms else None

def normalize(account, raw):
    platform=account['platform']; source_id=raw.get('id','')
    if platform=='linkedin':
        if raw.get('author')!=account['source_id']: raise SyncError('LinkedIn author mismatch')
        if raw.get('visibility')!='PUBLIC' or raw.get('lifecycleState')!='PUBLISHED': return None
        if raw.get('distribution',{}).get('feedDistribution')!='MAIN_FEED': return None
        if raw.get('reshareContext'): return None
        match=re.fullmatch(r'urn:li:(?:share|ugcPost):(\d+)',source_id)
        if not match: raise SyncError('Unsupported LinkedIn post ID')
        suffix=match[1]; text=raw.get('commentary',''); date=timestamp(raw.get('publishedAt'))
        url='https://www.linkedin.com/feed/update/'+source_id+'/'
        changed=timestamp(raw.get('lastModifiedAt'))
    else:
        author=raw.get('author_id')
        if author!=account['source_id']: raise SyncError('X author mismatch')
        if raw.get('withheld'): return None
        if not re.fullmatch(r'\d+',source_id): raise SyncError('Unsupported X post ID')
        if any(r.get('type')=='retweeted' for r in raw.get('referenced_tweets',raw.get('referenced_posts',[]))): return None
        suffix=source_id; text=raw.get('note_post',raw.get('note_tweet',{})).get('text') or raw.get('text','')
        date=raw.get('created_at'); changed=None
        # Expand URL entities as literal text, without fetching linked destinations.
        entities=raw.get('note_post',{}).get('entities') or raw.get('entities',{})
        for link in entities.get('urls',[]):
            expanded=link.get('expanded_url','')
            if expanded.startswith(('https://','http://')) and link.get('url'):
                text=text.replace(link['url'],expanded)
        url='https://x.com/i/web/status/'+source_id
    if not text.strip() or not eligible(account,text): return None
    return {'id':platform+'-'+suffix,'status':'published','platform':'X' if platform=='x' else 'LinkedIn',
            'title':text.splitlines()[0][:150],'author':account['author'],'published_at':date,
            'source_url':url,'text':text,'image_url':None,'image_alt':None,'image_transcription':None,
            'provenance':'Public caption retrieved from the authorized '+('X' if platform=='x' else 'LinkedIn')+' API. Media transcription is not included.',
            'sync_account':account['key'],'source_id':source_id,'source_updated_at':changed,
            'conversation_id':raw.get('conversation_id'),'media_status':'See original post for media'}

def latest(client, account, max_pages):
    result=[]; cursor=None; start=0
    for _ in range(max_pages):
        if account['platform']=='x':
            params={'max_results':100,'post.fields':FIELDS,'expansions':'author_id','user.fields':'id,protected','exclude':'retweets'}
            if cursor: params['pagination_token']=cursor
            data=client.get(account,'/2/users/'+account['source_id']+'/tweets',params)
            if data.get('errors'): raise SyncError(account['key']+': incomplete timeline response')
            users=data.get('includes',{}).get('users',[])
            if data.get('data') and not any(u.get('id')==account['source_id'] and u.get('protected') is False for u in users):
                raise SyncError('Cannot verify public X author')
            result.extend(data.get('data',[])); cursor=data.get('meta',{}).get('next_token')
            if not cursor: break
        else:
            data=client.get(account,'/rest/posts',{'author':account['source_id'],'q':'author','count':100,'start':start,'sortBy':'LAST_MODIFIED','viewContext':'READER'})
            result.extend(data.get('elements',[]))
            # Short pages may still have a next page. Follow only the returned offset.
            next_links=[l for l in data.get('paging',{}).get('links',[]) if l.get('rel')=='next']
            if not next_links: break
            from urllib.parse import parse_qs
            target=urlparse(next_links[0]['href'])
            if target.hostname not in (None,'api.linkedin.com'): raise SyncError('Unexpected pagination origin')
            next_start=parse_qs(target.query).get('start',[''])[0]
            if not next_start.isdigit() or int(next_start)<=start: raise SyncError('Unexpected pagination offset')
            start=int(next_start)
    return result

def existing_post(client, account, source_id):
    if account['platform']=='linkedin':
        return client.get(account,'/rest/posts/'+quote(source_id,safe=''),{'viewContext':'READER'},missing_ok=True)
    data=client.get(account,'/2/tweets/'+source_id,{'post.fields':FIELDS,'expansions':'author_id','user.fields':'id,protected'},missing_ok=True)
    if data is None: return None
    if data.get('errors'): raise SyncError('Incomplete X lookup; archive unchanged')
    if not data.get('data'): raise SyncError('Missing X lookup data; archive unchanged')
    users=data.get('includes',{}).get('users',[])
    matches=[u for u in users if u.get('id')==account['source_id']]
    if not matches or not isinstance(matches[0].get('protected'),bool):
        raise SyncError('Cannot verify public X author; archive unchanged')
    if matches[0]['protected']: return None
    return data['data']

def update_records(records, account, raw_posts, rechecked):
    output={r['id']:r for r in records}
    for old_id, raw in rechecked:
        old=output.get(old_id)
        if not old or old.get('sync_account')!=account['key']: continue
        if raw is None:
            del output[old_id]
        else:
            new=normalize(account,raw)
            if new:
                del output[old_id];output[new['id']]=new
            else: del output[old_id]
    for raw in raw_posts:
        new=normalize(account,raw)
        if new:
            old=output.get(new['id'],{})
            # Do not retain stale media after edits; the API record is authoritative.
            if old.get('sync_account') and old['sync_account']!=account['key']: raise SyncError('Post account conflict')
            output[new['id']]=new
        else:
            for key,old in list(output.items()):
                if old.get('sync_account')==account['key'] and old.get('source_id')==raw.get('id'):
                    del output[key]
    return sorted(output.values(),key=lambda r:(r.get('published_at') or '',r['id']),reverse=True)

def run():
    config=json.loads((ROOT/'content/social-accounts.json').read_text())
    if not config.get('enabled'): print('Social sync disabled: account authorization and live verification required.');return
    accounts=config['accounts']
    for a in accounts:
        if a['author'] not in ('ADSN','James Borow','Daniel Druger') or a['scope'] not in ('official','related'):
            raise SyncError('Account scope needs verification')
        if (a['author']=='ADSN') != (a['scope']=='official'): raise SyncError('Incorrect account scope')
        if a['platform'] not in ('x','linkedin'): raise SyncError('Unsupported platform')
        expected=r'\d+' if a['platform']=='x' else r'urn:li:(?:organization|person):[\w-]+'
        if not re.fullmatch(expected,a.get('source_id') or ''): raise SyncError('Verify source ID for '+a['key'])
        if not a.get('profile_url'): raise SyncError('Verify profile URL for '+a['key'])
        if not os.environ.get(a['token_env']): raise SyncError('Missing token for '+a['key'])
    client=Client(config['max_requests'])
    target=ROOT/'content/social-posts.json';data=json.loads(target.read_text())
    state_file=ROOT/'content/social-sync-state.json'
    state=json.loads(state_file.read_text()) if state_file.exists() else {}
    for a in accounts:
        posts=latest(client,a,config['max_pages_per_account'])
        old=sorted([r for r in data['posts'] if r.get('sync_account')==a['key']],key=lambda r:r['id'])
        cursor=state.get(a['key'],0) % max(1,len(old))
        selected=(old[cursor:]+old[:cursor])[:config['reconcile_per_account']]
        checked=[(r['id'],existing_post(client,a,r['source_id'])) for r in selected]
        data['posts']=update_records(data['posts'],a,posts,checked)
        state[a['key']]=(cursor+len(selected)) % max(1,len(old))
    # No disk writes occur until all API reads and validation succeed.
    temp=target.with_suffix('.tmp');temp.write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n');temp.replace(target)
    state_file.write_text(json.dumps(state,sort_keys=True)+'\n')
    print('Social captions synchronized. Requests used:',config['max_requests']-client.remaining)

if __name__=='__main__':
    try: run()
    except SyncError as e: print(str(e),file=sys.stderr);sys.exit(1)
