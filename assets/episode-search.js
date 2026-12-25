(() => {
 const controls=document.getElementById("episode-filter"), input=document.getElementById("episode-search"), show=document.getElementById("episode-show"), count=document.getElementById("episode-count");
 if(!controls||!input||!show||!count)return;
 const rows=[...document.querySelectorAll("#episode-list > li")];
 controls.hidden=false;
 function filter(){
  const terms=input.value.trim().toLowerCase().split(/\s+/).filter(Boolean),selected=show.value;
  let n=0;for(const row of rows){const match=(!selected||row.dataset.show===selected)&&terms.every(t=>(row.dataset.search||"").toLowerCase().includes(t));row.hidden=!match;if(match)n++}
  count.textContent=n+" "+(n===1?"episode":"episodes");
 }input.addEventListener("input",filter);show.addEventListener("change",filter);
})();
