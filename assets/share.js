(() => {
  const site = 'https://theadsn.com';
  const path = location.pathname.replace(/index\.html$/, '');
  const heading = document.querySelector('main h1')?.textContent.trim() || 'ADSN';
  const style = document.createElement('style');
  style.textContent = `
    .adsn-tools,#clip-player .adsn-tools{display:flex;align-items:center;gap:9px;flex-wrap:wrap;margin:14px 0;justify-content:flex-start}
    .adsn-tools button,#clip-player .adsn-tools button,.adsn-tools a[download]{display:inline-flex;align-items:center;justify-content:center;gap:7px;font:700 14px/1.2 ADSN,Arial,sans-serif;letter-spacing:0;text-transform:none;cursor:pointer;padding:10px 15px;width:auto;height:auto;min-height:44px;border:1px solid #11254445;border-radius:5px;background:transparent;color:#112544;text-decoration:none}
    .adsn-tools button:first-child,#clip-player .adsn-tools button:first-child{background:#bc1917;border-color:#bc1917;color:white}
    .adsn-tools button:focus-visible{outline:3px solid #2886ec;outline-offset:2px}
    #clip-player .adsn-tools{padding:8px 12px;margin:0;justify-content:center}
    #clip-player .adsn-tools button{color:white;border-color:#ffffff60}
    .adsn-tools svg{width:17px;height:17px}
    .adsn-tools output:empty{display:none}
    .adsn-tools output{font:700 13px ADSN,Arial,sans-serif}
    .adsn-tools textarea{flex:1 0 100%;width:100%;min-width:0;font:16px/1.4 Arial,sans-serif;padding:8px;background:white;color:#112544}
    @media(max-width:380px){.adsn-tools button,#clip-player .adsn-tools button{padding:9px 12px}}
  `;
  document.head.append(style);

  function tools(target,path,title,type){
    const url = new URL(path,site).href;
    const bar = document.createElement('div');
    bar.className = 'adsn-tools';
    bar.setAttribute('role','group');
    bar.setAttribute('aria-label','Share this '+type);
    bar.innerHTML = `<button type="button"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="8" y="8" width="13" height="13" rx="2"/><path d="M15 5V3H3v12h2"/></svg>Copy link</button>
      <button type="button"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 15V2m-5 5 5-5 5 5M6 10H3v11h18V10h-3"/></svg>Share</button>
      <output role="status"></output>`;
    const [copy,share]=bar.querySelectorAll('button');
    const status=bar.querySelector('output');
    let timer;
    function message(text){
      status.textContent=text;
      clearTimeout(timer);
      timer=setTimeout(()=>status.textContent='',3500);
    }
    async function copyValue(value,kind='link'){
      bar.querySelector('textarea')?.remove();
      try {
        await navigator.clipboard.writeText(value);
        message(kind==='post'?'Post copied':'Link copied');
      } catch {
        const box=document.createElement('textarea');
        box.readOnly=true;
        box.setAttribute('aria-label','Copy this '+kind);
        box.value=value;
        bar.append(box);box.focus();box.select();
        message('Select and copy the '+kind+'.');
      }
    }
    copy.onclick=()=>copyValue(url);
    share.onclick=async()=>{
      if(navigator.share){
        try{await navigator.share({title,url});return}
        catch(error){if(error.name==='AbortError')return}
      }
      await copyValue(url);
    };
    target.append(bar);
    return {bar,copyValue,copy};
  }
  window.adsnShare=tools;
  const storyTools=document.querySelector('[data-daily-story-share]');
  if(storyTools)tools(storyTools,path,heading,'story');
  else if(path.startsWith('/daily/')){
    const date=document.querySelector('.masthead time[datetime]')?.dateTime || path.split('/')[2];
    if(!/^\d{4}-\d{2}-\d{2}$/.test(date))return;
    for(const article of document.querySelectorAll('article[id^="story-"]')){
      tools(article,'/daily/'+date+'/#'+article.id,article.querySelector('h2')?.textContent||heading,'story');
    }
  }
  if(/^\/(news|episodes)\/[^/]+\/$/.test(path)){
    const episode=path.startsWith('/episodes/');
    const target=document.querySelector(episode?'.growth-intro':'article.growth-article');
    if(!target)return;
    const {bar}=tools(target,path,heading,episode?'episode':'story');
    if(!episode){
      const art=target.querySelector('img[src^="/assets/network/"]');
      if(art){
        art.after(bar);
        const save=document.createElement('a');
        save.href=art.src;save.download='ADSN-'+path.split('/')[2]+'.webp';
        save.textContent='Save card';bar.append(save);
      }
    }
  }
  const clip=document.querySelector('[data-share-clip]');
  if(clip)tools(clip,path,heading,'clip');
  const kit=document.querySelector('[data-guest-kit]');
  if(kit){
    const {bar,copyValue,copy}=tools(kit,kit.dataset.guestKit,'VG Ganesh on ADSN','episode');
    copy.lastChild.textContent='Copy episode link';
    const field=kit.querySelector('textarea');
    const tabs=[...kit.querySelectorAll('[data-post]')];
    const posts=tabs.map(tab=>document.getElementById(tab.dataset.post).value);
    let current=0;
    field.value=posts[0];
    tabs.forEach((tab,index)=>tab.onclick=()=>{
      posts[current]=field.value;
      current=index;field.value=posts[current];
      tabs.forEach(t=>t.setAttribute('aria-pressed',String(t===tab)));
    });
    const button=kit.querySelector('[data-copy-post]');
    button.onclick=()=>copyValue(field.value,'post');
    bar.prepend(button);
  }
})();
