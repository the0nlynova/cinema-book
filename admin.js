// The admin panel: one place for both halls. Everything it changes goes through store.js and shows in the booking page at once.
{
const A=$('admin'), ids=Object.keys(HALLS), START=480, SPAN=1140; // the timeline runs from 08:00 to 03:00
const mins=t=>+t.slice(0,2)*60+ +t.slice(3), hm=m=>pad(Math.floor(m/60)%24)+':'+pad(m%60);
let tab='times', day=ymd(new Date()), sel=null, msg='', find='', which='', sure=null, late=false;
const TABS={times:'Showtimes',films:'Films and trailers',halls:'Halls and prices',bookings:'Bookings'};
const lock=()=>Store.editor?'':'disabled';
const say=t=>{msg=t;const m=$('aMsg');if(m)m.textContent=t;};
const run=async p=>{try{await p;return true;}catch(e){say(Store.why(e));return false;}};
const where=()=>Store.problem||(!Store.editor?'You can look, but only editors can change things.':Store.mode==='shared'?'Changes are saved for everyone who opens this page.':Store.mode==='device'?'Changes are saved in this browser only.':'Loading the saved data');

function draw(){late=false;const keep=A.scrollTop,x=A.querySelector('.tl');const sx=x?x.scrollLeft:0;
  A.innerHTML=`<div class="aTop"><h1>Cinema admin</h1><p class="dim" role="status">${esc(where())}</p><button id="aBack">Back to booking</button></div>
  <div class="tabs" role="tablist">${Object.entries(TABS).map(([k,v])=>`<button role="tab" data-tab="${k}" aria-selected="${k===tab}">${v}</button>`).join('')}</div><p class="msg" id="aMsg" role="status">${esc(msg)}</p><section>${({times,films,halls,bookings})[tab]()}</section>`;
  A.scrollTop=keep;const y=A.querySelector('.tl');if(y)y.scrollLeft=sx;const t=A.querySelector('[aria-selected=true]'),r=t.parentNode;r.scrollLeft=t.offsetLeft-r.offsetLeft-(r.clientWidth-t.offsetWidth)/2;}
// Someone may be typing when a change arrives from elsewhere, so wait until they leave the field.
const busy=()=>{const a=document.activeElement;return A.contains(a)&&/INPUT|SELECT/.test(a.tagName)&&!/checkbox/.test(a.type);};
Store.onchange(()=>{if(A.hidden)return;if(busy())late=true;else draw();});
A.addEventListener('focusout',()=>setTimeout(()=>{if(late&&!busy()&&!A.hidden)draw();},150));

/* ---- showtimes ---- */
const lane=h=>Store.films.filter(f=>f.on).flatMap(f=>f.times[h].map(t=>({f,t,a:mins(t),b:mins(t)+f.mins}))).sort((x,y)=>x.a-y.a);
const sold=(h,f,t)=>Store.bookings.filter(b=>b.status==='ok'&&b.hall===h&&b.film===f&&b.time===t&&b.day===day).reduce((n,b)=>n+b.seats.length,0);
function times(){
  const days=[0,1,2,3,4].map(k=>ymd(dayAt(k)));if(!days.includes(day))day=days[0];
  return`<div class="aHead"><div><h2>Showtimes</h2><p class="dim">The same times run every day. Pick a day to see how many seats are sold.</p></div><div class="days" style="margin:0">${days.map(d=>`<button data-day="${d}" aria-pressed="${d===day}">${dayName(d)}</button>`).join('')}</div></div>
  <div class="tl"><div><div class="hrs">${Array.from({length:10},(_,k)=>`<span style="left:${k*2/19*100}%">${hm(START+k*120)}</span>`).join('')}</div>${ids.map(h=>{const l=lane(h);
    return`<div class="laneH"><h3>${esc(HALLS[h].name)}</h3>${Store.halls[h].open?'':'<span class="dim">Closed, so not on sale</span>'}</div><div class="lane">${l.map((s,k)=>{const n=l[k+1],bad=n&&n.a<s.b||k&&l[k-1].b>s.a,c=sold(h,s.f.id,s.t),on=sel&&sel.h===h&&sel.f===s.f.id&&sel.t===s.t;
      return`<button data-h="${h}" data-f="${esc(s.f.id)}" data-t="${s.t}" class="${bad?'bad':''}" aria-pressed="${!!on}" style="left:${(s.a-START)/SPAN*100}%;width:calc(${s.f.mins/SPAN*100}% - 3px)" title="${esc(s.f.title)}, ${s.t} to ${hm(s.b)}"><img src="${Booking.still(s.f)}" alt=""><span><b>${s.t}</b>${esc(s.f.title.replace(/^.*?: /,''))}<br>${bad?'Overlaps':c?c+' sold':'ends '+hm(s.b)}</span></button>`;}).join('')}</div>`;}).join('')}</div></div>${picked()}${adder()}`;}
function picked(){if(!sel)return'<p class="dim" style="margin-top:14px">Select a showing to move or remove it.</p>';const f=Store.film(sel.f);if(!f||!f.times[sel.h].includes(sel.t)){sel=null;return'';}
  const c=sold(sel.h,sel.f,sel.t);return`<div class="edit"><p class="who"><b>${esc(f.title)}</b><br><span class="dim">${esc(HALLS[sel.h].name)}, ${sel.t} to ${hm(mins(sel.t)+f.mins)}, ${c} sold ${lowDay(day)}</span></p><label>New time<input type="time" id="mvT" value="${sel.t}" min="08:00" max="23:59" ${lock()}></label><button data-act="move" ${lock()}>Move</button><button data-act="cut" ${lock()}>Remove</button></div>`;}
const next=h=>{const l=lane(h),e=l.length?Math.max(...l.map(s=>s.b))+20:600;return e<1430?hm(Math.ceil(e/10)*10):'10:00';};
function adder(){const on=Store.films.filter(f=>f.on);return`<div style="border-top:1px solid var(--line);margin-top:22px;padding-top:18px"><h3>Add a showing</h3><form class="edit" id="addF"><label>Hall<select name="h" ${lock()}>${ids.map(h=>`<option value="${h}">${esc(HALLS[h].name)}</option>`).join('')}</select></label><label>Film<select name="f" ${lock()}>${on.map(f=>`<option value="${esc(f.id)}">${esc(f.title)}</option>`).join('')}</select></label><label>Starts<input type="time" name="t" value="${next(ids[0])}" min="08:00" max="23:59" required ${lock()}></label><button class="main" ${on.length?lock():'disabled'}>Add showing</button></form></div>`;}
// Says what a new time would run into; the change is still made, since trailers and gaps are the cinema's call.
function clash(h,f,t,skip){const a=mins(t),b=a+f.mins,o=lane(h).find(s=>!(skip&&s.f.id===f.id&&s.t===skip)&&s.a<b&&a<s.b);return o?` It overlaps with ${o.f.title} at ${o.t}.`:'';}
const okTime=t=>/^\d\d:\d\d$/.test(t)&&mins(t)>=START;
async function setTime(h,f,from,to){const l=f.times[h].filter(x=>x!==from);if(to&&l.includes(to))return say(`${f.title} already starts at ${to} in ${HALLS[h].name}.`);const w=to?clash(h,f,to,from):'';if(to)l.push(to);
  sel=to?{h,f:f.id,t:to}:null;const c=from&&sold(h,f.id,from);if(await run(Store.saveFilm({...f,times:{...f.times,[h]:l.sort()}})))say((to?`${f.title} now starts at ${to} in ${HALLS[h].name}.${w}`:`${f.title} at ${from} is removed.`)+(c?` ${c} seats were already sold for ${lowDay(day)} at ${from}. Those bookings are still in the Bookings list.`:''));}

/* ---- films ---- */
function films(){return`<div class="aHead"><div><h2>Films and trailers</h2><p class="dim">A film that is switched off keeps its times but is not on sale.</p></div><button class="main" data-act="newFilm" ${lock()}>Add a film</button></div>${Store.films.map(f=>{const n=ids.map(h=>f.times[h].length?`${HALLS[h].name} ${f.times[h].join(', ')}`:'').filter(Boolean).join('. ');
  return`<div class="fl ${f.on?'':'off'}"><img src="${Booking.still(f)}" alt=""><div><h3>${esc(f.title)}</h3><p class="dim">${esc([f.kind,f.mins+' min',f.age].filter(Boolean).join(', '))}</p><p class="dim">${esc(n||'No showtimes yet')}</p><p class="dim">${f.yt?`<a href="${tubeUrl(f.yt)}" target="_blank" rel="noopener">Trailer on YouTube</a>`:'No YouTube trailer'}${f.clip?', trailer file on the 3D screen':''}</p></div><div class="go"><label class="sw"><input type="checkbox" role="switch" data-on="${esc(f.id)}" ${f.on?'checked':''} ${lock()}>Showing</label><button data-see="${esc(f.id)}" ${f.on&&ids.some(h=>f.times[h].length&&Store.halls[h].open)?'':'disabled'}>See in the hall</button><button data-edit="${esc(f.id)}" ${lock()}>Edit</button></div></div>`;}).join('')}`;}
const F=$('fForm'),E=F.elements;let cur=null,artT=0;
E.look.innerHTML=LOOKS.map(l=>`<option value="${l}">${LOOK_NAMES[l]}</option>`).join('');
const three=()=>[E.c0.value,E.c1.value,E.c2.value];
const art=()=>{$('fArt').src=Booking.still({look:E.look.value,colors:three()});};
function clipUi(t){const has=!!cur.clip;$('fClipBox').hidden=!Store.assets&&!has;$('fNoClip').hidden=!has;$('fClipMsg').textContent=t||(has?'A file is set. It plays on the cinema screen.':'MP4, up to 32 MB. Use a file you have the right to show.');}
function edit(f){cur=f?{...f}:{id:'',times:{},on:true,clip:'',order:Math.max(0,...Store.films.map(x=>x.order))+10};sure=null;$('h5').textContent=f?'Edit film':'Add a film';
  const d=f||{title:'',kind:'Action',mins:120,age:'PG-13',yt:'',look:'dust',colors:['#1a1440','#d8406a','#ffc46b']};for(const k of['title','kind','mins','age','look'])E[k].value=d[k];E.yt.value=d.yt?tubeUrl(d.yt):'';d.colors.forEach((c,i)=>{E['c'+i].value=c;});
  $('fMsg').textContent='';$('fDel').hidden=!f;$('fDel').textContent='Delete film';$('fSave').disabled=false;clipUi();art();$('dFilm').showModal();$('dFilm').scrollTop=0;}
E.look.onchange=art;for(const k of['c0','c1','c2'])E[k].oninput=()=>{clearTimeout(artT);artT=setTimeout(art,120);};
$('fClip').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f||!Store.assets)return;if(f.size>32*1048576)return clipUi('That file is over 32 MB. Choose a shorter or smaller one.');
  const me=cur;$('fSave').disabled=true;clipUi('Uploading');try{const a=await Store.assets.upload(f);me.clip=a.id;if(cur===me)clipUi('Uploaded. Save the film to use it.');}catch(err){if(cur===me)clipUi(err&&err.message||'The upload did not work. Try again.');}$('fSave').disabled=false;};
