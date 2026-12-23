// Booking logic and interface. The 3D hall is in hall.js, films, prices and saved bookings come from store.js.
{
const startsAt=(day,time)=>{const[y,m,d]=day.split('-'),[h,n]=time.split(':');return new Date(y,m-1,d,h,n);};
const KEY='imax-hall-1'; let db={cart:{},bookings:[],codes:[],show:null};
try{const s=JSON.parse(localStorage.getItem(KEY));if(s&&Array.isArray(s.bookings))db={...db,...s};}catch(e){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(db));}catch(e){}};
const price=(s,h=hallId)=>Store.price(s,h), kind=s=>s.type==='lounger'?'Front lounger':'IMAX armchair';

// The Pepsi plan was corrected twice. Move bookings made on an older plan to the same place in the current one.
if((db.pepsiPlan||1)<3){const old=db.pepsiPlan||1,rows=HALLS.pepsi.seats,at=(r,s)=>{const t=rows.find(p=>p.r===r&&p.s===s);return t?t.i:-1;};
  const mv=i=>{if(old===1){const r=Math.floor(i/25);return at(r,i%25+(r===11?6:r>=7?3:0));}return i<150?i:i<181?(i>=153&&i<178?i-3:-1):i-6;}; // plan 1: 13 rows of 25; plan 2: side seats in row 7 too
  const fix=l=>l.map(mv).filter(i=>i>=0);
  for(const b of db.bookings)if(b.hall==='pepsi'){const n=b.seats.length;b.seats=fix(b.seats);if(b.seats.length!==n)b.total=b.seats.reduce((t,i)=>t+price(rows[i],'pepsi'),0);}
  db.bookings=db.bookings.filter(b=>b.seats.length);for(const k in db.cart)if(k.startsWith('pepsi|'))db.cart[k]=fix(db.cart[k]);db.pepsiPlan=3;save();}

/* current showing; bookings from before there were two halls belong to the blue one */
let hallId=HALLS[db.hall]?db.hall:'pepsi';useHall(hallId);const dress=()=>{document.documentElement.dataset.hall=hallId;};dress();
// Bookings from before the admin panel named the film by its place in the list.
{const old=['orbit','salt','train'];for(const b of db.bookings)if(typeof b.film==='number')b.film=old[b.film]||'orbit';if(db.show&&typeof db.show.film==='number')db.show=null;}
const timesOf=f=>f.times[hallId]||[];
const valid=s=>{const f=s&&Store.film(s.film);return!!(f&&f.on&&Store.halls[hallId].open&&timesOf(f).includes(s.time)&&startsAt(s.day,s.time)>new Date());};
const playing=()=>Store.films.filter(f=>f.on&&timesOf(f).length);
function firstShow(only){for(let d=0;d<7;d++)for(const f of playing())if(!only||f.id===only)for(const time of timesOf(f)){const s={film:f.id,day:ymd(dayAt(d)),time};if(valid(s))return s;}return null;}
if(!Store.halls[hallId].open){const o=Object.keys(HALLS).find(h=>Store.halls[h].open);if(o){hallId=o;useHall(o);dress();}}
let show=valid(db.show)?db.show:firstShow();
const NOFILM={id:'',title:'No showings',look:'dust',colors:['#08080c','#1c1c26','#30303c'],yt:'',clip:''};
const film=()=>show&&Store.film(show.film)||NOFILM;
const key=()=>show?(hallId==='blue'?'':hallId+'|')+show.film+'|'+show.day+'|'+show.time:'';
const cart=()=>db.cart[key()]||(db.cart[key()]=[]);
const mineAll=()=>Store.bookings.filter(b=>b.status==='ok'&&(Store.isMine(b)||db.codes.includes(b.code))).concat(db.bookings);
const booked=()=>mineAll().filter(b=>b.key===key()).flatMap(b=>b.seats);

