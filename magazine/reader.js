const $=q=>document.querySelector(q), $$=q=>[...document.querySelectorAll(q)], book=$('#book'),desk=$('#desk'),modal=$('#modal'),body=$('#body');
const symbols={
 prev:'M15 5l-7 7 7 7',next:'M9 5l7 7-7 7',close:'M5 5l14 14M5 19 19 5',full:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
 exit:'M9 3v6H3m18 0h-6V3m0 18v-6h6M3 15h6v6',contents:'M3 5h2M9 5h12M3 12h2m4 0h12M3 19h2m4 0h12',
 saved:'M5 3h14v18l-7-4.7L5 21Z',search:'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0ZM16 16l5 5',
 episodes:'M3 15v-3a9 9 0 0 1 18 0v3M3 15v4q0 2 2 2h3v-9H6q-3 0-3 3zm18 0v4q0 2-2 2h-3v-9h2q3 0 3 3z',
 book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
 play:'M7 4l13 8-13 8Z',plus:'M4 12h16M12 4v16',feed:'M3 3h18v18H3ZM7 10v7m0-10h.01M11 17v-7m0 3c0-4 6-4 6 0v4'
};
const ico=k=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="'+(k==='play'?'currentColor':'none')+'" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+symbols[k]+'"/></svg>';
function read(k,d){try{return JSON.parse(localStorage.getItem('adsn01-'+k))??d}catch{return d}}
function write(k,v){try{localStorage.setItem('adsn01-'+k,JSON.stringify(v))}catch{}}
const safe=t=>String(t).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const link=(u,t)=>'<a href="'+safe(u)+'" rel="noopener noreferrer" target="_blank">'+t+'</a>';
const pad=n=>String(n).padStart(2,'0'),mon=x=>Number(x.date.slice(5,7))-1,when=x=>months[mon(x)].slice(0,3)+' '+Number(x.date.slice(8,10)), firstPage=m=>2+2*Math.floor(m/3);
let saved=read('annualSaved',null)??read('saved',[]).map(x=>[9,11,13,10,12][x]).filter(Number.isInteger),vote=read('vote',''),page=1,mobile=false,anim=false,historyStack=[],toastTimer,initial=true;
for(const b of $$('nav [data-panel]')){let n=b.getAttribute('aria-label');b.title=n;b.innerHTML=ico(b.dataset.panel)+'<span>'+n+'</span>'}
$('#full').innerHTML=ico('full');$('#close').innerHTML=ico('close');
for(const b of $$('[data-step]'))b.innerHTML=ico(b.dataset.step==='1'?'next':'prev');
$('#openBook').innerHTML=ico('book')+' Open magazine';
let golden=read('golden26',-1);
if(!Number.isInteger(golden)||!nominees[golden])golden=-1;
const quarters=coverStories;
const replayTitles=[
 'Mike Khristo on launching with AI',
 'Eric Seufert on the AI ad wars',
 'Sam Khoury’s B2B creator playbook',
 'From Moltbook to Mars',
 'Ben Putley on bots and crypto',
 'Bryan Kim on betting on ad tech',
 'Dante DiCicco on Block and bots',
 'The bot got approved for a Visa',
 'George Zhou has beef with Cheetos',
 'Travis Kalanick’s pep talk for founders',
 'Olivia Kory on the new marketing playbook',
 'Ads, AI and the internet meltdown',
 'Nice salary. How many tokens?',
 'Six ideas to turn Snap around',
 'Who buys ads for AI agents?',
 'The Masters takes on AI',
 'Julia Knight rebuilds her agency',
 'What comes after SaaS?',
 'Claude Code killed the deal',
 'The card died. So did the ads.',
 'What advertisers miss about Gen Z',
 'Who’s really behind your feed?',
 'Brian Quinn on measuring the sale',
 'Chat apps are the new feeds',
 'Adam Ryan’s best subscriber is a bot',
 'Rent is due. Love, Substack.',
 'SpaceX, Cursor and the cost of building',
 'Why everyone works in marketing',
 'Joe Zappa on being internet invisible',
 'TikTok takes on Amazon',
 'Carter Munk takes on Gen Z loneliness',
 'The internet sends back the slop',
 'Harry Campbell on driverless cars',
 'How creators took over the web',
 'What counts as a YouTube view?',
 'Dr. Neil Paulvin on DIY health',
 'Humanoid robots and live shopping',
 'Eric Seufert makes the case for AI',
 'Max Rivera on the rise of founder funds',
 'Buttox Ads. Yes, really.',
 'Zach Greenberger’s 450,000 dashcams',
 'Jason Levin’s million-dollar memes',
 'Meta, Shopify and Stripe rebuild the web',
 'Rob Leathern on AI scams',
 'Data centers in space',
 'Jay Yang on the business of influence',
 'Dorm room ads and Apple’s opening',
 'Chloe and Mary on the PTO trap',
 'Ari Paparo wants a bot to buy shoes',
 'The Netflix ad playbook',
 'ADSN × Unharnessed on AI shopping',
 'X, YouTube and creator pay',
 'Jenny Rothenberg hands over the pen',
 'A second life for classic TV',
 'Gokul Rajaram on founder faceplants',
 'Dan Taylor on shopping with AI',
 'Meta makes a play for hardware',
 'Rob Wilk on Yahoo’s comeback',
 'Andrea Tortella picks up your AI tab',
 'VG Ganesh on creative marketing',
 'George Zhou’s first 1,000 preorders'
];
const replaySets=quarters.map((q,k)=>{
 const pool=episodes.flatMap((e,i)=>Math.floor(mon(e)/3)===k&&i!==q.visual&&!q.picks.includes(i)?[i]:[]);
 const count=Math.ceil(pool.length/6),sets=[q.picks];
 for(let j=count;j>0;j--)sets.push(pool.splice(0,Math.ceil(pool.length/j)));
 return sets;
});
const positions=[0,0,0,0];
function tracks(k){
 const sets=replaySets[k],index=positions[k],entries=sets[index];
 const names=entries.map(i=>{
   const title=replayTitles[i],d=when(episodes[i]);
   return '<button class="track" data-ep="'+i+'" aria-label="'+safe(d+' — '+title)+'">'+ink(i)+'<span class="song"><small>'+d+'</small>'+safe(title)+'</span><span class="listen">'+ico('play')+'</span></button>';
 }).join('');
 return '<div class="tray"><h3>On replay</h3><div class="rotate">'+
 '<button data-bank="'+k+'" data-dir="-1" aria-label="Previous episode picks">'+ico('prev')+'</button>'+
 '<span aria-live="polite">'+(index+1)+' / '+sets.length+'</span>'+
 '<button data-bank="'+k+'" data-dir="1" aria-label="More episodes">'+(index===sets.length-1?'First':'More')+ico('next')+'</button></div></div>'+
 '<div class="trackList" data-size="'+entries.length+'">'+names+'</div>';
}


