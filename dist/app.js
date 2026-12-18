// WorldEndurance • one shared set of bookmarks, three ways to discover a race.
const root=document.getElementById('cover'),header=document.getElementById('header'),directory=document.getElementById('discover'),picker=document.getElementById('switch'),sheet=document.getElementById('sheet');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const names=['rush','deck','pace'];
const inGallery=new URLSearchParams(location.search).has('cover')&&self!==top;
if(inGallery){document.documentElement.classList.add('framed');picker.hidden=true}
const region=new Intl.DisplayNames(['en'],{type:'region'});
const modes={rush:'Rush',deck:'Deck',pace:'Pace'};
icons.rush='<path d="M2 19 9 5M9 19 16 5M16 19 23 5" stroke-width="3.4" stroke-linecap="butt"/>';
icons.pace='<path d="M2 13h5l4-10 4 18 3-8h4"/>';
icons.deck='<rect x="8" y="4" width="12" height="16" rx="2" transform="rotate(11 14 12)"/><path d="M5 5 3 5.5l2 14 5-.5"/>';
const brand='<svg viewBox="0 0 49 28" fill="currentColor" aria-hidden="true"><path d="M1 3h8l2 14L21 3h7l2 14L40 3h8L31 25h-7l-2-13-10 13H5z"/></svg>WorldEndurance';
const key='we.motion.favorites.1';
let favorites=new Set(),mode='rush',hidePicker=false,resetNotice,prior=0;
try{favorites=new Set(JSON.parse(localStorage.getItem(key)||'[]'))}catch{}
const artwork={0:'city4',1:'trail1',2:'road5',3:'trail8',4:'trail2',5:'swim7',6:'city10',7:'city3',8:'road0',9:'trail0',10:'city1',11:'city0',12:'trail1',13:'trail2',14:'alpine4',15:'trail0',16:'road9',17:'swim7',18:'cycle6',19:'cycle0',20:'track3',77:'tokyo',125:'boston',130:'gold',231:'velocity',306:'trail2'};
const aliases={130:'London Marathon',15:'UTMB Mont-Blanc',231:'Berlin Marathon',244:'Chicago Marathon',173:'Cape Town Marathon',271:'New York City Marathon'};
const trailArt=['trail1','trail0','trail2','trail8','alpine4'];
const photos=['road10','city4','city1','road4','city3','city0','city2','road5','city10','city6','road9','shoe1'];
// Normalize accents and punctuation in event names.
function normalized(s){return String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim()}
// Prepare each fixed snapshot record once for search.
function prepare(r,i){
 r.i=i;r.name=aliases[i]||r.title;
 r.pic=artwork[i]||(r.sport==='Cycling'?'cycle0':r.sport==='Triathlon'?'swim7':r.sport!=='Road'?trailArt[i%trailArt.length]:photos[i%photos.length]);
 r.nation=region.of(r.country);
 r.place=r.city+', '+(r.region||r.nation);
 r.terms=normalized([r.name,r.title,r.city,r.region,r.country,r.nation,r.sport,r.distances,r.host].join(' '));
}
races.forEach(prepare);
// Sort a copy so editorial selections retain their image references.
function byDate(a,b){return a.date.localeCompare(b.date)}
const sorted=races.slice().sort(byDate);
// Escape user and catalog values for markup.
function esc(v){return String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;")}
// Keep dates stable in every time zone.
function date(d,opts={month:'short',day:'numeric',year:'numeric'}){return new Date(d+'T12:00:00Z').toLocaleDateString(displayLocale,{...opts,timeZone:'UTC'})}
// Use the same icon dimensions for interactive and decorative elements.
function icon(id,size=20){return '<svg aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round" stroke-linejoin="round">'+icons[id]+'</svg>'}
// Keep all icon buttons named for screen readers.
function btn(action,body,cl='',title='',attrs=''){return '<button type="button" data-do="'+esc(action)+'" class="'+cl+'" '+(title?'aria-label="'+esc(title)+'" title="'+esc(title)+'"':'')+' '+attrs+'>'+body+'</button>'}
// Reflect shared saved state in a race control.
function mark(i,full=false){
 const on=favorites.has(races[i].id);
 return btn('save:'+i,icon('bookmark',19)+(full?(on?'Saved':'Save') :''), (full?'saveFull':'mark')+(on?' on':''),on?'Remove from saved':'Save race','aria-pressed="'+on+'"')
}
// Return to saved races across themes and refreshes.
function save(i){
 const id=races[i].id;
 if(favorites.has(id))favorites.delete(id);else favorites.add(id);
 let persistent=true;
 try{localStorage.setItem(key,JSON.stringify([...favorites]))}catch{persistent=false}
 for(const b of document.querySelectorAll('[data-do="save:'+i+'"]'))b.outerHTML=mark(i,b.classList.contains('saveFull'));
 if(showingSaved)renderResults();
 if(!sheet.open)notify(favorites.has(id)?(persistent?'Race saved':'Saved for this visit'):'Removed from saved');
}
// Display brief confirmation without stealing focus.
function notify(s){
 const el=document.querySelector('#notice');el.textContent=s;el.classList.add('show');clearTimeout(resetNotice);
 resetNotice=setTimeout(/* Fade the transient message. */()=>el.classList.remove('show'),1800);
}
// Render the navigation once per design.
function nav(){
 header.innerHTML=btn('home',brand,'wordmark','WorldEndurance home')+'<nav>'+btn('home','Discover','current')+btn('all','All races')+btn('calendar','Calendar')+(mode==='rush'?btn('cities','Cities'):'')+'</nav><div class="tools">'+btn('search',icon('search',21),'round','Search races')+btn('saved',icon('bookmark',18)+'<span>Saved</span>','ghost','Saved races')+btn('menu',icon('menu',22),'round hamb','Menu')+'</div>';
}
// Hide the comparison control without losing it.
function switcher(){
 picker.classList.toggle('tiny',hidePicker);
 picker.innerHTML=hidePicker?btn('expand',icon('layers-2',18),'','Compare designs'):names.map(/* Announce the selected design. */ n=>btn('theme:'+n,icon(n,16)+modes[n],'','Show '+modes[n],'aria-pressed="'+(mode===n)+'"')).join('')+btn('hide',icon('x',16),'shrink','Minimize design picker');
}
// Replace the hero, retaining saved editions and a shareable design URL.
function launch(){
 stopCovers();
 if(sheet.open)sheet.close();
 const id=new URLSearchParams(location.search).get('design')||location.hash.slice(1);
 mode=names.includes(id)?id:'rush';document.body.className=mode;
 document.title=modes[mode]+' · WorldEndurance';
 document.querySelector('meta[name=theme-color]').content={rush:'#991b14',deck:'#f8f7f3',pace:'#111111'}[mode];
 window.scrollTo(0,0);prior=0;header.className='';
 root.innerHTML='';root.style.setProperty('--scroll',0);
 picker.hidden=mode==='rush'||inGallery;
 nav();switcher();drawCover();renderDirectory();mountRush();onScroll();
}
// Update history only for actual concept changes.
function changeMode(name){
 if(mode!==name)history.pushState({},'','?design='+name);
 launch();
}
// Keep the scene visible behind the next sheet as the user scrolls.
function onScroll(){
 const top=Math.max(0,scrollY),h=root.offsetHeight;
 const y=header.offsetHeight;
 const flat=document.getElementById('worldStart').getBoundingClientRect().top<=y;
 const listTop=document.getElementById('listStart').getBoundingClientRect().top;
 const cityTop=document.getElementById('cityStart').getBoundingClientRect().top;
 const hostTop=document.getElementById('hostStart').getBoundingClientRect().top;
 const active=mode==='rush'&&hostTop<=y?'':mode==='rush'&&cityTop<=y?'cities':listTop<=y?'all':'home';
 if(mode==='rush')shadeRush(listTop,cityTop,hostTop);
 if(top<12||top<prior-3)header.classList.remove('up');
 else if(top>prior+3&&top>35)header.classList.add('up');
 header.classList.toggle('flat',flat);
 for(const b of header.querySelectorAll('nav button'))b.classList.toggle('current',b.dataset.do===active);
 if(top<h*1.3)root.style.setProperty('--scroll',reduced.matches||limitMotion?0:Math.min(1,top/(.76*h)));
 if(Math.abs(top-prior)>3)prior=top;
 const off=top>h*.8;
 if(off!==sceneOff){sceneOff=off;playState()}
}
// Use instant movement if motion reduction was requested.
function moveTo(top){window.scrollTo({top,behavior:reduced.matches||limitMotion?'instant':'smooth'})}
// Send controls to the proper screen or dialog.
function click(e){
 if(e.target===sheet){const r=sheet.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)sheet.close();return}
 const b=e.target.closest('[data-do]');if(!b||b.disabled)return;
 if(e.detail&&header.contains(b))b.blur();
 const [action,param]=b.dataset.do.split(':');
 switch(action){
  case 'theme':changeMode(param);break;
  case 'hide':hidePicker=true;switcher();break;
  case 'expand':hidePicker=false;switcher();break;
  case 'home':sheet.close();moveTo(0);break;
  case 'search':browse({focus:true});break;
  case 'saved':browse({saved:true});break;
  case 'all':browse();break;
  case 'close':sheet.close();break;
  case 'save':save(+param);break;
  case 'detail':showRace(+param);break;
  case 'menu':openSheet('Menu','<div class="menuItems">'+btn('home','Discover')+btn('all','All races')+btn('calendar','Calendar')+(mode==='rush'?btn('cities','Cities')+btn('organizer:organizers','For organizers'):'')+btn('saved','Saved races')+btn('search','Search')+'</div>');break;
  case 'calendar':openDates(undefined,directory.contains(b));break;
  default:if(!rushAction(action,param)&&!coverClick(action,param))directoryClick(action,param);
 }
}
// Provide arrows for scene navigation and slash for search.
function keys(e){
 if(sheet.open||e.target.matches('input,select,textarea')||e.altKey||e.metaKey||e.ctrlKey)return;
 if(e.key==='/'){e.preventDefault();browse({focus:true})}
 if(scrollY<root.offsetHeight*.6&&['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();step(e.key==='ArrowRight'?1:-1)}
}
window.addEventListener('scroll',onScroll,{passive:true});
window.addEventListener('resize',onScroll);
window.addEventListener('popstate',launch);
window.addEventListener('pointermove',/* Reveal navigation near the top of the window. */e=>{if(e.clientY<32&&e.pointerType==='mouse')header.classList.remove('up')});
document.addEventListener('click',click);
document.addEventListener('keydown',keys);
document.addEventListener('visibilitychange',playState);
sheet.addEventListener('close',/* Resume the active film after dismissing a detail sheet. */()=>{document.body.classList.remove('locked');playState()});
launch();