/* free seats: a sample crowd (the same for the same showing) when the hall has it on, then closed seats and real bookings */
let status=new Uint8Array(SEATS.length);
function occupancy(){status=new Uint8Array(SEATS.length);if(!show)return;const cfg=Store.halls[hallId];if(cfg.sample)crowd();else status.fill(1);
  for(const i of cfg.closed)status[i]=0;for(const b of Store.bookings)if(b.status==='ok'&&b.key===key())for(const i of b.seats)status[i]=0;
  const own=booked();db.cart[key()]=cart().filter(i=>status[i]&&!own.includes(i));for(const i of cart().concat(own))status[i]=2;}
function crowd(){let h=2166136261;for(const c of key())h=Math.imul(h^c.charCodeAt(0),16777619);const rnd=()=>{h=Math.imul(h^h>>>15,2246822507);h=Math.imul(h^h>>>13,3266489909);return((h^=h>>>16)>>>0)/4294967296;};
  const groups=20+Math.floor(rnd()*7);for(let g=0;g<groups;g++){const i=Math.floor(rnd()*SEATS.length),n=1+Math.floor(rnd()*4);for(let k=0;k<n&&SEATS[i+k]&&SEATS[i+k].r===SEATS[i].r;k++)status[i+k]=1;}}
const free=()=>[...status].reduce((a,v)=>a+(v===1),0);

let hall=null,lightsOn=false,flying=false;
const seated=()=>hall&&hall.S.mode==='seat';
function refresh(){occupancy();hall&&hall.setStatus(status);bar();}
function bar(){
  const f=film();$('showT').textContent=f.title;$('showD').textContent=show?`${HALL.name}, ${lowDay(show.day)} ${show.time}`:HALL.name;trailer(f);
  $('bar').hidden=!hall||flying;const n=cart().length,sit=seated();$('hallActs').hidden=sit;$('seatActs').hidden=!sit;
  if(sit){const s=SEATS[hall.S.seat],q=hall.sight(s.i),mine=booked().includes(s.i),inCart=cart().includes(s.i);
    $('barT').textContent=seatName(s);$('barD').textContent=`${kind(s)}, ${Math.round(q.dist)} m from the screen`;
    $('take').textContent=mine?'View ticket':inCart?'Review order':`Take seat, ${money(price(s))}`;}
  else{const k=free();$('barT').textContent=show?'Pick your seat':'Nothing is showing here';$('barD').textContent=!show?'Choose another hall under Change.':k?`${k} gold seats are free, from ${money(Math.min(...SEATS.filter(s=>status[s.i]===1).map(s=>price(s))))}`:'This showing is sold out. Choose another time.';$('map').hidden=!show;$('review').hidden=!n;$('review').textContent=n===1?'Review 1 seat':`Review ${n} seats`;}
}
function changeShow(s){show=s;db.show=s;save();setFilm();refresh();}
function setFilm(){if(!hall)return;hall.setFilm(film());stopTube();if(!vid||!vid.own)clip(film());}

/* moving between hall and seats */
let hintT;
function sit(i){if(!status[i]||flying)return;const first=!seated();flying=true;tip(-1);if(first)hall.lights(.8);
  hall.sit(i,()=>{flying=false;if(vid)vid.muted=false;if(!lightsOn)hall.lights(.0);bar();if(first){$('hint').hidden=false;$('hint').style.opacity=1;clearTimeout(hintT);hintT=setTimeout(()=>{$('hint').style.opacity=0;},2600);}});bar();}
function leave(){if(!seated()||flying)return;flying=true;stopTube();if(vid&&!vid.own)vid.muted=true;$('hint').hidden=true;hall.lights(lightsOn?1.15:.8);hall.leave(()=>{flying=false;bar();});bar();}
function step(d){if(!seated()||flying)return;const n=status.length;for(let k=1;k<n;k++){const i=((hall.S.seat+d*k)%n+n)%n;if(status[i])return sit(i);}}
function setLights(v){lightsOn=v;$('lights').setAttribute('aria-pressed',v);hall.lights(v?1.15:seated()?0:.8);}

