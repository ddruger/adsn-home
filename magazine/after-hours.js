// 2026 editorial copy. Original episode titles and post text live in catalog.js.
const coverStories=[
 {story:0,visual:7,post:0,span:'Jan – Mar',picks:[0,1,4,5,8,10],
  headline:'The bot has<br><em>a credit card.</em>',name:'The bot has a credit card.',
  pitch:'We spent 20 years proving we weren’t robots so we could buy stuff. Then Visa gave the robots a card.',
  caption:'Your app has <mark>one user.</mark>',
  text:'It’s you. Daniel has a question for the people building an app every weekend. Who’s downloading it?',
  deck:'Somewhere, a shopping agent is trying to click all the squares with a bus.',
  copy:[
   'You sell a carry-on. It fits in the overhead bin, costs $179 and can get to my house by Friday. I would like to give you my money.',
   'One small issue. I sent my assistant to buy it. The dimensions are in a photo. The delivery date shows up three screens into checkout. And a pop-up wants my email so I can spin a wheel.',
   'Fantastic wheel, by the way.',
   'In January we talked about Google and Shopify’s Universal Commerce Protocol, a way for stores and assistants to handle a purchase together. By March we were talking about Visa giving agents cards.',
   'If you run that store, give a coworker your product feed and a stopwatch. Ask them to find the bag. If they have to call you, congratulations. You’re the API.'
  ]},
 {story:3,visual:16,post:10,span:'Apr – Jun',picks:[14,18,19,22,24,25],
  headline:'Who approved<br><em>FINAL_v7.pdf?</em>',name:'Who approved FINAL_v7.pdf?',
  pitch:'Julia Knight rebuilt her agency’s back end in three weeks. Some of us have been waiting longer than that for a logo in PNG.',
  caption:'Your landlord is <mark>ChatGPT.</mark>',
  text:'Build inside ChatGPT or on your own site? The foot traffic is incredible. Anybody seen the lease?',
  deck:'Please disregard v7. The CEO just discovered Canva.',
  copy:[
   'Here’s a fun way to ruin an agency’s afternoon. Pick one Instagram post and ask everyone who touched it to join a Zoom.',
   'Look at all those little squares. For one post.',
   'Julia Knight used Claude to rebuild the back end of Knight Vision in three weeks. She told us how work spread across five roles could come together in one.',
   'Follow that post backward. Somebody caught a product claim that was wrong. Somebody else copied a comment from an email into a spreadsheet so a third person could paste it into Slack. You probably know which job you want the software to do.',
   'The part we’d love to sit in on is the creative review. You can finally make 40 versions of an ad by lunch. Who’s willing to say the first idea sucked?'
  ]},
 {story:7,visual:33,post:19,span:'Jul – Sep',picks:[28,30,31,37,39,41],
  headline:'Six months.<br><em>One weird foot.</em>',name:'Six months. One weird foot.',
  pitch:'Your running shoe review peaked in April. In October, a guy with a very wide foot and $160 finds it on Google. How long was that deal again?',
  caption:'Tax jokes. <mark>Net of groans.</mark>',
  text:'Jason Levin would like a word with the funniest person in accounting. Both of you, actually.',
  deck:'We regret to inform you that the creator is now an SEO department.',
  copy:[
   'For the sake of argument, say you made a video about running shoes in April. It did great. The brand got a screenshot of the views, you got paid, everyone moved on.',
   'In October, a guy Googles whether the shoes will fit his very wide feet. At 1 minute and 12 seconds, you turn the shoe sideways and answer his exact question. He buys a pair.',
   'A quick moment of silence for the April wrap report.',
   'In August we talked about creators connecting their profiles to Google Search Console. Now you can see the questions that keep sending people to an old post. Some of those people are standing in a store with the shoe in their hand.',
   'Next time the sponsor asks what you’ve got coming up, pull up the video they already paid for. Somebody owes that foot a commission.'
  ]},
 {story:11,visual:55,post:48,span:'Oct – Dec',picks:[47,48,52,54,57,58],
  headline:'Dear Acura,<br><em>it’s not you.</em>',name:'Dear Acura, it’s not you.',
  pitch:'It’s Google. Dan Taylor’s son wanted an Acura. His dad changed the search and the family bought a Mazda. Brutal way to lose a layup.',
  caption:'Daniel got <mark>influenced.</mark>',
  text:'Two years shopping for an Eight Sleep. One Black Friday watching Orion’s founder in the replies. Guess who got paid.',
  deck:'Somebody at Mazda should send Google’s ads team a very nice fruit basket.',
  copy:[
   'Google’s Dan Taylor needed to find his son a car before he went back to university. His son was an Acura guy. Dan even knew the search.',
   '>Acura Integra near me.|Dan Taylor, on his usual search',
   'Four words. A dealer’s dream. All that’s left is to find a guy with a giant inflatable tube man and a free Saturday.',
   'Except this time Dan tried AI Mode. He described the car his son needed and left out the brand. Try both searches below.',
   '@query',
   'He got prices, YouTube reviews, expert opinions and places to test-drive. The family bought a Mazda, a brand that hadn’t made the original list.',
   'Now picture the two marketing teams on Monday morning. One had all the branded search intent. The other sold a car.'
  ]}
];
for(const q of coverStories)Object.assign(articles[q.story],{title:q.name,deck:q.deck,copy:q.copy,minutes:1});
const credits=[
 'No robots were asked to identify a bicycle.',
 'Please see the attached attachment.',
 'This impression has a 4E width.',
 'Last click takes credit for this page.'
];
const nominees=[
 {title:'The bot with a Visa',pitch:'Passed the credit check. Still working on the crosswalks.',line:'The card is in the mail. The bot is refreshing the tracking page 900 times a second.',ep:7},
 {title:'Your email security scanner',pitch:'Opened the newsletter. Clicked every link. Bought absolutely nothing.',line:'A historic night for click-through rates. Sales has requested a recount.',ep:24},
 {title:'Buttox Ads',pitch:'For bravely asking if there’s any inventory left back there.',line:'A standing ovation. For viewability reasons, please remain standing.',ep:39},
 {title:'Orion’s Harry Gestetner',pitch:'Got Daniel to buy the product and then talk about it on his own show.',line:'We’d like to thank Harry for the pitch and Daniel for supplying the conversion.',ep:56}
];
const trophy='<svg aria-hidden="true" viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round"><path d="M17 11h30c0 16-2 26-15 29-13-3-15-13-15-29ZM17 16H7q1 16 15 16m25-16h10Q56 32 42 32M32 40v10l-11 4v3h22v-3l-11-4M10 7 7 4m47 3 3-3M32 5V2"/><path fill="currentColor" stroke="none" d="m26 16 14 8-6 1 3 6-4 2-3-6-4 4Z"/></svg>';
function prize(){
 const chosen=nominees[golden];
 const title='<div class="showbiz">'+trophy+' ADSN &nbsp; ★ &nbsp; CLASS OF 2026</div>';
 if(!chosen)return title+'<h2>The Golden Click</h2><p class="introVote">Who did the most for advertising this year? You’re the entire jury. We blew the budget on the trophy.</p><div class="ballot">'+nominees.map((n,i)=>'<button data-win="'+i+'">'+ink(['card',24,39,56][i])+'<span><b>'+n.title+'</b><small>'+n.pitch+'</small></span><span class="circle"></span></button>').join('')+'</div><p class="localNote">Pick one to award the trophy. Your vote stays on this device.</p>';
 return '<section class="winner"><div class="prizeIcon">'+ink('cup')+'</div><div class="mono">Your Golden Click goes to</div><h2>'+chosen.title+'</h2><p>'+chosen.line+'</p><button class="dark" data-ep="'+chosen.ep+'">'+ico('play')+' Open the episode</button><button class="redo" data-win="-1">Demand a recount</button></section>';
}
function backPage(){
 return '<div class="outro"><div class="signTop">'+edition+'<span>2026 &nbsp; // &nbsp; OUT OF OFFICE</span></div><h1>You made it.<br><em>Bill the client.</em></h1><div class="receipt"><div><b>ADSN</b><span>Expense report #061</span></div><p>Strategic research <i></i> 61 episodes</p><p>Thought leadership <i></i> 53 posts</p><p>Meetings avoided <i></i> Priceless</p><strong>Approved by &nbsp; <em>James &amp; Daniel</em></strong></div><button class="givePrize" data-panel="prize">'+ink('finish')+'<span>The Golden Click<small>Pick the year’s most ridiculous win</small></span>'+ico('next')+'</button><p>Thanks for listening. See you in 2027.</p><button data-story="14">We also started a fund '+ico('next')+'</button><div class="archives"><button data-panel="episodes">61 episodes</button><button data-panel="feed">53 LinkedIn posts</button></div></div>'
}
