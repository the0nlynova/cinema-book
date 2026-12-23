// The grey Pepsi IMAX hall: dark fabric tip-up seats with yellow tags, stairs down both sides, grey panels and white light lines.
STYLES.grey = ({T,V,H,seats,count,scene,canvasTex,noiseTex,vn,pillow,at,merge,box,add,inst,m4,place,word,glows})=>{
  const half=H.w/2, P=H.pitch;
  /* textures */
  const weave=noiseTex(256,(x,y)=>110+vn(x/256*90,y/256*90,90)*60+vn(x/256*6,y/256*6,6)*40);
  const carpet=canvasTex(256,256,g=>{g.fillStyle='#3a3d41';g.fillRect(0,0,256,256);for(let i=0;i<9000;i++){g.fillStyle=['#404347','#35383c','#45484d','#313438'][i%4];g.fillRect(Math.random()*256,Math.random()*256,2,2);}});
  // acoustic panels: interlocking upright boards with fine grooves
  const boards=(()=>{const N=16,used=new Set(),out=[],free=(x,y)=>!used.has(x%N+','+y%N);let q=7;const rnd=()=>(q=(q*16807)%2147483647)/2147483647;
    for(let y=0;y<N;y++)for(let x=0;x<N;x++)if(free(x,y)){let w=rnd()<.45?1:rnd()<.7?2:3,h=w===1?3+Math.floor(rnd()*3):w===2?1+Math.floor(rnd()*4):1;while(w>1&&!Array.from({length:w},(_,k)=>free(x+k,y)&&x+k<N).every(Boolean))w--;let H2=1;while(H2<h&&y+H2<N&&Array.from({length:w},(_,k)=>free(x+k,y+H2)).every(Boolean))H2++;for(let a=0;a<w;a++)for(let b=0;b<H2;b++)used.add((x+a)+','+(y+b));out.push([x,y,w,H2,rnd()]);}return out;})();
  const panelT=canvasTex(1024,1024,g=>{for(const[x,y,w,h,t]of boards){const v=Math.round(104+t*26);g.fillStyle=`rgb(${v},${v+1},${v+4})`;g.fillRect(x*64,y*64,w*64,h*64);g.fillStyle='#ffffff18';g.fillRect(x*64+3,y*64+3,w*64-6,2);g.strokeStyle='#3d4045';g.lineWidth=4;g.strokeRect(x*64,y*64,w*64,h*64);}
    for(let i=0;i<14000;i++){g.fillStyle=i&1?'#00000014':'#ffffff10';g.fillRect(Math.random()*1024,Math.random()*1024,3,3);}});
  const tileT=canvasTex(256,256,g=>{g.fillStyle='#5d6066';g.fillRect(0,0,256,256);g.strokeStyle='#2c2e32';g.lineWidth=5;for(let k=0;k<4;k++)for(let j=0;j<4;j++){g.strokeRect(k*64,j*64,64,64);}g.fillStyle='#17181a';g.fillRect(66,130,60,28);g.fillRect(130,130,60,28);});
  /* materials */
  const M={
    fabric:new T.MeshStandardMaterial({vertexColors:true,roughness:.82,bumpMap:weave,bumpScale:.9}),
    dark:new T.MeshStandardMaterial({color:'#191a1e',roughness:.6}),
    carpet:new T.MeshStandardMaterial({map:carpet,roughness:1}),
    panel:new T.MeshStandardMaterial({map:panelT,roughness:.9}),
    low:new T.MeshStandardMaterial({color:'#2c2f34',roughness:.85}),
    tile:new T.MeshStandardMaterial({map:tileT,roughness:.95}),
    metal:new T.MeshStandardMaterial({color:'#8d9198',roughness:.35,metalness:.8}),
    strip:new T.MeshBasicMaterial({color:'#fff',toneMapped:false}),
    step:new T.MeshBasicMaterial({color:'#ffe9c4',toneMapped:false}),
  }; glows(M.fabric);
  const uvBy=(g,fn)=>{const p=g.attributes.position,u=g.attributes.uv;for(let i=0;i<p.count;i++)u.setXY(i,...fn(p.getX(i),p.getY(i),p.getZ(i)));return g;};
  const lay=g=>uvBy(g,(x,y,z)=>[x/1.6,(z+y)/1.6]);

  /* the tip-up seat: a fixed back, and a cushion that unfolds when you sit in it */
  const tilt=.16, ao=(x,y)=>.36+.64*Math.min(1,Math.max(0,(y-.1)/.6));
  const backGeo=merge([ at(pillow(.55,.47,.11,.045,.03,2),0,.72,.25,tilt), at(pillow(.57,.30,.14,.05,.03,2),0,1.075,.295,tilt), at(pillow(.12,.27,.12,.045,.01,2),-.245,1.07,.265,tilt), at(pillow(.12,.27,.12,.045,.01,2),.245,1.07,.265,tilt), at(pillow(.59,.98,.06,.028,.005,2),0,.75,.335,tilt) ],ao).scale(.86,1,1);
  const cushGeo=merge([at(pillow(.57,.20,.52,.09,.035,1,8,5,5),0,0,-.25)],()=>.92).scale(.86,1,1);
  const chairs=seats, painted=(geo,m)=>{geo.setAttribute('aGlow',new T.InstancedBufferAttribute(new Float32Array(count),1));const k=inst(geo,m,count);chairs.forEach((p,j)=>k.setColorAt(j,new T.Color('#222')));return k;};
  const back=place(painted(backGeo,M.fabric),chairs), cush=painted(cushGeo,M.fabric);
  const fold=(p,open)=>{const m=new T.Matrix4().makeRotationX(open?.05:1.42);m.setPosition(p.x,p.y+(open?.46:.12),p.z+(open?.20:.075));cush.setMatrixAt(p.i,m);};
  chairs.forEach(p=>{fold(p,false);p.paint=[[back,p.i],[cush,p.i]];});
  let openSeat=-1; const sit=i=>{if(openSeat>=0)fold(seats[openSeat],false);openSeat=i;if(i>=0)fold(seats[i],true);cush.instanceMatrix.needsUpdate=true;};
  const armAt=x=>[at(pillow(.085,.05,.46,.02,.004,1),x,.635,.02),box(.05,.34,.30,x,.46,.13),box(.045,.46,.05,x,.23,.17),box(.075,.02,.24,x,.01,.13)];
  const cupAt=x=>at(new T.CylinderGeometry(.045,.036,.085,12),x,.615,-.22);
  place(inst(merge([...armAt(-P/2),cupAt(-P/2)]),M.dark,count),chairs);
  const button=x=>at(new T.SphereGeometry(.014,8,6),x,.745,.158);
  place(inst(merge([button(-.095),button(.095)]),new T.MeshStandardMaterial({color:'#0b0c0e',roughness:1}),count,false),chairs);
  const lasts=chairs.filter(p=>p.last), firsts=chairs.filter(p=>p.first);
  place(inst(merge([...armAt(P/2),cupAt(P/2),box(.05,.60,.48,P/2+.03,.32,.05)]),M.dark,lasts.length),lasts); place(inst(box(.05,.60,.48,-P/2-.03,.32,.05),M.dark,firsts.length),firsts);
  place(inst(box(.012,.035,.05,P/2+.062,.40,-.06),M.step,lasts.length,false),lasts); place(inst(box(.012,.035,.05,-P/2-.062,.40,-.06),M.step,firsts.length,false),firsts);
  // yellow IMAX and the seat number on every headrest, from one sheet of 40 labels
  const tagT=canvasTex(2048,400,g=>{g.textBaseline='middle';g.font='600 40px "Barlow Condensed",Arial Narrow,sans-serif';for(let k=0;k<40;k++){const c=document.createElement('canvas');c.width=150;c.height=40;word(c.getContext('2d'),0,2,150,34,'#f4e21c');const x=k%8*256,y=Math.floor(k/8)*80;g.drawImage(c,x+14,y+20);g.fillStyle='#f4e9a0';g.fillText(k+1,x+192,y+42);}});
  const tagM=new T.MeshBasicMaterial({map:tagT,transparent:true,depthWrite:false,toneMapped:false});
  add(merge(seats.map(p=>{const g=new T.PlaneGeometry(.27,.084),u=g.attributes.uv,c=p.s%8,w=Math.floor(p.s/8);for(let i=0;i<4;i++)u.setXY(i,(c+u.getX(i))/8,1-(w+1-u.getY(i))/5);g.rotateY(Math.PI);g.rotateX(tilt);g.translate(p.x-.03,p.y+1.135,p.z+.194);return g;})),tagM,false).renderOrder=2;

  /* floor, terraces, and stairs down both sides with a small lamp in every riser */
  const steps=[lay(box(H.w,.2,H.len,0,-.1,H.len/2))],lamps=[],pools=[]; const C=12.5*P, inner=C+H.aisle, sw=H.aisle-.12, sx=C+.09+sw/2, zSide=H.plan[H.sideFrom].z-.60;
  const poolT=canvasTex(64,64,g=>{const r=g.createRadialGradient(32,0,0,32,0,60);r.addColorStop(0,'#fff0d8');r.addColorStop(.35,'#6b6152');r.addColorStop(1,'#000');g.fillStyle=r;g.fillRect(0,0,64,64);});
  H.plan.forEach((row,r)=>{ if(!r)return; const y=r*H.rise,f=row.z-.60,d=H.len-f,last=r===H.plan.length-1;
    steps.push(lay(box(inner*2,H.rise,d,0,y-H.rise/2,f+d/2)));
    const zs=Math.max(f,zSide); for(const s of[-1,1]){ steps.push(lay(box(half-inner,H.rise,H.len-zs,s*(half+inner)/2,y-H.rise/2,(zs+H.len)/2))); if(last)continue;
      [[1/3,.72],[2/3,.36]].forEach(([k,o])=>steps.push(lay(box(sw,H.rise/3,.36,s*sx,y-H.rise*(1-k)-H.rise/6,f-o+.18))));
      [[1/3,.72],[2/3,.36],[1,0]].forEach(([k,o])=>{const yy=y-H.rise*(1-k),z=f-o;lamps.push(box(.05,.06,.01,s*(sx+.12),yy-.07,z-.006));const g=new T.PlaneGeometry(.62,.32);g.rotateX(-Math.PI/2);g.rotateY(Math.PI);g.translate(s*(sx+.12),yy-H.rise/3+.006,z-.165);pools.push(g);});
      const t=canvasTex(96,96,g=>{g.fillStyle='#fff';g.font='700 78px "Barlow Condensed",Arial Narrow,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(r+1,48,52);}); const k=add(new T.PlaneGeometry(.28,.28),new T.MeshBasicMaterial({map:t,transparent:true,depthWrite:false,opacity:.75}),false);k.rotation.set(-Math.PI/2,0,Math.PI);k.position.set(s*(C+.3),y+.012,row.z-.2); } });
  add(merge(steps),M.carpet); add(merge(lamps),M.step,false);
  const poolM=new T.MeshBasicMaterial({map:poolT,blending:T.AdditiveBlending,transparent:true,depthWrite:false}); add(merge(pools),poolM,false);

  /* light lines: a thin bright tube plus a soft wash on the wall behind it */
  const tubes=[],halos=[]; const haloT=canvasTex(8,128,g=>{const d=g.createLinearGradient(0,0,0,128);d.addColorStop(0,'#000');d.addColorStop(.3,'#0c0d0f');d.addColorStop(.5,'#8d929c');d.addColorStop(.7,'#0c0d0f');d.addColorStop(1,'#000');g.fillStyle=d;g.fillRect(0,0,8,128);});
  function line(a,b,n){ const d=b.clone().sub(a),L=d.length(),X=d.normalize(),Z=n,Y=Z.clone().cross(X),m=new T.Matrix4().makeBasis(X,Y,Z),mid=a.clone().add(b).multiplyScalar(.5);
    tubes.push(new T.BoxGeometry(L+.09,.09,.05).applyMatrix4(m).translate(mid.x+n.x*.03,mid.y+n.y*.03,mid.z+n.z*.03)); halos.push(new T.PlaneGeometry(L,2.6).applyMatrix4(m).translate(mid.x+n.x*.02,mid.y+n.y*.02,mid.z+n.z*.02)); }
  // Heights measured from the photos. zk is where both lines turn upwards, level with the front row.
  const zk=H.firstRow-.3, zb=H.len, lowY=z=>2.65+(z-zk)*.325, topLine=z=>3.25+(z-zk)*.352, roof=z=>H.h-2.1*z/zb;
  for(const s of[-1,1]){ const n=V(-s,0,0),x=s*half; const wall=(pts,m,off=0)=>{const g=new T.ShapeGeometry(new T.Shape(pts.map(q=>new T.Vector2(...q))));uvBy(g,(a,b)=>[a/8.5,b/8.5]);const k=add(g,m.clone());k.material.side=2;k.matrixAutoUpdate=false;k.matrix.makeBasis(V(0,0,1),V(0,1,0),V(-1,0,0)).setPosition(x-s*off,0,0);k.userData.m=m;return k;};
    const e=lowY(zb-.8), front=3.1;
    wall([[0,0],[zb,0],[zb,7.3],[zb-.8,e],[zk,2.65],[.9,front],[0,front]],M.low); wall([[0,front],[.9,front],[zk,2.65],[zb-.8,e],[zb,7.3],[zb,roof(zb)],[0,roof(0)]],M.panel);
    wall([[zk,2.62],[zk+9.2,lowY(zk+9.2)-.03],[zk+9.2,2.4],[zk+6,1.7]],M.panel,.01);
    // lower line: up from the floor by the screen, over the exit, then climbing with the seats to the back wall
    line(V(x,0,.9),V(x,front,.9),n); line(V(x,front,.9),V(x,2.65,zk),n); line(V(x,2.65,zk),V(x,e,zb-.8),n); line(V(x,e,zb-.8),V(x,7.3,zb),n);
    // the frame round the sign, joined across the ceiling at the back
    const z2=zk+12.3; line(V(x,roof(zk-2.4),zk-2.4),V(x,3.25,zk),n); line(V(x,3.25,zk),V(x,topLine(z2),z2),n); line(V(x,topLine(z2),z2),V(x,roof(z2-.6),z2-.6),n);
    if(s===1)line(V(-half,roof(z2-.6)-.02,z2-.6),V(half,roof(z2-.6)-.02,z2-.6),V(0,-1,0)); }
  /* exit door with its green sign, on the audience's right near the screen */
  add(box(.06,2.15,1.5,half-.03,1.075,3.5),new T.MeshStandardMaterial({color:'#060607',roughness:.7})); add(box(.05,.16,.46,half-.04,2.42,3.5),new T.MeshBasicMaterial({color:'#36f08a'}),false);
  /* back wall, projection window in the middle */
  { const e=7.3,t=roof(zb),g=new T.PlaneGeometry(H.w,t-e);uvBy(g,(a,b)=>[a/8.5,b/8.5]);const k=add(g,M.panel);k.rotation.y=Math.PI;k.position.set(0,(t+e)/2,zb);const q=add(new T.PlaneGeometry(H.w,e),M.low);q.rotation.y=Math.PI;q.position.set(0,e/2,zb);line(V(-half,e,zb),V(half,e,zb),V(0,0,-1));
    add(merge([box(2.3,1.3,.12,0,9.3,zb-.05)]),M.dark);add(box(1.9,.72,.04,0,9.18,zb-.12),new T.MeshBasicMaterial({color:'#3b4046'}),false);add(box(.34,.5,.05,-.62,9.2,zb-.13),new T.MeshBasicMaterial({color:'#8b929b'}),false);add(box(.7,.34,.05,.1,9.1,zb-.13),new T.MeshBasicMaterial({color:'#0c0d0f'}),false); }
  add(merge(tubes),M.strip,false); const haloM=new T.MeshBasicMaterial({map:haloT,blending:T.AdditiveBlending,transparent:true,depthWrite:false}); add(merge(halos),haloM,false);
  /* sloping parapets outside both stairs, ending where the side seats begin */
  const capM=new T.MeshStandardMaterial({color:'#e8eaee',roughness:.4,emissive:'#ffffff',emissiveIntensity:.3});
  for(const s of[-1,1]){ const x=s*(inner+.09),z0=H.firstRow-.4,z1=zSide,a=1.5,b=4.28,g=new T.ExtrudeGeometry(new T.Shape([[z0,0],[z1,0],[z1,b],[z0,a]].map(q=>new T.Vector2(...q))),{depth:.16,bevelEnabled:false}),k=add(g,M.low);k.matrixAutoUpdate=false;k.matrix.makeBasis(V(0,0,1),V(0,1,0),V(-1,0,0)).setPosition(x+.08,0,0);k.castShadow=true;
    const p=V(x,a+.03,z0),q=V(x,b+.03,z1),c=new T.BoxGeometry(.15,.045,p.distanceTo(q)).applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0,0,1),q.clone().sub(p).normalize()));c.translate(x,(p.y+q.y)/2,(p.z+q.z)/2);add(c,capM,false);
    add(box(half-inner,.05,.12,s*(half+inner)/2,b+.01,z1+.02),capM,false); add(box(half-inner,b-H.rise*H.sideFrom,.1,s*(half+inner)/2,(b+H.rise*H.sideFrom)/2,z1+.03),M.low); }
  /* tiled ceiling, falling gently towards the back, with rows of bright downlights and speakers */
  const slope=Math.atan(2.1/zb), under=(g,x,z,d)=>{g.rotateX(Math.PI/2+slope);g.translate(x,roof(z)-d,z);return g;};
  { const g=new T.PlaneGeometry(H.w,zb/Math.cos(slope));uvBy(g,(a,b)=>[a/4.8,b/4.8]);under(g,0,zb/2,0);add(g,M.tile); }
  const spot=[],glare=[];for(const x of[-9.5,-7,-3.3,.4,4.2,7.9])for(let j=0;j<6;j++){const z=zb-1.6-j*3.1;spot.push(under(new T.CircleGeometry(.17,18),x,z,.03));glare.push(under(new T.PlaneGeometry(2.2,2.2),x,z,.04));}
  add(merge(spot),M.strip,false); const glareT=canvasTex(128,128,g=>{const r=g.createRadialGradient(64,64,4,64,64,64);r.addColorStop(0,'#cfd6e2');r.addColorStop(.25,'#4a4e56');r.addColorStop(1,'#000');g.fillStyle=r;g.fillRect(0,0,128,128);}),glareM=new T.MeshBasicMaterial({map:glareT,blending:T.AdditiveBlending,transparent:true,depthWrite:false}); add(merge(glare),glareM,false);
  for(const s of[-1,1])for(const[x,z,y]of[[half-1.0,zb-1.2,2.0],[5.8,zb-3.6,.9],[half-.7,12.2,1.2]]){const g=box(.75,1.0,.6,0,0,0);g.rotateX(-.35);g.rotateY(s*(x>8?.6:.25));g.translate(s*x,roof(z)-y,z);add(g,M.dark);}

  /* a Pepsi IMAX sign on each side wall: grey letters with a blue neon edge, climbing with the light line */
  const signT=canvasTex(1400,640,g=>{ const c=document.createElement('canvas');c.width=1400;c.height=640;const q=c.getContext('2d');q.save();q.transform(1,0,-.12,1,90,0);q.fillStyle='#fff';q.font='800 168px Arial,Helvetica,sans-serif';q.textBaseline='alphabetic';q.fillText('PEPSI',70,205);q.fillRect(70+q.measureText('PEPSI').width+22,186,150,22);q.restore();word(q,70,285,1260,300,'#fff');
    const tint=(col)=>{const t=document.createElement('canvas');t.width=1400;t.height=640;const u=t.getContext('2d');u.drawImage(c,0,0);u.globalCompositeOperation='source-in';u.fillStyle=col;u.fillRect(0,0,1400,640);return t;};
    const blue=tint('#2230ff'),face=tint('#777b82');g.shadowColor='#2a36ff';g.shadowBlur=46;g.drawImage(blue,0,0);g.shadowBlur=18;for(let a=0;a<12;a++)g.drawImage(blue,Math.cos(a*Math.PI/6)*10,Math.sin(a*Math.PI/6)*10);g.shadowBlur=0;g.drawImage(face,0,0); });
  const neon=[]; const signM=new T.MeshBasicMaterial({map:signT,transparent:true,depthWrite:false,toneMapped:false});
  { const a=Math.atan(.34),c=Math.cos(a),n=Math.sin(a),z=zk+6.9,y=topLine(z)+2.05; for(const s of[-1,1]){ const k=add(new T.PlaneGeometry(7.5,3.43),signM,false);k.matrixAutoUpdate=false;
      k.matrix.makeBasis(V(0,s*n,s*c),V(0,c,-n),V(-s,0,0)).setPosition(s*(half-.12),y,z);k.renderOrder=3;
      const l=new T.PointLight('#2a3cff',0,0,1.4);l.position.set(s*(half-1.5),y-.4,z);scene.add(l);neon.push(l); } }

  const walls=[M.carpet,M.panel,M.low,M.tile,M.metal,M.dark]; scene.traverse(o=>{if(o.userData.m)walls.push(o.material);});
  return { base:{chair:new T.Color('#34363d')}, hemiC:['#f6f6f2','#94958f'], keyC:'#ffffff', hemi:2.5, key:2.0, wash:'vec3(.66,.68,.72)', sit, light(h){
    M.fabric.envMapIntensity=.05+h*.5;for(const m of walls)m.envMapIntensity=.04+h*.3; M.strip.color.setScalar(.03+Math.min(1,h*1.25)*.97);haloM.color.setScalar(.02+h*.75);glareM.color.setScalar(h*.9);
    M.step.color.set('#ffe9c4').multiplyScalar(.45+Math.min(.55,h*.6));poolM.color.setScalar(.35+h*.4);signM.color.setScalar(.10+Math.min(1,h*1.2)*.9);for(const l of neon)l.intensity=.1+h*1.3;capM.emissiveIntensity=.01+h*.12;tagM.color.setScalar(.16+Math.min(1,h)*.84);
  } };
};