/* dialogs */
const open=id=>{document.querySelectorAll('dialog[open]').forEach(d=>d.close());$(id).showModal();$(id).scrollTop=0;};
document.querySelectorAll('dialog').forEach(d=>d.addEventListener('click',e=>{if(e.target===d&&d.id!=='dFilm'||e.target.closest('[data-close]'))d.close();}));
let viewDay=show?show.day:ymd(new Date());const stills={};
function still(f){const k=f.look+f.colors.join();if(!stills[k]&&hall)stills[k]=hall.still(f,8);return stills[k]||'';}
function programme(){
  $('halls').innerHTML=Object.entries(HALLS).filter(([id])=>Store.halls[id].open).map(([id,h])=>`<button data-h="${id}" aria-pressed="${id===hallId}"><b>${esc(h.name)}</b><span>${esc(h.note)}</span></button>`).join('');
  $('days').innerHTML=[0,1,2,3,4].map(k=>{const s=ymd(dayAt(k));return`<button data-day="${s}" aria-pressed="${s===viewDay}">${dayName(s)}</button>`;}).join('');
  $('films').innerHTML=playing().map(f=>`<div class="film"><img src="${still(f)}" alt=""><div><h3>${esc(f.title)}</h3><p class="dim">${esc([f.kind,f.mins+' min',f.age].filter(Boolean).join(', '))}</p><div class="times">${timesOf(f).map(t=>`<button data-f="${esc(f.id)}" data-t="${t}" ${startsAt(viewDay,t)>new Date()?'':'disabled'} aria-pressed="${!!show&&show.film===f.id&&show.day===viewDay&&show.time===t}">${t}</button>`).join('')}</div>${f.yt?`<p class="yt"><a href="${tubeUrl(f.yt)}" target="_blank" rel="noopener">Official trailer on YouTube</a></p>`:''}</div></div>`).join('')||'<p style="padding:14px 0">Nothing is showing in this hall yet.</p>';}
$('show').onclick=()=>{viewDay=show?show.day:ymd(new Date());programme();open('dShow');};
$('halls').onclick=e=>{const b=e.target.closest('[data-h]');if(b&&b.dataset.h!==hallId&&!flying){$('dShow').close();switchHall(b.dataset.h);}};
$('days').onclick=e=>{const b=e.target.closest('[data-day]');if(b){viewDay=b.dataset.day;programme();}};
$('films').onclick=e=>{const b=e.target.closest('[data-t]');if(!b||!hall)return;$('dShow').close();const go=()=>changeShow({film:b.dataset.f,day:viewDay,time:b.dataset.t});go();if(seated()&&!status[hall.S.seat])leave();};
$('map').onclick=()=>{$('grid').innerHTML=HALL.plan.map((_,r)=>`<div><span>${r+1}</span>`+SEATS.filter(s=>s.r===r).map((s,k,l)=>{const v=status[s.i],w=s.type==='lounger'?HALL.loungePitch:HALL.pitch,W=HALL.w-1;return`<button data-i="${s.i}" style="left:${((s.x-w*.45+W/2)/W*100).toFixed(2)}%;width:${(w*.9/W*100).toFixed(2)}%" class="${v===2?'mine':''}" ${v?'':'disabled'} aria-label="${seatName(s)}, ${v===0?'taken':v===1?money(price(s)):'yours'}"></button>`;}).join('')+'</div>').join('');open('dMap');};
$('grid').onclick=e=>{const b=e.target.closest('[data-i]');if(b){$('dMap').close();sit(+b.dataset.i);}};
function order(note){const c=cart();$('oNote').textContent=typeof note==='string'?note:'';$('oShow').textContent=show?`${film().title}, ${HALL.name}, ${lowDay(show.day)} at ${show.time}`:'';
  $('oRows').innerHTML=c.map(i=>{const s=SEATS[i];return`<div class="row"><span class="t">${seatName(s)}</span><span>${money(price(s))}</span><button data-x="${i}" aria-label="Remove ${seatName(s)}">Remove</button></div>`;}).join('');
  $('oSum').textContent=money(c.reduce((a,i)=>a+price(SEATS[i]),0));$('confirm').disabled=!c.length;if(!c.length&&typeof note!=='string')$('dOrder').close();else if(!$('dOrder').open)open('dOrder');}