$('fNoClip').onclick=()=>{cur.clip='';clipUi('Removed. Save the film to confirm.');};
F.onsubmit=async e=>{e.preventDefault();const yt=E.yt.value.trim()?tubeId(E.yt.value):'';if(E.yt.value.trim()&&!yt){$('fMsg').textContent='That is not a YouTube video link. Copy the address of the trailer page.';E.yt.focus();return;}
  const title=E.title.value.trim();if(!title){$('fMsg').textContent='Give the film a title.';return;}
  const isNew=!cur.id,id=cur.id||(title.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,30)||'film')+'-'+Date.now().toString(36).slice(-4);$('fSave').disabled=true;
  const latest=Store.film(id);try{await Store.saveFilm({...cur,times:latest?latest.times:cur.times,on:latest?latest.on:cur.on,id,title,kind:E.kind.value.trim(),mins:+E.mins.value,age:E.age.value.trim(),yt,look:E.look.value,colors:three()});$('dFilm').close();say(isNew?`${title} is added. Give it a time under Showtimes.`:`${title} is saved.`);}catch(err){$('fMsg').textContent=Store.why(err);}$('fSave').disabled=false;};
$('fDel').onclick=async()=>{if(sure!==cur.id){sure=cur.id;$('fDel').textContent='Tap again to delete it';return;}try{const t=cur.title;await Store.removeFilm(cur.id);$('dFilm').close();say(`${t} is deleted.`);}catch(err){$('fMsg').textContent=Store.why(err);}};

