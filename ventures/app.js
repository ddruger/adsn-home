const viewer=document.querySelector('#viewer');
const wall=document.querySelector('#wall');
let lastTile;
const data=fetch('./artworks.json?v=7').then(r=>{if(!r.ok)throw Error('Unavailable');return r.json()}).catch(()=>null);
wall.addEventListener('click',async e=>{
 const tile=e.target.closest('.tile');if(!tile)return;
 lastTile=tile;const img=tile.querySelector('img');document.querySelector('#full-art').src=img.src;document.querySelector('#full-art').alt=img.alt;document.querySelector('#art-title').textContent=img.alt;
 const link=document.querySelector('#original');link.hidden=true;viewer.showModal();document.body.style.overflow='hidden';
 const items=await data;const item=items?.[Number(tile.dataset.index)];if(lastTile!==tile||!viewer.open)return;
 if(item?.url){link.href=item.url;link.textContent=item.kind==='episode'?'Watch or listen':item.kind==='team'?'Explore Unwrapped':'View original post';link.hidden=false;}
});
function close(){viewer.close();document.body.style.overflow='';lastTile?.focus({preventScroll:true})}
viewer.querySelector('.close').addEventListener('click',close);
viewer.addEventListener('click',e=>{if(e.target===viewer){const r=viewer.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close()}});
viewer.addEventListener('cancel',e=>{e.preventDefault();close()});
function shuffle(items){const a=[...items];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
data.then(items=>{
 if(!items||!('IntersectionObserver' in window))return;
 const originals=[...wall.children];
 const observer=new IntersectionObserver(entries=>{
  if(!entries.some(e=>e.isIntersecting))return;
  const art=shuffle(items.map((a,i)=>a.kind!=='episode'?i:null).filter(i=>i!==null));
  const episodes=shuffle(items.map((a,i)=>a.kind==='episode'?i:null).filter(i=>i!==null));
  const order=[];
  // Each new section mixes the complete archive, with artwork spread throughout.
  for(let i=0;i<items.length;i++){
   const useArt=art.length&&(episodes.length===0||i%3===0||art.length>items.length-i-episodes.length+1);
   order.push((useArt?art:episodes).pop());
  }
  if(String(order[0])===wall.lastElementChild.dataset.index)[order[0],order[3]]=[order[3],order[0]];
  const fragment=document.createDocumentFragment();
  order.forEach(i=>{const tile=originals[i].cloneNode(true);tile.querySelector('img').loading='lazy';fragment.append(tile)});
  wall.append(fragment);
 },{rootMargin:'1600px 0px'});
 observer.observe(document.querySelector('#scroll-sentinel'));
});