$('oRows').onclick=e=>{const b=e.target.closest('[data-x]');if(b){db.cart[key()]=cart().filter(i=>i!==+b.dataset.x);save();refresh();order();}};
$('review').onclick=()=>order();
$('take').onclick=()=>{const i=hall.S.seat;if(booked().includes(i))return tickets();if(!cart().includes(i)){cart().push(i);save();refresh();}order();};
$('more').onclick=()=>{$('dOrder').close();leave();};
$('confirm').onclick=async()=>{const c=cart().slice().sort((a,b)=>a-b);if(!c.length)return;
  if(!valid(show)){$('oNote').textContent='This showing is not on sale any more. Close this and choose another time.';return;}
  const abc='ACDEFHJKLMNPRTUVWXY3479';let code='';for(let k=0;k<6;k++)code+=abc[Math.floor(Math.random()*abc.length)];
  const k=key(),btn=$('confirm');btn.disabled=true;btn.textContent='Booking';$('oNote').textContent='';
  try{const res=await Store.book({code,hall:hallId,key:k,film:show.film,title:film().title,day:show.day,time:show.time,seats:c,total:c.reduce((a,i)=>a+price(SEATS[i]),0)});
    if(res.taken){db.cart[k]=c.filter(i=>!res.taken.includes(i));save();refresh();order(`${res.taken.map(i=>seatName(SEATS[i])).join(' and ')} was just booked by someone else. ${cart().length?'You can still book the rest.':'Please choose another seat.'}`);}
    else{db.codes.push(code);db.cart[k]=[];save();refresh();tickets();}}
  catch(e){$('oNote').textContent=Store.why(e);}
  btn.textContent='Confirm booking';btn.disabled=!cart().length;};
const stub=c=>{let x=0,o='';for(const ch of c+c+c){const n=ch.charCodeAt(0);const w=1+n%4;o+=`<rect y="${x}" width="46" height="${w}"/>`;x+=w+1+(n>>2)%3;}return`<svg viewBox="0 0 46 ${x}" preserveAspectRatio="none" fill="#2a1010" aria-hidden="true">${o}</svg>`;};
let sure=null;
function tickets(){sure=null;drawTix();open('dTix');}
function drawTix(){const l=mineAll();$('tix').innerHTML=l.length?l.map(b=>{const h=HALLS[b.hall]?b.hall:'blue',f=Store.film(b.film);return`<article class="ticket"><div><h3>${esc(b.title||f&&f.title||'Film')}</h3><p>${esc(HALLS[h].name)}, ${lowDay(b.day)} at ${b.time}</p><p class="seats">${b.seats.map(i=>seatName(HALLS[h].seats[i])).join('<br>')}</p><p>${money(b.total)}, booking ${esc(b.code)}</p><button data-c="${esc(b.code)}">${sure===b.code?'Tap again to cancel it':'Cancel booking'}</button></div><div class="stub">${stub(b.code)}</div></article>`;}).join(''):'<p style="margin-bottom:14px">No tickets yet. Pick a gold seat to book your first one.</p>';
  $('tixNote').textContent='This is a demo: no payment is taken. '+(Store.mode==='shared'?'Bookings are shared with everyone who can open this page.':'Bookings are kept in this browser only.');}
