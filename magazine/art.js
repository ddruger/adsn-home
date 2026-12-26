// Each named guest is keyed to the same episode in the index, replay rack and story view.
const cast={
  0:'Mike Khristo',1:'Eric Seufert',2:'Sam Khoury',4:'Ben Putley',5:'Bryan Kim',
  6:'Dante DiCicco',8:'George Zhou',10:'Olivia Kory',16:'Julia Knight',
  22:'Brian Quinn',24:'Adam Ryan',28:'Joe Zappa',30:'Carter Munk',
  32:'Harry Campbell',35:'Dr. Neil Paulvin',37:'Eric Seufert',38:'Max Rivera',
  40:'Zach Greenberger',41:'Jason Levin',43:'Rob Leathern',45:'Jay Yang',
  47:'Chloe Wix & Mary Bloom',48:'Ari Paparo',50:'Jonathan Moffie & Joseph Hirsch',
  52:'Jenny Rothenberg',54:'Gokul Rajaram',55:'Dan Taylor',57:'Rob Wilk',
  58:'Andrea Tortella',59:'VG Ganesh',60:'George Zhou'
};
const largeArt=new Map([
 [7,['spring',0,'James Borow and Daniel Druger ring up an AI shopper and its mountain of luggage.']],
 [16,['spring',1,'Julia Knight slams a giant FINAL stamp on a mountain of paperwork.']],
 [33,['fall',0,'Daniel Druger films James Borow measuring an enormous red running shoe.']],
 [55,['fall',1,'Dan Taylor drives off in a red car holding a search cursor as a heartbroken Acura looks on.']]
]);
// Coordinates inset slightly from the ink rules to keep adjoining panels out of view.
const stripArt=new Map();
function strip(name,ids,rows,columns,width=1366,height=1151){
 const percent=p=>p.toFixed(4)+'%';
 ids.forEach((id,i)=>{
   const n=Math.floor(i/(columns[0].length-1)),xs=columns[n],j=i%(xs.length-1);
   const x=xs[j]+5,y=rows[n]+5,w=xs[j+1]-x-5,h=rows[n+1]-y-5;
   stripArt.set(id,'background-image:url(ink/'+name+'.webp);background-size:'+percent(100*width/w)+' '+percent(100*height/h)+';background-position:'+percent(100*x/(width-w))+' '+percent(100*y/(height-h)));
 });
}
[
 [24,28,30,37,47,48],
 [50,52,57,58,1,54],
 [32,35,40,41,43,45],
 [0,2,4,5,6,10],
 [8,22,38,59,60,'cup']
].forEach((ids,i)=>strip('cast'+(i+1),ids,[0,384,767,1151],Array(3).fill([0,683,1366])));
function ink(id){
 const panel=largeArt.get(id);
 if(panel)return '<span class="ink splash '+panel[0]+' '+(panel[1]?'lower':'upper')+'" role="img" aria-label="'+panel[2]+'"></span>';
 const alt=cast[id]?'role="img" aria-label="Cartoon of '+cast[id]+'"':'aria-hidden="true"';
 return stripArt.has(id)?'<span class="ink spot" '+alt+' style="'+stripArt.get(id)+'"></span>':'';
}
const rundownCols=Array(5).fill([0,418,837,1254]);
strip('run1',[3,9,11,12,13,14,15,17,18,19,20,21,23,25,26],[0,257,527,779,1012,1254],rundownCols,1254,1254);
strip('run2',[27,29,31,34,36,39,42,44,46,49,51,53,56,'card','finish'],[0,265,520,770,1012,1254],rundownCols,1254,1254);
