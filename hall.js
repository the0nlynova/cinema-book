// The 3D hall: geometry, materials, lights, seats and camera moves. No booking rules live here.
// The seat plan and room size come from plan.js.
const STYLES={}; // each hall's look: hall-grey.js, hall-blue.js
function createHall(host){
  const canvas=document.createElement('canvas'); host.appendChild(canvas);
  const T = THREE, V = (x,y,z)=>new T.Vector3(x,y,z), H = HALL, seats = SEATS, count = seats.length;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const gl = new T.WebGLRenderer({ canvas, antialias:true, powerPreference:'high-performance' });
  gl.toneMapping = T.ACESFilmicToneMapping; gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFSoftShadowMap; gl.shadowMap.autoUpdate = false;
  let ratio = Math.min(devicePixelRatio||1, 1.75);
  const scene = new T.Scene(); scene.background = new T.Color('#050304');
  const cam = new T.PerspectiveCamera(50,1,.06,80); cam.rotation.order = 'YXZ';

  /* textures drawn in code */
  const fine = !matchMedia('(pointer: coarse)').matches;
  const canvasTex = (w,h,fn,srgb=true)=>{ const c=document.createElement('canvas'); c.width=w;c.height=h; fn(c.getContext('2d'),w,h); const t=new T.CanvasTexture(c); if(srgb)t.colorSpace=T.SRGBColorSpace; t.wrapS=t.wrapT=T.RepeatWrapping; t.anisotropy=4; return t; };
  const noiseTex = (size,fn)=>canvasTex(size,size,(g)=>{ const d=g.createImageData(size,size); for(let y=0;y<size;y++)for(let x=0;x<size;x++){const v=fn(x,y),i=(y*size+x)*4;d.data[i]=d.data[i+1]=d.data[i+2]=v;d.data[i+3]=255;} g.putImageData(d,0,0); },false);
  const lat=(()=>{const a=Array.from({length:4096},()=>Math.random());return(x,y,p)=>a[(((y%p)+p)%p)*61+(((x%p)+p)%p)&4095];})();
  const vn=(x,y,p)=>{const X=Math.floor(x),Y=Math.floor(y),f=x-X,g=y-Y,s=f*f*(3-2*f),t=g*g*(3-2*g);return (lat(X,Y,p)*(1-s)+lat(X+1,Y,p)*s)*(1-t)+(lat(X,Y+1,p)*(1-s)+lat(X+1,Y+1,p)*s)*t;};
  /* a small room of light bars, for leather and chrome reflections */
  { const env=new T.Scene(); env.background=new T.Color(H.envBase);
    const bar=(x,y,z,w,h,c,k)=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(k),side:2}));m.position.set(x,y,z);m.lookAt(0,0,0);env.add(m);};
    H.env.forEach(b=>bar(...b));
    const p=new T.PMREMGenerator(gl); scene.environment=p.fromScene(env,.03).texture; p.dispose(); }

  /* geometry helpers */
  function pillow(w,h,d,r,puff,axis,sx=fine?10:7,sy=fine?7:5,sz=fine?4:2){ // rounded box, swollen along one axis like stuffed leather
    const g=new T.BoxGeometry(w,h,d,sx,sy,sz),p=g.attributes.position,a=[w/2,h/2,d/2],v=[0,0,0],q=[0,0,0];
    for(let i=0;i<p.count;i++){ v[0]=p.getX(i);v[1]=p.getY(i);v[2]=p.getZ(i);
      const u=v.map((c,k)=>c/a[k]); let L=0; for(let k=0;k<3;k++){const e=a[k]-r;q[k]=Math.max(-e,Math.min(e,v[k]));L+=(v[k]-q[k])**2;} L=Math.sqrt(L)||1;
      for(let k=0;k<3;k++)v[k]=q[k]+(v[k]-q[k])/L*Math.min(L,r);
      let f=1;for(let k=0;k<3;k++)if(k!==axis)f*=1-u[k]*u[k]*.96; v[axis]+=Math.sign(u[axis])*Math.abs(u[axis])*puff*Math.pow(Math.max(f,0),.55);
      p.setXYZ(i,...v);} g.computeVertexNormals(); return weld(g); }
  function weld(g){ // average normals of coincident vertices so box edges look soft
    const p=g.attributes.position,n=g.attributes.normal,m=new Map();
    for(let i=0;i<p.count;i++){const k=[p.getX(i),p.getY(i),p.getZ(i)].map(x=>Math.round(x*2e3)).join();(m.get(k)||m.set(k,[]).get(k)).push(i);}
    for(const l of m.values()){let x=0,y=0,z=0;for(const i of l){x+=n.getX(i);y+=n.getY(i);z+=n.getZ(i);}const s=Math.hypot(x,y,z)||1;for(const i of l)n.setXYZ(i,x/s,y/s,z/s);} return g; }
  const at=(g,x,y,z,rx=0)=>{if(rx)g.rotateX(rx);g.translate(x,y,z);return g;};
  function merge(list,ao){ const P=[],N=[],U=[],C=[],I=[];let o=0;
    for(const g of list){const p=g.attributes.position,n=g.attributes.normal,u=g.attributes.uv;for(let i=0;i<p.count;i++){P.push(p.getX(i),p.getY(i),p.getZ(i));N.push(n.getX(i),n.getY(i),n.getZ(i));U.push(u.getX(i),u.getY(i));if(ao){const c=ao(p.getX(i),p.getY(i),p.getZ(i));C.push(c,c,c);}}
      for(const i of g.index.array)I.push(i+o);o+=p.count;}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));if(ao)g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.setIndex(I);return g; }
  const box=(w,h,d,x,y,z)=>at(new T.BoxGeometry(w,h,d),x,y,z);

  // Each seat can glow by its own amount (free seats read as gold even with the lights down).
  const glows = m=>{ m.onBeforeCompile = s=>{
    s.vertexShader = 'attribute float aGlow;varying float vGlow;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvGlow=aGlow;');
    s.fragmentShader = 'varying float vGlow;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=diffuseColor.rgb*vGlow;');
  }; };
  const word=(g,x,y,w,h,c)=>{ // the four letters as simple slabs, w x h, top left at x,y
    g.save();g.translate(x,y);g.scale(w/100,h/22);g.fillStyle=c;const P=l=>{g.beginPath();l.forEach(q=>g.lineTo(...q));g.closePath();g.fill();};
    P([[0,0],[7,0],[7,22],[0,22]]);P([[10,22],[10,0],[19,0],[26,12],[33,0],[42,0],[42,22],[35,22],[35,9],[28,21],[24,21],[17,9],[17,22]]);
    P([[44,22],[54,0],[62,0],[72,22],[64,22],[62.4,18],[53.6,18],[52,22]]);g.save();g.globalCompositeOperation='destination-out';P([[55.4,13.6],[60.6,13.6],[58,7]]);g.restore();
    P([[71,0],[80,0],[86,7],[92,0],[100,0],[90.5,11],[100,22],[91,22],[85.5,15],[80,22],[71,22],[81,11]]);g.restore(); };
  const add=(g,m,rec=true)=>{const k=new T.Mesh(g,m);k.receiveShadow=rec;scene.add(k);return k;};
  const inst=(g,m,n,sh=true)=>{const k=new T.InstancedMesh(g,m,n);k.castShadow=sh;k.receiveShadow=true;k.frustumCulled=false;scene.add(k);return k;};
  const m4=new T.Matrix4(), tone=[];
  const place=(k,l)=>{l.forEach((p,j)=>k.setMatrixAt(j,m4.makeTranslation(p.x,p.y,p.z)));return k;};

  /* everything that makes this hall look like itself */
  const style=STYLES[H.style]({T,V,H,seats,count,scene,canvasTex,noiseTex,vn,fine,pillow,weld,at,merge,box,add,inst,m4,place,word,glows});
  const hit=new T.InstancedMesh(new T.BoxGeometry(1,1,1).translate(0,.5,0),new T.MeshBasicMaterial(),count);
  seats.forEach(p=>{const L=p.type==='lounger';hit.setMatrixAt(p.i,m4.makeScale(L?.95:.7,L?1.05:1.25,L?1.9:.8).setPosition(p.x,p.y,p.z-(L?.15:0)));tone.push(.85+Math.random()*.3);});
  hit.updateMatrixWorld(); hit.computeBoundingSphere();


  /* front wall is one-sided, so the overview camera can stand behind it on tall phones */
  const front=add(new T.PlaneGeometry(H.w,H.h),new T.MeshStandardMaterial({color:'#08090d',roughness:.9,envMapIntensity:.1}));front.position.set(0,H.h/2,0);
  const rt=new T.WebGLRenderTarget(1280,701,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,depthBuffer:false}); rt.texture.anisotropy=8;
  const titleTex=canvasTex(1024,560,()=>{}); 
  const setTitle=s=>{const c=titleTex.image,g=c.getContext('2d');g.clearRect(0,0,1024,560);g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle';g.font='600 82px "Barlow Condensed",Arial Narrow,sans-serif';if('letterSpacing' in g)g.letterSpacing='6px';const i=s.indexOf(': '),l=i>0?[s.slice(0,i),s.slice(i+2)]:[s];l.forEach((x,k)=>{let z=l.length>1&&!k?58:84;do{g.font=`600 ${z}px "Barlow Condensed",Arial Narrow,sans-serif`;z-=4;}while(z>20&&g.measureText(x).width>900);g.fillText(x,512,280+(l.length>1?(k?34:-46):0));});titleTex.needsUpdate=true;};
  const fu={uT:{value:0},uF:{value:0},uTitle:{value:titleTex},uVid:{value:null},uVidA:{value:0},uA:{value:new T.Color()},uB:{value:new T.Color()},uC:{value:new T.Color()}};
  const dress=f=>{fu.uF.value=LOOKS.indexOf(f.look);['uA','uB','uC'].forEach((u,k)=>fu[u].value.setStyle(f.colors[k],T.LinearSRGBColorSpace));};
  const fScene=new T.Scene(),fCam=new T.OrthographicCamera(-1,1,1,-1,0,1);
  fScene.add(new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:fu,vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:FILM_SHADER,depthTest:false})));
  const su={uMap:{value:rt.texture},uOn:{value:0},uHouse:{value:1}};
  const sg=new T.PlaneGeometry(H.scrW,H.scrH,48,1);{const p=sg.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,.2+.9*(p.getX(i)/(H.scrW/2))**2);}
  const screen=new T.Mesh(sg,new T.ShaderMaterial({uniforms:su,vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'uniform sampler2D uMap;uniform float uOn,uHouse;varying vec2 vUv;void main(){float a=.5+.5*cos(vUv.x*37.7);vec3 w='+style.wash+'*(.35+.5*vUv.y+.12*a*vUv.y)*uHouse*.62;vec3 c=texture2D(uMap,vUv).rgb*uOn;gl_FragColor=vec4(c+w*(1.-c*.6)*(1.-uOn*.55),1.);}'}));
  screen.position.y=H.scrY; scene.add(screen);

  /* lights */
  const hemi=new T.HemisphereLight(...style.hemiC,1);scene.add(hemi);
  const key=new T.DirectionalLight(style.keyC,1);key.position.set(-3,24,3);key.target.position.set(0,2,16);key.castShadow=true;key.shadow.mapSize.set(2048,2048);Object.assign(key.shadow.camera,{left:-13,right:13,top:14,bottom:-13,near:2,far:36});key.shadow.normalBias=.03;key.shadow.bias=-.0006;scene.add(key,key.target);
  const beam=new T.PointLight('#fff',0,0,1);beam.position.set(0,H.scrY,1.6);scene.add(beam);
  gl.shadowMap.needsUpdate=true;

  /* ---- camera ---- */
  const S={mode:'hall',seat:null,yaw:Math.PI,pitch:-.5,pos:V(0,8,-1),fov:50,zoom:1,vy:0,vp:0,px:0,py:0,ox:0,house:.8,houseTo:.8,on:1,onTo:1,film:null,t:0,fly:null};
  const near=(y,ref)=>{while(y-ref>Math.PI)y-=2*Math.PI;while(y-ref<-Math.PI)y+=2*Math.PI;return y;};
  const look=(p,q)=>{const d=q.clone().sub(p);return{yaw:Math.atan2(-d.x,-d.z),pitch:Math.atan2(d.y,Math.hypot(d.x,d.z))};};
  let asp=1;
  const hallView=()=>{const tall=Math.min(1,Math.max(0,(1.45-asp)/.95));const pos=V(S.ox+(H.viewX||0)*(1-tall),6.4+(H.viewUp||0)*(1-tall)+tall*8.6,-3.4-tall*18.5);return{pos,...look(pos,V(S.ox*.4,3.9-tall*.6,H.firstRow+7)),fov:60+tall*13};};
  const seatView=p=>{const pos=V(p.x,p.y+p.eye,p.z+(p.type==='lounger'?.2:-.02));return{pos,...look(pos,V(p.x*.15,H.scrY-.9,0)),fov:asp<.8?82:66};};
  const ss=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x);};
  function flyTo(to,via,sec,done){const a={pos:S.pos.clone(),yaw:S.yaw,pitch:S.pitch,fov:cam.fov};let M=null;if(via){M={pos:via.pos,...look(via.pos,via.at)};}
    if(M){ if(via.turn!==undefined){M.yaw=near(M.yaw,via.turn*Math.PI*.98);a.yaw=near(a.yaw,M.yaw);to.yaw=near(to.yaw,0);} else {M.yaw=near(M.yaw,a.yaw);to.yaw=near(to.yaw,M.yaw);} } else to.yaw=near(to.yaw,a.yaw);
    S.vy=S.vp=0;S.fly={a,M,to,t:0,sec:calm?.01:sec,done};}
  function stepFly(dt){const f=S.fly;f.t=Math.min(1,f.t+dt/f.sec);const e=ss(0,1,f.t),{a,M,to}=f;
    if(M){const u=1-e,c=M.pos.clone().multiplyScalar(2).addScaledVector(a.pos,-.5).addScaledVector(to.pos,-.5);S.pos.set(0,0,0).addScaledVector(a.pos,u*u).addScaledVector(c,2*u*e).addScaledVector(to.pos,e*e);
      const s1=ss(0,.5,f.t),s2=ss(.4,1,f.t);for(const k of['yaw','pitch']){const m=a[k]+(M[k]-a[k])*s1;S[k]=m+(to[k]-m)*s2;}}
    else{S.pos.lerpVectors(a.pos,to.pos,e);S.pos.y+=Math.sin(e*Math.PI)*.7;S.yaw=a.yaw+(to.yaw-a.yaw)*e;S.pitch=a.pitch+(to.pitch-a.pitch)*e;}
    S.fov=a.fov+(to.fov-a.fov)*e; if(f.t>=1){S.fly=null;f.done&&f.done();}}

  /* seat colours: 0 taken, 1 free, 2 chosen or yours */
  const BASE=style.base,GOLD=new T.Color('#f79a12'),IVORY=new T.Color('#fff6e6');
  const cur=new Float32Array(count*4),want=new Float32Array(count*4);let status=new Uint8Array(count),hover=-1,dirty=true;
  function retarget(){for(let i=0;i<count;i++){let c=BASE[seats[i].type],g=.012,k=tone[i],st=status[i];const quiet=S.mode==='seat'&&i!==S.seat; if(st===2){c=IVORY;k=1;g=quiet?.1:.6;}else if(st===1&&!quiet){c=GOLD;k=1;g=S.mode==='seat'?.35:.85;} if(i===hover&&st)g+=.6;
      want.set([c.r*k,c.g*k,c.b*k,g],i*4);}dirty=true;}
  function paint(dt){if(!dirty)return;let mv=0;const k=calm?1:1-Math.exp(-dt*7);for(let i=0;i<cur.length;i++){const d=want[i]-cur[i];mv=Math.max(mv,Math.abs(d));cur[i]+=d*k;}
    const used=new Set();for(let i=0;i<count;i++)for(const[m,k]of seats[i].paint){m.instanceColor.setXYZ(k,cur[i*4],cur[i*4+1],cur[i*4+2]);m.geometry.attributes.aGlow.setX(k,cur[i*4+3]);used.add(m);}
    for(const m of used){m.instanceColor.needsUpdate=true;m.geometry.attributes.aGlow.needsUpdate=true;}if(mv<.002)dirty=false;}

  const ray=new T.Raycaster(),ndc=new T.Vector2();
  function pick(x,y){ndc.set(x/canvas.clientWidth*2-1,1-y/canvas.clientHeight*2);ray.setFromCamera(ndc,cam);const h=ray.intersectObject(hit,false)[0];return h?h.instanceId:-1;}
  function project(i){const p=seats[i],v=V(p.x,p.y+1.3,p.z).project(cam);return{x:(v.x+1)/2*canvas.clientWidth,y:(1-v.y)/2*canvas.clientHeight,ok:v.z<1};}

  function resize(){const w=canvas.clientWidth||1,h=canvas.clientHeight||1;asp=w/h;gl.setPixelRatio(ratio);gl.setSize(w,h,false);cam.aspect=asp;if(!S.fly){const v=S.mode==='seat'?seatView(seats[S.seat]):hallView();S.fov=v.fov;if(S.mode==='hall'){S.pos.copy(v.pos);S.yaw=near(v.yaw,Math.PI);S.pitch=v.pitch;}}}
  const beamC=new T.Color();
  function draw(dt){
    S.t+=dt; const k=1-Math.exp(-dt*2.2);S.house+=(S.houseTo-S.house)*k;S.on+=(S.onTo-S.on)*k;
    if(S.fly)stepFly(dt);
    else if(S.mode==='seat'){S.yaw+=S.vy*dt;S.pitch=Math.max(-1.25,Math.min(1.1,S.pitch+S.vp*dt));const f=Math.exp(-dt*5);S.vy*=f;S.vp*=f;}
    else{const v=hallView();S.pos.copy(v.pos);S.yaw=near(v.yaw,Math.PI)-(calm?0:S.px*.035);S.pitch=v.pitch-(calm?0:S.py*.02);S.fov=v.fov;}
    cam.position.copy(S.pos);cam.rotation.y=S.yaw;cam.rotation.x=S.pitch;const fv=S.fov*(S.mode==='seat'?S.zoom:1);if(Math.abs(fv-cam.fov)>.001||cam.userData.a!==asp){cam.fov=fv;cam.userData.a=asp;cam.updateProjectionMatrix();}
    paint(dt);
    const h=S.house,L=S.light||[.8,.8,.9],fl=fu.uVidA.value?1:.82+.18*Math.sin(S.t*1.7)*Math.sin(S.t*.63);
    hemi.intensity=.04+h*style.hemi;key.intensity=.03+h*style.key;style.light(h,S.on);beam.color.copy(fu.uVidA.value?beamC.setRGB(.9,.9,1):beamC.setRGB(...L));beam.intensity=S.on*fl*(S.mode==='seat'?15:4);su.uOn.value=S.on;su.uHouse.value=h;
    fu.uT.value=S.t;if(S.on>.01){gl.setRenderTarget(rt);gl.render(fScene,fCam);gl.setRenderTarget(null);}
    gl.render(scene,cam);
  }
  /* loop, easing resolution down on slow devices */
  let last=0,slow=0,running=true;
  function loop(now){if(!running)return;requestAnimationFrame(loop);const raw=(now-last)/1000;last=now;if(raw>.034&&raw<.3)slow++;else slow=Math.max(0,slow-.5);if(slow>50&&ratio>.8){ratio=Math.max(.8,ratio*.8);slow=0;resize();}draw(Math.min(.05,raw||.016));api.onframe&&api.onframe();}
  function still(f,t,w=480,h=263){const r=new T.WebGLRenderTarget(w,h,{depthBuffer:false}),b=new Uint8Array(w*h*4),o=[fu.uT.value,fu.uVidA.value];fu.uT.value=t;dress(f);fu.uVidA.value=0;gl.setRenderTarget(r);gl.render(fScene,fCam);gl.readRenderTargetPixels(r,0,0,w,h,b);gl.setRenderTarget(null);r.dispose();[fu.uT.value,fu.uVidA.value]=o;S.film&&dress(S.film);
    const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d'),d=g.createImageData(w,h);for(let y=0;y<h;y++)d.data.set(b.subarray((h-1-y)*w*4,(h-y)*w*4),y*w*4);g.putImageData(d,0,0);return c.toDataURL('image/jpeg',.85);}

  const api={S,seats,pick,project,resize,draw,still,
    start(){running=true;last=performance.now();requestAnimationFrame(loop);}, stop(){running=false;},
    setStatus(a){status=a;retarget();}, setHover(i){if(i!==hover){hover=i;retarget();}},
    setFilm(f){S.film=f;S.t=0;dress(f);setTitle(f.title);const c=new T.Color().setStyle(f.colors[1],T.LinearSRGBColorSpace).lerp(new T.Color(1,1,1),.35),m=Math.max(c.r,c.g,c.b);S.light=[c.r/m,c.g/m,c.b/m];},
    // A web player can't follow a curve, so the screen is flat while one is laid over it. Returns its corners in page pixels, or null when out of view.
    flat(v){screen.scale.z=v?.001:1;screen.position.z=v?.2:0;},
    corners(){const w=canvas.clientWidth,h=canvas.clientHeight,o=[];cam.updateMatrixWorld();for(const[a,b]of[[-1,1],[1,1],[1,-1],[-1,-1]]){const v=V(a*H.scrW/2,H.scrY+b*H.scrH/2,.2).applyMatrix4(cam.matrixWorldInverse);if(v.z>-.1)return null;v.applyMatrix4(cam.projectionMatrix);o.push([(v.x+1)/2*w,(1-v.y)/2*h]);}return o;},
    setVideo(v){fu.uVid.value&&fu.uVid.value.dispose();fu.uVid.value=v?new T.VideoTexture(v):null;fu.uVidA.value=v?v.videoWidth/v.videoHeight:0;},
    lights(v){S.houseTo=v;},
    destroy(){running=false;gl.dispose();gl.forceContextLoss();canvas.remove();},
    sit(i,done){style.sit&&style.sit(i);const p=seats[i],hop=S.mode==='seat';S.mode='seat';S.seat=i;S.zoom=1;retarget();const to=seatView(p);S.onTo=hop?1:0;
      if(hop)flyTo(to,null,1.1,done);else flyTo(to,{pos:V(p.x*.86,p.y+2.5,p.z-3.6),at:V(p.x,p.y+.75,p.z),turn:p.x>0?-1:1},3.4,()=>{S.t=0;S.onTo=1;done&&done();});},
    leave(done){if(S.mode==='hall')return;const p=seats[S.seat];S.mode='hall';S.onTo=1;hover=-1;retarget();S.ox=0;style.sit&&style.sit(-1);flyTo(hallView(),{pos:V(p.x*.8,p.y+3,p.z-3.2),at:V(p.x,p.y+.6,p.z)},2.8,done);},
    // metres from a seat to the screen
    sight(i){return{dist:Math.hypot(seats[i].x,seats[i].z)};},
  };
  resize(); return api;
}