/* ---- halls ---- */
const zone=(p,s)=>s.type==='lounger'?'zl':s.r<p.frontTo?'z0':s.r<p.midTo?'z1':'z2';
function halls(){return`<div class="aHead"><div><h2>Halls and prices</h2><p class="dim">Select a seat to close or reopen it, or a row number for the whole row. Closed seats cannot be booked.</p></div></div>${ids.map(h=>{const H=HALLS[h],p=Store.halls[h],W=H.w-1,shut=new Set(p.closed),L=H.seats.some(s=>s.type==='lounger'),n=H.plan.length;
  const num=(k,v,l,max=100000000,step=5000)=>`<input type="number" data-h="${h}" data-k="${k}" value="${v}" min="0" max="${max}" step="${step}" aria-label="${l}" ${lock()} ${max<100?'class="rowN"':''}>`;
  return`<div class="hallCfg"><div><label class="f">Hall name<input data-h="${h}" data-k="name" value="${esc(p.name)}" maxlength="40" ${lock()}></label><label class="sw"><input type="checkbox" role="switch" data-h="${h}" data-k="open" ${p.open?'checked':''} ${lock()}>Open for booking</label><br><label class="sw"><input type="checkbox" role="switch" data-h="${h}" data-k="sample" ${p.sample?'checked':''} ${lock()}>Sample crowd</label><p class="dim">The sample crowd fills most seats at random, so the hall looks busy. Switch it off to sell every seat.</p>
  <h3>Price per seat, so\u2019m</h3>${L?`<div class="zone"><span>Front loungers</span>${num('lounger',p.lounger,'Front lounger price')}</div>`:''}<div class="zone"><span>Row 1 to ${num('frontTo',p.frontTo,'Last row of the front zone',n,1)}</span>${num('front',p.front,'Front price')}</div><div class="zone"><span>then to row ${num('midTo',p.midTo,'Last row of the middle zone',n,1)}</span>${num('mid',p.mid,'Middle price')}</div><div class="zone"><span>${p.midTo<n?`Row ${p.midTo+1} to ${n}`:'Rows behind (none)'}</span>${num('back',p.back,'Back price')}</div></div>
  <div><p style="margin-bottom:6px"><b>${H.seats.length-shut.size}</b> of ${H.seats.length} seats open</p><div class="scr" style="margin-left:49px;margin-bottom:12px"></div><div class="sGrid">${H.plan.map((_,r)=>`<div><button class="rn" data-h="${h}" data-r="${r}" aria-label="Close or reopen row ${r+1}" ${lock()}>${r+1}</button>`+H.seats.filter(s=>s.r===r).map(s=>{const w=s.type==='lounger'?H.loungePitch:H.pitch;return`<button data-h="${h}" data-i="${s.i}" class="${zone(p,s)} ${shut.has(s.i)?'x':''}" aria-pressed="${shut.has(s.i)}" style="left:${((s.x-w*.45+W/2)/W*100).toFixed(2)}%;width:${(w*.9/W*100).toFixed(2)}%" title="${seatName(s)}" aria-label="Close ${seatName(s)}" ${lock()}></button>`;}).join('')+'</div>').join('')}</div>
  <p class="key">${L?`<span><i style="background:#ffe0a3"></i>${money(p.lounger)}</span>`:''}<span><i style="background:#a8742a"></i>${money(p.front)}</span><span><i style="background:#d6912b"></i>${money(p.mid)}</span><span><i style="background:var(--gold)"></i>${money(p.back)}</span><span><i style="box-shadow:inset 0 0 0 1px var(--dim)"></i>Closed</span></p></div></div>`;}).join('')}`;}