$('tix').onclick=async e=>{const b=e.target.closest('[data-c]');if(!b)return;const c=b.dataset.c;if(sure!==c){sure=c;return drawTix();}
  sure=null;const k=db.bookings.findIndex(x=>x.code===c);if(k>=0){db.bookings.splice(k,1);save();}else try{await Store.cancel(c);}catch(err){$('tixNote').textContent=Store.why(err);return;}refresh();drawTix();};
$('mine').onclick=tickets;$('back').onclick=leave;$('prev').onclick=()=>step(-1);$('next').onclick=()=>step(1);$('lights').onclick=()=>setLights(!lightsOn);

/* video on the big screen: the viewer's own file, or the trailer file added to a film in the admin panel */
let vid=null;
function stopVid(){if(vid){hall&&hall.setVideo(null);vid.pause();if(vid.own)URL.revokeObjectURL(vid.src);vid=null;}$('unvid').hidden=true;}
// Some browsers refuse to let a page draw a video from elsewhere: try one pixel before giving it to the screen.
const drawable=v=>{try{const c=document.createElement('canvas');c.width=c.height=1;const g=c.getContext('2d');g.drawImage(v,0,0,1,1);g.getImageData(0,0,1,1);return true;}catch(e){return false;}};
function play(src,own,ok,bad){const v=document.createElement('video');v.playsInline=true;v.loop=true;v.own=own;v.muted=!own&&!seated();if(!own)v.crossOrigin='anonymous';v.src=src;
  v.onloadeddata=async()=>{try{await v.play();}catch(_){v.muted=true;try{await v.play();}catch(_){}}if(!v.videoWidth||!drawable(v)){v.pause();return bad();}ok(v);};v.onerror=()=>bad();}
let clipOf='';
function clip(f){if(vid&&clipOf===f.clip)return;stopVid();clipOf=f.clip;if(!f.clip)return;play('/_blob/'+f.clip,false,v=>{if(clipOf!==f.clip||vid||!hall){v.pause();return;}vid=v;hall.setVideo(v);},()=>console.warn('trailer file did not play'));}
$('vid').onchange=e=>{const f=e.target.files[0];e.target.value='';if(!f||!hall)return;stopTube();stopVid();$('vidMsg').textContent='Opening your video';
  play(URL.createObjectURL(f),true,v=>{vid=v;hall.setVideo(v);$('unvid').hidden=false;$('vidMsg').textContent='';$('dShow').close();},()=>{$('vidMsg').textContent='This browser cannot play that file. An MP4 usually works.';});};
$('unvid').onclick=()=>{stopVid();clip(film());$('dShow').close();};

/* The official trailer. On a normal website YouTube's own player is laid exactly over the cinema screen; elsewhere it is a link. */
let tube=null;
function trailer(f){const sit=seated();$('tube').hidden=!sit||!f.yt||!TUBE;$('tube').textContent=tube?'Stop trailer':'Play trailer';$('tubeA').hidden=!sit||!f.yt||TUBE;if(f.yt)$('tubeA').href=tubeUrl(f.yt);}
function stopTube(){if(!tube)return;tube.remove();tube=null;if(hall){hall.flat(false);hall.onframe=null;}if(vid)vid.play().catch(()=>{});}
$('tube').onclick=()=>{if(tube){stopTube();return bar();}const f=film();if(!hall||!seated()||flying)return;if(vid)vid.pause();
  tube=document.createElement('div');tube.className='tube';tube.innerHTML=`<iframe src="https://www.youtube.com/embed/${f.yt}?autoplay=1&rel=0&playsinline=1" title="Official trailer" allow="autoplay; encrypted-media; fullscreen; picture-in-picture" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>`;
  cv.after(tube);hall.flat(true);hall.onframe=layTube;layTube();bar();};
