(() => {
  if (location.hostname !== 'theadsn.com' || navigator.globalPrivacyControl || navigator.doNotTrack === '1') return;
  const id = 'G-FTJBRD7TCP';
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
  tag('consent','default',{ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',analytics_storage:'denied'});
  tag('js',new Date());
  tag('config',id,{page_location:page.href,page_referrer:ref,allow_google_signals:false,allow_ad_personalization_signals:false});
  const script = document.createElement('script');
  script.async = true;
  script.referrerPolicy = 'origin';
  script.src = 'https://www.googletagmanager.com/gtag/js?id=' + id;
  document.head.append(script);
  function event(name,params={}){tag('event',name,{send_to:id,...params})}
  // Count referred visits separately from citations, which may never generate a click.
  if (page.pathname.startsWith('/answers/')) {
    const providers = {'chatgpt.com':'chatgpt','chat.openai.com':'chatgpt','perplexity.ai':'perplexity','claude.ai':'claude','gemini.google.com':'gemini','copilot.microsoft.com':'copilot','grok.com':'grok'};
    const origin = ref ? new URL(ref).hostname.replace(/^www\./,'') : '';
    const campaign = (query.get('utm_source') || '').toLowerCase();
    const via = Object.hasOwn(providers,origin) ? origin : (origin ? '' : campaign);
    if (Object.hasOwn(providers,via)) event('answer_ai_visit',{ai_source:providers[via],source_signal:origin?'referrer':'utm'});
  }
  const seen = new WeakSet();
  document.addEventListener('click', e => {
    const a = e.target.closest('a,button');
    if (!a) return;
    if (a.matches('[data-reference]')) event('reference_click',{source:a.hostname});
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
})();
