() => {
window.printCard=async (D,i,W,H,logo,item)=>{
 await Promise.all([400,700].map(w=>document.fonts.load(w+' 42px ADSN')));
 const canvas=document.createElement('canvas');canvas.width=W;canvas.height=H;
 const c=canvas.getContext('2d'),wide=W>H,story=H>1500,w=wide?1800:1080,h=H*w/W;
 c.scale(W/w,W/w);
 const paper='#f7efdf',navy='#102543',red='#c51613',hot='#ff5644',blue='#537394',dark=i===1||i===3,ink=dark?paper:navy,bg=dark?navy:paper,accent=dark?hot:red;
 const rect=(x,y,a,b,color)=>{c.fillStyle=color;c.fillRect(x,y,a,b)};
 const poly=(pts,color)=>{c.beginPath();pts.forEach(([x,y])=>c.lineTo(x,y));c.closePath();c.fillStyle=color;c.fill()};
 function txt(str,x,y,size,color=ink,max=w-120,align='left',opt=''){
  c.save();c.translate(x,y);c.textAlign=align;c.textBaseline='alphabetic';
  c.font=(opt.includes('r')?400:700)+' '+size+'px ADSN';
  c.letterSpacing=(size*(opt.includes('l')?.087:opt.includes('r')?-.016:opt.includes('b')?-.066:-.037))+'px';
  if(opt.includes('i'))c.transform(1,0,-.13,1,0,0);
  c.scale(Math.min(1,max/c.measureText(str).width),1);c.fillStyle=color;
  if(opt.includes('b')){c.lineWidth=size*.022;c.lineJoin='round';c.strokeStyle=color;c.strokeText(str,0,0)}
  c.fillText(str,0,0);c.restore()
 }
 let seed=5268;function rand(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
 function tear(y,fill){let pts=[[0,h],[0,y]],a=0;for(let x=0;x<w+8;x+=5){a=.88*a+(rand()-.5)*6;pts.push([x,y+a+Math.sin(x/80)*4])}poly([...pts,[w,h]],fill)}
 function dots(x,y,rad,color){
 c.save();c.translate(x,y);c.rotate(-.24);c.fillStyle=color;
 for(let j=-rad;j<rad;j+=12)for(let k=-rad;k<rad;k+=12){let r=5*(1-Math.hypot(k,j)/rad);if(r>.45){c.beginPath();c.arc(k,j,r,0,7);c.fill()}}c.restore()}
 const money=x=>'$'+(x/1e9).toFixed(3)+'B',pct=x=>x.toFixed(1)+'%';
 const latest=D.growth.slice().sort((a,b)=>a.end.localeCompare(b.end)||a.q-b.q).at(-1),trend=D.growth.filter(v=>!!v.q===!!latest.q).slice(-3),q=trend[2],a=D.intensity.at(-1),r=q.rows,t=r[0],other=r[1].name+' + '+r[2].name;
 rect(0,0,w,h,bg);
 if(dark)dots(w-6,0,570,'#ffffff24');else dots(w-5,0,450,'#1125441b');
 const img=new Image();img.src=logo;await img.decode();
 const stamp=document.createElement('canvas');stamp.width=540;stamp.height=130;let sc=stamp.getContext('2d');sc.drawImage(img,0,0,540,130);
 if(dark){sc.globalCompositeOperation='source-in';sc.fillStyle=paper;sc.fillRect(0,0,540,130)}
 const offset=story?155:0;c.save();c.translate(0,offset);
 c.drawImage(stamp,56,53,248,60);
 txt('RESEARCH',315,111,40,ink,245,'left','bi');
 txt(item.period.toUpperCase(),w-60,104,31,ink,310,'right','l');
 rect(60,145,w-120,4,ink);
 for(let k=0;k<3;k++){let x=61+19*k;poly([[x,211],[x+12,211],[x+24,177],[x+12,177]],accent)}
 txt(item.series.toUpperCase(),133,209,34,accent,730,'left','il');
 const shift=story?102:0;c.translate(0,shift);
 function main(a,b,sz=96){txt(a,56,wide?375:360,sz,ink,wide?720:950,'left','b');txt(b,56,wide?480:465,sz,ink,wide?720:950,'left','b')}
 function box(x,y,width,height,fn){c.save();c.translate(x,y);c.scale(width/960,height/600);fn();c.restore()}
 if(i===0){
  dots(w-40,wide?482:610,wide?410:500,'#c5161326');
  let X=wide?860:60,Y=wide?315:920,sz=wide?252:359;
  txt(pct(t.share),wide?40:30,wide?522:592,sz,red,wide?742:972,'left','b');
  let line=wide?610:708;
  txt('of the trio’s ad growth',58,line,wide?61:79,ink,wide?710:958,'left','b');
  txt('came from '+t.name+'.',58,line+(wide?70:87),wide?61:79,ink,wide?710:950,'left','b');
  txt(money(q.net)+' in combined year-over-year growth',X,Y,wide?41:39,ink,wide?880:960);
  let width=wide?874:959,left=X;
  r.forEach((v,j)=>{let n=width*v.share/100;rect(left,Y+39,n-4,wide?90:77,[red,navy,blue][j]);left+=n});
  r.forEach((v,j)=>{let x=X+j*width/3;rect(x,Y+175,21,21,[red,navy,blue][j]);txt(v.name,x+33,Y+197,34,ink,width/3-43);txt(pct(v.share),x,Y+266,59,ink,width/3-15,'left','b')})
 }else if(i===1){
  main('Who added more','ad revenue?',90);
  txt(q.q?'Change from the same quarter last year':'Change from the prior year',60,wide?558:536,wide?33:36,paper,wide?720:960,'left','r');
  let diff=2*t.change-q.net,lead=diff>0?t.name:other;
  txt(lead+' led by '+money(Math.abs(diff))+'.',60,wide?696:1164,wide?54:48,hot,wide?718:955,'left','b');
  box(wide?860:60,wide?225:600,wide?875:960,wide?529:466,()=>{
   poly([[0,0],[960,0],[960,263],[0,330]],red);
   poly([[0,345],[960,278],[960,600],[0,600]],paper);
   dots(965,42,382,'#ffffff41');dots(-20,540,330,'#11254426');
   txt(t.name.toUpperCase(),32,87,54,paper,820,'left','bi');
   txt(money(t.change),26,242,168,paper,865,'left','b');
   txt(other.toUpperCase(),919,405,54,navy,860,'right','bi');
   txt(money(q.net-t.change),913,562,168,navy,875,'right','b');
   c.save();c.translate(482,302);c.rotate(-.072);rect(-69,-48,138,96,navy);txt('VS',-4,24,65,paper,112,'center','bi');c.restore()
  })
 }else if(i===2){
  main('Advertising','intensity',96);
  txt('Reported advertising expense ÷ revenue',60,wide?555:536,wide?34:38,ink,wide?730:955,'left','r');
  txt('Top 5 of 12 companies',60,wide?656:1165,wide?40:34,red,wide?670:460);
  txt('Panel median  '+a.median.toFixed(2)+'%',wide?60:1020,wide?709:1165,wide?40:34,ink,wide?705:484,wide?'left':'right');
  box(wide?848:60,wide?220:604,wide?888:960,wide?540:493,()=>{
    a.rows.slice(0,5).forEach((v,k)=>{
      let y=120*k;
      rect(0,y,960,2,'#10254345');txt('0'+(k+1),0,y+77,42,red,68,'left','i');
      txt(v.name,88,y+76,49,navy,353);
      rect(475,y+37,238,40,'#10254318');rect(475,y+37,238*v.pct/a.rows[0].pct,40,k?navy:red);
      txt(v.pct.toFixed(2)+'%',958,y+78,54,k?navy:red,218,'right','b')
    });rect(0,598,960,2,navy)
  })
 }else{
  let dir=q.growth<trend[1].growth?'slowed to':q.growth>trend[1].growth?'rose to':'held at';
  main('Ad growth',dir+' '+pct(q.growth),96);
  const y=wide?561:549;
  txt('Meta, Google and Amazon combined',60,y,wide?37:42,paper,wide?710:960);
  txt('Ad revenue growth vs. a year earlier',60,y+52,wide?32:36,paper,wide?706:960,'left','r');
  box(wide?870:60,wide?250:667,wide?853:960,wide?492:504,()=>{
    let max=Math.ceil(Math.max(...trend.map(x=>x.growth))/4)*4,min=Math.min(0,Math.floor(Math.min(...trend.map(x=>x.growth))/4)*4);
    let Y=v=>490-(v-min)*386/(max-min);
    for(let k=0;k<=4;k++){let val=min+k*(max-min)/4,y=Y(val);rect(102,y,858,2,'#ffffff44');txt(val+'%',83,y+12,30,'#ced7e0',80,'right')}
    let points=trend.map((v,k)=>[203+k*322,Y(v.growth)]);
    let g=c.createLinearGradient(0,70,0,495);g.addColorStop(0,'#ff574480');g.addColorStop(1,'#ff574407');
    let missing=trend.slice(1).some((v,j)=>v.q?(v.year-trend[j].year)*4+v.q-trend[j].q!==1:v.year-trend[j].year!==1);
    if(missing){points.forEach(([x,y])=>rect(x-70,y,140,490-y,hot));}
    else{poly([...points,[847,490],[203,490]],g);
    c.beginPath();points.forEach(([x,y])=>c.lineTo(x,y));c.strokeStyle=hot;c.lineWidth=12;c.stroke()}
    points.forEach(([x,y],k)=>{c.fillStyle=paper;c.beginPath();c.arc(x,y,missing?0:16,0,7);c.fill();txt(pct(trend[k].growth),x,y-39,59,paper,205,'center','b');txt(trend[k].label,x,568,36,paper,218,'center')})
  })
 }
 c.restore();
 const foot=h-(story?285:wide?128:119);
 tear(foot,dark?paper:navy);
 const col=dark?navy:paper;
 txt('ADSN RESEARCH   /   SEC '+(i===2||!q.q?'10-K':'10-Q')+' FILINGS',59,foot+73,wide?26:22,col,wide?895:583,'left','l');
 txt('THEADSN.COM/RESEARCH',w-58,foot+73,wide?26:22,col,wide?580:369,'right','l');
 const pixels=c.getImageData(0,0,W,H),data=pixels.data;
 for(let j=0;j<data.length;j+=4){let n=(rand()+rand()-1)*13;data[j]+=n;data[j+1]+=n;data[j+2]+=n}c.putImageData(pixels,0,0);
 return canvas.toDataURL('image/png')
}
}
