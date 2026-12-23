// The films, and what the cinema screen draws for a film that has no video of its own: one fragment shader, original art only.
// yt is the official trailer on YouTube, checked against the uploader (Sony Pictures Entertainment or Marvel Entertainment).
const LOOKS=['orbit','salt','train','web','dust','hex'], LOOK_NAMES={orbit:'Ringed planet',salt:'Sunset at sea',train:'Night train',web:'Comic city and web',dust:'Eclipse turning to dust',hex:'Energy wave'};
const FILMS = [
  { id:'across', title:'Spider-Man: Across the Spider-Verse', kind:'Animation', mins:140, age:'PG', yt:'shW9i6k8cB0', look:'web', colors:['#1b1464','#f0245e','#28e0e6'], times:{pepsi:['12:20','17:50'],blue:['15:30']}, order:10 },
  { id:'into', title:'Spider-Man: Into the Spider-Verse', kind:'Animation', mins:117, age:'PG', yt:'tg52up16eq0', look:'web', colors:['#12071f','#d3122a','#ffd23c'], times:{pepsi:['10:00'],blue:['18:10']}, order:20 },
  { id:'nowayhome', title:'Spider-Man: No Way Home', kind:'Action', mins:148, age:'PG-13', yt:'JfVOs4VSpmA', look:'web', colors:['#0a1230','#8a1c1c','#ff9a3c'], times:{pepsi:['15:00'],blue:['20:30']}, order:30 },
  { id:'endgame', title:'Avengers: Endgame', kind:'Action', mins:181, age:'PG-13', yt:'TcMBFSGVi1c', look:'dust', colors:['#0d0a26','#6a35c9','#c9a8ff'], times:{pepsi:['20:30'],blue:[]}, order:40 },
  { id:'infinity', title:'Avengers: Infinity War', kind:'Action', mins:149, age:'PG-13', yt:'6ZfuNTqbHE8', look:'dust', colors:['#1a0d08','#c4541c','#ffcf7a'], times:{pepsi:['23:50'],blue:['23:15']}, order:50 },
  { id:'panther', title:'Black Panther', kind:'Action', mins:134, age:'PG-13', yt:'xjDjIWPwcPU', look:'hex', colors:['#07060f','#6d2bff','#b9a2ff'], times:{pepsi:[],blue:['10:00']}, order:60 },
  { id:'guardians3', title:'Guardians of the Galaxy Vol. 3', kind:'Science fiction', mins:150, age:'PG-13', yt:'u3V5KDHRQvk', look:'dust', colors:['#06202b','#e0457b','#ffd65c'], times:{pepsi:[],blue:['12:40']}, order:70 },
  // the three made-up films from the first version, kept but not showing
  { id:'orbit', title:'The Long Orbit', kind:'Science fiction', mins:128, age:'12+', look:'orbit', colors:['#0a0c20','#9ea8f2','#ffcc99'], times:{}, on:false, order:80 },
  { id:'salt', title:'Saltwater', kind:'Drama', mins:104, age:'6+', look:'salt', colors:['#331f5c','#ff9961','#ffc061'], times:{}, on:false, order:90 },
  { id:'train', title:'Night Express', kind:'Thriller', mins:117, age:'16+', look:'train', colors:['#0f3d57','#6bb8eb','#ffb85c'], times:{}, on:false, order:100 },
];
const FILM_SHADER = `
precision highp float;
uniform float uT; uniform int uF; uniform sampler2D uTitle; uniform sampler2D uVid; uniform float uVidA; uniform vec3 uA,uB,uC;
varying vec2 vUv;
const float A=1.826;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*n(p);p=p*2.03+17.;a*=.5;}return s;}
float box(vec2 p,vec2 b){vec2 d=abs(p)-b;return max(d.x,d.y);}

vec3 orbit(vec2 p,float t){
  float sh=mod(floor(t/10.),3.), k=fract(t/10.);
  vec2 c=sh<.5?vec2(.45-.12*k,-.05):sh<1.5?vec2(-.5+.1*k,-.62):vec2(.1,.15);
  float R=sh<.5?.30+.03*k:sh<1.5?.78+.04*k:.17+.02*k;
  vec2 q=(p-c)/R; vec3 col=vec3(.012,.016,.045);
  col+=vec3(.16,.07,.24)*pow(fbm(p*1.6+vec2(t*.008,3.)),2.5)*1.5+vec3(.02,.12,.2)*pow(fbm(p*2.3-4.),3.)*1.8;
  for(int i=0;i<3;i++){float s=28.+float(i)*26.;vec2 g=p*s+vec2(t*.05*float(i+1),0);vec2 id=floor(g);float r=h(id+float(i)*7.);
    if(r>.93)col+=vec3(.8,.88,1.)*smoothstep(.16,0.,length(fract(g)-.5))*(.5+.5*sin(t*2.+r*90.));}
  vec3 L=normalize(vec3(-.75,.42,.45)); float a=-.34,ca=cos(a),sa=sin(a);
  vec2 rq=vec2(ca*q.x-sa*q.y,(sa*q.x+ca*q.y)/.24); float rr=length(rq);
  float band=(.55+.45*n(vec2(rr*26.,1.)))*(.65+.35*n(vec2(rr*70.,5.)))*smoothstep(1.32,1.4,rr)*smoothstep(2.25,2.1,rr)*(1.-.8*smoothstep(.03,0.,abs(rr-1.83)));
  float shade=1.-.9*smoothstep(1.05,.8,length(q-dot(q,L.xy)*L.xy/dot(L.xy,L.xy)))*step(0.,-dot(q,L.xy));
  vec3 rc=mix(vec3(.95,.76,.56),vec3(.62,.66,.86),smoothstep(1.4,2.2,rr))*band*shade;
  if(rq.y>0.)col=mix(col,rc,band*.92);
  float d=length(q);
  if(d<1.){vec3 N=vec3(q,sqrt(1.-d*d));vec2 u=vec2(ca*N.x-sa*N.y,sa*N.x+ca*N.y);
    float b=fbm(vec2(u.x*1.2+t*.03,u.y*7.+fbm(u*4.+vec2(t*.02,0))*1.5));
    vec3 g=mix(vec3(.72,.36,.24),vec3(.98,.80,.58),smoothstep(.28,.68,b));g=mix(g,vec3(.38,.26,.42),smoothstep(.4,1.,abs(u.y)));
    float l=max(dot(N,L),0.);col=g*(l*1.25+.012)+vec3(.35,.5,1.)*pow(1.-N.z,3.)*l*1.3;}
  else col+=vec3(.3,.42,.95)*exp(-(d-1.)*13.)*max(dot(normalize(q),L.xy)+.25,0.)*.55;
  if(rq.y<=0.)col=mix(col,rc/max(shade,.05),band*.95);
  vec2 s=p-vec2(-1.15+2.*k,.24-.2*k); 
  float ship=min(box(s,vec2(.028,.0045)),min(box(s+vec2(.012,0.),vec2(.007,.016)),length(s-vec2(.026,0.))-.006));
  col=mix(col,vec3(.75,.8,.9)*(s.y>0.?1.:.35),smoothstep(.002,0.,ship));
  col+=vec3(.45,.75,1.)*exp(-abs(s.y)*320.)*step(s.x,-.028)*exp((s.x+.028)*7.);
  return col;}

vec3 salt(vec2 p,float t){
  float sh=mod(floor(t/11.),2.),k=fract(t/11.); p=sh<.5?p*(1.-.06*k):p*(.62+.05*k)+vec2(.18,-.02);
  float hz=-.08; vec2 sun=vec2(.28,.03); float d=length(p-sun);
  vec3 col;
  if(p.y>hz){float y=(p.y-hz)/.58;col=mix(vec3(1.,.62,.30),vec3(.86,.30,.34),smoothstep(0.,.4,y));col=mix(col,vec3(.20,.13,.36),smoothstep(.3,1.,y));
    float c=fbm(vec2(p.x*1.6+t*.012,p.y*7.)); float e=fbm(vec2(p.x*1.6+t*.012-.05,p.y*7.+.4));
    col=mix(col,mix(vec3(.42,.16,.32),vec3(1.,.66,.42),clamp((c-e)*3.+.45,0.,1.)),smoothstep(.45,.75,c)*.85*smoothstep(0.,.25,y));
    col+=vec3(1.,.75,.4)*(smoothstep(.078,.072,d)*1.+exp(-d*5.)*.5);
    float m=.05+.07*fbm(vec2(p.x*3.+4.,1.))*smoothstep(-.1,-.9,p.x); if(p.y<hz+m*smoothstep(-.15,-.6,p.x))col=vec3(.34,.14,.26);
  }else{float z=.09/(hz-p.y+.006);vec2 w=vec2(p.x*z*4.,z*5.-t*.35);
    float a=fbm(w+vec2(t*.2,0)),b=fbm(w*2.3-vec2(t*.15,t*.3));float g=a*.6+b*.4;
    col=mix(vec3(.62,.26,.30),vec3(.06,.07,.16),smoothstep(0.,.42,hz-p.y));
    col=mix(col,vec3(.95,.48,.32),smoothstep(.48,.62,g)*.55*smoothstep(.55,.0,hz-p.y));
    float path=exp(-abs(p.x-sun.x)*(9.-6.*min(1.,(hz-p.y)*2.)));col+=vec3(1.,.72,.38)*path*smoothstep(.44,.62,g)*1.3;}
  vec2 b=p-vec2(-.34+.012*t*.4-.05*k,hz+.006+sin(t*1.1)*.004); float r=sin(t*.9)*.05; b=mat2(cos(r),-sin(r),sin(r),cos(r))*b;
  float hull=max(max(abs(b.x)-.085-b.y*.7,b.y-.004),-b.y-.026);
  float mast=box(b-vec2(0.,.12),vec2(.0016,.13));
  float s1=max(max(-b.x+.006,b.y-.235+b.x*2.4),-b.y+.022),s2=max(max(b.x+.006,b.y-.2-b.x*2.7),-b.y+.03);
  col=mix(col,vec3(.98,.80,.66)*(.62+.38*smoothstep(0.,.08,b.x)),smoothstep(.002,0.,s1));col=mix(col,vec3(.72,.42,.42),smoothstep(.002,0.,s2));
  col=mix(col,vec3(.10,.05,.10),smoothstep(.002,0.,min(hull,mast)));
  return col;}

vec3 train(vec2 p,float t){
  float sh=mod(floor(t/12.),2.),k=fract(t/12.); if(sh>.5)p=p*.72+vec2(.1,-.09);
  vec3 col=mix(vec3(.06,.24,.34),vec3(.02,.04,.12),smoothstep(-.2,.5,p.y))+vec3(.35,.10,.22)*exp(-pow((p.y+.1)*5.,2.))*.6;
  vec2 mo=p-vec2(-.62,.28);float md=length(mo);col+=vec3(.7,.85,.9)*(smoothstep(.066,.062,md)*(.75+.25*n(mo*40.))+exp(-md*9.)*.3);
  for(int i=0;i<4;i++){float f=float(i),s=5.5-f*1.05,x=p.x*s+t*(.05+.11*f)+f*13.;float id=floor(x);float w=h(vec2(id,f)),top=.24-f*.085+w*.2*(1.-.12*f);
    float fx=fract(x);if(fx>.06*w&&p.y<top){vec3 b=mix(vec3(.05,.17,.25),vec3(.012,.03,.055),f/3.);vec2 g=vec2(fx*9.,p.y*(46.-f*5.));vec2 gi=floor(g),gf=fract(g);
      float on=step(.66,h(gi+id*3.1+f*9.));b+=on*step(.2,gf.x)*step(gf.x,.8)*step(.25,gf.y)*step(gf.y,.8)*mix(vec3(1.,.72,.36),vec3(.4,.9,1.),step(.75,h(gi+id)))*(.28+.13*f);
      if(w>.7&&p.y>top-.02)b+=vec3(1.,.2,.35)*.7;col=b;}}
  float by=-.235; if(p.y<by&&p.y>by-.03)col=vec3(.035,.05,.07)+vec3(.1,.2,.25)*smoothstep(by-.004,by,p.y);
  if(p.y<=by-.03){float a=fract(p.x*1.3+t*.45)-.5;float arch=length(vec2(a*1.5,max(p.y+.52,-.5)*2.));col=mix(vec3(.02,.03,.045),vec3(.03,.09,.13)+.05*fbm(p*8.),smoothstep(.45,.43,arch));}
  float tx=p.x-3.4+mod(t,12.)*.62;vec2 q=vec2(tx,p.y-by-.042);
  if(tx>-0.&&tx<3.6&&abs(q.y)<.042){float cr=fract(tx/.52)*.52;vec3 b=mix(vec3(.45,.06,.10),vec3(.85,.2,.2),smoothstep(-.01,.042,q.y));if(abs(q.y+.018)<.003)b=vec3(.95,.85,.7);
    float wn=box(vec2(fract(cr/.065)*.065-.0325,q.y-.008),vec2(.022,.014));if(wn<0.&&cr>.03&&cr<.49)b=vec3(1.,.86,.55)*1.1;if(cr<.008)b=vec3(.02);col=b;}
  col+=vec3(1.,.9,.6)*exp(-length(q*vec2(1.,2.)+vec2(.01,0.))*16.)*.9+vec3(1.,.8,.5)*.35*step(tx,0.)*exp(tx*3.)*exp(-abs(q.y)*24.);
  vec2 r=vec2(p.x*60.+p.y*9.,p.y*2.6+t*3.2);float dr=h(vec2(floor(r.x),floor(r.y+h(vec2(floor(r.x),2.))*5.)));col+=vec3(.5,.7,.8)*step(.93,dr)*.13*smoothstep(.5,.0,abs(fract(r.x)-.5));
  return col;}

float sky(vec2 p,float s,float o,float top){float x=p.x*s+o,id=floor(x),w=h(vec2(id,o));return step(p.y,top+w*.3)*step(.05,fract(x));}
vec3 web(vec2 p,float t){
  float sh=mod(floor(t/10.),2.),k=fract(t/10.);p*=1.-.08*k;if(sh>.5)p=-p*vec2(1.,1.)+vec2(.1,-.05);
  float gl=step(.86,h(vec2(floor(t*7.),3.)))*.02*step(.5,h(vec2(floor(p.y*14.),floor(t*7.))));p.x+=gl;
  float y=smoothstep(-.45,.5,p.y+.3*p.x);vec3 col=mix(uB,uA*.8,y);
  vec2 g=mat2(.84,.54,-.54,.84)*p*46.;float r=.62*(1.-y)*(.75+.4*n(p*3.+t*.2));col=mix(col,mix(uB,uC,.75),step(length(fract(g)-.5),r*.75));
  vec2 m=p-vec2(.36,.14);col=mix(col,mix(uC,vec3(1.),.35),step(length(m),.17));
  for(int i=0;i<3;i++){float f=float(i),s=5.-f*1.3,o=t*(.03+.05*f)+f*11.,top=-.14-f*.12;
    float a=sky(p,s,o,top),b=sky(p+vec2(.010,0.),s,o,top),c=sky(p-vec2(.010,0.),s,o,top);
    col=mix(col,uB*.8,b*(1.-a));col=mix(col,uC,c*(1.-a));vec3 d=mix(uA*.75,uA*.18,f*.5);
    vec2 q=vec2((p.x*s+o)*7.,p.y*(38.-f*8.));float on=step(.6,h(floor(q)+f*9.))*step(.25,fract(q.x))*step(.35,fract(q.y));d=mix(d,mix(uC,uB,step(.7,h(floor(q)))),on*(.35+.25*f));col=mix(col,d,a);}
  vec2 w=p-vec2(-.72,.4)-.02*vec2(sin(t*.5),cos(t*.4));float R=length(w),an=atan(w.y,w.x),sp=abs(sin(an*9.)),rr=log(R+.06)*4.2-sp*.28;
  float line=min(sp*R/9.,abs(fract(rr)-.5)*(R+.06)/4.2);col=mix(col,vec3(1.),smoothstep(.0042,.0016,line)*smoothstep(1.25,.35,R)*.92);
  return col*.8;}

vec3 dust(vec2 p,float t){
  float k=fract(t/14.);p*=1.-.1*k;vec2 c=p-vec2(-.12,.02);float d=length(c),an=atan(c.y,c.x);
  vec3 col=uA*(.25+.5*fbm(p*2.+4.))+uB*pow(fbm(p*1.8+vec2(t*.02,1.)),2.6)*1.5;
  for(int i=0;i<2;i++){vec2 g=p*(34.+float(i)*30.),id=floor(g);float r=h(id+float(i)*5.);if(r>.94)col+=smoothstep(.15,0.,length(fract(g)-.5))*(.5+.5*sin(t*2.+r*80.));}
  float ero=smoothstep(-.05,.36,c.x+.08*sin(t*.3)),nz=fbm(c*9.-vec2(t*.35,0.)),disc=step(d,.30)*step(ero*1.05,nz+.18);
  col+=uC*exp(-abs(d-.305)*16.)*(.6+.5*fbm(vec2(an*3.,d*6.-t*.3)))*1.2+uB*exp(-abs(d-.30)*4.5)*.8;
  col=mix(col,uA*.12+uB*.25*pow(d/.3,5.),disc);
  for(int i=0;i<5;i++){float f=float(i),s=16.+f*11.;vec2 g=(p-vec2(t*(.05+.03*f),.05*sin(p.x*5.+t*.6+f)))*s,id=floor(g);float r=h(id+f*17.);vec2 o=vec2(h(id+1.7),h(id+4.1))*.6+.2;
    float zone=smoothstep(-.1,.25,c.x)*smoothstep(.42+.25*c.x,.05,abs(c.y));if(r>1.-.42*zone)col+=mix(uC,uB,h(id+9.))*smoothstep(.22,.04,length(fract(g)-o))*(.5+.9*r);}
  return col;}

vec3 hex(vec2 p,float t){
  float k=fract(t/12.);p*=1.-.1*k;vec3 col=mix(uB*.55,uA*.6,smoothstep(-.25,.45,p.y));vec2 m=p-vec2(0.,.02);
  col+=uC*(smoothstep(.205,.2,length(m))*.55+exp(-length(m)*4.)*.45);
  vec2 s=vec2(1.,1.732),q=p*15.,a=mod(q,s)-s*.5,b=mod(q-s*.5,s)-s*.5,gv=dot(a,a)<dot(b,b)?a:b,id=q-gv;vec2 ag=abs(gv);float e=.5-max(dot(ag,normalize(s)),ag.x);
  float R=length(id)/15.,wv=fract(t*.16)*1.9,puls=exp(-pow((R-wv)*7.,2.))+.10+.35*step(.93,h(id+floor(t*1.5)));
  col+=uC*smoothstep(.06,.0,e)*puls*1.4+uB*puls*.5*h(id);
  for(int i=0;i<3;i++){float f=float(i),r=-.12-.12*f+.26*fbm(vec2(p.x*(1.6+f*.7)+f*9.+t*.01*(f+1.),f))-.08;if(p.y<r)col=mix(uB*.32,uA*.35,f*.5)+uC*.35*smoothstep(.012,0.,r-p.y)*(1.-.3*f);}
  return col;}

void main(){
  if(uVidA>0.){float a=uVidA/A;vec2 u=vUv-.5;if(a>1.)u.x/=a;else u.y*=a;gl_FragColor=vec4(texture2D(uVid,u+.5).rgb,1.);return;}
  vec2 p=(vUv-.5)*vec2(A,1.);vec3 c=uF==0?orbit(p,uT):uF==1?salt(p,uT):uF==2?train(p,uT):uF==3?web(p,uT):uF==4?dust(p,uT):hex(p,uT);
  c=1.-exp(-c*1.55);
  float len=uF==0?10.:uF==1?11.:uF==3?10.:uF==4?14.:12.,ct=fract(uT/len)*len;c*=smoothstep(0.,.5,ct)*smoothstep(len,len-.35,ct);
  float ti=smoothstep(1.,2.2,mod(uT,24.))*smoothstep(6.6,5.4,mod(uT,24.));c*=1.-.45*ti*exp(-dot(p*vec2(.8,2.4),p*vec2(.8,2.4)));c=mix(c,vec3(1.,.97,.9),texture2D(uTitle,vUv).a*ti);
  c+=(h(vUv*900.+fract(uT)*9.)-.5)*.035;c*=1.-.35*dot(vUv-.5,vUv-.5);
  gl_FragColor=vec4(c,1.);}
`;