async function toggle(h,list){const c=new Set(Store.halls[h].closed),all=list.every(i=>c.has(i));list.forEach(i=>all?c.delete(i):c.add(i));say('');await run(Store.saveHall(h,{closed:[...c].sort((a,b)=>a-b)}));}

/* ---- bookings ---- */
function rows(){const q=find.trim().toLowerCase(),l=Store.bookings.filter(b=>(!which||b.hall===which)&&(!q||b.code.toLowerCase().includes(q)||b.title.toLowerCase().includes(q)));
  return l.length?`<div class="tw"><table><thead><tr><th>Code</th><th>Film</th><th>Hall</th><th>Showing</th><th>Seats</th><th class="n">Total</th><th></th></tr></thead><tbody>${l.map(b=>`<tr class="${b.status==='ok'?'':'can'}"><td>${esc(b.code)}</td><td class="w">${esc(b.title)}</td><td class="s">${esc(HALLS[b.hall].name)}</td><td class="s">${dayName(b.day)} ${b.time}</td><td class="w">${b.seats.map(i=>seatName(HALLS[b.hall].seats[i])).join('<br>')}</td><td class="n s">${money(b.total)}</td><td>${b.status==='ok'?`<button data-can="${esc(b.code)}" ${lock()}>${sure===b.code?'Tap again to cancel':'Cancel'}</button>`:'Cancelled'}</td></tr>`).join('')}</tbody></table></div>`:`<p style="padding:20px 0">${Store.bookings.length?'No booking matches.':'No bookings yet. They appear here as soon as someone confirms seats.'}</p>`;}
