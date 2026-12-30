// 3D exercise demos. One WebGL renderer draws every view, then copies the frame into that view's canvas.
const LIFT3=3,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
const chairOf=(ex,F0)=>ex.box||[F0.f2[0]-2,F0.f2[1]-1];
const J=['h','s','e','w','p','k','f'];
const LIMBS=[['aF','e2','w2',1],['lF','k2','f2',0],['lN','k','f',0],['aN','e','w',1]];
const add=(a,b)=>[a[0]+b[0],a[1]+b[1]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],mul=(a,k)=>[a[0]*k,a[1]*k],len=a=>Math.hypot(a[0],a[1]);
const lerp=(a,b,u)=>[a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u],lerpN=(a,b,u)=>a+(b-a)*u;
const ang=v=>Math.atan2(v[1],v[0]),pol=(a,l)=>[Math.cos(a)*l,Math.sin(a)*l],cross=(a,b)=>a[0]*b[1]-a[1]*b[0];
const unit=v=>{const l=len(v)||1;return [v[0]/l,v[1]/l]};
function lerpAng(a,b,u){let d=b-a;while(d>Math.PI)d-=2*Math.PI;while(d<-Math.PI)d+=2*Math.PI;return a+d*u}
function roots(P,ex){
  if(ex.view!=='front')return {aN:P.s,aF:P.s,lN:P.p,lF:P.p};
  const v=unit(sub(P.s,P.p)),n=[v[1],-v[0]];
  return {aN:add(add(P.s,mul(n,15)),mul(v,-3)),aF:add(add(P.s,mul(n,-15)),mul(v,-3)),lN:add(P.p,mul(n,7)),lF:add(P.p,mul(n,-7))};
}
function parsePose(a,ex){const o={};J.forEach((j,i)=>o[j]=[a[i*2],a[i*2+1]]);
  const far=a.length>14;o.e2=far?[a[14],a[15]]:[...o.e];o.w2=far?[a[16],a[17]]:[...o.w];o.k2=far?[a[18],a[19]]:[...o.k];o.f2=far?[a[20],a[21]]:[...o.f];
  if(ex.view==='front'&&ex.spread!==false){o.e[0]+=14;o.w[0]+=14;o.e2[0]-=14;o.w2[0]-=14;o.k[0]+=4;o.f[0]+=4;o.k2[0]-=4;o.f2[0]-=4}
  o._r=roots(o,ex);return o;}
function solve(A,B,u,ex){
  const p=lerp(A.p,B.p,u),tA=sub(A.s,A.p),tB=sub(B.s,B.p);
  const s=add(p,pol(lerpAng(ang(tA),ang(tB),u),lerpN(len(tA),len(tB),u)));
  const hA=sub(A.h,A.s),hB=sub(B.h,B.s);
  const h=add(s,pol(lerpAng(ang(hA),ang(hB),u),lerpN(len(hA),len(hB),u)));
  const P={p,s,h};Object.assign(P,roots(P,ex));
  const RA=A._r,RB=B._r;
  for(const [r,m,e,isArm] of LIMBS){
    const root=P[r];
    // The Tyson loop has planted contacts and constant bone lengths across all four phases.
    const L1=ex.id==='tyson'?(isArm?29:55):lerpN(len(sub(A[m],RA[r])),len(sub(B[m],RB[r])),u);
    const L2=ex.id==='tyson'?(isArm?30:55):lerpN(len(sub(A[e],A[m])),len(sub(B[e],B[m])),u);
    if(len(sub(A[e],B[e]))<3){ // planted hand or foot: two-bone IK keeps it fixed
      const T=lerp(A[e],B[e],u);
      const cA=cross(sub(A[m],RA[r]),sub(A[e],RA[r])),cB=cross(sub(B[m],RB[r]),sub(B[e],RB[r]));
      const sg=Math.sign(Math.abs(cA)>=Math.abs(cB)?cA:cB)||-1;
      const D=sub(T,root),d=clamp(len(D),Math.abs(L1-L2)+.01,L1+L2-.01);
      const a=Math.acos(clamp((L1*L1+d*d-L2*L2)/(2*L1*d),-1,1));
      const mid=add(root,pol(ang(D)+(sg<0?a:-a),L1));
      P[m]=mid;P[e]=add(mid,pol(ang(sub(T,mid)),L2));
    }else{ // moving limb: rotate each joint
      const mid=add(root,pol(lerpAng(ang(sub(A[m],RA[r])),ang(sub(B[m],RB[r])),u),L1));
      P[m]=mid;P[e]=add(mid,pol(lerpAng(ang(sub(A[e],A[m])),ang(sub(B[e],B[m])),u),L2));
    }
  }
  return P;
}
const easeHold=(u,h)=>{u=clamp((u-h)/(1-2*h),0,1);return .5-.5*Math.cos(Math.PI*u)};

