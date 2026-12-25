// Read only the existing public archive; never publish editions or send email.
import fs from 'node:fs';
const syncDaily=function syncDaily(home,xml,issues,read){
 const esc=s=>String(s??"").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;");
 const valid=issues.filter(d=>/^\d{4}-\d{2}-\d{2}$/.test(d.date)).sort((a,b)=>b.date.localeCompare(a.date));
 if(!valid.length)throw Error("No published Daily archive entries");
 const latest=valid[0],url="/daily/"+latest.date+"/",canonical="https://theadsn.com"+url,edition=read("daily/"+latest.date+"/index.html");
 if(!edition||!edition.includes(canonical)||!Array.isArray(latest.stories)||!latest.stories.length||latest.stories.some((story,i)=>!story.title||!edition.includes('id="story-'+(i+1)+'"')))throw Error("Cannot verify latest archived edition; leaving homepage unchanged");
 const date=new Date(latest.date+"T12:00Z").toLocaleDateString("en-US",{weekday:"short",month:"short",day:"numeric",timeZone:"UTC"}).toUpperCase();
 const pattern=/<span class="stamp">[^<]*<\/span><\/div>\s*<a class="story first"[\s\S]*?<a class="read" href="[^"]*">/;
 if(!pattern.test(home))throw Error("Homepage Daily layout changed; no fallback written");
 const snippet='<span class="stamp">'+date+'</span></div>\n'+latest.stories.map((story,i)=>'<a class="story'+(i===0?' first':'')+'" href="'+url+'#story-'+(i+1)+'"><span class="label">ADSN Daily</span><h3>'+esc(story.title)+'</h3></a>').join('\n')+'\n<a class="read" href="'+url+'">';
 const seen=new Set([...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1]));const urls=valid.map(d=>({path:"daily/"+d.date+"/index.html",url:"https://theadsn.com/daily/"+d.date+"/"})).filter(d=>!seen.has(d.url)&&read(d.path)?.includes(d.url)).map(d=>d.url);
 if(!xml.includes("</urlset>"))throw Error("Invalid sitemap");
 return {home:home.replace(pattern,snippet),xml:xml.replace("</urlset>",urls.map(u=>'  <url><loc>'+u+'</loc></url>\n').join('')+"</urlset>")};
};
const home=fs.readFileSync('index.html','utf8'),xml=fs.readFileSync('sitemap.xml','utf8'),issues=JSON.parse(fs.readFileSync('daily/editions.json','utf8'));
const out=syncDaily(home,xml,issues,p=>fs.existsSync(p)?fs.readFileSync(p,'utf8'):null);
if(out.home!==home)fs.writeFileSync('index.html',out.home);
if(out.xml!==xml)fs.writeFileSync('sitemap.xml',out.xml);
console.log('Verified the homepage fallback against the public Daily archive.');
