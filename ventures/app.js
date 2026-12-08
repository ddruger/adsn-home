const viewer=document.querySelector('#viewer');
const tiles=[...document.querySelectorAll('.tile')];
let lastTile;let artworkData;
const data=fetch('./artworks.json?v=2').then(r=>{if(!r.ok)throw Error('Unavailable');return r.json()}).catch(()=>null);
tiles.forEach((tile,i)=>tile.addEventListener('click',async()=>{
 lastTile=tile;const img=tile.querySelector('img');document.querySelector('#full-art').src=img.src;document.querySelector('#full-art').alt=img.alt;document.querySelector('#art-title').textContent=img.alt;
 const link=document.querySelector('#original');link.hidden=true;viewer.showModal();document.body.style.overflow='hidden';
 artworkData=await data;if(artworkData?.[i]?.url){link.href=artworkData[i].url;link.textContent=artworkData[i].kind==='episode'?'Watch or listen':artworkData[i].kind==='team'?'Explore Unwrapped':'View original post';link.hidden=false;}
}));
function close(){viewer.close();document.body.style.overflow='';lastTile?.focus({preventScroll:true})}
viewer.querySelector('.close').addEventListener('click',close);
viewer.addEventListener('click',e=>{if(e.target===viewer){const r=viewer.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close()}});
viewer.addEventListener('cancel',e=>{e.preventDefault();close()});
document.querySelector('#explore').addEventListener('click',e=>{const on=document.body.classList.toggle('exploring');e.currentTarget.textContent=on?'Back to Ventures':'Explore the wall';e.currentTarget.setAttribute('aria-pressed',String(on))});
