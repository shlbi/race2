// Rush • animated destinations, region discovery, organizer entry points and global navigation.
const worldSection=document.getElementById('worldRaces'),citySection=document.getElementById('destinations');
const hostSection=document.getElementById('hostRace'),lastSection=document.getElementById('enduranceFooter');
const orbitArt=['city0','road4','road5','city3','trail0','swim7','cycle6','city4','trail1','road10','road0','road9'];
const orbitRaces=[77,125,130,231,15,17,18,244,306,267,215,192];
const featuredWorld=[125,15,130,17,231,173,18,215,77,306,152,244];
const siteColumns=[
 ['Disciplines',['Marathon','sport:4'],['Half marathon','sport:3'],['Trail running','sport:6'],['Ultra','sport:5'],['Triathlon','sport:8'],['Cycling','sport:7']],
 ['Popular regions',['United States','country:US'],['China','country:CN'],['Japan','country:JP'],['Spain','country:ES'],['Australia','country:AU'],['United Kingdom','country:GB']],
 ['Plan a race',['Race calendar','calendar'],['Global race map','plan:map'],['Race Match Studio','plan:match'],['Compare races','plan:compare'],['Past reviews','plan:reviews'],['Saved races','saved']],
 ['Platform',['For organizers','organizer:organizers'],['Organizer Center','organizer:center'],['Data partnerships','organizer:partners'],['Partner API','organizer:api'],['Data sources','sources']],
 ['WorldEndurance',['Journal','journal'],['Mission','info:mission'],['About','info:about'],['Opportunities','info:opportunities'],['Copyright / DMCA','info:copyright']]
];
const rushPrefsKey='we.rush.display.1';
let displayLocale='en-US',displayCurrency='USD',limitMotion=false;
try{
 const p=JSON.parse(localStorage.getItem(rushPrefsKey)||'{}');
 if(['en-US','en-GB','zh-CN'].includes(p.locale))displayLocale=p.locale;
 if(['USD','GBP','EUR','CNY','CAD','JPY','AUD'].includes(p.currency))displayCurrency=p.currency;
 limitMotion=p.still===true;
}catch{}
let circlePaused=false,skipSpin=false,spinVisible=false,spinTimer=0,previousTime=0,orbitAngle=192,rowsObserver,spinObserver,ringTiles=[],places=[];
const scrollLeftIcon='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.6" aria-hidden="true"><path d="M20 12H4m7-7-7 7 7 7"/></svg>';
// Group by exact city and region, so similarly named destinations stay distinct.
function cityKey(r){return [r.country,r.region||'',r.city].join('|')}
// Generate the list once from the same race records used by search.
function cityList(){
 const index=new Map();
 for(const r of sorted){
  const id=cityKey(r);
  if(!index.has(id))index.set(id,{id,city:r.city,caption:r.region?r.region+', '+r.nation:r.nation,n:0,i:r.i});
  index.get(id).n++;
 }
 return Array.from(index.values()).sort(/* Put frequently represented destinations first. */(a,b)=>b.n-a.n||a.city.localeCompare(b.city))
}
// Filter the city picker without regenerating the input.
function cityResults(query){
 const shortlist=places.filter(/* Normalize accented place names. */p=>normalized(p.city+' '+p.caption).includes(normalized(query)));
 const list=sheet.querySelector('.cityResults');
 list.innerHTML=shortlist.length?shortlist.map(/* Link each destination directly to its races. */p=>btn('city:'+p.i,'<span>'+esc(p.city)+'<small>'+esc(p.caption)+'</small></span><span>'+p.n+(p.n===1?' race':' races')+icon('chevron-right',17)+'</span>','cityRow')).join(''):'<p>No matching cities. Try another city or country.</p>';
 list.scrollTop=0
}
// Offer an exact city picker from the center of the image orbit.
function openCities(){
 openSheet('Browse cities','<label class="query cityFind">'+icon('search')+'<input type="search" placeholder="City or country" aria-label="Find a city" autocomplete="off"></label><div class="cityResults"></div>');
 cityResults('');
 const input=sheet.querySelector('input');
 input.oninput=/* Keep the city choice list in sync. */()=>cityResults(input.value);
 if(matchMedia('(pointer:fine)').matches)input.focus({preventScroll:true})
}
// Position tiles on a continuous ellipse while the photos remain upright.
function drawRing(){
 for(let i=0;i<ringTiles.length;i++){
  const theta=(orbitAngle+i*360/ringTiles.length)*Math.PI/180;
  ringTiles[i].style.transform='translate3d(calc(var(--rx) * '+Math.cos(theta).toFixed(5)+'),calc(var(--ry) * '+Math.sin(theta).toFixed(5)+'),0)';
 }
}
// Use elapsed time to keep the orbit speed consistent across device refresh rates.
function spinFrame(now){
 if(previousTime)orbitAngle=(orbitAngle+Math.min(70,now-previousTime)*.0075)%360;
 previousTime=now;drawRing();spinTimer=requestAnimationFrame(spinFrame)
}
// Honor explicit pause, touch interaction, hidden tabs and material outside the viewport.
function syncRing(){
 cancelAnimationFrame(spinTimer);previousTime=0;
 if(!ringTiles.length)return;
 const control=citySection.querySelector('.orbitMotion');
 control.innerHTML=icon(circlePaused?'play':'pause',15);
 control.title=circlePaused?'Play city photos':'Pause city photos';
 control.setAttribute('aria-label',control.title);
 if(!circlePaused&&!skipSpin&&spinVisible&&!document.hidden&&!sheet.open)spinTimer=requestAnimationFrame(spinFrame)
}
// Keep the clickable photos still while a visitor is targeting them.
function setupRing(){
 ringTiles=Array.from(citySection.querySelectorAll('.orbitTile'));
 for(const tile of ringTiles){
  tile.onpointerenter=/* Hold the target on mouse approach. */e=>{if(e.pointerType==='mouse'){skipSpin=true;syncRing()}};
  tile.onpointerleave=/* Continue after the pointer exits the thumbnail. */()=>{skipSpin=false;syncRing()};
  tile.onfocus=/* Hold the image while keyboard focus remains. */()=>{if(tile.matches(':focus-visible')){skipSpin=true;syncRing()}};
  tile.onblur=/* Release keyboard focus. */()=>{skipSpin=false;syncRing()};
 }
 drawRing();syncRing();
 spinObserver=new IntersectionObserver(/* Stop animation when the orbit is offscreen. */entries=>{spinVisible=entries[0].isIntersecting;syncRing()});
 spinObserver.observe(citySection.querySelector('.orbitStage'))
}
// Keep the international carousel independent from the city picker and search results.
function worldMarkup(){
 const cards=featuredWorld.map(/* Keep the same save action and organizer details as directory cards. */i=>{
  const r=races[i],pic=({152:'city1',173:'road4',215:'road0',244:'city0'})[i]||r.pic;
  const title=({17:'World Triathlon Finals',215:'Sydney Marathon'})[i]||r.name;
  const body='<img loading="lazy" decoding="async" src="media/'+pic+'.webp" alt=""><span class="worldMeta">'+esc(r.nation)+' · '+date(r.date)+'</span><strong>'+esc(title)+'</strong>';
  return '<article>'+btn('detail:'+i,body,'travelCover')+mark(i)+'</article>'
 }).join('');
 const railNav=btn('across:-1',scrollLeftIcon,'travelPrevious','Previous races')+btn('across:1',scrollLeftIcon,'travelNext','Next races');
 return '<div class="worldTitle"><h2 id="worldHeading">Races around the world</h2><div class="travelNav">'+railNav+'</div></div><div class="travelRail" tabindex="0" role="group" aria-label="Featured international races">'+cards+'</div>';
}
// Render a standalone city picker beneath the directory, regardless of its result count.
function destinationMarkup(){
 const photos=orbitArt.map(/* Reuse the original Cinema thumbnails in their original order. */(file,i)=>btn('detail:'+orbitRaces[i],'<img loading="lazy" decoding="async" src="media/'+file+'.webp" alt="">','orbitTile',races[orbitRaces[i]].name)).join('');
 return '<div class="orbitStage"><div class="orbitHub"><h2 id="cityHeading">Where to next?</h2>'+btn('cities','Browse cities','boxBtn')+'</div><div class="orbitRing">'+photos+'</div>'+btn('spin','','orbitMotion','Pause city photos')+'</div>';
}
// Move one race at a time, looping back at the end of the strip.
function across(delta){
 const rail=worldSection.querySelector('.travelRail'),step=rail.children[1].offsetLeft-rail.children[0].offsetLeft;
 const max=rail.scrollWidth-rail.clientWidth;
 let x=rail.scrollLeft+step*delta;
 if(delta<0&&rail.scrollLeft<2)x=max;
 if(delta>0&&rail.scrollLeft>max-2)x=0;
 rail.scrollTo({left:x,behavior:reduced.matches||limitMotion?'instant':'smooth'})
}
// Build the split organizer invitation with the original Toronto street photograph.
function organizerMarkup(){
 return '<div class="hostCopy"><h2>Put your race on<br> the map.</h2><p>Help runners find your event and get the details right before they register.</p><div>'+btn('organizer:organizers','For organizers'+scrollLeftIcon,'boxBtn')+btn('organizer:partners','Data partnerships'+scrollLeftIcon,'partnerLink')+'</div></div><div class="hostPhoto"><img src="media/city1.webp" alt="A field of runners racing down a Toronto street" loading="lazy"></div>'
}
// Render the wide footer, including a logo link and a compact local preferences bar.
function footerMarkup(){
 const columns=siteColumns.map(/* Keep a matching group of links for each subject. */([title,...links])=>'<nav aria-label="'+title+'"><h3>'+title+'</h3>'+links.map(/* Preserve the reading order within groups. */([name,action])=>btn(action,name)).join('')+'</nav>').join('');
 const message='A single calendar for the world’s<br> endurance races.';
 const globe=btn('preferences',icon('globe',19),'footIcon','Region and display preferences');
 const goUp=btn('home',icon('move-down',22),'footIcon toTop','Back to top');
 return '<div class="bottomGrid">'+btn('home',brand.replace('WorldEndurance',''),'footBadge','WorldEndurance home')+columns+'</div><div class="signOff">'+message+'</div><div class="finalLine"><div class="footTools">'+globe+goUp+'</div><div class="footFine"><div>'+btn('language',displayLocale==='zh-CN'?'English':'中文')+btn('preferences','Display preferences')+btn('preferences',displayCurrency,'currency')+'</div><div><span>© 2026 WorldEndurance</span>'+btn('info:privacy','Privacy')+btn('info:copyright','Copyright / DMCA')+'</div></div></div>';
}
// Release events from the preceding design and initialize only the active sections.
function mountRush(){
 spinObserver?.disconnect();rowsObserver?.disconnect();cancelAnimationFrame(spinTimer);ringTiles=[];
 const active=mode==='rush'&&!inGallery;
 for(const el of [worldSection,citySection,hostSection,lastSection]){el.hidden=!active;if(!active)el.replaceChildren()}
 if(!active)return;
 if(!places.length)places=cityList();
 circlePaused=limitMotion||reduced.matches;skipSpin=false;spinVisible=false;
 worldSection.innerHTML=worldMarkup();citySection.innerHTML=destinationMarkup();
 hostSection.innerHTML=organizerMarkup();lastSection.innerHTML=footerMarkup();
 setupRing();
 rowsObserver=new ResizeObserver(/* Pin a tall section only when its last row is visible. */rows=>{for(const row of rows)row.target.style.setProperty('--panelHeight',row.target.offsetHeight+'px')});
 rowsObserver.observe(worldSection);rowsObserver.observe(directory);rowsObserver.observe(citySection)
}
// Fade the outgoing sheet while its successor moves over it.
function shadeRush(listTop,cityTop,hostTop){
 if(inGallery)return;
 const h=innerHeight;
 // Each panel follows only the section immediately after it in document order.
 function applyShade(panel,nextTop,strength){
  const overlap=Math.max(0,Math.min(1,1-nextTop/Math.min(h,panel.offsetHeight)));
  panel.style.setProperty('--shade',limitMotion||reduced.matches?0:overlap*strength)
 }
 applyShade(worldSection,listTop,.24);
 applyShade(directory,cityTop,.19);
 applyShade(citySection,hostTop,.19)
}
document.addEventListener('visibilitychange',syncRing);
new MutationObserver(syncRing).observe(document.getElementById('sheet'),{attributes:true,attributeFilter:['open']});


