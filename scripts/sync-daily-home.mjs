// Build the newsstand and individual stories from the already-public Daily.
// Never write to the edition itself or use private review content.
import fs from 'node:fs';
import {dirname} from 'node:path';

const site='https://theadsn.com';
const read=path=>fs.existsSync(path)?fs.readFileSync(path,'utf8'):null;
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const plain=html=>html.replace(/<[^>]*>/g,'').replace(/&(amp|quot|nbsp|lt|gt|rsquo|lsquo|rdquo|ldquo|mdash|ndash|#39);/g,(_,name)=>({
  amp:'&',quot:'"',nbsp:' ',lt:'<',gt:'>',rsquo:'’',lsquo:'‘',rdquo:'”',ldquo:'“',mdash:'—',ndash:'–','#39':"'"
})[name]).replace(/\s+/g,' ').trim();
const sections=/^(?:the daily|the big story|the week in ads|posts? of the (?:day|week)|from adsn|what we['’]re watching|share (?:&|and) subscribe)$/i;
const decks=new Map([
  ['Peak advertising? The hotel still has 12 empty rooms.', 'If AI books your hotel without showing you an ad, who gets paid for the booking?'],
  ['Amazon has a follow-up question. How much?', 'Amazon’s reported talks with Meta hinge on shopping data and a possible commission.'],
  ['Google has two answers to a $1,000 question.', 'How much do you have to spend to run Google lead forms? It depends which guide you read.']
]);
function summary(title,body){
  if(decks.has(title))return decks.get(title);
  const paragraph=[...body.matchAll(/<p\b([^>]*)>([\s\S]*?)<\/p>/gi)].find(m=>!m[1].includes('class="tag"'));
  if(!paragraph)return '';
  const text=plain(paragraph[2]);
  const sentences=new Intl.Segmenter('en',{granularity:'sentence'}).segment(text);
  let result='';
  for(const {segment} of sentences){
    if((result+segment).trim().length>138)break;
    result+=segment;
    if(result.trim().length>=52)break;
  }
  return result.trim()||text.slice(0,135).replace(/\s+\S*$/,'')+'…';
}

const home=read('index.html'),xml=read('sitemap.xml');
const valid=JSON.parse(read('daily/editions.json')).filter(d=>/^\d{4}-\d{2}-\d{2}$/.test(d.date)).sort((a,b)=>b.date.localeCompare(a.date));
const latest=valid[0];
if(!latest?.stories?.length)throw Error('No published Daily stories');
const url='/daily/'+latest.date+'/',edition=read(url.slice(1)+'index.html');
const shell=edition?.match(/<body\b[^>]*>[\s\S]*?<main\b[^>]*>/)?.[0];
const footer=edition?.split('</main>')[1];
if(!edition?.includes(site+url)||!shell||!footer)throw Error('Cannot verify archived edition');
const day=new Date(latest.date+'T12:00Z');
const stamp=day.toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric',timeZone:'UTC'}).toUpperCase();
const date=day.toLocaleDateString('en-US',{month:'long',day:'numeric',year:'numeric',timeZone:'UTC'});
const weekly=latest.date>='2027-01-01'&&day.getUTCDay()===5;
const brand=weekly?'Weekly':'Daily';
const stories=[];
for(const [i,story] of latest.stories.entries()){
  const id='story-'+(i+1);
  const body=edition.match(new RegExp('<article\\b[^>]*\\bid="'+id+'"[^>]*>([\\s\\S]*?)</article>'))?.[1];
  if(!story.title||!body)throw Error('Missing archived article '+id);
  const title=story.title.trim();
  if(sections.test(plain(title)))continue;
  const content=body.replace(/^\s*<h2\b[^>]*>([\s\S]*?)<\/h2>/i,(all,label)=>plain(label)===title?'':all);
  stories.push({title,content,deck:summary(title,content),href:url+id+'/'});
}
if(!stories.length)throw Error('No standalone headlines in edition');

function page({title,content,deck,href}){
  const canonical=site+href;
  const headline=esc(title),name=headline+' | ADSN '+brand,description=esc(deck||title);
  const img=content.match(/<img\b[^>]*>/i)?.[0];
  const src=img?.match(/\bsrc="([^"]+)"/)?.[1];
  const image=src?new URL(plain(src),site+url).href:site+'/social/adsn-paper.jpg';
  const alt=src?plain(img.match(/\balt="([^"]*)"/)?.[1]||title):'ADSN hosts and the red ADSN wordmark';
  const schema={'@context':'https://schema.org','@type':'NewsArticle',headline:title,description:deck||title,datePublished:latest.date,url:canonical,image,publisher:{'@type':'Organization',name:'ADSN',url:site+'/'}};
  return `<!doctype html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${name}</title><meta name="description" content="${description}">
<link rel="canonical" href="${canonical}">
<meta property="og:type" content="article"><meta property="og:site_name" content="ADSN">
<meta property="og:title" content="${name}"><meta property="og:description" content="${description}">
<meta property="og:url" content="${canonical}"><meta property="og:image" content="${esc(image)}"><meta property="og:image:alt" content="${esc(alt)}">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:site" content="@The_ADSN">
<meta name="twitter:title" content="${name}"><meta name="twitter:description" content="${description}">
<meta name="twitter:image" content="${esc(image)}"><meta name="twitter:image:alt" content="${esc(alt)}">
<meta name="robots" content="max-image-preview:large">
<script type="application/ld+json">${JSON.stringify(schema).replaceAll('<','\\u003c')}</script>
<link rel="icon" href="/assets/red-a-v2.png"><link rel="apple-touch-icon" href="/assets/red-a-touch-v2.png">
<link rel="stylesheet" href="/assets/masthead.css?v=watch1"><link rel="stylesheet" href="/assets/daily-story.css?v=1">
<script defer src="/assets/traffic.js"></script><script defer src="/assets/masthead.js?v=stories1"></script></head>
${shell}
<nav class="story-nav" aria-label="Story navigation"><a href="/#daily">← All headlines</a><a href="${url}">Full edition →</a></nav>
<article>
<div class="story-byline"><b><span>ADSN</span> ${brand.toUpperCase()}</b><time datetime="${latest.date}">${date}</time></div>
<h1>${headline}</h1>
${content}
<div data-daily-story-share></div>
</article>
<a class="edition-link" href="${url}">Read the full ${date} edition →</a>
</main>${footer}`;
}

const pattern=/<span class="stamp">[^<]*<\/span><\/div>\s*<a class="story first"[\s\S]*?<a class="read" href="[^"]*">[\s\S]*?<\/a>/;
if(!pattern.test(home)||!xml.includes('</urlset>'))throw Error('Unexpected homepage or sitemap format');
const links=stories.map(({title,deck,href},i)=>`<a class="story${i===0?' first':''}" href="${href}"><h3>${esc(title)}</h3>${deck?'<p>'+esc(deck)+'</p>':''}</a>`).join('\n');
const snippet=`<span class="stamp">${stamp}</span></div>
${links}
<a class="read" href="${url}">Read the full edition → <span>${weekly?'Week in Review':'3 min read'}</span></a>`;
const seen=new Set([...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1]));
const urls=valid.map(d=>'/daily/'+d.date+'/').filter(path=>!seen.has(site+path)&&read(path.slice(1)+'index.html')?.includes(site+path));
urls.push(...stories.map(s=>s.href).filter(path=>!seen.has(site+path)));
const pages=stories.map(s=>[s.href.slice(1)+'index.html',page(s)]);
pages.push(['index.html',home.replace(pattern,()=>snippet)],['sitemap.xml',xml.replace('</urlset>',urls.map(u=>'  <url><loc>'+site+u+'</loc></url>\n').join('')+'</urlset>')]);
for(const [path,html] of pages){
  if(read(path)===html)continue;
  fs.mkdirSync(dirname(path),{recursive:true});
  fs.writeFileSync(path,html);
}
console.log('Verified '+stories.length+' homepage stories for '+latest.date+'.');
