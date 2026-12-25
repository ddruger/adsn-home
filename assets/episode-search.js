(() => {
  const controls=document.getElementById("episode-filter"), input=document.getElementById("episode-search"), show=document.getElementById("episode-show"), count=document.getElementById("episode-count");
  const browse=document.getElementById("watch-browse"),only=document.getElementById("episode-video-only"),more=document.getElementById("watch-more"),empty=document.getElementById("watch-empty");
  const rows=[...document.querySelectorAll("#episode-list > li")],buttons=[...document.querySelectorAll("[data-watch-show]")];
  const step=24;let limit=more?step:Infinity;
  // Media missing or unavailable stays an honest ADSN show-label tile.
  for(const img of document.querySelectorAll(".watch-cover")){
    const hide=()=>{img.hidden=true};img.addEventListener("error",hide,{once:true});if(img.complete&&!img.naturalWidth)hide();
  }
  if(controls&&input&&show&&count){
    controls.hidden=false;if(browse)browse.hidden=false;
    function filter(reset=true){
      if(reset)limit=more?step:Infinity;
      const terms=input.value.trim().toLowerCase().split(/\s+/).filter(Boolean),selected=show.value;
      let total=0;
      for(const row of rows){
        const match=(!selected||row.dataset.show===selected)&&(!only?.checked||row.dataset.video==="true")&&terms.every(t=>(row.dataset.search||"").toLowerCase().includes(t));
        if(match)total++;
        row.hidden=!match||total>limit;
      }
      count.textContent=(total>limit?"Showing "+limit+" of ":"")+total+" "+(total===1?"episode":"episodes");
      if(more){more.hidden=total<=limit;more.textContent="Show more episodes";}
      if(empty)empty.hidden=total!==0;
      for(const button of buttons)button.setAttribute("aria-pressed",String(button.dataset.watchShow===selected));
    }
    input.addEventListener("input",()=>filter());show.addEventListener("change",()=>filter());only?.addEventListener("change",()=>filter());
    more?.addEventListener("click",()=>{limit+=step;filter(false)});
    for(const button of buttons)button.addEventListener("click",()=>{show.value=show.value===button.dataset.watchShow?"":button.dataset.watchShow;filter();document.querySelector(".watch-library")?.scrollIntoView({behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth",block:"start"});});
    filter();
  }
  // Load a privacy-enhanced YouTube player only after an explicit play click.
  const play=document.querySelector(".watch-play[data-video-id]");
  play?.addEventListener("click",e=>{
    if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||e.button!==0)return;
    const id=play.dataset.videoId;if(!/^[A-Za-z0-9_-]{11}$/.test(id))return;
    const frame=document.createElement("iframe");frame.title=play.getAttribute("aria-label")||"ADSN video";frame.src="https://www.youtube-nocookie.com/embed/"+id+"?autoplay=1&rel=0";frame.allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";frame.allowFullscreen=true;frame.referrerPolicy="strict-origin-when-cross-origin";
    e.preventDefault();play.replaceWith(frame);frame.focus();
  });
})();