// Present editorial and site information without sending visitors to the old website.
const pagesRush={
 about:['About WorldEndurance','WorldEndurance brings road races, trails, triathlons and cycling events into one calendar. Choose a destination, compare the dates and save the races you want to come back to.','This preview uses a December 2026 snapshot. Each event links to its source.'],
 mission:['Our mission','Make it easier to find a start line, whether it’s a first 5K close to home or a race on another continent.','We keep the event date separate from registration. When a source only gives a date, we ask you to check with the organizer.'],
 opportunities:['Opportunities','Organize an event or maintain a race calendar? Prepare a listing or a data partnership request for review on this device.','You can return to your drafts in Organizer Center.'],
 copyright:['Copyright / DMCA','For a copyright concern, record the affected listing, its URL, the material in question and the rights holder’s contact information. This preview doesn’t accept legal notices.','See the photography, footage and font credits below.'],
 privacy:['Privacy','Your saved races, display preferences and organizer drafts are stored in this browser. Clearing site data removes them.','Event and source links open third-party websites with their own privacy policies.'],
 weekend:['Planning a race weekend','Start with pickup times. A Sunday race with Saturday-only bib collection needs an earlier arrival than a race with morning pickup.','Find the start and finish before choosing where to stay. For a point-to-point course, check which end offers a shuttle and when the last one leaves.'],
 entries:['A race date is only half the story','An announced race can have a ballot, a qualifying window and charity entries, each with its own deadline. Check which route fits before making travel plans.','Open a listing and look at its registration status and source date. Use the event website for the current entry rules.'],
 trails:['Choosing a first trail race','Two courses of the same length can take very different amounts of time. Start with total climbing and the longest stretch between aid stations.','Check the course profile, cutoffs and required gear on the event website. A local race with a shorter distance can help you learn the terrain.']
};
// Link relevant next steps to each article.
function showRushPage(id){
 const [title,first,second]=pagesRush[id];
 let extra='';
 if(id==='copyright'||id==='about')extra='<a class="subLink" href="credits.txt" target="_blank" rel="noopener">View credits</a>';
 if(id==='opportunities')extra=btn('organizer:organizers','For organizers','major')+btn('organizer:partners','Data partnerships','subLink');
 if(id==='mission')extra=btn('sources','Data sources','major');
 if(id==='weekend'||id==='entries')extra=btn('calendar','Race calendar','major');
 if(id==='trails')extra=btn('sport:6','Browse trail races','major');
 openSheet(title,'<p>'+first+'</p><p>'+second+'</p>'+(extra?'<div class="rushNext">'+extra+'</div>':''),({trails:'trail8',entries:'road10',weekend:'city2'})[id])
}
// Keep the reading list small and centered on decisions a runner needs to make.
function openJournal(){
 let articles='';
 for(const [id,picture] of [['weekend','city2'],['entries','road10'],['trails','trail8']]){
  articles+=btn('info:'+id,'<img src="media/'+picture+'.webp" alt=""><span>'+pagesRush[id][0]+'</span>'+icon('chevron-right'),'journalRow')
 }
 openSheet('Journal',articles)
}
// Count actual catalog sources without implying that they all organize the races.
function showSources(){
 const counts=new Map();
 for(const r of races)counts.set(r.source,(counts.get(r.source)||0)+1);
 const list=Array.from(counts).sort(/* List large calendars first. */(a,b)=>b[1]-a[1]);
 openSheet('Data sources','<p>'+races.length+' listings from '+counts.size+' sources in this preview. Open a race to see its source and last check.</p><dl class="sourcesList">'+list.map(/* Display each provider and its edition count. */([s,n])=>'<dt>'+esc(s)+'</dt><dd>'+n+'</dd>').join('')+'</dl>')
}
// Choose date formatting, currency for future fee listings, and motion preferences locally.
function preferences(chinese=false){
 const selectLocale=chinese?(displayLocale==='zh-CN'?'en-US':'zh-CN'):displayLocale;
 const options=['USD','GBP','EUR','CNY','JPY','AUD','CAD'].map(/* Offer recognized currencies. */c=>'<option>'+c+'</option>').join('');
 openSheet('Display preferences','<form class="rushPrefs"><label>Date format<select name="locale"><option value="en-US">English (US)</option><option value="en-GB">English (UK)</option><option value="zh-CN">中文（中国）</option></select></label><label>Preferred currency<select name="currency">'+options+'</select><small>Entry fees are unavailable in this preview.</small></label><label class="checkPref"><input type="checkbox" name="still">Reduce motion</label><button class="major" type="submit">Apply preferences</button></form>');
 const form=sheet.querySelector('.rushPrefs');
 form.elements.locale.value=selectLocale;
 form.elements.currency.value=displayCurrency;
 form.elements.still.checked=limitMotion||reduced.matches;
 form.elements.still.disabled=reduced.matches;
 form.onsubmit=/* Synchronize the visible dates and motion controls without losing the scroll position. */e=>{
  e.preventDefault();
  displayLocale=form.elements.locale.value;displayCurrency=form.elements.currency.value;
  limitMotion=form.elements.still.checked&&!reduced.matches;
  try{localStorage.setItem(rushPrefsKey,JSON.stringify({locale:displayLocale,currency:displayCurrency,still:limitMotion}))}catch{notify('Preferences applied for this visit')}
  const position=scrollY;
  document.documentElement.classList.toggle('lowMotion',limitMotion);
  sheet.close();paused=limitMotion||reduced.matches;
  rushFrame();playState();renderDirectory();mountRush();window.scrollTo(0,position);onScroll();
 }
}
// Route each Rush-specific action to an in-site destination or dialog.
function rushAction(action,value){
 switch(action){
  case 'cities':openCities();break;
  case 'city':{const r=races[+value];browse({city:cityKey(r),q:r.city});break}
  case 'country':browse({country:value,q:region.of(value)});break;
  case 'sport':browse({type:formats[+value]});break;
  case 'across':across(+value);break;
  case 'spin':circlePaused=!circlePaused;syncRing();break;
  case 'organizer':organizerPanel(value);break;
  case 'plan':planningPanel(value);break;
  case 'info':showRushPage(value);break;
  case 'sources':showSources();break;
  case 'journal':openJournal();break;
  case 'language':preferences(true);break;
  case 'preferences':preferences();break;
  default:return false
 }
 return true
}
document.documentElement.classList.toggle('lowMotion',limitMotion);
