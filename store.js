// Shared helpers, and the one place where halls, films, prices and bookings are kept.
// On claude.ai the data is shared through the page's database. Anywhere else it stays in this browser.
// The defaults come from plan.js and film.js. A saved record with the same id replaces a default.
const $=i=>document.getElementById(i), money=n=>String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g,'\u00a0')+'\u00a0so\u2019m';
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const pad=n=>String(n).padStart(2,'0'), ymd=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const dayAt=k=>{const d=new Date();d.setHours(0,0,0,0);d.setDate(d.getDate()+k);return d;};
const dayName=s=>{if(s===ymd(dayAt(0)))return'Today';if(s===ymd(dayAt(1)))return'Tomorrow';const[y,m,d]=s.split('-');return new Date(y,m-1,d).toLocaleDateString('en',{weekday:'short',day:'numeric',month:'short'});};
const lowDay=s=>dayName(s).replace(/^T/,'t');
const seatName=s=>`Row ${s.r+1}, seat ${s.s+1}`;
const tubeId=s=>{const m=/(?:youtu\.be\/|[?&]v=|\/embed\/|\/shorts\/)([\w-]{11})(?![\w-])/.exec(s)||/^([\w-]{11})$/.exec(s.trim());return m?m[1]:'';};
const tubeUrl=id=>'https://www.youtube.com/watch?v='+id;
// YouTube's player only runs on a normal website, not inside claude.ai and not from a file on disk.
const TUBE=!window.claude&&/^http/.test(location.protocol)&&window.top===window;

