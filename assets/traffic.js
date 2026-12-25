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
  // Count detectable arrivals, never infer AI traffic from direct visits or Google search.
  const providers = {
    'chatgpt.com':'chatgpt','chat.openai.com':'chatgpt','perplexity.ai':'perplexity',
    'claude.ai':'claude','gemini.google.com':'gemini','copilot.microsoft.com':'copilot',
    'grok.com':'grok','chat.deepseek.com':'deepseek','chat.mistral.ai':'mistral'
  };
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
})();