const thumb=(n,desc='',lazy=false)=>episodes[n]?.yt?'<img class="art" '+(lazy?'loading="lazy" ':'')+'alt="'+safe(desc)+'" src="shows/'+n+'.jpg">':'';
const art=i=>{let n=i===0?7:articles[i]?.n;return episodes[n]?'<button class="still" data-ep="'+n+'" aria-label="Open episode — '+safe(episodes[n].title)+'">'+ink(n)+'</button>':''};
const edition='<img class="mark" src="logo.webp" alt="ADSN">';
const epNums=m=>episodes.map((e,i)=>mon(e)===m?i:-1).filter(i=>i>=0);
const postNums=m=>feed.map((p,i)=>mon(p)===m?i:-1).filter(i=>i>=0);
const meta=t=>'<div class="micro">'+t+'</div>';
function paper(n,content,kind='',title=''){
 let q=quarters[Math.floor(n/2)-1],inside=n>1&&n<10;
 return '<section aria-label="Page '+n+' '+title+'" class="page '+kind+'"><div class="print">'+(inside?
 '<div class="folio top">'+edition+'<span>Q'+Math.floor(n/2)+' &nbsp; / &nbsp; '+q.span+' 2026</span></div>'+content+'<div class="folio bottom">'+(n%2?'<span>'+credits[Math.floor(n/2)-1]+'</span>':'<button class="awardLink" data-panel="prize">'+trophy+' Vote for the Golden Click</button>')+'<b>'+pad(n)+'</b></div>':content)+'</div></section>'
}
function renderPage(n){
 if(n===1)return paper(n,'<button class="jacket" data-step="1" aria-label="Open the 2026 annual"><img src="ink/rundown.webp" alt="ADSN, The Ads Network. James Borow and Daniel Druger ride a shopping cart off a stock chart on the cover of The Year in Ads 2026."></button><button class="seal" data-panel="prize" aria-label="Vote for the Golden Click">'+trophy+'<b>Golden<br>Click</b><span>Vote now</span></button>','front','Cover');
 if(n===10)return paper(n,backPage(),'back','Back cover');
 let q=quarters[Math.floor(n/2)-1],s=articles[q.story];
 if(n%2===0)return paper(n,'<button class="heroThumb" data-ep="'+q.visual+'" aria-label="Play episode — '+safe(episodes[q.visual].title)+'">'+ink(q.visual)+'</button><button data-story="'+q.story+'" class="feature"><h1>'+q.headline+'</h1><p>'+q.pitch+'</p></button><div class="calls"><button data-story="'+q.story+'">Read story '+ico('next')+'</button><button data-ep="'+q.visual+'">'+ico('play')+' Episode</button></div>','opener',s.section);
 return paper(n,'<button class="socialTake" data-post="'+q.post+'"><span class="source">'+ico('feed')+' From LinkedIn &nbsp; / &nbsp; '+when(feed[q.post])+'<strong>Open post '+ico('next')+'</strong></span><h2>'+q.caption+'</h2><p>'+q.text+'</p></button><div class="rack">'+tracks(Math.floor(n/2)-1)+'</div>','cut','On replay');
}
function contents(){
 return '<h2>The Year in Ads</h2><div class="toc"><button data-page="1"><span>2026</span><strong>Cover</strong><b>01</b></button>'+quarters.map((q,i)=>'<button data-page="'+(2+i*2)+'"><span>Q'+(i+1)+'</span><strong>'+q.name+'</strong><b>'+pad(2+i*2)+'</b></button>').join('')+'<button data-page="10"><span>End</span><strong>Bill the client</strong><b>10</b></button></div><div class="platforms"><button data-panel="prize">The Golden Click</button><button data-panel="search">All stories</button><button data-panel="episodes">Episodes</button><button data-panel="feed">LinkedIn</button></div>'
}