const PRICES={frontTo:3,midTo:8,front:80000,mid:100000,back:120000,lounger:160000};
const Store=(()=>{
  const KEY='imax-admin-1', COLS=['films','halls','bookings'], subs=[], base={};
  for(const[id,h]of Object.entries(HALLS))base[id]={name:h.name,note:h.note};
  let raw={films:{},halls:{},bookings:{}}, db=null, uid=null, settle; const ready=new Promise(r=>settle=r);
  const str=(v,n,d='')=>typeof v==='string'?v.slice(0,n):d, num=(v,lo,hi,d)=>Number.isFinite(v)?Math.min(hi,Math.max(lo,Math.round(v))):d;
  const time=t=>typeof t==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(t);
  const api={films:[],halls:{},bookings:[],mode:'loading',editor:true,problem:'',ready,assets:null,
    film:id=>api.films.find(f=>f.id===id),
    onchange(f){subs.push(f);},
    price(s,hall){const p=api.halls[hall];return s.type==='lounger'?p.lounger:s.r<p.frontTo?p.front:s.r<p.midTo?p.mid:p.back;},
    saveFilm:f=>put('films',f.id,f), removeFilm:id=>FILMS.some(f=>f.id===id)?put('films',id,{id,gone:true}):drop('films',id),
    saveHall:(id,patch)=>put('halls',id,{...api.halls[id],...patch}),
    async cancel(code){const b=raw.bookings[code];if(b)await put('bookings',code,{...b,status:'cancelled'});},
    book, isMine:b=>!!(uid&&b.by===uid),
  };
  function film(d,id){const l=LOOKS.includes(d.look)?d.look:'dust',c=Array.isArray(d.colors)&&d.colors.length===3&&d.colors.every(x=>/^#[0-9a-f]{6}$/i.test(x))?[...d.colors]:['#1a1440','#d8406a','#ffc46b'],times={};
    for(const h in HALLS)times[h]=[...new Set(((d.times||{})[h]||[]).filter(time))].sort();
    return{id,title:str(d.title,80,'Untitled')||'Untitled',kind:str(d.kind,40),mins:num(d.mins,1,600,120),age:str(d.age,12),times,look:l,colors:c,yt:/^[\w-]{11}$/.test(d.yt)?d.yt:'',clip:/^[\w.-]{1,120}$/.test(d.clip)?d.clip:'',on:d.on!==false,order:num(d.order,0,1e6,500)};}
  function hall(d,id){const n=HALLS[id].seats.length,rows=HALLS[id].plan.length,o={name:str(d.name,40)||base[id].name,note:str(d.note,80,base[id].note),open:d.open!==false,sample:d.sample!==false,closed:[...new Set((Array.isArray(d.closed)?d.closed:[]).filter(i=>Number.isInteger(i)&&i>=0&&i<n))]};
    for(const k of['front','mid','back','lounger'])o[k]=num(d[k],0,1e8,PRICES[k]);o.frontTo=num(d.frontTo,0,rows,PRICES.frontTo);o.midTo=Math.max(o.frontTo,num(d.midTo,0,rows,PRICES.midTo));return o;}
  function booking(b,id){const h=HALLS[b.hall];if(!h||!Array.isArray(b.seats)||!/^\d{4}-\d\d-\d\d$/.test(b.day)||!time(b.time))return null;
    return{code:id,hall:b.hall,key:str(b.key,200),film:str(b.film,80),title:str(b.title,80),day:b.day,time:b.time,seats:b.seats.filter(i=>h.seats[i]),total:num(b.total,0,1e10,0),at:num(b.at,0,1e14,0),by:str(b.by,200),status:b.status==='cancelled'?'cancelled':'ok'};}
  function build(){const all={};for(const f of FILMS)all[f.id]=f;Object.assign(all,raw.films);
    api.films=Object.entries(all).filter(([,f])=>f&&!f.gone).map(([id,f])=>film(f,id)).sort((a,b)=>a.order-b.order||(a.id<b.id?-1:1));
    for(const id in HALLS){api.halls[id]=hall(raw.halls[id]||{},id);HALLS[id].name=api.halls[id].name;HALLS[id].note=api.halls[id].note;}
    api.bookings=Object.entries(raw.bookings).map(([id,b])=>booking(b,id)).filter(Boolean).sort((a,b)=>b.at-a.at);}
  const emit=()=>{build();subs.forEach(f=>f());};
  const readLocal=()=>{try{const s=JSON.parse(localStorage.getItem(KEY));if(s)for(const c of COLS)raw[c]=s[c]||{};}catch(e){}};
  const writeLocal=()=>localStorage.setItem(KEY,JSON.stringify(raw));
  // One write at a time for each record; quick changes in a row become one write.
  const lines=new Map();
  async function put(col,id,doc){await wait();doc=JSON.parse(JSON.stringify(doc));raw[col]={...raw[col],[id]:doc};emit();if(!db){readKeep();return;}
    const k=col+'/'+id,q=lines.get(k)||{};q.next=doc;lines.set(k,q);
    if(!q.run)q.run=(async()=>{try{while(q.next){const d=q.next;q.next=null;await db.doc(k).set(d);}}finally{lines.delete(k);}})();
    return q.run;}
  async function drop(col,id){await wait();const c={...raw[col]};delete c[id];raw[col]=c;emit();if(db)await db.doc(col+'/'+id).delete();else readKeep();}
  function readKeep(){try{writeLocal();}catch(e){throw{code:'quota_exceeded',message:'This browser has no room left to save.'};}}
  const wait=()=>Promise.race([ready,new Promise((_,n)=>setTimeout(()=>n({code:'unavailable',message:'slow'}),10000))]);
  // Two people can press Confirm on the same seat at once, so each showing is locked while its seats are checked.
  async function book(b){await wait();const code=b.code,doc={...b,at:Date.now(),by:uid||'',status:'ok'};
    const clash=list=>{const t=new Set(list.filter(x=>x&&x.key===b.key&&x.status==='ok').flatMap(x=>x.seats));return b.seats.filter(i=>t.has(i));};
    if(!db){readLocal();const t=clash(Object.entries(raw.bookings).map(([i,x])=>booking(x,i)));if(t.length){emit();return{taken:t};}await put('bookings',code,doc);return{code};}
    const lock=db.doc('locks/'+b.key.replace(/\|/g,'~')),holder=code+Math.random().toString(36).slice(2);let got=false;
    for(let k=0;k<8&&!got;k++){got=(await lock.acquire({holder,ttlMs:10000})).acquired;if(!got)await new Promise(r=>setTimeout(r,700+Math.random()*600));}
    if(!got)throw{code:'unavailable',message:'busy'};
    try{const q=await db.collection('bookings').where('key','==',b.key).get(),t=clash(q.docs.map(d=>booking(d.data(),d.id)));if(t.length){raw.bookings={...raw.bookings,...Object.fromEntries(q.docs.map(d=>[d.id,d.data()]))};emit();return{taken:t};}
      await db.doc('bookings/'+code).set(doc);raw.bookings={...raw.bookings,[code]:doc};emit();return{code};}
    finally{lock.acquire({holder,ttlMs:1000}).catch(()=>{});}}
  api.why=e=>{const c=e&&e.code;return c==='quota_exceeded'?'There is no room left to save. Delete some old bookings or files first.':c==='invalid_argument'?'You can look around here, but your access does not allow changes. Ask the owner for edit access.':c==='resource_exhausted'?'Too many changes at once. Wait a few seconds and try again.':'The shared data could not be reached, so nothing was saved. Check your connection and try again.';};
  const local=()=>{api.mode='device';readLocal();emit();settle();addEventListener('storage',e=>{if(e.key===KEY){readLocal();emit();}});};
  async function start(){
    if(!(window.claude&&claude.use))return local();
    const slow=setTimeout(()=>{api.problem='The shared data is taking a while to load. What you see may be out of date.';subs.forEach(f=>f());},10000);
    const[d,user,assets]=await Promise.all(['db','user','assets'].map(n=>claude.use(n).catch(()=>null)));
    if(!d){clearTimeout(slow);api.problem='';if(user)api.editor=(await user.canEdit())===true;return local();}
    api.assets=assets;if(user){api.editor=(await user.canEdit())===true;uid=await user.id();}else api.editor=false;
    db=d;const seen=new Set();
    for(const c of COLS)d.collection(c).onSnapshot(s=>{raw[c]=Object.fromEntries(s.docs.map(x=>[x.id,x.data()]));
      if(!s.metadata.fromCache){seen.add(c);if(seen.size===COLS.length){clearTimeout(slow);api.mode='shared';api.problem='';settle();}}emit();},
      e=>{clearTimeout(slow);api.problem='The shared data stopped updating. Reload the page to connect again.';subs.forEach(f=>f());});
  }
  build();setTimeout(()=>start().catch(e=>{console.error(e);local();}),0);
  return api;
})();