function make3D(){
  const T=THREE;
  const renderer=new T.WebGLRenderer({antialias:true});
  renderer.setPixelRatio(1);renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
  renderer.outputEncoding=T.sRGBEncoding;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
  const BG=0x16181b,scene=new T.Scene();scene.background=new T.Color(0x0b0d12);scene.fog=new T.Fog(0x0b0d12,3.5,10);
  const cam=new T.PerspectiveCamera(30,1,.05,60);
  scene.add(new T.HemisphereLight(0xdfe6ff,0x14151c,.30));
  const key=new T.DirectionalLight(0xffffff,1.75);key.position.set(2.2,4.4,3.4);key.castShadow=true;
  Object.assign(key.shadow.camera,{left:-2.6,right:2.6,top:2.8,bottom:-1.4,near:.5,far:12});key.shadow.mapSize.set(1024,1024);key.shadow.bias=-.0004;key.shadow.radius=6;
  scene.add(key);
  const rim=new T.DirectionalLight(0x5a5cff,2.4);rim.position.set(-3,2.4,-2.6);scene.add(rim);
  const rim2=new T.DirectionalLight(0x7a70ff,1.3);rim2.position.set(3.2,1.4,-3);scene.add(rim2);
  const floor=new T.Mesh(new T.PlaneGeometry(40,40),new T.MeshLambertMaterial({color:0x020202}));floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;scene.add(floor);
  const pc=document.createElement('canvas');pc.width=pc.height=256;const pg=pc.getContext('2d'),gr=pg.createRadialGradient(128,128,0,128,128,128);
  gr.addColorStop(0,'rgba(255,255,255,.2)');gr.addColorStop(1,'rgba(255,255,255,0)');pg.fillStyle=gr;pg.fillRect(0,0,256,256);
  const pool=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:new T.CanvasTexture(pc),transparent:true,depthWrite:false,fog:false}));pool.rotation.x=-Math.PI/2;pool.position.y=.002;scene.add(pool);

  // materials
  // studio reflections: a tiny scene of softboxes baked into an environment map
  {const pm=new T.PMREMGenerator(renderer),es=new T.Scene();es.background=new T.Color(0x030304);
    const soft=(c,i,x,y,z,w,h,d)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(i)}));m.position.set(x,y,z);es.add(m)};
    soft(0xffffff,5,0,7,0,7,.3,5);soft(0xffffff,3.2,6,2.5,4,.3,5,3);soft(0x9fbfff,3,-6,2,-3,.3,5,4);soft(0xd4dcff,1.0,0,-3,6,8,.3,3);
    scene.environment=pm.fromScene(es,.03).texture;pm.dispose()}
  const skin=new T.MeshPhysicalMaterial({color:0xd4d8e0,roughness:.5,metalness:0,clearcoat:.16,clearcoatRoughness:.55,envMapIntensity:.6,side:T.DoubleSide});
  const hair=new T.MeshStandardMaterial({color:0xd4d8e0,roughness:.92});
  const shorts=new T.MeshStandardMaterial({color:0x17191c,roughness:.78,side:T.DoubleSide});
  const fc=document.createElement('canvas');fc.width=fc.height=128;const fg=fc.getContext('2d');fg.fillStyle='#ff6a5a';fg.fillRect(0,0,128,128);
  for(let x=0;x<128;x+=4){fg.fillStyle=x%8?'rgba(160,28,8,.55)':'rgba(255,200,140,.35)';fg.fillRect(x,0,1.4,128)}
  const fib=new T.CanvasTexture(fc);fib.wrapS=fib.wrapT=T.RepeatWrapping;fib.encoding=T.sRGBEncoding;
  // fibre ridges as a normal map so lit muscles show striations
  const nc=document.createElement('canvas');nc.width=nc.height=128;const ng=nc.getContext('2d');
  for(let x=0;x<128;x++){const a=Math.sin(x/128*Math.PI*2*18)+.35*Math.sin(x/128*Math.PI*2*41);ng.fillStyle=`rgb(${Math.round(128+80*a)},128,255)`;ng.fillRect(x,0,1,128)}
  const fibN=new T.CanvasTexture(nc);fibN.wrapS=fibN.wrapT=T.RepeatWrapping;
  const glowP=new T.MeshPhysicalMaterial({color:0xe0281a,map:fib,emissive:0xd01808,emissiveMap:fib,emissiveIntensity:1.05,roughness:.38,clearcoat:.6,clearcoatRoughness:.25,normalMap:fibN,normalScale:new T.Vector2(.9,.9)});
  const glowS=new T.MeshPhysicalMaterial({color:0xe0958c,map:fib,emissive:0xd02a18,emissiveMap:fib,emissiveIntensity:.35,roughness:.4,clearcoat:.5,clearcoatRoughness:.3,normalMap:fibN,normalScale:new T.Vector2(.6,.6)});
  const aura=(col,k)=>new T.ShaderMaterial({uniforms:{c:{value:new T.Color(col)},k:{value:k}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:'varying vec3 n;varying vec3 v;void main(){n=normalize(normalMatrix*normal);vec4 mv=modelViewMatrix*vec4(position,1.);v=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}',
    fragmentShader:'uniform vec3 c;uniform float k;varying vec3 n;varying vec3 v;void main(){float f=pow(1.-abs(dot(normalize(n),normalize(v))),2.);gl_FragColor=vec4(c*f*k,1.);}'});
  const auraP=aura(0x4a4cff,1.5),auraS=aura(0x4a4cff,.5);
  const bandMat=new T.MeshStandardMaterial({color:0xb9c0c8,roughness:.4,metalness:.4});

  const SPH=new T.SphereGeometry(1,32,20);
  const lathe=prof=>new T.LatheGeometry(prof.map(([t,r])=>new T.Vector2(r,t)),28);
  const interp=(prof,t)=>{for(let i=1;i<prof.length;i++)if(t<=prof[i][0]){const [t0,r0]=prof[i-1],[t1,r1]=prof[i];return r0+(r1-r0)*(t-t0)/(t1-t0||1)}return prof[prof.length-1][1]};
  const PROF={
    torso:[[0,0],[.01,12.6],[.12,13],[.3,11.4],[.45,11.3],[.62,13.8],[.78,16.2],[.9,16.8],[.97,13.6],[1,8.4],[1.001,0]],
    uarm:[[0,6.4],[.15,7],[.45,6.6],[.75,5.4],[1,4.7]],farm:[[0,5],[.2,5.7],[.55,4.3],[1,3.2]],
    thigh:[[0,10],[.25,9.8],[.6,8],[1,5.8]],shin:[[0,5.8],[.22,6.4],[.5,5],[.85,3.5],[1,3.2]],
    neck:[[0,5.2],[.55,4.4]],shortsT:[[-.03,13.9],[.1,13.6],[.22,12.6]],shortsL:[[0,10.8],[.4,9.9],[.42,0]]
  };
  const rig=new T.Group();rig.scale.setScalar(.01);scene.add(rig);
  const M4=new T.Matrix4(),muscles=[];
  class Seg{
    constructor(prof,mat=skin,sx=1,sz=1){this.g=new T.Group();rig.add(this.g);this.lathes=[];this.parts=[];this.addLathe(prof,mat,sx,sz)}
    addLathe(prof,mat,sx=1,sz=1){const m=new T.Mesh(lathe(prof),mat);m.castShadow=true;this.g.add(m);this.lathes.push({m,sx,sz})}
    part(key,t,x,z,sx,sy,sz,o={}){const m=new T.Mesh(SPH,o.mat||skin);m.castShadow=true;m.position.set(x,0,z);m.scale.set(sx,sy,sz);m.rotation.set(o.rx||0,o.ry||0,o.rz||0);this.g.add(m);
      this.parts.push({m,t,off:o.off||0,rel:!!o.rel,sy});
      if(key){const a=new T.Mesh(SPH,auraP);a.scale.setScalar(1.14);a.visible=false;m.add(a);muscles.push({key,m,a,base:o.mat||skin})}return m}
    set(a,b,front){
      const d=new T.Vector3().subVectors(b,a),L=d.length()||1e-3,Y=d.multiplyScalar(1/L);
      const X=front.clone().addScaledVector(Y,-front.dot(Y));if(X.lengthSq()<1e-6)X.set(1,0,0);X.normalize();
      const Z=new T.Vector3().crossVectors(X,Y);
      this.g.position.copy(a);M4.makeBasis(X,Y,Z);this.g.quaternion.setFromRotationMatrix(M4);
      if(this.foot)this.foot.position.y=L;
      for(const l of this.lathes)l.m.scale.set(l.sx,L,l.sz);
      for(const p of this.parts){p.m.position.y=p.t*L+p.off;if(p.rel)p.m.scale.y=p.sy*L}
    }
  }
  // torso with sculpted muscle groups
  // torso: x = front, z = side. fx() is the front surface depth at height t and side offset z.
  const torso=new Seg(PROF.torso,skin,.68,1),rT=t=>interp(PROF.torso,t);
  const fx=(t,z)=>.68*rT(t)*Math.sqrt(Math.max(0,1-(z/rT(t))**2));
  torso.addLathe(PROF.shortsT,shorts,.7,1.03);
  [-1,1].forEach(sd=>{
    // chest: a big fan plus a heavier lower edge
    torso.part('chest',.8,fx(.8,6.8)-2.5,sd*6.8,3.7,6,8,{rx:sd*.22});
    torso.part('chest',.72,fx(.72,5.6)-2.1,sd*5.6,3.2,3.4,6.6,{rx:sd*.12});
    // six-pack: four rows either side of the midline
    [.55,.45,.35,.25].forEach((t,i)=>torso.part('abs',t,fx(t,2.9)-1.15,sd*2.9,2.25,i?3.7:3.3,2.55));
    // obliques and serratus fingers
    torso.part('obliques',.36,1.6,sd*(rT(.36)-2.7),3.7,9,3.3);
    [.6,.655,.71].forEach(t=>torso.part(null,t,fx(t,rT(t)-3.6)-1.1,sd*(rT(t)-3.6),2.1,1.5,2.2,{rx:sd*.4}));
    // back: lats wing, mid-back, traps, spinal erectors
    // lats: two flat slabs on the back surface (wide under the armpit, tapering to the waist) so they don't bulge out sideways
    torso.part('back',.7,-(fx(.7,rT(.7)-4.5)-1.6),sd*(rT(.7)-4.5),3,9,3.6,{rx:sd*-.25});
    torso.part('back',.56,-(fx(.56,rT(.56)-5)-1.4),sd*(rT(.56)-5),2.6,7,3.2,{rx:sd*-.35});
    torso.part('back',.82,-(fx(.82,4.2)-2.3),sd*4.2,3.4,7.2,5.2);
    torso.part('back',.97,-2.2,sd*6,4,4.6,6.8,{rx:sd*.35});
    torso.part('lowerBack',.3,-(fx(.3,2.6)-1.3),sd*2.6,2.5,10.5,2.7);
    torso.part('glutes',.03,-4.8,sd*6.3,7.2,8.2,7.2,{mat:shorts});
  });
  const neck=new Seg(PROF.neck);
  neck.part(null,.35,0,0,5.2,5.4,4.8);           // neck muscle
  neck.part(null,1,1.2,0,9.4,11.4,8.6);          // head
  neck.part(null,1,7.2,0,3.4,3.2,4.4,{off:-6.2}); // jaw
  neck.part(null,1,-.6,0,8.8,5.6,8.4,{off:6,mat:hair});
  neck.part(null,1,10,0,2.1,2.4,1.5,{off:-.8}); // nose
  [-1,1].forEach(side=>{
    neck.part(null,1,1.5,side*8,2.1,3.2,1.35,{off:-.9}); // ears
    neck.part(null,1,9,side*3.5,1.1,.65,1.55,{off:2,mat:hair}); // eyes
  });
  function makeArm(){
    const ua=new Seg(PROF.uarm);
    ua.part('shoulders',.1,0,0,7.2,8.6,7.4);                 // side delt
    ua.part('shoulders',.12,2.6,0,4.6,7.6,5.2);              // front delt
    ua.part('shoulders',.12,-2.6,0,4.6,7.6,5.2);             // rear delt
    ua.part('biceps',.55,2.7,0,3.9,.36,4.1,{rel:true});
    ua.part('biceps',.6,3.7,0,2.6,.18,3,{rel:true});         // biceps peak
    ua.part('triceps',.42,-2.9,-1.3,3.5,.36,3.2,{rel:true}); // long head
    ua.part('triceps',.36,-2.5,1.6,3.1,.26,3,{rel:true});    // lateral head
    ua.part(null,1,0,0,4.6,4.6,4.6);                         // elbow
    const fa=new Seg(PROF.farm);
    fa.part('forearms',.24,1.7,0,3.6,.28,3.8,{rel:true});    // brachioradialis
    fa.part('forearms',.32,-1,0,3.8,.32,3.8,{rel:true});     // flexors
    fa.part(null,1,0,0,2.4,4.2,3.8,{off:3.4});               // palm
    fa.part(null,1,0,0,2.1,3.2,3.6,{off:7.4});               // fingers
    fa.part(null,1,2.1,0,1.3,2.6,1.4,{off:2.8,rz:.4});       // thumb
    return [ua,fa]}
  function makeLeg(){
    const th=new Seg(PROF.thigh);th.addLathe(PROF.shortsL,shorts);
    th.part('quads',.5,4.6,0,4.2,.34,4.6,{rel:true});        // rectus femoris
    th.part('quads',.56,2.6,3.9,4.4,.32,4.4,{rel:true});     // outer and inner quads
    th.part('quads',.56,2.6,-3.9,4.4,.32,4.4,{rel:true});
    th.part('quads',.84,3.2,-3.1,3.6,.13,3.6,{rel:true});    // teardrop
    th.part('quads',.84,3.2,3.1,3.2,.12,3.2,{rel:true});
    th.part('hamstrings',.52,-4,2.3,4.4,.34,4.2,{rel:true});
    th.part('hamstrings',.52,-4,-2.3,4.4,.34,4.2,{rel:true});
    th.part(null,.98,4.6,0,2.6,3,2.9);                       // kneecap
    th.part(null,1,.8,0,5.6,5.6,5.6);
    const sh=new Seg(PROF.shin);
    sh.part('calves',.27,-3,1.8,4,.22,3.4,{rel:true});       // two calf heads
    sh.part('calves',.3,-3,-1.8,4.2,.24,3.6,{rel:true});
    sh.part(null,.3,2.5,0,2.4,.3,2.6,{rel:true});            // shin muscle
    // heel, foot and toes turn together around the ankle
    sh.foot=new T.Group();sh.g.add(sh.foot);
    [[-1,.6,3.2,3.4,3.6],[5,1.8,7,2.7,4.2],[10.6,2.3,2.6,2,4.3]].forEach(([x,y,a,b,c])=>{const m=new T.Mesh(SPH,skin);m.castShadow=true;m.position.set(x,y,0);m.scale.set(a,b,c);sh.foot.add(m)});
    return [th,sh]}
  const armN=makeArm(),armF=makeArm(),legN=makeLeg(),legF=makeLeg();

  // props
  const props={};
  props.board=new T.Group();[0xd9431c,0x2a61c9,0x1d8548,0xc99500].forEach((c,i)=>{const b=new T.Mesh(new T.BoxGeometry(14,4,16),new T.MeshStandardMaterial({color:c,roughness:.5}));b.position.set(0,2,-24+i*16);b.castShadow=b.receiveShadow=true;props.board.add(b)});
  props.roller=new T.Group();{const wh=new T.Mesh(new T.CylinderGeometry(11,11,9,32),new T.MeshStandardMaterial({color:0x2a2d31,roughness:.4}));wh.rotation.x=Math.PI/2;wh.castShadow=true;props.roller.add(wh);
    const tr=new T.Mesh(new T.CylinderGeometry(11.2,11.2,3,32),new T.MeshStandardMaterial({color:0xd9431c,roughness:.5}));tr.rotation.x=Math.PI/2;props.roller.add(tr);
    const ax=new T.Mesh(new T.CylinderGeometry(1.6,1.6,40,12),new T.MeshStandardMaterial({color:0x9aa1a8,metalness:.6,roughness:.3}));ax.rotation.x=Math.PI/2;props.roller.add(ax)}
  props.wall=new T.Mesh(new T.BoxGeometry(12,220,260),new T.MeshStandardMaterial({color:0x2c3035,roughness:.9}));props.wall.position.set(-52,110,0);props.wall.receiveShadow=true;
  {const steel=new T.MeshStandardMaterial({color:0xc4cad1,metalness:.55,roughness:.28}),iron=new T.MeshStandardMaterial({color:0x5b636c,metalness:.35,roughness:.5});
    const cyl=(r,h,y,m)=>{const x=new T.Mesh(new T.CylinderGeometry(r,r,h,28),m);x.position.y=y;x.castShadow=true;return x};
    const bell=()=>{const g=new T.Group();g.add(cyl(1.5,34,0,steel));for(const k of [-1,1]){g.add(cyl(8.2,3,k*8,iron));g.add(cyl(6.2,2.4,k*10.8,iron));g.add(cyl(2.8,1.8,k*13,steel))}return g};
    props.dbN=bell();props.dbF=bell();
    props.bar=new T.Group();props.bar.add(cyl(1.6,106,0,steel));for(const k of [-1,1]){for(const y of [26,45]){props.bar.add(cyl(8.2,3,k*y,iron));props.bar.add(cyl(6.2,2.4,k*(y+2.8),iron))}props.bar.add(cyl(2.8,1.8,k*50,steel))}
    props.chair=new T.Mesh(new T.BoxGeometry(40,1,44),new T.MeshStandardMaterial({color:0x3a4047,roughness:.8}));props.chair.castShadow=props.chair.receiveShadow=true}
  Object.values(props).forEach(p=>{p.visible=false;rig.add(p)});
  const bands=[...Array(4)].map(()=>{const m=new T.Mesh(new T.CylinderGeometry(1,1,1,8),bandMat);m.visible=false;rig.add(m);return m});

  const V3=(x,y,z)=>new T.Vector3(x,y+LIFT3,z),X1=new T.Vector3(1,0,0);
  function to3(P,ex){
    if(ex.id==='sidePlank'){
      const at=(key,z=0)=>V3(...P[key],z);
      return {h:at('h'),s:at('s'),p:at('p'),aN:V3(62,57,0),aF:V3(62,87,0),
        e:V3(61,8,0),w:V3(61,3,27),e2:V3(35,90,4),w2:V3(0,55,8),
        lN:V3(0,39,0),lF:V3(0,53,0),k:at('k'),f:at('f'),k2:V3(-44,38,0),f2:V3(-91,12,0)};
    }
    if(ex.view!=='front'){
      const o={h:V3(P.h[0],P.h[1],0),s:V3(P.s[0],P.s[1],0),p:V3(P.p[0],P.p[1],0),aN:V3(P.s[0],P.s[1],15.5),aF:V3(P.s[0],P.s[1],-15.5),lN:V3(P.p[0],P.p[1],8),lF:V3(P.p[0],P.p[1],-8)};
      [['e',17],['w',17],['e2',-17],['w2',-17],['k',9],['f',9],['k2',-9],['f2',-9]].forEach(([k,z])=>o[k]=V3(P[k][0],P[k][1],z));
      if(P.roll){['p','lN','lF'].forEach(k=>o[k].z+=P.roll*.3);['k','f','k2','f2'].forEach(k=>o[k].z+=P.roll)}  // knees sway sideways
      return o;
    }
    // front view: sideways becomes depth axis z; recover forward reach from foreshortened bones
    const o={h:V3(0,P.h[1],P.h[0]),s:V3(0,P.s[1],P.s[0]),p:V3(0,P.p[1],P.p[0])};
    for(const [r,m,e,isArm] of LIMBS){const L1=isArm?29:47,L2=isArm?28:48;o[r]=V3(0,P[r][1],P[r][0]);
      const dm=Math.hypot(P[m][0]-P[r][0],P[m][1]-P[r][1]),zm=Math.sqrt(Math.max(0,L1*L1-dm*dm));o[m]=V3(zm,P[m][1],P[m][0]);
      const de=Math.hypot(P[e][0]-P[m][0],P[e][1]-P[m][1]);o[e]=V3(zm+Math.sqrt(Math.max(0,L2*L2-de*de)),P[e][1],P[e][0])}
    return o;
  }
  const limbF=(a,b)=>{const d=new T.Vector3().subVectors(b,a);return new T.Vector3(-d.y,d.x,0)};
  const bodyF=(a,b)=>{const d=new T.Vector3().subVectors(b,a);return new T.Vector3(d.y,-d.x,0)};
  // machines and benches: simple parts described with each exercise, some of them riding on a joint
  const GM={pad:new T.MeshStandardMaterial({color:0x8f2a24,roughness:.55}),frame:new T.MeshStandardMaterial({color:0x3b424c,roughness:.5,metalness:.3}),steel:new T.MeshStandardMaterial({color:0xc4cad1,metalness:.55,roughness:.28}),plate:new T.MeshStandardMaterial({color:0x2458a8,roughness:.5}),iron:new T.MeshStandardMaterial({color:0x4a5159,metalness:.35,roughness:.5})};
  for(const k in GM){GM[k].color.convertSRGBToLinear();GM[k].envMapIntensity=.45}
  const gears=new Map();let gearNow=null;
  function showGear(ex){
    if(gearNow)gearNow.g.visible=false;gearNow=null;if(!ex.gear)return;
    if(!gears.has(ex.id)){const g=new T.Group(),live=[];
      for(const q of ex.gear){const [kind,size,at,rot=[0,0,0],mat='frame',on]=q;
        for(const sd of (q[6]?[1,-1]:[1])){const m=new T.Mesh(kind==='box'?new T.BoxGeometry(...size):new T.CylinderGeometry(size[0],size[0],size[1],28),GM[mat]);
          m.castShadow=m.receiveShadow=true;m.position.set(at[0],at[1]+LIFT3,at[2]*sd);m.rotation.set(rot[0]*Math.PI/180*sd,rot[1]*Math.PI/180*sd,rot[2]*Math.PI/180);g.add(m);
          if(on)live.push({m,on:on+(q[6]?(sd>0?'N':'F'):''),at:[at[0],at[1],at[2]*sd]})}}
      rig.add(g);gears.set(ex.id,{g,live})}
    gearNow=gears.get(ex.id);gearNow.g.visible=true;
  }
  const JT={an:['fo','an'],kn:['sn','kn'],el:['fa','el'],sh:['ua','sh'],hp:['th','hp']};
  function moveGear(){
    if(!gearNow||!RB.on)return;const pt=(k,s)=>k==='grip'?RB.grip[s].p.clone():jp(JT[k][0]+s,JT[k][1]+s);
    for(const {m,on,at} of gearNow.live){const side=/[NF]$/.test(on)?on.slice(-1):'',k=side?on.slice(0,-1):on,p=side?pt(k,side):pt(k,'N').add(pt(k,'F')).multiplyScalar(.5);m.position.set(p.x+at[0],p.y+at[1],(side?p.z:0)+at[2])}
  }
  let curEx=null;
  function applyEx(ex){
    if(curEx===ex)return;curEx=ex;
    for(const m of muscles){const l=ex.mus.p.includes(m.key)?1:ex.mus.s.includes(m.key)?.5:0;m.m.material=l===1?glowP:l?glowS:m.base;m.a.visible=l>0;m.a.material=l===1?auraP:auraS}
    if(RB.on)MUSID.forEach((k,i)=>{if(k)RB.glow.value[i]=ex.mus.p.includes(k)?1:ex.mus.s.includes(k)?.55:0});
    showGear(ex);
    props.board.visible=ex.prop==='board';props.roller.visible=ex.prop==='roller';props.wall.visible=ex.prop==='wall';
    props.dbN.visible=ex.load==='db'||ex.load==='hip';props.dbF.visible=ex.load==='db';props.bar.visible=ex.load==='bar';props.chair.visible=ex.prop==='chair';
  }
  function pose(ex,P,F0){
    const o=joints(P,ex),fv=ex.view==='front',real=RB.on;
    if(real)poseReal(ex,P,o,F0);
    const front=ex.id==='sidePlank'?new T.Vector3(0,0,1):null;
    if(!real){torso.set(o.p,o.s,front||(fv?X1:bodyF(o.p,o.s)));neck.set(o.s,o.h,front||(fv?X1:bodyF(o.s,o.h)));
    [[armN,'aN','e','w'],[armF,'aF','e2','w2'],[legN,'lN','k','f'],[legF,'lF','k2','f2']].forEach(([[a,b],r,m,e])=>{a.set(o[r],o[m],fv?X1:limbF(o[r],o[m]));b.set(o[m],o[e],fv?X1:limbF(o[m],o[e]))})}
    if(ex.prop==='board')props.board.position.set(F0.w[0]+(real?5.5:0),0,0);
    if(ex.prop==='roller')props.roller.position.set(real?o.rx:P.w[0],11,0);
    if(ex.prop==='chair'){const [cx,h]=chairOf(ex,F0);props.chair.scale.y=h;props.chair.position.set(cx,h/2,ex.box?0:-9)}
    legN[1].foot.rotation.z=P.toe||0;
    moveGear();
    if(real)holdReal(ex,o);
    else if(ex.load){const Y1=new T.Vector3(0,1,0),Z1=new T.Vector3(0,0,1),hand=(e,w)=>{const d=new T.Vector3().subVectors(o[w],o[e]).normalize();return {d,p:o[w].clone().addScaledVector(d,4)}};
      const a=hand('e','w'),b=hand('e2','w2');
      if(ex.load==='db')[[props.dbN,a,10],[props.dbF,b,-10]].forEach(([g,q,z])=>{g.position.copy(q.p);if(ex.axis==='z'){g.position.z+=z;g.quaternion.setFromUnitVectors(Y1,Z1)}else g.quaternion.setFromUnitVectors(Y1,new T.Vector3(-q.d.y,q.d.x,0).normalize())});
      else if(ex.load==='hip'){props.dbN.position.copy(o.w).add(o.w2).multiplyScalar(.5);props.dbN.quaternion.setFromUnitVectors(Y1,Z1)}
      else{props.bar.position.copy(a.p).add(b.p).multiplyScalar(.5);props.bar.quaternion.setFromUnitVectors(Y1,Z1)}}
    const lines=[];
    if(ex.band){const sw=k=>k==='anchor'?'anchor2':k==='w'?'w2':k==='f'?'f2':k==='e'?'e2':k;
      ex.band.forEach(l=>{lines.push(l);if(!fv&&!ex.one)lines.push(l.map(sw))})}
    const back=o.s.clone().addScaledVector(bodyF(o.p,o.s).normalize(),-14);
    const backOf=k=>real&&!fv?back.clone().lerp(o.p,.28).addScaledVector(bodyF(o.p,o.s).normalize(),7).setZ(/2/.test(k)?-17.5:17.5):back;   // the band comes round the ribs
    bands.forEach((m,i)=>{const l=lines[i];m.visible=!!l;if(!l)return;
      const at=k=>k==='grip'?(real?RB.grip.N.p.clone().add(RB.grip.F.p).multiplyScalar(.5):o.w):real&&k==='w'?RB.grip.N.p:real&&k==='w2'?RB.grip.F.p:o[k],a=l[0]==='back'?backOf(l[1]):l[0]==='anchor'?V3(ex.anchor[0],ex.anchor[1],ex.anchor[2]||0):l[0]==='anchor2'?V3(ex.anchor[0],ex.anchor[1],-(ex.anchor[2]||0)):at(l[0]),b=l[1]==='back'?backOf(l[0]):at(l[1]),d=new T.Vector3().subVectors(b,a),L=d.length()||1e-3;
      m.position.copy(a).addScaledVector(d,.5);m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());m.scale.set(.55,L,.55)});
    return o;
  }
  /* ---- the real body (body.json): one skinned mesh made in Blender, posed from the same joints as the simple figure ---- */
  const oldParts=[torso,neck,...armN,...armF,...legN,...legF];
  const MUSID=[,'chest','abs','obliques','back','lowerBack','glutes','shoulders','biceps','triceps','forearms','quads','hamstrings','calves'];
  const joints=(P,ex)=>RB.on?spread(to3(P,ex),ex):to3(P,ex);
  const RB={on:false,state:'loading',t0:performance.now()};
  const v3=a=>new T.Vector3(a[0],a[1],a[2]),Zax=new T.Vector3(0,0,1),Yax=new T.Vector3(0,1,0);
  const bytes=s=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u};
  const picture=(s,mime)=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src='data:'+mime+';base64,'+s});
  // a bone's direction and facing: Y runs along the bone, X points to its front
  function basis(dir,front){
    const Y=dir.clone().normalize(),X=front.clone().addScaledVector(Y,-front.dot(Y));
    if(X.lengthSq()<1e-5)X.set(Math.abs(Y.x)<.9?1:0,Math.abs(Y.x)<.9?0:1,0).addScaledVector(Y,-X.dot(Y));X.normalize();
    return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(X,Y,new T.Vector3().crossVectors(X,Y)));
  }
  const mA=new T.Matrix4(),mB=new T.Matrix4();
  function boneMatrix(out,ro,rq,po,pq,sy=1,sx=1){
    out.makeRotationFromQuaternion(rq.clone().invert());out.multiply(mA.makeTranslation(-ro.x,-ro.y,-ro.z));
    out.premultiply(mA.makeScale(sx,sy,sx));out.premultiply(mB.makeRotationFromQuaternion(pq));out.premultiply(mA.makeTranslation(po.x,po.y,po.z));return out;
  }
  async function loadBody(){
    const j=await (await fetch('body.json')).json();if(!j||j.v!==1)throw 0;
    const [ci,ni,mi]=await Promise.all([picture(j.tex.col,'image/jpeg'),picture(j.tex.nrm,'image/jpeg'),picture(j.tex.mus,'image/png')]);
    const tex=(img,o={})=>{const t=new T.Texture(img);t.anisotropy=4;Object.assign(t,o);t.needsUpdate=true;return t};
    const col=tex(ci,{encoding:T.sRGBEncoding}),nrm=tex(ni),near={minFilter:T.NearestFilter,magFilter:T.NearestFilter,generateMipmaps:false,anisotropy:1};
    const musN=tex(mi,near),musL=tex(mi,{minFilter:T.LinearFilter,generateMipmaps:false});
    const glow={value:new Array(14).fill(0)};
    const makeMat=cloth=>{const mat=new T.MeshStandardMaterial({map:col,normalMap:nrm,normalScale:new T.Vector2(2.1,2.1),roughness:1,metalness:0,envMapIntensity:.30,skinning:true});
    mat.customProgramCacheKey=()=>'body'+cloth;
    mat.onBeforeCompile=s=>{
      if(cloth)s.vertexShader=s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n  gl_Position.z-=4.5e-5*gl_Position.w;');   // cloth wins where skin touches it
      Object.assign(s.uniforms,{uGlow:glow,uAura:{value:.5},tMusN:{value:musN},tMusL:{value:musL}});
      s.fragmentShader=s.fragmentShader
        .replace('void main() {','uniform float uGlow[14];uniform float uAura;uniform sampler2D tMusN;uniform sampler2D tMusL;\nvoid main() {')
        .replace('#include <map_fragment>',`#include <map_fragment>
  float mId=floor(texture2D(tMusN,vUv).r*255./18.+.5);vec2 mW=texture2D(tMusL,vUv).gb;float gl=0.;
  for(int i=1;i<14;i++){if(abs(float(i)-mId)<.5)gl=uGlow[i];}
  float cloth=step(.75,vUv.x)*step(.6766,vUv.y);diffuseColor.rgb*=mix(vec3(.36,.375,.41),vec3(1.),cloth);
  float edge=gl*smoothstep(.0,.16,mW.x)*(1.-smoothstep(.16,.5,mW.x))*(1.-cloth);gl*=smoothstep(.10,.55,mW.x)*mix(1.,.5,cloth);float fw=fwidth(mW.y*62.),fibre=.5+.5*sin(mW.y*62.)*clamp(1.6-fw,0.,1.);
  diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.30,.004,.004),vec3(.62,.016,.009),fibre),min(1.,gl*1.1));`)
        .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(texture2D(normalMap,vUv).b,.42,gl*.7);')
        .replace('#include <normal_fragment_maps>',`vec3 mapN=vec3(texture2D(normalMap,vUv).xy*2.-1.,0.);mapN.xy*=normalScale;mapN.z=sqrt(max(.05,1.-dot(mapN.xy,mapN.xy)));
  normal=perturbNormal2Arb(-vViewPosition,normal,mapN,faceDirection);`)
        .replace('#include <emissivemap_fragment>',`float facing=clamp(dot(normal,normalize(vViewPosition)),0.,1.);
  float rimv=pow(1.-facing,2.6)*mix(smoothstep(.30,.72,texture2D(map,vUv).g),1.,cloth);
  totalEmissiveRadiance+=gl*(vec3(.80,.018,.008)*(.16+.16*fibre)+vec3(1.,.16,.05)*rimv*.5);
  totalEmissiveRadiance+=vec3(.13,.13,1.)*(rimv*(.75+.6*uAura)*mix(1.,.2,cloth)*(1.-gl*.7)+edge*.30);`);
    };
    return mat},matSkin=makeMat(0),matCloth=makeMat(1);
    const bones=j.bones.map(()=>{const b=new T.Bone();b.matrixAutoUpdate=false;return b}),skel=new T.Skeleton(bones,j.bones.map(()=>new T.Matrix4())),id=new T.Matrix4();
    const mesh={};
    for(const k in j.parts){const p=j.parts[k],g=new T.BufferGeometry(),P=new Int16Array(bytes(p.P).buffer),N=new Int8Array(bytes(p.N).buffer),pos=new Float32Array(P.length);
      for(let i=0;i<P.length;i++)pos[i]=P[i]/150;
      const n4=new Int8Array(p.n*4);for(let i=0;i<p.n;i++)for(let c=0;c<3;c++)n4[i*4+c]=N[i*3+c];
      g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('normal',new T.InterleavedBufferAttribute(new T.InterleavedBuffer(n4,4),3,0,true));
      g.setAttribute('uv',new T.BufferAttribute(new Uint16Array(bytes(p.U).buffer),2,true));g.setAttribute('skinIndex',new T.BufferAttribute(bytes(p.B),4));g.setAttribute('skinWeight',new T.BufferAttribute(bytes(p.W),4,true));
      g.setIndex(new T.BufferAttribute(new Uint16Array(bytes(p.T).buffer),1));
      const m=new T.SkinnedMesh(g,k==='shorts'?matCloth:matSkin);m.bindMode='detached';m.bind(skel,id);m.frustumCulled=false;m.castShadow=m.receiveShadow=true;m.visible=false;rig.add(m);mesh[k]=m}
    key.shadow.normalBias=.012;
    // rest pose of every bone
    const R={},q=(a,b,f)=>basis(b.clone().sub(a),f),jt={};for(const k in j.joints)jt[k]=v3(j.joints[k]);
    const X=new T.Vector3(1,0,0),lf=(a,b)=>limbF(a,b);
    R.neckBase=jt.s.clone().setY(1.40*113);R.waist=new T.Vector3(0,1.03*113,0);
    for(const s of 'NF'){R['ua'+s]=q(jt['sh'+s],jt['el'+s],lf(jt['sh'+s],jt['el'+s]));R['fa'+s]=q(jt['el'+s],jt['wr'+s],lf(jt['el'+s],jt['wr'+s]));
      R['th'+s]=q(jt['hp'+s],jt['kn'+s],lf(jt['hp'+s],jt['kn'+s]));R['sn'+s]=q(jt['kn'+s],jt['an'+s],lf(jt['kn'+s],jt['an'+s]));
      const mir=s==='F'?1:-1,g=v3(j.gripF),pm=v3(j.palmF),ax=v3(j.gripAxisF);g.z*=mir;if(mir<0){g.z=j.gripF[2]*-1;pm.z*=-1;ax.z*=-1}
      R['grip'+s]=g;R['thumb'+s]=ax;R['palm'+s]=pm}
    // hand frame at rest: fingers along Y, thumb side along X
    for(const s of 'NF'){const Xh=R['thumb'+s].clone().normalize(),n=R['palm'+s].clone().addScaledVector(Xh,-R['palm'+s].dot(Xh)).normalize(),Yh=new T.Vector3().crossVectors(n,Xh);
      if(Yh.y>0)Yh.negate();R['ha'+s]=basis(Yh,Xh);
      const fd=jt['ball'+s].clone().sub(jt['an'+s]);R['foY'+s]=fd;const out=fd.clone().setY(0).normalize();R['fo'+s]=basis(new T.Vector3(0,-1,0),out)}
    Object.assign(RB,{on:true,state:'ready',mesh,glow,bones,jt,R,idx:Object.fromEntries(j.bones.map((b,i)=>[b,i])),len:{torso:jt.s.distanceTo(jt.p),ua:jt.shN.distanceTo(jt.elN),fa:jt.elN.distanceTo(jt.wrN),th:jt.hpN.distanceTo(jt.knN),sn:jt.knN.distanceTo(jt.anN)}});
    oldParts.forEach(s=>s.g.visible=false);curEx=null;
  }
  // how each move uses its hands and feet
  const FLOORHANDS=/push|Push|climber|burpee|tyson|cobra|child/,PLANTAR=/cobra|child|superman|rollout/;
  const wideOf=ex=>/Wide/.test(ex.id)?{e:36,w:31}:/diamond/i.test(ex.id)?{e:25,w:7}:/bbFloorPress/.test(ex.id)?{e:20,w:13}:/tricepPush/.test(ex.id)?{e:20,w:18}:ex.id==='burpee'?{e:31,w:33}:ex.id==='dbShoulderPress'?{e:36,w:33}:ex.wide||null;
  function spread(o,ex){
    // the real shoulders and hips are wider than the simple figure's
    const w=wideOf(ex)||{e:21.5,w:20.5};
    if(ex.id==='sidePlank'){for(const [a,b] of [['e','e2'],['w','w2'],['k','k2'],['f','f2'],['aN','aF'],['lN','lF']])[o[a],o[b]]=[o[b],o[a]];for(const k of ['h','s','p','k','k2'].concat(o.e.y<12?['e2','w2']:['e','w']))o[k].y*=.74;return o}   // the real body leans on its left arm
    if(ex.view==='front'){for(const [k,s] of [['e',1],['w',1],['e2',-1],['w2',-1]])o[k].z+=5.6*s;for(const [k,s] of [['k',1],['f',1],['k2',-1],['f2',-1]])o[k].z+=3.4*s}
    else{o.e.z+=w.e-17;o.w.z+=w.w-17;o.e2.z-=w.e-17;o.w2.z-=w.w-17;o.k.z+=2.5;o.f.z+=3;o.k2.z-=2.5;o.f2.z-=3}
    o.aN.z=20.6;o.aF.z=-20.6;o.lN.z+=2.4;o.lF.z-=2.4;return o;
  }
  const M={};['pelvis','chest','head'].forEach(k=>M[k]=new T.Matrix4());
  const Qd={};                                                   // rotation of every bone away from rest
  function setBone(name,ro,rq,po,pq,sy,sx){const b=RB.bones[RB.idx[name]];boneMatrix(b.matrixWorld,ro,rq,po,pq,sy,sx);Qd[name]=pq.clone().multiply(rq.clone().invert());return b.matrixWorld}
  function halfBone(name,a,b,joint,t=.5){
    const ma=RB.bones[RB.idx[a]].matrixWorld,mb=RB.bones[RB.idx[b]].matrixWorld,pa=joint.clone().applyMatrix4(ma),pb=joint.clone().applyMatrix4(mb),p=pa.add(pb).multiplyScalar(.5),q=Qd[a].clone().slerp(Qd[b],t);
    const m=RB.bones[RB.idx[name]].matrixWorld;m.makeRotationFromQuaternion(q);m.multiply(mA.makeTranslation(-joint.x,-joint.y,-joint.z));m.premultiply(mA.makeTranslation(p.x,p.y,p.z));Qd[name]=q;
  }
  const DOWN=new T.Vector3(0,-1,0);
  // middle joint of an arm or leg so both bones keep their real length; the bend stays on the side the pose asks for
  function bend(a,m,b,l1,l2,hold,s0,dmin=0){
    const D=b.clone().sub(a);let d=D.length()||1e-3;const L=(l1+l2)*.997,flat0=s0||d/(m.distanceTo(a)+m.distanceTo(b));D.multiplyScalar(1/d);
    if(flat0>.965&&d<L&&d>L*(hold?.84:.6)){if(hold){const k=d/L;l1*=k;l2*=k}else{b.copy(a).addScaledVector(D,L);d=L}}   // a straight limb stays straight
    if(d>L){if(!hold){b.copy(a).addScaledVector(D,L);d=L}else{const k=d/L;l1*=k;l2*=k}}
    const lo=Math.max(hold?0:dmin,Math.abs(l1-l2)*1.05+1);if(d<lo){d=lo;if(!hold)b.copy(a).addScaledVector(D,d)}
    const x=(d*d+l1*l1-l2*l2)/(2*d),h=Math.sqrt(Math.max(0,l1*l1-x*x)),p=m.clone().sub(a);p.addScaledVector(D,-p.dot(D));
    if(p.lengthSq()<.04)p.set(0,-1,0).addScaledVector(D,D.y);p.normalize();m.copy(a).addScaledVector(D,x).addScaledVector(p,h);
  }
  const _I=new T.Quaternion();
  function poseBody(ex,P,o,F0){
    const {jt,R,len}=RB,fv=ex.view==='front',side=ex.id==='sidePlank',fr=side?new T.Vector3(0,0,1):null;
    const tDir=o.s.clone().sub(o.p),tF=fr||(fv?X1.clone():bodyF(o.p,o.s)),tq=basis(tDir,tF),rt=basis(jt.s.clone().sub(jt.p),X1);
    // the pelvis tucks a little when the knees come up
    const up=tDir.clone().normalize(),th=o.k.clone().add(o.k2).multiplyScalar(.5).sub(o.p).normalize(),fx=new T.Vector3(1,0,0).applyQuaternion(tq);
    const flex=Math.atan2(th.dot(fx),-th.dot(up)),tilt=side?0:clamp((flex-.9)*.28,-.10,.42)*(fv?.6:1);
    const lat=new T.Vector3(0,0,1).applyQuaternion(tq),pq=tq.clone().premultiply(new T.Quaternion().setFromAxisAngle(lat,tilt));
    setBone('pelvis',jt.p,rt,o.p,pq);const mc=setBone('chest',jt.p,rt,o.p,tq,clamp(tDir.length()/len.torso,.96,1.06));halfBone('spineH','pelvis','chest',R.waist);
    const nb=R.neckBase.clone().applyMatrix4(mc),hDir=o.h.clone().sub(o.s);
    if(!side&&!fv){const u=tDir.clone().normalize(),f=tF.clone().normalize(),L=hDir.length(),a=Math.atan2(hDir.dot(f),hDir.dot(u)),b=clamp(a,-.26,.73);if(a!==b)hDir.copy(u).multiplyScalar(Math.cos(b)*L).addScaledVector(f,Math.sin(b)*L)}
    const hq=basis(hDir,fr||(fv?X1:bodyF(o.s,o.h)));
    setBone('head',R.neckBase,basis(Yax,X1),nb,hq);halfBone('neckH','chest','head',R.neckBase);
    const mp=RB.bones[RB.idx.pelvis].matrixWorld,box=ex.prop==='chair'?chairOf(ex,F0)[1]:0;
    RB.grip={};
    for(const [s,a,e,w,l,k,f,sg] of [['N','aN','e','w','lN','k','f',1],['F','aF','e2','w2','lF','k2','f2',-1]]){
      // arm
      const sh=jt['sh'+s].clone().applyMatrix4(mc),E=o[e].clone(),Wr=o[w].clone(),fd0=Wr.clone().sub(E);
      const ground=ex.prop==='board'?4:/incline/.test(ex.id)?box:0,flat=FLOORHANDS.test(ex.id)&&!ex.load&&Wr.y-LIFT3-(ground>4?ground:0)<=9&&(fd0.y<-6||ground===box&&box>0);if(flat)Wr.y=ground+4.2;
      const upC=new T.Vector3(0,1,0).applyQuaternion(Qd.chest),lift=clamp((Math.acos(clamp(-E.clone().sub(sh).normalize().dot(upC),-1,1))-1.2)/1.5,0,1);
      const s00=sh.distanceTo(o[w])/(sh.distanceTo(o[e])+o[e].distanceTo(o[w]));
      {const cq=Qd.chest.clone(),fwd=new T.Vector3(1,0,0).applyQuaternion(Qd.chest),R0=basis(Yax,X1);cq.premultiply(new T.Quaternion().setFromAxisAngle(fwd,-sg*.56*lift));
        const m=setBone('clav'+s,jt['sc'+s],R0,jt['sc'+s].clone().applyMatrix4(mc),cq.multiply(R0));sh.copy(jt['sh'+s]).applyMatrix4(m).addScaledVector(new T.Vector3(0,0,1).applyQuaternion(Qd.chest),-sg*3*lift).addScaledVector(upC,1.5*lift)}
      if(side&&o[e].y<12){E.set(sh.x,6,sh.z);const dz=Wr.z-o[e].z;Wr.set(E.x+(dz?0:1)*len.fa,5,E.z+Math.sign(dz)*len.fa)}
      else bend(sh,E,Wr,len.ua,len.fa,flat||ex.prop==='roller'||ex.load==='hip',s00,Math.sqrt(len.ua**2+len.fa**2-2*len.ua*len.fa*Math.cos(.73)));
      const ud=E.clone().sub(sh),fd=Wr.clone().sub(E);let uf=fv||side?X1.clone():limbF(sh,E),ff=fv||side?X1.clone():limbF(E,Wr);
      if(fv||side){const u=ud.clone().normalize(),b=fd.clone().addScaledVector(u,-fd.dot(u)),m=b.length()/fd.length();if(m>.25)uf.lerp(b.normalize(),Math.min(1,(m-.25)*2.5));const v=fd.clone().normalize(),c=ud.clone().negate().addScaledVector(v,ud.dot(v)),n=c.length()/ud.length();if(n>.25)ff.lerp(c.normalize(),Math.min(1,(n-.25)*2.5))}
      const opened=clamp((ud.angleTo(fd.clone())*-1+1.0)/.7,0,1),tw=lift*opened*.4;if(tw>0&&!side&&!flat){const med=new T.Vector3(0,0,-sg);uf.normalize().lerp(med,tw);ff.normalize().lerp(med,tw)}
      setBone('ua'+s,jt['sh'+s],R['ua'+s],sh,basis(ud,uf),ud.length()/len.ua);
      setBone('fa'+s,jt['el'+s],R['fa'+s],E,basis(fd,ff),fd.length()/len.fa);
      let hd=fd.clone(),thumb=ff.clone();
      if(flat){hd.set(fv?0:Math.sign(o.s.x-o.p.x)||1,-.04,0);if(fv)hd.set(1,-.04,0);thumb.set(0,0,-sg)}
      else if(ex.load==='bar'||ex.axis==='z'||ex.prop==='roller')thumb.set(0,0,/url/.test(ex.id)?sg:-sg);
      else if(ex.id==='superman'||ex.id==='child')thumb.set(0,0,-sg);
      setBone('fat'+s,jt['el'+s],R['fa'+s],E,basis(fd,thumb),fd.length()/len.fa);halfBone('faH'+s,'fa'+s,'fat'+s,jt['el'+s].clone().lerp(jt['wr'+s],.5));
      const mh=setBone('ha'+s,jt['wr'+s],R['ha'+s],Wr,basis(hd,thumb));
      halfBone('wrH'+s,'fat'+s,'ha'+s,jt['wr'+s]);halfBone('elH'+s,'ua'+s,'fa'+s,jt['el'+s]);halfBone('shH'+s,'clav'+s,'ua'+s,jt['sh'+s],.5-.14*lift);
      RB.grip[s]={p:R['grip'+s].clone().applyMatrix4(mh),d:R['thumb'+s].clone().applyQuaternion(Qd['ha'+s]).normalize()};
      // leg
      const hp=jt['hp'+s].clone().applyMatrix4(mp),Kn=o[k].clone(),Ft=o[f].clone(),sd=Ft.clone().sub(Kn),sdn=sd.clone().normalize(),toe=P.toe||0;
      let An=Kn.clone().addScaledVector(sd,.873),front=side?new T.Vector3(0,0,1):fv?X1.clone():limbF(Kn,Ft).normalize(),fo,toeUp=0;const low=Ft.y-LIFT3;
      const footQ=(fwd,pitch)=>{const F=fwd.clone().normalize(),S=new T.Vector3().crossVectors(Yax,F).normalize();return {F,S,pitch}};
      if(sdn.y<-.45&&low<4&&!toe){                                  // standing or feet planted: sole flat on the floor
        An=Ft.clone().addScaledVector(Kn.clone().sub(Ft),clamp((10.2-Ft.y)/Math.max(1,Kn.y-Ft.y),0,.6));const fw=fv?X1.clone():new T.Vector3(Math.sign(front.x)||1,0,0);
        if(fv||!side)fw.z=sg*.14;fo=basis(new T.Vector3(0,-1,0),fw);
      }else if(!fv&&!side&&front.y<-.4&&low<9&&!PLANTAR.test(ex.id)){  // on the toes: plank, push-up, back leg of a lunge
        const fwd=new T.Vector3(Math.sign(Kn.x-Ft.x)||1,0,0);An.y=Math.max(An.y,13.5);const dr=clamp((An.y-1.6)/16.6,-1,1),down=Math.asin(dr),off=Math.atan2(8.25,14.1);
        // foot direction so that the ball of the foot rests on the floor and the heel points back
        const aB=Math.PI+down,dirB=new T.Vector3(Math.cos(aB)*-fwd.x*-1,-Math.sin(down),0);dirB.x=-fwd.x*Math.cos(down);
        const A=Math.atan2(dirB.y,dirB.x),A2=A+(fwd.x>0?1:-1)*off,fF=new T.Vector3(Math.cos(A2),Math.sin(A2),0),sole=new T.Vector3(fF.y*fwd.x,-fF.x*fwd.x,0);fo=basis(sole,fF);toeUp=fwd;
      }else{                                                        // in the air or relaxed: toes point away a little
        const t=PLANTAR.test(ex.id)?1.15:toe?toe:ex.footT!=null?ex.footT:.42,Y=sdn.clone(),F=front.clone().addScaledVector(Y,-front.dot(Y)).normalize();const ax=new T.Vector3().crossVectors(F,Y).normalize(),r=new T.Quaternion().setFromAxisAngle(ax,t);
        fo=basis(Y.applyQuaternion(r),F.applyQuaternion(r));if(toe)toeUp=new T.Vector3(1,0,0);
      }
      const planted=low<9&&(sdn.y<-.45||front.y<-.4),kneeDown=Kn.y-LIFT3<17&&!fv;
      if(kneeDown||!planted){const a=Kn.clone().sub(hp).normalize(),b=An.clone().sub(Kn).normalize();const k0=Kn.y;Kn.copy(hp).addScaledVector(a,len.th);if(kneeDown){const dx=Kn.x-hp.x,dy=k0-hp.y,h2=len.th*len.th-dy*dy;if(h2>0)Kn.set(hp.x+(Math.sign(dx)||1)*Math.sqrt(Math.max(0,h2-(Kn.z-hp.z)**2)),k0,Kn.z)}An.copy(Kn).addScaledVector(b,len.sn)}
      else bend(hp,Kn,An,len.th,len.sn,true);
      const turned=v=>X1.clone().applyQuaternion(new T.Quaternion().setFromUnitVectors(DOWN,v.clone().normalize()));
      const td=Kn.clone().sub(hp),sh2=An.clone().sub(Kn),lfA=fv?turned(td):side?fr:limbF(hp,Kn),lfB=fv?turned(sh2):side?fr:limbF(Kn,An);
      setBone('th'+s,jt['hp'+s],R['th'+s],hp,basis(td,lfA),td.length()/len.th);setBone('sn'+s,jt['kn'+s],R['sn'+s],Kn,basis(sh2,lfB),sh2.length()/len.sn);
      const mf=setBone('fo'+s,jt['an'+s],R['fo'+s],An,fo);
      const bp=jt['ball'+s].clone().applyMatrix4(mf);
      setBone('to'+s,jt['ball'+s],R['fo'+s],bp,toeUp?basis(new T.Vector3(0,-1,0),toeUp):fo);
      halfBone('anH'+s,'sn'+s,'fo'+s,jt['an'+s]);halfBone('knH'+s,'th'+s,'sn'+s,jt['kn'+s]);halfBone('hipH'+s,'pelvis','th'+s,jt['hp'+s]);
    }
    const fist=!!(ex.load||ex.band||ex.prop==='roller'||ex.id==='twist'||ex.id==='plank'||ex.bar||ex.fist||ex.id==='sidePlank');
    RB.mesh.skin.visible=RB.mesh.shorts.visible=true;RB.mesh.fist.visible=fist;RB.mesh.open.visible=!fist;
  }
  // the roller's handles stay on its axle: pose once, see where the grip lands, then move the wrists
  const _d=new T.Vector3(),jp=(b,j)=>RB.jt[j].clone().applyMatrix4(RB.bones[RB.idx[b]].matrixWorld);
  function nearest(a,b,c,d){let m=1e9,o=null;const v=d.clone().sub(c),vv=v.lengthSq();for(let i=0;i<=6;i++){const p=a.clone().lerp(b,i/6),t=clamp(p.clone().sub(c).dot(v)/vv,0,1),q=c.clone().addScaledVector(v,t),l=p.distanceTo(q);if(l<m){m=l;o=p.sub(q)}}return {l:m,n:o}}
  function avoid(ex,P,o,F0){
    if(ex.free||ex.prop==='roller'||ex.load==='hip'||FLOORHANDS.test(ex.id)||/^(sidePlank|plank|kneeTuck|flutter)$/.test(ex.id))return;
    const db=ex.load==='db',bar=ex.load==='bar'||ex.bar;
    for(let it=0;it<4;it++){
      let moved=0;const sh={};
      for(const [s,sg] of [['N',1],['F',-1]]){
        const el=jp('fa'+s,'el'+s),g=RB.grip[s].p.clone(),mid=el.clone().lerp(g,.45),add=new T.Vector3();
        const push=(q,need,dir)=>{const x=need-q.l;if(x<=.2)return;const n=q.l>.5?q.n.normalize():new T.Vector3(0,0,sg);if(dir)n.lerp(dir,.65).normalize();add.addScaledVector(n,x);moved=Math.max(moved,x)};
        const out=new T.Vector3(0,0,sg),fwd=new T.Vector3(1,0,0).applyQuaternion(Qd.chest);
        for(const l of ['N','F']){const h=jp('th'+l,'hp'+l),k=jp('sn'+l,'kn'+l),a=jp('fo'+l,'an'+l),own=l===s;
          push(nearest(mid,g,h,k),12.5,own&&!bar&&!(db&&ex.axis==='z')?out:null);push(nearest(mid,g,k,a),9.5,null);
          if(db){const ax=RB.grip[s].d.clone().multiplyScalar(11),e1=g.clone().add(ax),e2=g.clone().sub(ax);push(nearest(e1,e2,h,k),15.5,ex.axis==='z'?fwd:own?out:null);push(nearest(e1,e2,k,a),13,ex.axis==='z'?fwd:own?out:null)}}
        const p=jp('pelvis','p'),t=jp('chest','s'),b0=p.clone().lerp(t,.12),b1=p.clone().lerp(t,.8);
        push(nearest(mid,g,b0,b1),14.5,null);
        const hd=RB.R.neckBase.clone().add(new T.Vector3(2,20,0)).applyMatrix4(RB.bones[RB.idx.head].matrixWorld),nk=jp('chest','s');
        push(nearest(mid,g,nk,hd),12.5,null);
        if(db){const ax=RB.grip[s].d.clone().multiplyScalar(11),e1=g.clone().add(ax),e2=g.clone().sub(ax);push(nearest(e1,e2,b0,b1),19,null);push(nearest(e1,e2,nk,hd),17,null)}
        sh[s]=add;
      }
      if(moved<=.2)break;
      if(bar){const m=sh.N.clone().add(sh.F).multiplyScalar(.5);m.z=0;sh.N=m;sh.F=m.clone()}
      const lim=v=>{const l=v.length();return l>9?v.multiplyScalar(9/l):v};
      o.w.copy(jp('ha'+'N','wrN')).add(lim(sh.N));o.e.add(sh.N.clone().multiplyScalar(.5));o.w2.copy(jp('haF','wrF')).add(lim(sh.F));o.e2.add(sh.F.clone().multiplyScalar(.5));
      for(const k of ['w','w2'])if(o[k].y<LIFT3+3)o[k].y=LIFT3+3;
      poseBody(ex,P,o,F0);
    }
  }
  function poseReal(ex,P,o,F0){
    o.rx=P.w[0];if(ex.prop==='roller'){const r=(RB.len.ua+RB.len.fa)*1.02,h=o.s.y-15;o.rx=Math.min(o.rx,o.s.x+Math.sqrt(Math.max(0,r*r-h*h))+3)}
    poseBody(ex,P,o,F0);
    if(ex.prop==='roller'){for(const [s,w] of [['N','w'],['F','w2']]){const g=RB.grip[s].p;o[w].x+=o.rx-g.x;o[w].y+=11-g.y;o[w].z+=(s==='N'?12:-12)-g.z}poseBody(ex,P,o,F0)}
    avoid(ex,P,o,F0);
    // weighted bridge: the dumbbell lies across the hips and the hands hold its ends
    if(ex.load==='hip'){const c=RB.hip=o.p.clone().lerp(o.s,.06).addScaledVector(bodyF(o.p,o.s).normalize(),18.5);for(const [s,w,z] of [['N','w',16.5],['F','w2',-16.5]]){const g=RB.grip[s].p;o[w].x+=c.x-g.x;o[w].y+=c.y+2.5-g.y;o[w].z+=z-g.z}poseBody(ex,P,o,F0)}
  }
  function holdReal(ex,o){
    if(!ex.load)return;const {N,F}=RB.grip,Y1=new T.Vector3(0,1,0),mid=N.p.clone().add(F.p).multiplyScalar(.5);
    if(ex.load==='db')for(const [g,q] of [[props.dbN,N],[props.dbF,F]]){g.position.copy(q.p);g.quaternion.setFromUnitVectors(Y1,q.d)}
    else{const g=ex.load==='bar'?props.bar:props.dbN;g.position.copy(ex.load==='hip'?RB.hip:mid);g.quaternion.setFromUnitVectors(Y1,Zax)}
  }
  function frame(view,aspect){
    const k=view.id+'|'+aspect.toFixed(2);if(view._fitK===k)return view._fit;
    const ex=view.ex,box=new T.Box3(),n=view.F.length;
    for(let i=0;i<n;i++)for(let s=0;s<8;s++){const o=joints(view.poseAt(i,s/8),ex);for(const kk in o)box.expandByPoint(o[kk].clone().multiplyScalar(.01));
      if(RB.on)box.expandByPoint(o.h.clone().addScaledVector(o.h.clone().sub(o.s).normalize(),14).multiplyScalar(.01))}
    if(ex.prop==='chair'){const [cx,h]=chairOf(ex,view.F[0]);for(const x of [cx-20,cx+20])for(const y of [0,h])box.expandByPoint(new T.Vector3(x,y,0).multiplyScalar(.01))}
    for(const [x,y,z] of ex.see||[])box.expandByPoint(V3(x,y,z).multiplyScalar(.01));
    box.expandByScalar(ex.load?.17:.11);if(ex.load&&/ShoulderPress/.test(ex.id))box.max.y+=.12;box.min.y=Math.min(box.min.y,0);
    const low=box.max.y<1.0,dir=(ex.cam?new T.Vector3(...ex.cam):/^(dbShoulderPress|dbCurl|dbHammer|bandCurl|bandCurlSlow)$/.test(ex.id)?new T.Vector3(1,.2,.62):ex.id==='tyson'?new T.Vector3(.13,.22,1):
      ex.view==='front'?new T.Vector3(1,.24,.42):low?new T.Vector3(.5,.4,1):new T.Vector3(.5,.18,1)).normalize();
    const c=box.getCenter(new T.Vector3()),fwd=dir.clone().negate(),right=new T.Vector3().crossVectors(fwd,new T.Vector3(0,1,0)).normalize(),up=new T.Vector3().crossVectors(right,fwd);
    let hw=0,hh=0,hd=0;for(let i=0;i<8;i++){const p=new T.Vector3(i&1?box.max.x:box.min.x,i&2?box.max.y:box.min.y,i&4?box.max.z:box.min.z).sub(c);hw=Math.max(hw,Math.abs(p.dot(right)));hh=Math.max(hh,Math.abs(p.dot(up)));hd=Math.max(hd,Math.abs(p.dot(fwd)))}
    const tv=Math.tan(15*Math.PI/180),dist=Math.max(hh/tv,hw/(tv*aspect))+hd*.6;
    view._fitK=k;view._fit={pos:c.clone().addScaledVector(dir,dist),c,low};return view._fit;
  }
  const sz=new T.Vector2();
  function render(view,P){
    if(RB.state==='loading'&&performance.now()-RB.t0<4000){if(!view.active&&!STILLS.includes(view))STILLS.push(view);return}
    const cv=view.cv,w=cv.clientWidth,h=cv.clientHeight;if(!w||!h)return;
    let dpr=Math.min(2,window.devicePixelRatio||1);if(w*h*dpr*dpr>1.6e6)dpr=Math.sqrt(1.6e6/(w*h));
    const W=Math.max(1,Math.round(w*dpr)),H=Math.max(1,Math.round(h*dpr));
    if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H}
    renderer.getSize(sz);if(sz.x!==W||sz.y!==H)renderer.setSize(W,H,false);
    applyEx(view.ex);pose(view.ex,P,view.F[0]);
    const top=Math.round(Math.min(H*.3,(view.top||0)*dpr)),fh=H-top;cam.aspect=W/fh;
    if(top)cam.setViewOffset(W,fh,0,-top,W,H);else cam.clearViewOffset();
    const f=frame(view,W/fh);cam.updateProjectionMatrix();cam.position.copy(f.pos);cam.lookAt(f.c);
    pool.position.set(f.c.x,.002,f.c.z);pool.scale.setScalar(f.low?3.2:2.4);
    if(scene.fog){const d=cam.position.length();scene.fog.near=d+1.4;scene.fog.far=d+7}renderer.render(scene,cam);view.ctx.drawImage(renderer.domElement,0,0);
  }
  // three small pictures of the body (front, back, legs) with the working muscles lit
  const CARDS={},FRONT=['chest','abs','obliques','shoulders','biceps','forearms'],LEGS=['quads','hamstrings','calves','glutes'];
  function cards(mus){
    if(RB.state==='loading')return null;
    const key=mus.p.join()+'|'+mus.s.join();if(CARDS[key])return CARDS[key];
    const ex={...EX.latRaise,id:'card',load:null,band:null,gear:null,mus},F=parsePose(EX.latRaise.frames[0],ex),P=solve(F,F,0,ex),W=132,H=132,old=scene.fog,legsBack=LEGS.slice(1).includes(mus.p.find(k=>LEGS.includes(k)));
    renderer.setSize(W,H,false);cam.aspect=1;cam.clearViewOffset();scene.fog=null;scene.background.setHex(0x12141b);floor.visible=pool.visible=false;curEx=null;applyEx(ex);pose(ex,P,F);bands.forEach(b=>b.visible=false);
    const c=o=>{const v=document.createElement('canvas');v.width=W;v.height=H;const [x,y,z,d]=o;cam.position.set(x*d,y+.05,z*d);cam.lookAt(0,y,0);cam.updateProjectionMatrix();renderer.render(scene,cam);v.getContext('2d').drawImage(renderer.domElement,0,0);return v.toDataURL('image/jpeg',.88)};
    const dir=x=>[x*Math.cos(.28),Math.sin(.28)];const a=dir(1),b=dir(-1),l=legsBack?b:a;
    const pics=[c([a[0],1.28,a[1],1.75]),c([b[0],1.28,b[1],1.75]),c([l[0],.56,l[1],2.05])];
    scene.fog=old;scene.background.setHex(0x0b0d12);floor.visible=pool.visible=true;curEx=null;
    const m=mus.p[0];return CARDS[key]={pics,on:LEGS.includes(m)?2:FRONT.includes(m)?0:1};
  }
  // the colours above are written as screen colours; without this step the skin looks like plaster and the shorts look grey
  {const mats=new Set([glowP,glowS]);scene.traverse(m=>{if(m.isMesh)mats.add(m.material)});
    mats.forEach(m=>{if(m.isMeshStandardMaterial){m.color.convertSRGBToLinear();m.envMapIntensity*=.5}});floor.material.roughness=1}
  loadBody().catch(()=>{RB.state='none'}).then(()=>{for(const f of FIGS){f._fitK=null;if(!f.active&&!STILLS.includes(f))STILLS.push(f)}});
  return {render,scene,renderer,RB,cards};
}