// Maps the 1314 x 720 player box onto the four corners of the screen as seen from the seat.
function layTube(){const c=hall&&hall.corners();if(!tube)return;tube.style.visibility=c?'':'hidden';if(!c)return;const W=1314,H=720,[[x0,y0],[x1,y1],[x2,y2],[x3,y3]]=c;
  const dx1=x1-x2,dx2=x3-x2,sx=x0-x1+x2-x3,dy1=y1-y2,dy2=y3-y2,sy=y0-y1+y2-y3,den=dx1*dy2-dx2*dy1;if(!den)return;const g=(sx*dy2-dx2*sy)/den,h=(dx1*sy-sx*dy1)/den;
  tube.style.transform=`matrix3d(${[(x1-x0+g*x1)/W,(y1-y0+g*y1)/W,0,g/W,(x3-x0+h*x3)/H,(y3-y0+h*y3)/H,0,h/H,0,0,1,0,x0,y0,0,1].join()})`;}

/* pointer and keys on the hall */
const cv=$('hall');let down=null,pinch=0;const pts=new Map();
function tip(i,x,y){const t=$('tip');if(i<0){t.hidden=true;hall.setHover(-1);cv.classList.remove('hot');return;}
  const s=SEATS[i],v=status[i];t.innerHTML=`<b>${seatName(s)}</b>${v===0?'Taken':v===1?money(price(s))+', see the view':'Yours'}`;t.hidden=false;const w=t.offsetWidth,p=hall.project(i);t.style.transform=`translate(${Math.max(8,Math.min(innerWidth-w-8,p.x-w/2))}px,${Math.max(8,p.y-t.offsetHeight-10)}px)`;hall.setHover(i);cv.classList.toggle('hot',v>0);}
// On touch, a tap close to a free seat counts as that seat.
function snap(x,y){const i=hall.pick(x,y);if(i>=0&&status[i])return i;let best=-1,bd=26;for(const s of SEATS)if(status[s.i]){const p=hall.project(s.i),d=Math.hypot(p.x-x,p.y+14-y);if(p.ok&&d<bd){bd=d;best=s.i;}}return best>=0?best:i;}
cv.onpointerdown=e=>{if(!hall)return;cv.setPointerCapture(e.pointerId);pts.set(e.pointerId,e);down={x:e.clientX,y:e.clientY,lx:e.clientX,ly:e.clientY,t:e.timeStamp,moved:false};cv.classList.add('drag');};
cv.onpointermove=e=>{if(!hall)return;const S=hall.S;S.px=e.clientX/innerWidth*2-1;S.py=e.clientY/innerHeight*2-1;if(pts.has(e.pointerId))pts.set(e.pointerId,e);
  if(pts.size===2){const[a,b]=[...pts.values()],d=Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);if(pinch&&seated())zoom(pinch/d);pinch=d;if(down)down.moved=true;return;}
  if(down){const dx=e.clientX-down.lx,dy=e.clientY-down.ly,dt=Math.max(8,e.timeStamp-down.t)/1000;if(Math.hypot(e.clientX-down.x,e.clientY-down.y)>6)down.moved=true;down.lx=e.clientX;down.ly=e.clientY;down.t=e.timeStamp;
    if(down.moved&&!flying){if(seated()){const k=S.fov*S.zoom*Math.PI/180/innerHeight;S.yaw+=dx*k;S.pitch=Math.max(-1.25,Math.min(1.1,S.pitch+dy*k));S.vy=dx*k/dt*.6;S.vp=dy*k/dt*.6;$('hint').style.opacity=0;}else{S.ox=Math.max(-6.5,Math.min(6.5,S.ox+dx*.02));tip(-1);}}}
  else if(!flying&&!seated()&&e.pointerType==='mouse')tip(hall.pick(e.clientX,e.clientY));};
cv.onpointerup=cv.onpointercancel=e=>{pts.delete(e.pointerId);pinch=0;cv.classList.remove('drag');const d=down;if(!pts.size)down=null;if(e.type==='pointercancel'||!d||d.moved||!hall||flying)return;
  if(seated())return;const i=e.pointerType==='mouse'?hall.pick(e.clientX,e.clientY):snap(e.clientX,e.clientY);if(i>=0&&status[i])sit(i);else tip(i);};
