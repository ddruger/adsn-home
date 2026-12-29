(() => {
  for (const [rel,href,size] of [['icon','/assets/red-a-v2.png',96],['apple-touch-icon','/assets/red-a-touch-v2.png',180]]) {
    const link=document.querySelector('link[rel~="'+rel+'"]') || document.createElement('link');
    if(link.getAttribute('href')!==href){
      link.rel=rel;link.type='image/png';link.sizes=size+'x'+size;link.href=href;
      if(!link.isConnected)document.head.append(link);
    }
  }
  const bar=document.querySelector('.site-head .network');
  if(!bar)return;
  const guide=bar.querySelector('#guide');
  const primary=[["/episodes/","Watch"],["/daily/","Daily"],["/news/","News"],["/research/","Research"],["/IRL/","IRL"],["/ventures/","Ventures"],["/sponsor/","Sponsor"]];
  const secondary=[['/about/','About'],['/sponsor/','Sponsor']];
  const pagePath=location.pathname.replace(/index\.html$/,'');
  const section=pagePath.startsWith('/answers/')?'/research/':pagePath;
  if(guide){
    const existing=[...guide.querySelectorAll('a')];
    if(existing.length!==primary.length||primary.some(([href,label],i)=>existing[i]?.getAttribute('href')!==href||existing[i]?.textContent.trim()!==label)){
      guide.replaceChildren();
      for(const group of [primary.slice(0,4),primary.slice(4)]){
        const div=document.createElement('div');
        for(const [href,label] of group){const a=document.createElement('a');a.href=href;a.textContent=label;div.append(a);}
        guide.append(div);
      }
    }
    for(const a of guide.querySelectorAll('a')){
      const href=a.getAttribute('href');
      if(section===href)a.setAttribute('aria-current',pagePath===href?'page':'location');
      else if(section.startsWith(href))a.setAttribute('aria-current','location');
      else a.removeAttribute('aria-current');
    }
  }
  const footer=document.querySelector('footer:not(dialog footer)');
  const missing=secondary.filter(([href])=>!footer?.querySelector('a[href="'+href+'"]'));
  if(missing.length){
    const more=document.createElement(footer?'nav':'footer');
    more.className='site-secondary';
    if(footer)more.setAttribute('aria-label','More from ADSN');
    for(const [href,label] of missing){const a=document.createElement('a');a.href=href;a.textContent=label;more.append(a);}
    if(footer)footer.append(more);
    else {const main=document.querySelector('main');if(main)main.after(more);else document.body.append(more);}
  }
  const button=bar.querySelector('.menu');
  if(!button)return;
  function toggle(open){
    bar.classList.toggle('open',open);
    button.setAttribute('aria-expanded',String(open));
    button.setAttribute('aria-label',open?'Close menu':'Menu');
  }
  button.addEventListener('click',()=>toggle(!bar.classList.contains('open')));
  document.addEventListener('click',e=>{if(!bar.contains(e.target))toggle(false)});
  document.addEventListener('focusin',e=>{if(!bar.contains(e.target)&&e.target.matches(':focus-visible'))toggle(false)});
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape' && bar.classList.contains('open')){toggle(false);button.focus()}
  });
  matchMedia('(max-width:920px)').addEventListener('change',()=>toggle(false));
})();

if (/^\/(?:daily|news|episodes|guests|clips)\//.test(location.pathname)) {
  const script=document.createElement('script');
  script.src='/assets/share.js?v=stories1';
  document.head.append(script);
}

