// Rush organizer tools keep editable race and partnership drafts in this browser.
const organizerKey='we.rush.organizer.1';
const organizerTopics={organizers:'Race listing',partners:'Data partnership',api:'Partner API'};
let organizerDrafts=[],organizerTemporary=false;
try {
 const records=JSON.parse(localStorage.getItem(organizerKey)||'[]');
 if(Array.isArray(records))organizerDrafts=records.filter(/* Ignore entries that cannot be opened. */item=>item&&Object.hasOwn(organizerTopics,item.type)&&typeof item.fields?.name==='string');
} catch {organizerTemporary=true}

// Keep the center available even when the browser blocks persistent storage.
function organizerStore(){
 try{localStorage.setItem(organizerKey,JSON.stringify(organizerDrafts));organizerTemporary=false}
 catch{organizerTemporary=true}
}

// Define each draft's visible labels, example values and browser validation rules.
function organizerFields(type){
 if(type==='organizers')return [
  ['name','Race name','City Half Marathon'],
  ['city','City and country','Charlotte, US'],
  ['day','Race date','','date'],
  ['distance','Distances','5K, 10K, Half marathon'],
  ['url','Official race page','https://','url']
 ];
 return [
  ['name','Organization','Name of your organization'],
  ['coverage','Coverage','Trail races in North America'],
  ['url','Website','https://','url'],
  ['plan',type==='api'?'How would you use the API?':'What data would you like to share?','Event dates, distances and registration links','textarea']
 ];
}

// Render the next step in the shared dialog and announce its heading on navigation.
function organizerView(title,content){
 openSheet(title,'<div class="orgPanel">'+content+'</div>');
 const heading=document.getElementById('dialogTitle');
 heading.tabIndex=-1;
 heading.focus({preventScroll:true});
}

// Create a local action without sending it through the global race navigation.
function organizerButton(label,action,style='orgLink'){
 return '<button type="button" class="'+style+'" data-org="'+action+'">'+label+'</button>';
}

// Open a form from the homepage or edit an existing entry from Organizer Center.
function organizerPanel(which,index=-1){
 if(which==='center'){organizerCenter();return}
 const draft=organizerDrafts[index],type=draft?.type||which;
 const title={organizers:'List your race',partners:'Data partnerships',api:'Partner API'}[type];
 const lead={organizers:'Give runners a date, a location and a link to your event.',partners:'Describe the races your organization covers.',api:'Plan how your product would use race data. API keys aren’t available in this preview.'}[type];
 const inputs=organizerFields(type).map(/* Restore saved values as text, including URLs. */([name,label,hint,kind='text'])=>{
  const value=esc(draft?.fields[name]),props=' name="'+name+'" placeholder="'+hint+'" required';
  const field=kind==='textarea'?'<textarea rows="3" maxlength="480"'+props+'>'+value+'</textarea>':'<input type="'+kind+'" maxlength="'+(kind==='url'?500:100)+'"'+props+' value="'+value+'"'+(kind==='url'?' pattern="https?://.+" title="Enter a full website address starting with https://."':kind==='text'?' pattern=".*\\S.*"':'')+'>';
  return '<label>'+label+field+'</label>';
 }).join('');
 const note=organizerTemporary?'Drafts last only for this visit.':'Drafts stay in this browser.';
 organizerView(draft?'Edit draft':title,'<p>'+lead+'</p><form class="orgForm">'+inputs+'<small>'+note+' Nothing is sent or published.</small><button type="submit" class="major">'+(draft?'Save changes':'Save draft')+'</button></form>'+organizerButton('Organizer Center','center'));
 const form=document.querySelector('.orgForm');
 form.onsubmit=/* Save the local copy and display the actual stored information. */event=>{
  event.preventDefault();
  const fields={};
  for(const [name,value] of new FormData(form))fields[name]=value.trim();
  const item={type,fields};
  if(draft)organizerDrafts[index]=item;else organizerDrafts.unshift(item);
  organizerStore();
  organizerReview(draft?index:0);
 };
}

// Show an empty state or the visitor’s local drafts and provide creation shortcuts.
function organizerCenter(){
 const rows=organizerDrafts.map(/* Each row opens the corresponding local draft. */(item,i)=>organizerButton('<span>'+esc(item.fields.name)+'<small>'+organizerTopics[item.type]+'</small></span>'+icon('chevron-right',19),'review:'+i,'orgRow')).join('');
 const lead=rows?(organizerTemporary?'Drafts from this visit':'Drafts saved in this browser'):'Your race listings and partnership drafts will appear here.';
 organizerView('Organizer Center','<p>'+lead+'</p><div class="orgList">'+rows+'</div>'+organizerButton('List your race','organizers','major')+organizerButton('Data partnerships','partners')+organizerButton('Partner API','api'));
}

// Review a saved record with a plain-text copy option and explicit deletion step.
function organizerReview(index,confirmDelete=false){
 const item=organizerDrafts[index];
 if(!item){organizerCenter();return}
 const title=organizerTopics[item.type];
 const values=organizerFields(item.type).map(/* Present saved fields in the same order as the editor. */([name,label])=>[label,item.fields[name]]);
 const list=values.map(/* Render user text without creating external links. */([label,value])=>'<dt>'+label+'</dt><dd>'+esc(value)+'</dd>').join('');
 const notice=organizerTemporary?'Saved for this visit only.':'Saved in this browser.';
 const actions=confirmDelete?organizerButton('Delete draft','remove:'+index,'major orgDanger')+organizerButton('Cancel','review:'+index):'<div class="orgActions">'+organizerButton('Edit draft','edit:'+index,'major')+organizerButton('Copy details','copy','ghost')+'</div>'+organizerButton('Organizer Center','center')+organizerButton('Delete draft','confirm:'+index,'orgLink orgDelete');
 organizerView(confirmDelete?'Delete this draft?':title,'<p>'+(confirmDelete?'This removes the draft from this browser.':notice+' Nothing has been sent or published.')+'</p><dl>'+list+'</dl>'+actions);
 const copy=document.querySelector('[data-org="copy"]');
 if(copy)copy.onclick=/* Copy only in response to this visitor’s explicit action. */async()=>{
  const text=[title,...values.map(/* Format one field per line. */row=>row.join(' — '))].join('\n');
  try{await navigator.clipboard.writeText(text);copy.textContent='Copied'}
  catch{
   const area=document.createElement('textarea');
   area.readOnly=true;area.value=text;area.setAttribute('aria-label','Select and copy draft details');
   copy.closest('.orgActions').after(area);area.focus();area.select();copy.disabled=true;
  }
 };
}

// Keep controls scoped to the active organizer sheet, independent of page navigation.
document.addEventListener('click',/* Dispatch local actions from the dialog. */event=>{
 const control=event.target.closest('.orgPanel [data-org]');if(!control)return;
 const [action,id]=control.dataset.org.split(':'),index=Number(id);
 if(action==='review'||action==='confirm')organizerReview(index,action==='confirm');
 else if(action==='edit')organizerPanel(organizerDrafts[index].type,index);
 else if(action==='remove'){organizerDrafts.splice(index,1);organizerStore();organizerCenter()}
 else if(action==='center'||Object.hasOwn(organizerTopics,action))organizerPanel(action);
});
