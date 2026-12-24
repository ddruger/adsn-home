(() => {
  const bar=document.querySelector('.site-head .network');
  if(!bar)return;
  const button=bar.querySelector('.menu');
  function toggle(open){
    bar.classList.toggle('open',open);
    button.setAttribute('aria-expanded',String(open));
    button.setAttribute('aria-label',open?'Close menu':'Menu');
  }
  button.addEventListener('click',()=>toggle(!bar.classList.contains('open')));
  document.addEventListener('click',e=>{if(!button.contains(e.target))toggle(false)});
  document.addEventListener('focusin',e=>{if(!bar.contains(e.target))toggle(false)});
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape' && bar.classList.contains('open')){toggle(false);button.focus()}
  });
  matchMedia('(max-width:920px)').addEventListener('change',()=>toggle(false));
})();