const slot=(n,side)=>n>0&&n<=10?'<div class="slot '+side+'">'+renderPage(n)+'</div>':'';
function norm(p){p=Math.min(10,Math.max(1,+p||1));return mobile||p===1||p===10?p:p-p%2}
function layout(p){return mobile?slot(p,'single'):p===1?slot(1,'right'):p===10?slot(10,'left'):slot(p,'left')+slot(p+1,'right')}
function offset(p){return (mobile?0:p===1?-25:p===10?25:0)}
function fit(){
 const w=desk.clientWidth,h=desk.clientHeight;mobile=w/h<1.07||w<720;
 const width=Math.floor(Math.min((w-(mobile?22:148))/(mobile?1:2),(h-(mobile?24:32))*.75));
 document.documentElement.style.setProperty('--pw',width+'px');document.body.classList.toggle('phone',mobile);
 page=norm(page);finish();initial=false
}
function finish(){book.getAnimations({subtree:true}).forEach(a=>a.cancel());anim=false;book.innerHTML=layout(page);book.style.transform='translateX('+offset(page)+'%)';update()}
function update(){
 const opening=page===1,end=page===10;document.body.classList.toggle('jacketOn',opening||end);
 $('#where').textContent=opening?'Cover':end?'Back cover':pad(page)+(mobile?'':'–'+pad(page+1))+' / 10';
 $('#range').value=page;$('#range').style.setProperty('--fraction',(page-1)/9*100+'%');
 $('#openBook').hidden=!opening;$('#restart').hidden=!end;
 for(let b of $$('[data-step]'))b.disabled=(b.dataset.step==='-1'?opening:end);
 document.body.dataset.position=opening?'first':end?'last':'inside'
}
function step(dir){jump(page+(mobile?dir:dir===1?(page===1?1:2):(page===2?-1:-2)))}
function jump(to,instant=false){
 const old=page;if(anim)finish();page=norm(to);if(modal.open)modal.close();
 if(old===page||instant||matchMedia('(prefers-reduced-motion: reduce)').matches){finish();return}
 let fw=page>old,duration=mobile?440:740,opt={duration,easing:'cubic-bezier(.36,.04,.2,1)',fill:'both'};
 let side=fw?'right':'left',other=fw?'left':'right',front=mobile?old:fw?(old===1?1:old+1):old,back=mobile?page:fw?page:(page===1?1:page+1);
 let base=mobile?layout(fw?page:old):(fw?slot(old===1?0:old,'left')+slot(page===10?0:page+1,'right'):slot(page===1?0:page,'left')+slot(old===10?0:old+1,'right'));
 book.innerHTML=base+'<div class="turning '+(mobile?'single':side)+'"><div class="surface '+side+'">'+renderPage(mobile&&!fw?back:front)+'</div>'+(mobile?'':'<div class="surface reverse '+other+'">'+renderPage(back)+'</div>')+'</div>';
 anim=true;update();let leaf=$('.turning'),frames=mobile?[{transform:'rotateY(0deg)'},{transform:'rotateY(-104deg)'}]:[{transform:'rotateY(0deg)'},{transform:'rotateY('+(fw?-180:180)+'deg)'}];
 if(mobile&&!fw)frames.reverse();let a=leaf.animate(frames,opt);
 if(offset(old)!==offset(page))book.animate([{transform:'translateX('+offset(old)+'%)'},{transform:'translateX('+offset(page)+'%)'}],opt);
 a.onfinish=()=>{if(leaf.isConnected)finish()}
}
function notice(t){$('#toast').textContent=t;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').textContent='',1800)}
function saveButton(i){return '<button class="save" data-save="'+i+'" aria-pressed="'+saved.includes(i)+'">'+ico('saved')+(saved.includes(i)?'Saved':'Save story')+'</button>'}
function epLine(i){let e=episodes[i];return '<button class="row epRow" data-ep="'+i+'">'+(i===35?ink(i):thumb(i,'',true)||ink(i))+'<span>'+when(e)+'</span><b>'+safe(e.title)+'</b>'+ico('play')+'</button>'}
function postLine(i){let p=feed[i];return '<button class="row" data-post="'+i+'"><span>'+when(p)+'</span><b>'+safe(p.text.split('\n')[0])+'</b>'+ico('feed')+'</button>'}
function storyLine(i){let s=articles[i];return '<button class="row storyRow" data-story="'+i+'">'+ink(i===0?7:s.n)+'<div><small>'+months[s.month]+' / '+s.section+'</small><b>'+s.title+'</b></div>'+ico('book')+'</button>'}
function article(i){
 let s=articles[i],m=s.month,related=({0:[2],3:[5],7:[13,14],9:[26,30,33],10:[35,36,37],11:[42,44,45],12:[41],13:[48],14:[49,52]})[i]||postNums(m).slice(0,3);
 return '<article class="story">'+meta(months[m]+' 2026 &nbsp; / &nbsp; '+s.section)+'<h1>'+s.title+'</h1><p class="deck">'+s.deck+'</p><div class="storyMeta"><span>ADSN &nbsp; · &nbsp; '+s.minutes+' min read</span>'+saveButton(i)+'</div>'+art(i)+'<div class="copy">'+s.copy.map(p=>p.startsWith('##')?'<h2>'+p.slice(2)+'</h2>':p.startsWith('>')?'<blockquote>“'+p.slice(1).split('|')[0]+'”<cite>'+p.split('|')[1]+'</cite></blockquote>':p.startsWith('@')?interactive(p.slice(1)):'<p>'+p+'</p>').join('')+'</div>'+(s.n!=null?'<h3>Listen back</h3>'+epLine(s.n)+(i===0?epLine(7):''):'')+(related.length?'<h3>From LinkedIn</h3>'+related.map(postLine).join(''):'')+'<button class="dark" data-dismiss>Return to the magazine</button></article>'
}
function episode(i){let e=episodes[i],m=mon(e),related=articles.findIndex(s=>s.n===i),note=notes[m];
 return meta(when(e)+' 2026 &nbsp; / &nbsp; ADSN')+'<figure class="episodeArt">'+ink(i)+'<figcaption>'+safe(cast[i]||'James Borow & Daniel Druger')+'</figcaption></figure>'+'<h2>'+safe(e.title)+'</h2><p class="deck">'+(related>=0?articles[related].deck:note[2]===i?note[1]:blurbs[i]||'')+'</p><div class="platforms">'+(e.sp?link('https://open.spotify.com/episode/'+e.sp,'Spotify'):'')+(e.yt?link('https://www.youtube.com/watch?v='+e.yt,'YouTube'):'')+(e.apple?link(e.apple,'Apple Podcasts'):'')+(e.other?link(e.other,'Episode page'):'')+(e.index?link(e.index,'Podcast listing')+link(e.find,'Find on Spotify'):'')+(e.recap?link(e.recap,'ADSN recap'):'')+'</div>'+(e.sp?'<iframe title="Spotify episode player" height="152" src="https://open.spotify.com/embed/episode/'+e.sp+'?theme=0" allow="autoplay; encrypted-media; fullscreen; picture-in-picture"></iframe>':e.yt?'<iframe title="YouTube episode player" class="video" src="https://www.youtube-nocookie.com/embed/'+e.yt+'" allow="encrypted-media; fullscreen; picture-in-picture"></iframe>':'')+'<h3>'+(related>=0?'Read the story':'Also in '+months[m])+'</h3>'+storyLine(related>=0?related:m)+'<button class="dark" data-page="'+firstPage(m)+'">Turn to Q'+(1+Math.floor(m/3))+'</button>'
}
function post(i){let p=feed[i],m=mon(p);return meta('ADSN on LinkedIn &nbsp; / &nbsp; '+when(p)+' 2026')+'<h2>'+(p.summary?'Post recap':'From the feed')+'</h2><p class="postText">'+safe(p.text)+'</p><div class="platforms">'+link(p.url,'View on LinkedIn')+'</div><h3>From the magazine</h3>'+storyLine(({0:0,10:3,19:8,41:12,48:13,49:14,52:14,33:9,30:9})[i]??m)}
function catalog(which,m){
 let ep=which==='episodes',data=ep?episodes:feed;return '<h2>'+(ep?'Episode index':'LinkedIn archive')+'</h2><p>'+(ep?'61 releases on the ADSN feed':'53 selected posts, including recaps')+' through December 26, 2026.</p><select id="month" aria-label="Filter by month"><option value="-1">All months</option>'+months.map((x,i)=>data.some(p=>mon(p)===i)?'<option '+(i===m?'selected':'')+' value="'+i+'">'+x+'</option>':'').join('')+'</select><div id="matches">'+catalogRows(which,m)+'</div>'
}
function catalogRows(which,m){return months.map((x,i)=>{let ep=which==='episodes',nums=ep?epNums(i):postNums(i);return (m<0||m===i)&&nums.length?'<h3>'+x+'</h3>'+nums.map(ep?epLine:postLine).join(''):''}).join('')}
function searchResults(q){
 q=q.trim().toLowerCase();if(!q)return articles.map((s,i)=>storyLine(i)).join('');
 return [['Articles',articles,storyLine],['Episodes',episodes,epLine],['LinkedIn',feed,postLine]].map(([t,arr,fn])=>{let hits=arr.map((s,i)=>[s.title,s.text,s.deck,s.section,arr===episodes?cast[i]:'',s.copy?.join(' '),months[s.month??mon(s)]].join(' ').toLowerCase().includes(q)?fn(i):'').join('');return hits?'<h3>'+t+'</h3>'+hits:''}).join('')||'<p>Well, that got zero impressions. Try a guest, month or topic.</p>'
}
function panel(k,i=-1,back=false){
 if(!modal.open)historyStack=[];
 if(!back){let top=historyStack.at(-1);if(top)top.scroll=body.scrollTop;historyStack.push({k,i,scroll:0})}
 let entry=historyStack.at(-1);let names={prize:'The awards',episodes:'Episodes',feed:'LinkedIn',contents:'Contents',story:'Feature',post:'LinkedIn',ep:'Episode',search:'Search',saved:'Saved stories'};
 $('#caption').textContent=names[k];$('#return').innerHTML=ico('prev')+(historyStack.length>1?'Back':'Magazine');modal.setAttribute('aria-label',names[k]);modal.className=k;
 let html='';
 if(k==='prize')html=prize();
 if(k==='story')html=article(i);
 if(k==='ep')html=episode(i);
 if(k==='post')html=post(i);
 if(k==='feed'||k==='episodes')html=catalog(k,i);
 if(k==='saved')html='<h2>Saved stories</h2>'+(saved.length?saved.map(storyLine).join(''):'<p>Nothing saved yet. Tap Save story on a feature to build a reading list on this device.</p>');
 if(k==='search')html='<input id="find" aria-label="Search the annual" type="search" placeholder="Search articles, episodes and posts" value="'+safe(entry.term||'')+'"><div id="matches">'+searchResults(entry.term||'')+'</div>';
 if(k==='contents')html=contents();
 body.innerHTML=html;if(!modal.open)modal.showModal();if($('#fee'))basket();if($('#query'))query('0');if($('#vote'))tally();if($('#find'))$('#find').focus();else $('#close').focus({preventScroll:true});body.scrollTop=entry.scroll;
}
function pop(){if(historyStack.length<2){modal.close();return}historyStack.pop();let {k,i}=historyStack.at(-1);panel(k,i,true)}
modal.onclose=()=>{if(!modal.open)body.replaceChildren()};$('#close').onclick=()=>modal.close();$('#return').onclick=pop;
document.addEventListener('click',e=>{
 if(e.target===modal){let r=modal.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close()}
 let el=e.target.closest('button');if(!el)return;let d=el.dataset;
 if(el.closest('#book')&&anim)return;
 if('win' in d){
  golden=+d.win;write('golden26',golden);
  body.innerHTML=prize();body.scrollTop=0;
  body.querySelector(golden<0?'[data-win]':'[data-ep]').focus({preventScroll:true});return
 }
 if('bank' in d){
  const k=+d.bank,len=replaySets[k].length,dir=+d.dir;
  positions[k]=(positions[k]+dir+len)%len;
  const rack=el.closest('.rack');rack.innerHTML=tracks(k);
  rack.querySelector('[data-dir="'+dir+'"]').focus({preventScroll:true});return
 }
 if(d.page)jump(+d.page);if(d.step)step(+d.step);if(d.panel)panel(d.panel,d.month==null?-1:+d.month);
 for(let k of ['story','ep','post'])if(k in d)panel(k,+d[k]);
 if('dismiss'in d)modal.close();
 if('save'in d){let i=+d.save;saved=saved.includes(i)?saved.filter(x=>x!==i):[i,...saved];write('annualSaved',saved);el.outerHTML=saveButton(i)}
 if('query'in d)query(d.query);if(d.vote){vote=d.vote;write('vote',vote);tally()}
});
document.addEventListener('input',e=>{if(e.target.id==='fee')basket();if(e.target.id==='find'){historyStack.at(-1).term=e.target.value;$('#matches').innerHTML=searchResults(e.target.value)}});
document.addEventListener('change',e=>{if(e.target.id==='month'){let t=historyStack.at(-1);t.i=+e.target.value;$('#matches').innerHTML=catalogRows(t.k,t.i)}});
$('#range').oninput=e=>{let v=+e.target.value;if(!mobile&&v===page+1&&page>=2)v++;jump(v,true)};
addEventListener('keydown',e=>{
 if(modal.open||e.metaKey||e.ctrlKey||e.altKey)return;
 if(e.key==='/'){e.preventDefault();panel('search')}
 if(e.target.id==='range'||e.target.id==='fee')return;
 if(['ArrowRight','PageDown','ArrowLeft','PageUp','Home','End'].includes(e.key)){e.preventDefault();if(e.key==='Home')jump(1);else if(e.key==='End')jump(10);else step(['ArrowLeft','PageUp'].includes(e.key)?-1:1)}
});
let touch=null;
desk.addEventListener('touchstart',e=>{touch=e.touches.length===1?e.touches[0]:null},{passive:true});
desk.addEventListener('touchend',e=>{if(!touch)return;let dx=e.changedTouches[0].clientX-touch.clientX,dy=e.changedTouches[0].clientY-touch.clientY;touch=null;if(Math.abs(dx)>40&&Math.abs(dx)>1.3*Math.abs(dy)){if(e.cancelable)e.preventDefault();step(dx<0?1:-1)}},{passive:false});
$('#full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else if(document.fullscreenEnabled)await document.documentElement.requestFullscreen();else document.body.classList.toggle('focusView')}catch{notice('Full screen is unavailable in this browser.')}};
document.onfullscreenchange=()=>{$('#full').innerHTML=ico(document.fullscreenElement?'exit':'full');$('#full').setAttribute('aria-label',document.fullscreenElement?'Exit full screen':'Full screen')};
const blurbs={3:'A week of unlikely neighbors, from a social network for agents to Netflix in Washington and a look ahead to the Olympics.',4:'The hosts compare two routes for AI assistants into everyday tools. Ben Putley joins the discussion about how these services might pay each other.',7:'Software can shop, but who hands it a card? The hosts follow the money from an automated recommendation to a transaction.',9:'A founder’s return to building gets Daniel and James talking about the usefulness of experience when starting over.',10:'Olivia Kory of Haus on how to tell whether a campaign made a difference when a buyer can move between channels.',11:'What changes for publishers when machines read and summarize the web before a reader ever arrives?',12:'A software budget starts to look like a hiring decision. The hosts ask who gets to choose the tools when an AI assistant recommends the stack.',14:'What would an advertiser buy if the audience making the final choice were a piece of software?',15:'The Masters, Meta and a musician’s view of what people will make with AI.',17:'Why a customer might trade a collection of software subscriptions for the ability to finish a particular job.',18:'The hosts take apart a week of big technology bets and ask how quickly a buyer could build a competing product.',20:'A new ads manager looks impressive. How much of the job of building an ad business does it actually solve?',21:'Training data, executive reactions and the fight over what people see in their feeds.',23:'How private conversations become distribution channels, and why a model’s answer may be a poor substitute for asking customers.',26:'The hosts compare the cost of getting to orbit, writing software and building financial services for machines.',27:'The return from Cannes brings a familiar question about who ultimately has to sell the product.',29:'An app founder with built-in distribution and a shopping platform with a captive audience have something in common.',31:'The hosts examine what happens when the platforms that encourage creators to publish start policing how they make things.',32:'Harry Campbell brings a driver’s perspective to the arrival of autonomous rides.',34:'One small change in what counts as a view can make a large difference to the people selling those views.',35:'A conversation with Dr. Neil Paulvin about consumer interest in new approaches to personal health.',36:'A robot race and a live shopping pitch give the hosts two very different measures of speed.',37:'Eric Seufert returns to discuss how AI could change the economics of producing goods and services.',38:'Max Rivera on the networks of former colleagues that turn into early-stage investors.',40:'Zach Greenberger explains what cameras on the road can teach a system that needs to understand the physical world.',42:'Which parts of a transaction belong to the app, the merchant and the payments company?',43:'Rob Leathern examines what advertising platforms can actually see when a scam appears in the feed.',44:'The Rundown visits government websites, restaurant advertising and the economics of computing in orbit.',45:'Jay Yang on how Alex Hormozi, Shelby Sapp and Noah Kagan turn what they know into a media business.',46:'The economics of acquiring new AI users and what campus advertising can teach a technology platform.',47:'Chloe and Mary take meetings outside and talk through the strange incentives of unlimited vacation.',50:'The ADSN and Unharnessed teams compare where shopping assistants save time and where they add steps.',51:'Peter Sellis heads to X. James and Daniel discuss product priorities, YouTube’s advantages and the deal creators get.',54:'Gokul Rajaram on early hiring, the role of a board and decisions founders are better off making themselves.',57:'Yahoo CRO Rob Wilk on introducing new products inside routines that already bring people back to mail, markets and sports.',58:'Andrea Tortella asks how a useful sponsored answer could help pay for an AI conversation.',59:'VG Ganesh of Lapis on the creative decisions left to a marketer when software can run a campaign.',60:'On No Permission, George Zhou takes a snack idea from a kitchen experiment to preorders and television.'};
fit();new ResizeObserver(fit).observe(desk);
let start=location.hash.slice(1),idx=articles.findIndex(s=>s.id===start);if(idx>=0){jump(firstPage(articles[idx].month),true);panel('story',idx)}else if(['feed','episodes','saved'].includes(start))panel(start);

