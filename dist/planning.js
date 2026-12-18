// Local planning tools for the Rush footer. Race dates and entry status remain independent.
// Keep every helper private so only the footer entry point is shared with other scripts.
const planningPanel = (() => {
  // Show a labeled native picker on mobile and desktop.
  function picker(title, options, name) {
    return '<label class="pl-picker">' + esc(title) + '<span><select name="' + name + '">' +
      options + '</select>' + icon('chevron-down', 16) + '</span></label>';
  }

  // Escape display strings and values from the catalog.
  function option(value, label, selected=false, disabled=false) {
    return '<option value="' + esc(value) + '"' + (selected?' selected':'') +
      (disabled?' disabled':'') + '>' + esc(label) + '</option>';
  }

  // Start the same race search used in the directory with the selected criteria.
  function match() {
    let kinds = option('', 'Any distance or sport'), when = option('', 'Any month');
    for (const kind of formats.slice(1)) kinds += option(kind, kind);
    for (const month of months) when += option(month,date(month+'-01',{month:'long',year:'numeric'}));
    openSheet('Race Match Studio',
      '<form class="pl-match"><label class="pl-picker">Where<input name="location" placeholder="Any city or country" type="search" maxlength="100"></label>' +
      picker('Distance or sport', kinds, 'format') + picker('When', when, 'month') +
      '<button class="major" type="submit">Show matches</button></form>','trail0');
    sheet.querySelector('.pl-match').onsubmit = /* Transfer all criteria in one operation. */ e => {
      e.preventDefault();
      const fields = new FormData(e.currentTarget);
      browse({q:fields.get('location').trim(),type:fields.get('format'),date:fields.get('month')});
    };
  }

  // Prioritize bookmarked races for the starting pair, keeping two distinct editions selected.
  function compare() {
    const pair = [];
    for (const r of sorted) if (favorites.has(r.id)) pair.push(r.i);
    for (const id of [77,125]) if (!pair.includes(id)) pair.push(id);
    const alphabetical = races.slice().sort(/* Keep both menus easy to scan. */ (a,b) => a.name.localeCompare(b.name));
    openSheet('Compare races','<div class="pl-compare"></div>');
    const host = sheet.querySelector('.pl-compare');

    // Build parallel columns with aligned details and accessible race actions.
    function draw() {
      const left = races[pair[0]], right = races[pair[1]];
      let menus = '', photos = '', controls = '';
      for (const [i,r] of [left,right].entries()) {
        let choices = '';
        for (const event of alphabetical) {
          choices += option(event.i,event.name+' · '+date(event.date),r===event,event.i===pair[1-i]);
        }
        menus += picker(i===0?'First race':'Second race',choices,'race'+i);
        photos += '<div><img class="pl-image" src="media/'+r.pic+'.webp" alt=""><strong>'+esc(r.name)+'</strong></div>';
        controls += btn('detail:'+r.i,'View race','ghost','View '+r.name);
      }
      const statuses={open:'Open at last check',closed:'Closed at last check',sold_out:'Sold out at last check'};
      const fields = [
        ['Date',date(left.date),date(right.date)],
        ['Location',left.place,right.place],
        ['Sport',left.sport,right.sport],
        ['Distance',left.distances,right.distances],
        ['Registration',statuses[left.status],statuses[right.status]]
      ];
      let details = '';
      for (const [label,a,b] of fields) {
        details += '<div class="pl-row">'+esc(label)+'</div><span>'+esc(a||'Check with organizer')+'</span><span>'+esc(b||'Check with organizer')+'</span>';
      }
      host.innerHTML = menus + photos + details + controls;
    }
    draw();
    host.onchange = /* Replace one column and keep keyboard focus on its menu. */ e => {
      const field = e.target.name;
      pair[field==='race0'?0:1] = Number(e.target.value);
      draw();
      host.querySelector('select[name="'+field+'"]').focus({preventScroll:true});
    };
  }

  // Compute an equirectangular view that includes all the selected starts.
  function camera(list, world) {
    if (world) return [0,6,360,162];
    const xs = [], ys = [];
    for (const r of list) { xs.push(180+r.lon); ys.push(90-r.lat); }
    const x0=Math.min(...xs), y0=Math.min(...ys), x1=Math.max(...xs), y1=Math.max(...ys);
    const w=Math.min(360,Math.max(20,(x1-x0)*1.24,(y1-y0)*1.24/.45));
    const h=w*.45;
    return [Math.max(0,Math.min(360-w,(x0+x1-w)/2)),Math.max(0,Math.min(180-h,(y0+y1-h)/2)),w,h];
  }

  // Draw catalog coordinates above bundled Natural Earth boundaries, with a text list as an alternative.
  function map() {
    const mapped=sorted.filter(/* Ignore incomplete coordinates. */ r=>Number.isFinite(r.lon)&&Number.isFinite(r.lat));
    const countries=new Map();
    for (const r of mapped) countries.set(r.nation,r.country);
    let options=option('','Worldwide');
    for (const nation of [...countries.keys()].sort()) options+=option(countries.get(nation),nation);
    openSheet('Global race map',
      '<div class="pl-world">'+picker('Country or region',options,'country')+
      '<svg role="img" aria-label="Race locations. Choose a country or select a marker to narrow the list."></svg>'+
      '<div class="pl-count" aria-live="polite"></div><div class="pl-list"></div></div>');
    const panel=sheet.querySelector('.pl-world'), select=panel.querySelector('select');
    const stage=panel.querySelector('svg[role="img"]'), rows=panel.querySelector('.pl-list');
    let visible=mapped;

    // Refresh the geographic bounds, markers and chronologically ordered race list together.
    function draw() {
      visible = mapped.filter(/* Apply an exact country code. */ r=>!select.value||select.value===r.country);
      const view = camera(visible,!select.value);
      stage.setAttribute('viewBox',view.join(' '));
      let pins='', html='';
      for (const r of visible) {
        pins+='<circle cx="'+(180+r.lon)+'" cy="'+(90-r.lat)+'" r="'+view[2]*.0065+'" stroke-width="'+view[2]*.0018+'"><title>'+esc(r.city+', '+r.nation)+'</title></circle>';
        html+=btn('detail:'+r.i,'<span>'+esc(r.name)+'<small>'+esc(r.place)+'</small></span><time>'+date(r.date)+'</time>');
      }
      stage.innerHTML='<image href="planning-map.svg" x="0" y="0" width="360" height="180"/>'+pins;
      panel.querySelector('.pl-count').innerHTML='<span>'+visible.length+(visible.length===1?' race':' races')+'</span><small>Map · Natural Earth</small>';
      rows.innerHTML=html;
      rows.scrollTop=0;
    }
    select.onchange=draw;
    stage.onclick= /* Snap touch and pointer input to the nearest map pin within a comfortable radius. */ event=>{
      const matrix=stage.getScreenCTM();
      if(!matrix) return;
      let closest=null, distance=17;
      for(const r of visible){
        const point=new DOMPoint(180+r.lon,90-r.lat).matrixTransform(matrix);
        const delta=Math.hypot(event.clientX-point.x,event.clientY-point.y);
        if(delta<distance){distance=delta;closest=r}
      }
      if(!closest) return;
      if(!select.value){select.value=closest.country;draw()}
      const target=rows.children[visible.indexOf(closest)];
      for(const row of rows.children) row.classList.toggle('pl-current',target===row);
      rows.scrollTop=target.offsetTop-rows.offsetTop;
    };
    draw();
  }

  // Keep the reviews entry useful without inventing feedback or ratings.
  function reviews() {
    openSheet('Past reviews','<p>Runner reviews aren’t available yet. You can still check the course distance, race date and organizer’s website for each event.</p><div class="detailActions">'+btn('all','Browse races','major')+'</div>','city4');
  }

  // Route only the four planning utilities exposed by the footer.
  return function planningPanel(which) {
    const handler={map,match,compare,reviews}[which];
    if (typeof handler==='function') handler();
  };
})();
