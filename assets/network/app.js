const fallback={"videos":[{"id":"waS8fSQKn3k","title":"30 Minutes: Imagination & Creativity 100x The Value Of Marketers In An AI World","published":"2026-12-17T19:51:00+00:00"},{"id":"371zqhLL3DA","title":"30 Minutes: 95% of people don't pay for AI, Andrea Tortella put up $1.5M so you never have to","published":"2026-12-14T21:06:25+00:00"},{"id":"xGXLG3WE2HQ","title":"30 Minutes | Yahoo's Comeback and the Power of Daily Habits","published":"2026-12-08T13:30:38+00:00"},{"id":"knskHaCsY1E","title":"ADSN Rundown | Meta's Play for The Hardware Crown and New Media: Small TAM, Big Influence","published":"2026-12-07T13:30:38+00:00"}],"shows":{"rundown":{"id":"knskHaCsY1E","title":"ADSN Rundown | Meta's Play for The Hardware Crown and New Media: Small TAM, Big Influence","published":"2026-12-07T13:30:38+00:00"},"ladies":{"id":"ASEYVgCY1YM","title":"Run-on-Ones, Career Advisors, and Unlimited PTO | Ladies Who Launch","published":"2026-10-20T13:00:15+00:00"},"thirty":{"id":"waS8fSQKn3k","title":"30 Minutes: Imagination & Creativity 100x The Value Of Marketers In An AI World","published":"2026-12-17T19:51:00+00:00"}}};
const $=sel=>document.querySelector(sel);
const names={
waS8fSQKn3k:['30 Minutes','Why creativity matters more in the age of AI with Varunram Ganesh'],
'371zqhLL3DA':['30 Minutes','Andrea Tortella bet $1.5M that you’ll never pay for AI'],
xGXLG3WE2HQ:['30 Minutes','Yahoo’s comeback and the power of daily habits'],
knskHaCsY1E:['The Rundown','Meta’s play for the hardware crown'],
ASEYVgCY1YM:['Ladies Who Launch','Run-on-ones, career advisors and unlimited PTO']};
const local=new Set(Object.keys(names));
const title=v=>names[v.id]||[/rundown/i.test(v.title)?'The Rundown':/ladies who launch/i.test(v.title)?'Ladies Who Launch':/30 minutes/i.test(v.title)?'30 Minutes':'ADSN',v.title];
function image(v,lazy=false){const img=new Image();if(lazy)img.loading="lazy";img.src=local.has(v.id)?'/assets/network/'+v.id+'.jpg':'https://i.ytimg.com/vi/'+v.id+'/hqdefault.jpg';img.alt='';return img}
const coverage = [[11,"https://www.linkedin.com/posts/theadsn_an-adsn-exclusive-airbnb-is-entering-activity-7528492920316874752-aaMd"],[25,"https://www.linkedin.com/posts/theadsn_breaking-news-adsn-can-confirm-that-samuel-activity-7525974817636999168-gN0j"],[46,"https://www.linkedin.com/posts/theadsn_boom-an-adsn-exclusive-elon-musk-has-activity-7520575717923958784-5yrS"],[55,"https://www.linkedin.com/posts/theadsn_breaking-kevel-just-raised-52-million-to-activity-7518723951955492865-w7eb"]];
const news = {
11:['People','Airbnb hires Per Sandell as VP of product'],
25:['People','Sam Bevan leaves Spotify for OpenAI to lead scaled ad solutions'],
46:['Exclusive','Peter Sellis takes the top product job at X'],
55:['Funding','Kevel raises $52 million to expand its retail media business']
};
for (const [id,url] of coverage){
 const [label,headline]=news[id];
 const card=document.createElement('a');card.className='newsitem';card.href=url;card.target='_blank';card.rel='noopener';
 card.innerHTML='<figure><img loading="lazy" src="/assets/network/'+id+'.webp" alt=""></figure><div><span class="label">'+label+'</span><h3>'+headline+'</h3><span class="original">Read on LinkedIn</span></div>';
 $('#cards').append(card)
}
const carousel=$('#lineup');const arrows=$('.barlinks');
function resize(){arrows.style.display=carousel.scrollWidth<=carousel.clientWidth+1?'none':'flex'}
new ResizeObserver(resize).observe(carousel);
[...arrows.children].forEach((el,i)=>el.onclick=()=>{const step=carousel.children[1].offsetLeft-carousel.children[0].offsetLeft;const max=carousel.scrollWidth-carousel.clientWidth;carousel.scrollTo({left:i?(carousel.scrollLeft>=max-2?0:carousel.scrollLeft+step):(carousel.scrollLeft<2?max:carousel.scrollLeft-step),behavior:'smooth'})});
const tv=$('#tv'),screenBox=$('.screen'),poster=$('.poster'),audio=$('.audio');
let player,queue,current,ready=false,engaged=false,timer;
function soundLabel(muted){
 audio.classList.toggle('audible',!muted);
 audio.setAttribute('aria-label',muted?'Turn sound on':'Mute');
 audio.querySelector('span').textContent=muted?'Sound on':'Mute'
}
function blocked(){if(ready&&!tv.classList.contains('error')){tv.classList.add('manual');return}if(!screenBox.classList.contains('ready'))screenBox.classList.add('blocked')}
function startTimer(){
 clearTimeout(timer);
 timer=setTimeout(()=>{
  if(ready && player.getPlayerState()===3){unavailable();return}
  blocked()
 },8500)
}
function select(v,user=false){
 current=v;
 const [show,headline]=title(v);
 $('.now span').textContent=show;
 $('.now b').textContent=v.id===queue[0].id?'Latest upload':'Replay';
 $('h1').textContent=headline;
 $('.yt').href='https://www.youtube.com/watch?v='+v.id;
 poster.querySelector('img').replaceWith(image(v));
 poster.querySelector('span').textContent='Play episode';
 tv.classList.remove("manual","error");if(ready){screenBox.classList.add("native");poster.hidden=true}screenBox.classList.remove('ready','blocked');
 if(ready)startTimer();else if(manualStart)screenBox.classList.add("blocked");
 $('#lineup').replaceChildren();
 for(const item of queue.filter(a=>a.id!==v.id)){
 const tile=document.createElement('button');tile.className='tile';tile.innerHTML='<figure><span class="smallplay"></span></figure><div class="show"></div><h3></h3>';tile.querySelector('figure').prepend(image(item,true));tile.querySelector('.show').textContent=title(item)[0];tile.querySelector('h3').textContent=title(item)[1];tile.onclick=()=>{engaged=true;select(item,true);if(!ready)handlePlay();tv.scrollIntoView()};$('#lineup').append(tile)}
 if(ready){player.loadVideoById(v.id);if(user)player.unMute();else player.mute();soundLabel(player.isMuted())}
}
function loadFeed(feed){
 if(engaged||!Array.isArray(feed.videos))return;
 const seen=new Set();
 queue=[...feed.videos,...Object.values(feed.shows||{}),...fallback.videos,...Object.values(fallback.shows)].filter(v=>v&&/^[\w-]{11}$/.test(v.id)&&v.title&&Number.isFinite(Date.parse(v.published))).sort((a,b)=>Date.parse(b.published)-Date.parse(a.published)).filter(v=>!seen.has(v.id)&&seen.add(v.id));
 if(!current||queue[0].id!==current.id)select(queue[0])
}
const manualStart=matchMedia('(prefers-reduced-motion: reduce)').matches || navigator.connection?.saveData;
const clipOpen=()=>!!document.querySelector('#clip-player[open]');
loadFeed(fallback);
fetch('/latest.json',{cache:'no-store'}).then(r=>r.json()).then(loadFeed).catch(()=>{});
function unavailable(){poster.hidden=false;screenBox.classList.remove("native");
 tv.classList.add('error');screenBox.classList.remove('ready');blocked();poster.querySelector('span').textContent='Watch on YouTube'
}
let loading=false;
function handlePlay(){
 engaged=true;
 if(!ready&&!tv.classList.contains('error')){
  if(!loading){loading=true;loadPlayer()}
  poster.querySelector('span').textContent='Loading episode…';
  return;
 }
 if(tv.classList.contains('error')){window.open($('.yt').href,'_blank','noopener');return}
 player.unMute();player.playVideo();soundLabel(false);screenBox.classList.remove('blocked');startTimer()
}
poster.onclick=handlePlay;
audio.onclick=()=>{
 engaged=true;
 if(!ready)return handlePlay();
 if(player.isMuted())return handlePlay();
 player.mute();soundLabel(true)
};
window.onYouTubeIframeAPIReady=()=>{
 player=new YT.Player('player',{host:'https://www.youtube-nocookie.com',width:'100%',height:'100%',videoId:current.id,playerVars:{autoplay:clipOpen()?0:1,mute:1,playsinline:1,controls:1,rel:0,origin:location.origin},events:{
 onReady:()=>{ready=true;tv.classList.add("initialized");tv.classList.remove("error");screenBox.classList.add("native");poster.hidden=true;
   if(engaged)player.unMute();else player.mute();
   soundLabel(!engaged);
   if(clipOpen()){player.cueVideoById(current.id);return}
   if(player.getVideoData()?.video_id&&player.getVideoData().video_id!==current.id)player.loadVideoById(current.id);
   player.playVideo()
 },
 onStateChange:e=>{
 if(e.data===1){clearTimeout(timer);if(clipOpen()){player.pauseVideo();return}tv.classList.remove("manual");screenBox.classList.add("ready");screenBox.classList.remove('blocked');tv.classList.remove('error');screenBox.classList.add('native');poster.hidden=true;soundLabel(player.isMuted());$('.now b').textContent='Now playing'}
 if(e.data===2){$('.now b').textContent='Paused'}
 if(e.data===0){engaged=true;select(queue[(queue.indexOf(current)+1)%queue.length])}
 },
 onAutoplayBlocked:blocked,onError:unavailable
 }});
};
function loadPlayer(){
let api=document.createElement('script');api.src='https://www.youtube.com/iframe_api';api.onerror=unavailable;document.head.append(api);
setTimeout(()=>{if(!ready)unavailable()},10000);
}
// Start muted after the first paint, leaving the native player controls if autoplay is blocked.
if(!manualStart)requestAnimationFrame(()=>requestAnimationFrame(()=>{
 if(!loading){loading=true;loadPlayer()}
}));
const daily=$('.daily'),items=Array.from(daily.querySelectorAll('.story')),reader=document.createElement('section');
reader.className='reader';daily.insertBefore(reader,$('.invite'));
function attach(issue){
 if(!issue||!Array.isArray(issue.stories)||!issue.stories.length||!/^\d{4}-\d{2}-\d{2}$/.test(issue.date)||daily.classList.contains('open'))return;
 const link='/daily/'+issue.date+'/';
 $('.read').href=link;
 $('.stamp').textContent=new Date(issue.date+'T12:00Z').toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric',timeZone:'UTC'});
 while(items.length<issue.stories.length){const extra=items[items.length-1].cloneNode(true);extra.classList.remove('first');daily.insertBefore(extra,$('.read'));items.push(extra)}
 while(items.length>issue.stories.length)items.pop().remove();
 items.forEach((el,i)=>{
 const story=issue.stories[i];el.href=link+'#story-'+(i+1);el.querySelector('h3').textContent=story.title;
 const doc=new DOMParser().parseFromString(story.html,'text/html');
 if(issue.date!=='2026-12-24')el.querySelector('.label').textContent=doc.querySelector('.tag')?.textContent||'ADSN Daily';
 el.onclick=e=>{
 if(e.metaKey||e.ctrlKey||e.shiftKey)return;
 e.preventDefault();daily.style.setProperty('--height',tv.offsetHeight+'px');daily.classList.add('open');
 items.forEach(a=>a.style.display='none');$('.read').style.display='none';
 reader.innerHTML='<button class="back">All headlines</button><h2></h2>';
 reader.querySelector('h2').textContent=story.title;
 for(const part of doc.querySelectorAll('p:not(.tag),.sources')){
 let p=document.createElement('p');if(part.classList.contains('sources'))p.className='sources';
 for(const child of part.childNodes){
 if(child.nodeName==='A'&&child.href.startsWith('https://')){let a=document.createElement('a');a.href=child.href;a.target='_blank';a.rel='noopener';a.textContent=child.textContent;p.append(a)}
 else if(['STRONG','B'].includes(child.nodeName)){let b=document.createElement('strong');b.textContent=child.textContent;p.append(b)}
 else p.append(child.textContent)
 }reader.append(p)}
 
 $('.invite b').textContent='Want this in your inbox?';
 reader.querySelector('.back').onclick=()=>{daily.classList.remove('open');$('.invite b').textContent='Get the Daily free';items.forEach(a=>a.style.display='');$('.read').style.display='';reader.replaceChildren();el.focus({preventScroll:true});daily.scrollTop=0};
 daily.scrollTop=0;reader.querySelector('.back').focus({preventScroll:true});if(matchMedia('(max-width:880px)').matches)daily.scrollIntoView()
 }
 })
}
attach({"date": "2026-12-24", "title": "Did AI sell one extra cup of tea?", "dek": "Walk into a tea shop in Hong Kong, scan a QR code and tell an AI assistant on WhatsApp you want something light. It recommends a drink, takes your order and, with your permission, pays with your Visa card. You pick up the tea at the counter.", "stories": [{"title": "Did AI sell one extra cup of tea?", "html": "<p>Walk into a tea shop in Hong Kong, scan a QR code and tell an AI assistant on WhatsApp you want something light. It recommends a drink, takes your order and, with your permission, pays with your Visa card. You pick up the tea at the counter.</p><p>That’s what DeepLumen tested for three days at WUXIAN TEA. Based on the company’s estimates, roughly <strong>9 out of every 100 visitors</strong> paid through the assistant. The shop also ran a promotion.</p><p><strong>ADSN’s take</strong> &nbsp;The most important detail here is that you were already in the tea shop. Pretty good odds you were in the market for tea.</p><p>We’d give half the visitors the regular menu and half the AI assistant. Same prices, same promotion. Then compare sales per visitor. If the assistant gets you to add a second drink, we’ve got a sales pitch. If it just takes your usual order, we’d like to know how much it saves the shop.</p><div class=\"sources\"><a href=\"https://www.pymnts.com/newswire-announcements/deeplumen-pilots-agentic-payments-in-hong-kong-with-visa-intelligent-commerce/\">DeepLumen’s pilot results via PYMNTS</a></div>"}, {"title": "Can your agent still change a bid in January?", "html": "<h2>Can your agent still change a bid in January?</h2><p>Google told Display &amp; Video 360 customers it plans to require permission in January for AI agents to operate in the platform. Google Ads liaison Ginny Marvin clarified Wednesday that Google Ads has no blanket ban on agents. Compliant integrations are allowed.</p><p>The catch for buyers is that the tools aren’t interchangeable. The Search Ads 360 reporting API, for example, can read campaign data. It can’t change a bid.</p><p><strong>ADSN’s take</strong> &nbsp;Here’s the demo we’d ask for before signing a yearlong contract. Close the browser. Now change the bid.</p><div class=\"sources\"><a href=\"https://www.searchenginejournal.com/google-to-require-permission-for-ai-agents-in-display-video-360/602807/\">Search Engine Journal</a> · <a href=\"https://x.com/adsliaison/status/2135733213532127522\">Marvin on X, via SEJ</a> · <a href=\"https://developers.google.com/search-ads/reporting/overview\">Google’s API docs</a></div>"}, {"title": "Google’s small business pitch just got a lot bigger.", "html": "<h2>Google’s small business pitch just got a lot bigger.</h2><p>Search Engine Land spotted a change in Google’s help pages Wednesday. Google now points advertisers starting a new Smart campaign to Performance Max instead. Existing Smart campaigns can still be managed. Google didn’t give them an expiration date in the update.</p><p><strong>ADSN’s take</strong> &nbsp;Say we run a plumbing company. We’d happily let Google decide where to spend the next $500. We’d be considerably less excited to let Google decide whether a call from someone looking for a job counts as a lead. The first integration we’d build is the one that tells Google which calls turned into paid jobs.</p><div class=\"sources\"><a href=\"https://support.google.com/google-ads/answer/15463502\">Google Ads Help</a> · <a href=\"https://searchengineland.com/google-ads-replaces-smart-campaigns-with-performance-max-for-new-campaigns-504952\">Search Engine Land</a></div>"}, {"title": "Snap can bill you for an unopened message.", "html": "<h2>Snap can bill you for an unopened message.</h2><p>In a case study published Wednesday, Snap explained how it bills for Sponsored Snaps. A tap counts. So does a second with at least half the chat row on screen. Opening the full ad is a separate event.</p><p>Wendy’s tried a message that sounded like a friend sending you something. Snap says the brand’s organic follower count grew 54% that day.</p><p><strong>ADSN’s take</strong> &nbsp;We’d run the exact same offer twice. Once from Wendy’s. Once from a creator you already follow. Same fries, same price, same audience split at random. If the creator sells more fries, we’ve been underpricing the most valuable piece of creative in the inbox. The sender’s name.</p><div class=\"sources\"><a href=\"https://digiday.com/sponsored/how-wendys-and-asics-drove-full-funnel-outcomes-with-sponsored-snaps/\">Snap-sponsored case study in Digiday</a></div>"}], "url": "/daily/2026-12-24/"});
fetch('/daily/editions.json',{cache:'no-store'}).then(r=>r.json()).then(d=>attach(d[0])).catch(()=>{});
setInterval(()=>{if(ready&&player?.isMuted) soundLabel(player.isMuted())},800);
