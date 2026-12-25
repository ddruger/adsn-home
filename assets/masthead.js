(() => {
  const bar=document.querySelector('.site-head .network');
  if(!bar)return;
  if(!document.querySelector('link[rel~="icon"]')){
    const icon=document.createElement('link');
    icon.rel='icon';icon.href='/assets/favicon.png';document.head.append(icon);
  }
  for(const link of bar.querySelectorAll('#guide a')){
    if(link.pathname==='/'?location.pathname==='/':location.pathname.startsWith(link.pathname))link.setAttribute('aria-current',link.pathname===location.pathname?'page':'location');
    else link.removeAttribute('aria-current');
  }
  const button=bar.querySelector('.menu');
  function toggle(open){
    bar.classList.toggle('open',open);
    button.setAttribute('aria-expanded',String(open));
    button.setAttribute('aria-label',open?'Close menu':'Menu');
  }
  button.addEventListener('click',()=>toggle(!bar.classList.contains('open')));
  document.addEventListener('click',e=>{if(!button.contains(e.target))toggle(false)});
  document.addEventListener('focusin',e=>{if(!bar.contains(e.target)&&e.target.matches(':focus-visible'))toggle(false)});
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape' && bar.classList.contains('open')){toggle(false);button.focus()}
  });
  matchMedia('(max-width:920px)').addEventListener('change',()=>toggle(false));
})();
