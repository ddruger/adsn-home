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
function image(v,lazy=false){
 const img=new Image();img.alt='';img.width=1280;img.height=720;img.decoding='async';
 if(lazy){img.loading='lazy';img.fetchPriority='low'}else{img.fetchPriority='high'}
 if(local.has(v.id)){
  const base='/assets/network/thumbs/'+v.id, large=v.id==='waS8fSQKn3k'?'/assets/network/'+v.id+'.webp':base+'-1280.webp';
  img.sizes=lazy?'(max-width: 560px) 74vw, (max-width: 900px) 45vw, 23vw':'(max-width: 880px) 94vw, (max-width: 1500px) 62vw, 930px';
  img.srcset=base+'-640.webp 640w, '+large+' 1280w';
  img.src=base+'-640.webp';
 }else{img.src='https://i.ytimg.com/vi/'+v.id+'/hqdefault.jpg'}
 img.dataset.videoId=v.id;
 return img
}
const coverage = [[11,"https://www.linkedin.com/posts/theadsn_an-adsn-exclusive-airbnb-is-entering-activity-7528492920316874752-aaMd"],[25,"https://www.linkedin.com/posts/theadsn_breaking-news-adsn-can-confirm-that-samuel-activity-7525974817636999168-gN0j"],[46,"https://www.linkedin.com/posts/theadsn_boom-an-adsn-exclusive-elon-musk-has-activity-7520575717923958784-5yrS"],[55,"https://www.linkedin.com/posts/theadsn_breaking-kevel-just-raised-52-million-to-activity-7518723951955492865-w7eb"]];
const news = {
11:['People','Airbnb hires Per Sandell as VP of product'],
25:['People','Sam Bevan leaves Spotify for OpenAI to lead scaled ad solutions'],
46:['Exclusive','Peter Sellis takes the top product job at X'],
55:['Funding','Kevel raises $52 million to expand its retail media business']
};
const newsPages={"11":"/news/per-sandell-airbnb/","25":"/news/samuel-bevan-openai/","46":"/news/peter-sellis-x/","55":"/news/kevel-52m-retail-media/"};
for (const [id,url] of coverage){
 const [label,headline]=news[id];
 const card=document.createElement('a');card.className='newsitem';card.href=newsPages[id]||url;if(!newsPages[id]){card.target='_blank';card.rel='noopener'}
 card.innerHTML='<figure><img loading="lazy" decoding="async" fetchpriority="low" src="/assets/network/thumbs/'+id+'-480.webp" srcset="/assets/network/thumbs/'+id+'-480.webp 480w, /assets/network/thumbs/'+id+'-800.webp 800w" sizes="(max-width: 560px) 27vw, (max-width: 1500px) 23vw, 340px" alt=""></figure><div><span class="label">'+label+'</span><h3>'+headline+'</h3><span class="original">Read story</span></div>';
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
 const existingPoster=poster.querySelector('img');
 if(existingPoster.dataset.videoId!==v.id)existingPoster.replaceWith(image(v));
 poster.querySelector('span').textContent='Play episode';
 tv.classList.remove("manual","error");if(ready){screenBox.classList.add("native");poster.hidden=true}screenBox.classList.remove('ready','blocked');
 if(ready)startTimer();else screenBox.classList.add("blocked");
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
const manualStart=matchMedia('(prefers-reduced-motion: reduce), (max-width: 880px)').matches || navigator.connection?.saveData || /^(slow-2g|2g|3g)$/.test(navigator.connection?.effectiveType||'');
const clipOpen=()=>!!document.querySelector('#clip-player[open]');
loadFeed(fallback);
fetch('/latest.json',{cache:'default'}).then(r=>r.json()).then(loadFeed).catch(()=>{});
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
// Keep desktop autoplay, but never let the third-party player compete with the initial page.
 // On mobile, slow connections and reduced-motion devices the poster stays click-to-play.
function scheduleAutoplay(){
 if(manualStart)return;
 const launch=()=>{if(!loading&&!engaged&&!document.hidden&&!clipOpen()){loading=true;loadPlayer()}};
 const observe=()=>{
  if(!('IntersectionObserver' in window)){launch();return}
  const observer=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){observer.disconnect();launch()}},{threshold:.25});
  observer.observe(screenBox)
 };
 const idle=()=>setTimeout(()=>{'requestIdleCallback' in window?requestIdleCallback(observe,{timeout:2000}):observe()},1200);
 if(document.readyState==='complete')idle();else window.addEventListener('load',idle,{once:true})
}
scheduleAutoplay();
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
 el.querySelector('.label').textContent=doc.querySelector('.tag')?.textContent||'ADSN Daily';
 el.onclick=e=>{
 if(e.metaKey||e.ctrlKey||e.shiftKey)return;
 e.preventDefault();daily.style.setProperty('--height',tv.offsetHeight+'px');daily.classList.add('open');
 items.forEach(a=>a.style.display='none');$('.read').style.display='none';
 reader.innerHTML='<button class="back">All headlines</button><h2></h2>';
 reader.querySelector('h2').textContent=story.title;
 window.adsnShare?.(reader,el.getAttribute('href'),story.title,'story');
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
fetch('/daily/editions.json',{cache:'default'}).then(r=>{if(!r.ok)throw Error('Daily archive unavailable');return r.json()}).then(d=>{if(Array.isArray(d))attach(d[0])}).catch(()=>{});
setInterval(()=>{if(ready&&player?.isMuted) soundLabel(player.isMuted())},800);
