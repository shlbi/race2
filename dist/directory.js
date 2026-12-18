// The shared directory keeps the same results and organizers across design studies.
let showingSaved=false,filterType='',term='',period='',maxCards=12;
const formats=['All','5K','10K','Half marathon','Marathon','Ultra','Trail','Cycling','Triathlon'];
const months=[...new Set(races.map(/* Find available calendar months. */r=>r.date.slice(0,7)))].sort();
let calendarIndex=0,keepFilters=false,exactCity='',exactRegion='';
// Match exact distances so a half marathon never appears as a full marathon.
function fits(r){
 if(!filterType)return true;
 if(filterType==='Ultra')return r.sport==='Ultra'||(r.sport==='Trail'&&/\b(?:(?:[5-9]\d|\d{3})K|(?:[3-9]\d|100) mi)\b/i.test(r.distances));
 return r.sport===filterType||r.distances.split(', ').includes(filterType);
}
// Normalize multiword queries and apply saved, month and format restrictions together.
function matches(r){
 return r.date.startsWith(period)&&inSelection(r)
}
// Limit calendar counts to the same search and distance as the list.
function inSelection(r){
 if((showingSaved&&!favorites.has(r.id))||!fits(r))return false;
 if(exactRegion)return r.country===exactRegion;
 if(exactCity)return cityKey(r)===exactCity;
 return normalized(term).split(' ').every(/* Match each token independently. */part=>r.terms.includes(part))
}
// Use the event's original link and separate registration from its date.
function showRace(i){
 const r=races[i],d=date(r.date,{weekday:'short',month:'short',day:'numeric',year:'numeric'});
 const state=({open:'Open at last check',closed:'Closed at last check',sold_out:'Sold out at last check'})[r.status]||'Check with organizer';
 const desc=r.description&&!r.description.startsWith('Listed in the Abbott')?'<p>'+esc(r.description)+'</p>':'';
 const rows=[['calendar-days',d+(r.endDate&&r.date!==r.endDate?' – '+date(r.endDate):'')],['map-pin',r.place],['route',[r.sport,r.distances].filter(Boolean).join(' · ')],['ticket','Registration · '+state]];
 openSheet(r.name,'<div class="facts">'+rows.map(/* Label each race fact by icon. */row=>'<div>'+icon(row[0],19)+esc(row[1])+'</div>').join('')+'</div>'+desc+'<div class="detailActions"><a class="major" href="'+esc(r.url)+'" target="_blank" rel="noopener noreferrer">Event website '+icon('external-link',16)+'</a>'+mark(i,true)+'</div><small>Source · <a href="'+esc(r.sourceUrl||r.url)+'" target="_blank" rel="noreferrer">'+esc(r.source)+'</a>'+(r.checkedAt?' · '+date(r.checkedAt.slice(0,10)):'')+'</small>',r.pic)
}
// Open the same accessible dialog for race details, menu and calendar.
function openSheet(title,body,picture){
 sheet.innerHTML=btn('close',icon('x',20),'round close','Close')+(picture?'<div class="photo"><img src="media/'+picture+'.webp" alt=""></div>':'')+'<div class="sheetBody"><h2 id="dialogTitle">'+esc(title)+'</h2>'+body+'</div>';
 if(!sheet.open)sheet.showModal();
 sheet.scrollTop=0;document.body.classList.add('locked');playState();
}
// Choose a month or narrow directly to a start day.
function openDates(index,retain=keepFilters){
 keepFilters=retain;
 calendarIndex=index??Math.max(0,months.indexOf(period.slice(0,7)));
 const prefix=months[calendarIndex],first=new Date(prefix+'-01T12:00:00Z'),n=new Date(Date.UTC(first.getUTCFullYear(),first.getUTCMonth()+1,0)).getUTCDate();
 const dates=sorted.filter(/* Show races in the selected month. */r=>r.date.startsWith(prefix)&&(!keepFilters||inSelection(r)));
 let grid='<div class="days">';
 for(const d of 'SMTWTFS')grid+='<span>'+d+'</span>';
 grid+='<i style="display:'+(first.getUTCDay()?'block':'none')+';grid-column:span '+(first.getUTCDay()||1)+'"></i>';
 for(let i=1;i<=n;i++){
  const id=prefix+'-'+String(i).padStart(2,'0');
  const count=dates.filter(/* Count only starts on this day. */r=>r.date===id).length;
  grid+=btn('date:'+id,i,count?'activeDate':'',date(id)+' · '+count+' races',count?'':'disabled');
 }
 const title=date(prefix+'-01',{month:'long',year:'numeric'});
 const options=months.map(/* Fast selection by month. */(m,k)=>'<option value="'+k+'" '+(k===calendarIndex?'selected':'')+'>'+date(m+'-01',{month:'long',year:'numeric'})+'</option>').join('');
 openSheet('Race calendar','<div class="monthTools">'+btn('month:-1',icon('chevron-left',20),'round ring','Previous month',calendarIndex?'':'disabled')+'<label>'+title+icon('chevron-down',17)+'<select aria-label="Month">'+options+'</select></label>'+btn('month:1',icon('chevron-right',20),'round ring','Next month',calendarIndex===months.length-1?'disabled':'')+'</div>'+grid+'</div>'+btn('date:'+prefix,(dates.length?'See '+dates.length+(dates.length===1?' race':' races'):'No matches')+' in '+date(prefix+'-01',{month:'long'}),'major monthAll','',dates.length?'':'disabled'));
 sheet.querySelector('select').onchange=/* Open the selected month. */e=>openDates(Number(e.target.value));
}
// Build a race tile, ticket or row depending on the current design.
function result(r){
 const month=date(r.date,{month:'short'}),day=date(r.date,{day:'numeric'});
 const when=date(r.date,{weekday:'short',month:'short',day:'numeric',year:'numeric'});
 const ticket='<span class="stamp"><span>'+month+'</span><strong>'+day+'</strong></span>';
 const photo='<span class="picture"><img loading="lazy" alt="" src="media/'+r.pic+'.webp"></span>';
 const info='<span class="raceInfo"><span class="when">'+when+'</span><strong>'+esc(r.name)+'</strong><span class="small">'+esc(r.place)+(r.distances?' · '+esc(r.distances):'')+'</span></span>';
 return '<article>'+btn('detail:'+r.i,(mode==='deck'?ticket:'')+photo+info,'openRace')+mark(r.i)+'</article>';
}
// Select one of the distance or sport filters.
function filters(){
 const bar=document.getElementById('formats');
 bar.innerHTML=formats.map(/* Expose the selected filter to assistive technologies. */(v,i)=>btn('kind:'+i,v,'',v,'aria-pressed="'+((filterType||'All')===v)+'"')).join('');
 const chosen=bar.querySelector('[aria-pressed=true]');
 bar.scrollLeft=Math.max(0,chosen.offsetLeft-bar.clientWidth/2);
}
// Update the results only, leaving focus and the typing cursor untouched.
function renderResults(){
 const items=sorted.filter(matches),n=items.length;
 const initial=mode==='rush'&&!showingSaved&&!term&&!period&&!filterType&&maxCards===12;
 const count=initial?(matchMedia('(max-width:680px)').matches?3:6):maxCards;
 document.getElementById('howMany').textContent=n+' '+(n===1?'race':'races');
 const nothing=showingSaved&&!favorites.size;
 const empty='<div class="empty">'+icon(nothing?'bookmark':'search',32)+'<h3>'+(nothing?'Your saved races will appear here':'No races match these filters')+'</h3>'+btn(nothing?'all':'reset',nothing?'Browse all races':'Clear filters','major')+'</div>';
 document.getElementById('tiles').innerHTML=n?items.slice(0,count).map(result).join(''):empty;
 const more=document.getElementById('more');
 more.hidden=n<=count;
 more.innerHTML=n>count?btn('more','Show more races','ghost'):'';
 document.getElementById('clear').hidden=!term&&!period&&!filterType;
}
// Attach listeners directly to the current search input.
function renderDirectory(){
 const dateText=period?(period.length===7?date(period+'-01',{month:'long',year:'numeric'}):date(period)):'Any date';
 directory.innerHTML='<div class="inside"><div class="directoryTop"><h2>'+(showingSaved?'Saved races':'All races')+'</h2>'+btn(showingSaved?'all':'home',showingSaved?'All races':'Back to top','subLink')+'</div><div class="searchRow"><label class="query">'+icon('search')+'<input type="search" placeholder="Race, city or country" value="'+esc(term)+'" aria-label="Search races" maxlength="100"></label>'+btn('calendar',icon('calendar-days')+'<span>'+dateText+'</span>','dateButton',dateText)+'</div><div id="formats"></div><div class="tally"><span id="howMany" aria-live="polite"></span><span id="clear">'+btn('reset','Clear filters '+icon('x',15))+'</span></div><div id="tiles"></div><div id="more"></div><footer>'+btn('home',brand,'wordmark')+'<div><a href="compare.html">Compare designs</a> · <a href="credits.txt" target="_blank">Credits</a></div></footer></div>';
 document.querySelector('.query input').oninput=/* Filter on every change, including browser clear. */e=>{exactCity='';exactRegion='';term=e.target.value;maxCards=12;renderResults()};
 if(mode==='rush')directory.querySelector('footer').remove();
 filters();renderResults()
}
// Move directly into a filter state without scrolling through intermediate pages.
function browse({saved=false,type='',q='',date='',focus=false,city='',country=''}={}){
 sheet.close();exactCity=city;exactRegion=country;
 showingSaved=saved;filterType=type;term=q;period=date;maxCards=12;
 renderDirectory();
 const top=document.getElementById('listStart').getBoundingClientRect().top+scrollY;
 if(focus){
  window.scrollTo(0,top);document.querySelector('.query input').focus({preventScroll:true});
 }else moveTo(top)
}
// Keep actions that change the result set in one place.
function directoryClick(action,p){
 switch(action){
  case 'more':maxCards+=12;renderResults();break;
  case 'kind':filterType=Number(p)?formats[Number(p)]:'';maxCards=12;filters();renderResults();break;
  case 'reset':browse({saved:showingSaved});break;
  case 'date':browse(keepFilters?{date:p,saved:showingSaved,type:filterType,q:term,city:exactCity,country:exactRegion}:{date:p});break;
  case 'month':openDates(calendarIndex+Number(p));break;
 }
}
