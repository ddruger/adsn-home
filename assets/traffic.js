(() => {
  if (location.hostname !== 'theadsn.com' || navigator.globalPrivacyControl || navigator.doNotTrack === '1') return;
  const id = 'G-FTJBRD7TCP';
  if(document.getElementById('adsn-measurement')) return;
    const providers = {
      'chatgpt.com':'chatgpt','chat.openai.com':'chatgpt','perplexity.ai':'perplexity',
      'claude.ai':'claude','gemini.google.com':'gemini','copilot.microsoft.com':'copilot',
      'grok.com':'grok','chat.deepseek.com':'deepseek','chat.mistral.ai':'mistral'
    };
  // Set both values only after applying scripts/aggregate.sql to the dedicated project.
  const aggregateURL='',publishableKey='';
  const key='adsn-analytics-v1';
  const host=document.createElement('div');
  host.id='adsn-measurement';
  const root=host.attachShadow({mode:'open'});
  const footer=document.querySelector('footer .wrap.head') || document.querySelector('footer:not(dialog footer)');
  (footer || document.body).append(host);
  root.innerHTML=`
    <style>
      :host{font:14px/1.4 Inter,Arial,sans-serif;letter-spacing:normal;text-transform:none;color:inherit;display:block}
      [hidden]{display:none!important}
      button{cursor:pointer;font:inherit;color:inherit}
      #settings{border:none;background:none;text-decoration:underline;padding:10px 4px;font-size:13px}
      :host([standalone]){text-align:center;padding:8px}
      dialog::backdrop{background:#08182e80}
      dialog{margin:auto;box-sizing:border-box;width:min(368px,calc(100vw - 24px));max-height:85dvh;overflow:auto;padding:16px 18px;background:#fff9ee;color:#112544;border:1px solid #112544;border-top:4px solid #bd1917;box-shadow:0 6px 32px #08182e22;text-align:left}
      p{margin:0 0 12px}strong{font-size:16px;display:block;margin-bottom:4px}
      div{display:flex;gap:10px}
      div button{flex:1;border:1px solid #112544;background:transparent;min-height:42px;font-weight:700;border-radius:4px}
      div button:is(:hover,:focus-visible){color:white;background:#112544}
    </style>
    <button id="settings" aria-haspopup="dialog" type="button">Analytics settings</button>
    <dialog aria-label="Analytics cookies">
      <strong>Analytics cookies</strong><p id="status"></p>
      <p>Google Analytics cookies help ADSN measure visits, referral sources and clicks. You can change your choice here anytime.</p>
      <div><button type="button" id="no">Decline</button><button type="button" id="yes">Allow</button></div>
    <button type="button" id="close" style="border:none;background:none;text-decoration:underline;margin-top:10px;padding:6px">Close</button></dialog>`;
  if(!footer)host.setAttribute('standalone','');
  const panel=root.querySelector('dialog'),settings=root.querySelector('#settings');
  let enabled=false,started=false;
  function read(){
    try{
      const pref=JSON.parse(localStorage.getItem(key));
      if(pref?.until>Date.now() && ['yes','no'].includes(pref.choice))return pref.choice;
    }catch{}
    return null;
  }
  function apply(choice){
    if(panel.open)panel.close();
    enabled=choice==='yes';
    if(enabled && !started){
      started=true;
      start();
    }else if(!enabled && started){
      window['ga-disable-'+id]=true;
      try{
        for(const name of ['_ga','_ga_'+id.slice(2)]){
          for(const domain of ['','; Domain=theadsn.com']) document.cookie=name+'=; Max-Age=0; Path=/'+domain;
        }
      }catch{}
      location.reload();
    }
  }
  function decide(choice){
    try{localStorage.setItem(key,JSON.stringify({choice,until:Date.now()+180*86400000}))}catch{}
    apply(choice);
  }
  settings.onclick=()=>{
    root.querySelector('#status').textContent=enabled?'Analytics is on.':'Analytics is off.';
    panel.showModal();
  };
  root.querySelector('#close').onclick=()=>panel.close();
  root.querySelector('#yes').onclick=()=>decide('yes');
  root.querySelector('#no').onclick=()=>decide('no');
  window.addEventListener('storage',e=>{if(e.key===key || e.key===null)apply(read())});
  window.addEventListener('pageshow',e=>{if(e.persisted)apply(read())});
  apply(read());
  if(aggregateURL && publishableKey){
    const parts=location.pathname.toLowerCase().split('/');
    const area=parts[1],topic=parts[2]||'';
    const section_name=!area?'home':area==='answers'?
      (['benchmarks','interviews','earnings'].includes(topic)?topic:/^(creator-|youtube-rpm)/.test(topic)?'creators':'answers'):
      (['daily','sponsor','irl','adsys','unwrapped','ventures'].includes(area)?area:'other');
    let domain='';
    try{domain=new URL(document.referrer).hostname.replace(/^www\./,'')}catch{}
    const claim=(new URLSearchParams(location.search).get('utm_source')||'').toLowerCase().replace(/^www\./,'');
    const provider=Object.hasOwn(providers,claim)?providers[claim]:Object.values(providers).includes(claim)?claim:'';
    const source_name=Object.hasOwn(providers,domain)?'ref_'+providers[domain]:
      !domain?(provider?'utm_'+provider:'direct'):domain===location.hostname?'internal':
      /(^|\.)(google|bing|duckduckgo)\.com$/.test(domain)?'search':
      /(^|\.)(linkedin\.com|x\.com|t\.co|instagram\.com|youtube\.com|facebook\.com)$/.test(domain)?'social':'other';
    function count(metric){
      if(read()==='no'||navigator.globalPrivacyControl||navigator.doNotTrack==='1')return;
      fetch(aggregateURL,{method:'POST',credentials:'omit',referrerPolicy:'no-referrer',
        headers:{apikey:publishableKey,'Content-Type':'application/json'},keepalive:true,
        body:JSON.stringify({section_name,source_name,metric})}).catch(()=>{});
    }
    if(document.prerendering)document.addEventListener('prerenderingchange',()=>count('view'),{once:true});
    else count('view');
    const playing=new WeakSet();
    document.addEventListener('playing',e=>{
      if(e.target.matches?.('#clip-player[open] video')&&!playing.has(e.target)){
        playing.add(e.target);count('clip_start');
      }
    },true);
    document.addEventListener('close',e=>{if(e.target.id==='clip-player')e.target.querySelectorAll('video').forEach(v=>playing.delete(v))},true);
    document.addEventListener('click',e=>{if(e.target.closest?.('#sponsorMail'))count('sponsor_click')},true);
    root.querySelector('dialog p:nth-of-type(2)').textContent='ADSN counts page loads, broad traffic sources, clip starts and sponsor clicks without cookies or visitor IDs. Hosting providers may log requests. Allow adds Google Analytics cookies. Decline stops both types of measurement on this browser.';
    settings.addEventListener('click',()=>{root.querySelector('#status').textContent=enabled?'Google Analytics is on.':read()==='no'?'Measurement is off.':'Only cookieless counts are on.'});
  }

  function start(){
    const page = new URL(location.pathname, location.origin);
    const query = new URLSearchParams(location.search);
    for (const key of ['utm_source','utm_medium','utm_campaign','utm_content']) {
      const value = query.get(key);
      if (value && /^[a-z0-9_-]{1,64}$/i.test(value)) page.searchParams.set(key,value);
    }
    let ref = '';
    try { ref = new URL(document.referrer).origin; } catch {}
    window.dataLayer = window.dataLayer || [];
    function tag(){ window.dataLayer.push(arguments); }
    tag('consent','default',{ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',analytics_storage:'granted'});
    window.gtag=window.gtag || tag;
    tag('js',new Date());
    tag('config',id,{page_location:page.href,page_referrer:ref,cookie_expires:15552000,allow_google_signals:false,allow_ad_personalization_signals:false});
    const script = document.createElement('script');
    script.async = true;
    script.referrerPolicy = 'origin';
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + id;
    document.head.append(script);
    function event(name,params={}){if(enabled)tag('event',name,{send_to:id,...params})}
    // Count detectable arrivals, never infer AI traffic from direct visits or Google search.
    const origin = ref ? new URL(ref).hostname.replace(/^www\./,'') : '';
    const campaign = (query.get('utm_source') || '').toLowerCase().replace(/^www\./,'');
    const fromRef = Object.hasOwn(providers, origin) ? providers[origin] : '';
    const fromTag = Object.hasOwn(providers,campaign) ? providers[campaign] :
      (Object.values(providers).includes(campaign) ? campaign : '');
    const ai = fromRef || (!origin && fromTag);
    const answers = /^\/answers(?:\/|$)/.test(page.pathname);
    if (ai) {
      const params = {ai_source:ai,source_signal:fromRef?'referrer':'utm'};
      // Event names remain reportable even without a registered custom dimension.
      event('ai_arrival_'+ai,params);
      if (answers) event('answer_ai_visit',params);
    }
    const seen = new WeakSet();
    document.addEventListener('click', e => {
      const a = e.target.closest('a,button');
      if (!a) return;
      if (a.matches('[data-reference]') || (answers && a.hostname && a.hostname !== location.hostname && a.matches('main a'))) {
        event('reference_click',{source:a.hostname});
      }
      if (answers && a.hostname === location.hostname && a.pathname?.endsWith('.json')) event('answer_json_click');
      if (answers && a.hash === '#cite') event('answer_cite_click');
      if (answers && a.hostname === location.hostname && a.pathname?.startsWith('/answers/earnings/') && a.hash && a.pathname !== page.pathname) event('answer_filing_detail_click');
      if (a.matches('.story')) event('daily_story_open',{story_path:a.pathname+a.hash});
      if (a.matches('.tile')) event('episode_select',{episode:a.textContent.slice(0,95)});
      if (a.matches('#sponsorMail')) event('sponsor_contact_click');
      if (a.matches('.newsitem')) event('news_desk_click');
      if (!a.dataset.adsn) return;
      const list = a.dataset.adsn;
      setTimeout(()=>{
        for (const el of document.body.children) {
          const root = el.shadowRoot;
          if (!root?.querySelector('dialog[open] #submit')) continue;
          event('signup_open',{list});
          const title = root.querySelector('#title');
          if (!title) continue; title.dataset.adsnList=list; if (seen.has(title)) continue;
          seen.add(title);
          new MutationObserver(()=>{
            if (title.textContent==='Check your inbox') event('signup_accepted',{list:title.dataset.adsnList});
          }).observe(title,{childList:true});
        }
      });
    },true);
  
  }
})();