cv.onpointerleave=()=>{if(hall&&!down)tip(-1);};
const zoom=k=>{hall.S.zoom=Math.max(.35,Math.min(1.2,hall.S.zoom*k));};
cv.addEventListener('wheel',e=>{e.preventDefault();if(seated())zoom(Math.exp(e.deltaY*.001));},{passive:false});
addEventListener('keydown',e=>{if(!hall||document.querySelector('dialog[open]'))return;if(e.key==='Escape')leave();else if(e.target===cv&&seated()&&e.key.startsWith('Arrow')){e.preventDefault();const S=hall.S,k=1.4;if(e.key==='ArrowLeft')S.vy=k;if(e.key==='ArrowRight')S.vy=-k;if(e.key==='ArrowUp')S.vp=k*.7;if(e.key==='ArrowDown')S.vp=-k*.7;}
  else if(e.target===cv&&e.key==='Enter'){if(!seated())$('map').click();}});

function switchHall(id){hallId=id;db.hall=id;save();$('loadH').textContent=HALLS[id].name;$('load').hidden=false;$('load').style.opacity=1;$('hint').hidden=true;$('tip').hidden=true;stopTube();const was=show&&show.film;hall.destroy();hall=null;useHall(id);dress();show=firstShow(was)||firstShow();db.show=show;save();occupancy();bar();setTimeout(boot,60);}

/* start */
$('loadH').textContent=HALL.name;let sized=false;
occupancy();bar();
const boot=()=>{try{if(!window.THREE)throw new Error('library');hall=createHall(cv);}catch(e){console.error(e);$('loadMsg').textContent=window.THREE?'This browser has 3D graphics turned off, so the hall cannot open. Try another browser.':'The 3D library did not load. Check your connection and reload the page.';return;}
  if(!sized){sized=true;new ResizeObserver(()=>hall&&hall.resize()).observe(cv);}
  setFilm();if(vid)hall.setVideo(vid);hall.S.house=hall.S.houseTo=lightsOn?1.15:.8;refresh();window.hall=hall;if(!window.NOLOOP&&!away)hall.start();if(away&&window.Admin)Admin.draw();$('load').style.opacity=0;setTimeout(()=>{if(hall)$('load').hidden=true;},700);};
Promise.race([document.fonts?document.fonts.load('700 40px "Barlow Condensed"').catch(()=>{}):0,new Promise(r=>setTimeout(r,1500))]).then(()=>setTimeout(boot,30));

/* follow changes made in the admin panel, here or by someone else */
let away=false,seen=JSON.stringify(film());
Store.onchange(()=>{
  if(!Store.halls[hallId].open&&!flying){const o=Object.keys(HALLS).find(h=>Store.halls[h].open);if(o&&hall)return switchHall(o);}
  const was=key();if(!valid(show))show=firstShow(show&&show.film)||firstShow();const now=JSON.stringify(film());
  if(hall&&(now!==seen||was!==key()))setFilm();seen=now;
  if(hall){refresh();if(seated()&&!flying&&!status[hall.S.seat])leave();}else{occupancy();}
  if($('dShow').open)programme();if($('dTix').open)drawTix();if($('dOrder').open&&!$('confirm').textContent.startsWith('Booking'))order($('oNote').textContent||undefined);
});

/* used by the admin panel */
window.Booking={still,
  rest(v){away=v;if(v)stopTube();if(vid)v?vid.pause():vid.play().catch(()=>{});if(hall&&!window.NOLOOP)v?hall.stop():hall.start();},
  see(id){const f=Store.film(id);if(!f||!f.on||flying)return false;const h=[hallId,...Object.keys(HALLS)].find(h=>Store.halls[h].open&&f.times[h].length);if(!h)return false;
    if(h===hallId){const s=firstShow(id);if(!s)return false;changeShow(s);}else{show={film:id};switchHall(h);}return true;}};
}
