// The blue IMAX hall: loungers in front, quilted seats, cube carpet, banners and the ceiling sign.
STYLES.blue = ({T,V,H,seats,count,scene,canvasTex,noiseTex,vn,pillow,at,merge,box,add,inst,place,word,glows})=>{
  const leather0 = (x,y)=>{const u=x/256,v=y/256;return vn(u*5,v*5,5)*60+Math.pow(1-Math.abs(vn(u*9,v*9,9)*2-1),6)*-30+vn(u*64,v*64,64)*16;};
  // diamond quilting; parts that are smooth leather all sample one flat spot of it
  const quiltBump = noiseTex(256,(x,y)=>{const u=x/64,v=y/64,a=Math.abs(((u+v)%1+1)%1-.5)*2,b=Math.abs(((u-v)%1+1)%1-.5)*2;const e=Math.min(1-a,1-b);return 60+150*Math.pow(Math.min(1,e*1.7),.5);});
  const leatherBump = noiseTex(256,(x,y)=>100+leather0(x,y));
  // tumbling-block carpet, as in the photo
  const carpet = canvasTex(256,444,(g,W,H)=>{const s=W/4,h=s*.5774;g.fillStyle='#10173f';g.fillRect(0,0,W,H);const rh=(p,c)=>{g.fillStyle=c;g.beginPath();p.forEach(q=>g.lineTo(...q));g.fill();};
    for(let r=-1;r<6;r++)for(let c=-1;c<5;c++){const x=c*s+(r&1?s/2:0),y=r*h*1.5*(H/(h*9*1))*1;const k=H/6/(h*1.5);const Y=r*H/6,q=h*k/2;
      rh([[x,Y],[x+s/2,Y-q],[x+s,Y],[x+s/2,Y+q]],'#c9d2f2');rh([[x,Y],[x+s/2,Y+q],[x+s/2,Y+q*3],[x,Y+q*2]],'#3b4a94');rh([[x+s,Y],[x+s/2,Y+q],[x+s/2,Y+q*3],[x+s,Y+q*2]],'#141b48');}
    g.globalAlpha=.10;for(let i=0;i<5000;i++){g.fillStyle=i&1?'#000':'#fff';g.fillRect(Math.random()*W,Math.random()*H,2,2);}});

  /* materials */
  const M = {
    leather:new T.MeshStandardMaterial({vertexColors:true,roughness:.42,bumpMap:quiltBump,bumpScale:2.2}),
    lounge:new T.MeshStandardMaterial({vertexColors:true,roughness:.38,bumpMap:leatherBump,bumpScale:1.4}),
    dark:new T.MeshStandardMaterial({color:'#15161f',roughness:.5}),
    chrome:new T.MeshStandardMaterial({color:'#c9ccd6',roughness:.22,metalness:1}),
    carpet:new T.MeshStandardMaterial({map:carpet,roughness:1}),
    wall:new T.MeshStandardMaterial({color:'#2444ae',roughness:.92}),
    navy:new T.MeshStandardMaterial({color:'#121a4a',roughness:.85}),
    black:new T.MeshStandardMaterial({color:'#080a18',roughness:.9}),
    led:new T.MeshBasicMaterial({color:'#9fb4ff'}),
    strip:new T.MeshBasicMaterial({color:'#fff0dc',toneMapped:false}),
  };
  glows(M.leather); glows(M.lounge);
  /* seats, all facing the screen (-z) */
  const flat=g=>{const u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,.125,.0);return g;};
  const quilt=(g,k=1.5)=>{const p=g.attributes.position,u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,p.getX(i)*k,(p.getY(i)+p.getZ(i))*k);return g;};
  const ao=(x,y)=>.34+.66*Math.min(1,Math.max(0,(y-.05)/.6)), tilt=.17;
  const chairGeo = merge([
    at(quilt(pillow(.55,.17,.56,.06,.03,1)),0,.45,-.06,.06),
    flat(at(pillow(.55,.20,.07,.03,.01,2),0,.30,-.33)),
    at(quilt(pillow(.57,.56,.15,.06,.035,2)),0,.79,.27,tilt),
    flat(at(pillow(.57,.22,.16,.06,.03,2),0,1.11,.325,tilt)),
    flat(at(pillow(.61,.92,.07,.03,.005,2),0,.78,.37,tilt)),
  ],ao);
  const arm=x=>[box(.17,.60,.62,x,.32,-.02),at(pillow(.17,.07,.60,.03,.008,1),x,.635,-.02)];
  const chairDark = merge([...arm(-H.pitch/2),box(.5,.26,.5,0,.15,.02)]), armGeo = merge(arm(H.pitch/2));
  const cupGeo = merge([at(new T.TorusGeometry(.042,.006,6,18),0,0,0,Math.PI/2).translate(-H.pitch/2,.675,-.2)]);
  // chaise longue: a reclined back flowing into a long padded leg rest
  const LW=.78, pad=(y,z,l,rx,h=.17)=>at(pillow(LW,h,l,.07,.035,1),0,y,z,rx);
  const loungeGeo = merge([ pad(.84,.62,.30,-.72),pad(.66,.40,.28,-.68),pad(.50,.17,.28,-.5),pad(.42,-.10,.30,-.12),pad(.42,-.38,.30,.04),pad(.41,-.66,.30,.06),pad(.38,-.95,.34,.14),at(pillow(.5,.13,.24,.06,.03,1),0,.98,.58,-.72) ],(x,y)=>.42+.58*Math.min(1,y/.42));
  const loungeDark = merge([ box(LW-.08,.14,1.5,0,.26,-.28),box(LW,.62,.10,0,.42,.80),box(.05,.2,.05,-.3,.1,-.9),box(.05,.2,.05,.3,.1,-.9),box(.05,.2,.05,-.3,.1,.5),box(.05,.2,.05,.3,.1,.5),box(.22,.62,.5,-H.loungePitch/2,.31,.42) ]);
  const lampGeo = merge([-.05,.05].map(d=>at(new T.SphereGeometry(.022,8,6),-H.loungePitch/2+d,.52,.155)));

  const G={chair:seats.filter(p=>p.type==='chair'),lounger:seats.filter(p=>p.type==='lounger')};
  for(const [type,geo,mat] of [['chair',chairGeo,M.leather],['lounger',loungeGeo,M.lounge]]){ geo.setAttribute('aGlow',new T.InstancedBufferAttribute(new Float32Array(G[type].length),1));
    const k=place(inst(geo,mat,G[type].length),G[type]); G[type].forEach((p,j)=>{p.paint=[[k,j]];k.setColorAt(j,new T.Color('#222'));}); }
  place(inst(chairDark,M.dark,G.chair.length),G.chair); place(inst(cupGeo,M.chrome,G.chair.length,false),G.chair);
  const lasts=G.chair.filter(p=>p.last); place(inst(armGeo,M.dark,lasts.length),lasts);
  place(inst(loungeDark,M.dark,G.lounger.length),G.lounger);
  const lampM=new T.MeshBasicMaterial({color:'#fff3da'}), pairs=G.lounger.filter((p,j)=>j%2===1); place(inst(lampGeo,lampM,pairs.length,false),pairs);
  // the small white IMAX on every headrest
  const tagT=canvasTex(128,32,g=>word(g,14,5,100,22,'#fff')), tagM=new T.MeshBasicMaterial({map:tagT,transparent:true,depthWrite:false,color:'#cfd8ff'});
  const tag=new T.PlaneGeometry(.17,.042);tag.rotateY(Math.PI);tag.rotateX(tilt);tag.translate(0,1.125,.198); const tags=place(inst(tag,tagM,G.chair.length,false),G.chair);tags.renderOrder=2;
  /* floor, steps, step lights, row numbers */
  const lay=g=>{const p=g.attributes.position,u=g.attributes.uv;for(let i=0;i<p.count;i++)u.setXY(i,p.getX(i)/1.15,(p.getZ(i)+p.getY(i))/2.0);return g;};
  const steps=[lay(box(H.w,.2,H.len,0,-.1,H.len/2))],led=[],dots=[]; const C=7*H.pitch, ax=C+H.aisle/2, half=H.w/2;
  steps.push(lay(box(H.w,.14,H.len-6.2,0,.0,6.2+(H.len-6.2)/2)));
  for(let k=-15;k<=15;k++)dots.push(box(.06,.03,.02,k*.78,.035,6.185));
  H.plan.forEach((_,r)=>{ if(!r)return; const p=seats.find(q=>q.r===r), f=p.z-.70, d=H.len-f; steps.push(lay(box(H.w,H.rise,d,0,p.y-H.rise/2,f+d/2)));
    for(const s of[-1,1]){steps.push(lay(box(H.aisle-.1,H.rise/2,.42,s*ax,p.y-H.rise*.75,f-.21)));led.push(box(H.aisle-.16,.016,.02,s*ax,p.y-.012,f-.012),box(H.aisle-.16,.016,.02,s*ax,p.y-H.rise/2-.012,f-.432));
      const t=canvasTex(96,96,g=>{g.fillStyle='#fff';g.font='700 78px "Barlow Condensed",Arial Narrow,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(r+1,48,52);});
      const k=add(new T.PlaneGeometry(.36,.36),new T.MeshBasicMaterial({map:t,transparent:true,depthWrite:false,opacity:.9}),false);k.rotation.set(-Math.PI/2,0,Math.PI);k.position.set(s*ax,p.y+.012,p.z-.42);} });
  add(merge(steps),M.carpet); add(merge(led),M.led,false); add(merge(dots),new T.MeshBasicMaterial({color:'#3d63ff'}),false);

  /* blue side walls; near the screen, stepped dark panels edged with light and a tall banner */
  const wall=[],navy=[],strip=[]; 
  for(const s of[-1,1]){ wall.push(box(.2,H.h,H.len,s*(half+.1),H.h/2,H.len/2));
    [[.3,7.6,.85,4.4],[7.6,11.4,.85,4.4],[11.4,13.1,.62,4.6],[13.1,14.8,.42,4.8],[14.8,16.3,.24,5.0]].forEach(([z0,z1,t,b],i)=>{ const top=H.h-.9-Math.max(0,i-1)*.5;
      navy.push(box(t,top-b,z1-z0,s*(half-t/2),(top+b)/2,(z0+z1)/2)); strip.push(box(.05,top-b,.05,s*(half-t),(top+b)/2,z1),box(.05,.05,z1-z0,s*(half-t),top,(z0+z1)/2)); });
    navy.push(box(.5,.35,H.len-1,s*7.6,H.h-.15,H.len/2)); strip.push(box(.10,.04,H.len-2,s*7.3,H.h-.34,H.len/2)); }
  // sloping parapet of the entrance ramp, on the audience's right
  { const g=new T.BufferGeometry(),x0=half-1.0,x1=half,z0=8.4,z1=14.6,a=1.75,b=3.3;const q=[[x0,0,z0],[x1,0,z0],[x1,a,z0],[x0,a,z0],[x0,0,z1],[x1,0,z1],[x1,b,z1],[x0,b,z1]];
    const P=[],F=[[0,1,2,3],[0,3,7,4],[3,2,6,7],[4,7,6,5]];for(const[i,j,k,l]of F)for(const v of[i,k,j,i,l,k])P.push(...q[v]);g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.computeVertexNormals();const m=M.navy.clone();m.side=2;add(g,m);}
  add(merge(wall),M.wall); add(merge(navy),M.navy); add(merge(strip),M.strip,false);
  const bannerT=canvasTex(256,900,(g,w,h)=>{const l=g.createLinearGradient(0,0,0,h);l.addColorStop(0,'#0b6fd8');l.addColorStop(.5,'#0a2f9e');l.addColorStop(1,'#0e8be0');g.fillStyle=l;g.fillRect(0,0,w,h);const c=document.createElement('canvas');c.width=760;c.height=170;word(c.getContext('2d'),0,0,760,170,'#d8f4ff');g.translate(w/2,h/2);g.rotate(-Math.PI/2);g.shadowColor='#49c8ff';g.shadowBlur=30;g.drawImage(c,-380,-85);});
  const bannerM=new T.MeshBasicMaterial({map:bannerT,toneMapped:false}); for(const s of[-1,1]){const k=add(new T.PlaneGeometry(2.9,7.4),bannerM,false);k.rotation.y=-s*Math.PI/2;k.position.set(s*(half-.87),8.4,9.5);}

  /* back wall: lighter upper band, projection windows, doors with exit signs, three spotlights */
  add(box(H.w,H.h,.2,0,H.h/2,H.len+.1),M.wall); add(box(H.w,.12,.3,0,8.3,H.len-.1),M.navy);
  const topY=(H.plan.length-1)*H.rise;
  for(const s of[-1,1]){add(box(1.5,2.1,.1,s*8.9,topY+1.05,H.len-.03),M.black);add(box(.5,.16,.06,s*8.9,topY+2.3,H.len-.06),new T.MeshBasicMaterial({color:'#2dff9a'}),false);}
  for(const x of[-1.9,-.6,.7]){add(box(1.15,.75,.1,x,9.5,H.len-.04),M.black);add(box(.75,.4,.1,x,9.5,H.len-.08),new T.MeshBasicMaterial({color:x<0?'#23336e':'#8fa6e8'}),false);}
  const ceil=add(new T.PlaneGeometry(H.w,H.len),M.navy);ceil.rotation.x=Math.PI/2;ceil.position.set(0,H.h,H.len/2);
  const downM=new T.MeshBasicMaterial({color:'#fff'}),dn=[];for(const x of[-5,0,5])for(let z=0;z<5;z++){const g=new T.CircleGeometry(.08,14);g.rotateX(Math.PI/2);g.translate(x,H.h-.01,12+z*3.2);dn.push(g);}add(merge(dn),downM,false);
  const flareT=canvasTex(128,128,g=>{const r=g.createRadialGradient(64,64,0,64,64,64);r.addColorStop(0,'#fff');r.addColorStop(.12,'#dfe8ff');r.addColorStop(.3,'#3a5cc0');r.addColorStop(1,'#000');g.fillStyle=r;g.fillRect(0,0,128,128);});
  const flareM=new T.SpriteMaterial({map:flareT,blending:T.AdditiveBlending,depthWrite:false,transparent:true});
  for(const x of[-9.2,0,9.2]){add(box(.35,.4,.5,x,10.3,H.len-1.6),M.black);const k=new T.Sprite(flareM);k.scale.setScalar(2.6);k.position.set(x,10.2,H.len-1.95);scene.add(k);}
  // light washing down the blue walls
  const washT=canvasTex(8,256,(g,w,h)=>{const l=g.createLinearGradient(0,0,0,h);l.addColorStop(0,'#02061e');l.addColorStop(.3,'#1238c4');l.addColorStop(.6,'#2458ff');l.addColorStop(1,'#030a30');g.fillStyle=l;g.fillRect(0,0,w,h);});
  const washM=new T.MeshBasicMaterial({map:washT,blending:T.AdditiveBlending,transparent:true,depthWrite:false});
  for(const s of[-1,1]){const k=add(new T.PlaneGeometry(H.len,H.h),washM,false);k.rotation.y=-s*Math.PI/2;k.position.set(s*(half-.02),H.h/2,H.len/2);}
  {const k=add(new T.PlaneGeometry(H.w,H.h-topY),washM,false);k.rotation.y=Math.PI;k.position.set(0,topY+(H.h-topY)/2,H.len-.02);}

  /* the big sign on the ceiling, read from the screen side */
  const signT=canvasTex(1024,256,(g)=>{const c=document.createElement('canvas');c.width=1024;c.height=256;word(c.getContext('2d'),30,22,964,212,'#36d3ff');g.shadowColor='#0a7dff';g.shadowBlur=26;g.drawImage(c,0,0);g.shadowBlur=0;g.drawImage(c,0,0);});
  const signM=new T.MeshBasicMaterial({map:signT,transparent:true,depthWrite:false,toneMapped:false});
  {const k=add(new T.PlaneGeometry(14.6,4.4),signM,false);k.matrixAutoUpdate=false;k.matrix.makeBasis(V(-1,0,0),V(0,.34,-.94),V(0,-.94,-.34)).setPosition(0,H.h-1.55,15);}
  {const g=new T.PlaneGeometry(15.4,5.2);const k=add(g,M.black);k.matrixAutoUpdate=false;k.matrix.makeBasis(V(-1,0,0),V(0,.34,-.94),V(0,-.94,-.34)).setPosition(0,H.h-1.5,15.02);}

  const cyan=new T.PointLight('#2f8dff',0,0,1);cyan.position.set(0,10.5,8);scene.add(cyan);
  return { base:{chair:new T.Color('#2a2b38'),lounger:new T.Color('#6b5768')}, hemiC:['#5f80ff','#2536b8'], keyC:'#dfe4ff', hemi:1.75, key:1.5, wash:'vec3(.42,.50,.86)', light(h){
    cyan.intensity=.4+h*9;washM.opacity=.02+h*.26;flareM.opacity=.06+h*.94;
    M.leather.envMapIntensity=M.lounge.envMapIntensity=M.dark.envMapIntensity=M.chrome.envMapIntensity=.06+h*.8;for(const m of[M.wall,M.navy,M.carpet,M.black])m.envMapIntensity=.03+h*.2;
    M.strip.color.set('#fff0dc').multiplyScalar(.05+h*.95);M.led.color.set('#9fb4ff').multiplyScalar(.25+h*.6);bannerM.color.setScalar(.06+h*.94);signM.color.setScalar(.05+h*.95);tagM.color.set('#cfd8ff').multiplyScalar(.12+h*.8);
    downM.color.set('#fff').multiplyScalar(.1+h*.9);
  } };
};
