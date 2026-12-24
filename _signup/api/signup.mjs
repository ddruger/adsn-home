const origin = 'https://theadsn.com';
const base = 'https://api.beehiiv.com/v2/publications/pub_c21bffdf-e7d0-4cef-b666-a86b8d538e4c';
const attempts = new Map();
export default async function signup(req,res) {
  res.setHeader('Cache-Control','no-store');
  res.setHeader('Vary','Origin');
  if(req.headers.origin !== origin) return res.status(403).end();
  res.setHeader('Access-Control-Allow-Origin',origin);
  res.setHeader('Access-Control-Allow-Methods','POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers','Content-Type');
  if(req.method==='OPTIONS') return res.status(204).end();
  if(req.method!=='POST') return res.status(405).end();
  if(req.headers['content-type']?.split(';')[0]!=='application/json') return res.status(415).end();
  const {list,email,name,company='',website}=req.body||{};
  const valid=(s,n)=>typeof s==='string' && s.length<=n && !/[\x00-\x1f]/.test(s);
  if(!['newsletter','daily','irl','adsys'].includes(list)||website||!valid(email,254)||!/^\S+@[^@\s]+\.[^@\s]+$/.test(email)||
     !valid(name,100)||!name.trim()||!valid(company,120)||(list==='irl'&&!company.trim()))return res.status(400).end();
  const key=process.env.BEEHIIV_API_KEY, id=process.env['LIST_'+list.toUpperCase()];
  if(!key || !/^nl_list_[a-f0-9-]{36}$/.test(id||'')) return res.status(503).end();
  const ip=req.headers['x-vercel-forwarded-for'] || req.socket.remoteAddress;
  const now=Date.now();
  for(const [k,v] of attempts) if(v.until<now) attempts.delete(k);
  const limit=attempts.get(ip)||{count:0,until:now+60000};
  attempts.set(ip,limit);
  if(++limit.count>8) return res.status(429).end();
  const post=async(path,body)=>fetch(base+path,{method:'POST',headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(5000)});
  const [first,...rest]=name.trim().split(/\s+/);
  const fields=[['first_name',first],['last_name',rest.join(' ')],['company',company.trim()]];
  try {
    const result=await post('/subscriptions',{email,reactivate_existing:false,send_welcome_email:false,
      double_opt_override:'on',skip_newsletter_list_auto_subscribe:true,newsletter_list_ids:[id],
      utm_source:'theadsn.com',utm_medium:'website',utm_campaign:list,
      custom_fields:fields.filter(([,value])=>value).map(([name,value])=>({name,value}))});
    if(!result.ok)return res.status(502).end();
    const {data}=await result.json();
    if(!data?.id || !['active','pending','validating'].includes(data.status))return res.status(502).end();
    if(data.status==='active' && result.status===200){
      const added=await post('/newsletter_lists/'+id+'/subscriptions',{subscription_id:data.id});
      if(!added.ok && added.status!==409)return res.status(502).end();
    }
    return res.status(200).json({accepted:true});
  } catch { return res.status(502).end(); }
}