function bookings(){const ok=Store.bookings.filter(b=>b.status==='ok'&&(!which||b.hall===which));return`<div class="aHead"><h2>Bookings</h2><div class="bf"><select id="bH" aria-label="Hall"><option value="">Both halls</option>${ids.map(h=>`<option value="${h}" ${h===which?'selected':''}>${esc(HALLS[h].name)}</option>`).join('')}</select><input id="bQ" type="search" placeholder="Code or film" aria-label="Find a booking" value="${esc(find)}"></div></div>
  <div class="tot"><span class="dim"><b style="color:var(--ink)">${ok.length}</b>${ok.length===1?"booking":"bookings"}</span><span class="dim"><b style="color:var(--ink)">${ok.reduce((n,b)=>n+b.seats.length,0)}</b>seats sold</span><span class="dim"><b style="color:var(--ink)">${money(ok.reduce((n,b)=>n+b.total,0))}</b>in sales</span></div><div id="bRows">${rows()}</div>`;}

/* ---- events ---- */
A.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if(b.id==='aBack')return close();
  if(d.tab){tab=d.tab;msg='';sure=null;draw();A.scrollTop=0;A.querySelector(`[data-tab=${tab}]`).focus();return;}
  if(d.day){day=d.day;return draw();}
  if(d.act==='newFilm')return edit(null);
  if(d.act==='move'){const t=$('mvT').value;if(!okTime(t))return say('Choose a time between 08:00 and 23:59.');if(t!==sel.t)setTime(sel.h,Store.film(sel.f),sel.t,t);return;}
  if(d.act==='cut')return setTime(sel.h,Store.film(sel.f),sel.t,null);
  if(d.edit)return edit(Store.film(d.edit));
  if(d.see){if(Booking.see(d.see))close();return;}
  if(d.can){if(sure!==d.can){sure=d.can;$('bRows').innerHTML=rows();return;}sure=null;if(await run(Store.cancel(d.can)))say(`Booking ${d.can} is cancelled and its seats are free again.`);return;}
  if(d.t&&d.f){sel={h:d.h,f:d.f,t:d.t};msg='';return draw();}
  if(d.i!==undefined)return toggle(d.h,[+d.i]);
  if(d.r!==undefined)return toggle(d.h,HALLS[d.h].seats.filter(s=>s.r===+d.r).map(s=>s.i));});
A.addEventListener('submit',e=>{if(e.target.id!=='addF')return;e.preventDefault();const f=new FormData(e.target),t=f.get('t'),m=Store.film(f.get('f'));if(!okTime(t))return say('Choose a time between 08:00 and 23:59.');if(document.activeElement)document.activeElement.blur();setTime(f.get('h'),m,null,t);});
A.addEventListener('change',async e=>{const t=e.target,d=t.dataset;
  if(t.name==='h'&&t.form&&t.form.id==='addF'){t.form.elements.t.value=next(t.value);return;}
  if(t.id==='bH'){which=t.value;t.blur();return draw();}
  if(d.on){const f=Store.film(d.on);return run(Store.saveFilm({...f,on:t.checked}));}
  if(!d.k)return;const h=d.h,p=Store.halls[h];let v=t.type==='checkbox'?t.checked:t.type==='number'?Math.round(+t.value):t.value.trim();
  if(d.k==='open'&&!v&&!ids.some(x=>x!==h&&Store.halls[x].open)){t.checked=true;return say('Keep at least one hall open.');}
  if(t.type==='number'&&(t.value===''||!(v>=0&&v<=+t.max))||d.k==='name'&&!v){t.value=p[d.k];return say(d.k==='name'?'A hall needs a name.':`Use a number from 0 to ${t.max}.`);}
  const patch={[d.k]:v};if(d.k==='frontTo'&&v>p.midTo)patch.midTo=v;if(d.k==='midTo'&&v<p.frontTo)patch.frontTo=v;
  if(await run(Store.saveHall(h,patch)))say(`${Store.halls[h].name} is saved.`);});
A.addEventListener('input',e=>{if(e.target.id==='bQ'){find=e.target.value;$('bRows').innerHTML=rows();}});

/* ---- open and close; #admin in the address opens it directly ---- */
function open(){if(!A.hidden)return;A.hidden=false;document.body.classList.add('inAdmin');Booking.rest(true);draw();}
function close(){if(A.hidden)return;A.hidden=true;document.body.classList.remove('inAdmin');msg='';if(location.hash==='#admin')history.replaceState(null,'',location.pathname+location.search);Booking.rest(false);$('toAdmin').focus();}
$('toAdmin').onclick=()=>{open();try{history.replaceState(null,'','#admin');}catch(e){}};
addEventListener('hashchange',()=>location.hash==='#admin'?open():close());
if(location.hash==='#admin')open();
window.Admin={open,close,draw};
}
