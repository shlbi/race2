// Rush, Deck and Pace use different gestures over a shared event selection.
const features=[77,231,130],posters=[125,130,15,77,231];
const lengths=[
 {text:'5K',filter:'5K',clip:'cityfilm'},
 {text:'10K',filter:'10K',clip:'track'},
 {text:'21K',filter:'Half marathon',clip:'sunrise'},
 {text:'42K',filter:'Marathon',clip:'cityfilm'},
 {text:'Ultra',filter:'Ultra',clip:'trail'}
];
let current=0,sceneOff=false,paused=false,cycle,dragStart=null,dragged=false;
// Wrapping navigation lets a visitor keep swiping in a single direction.
function wrap(i,n){return (i%n+n)%n}
// Remove playing media and scheduled slide changes.
function stopCovers(){clearTimeout(cycle);root.querySelector('video')?.pause();sceneOff=false;dragStart=null}
// Label the cinematic controls for both touch and keyboard users.
function transport(kind){
 return '<div class="flex turns">'+btn('step:-1',icon('chevron-left',22),'round ring','Previous '+kind)+btn('step:1',icon('chevron-right',22),'round ring','Next '+kind)+'</div>'
}
// Start a scene only while visible and unobscured.
function playState(){
 clearTimeout(cycle);
 const playing=!paused&&!sceneOff&&!document.hidden&&!sheet.open;
 root.classList.toggle('still',!playing);
 const video=root.querySelector('video');
 if(video){
  if(playing)video.play().catch(/* Allow manual playback on devices that block autoplay. */()=>{if(video.isConnected&&!sceneOff&&!document.hidden&&!sheet.open&&video.paused){paused=true;playState()}});
  else video.pause();
 }
 const control=root.querySelector('.motion');
 if(control){
  control.innerHTML=icon(paused?'play':'pause',17);
  control.title=paused?'Play':'Pause';control.setAttribute('aria-label',control.title);
 }
 if(playing&&mode==='rush'&&!inGallery)cycle=setTimeout(/* Change feature after a full reading interval. */()=>step(1),12000);
}
// Create the responsive feature layer for the chosen concept.
function drawCover(){
 paused=reduced.matches||limitMotion;current=mode==='pace'?1:0;
 if(mode==='rush')rush();
 if(mode==='deck')deck();
 if(mode==='pace')pace();
 playState();
}
// Reuse the same position for all three posters in the Rush sequence.
function rush(){
 const layers=features.map(/* Keep the resting photos behind the current runner. */ (i,k)=>'<div class="rushImage frame'+k+'"><img src="media/'+races[i].pic+'.webp" alt="" fetchpriority="'+(k?'low':'high')+'"></div>').join('');
 const entries=features.map(/* Offer single-tap city selection with a small preview. */ (i,k)=>btn('feature:'+k,'<img src="media/'+races[i].pic+'.webp" alt=""><span>'+races[i].city+'</span>','chapter','Feature '+races[i].name)).join('');
 root.innerHTML='<div class="rushLayer">'+layers+'</div><div class="rushTitle" aria-live="polite"></div><div class="rushBottom"><div class="chapters">'+entries+'</div><div class="flex cinemaNav">'+btn('pause','','round motion','Pause')+transport('race')+'</div></div>';
 rushFrame();
}
// Set the featured race and sync the thumbnail rail.
function rushFrame(){
 const r=races[features[current]];
 root.querySelectorAll('.rushImage').forEach(/* Crossfade the photographic background. */(el,k)=>el.classList.toggle('front',k===current));
 root.querySelectorAll('.chapter').forEach(/* Update the selected city. */(el,k)=>el.setAttribute('aria-pressed',k===current));
 root.querySelector('.rushTitle').innerHTML='<div class="raceMeta"><i class="flag '+r.country+'"></i>'+r.nation+'<b></b>'+date(r.date,{day:'numeric',month:'long',year:'numeric'})+'</div><h1><span>'+r.city+'</span> <span>Marathon</span></h1><div class="flex action">'+btn('detail:'+r.i,'Race details','major')+mark(r.i)+'</div>';
}
// Place the catalog search beside a stack of collectible city posters.
function deck(){
 const cards=posters.map(/* Print the location and event date onto each cover. */(i,k)=>{
  const r=races[i],place=i===15?'Mont-Blanc':r.city;
  return btn('poster:'+k,'<img draggable="false" src="media/'+r.pic+'.webp" alt=""><span class="pTop"><i class="flag '+r.country+'"></i>'+date(r.date,{day:'numeric',month:'short',year:'numeric'})+'</span><span class="pBottom"><span class="pCity">'+place+'</span><span class="pType">'+(i===15?'UTMB':'Marathon')+'</span></span>','poster p'+i,r.name);
 }).join('');
 root.innerHTML='<div class="deckContent"><div class="pitch"><h1>Find your<br><em>next race<span>.</span></em></h1><form id="instant" role="search"><input aria-label="Search by race or city" placeholder="Race, city or country" autocomplete="off" type="search" maxlength="100">'+btn('find',icon('search',22),'round','Search races')+'</form><div class="shortcuts">'+lengths.map(/* Filter races by distance in one tap. */(d,i)=>btn('filter:'+i,['5K','10K','Half','Marathon','Ultra'][i],'')).join('')+'</div></div><div class="art"><div class="posterStack">'+cards+'</div><div class="deckControls">'+btn('step:-1',icon('chevron-left',19),'round ring','Previous poster')+btn('showPoster','View race','')+btn('step:1',icon('chevron-right',19),'round ring','Next poster')+'</div></div></div>';
 root.querySelector('#instant').onsubmit=/* Search by keyboard or submit control. */e=>{e.preventDefault();deckSearch()};
 arrange();
}
// Reorder cards without a hard jump when wrapping the pile.
function arrange(){
 root.querySelectorAll('.poster').forEach(/* Set the distance from the active card. */(node,k)=>{
  const shift=wrap(k-current+2,posters.length)-2;
  node.dataset.offset=shift;node.tabIndex=Math.abs(shift)>1?-1:0;
  node.setAttribute('aria-label',(shift?'Feature ':'Open ')+races[posters[k]].name);
 });
}
// Move the search text into the filterable results.
function deckSearch(){
 const q=root.querySelector('#instant input').value.trim();browse({q,focus:!q})
}
// Place a continuously playing film behind a distance dial.
function pace(){
 const wheel=lengths.map(/* Lay out the dial options as accessible buttons. */(d,k)=>btn('dial:'+k,d.text,'digit','Select '+d.filter)).join('');
 const ticks=Array.from({length:61},/* Major and minor tick marks on the distance ruler. */(_,i)=>'<i class="'+(i%10===0?'large':i%5===0?'mid':'')+'"></i>').join('');
 root.innerHTML='<div class="footage"></div><div class="selectPace"><h1>Choose your distance</h1><div class="wheel">'+wheel+'</div><div class="ticks" aria-hidden="true">'+ticks+'</div><div id="paceAction"></div></div><div class="paceBottom">'+btn('pause','','round motion ring','Pause')+'<div class="paceSteps">'+lengths.map(/* Offer direct jumps between formats. */(d,k)=>btn('dial:'+k,d.text,'','Choose '+d.filter)).join('')+'</div>'+transport('distance')+'</div>';
 dial();
}
// Keep the video sized to its poster on low-power devices.
function dial(){
 const d=lengths[current],film=root.querySelector('.footage');
 film.querySelector('video')?.pause();
 film.innerHTML='<video muted loop playsinline preload="metadata" poster="media/'+d.clip+'.webp" src="media/'+(d.clip==='track'?'track-small':d.clip)+'.mp4"></video>';
 film.querySelector('video').muted=true;
 for(const holder of root.querySelectorAll('.wheel,.paceSteps')){
  [...holder.children].forEach(/* Emphasize the selected distance and retain its immediate neighbors. */(el,k)=>{
   const shift=wrap(k-current+2,5)-2;
   el.dataset.offset=shift;el.setAttribute('aria-pressed',k===current);
   if(holder.classList.contains('wheel'))el.tabIndex=Math.abs(shift)>1?-1:0;
  });
 }
 root.querySelector('#paceAction').innerHTML=btn('filter:'+current,'Explore '+['5K races','10K races','half marathons','marathons','ultras'][current],'major');
 root.querySelector('.ticks').animate?.(reduced.matches?[]:[{transform:'translateX(-3.33%)'},{transform:'translateX(0)'}],{duration:450,easing:'ease-out'});
}
// Move the scene by a signed number of positions.
function step(amount){
 if(mode==='rush'){current=wrap(current+amount,features.length);rushFrame()}
 if(mode==='deck'){current=wrap(current+amount,posters.length);arrange()}
 if(mode==='pace'){current=wrap(current+amount,lengths.length);dial()}
 playState()
}
// Let race discovery controls work independently of the comparison switcher.
function coverClick(action,param){
 const num=Number(param);
 switch(action){
  case 'step':step(num);break;
  case 'feature':current===num?showRace(features[current]):step(num-current);break;
  case 'poster':current===num?showRace(posters[current]):step(num-current);break;
  case 'showPoster':showRace(posters[current]);break;
  case 'dial':current===num?browse({type:lengths[num].filter}):step(num-current);break;
  case 'pause':paused=!paused;playState();break;
  case 'find':deckSearch();break;
  case 'filter':browse({type:lengths[num].filter,q:root.querySelector('#instant input')?.value.trim()||''});break;
  default:return false;
 }
 return true
}
// Detect horizontal gestures only on the cover, leaving page scrolling native.
document.addEventListener('pointerdown',/* Remember the start point on an interactive scene. */e=>{
 dragged=false;dragStart=root.contains(e.target)&&!e.target.closest('input')&&e.isPrimary?{x:e.clientX,y:e.clientY,id:e.pointerId}:null;
});
document.addEventListener('pointercancel',/* Yield to native scrolling and zooming. */()=>dragStart=null);
document.addEventListener('pointerup',/* Advance only on a deliberate horizontal swipe. */e=>{
 if(!dragStart||dragStart.id!==e.pointerId)return;
 const x=e.clientX-dragStart.x,y=e.clientY-dragStart.y;dragStart=null;
 if(Math.abs(x)>36&&Math.abs(x)>1.45*Math.abs(y)){dragged=true;step(x<0?1:-1)}
});
document.addEventListener('click',/* Suppress the synthetic click following a swipe. */e=>{if(dragged&&e.detail){e.preventDefault();e.stopImmediatePropagation();dragged=false}},true);