class View3D{
  constructor(cv,id){this.cv=cv;this.ctx=cv.getContext('2d');this.active=true;this.t0=performance.now();this.set(id);FIGS.add(this)}
  set(id){if(this.id===id)return;this.id=id;this.ex=EX[id];this.F=this.ex.frames.map(a=>parsePose(a,this.ex));this._fitK=null;this.t0=performance.now()}
  // four parts of every rep: lower, pause, lift, pause (0 = lifted or squeezed position, 1 = stretched position)
  poseAt(part,u){const A=this.F[0],B=this.F[1],f=part===0?u:part===1?1:part===2?1-u:0,P=solve(A,B,f,this.ex);if(this.ex.toe)P.toe=this.ex.toe[0]+(this.ex.toe[1]-this.ex.toe[0])*f;return P}
  // which part of the rep a moment belongs to; seconds counted from t0
  at(now){const t=this.ex.tempo,rep=t[0]+t[1]+t[2]+t[3];let x=Math.max(0,(now-this.t0)/1000);const n=Math.floor(x/rep);x-=n*rep;
    const order=this.ex.first==='lift'?[2,3,0,1]:[0,1,2,3];for(const p of order){if(x<t[p])return {part:p,u:x/t[p],left:t[p]-x,rep:n};x-=t[p]}return {part:order[3],u:1,left:0,rep:n}}
  draw(now){const a=this.at(now),e=.5-.5*Math.cos(Math.PI*a.u);E3.render(this,this.poseAt(a.part,RM?Math.round(a.u):e));this.now=a}
  still(){E3.render(this,this.poseAt(0,this.stillAt==null?.0:this.stillAt))}
}
const FIGS=new Set(),STILLS=[];
let E3=null;
try{if(window.THREE)E3=make3D()}catch(e){E3=null}
(function loop(now){requestAnimationFrame(loop);
  if(STILLS.length){const v=STILLS.shift();try{v.cv.isConnected&&v.still()}catch(e){}}
  if(E3)for(const f of FIGS)if(f.active&&f.cv.isConnected)try{f.draw(now)}catch(e){}})(performance.now());
