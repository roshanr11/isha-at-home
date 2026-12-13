import * as T from 'three'
import {Forms,PI,stone,dark,black,bronze,gold,brick,surface,pavers,shade,tile,random,texture} from './forms'
const clay=surface('plaster',0xfff3d9),tiles=surface('brick',0xe4a989),ashlar=surface('basalt'),ebony=surface('',0x170f0b),cream=surface('granite')
cream.color.multiplyScalar(1.3)
const lampFire=new T.MeshBasicMaterial({color:0xffda76})
function diya(f:Forms,x:number,y:number,z:number,h:number){
 f.lathe(bronze,x,y,z,[[0,0],[.2,0],[.21,.05],[.15,.09],[.13,.15],[.065,.17],[.042,h-.27],[.104,h-.24],[.057,h-.18],[.20,h-.1],[.235,h],[.21,h],[.07,h-.063],[0,h-.06]],16)
 f.post(gold,x,y+h+.03,z,.051,.25,0,12)
 for(let i=0;i<6;i++)f.ball(lampFire,x+.212*Math.cos(i*PI/3),y+h+.034,z+.212*Math.sin(i*PI/3),.016,.045,.016,7)
}
function column(f:Forms,x:number,y:number,z:number,h:number,w:number){
 f.box(dark,x,y+.095,z,w*1.68,.19,w*1.68)
 f.box(stone,x,y+.23,z,w*1.42,.10,w*1.42)
 f.box(stone,x,y+.42,z,w*1.18,.32,w*1.18)
 f.box(dark,x,y+.63,z,w*1.23,.11,w*1.23)
 f.post(stone,x,y+h/2+.08,z,w*.604,h-1.13,w*.536,8).rotation.y=PI/8
 f.box(dark,x,y+h-.45,z,w*1.13,.13,w*1.13)
 f.post(stone,x,y+h-.28,z,w*.83,.27,w*1.17,4).rotation.y=PI/4
 f.box(stone,x,y+h-.084,z,w*1.93,.17,w*1.55)
}
function dome(){
 const f=new Forms()
 // Rise over the shoulder, not a spherical cap. Elliptic section pending surveys.
 const profile=Array.from({length:53},(_,i)=>{const a=i/52*PI/2;return new T.Vector2(11.62*Math.cos(a),1.84+7.98*Math.sin(a))})
 const port=.172
 const inner=surface('brick',0xebcfaf);inner.side=T.BackSide
 const outer=surface('plaster',0xffe5cc)
 for(const [mat,scale] of [[outer,1],[inner,.962]] as const){
  const low=profile.slice(0,7),high=profile.slice(6)
  for(const geo of [new T.LatheGeometry(low,132,port,PI*2-2*port),new T.LatheGeometry(high,144)]){
   f.add(tile(geo,mat===inner?33:9,mat===inner?5:1),mat).scale.set(scale,1,scale)
  }
 }
 const ring=(r:number,y:number,h:number,m:T.Material)=>{
  const geom=new T.CylinderGeometry(r,r,h,136,1,true,port,PI*2-2*port)
  f.add(tile(geom,24,h/2),m,0,y,0)
 }
 const lining=ashlar.clone();lining.side=T.BackSide
 ring(11.59,.92,1.84,ashlar);ring(11.12,.92,1.84,lining)
 for(const [h,r,d] of [[.19,11.84,.38],[1.66,11.72,.13],[1.8,11.84,.16],[1.94,11.74,.12],[2.06,11.67,.15]])ring(r,h,d,h<1.9?dark:clay)
 const recess=ebony.clone();recess.side=T.DoubleSide
 for(let i=1;i<27;i++){
  const a=(i+.5)*PI/14
  for(const radius of [11.62,11.02]){
   const tri=new T.BufferGeometry().setFromPoints([new T.Vector3(-.38,2.065,0),new T.Vector3(.38,2.065,0),new T.Vector3(0,2.94,-.049)])
   tri.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,.5,1],2));tri.computeVertexNormals()
   f.add(tri,recess,Math.sin(a)*radius,0,Math.cos(a)*radius).rotation.y=a
  }
  // Shallow dark bays behind the piers, as seen through the opening.
  f.box(recess,Math.sin(a+PI/28)*10.98,.91,Math.cos(a+PI/28)*10.98,1.25,1.13,.10).rotation.y=a+PI/28
  f.box(ashlar,Math.sin(a)*10.94,.84,Math.cos(a)*10.94,.51,1.68,.48).rotation.y=a
 }
 const cap=gold.clone();cap.emissive.set(0xddac35)
  f.post(cap,0,9.91,0,.56,.21);f.lathe(cap,0,10,0,[[0,0],[.64,0],[.58,.17],[.48,.19],[.48,.63],[.34,.92],[0,1.08]])
 f.post(cap,0,11.11,0,.14,.74,.005)
 f.ball(lampFire,0,11.19,.034,.055)
 return lit(f.finish(),1)
}
export function stambha(){
 const f=new Forms()
 for(let i=0;i<4;i++)f.box(i<3?dark:stone,0,.1+i*.17,0,3.72-i*.52,.17,3.72-i*.52)
 f.post(cream,0,2.9,0,.556,4.47,.49,8)
 for(const y of [.72,.85,4.85,5.04])f.post(stone,0,y,0,.646,.11,.65,8)
 f.post(cream,0,5.21,0,.62,.28,.34,8)
 for(const s of [-1,1])diya(f,s*.86,.68,.74,.9)
 const g=f.finish();g.scale.y=.79;g.position.z=36.6;return g
}

// Procedural pools of indirect and lamp light in local metres, evaluated before tone mapping.
// All Forms geometry here has its transforms baked into the vertex positions.
export const illumination={value:1}
const irradiance=location.pathname==='/cycles-capture'?new T.Texture():texture('arcade')
irradiance.colorSpace=T.NoColorSpace
irradiance.wrapS=irradiance.wrapT=T.ClampToEdgeWrapping
function lit(group:T.Group,shell=0){
 group.traverse(obj=>{
  if(!(obj instanceof T.Mesh)||!(obj.material instanceof T.MeshStandardMaterial))return
  const m=obj.material=obj.material.clone()
  m.customProgramCacheKey=()=> 'arcade'+shell
  m.onBeforeCompile=(shader:T.WebGLProgramParametersWithUniforms)=>{
   shader.uniforms.lamp=illumination
   shader.uniforms.irradianceAtlas={value:irradiance}
   shader.vertexShader='varying vec3 local; varying vec3 axisNormal;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n local=position; axisNormal=normal;')
   shader.fragmentShader='varying vec3 local; varying vec3 axisNormal; uniform float lamp; uniform sampler2D irradianceAtlas;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
    float x=abs(local.x),z=local.z,y=local.y;
    float dz=mod(z-14.65+2.775,5.55)-2.775;
    float key=exp(-.27*pow(abs(x-6.5),2.)-.33*dz*dz);
    float relief=exp(-.3*pow(abs(y-2.1),2.)-.48*dz*dz)*smoothstep(7.,8.,x);
    float contact=clamp(.31+1.8*length(vec2(max(0.,abs(x-3.04)-.19),max(0.,abs(dz)-.19)))+max(0.,y-.24),0.,1.);
    float ao=(1.-.51*exp(-max(0.,3.44-y)*3.)*step(2.8,x))*(1.-.55*exp(-abs(x-8.65)*2.)*exp(-abs(y-.24)*2.));
    ao*=1.-.52*exp(-abs(x-2.82)*6.)*step(y,.15);
    float pool=.22+key*1.18+relief*1.25+.135*exp(-x*.36)+.12*exp(-.3*abs(z-18.));
    if(x>7.9 && y>.7) pool*=.66;
    if(y<.28) pool*=1.42+.15*sin(x*1.5+z*.47);
    if(y>3.35 && x>3.27){pool+=1.67;ao=.87;}
    if(x>2.9 && x<3.34 && y>.23) pool*=2.02;
    if(z<10.7 && x>3.) pool*=.035;
    if(z<11.5 && x<7.9) pool+=1.9;
    
    if(y>3.35)pool*=.52;
    pool+=.26*exp(-.17*abs(z-10.))*step(x,1.63);
    vec3 glow=vec3(1.,.53,.217);
    if(z<12.4 && x>2.9 && x<7.9) pool*=.19;
    if(z<12.4 && x<2.9) pool*=.47;
    if(x<3.2 && y<.23) glow=vec3(1.,.42,.20);
    if(x>3.2 && x<8.68 && y<.31) pool*=1.88;
    if(x>8.08 && x<8.63 && y>.55) pool=2.64;
    if(x>8.65) glow=vec3(.59,.65,.59);
    if(y>3.37 && x>3.)glow=vec3(.9,.46,.27);
    if(x>2.8 && y>.3 && y<3.68 && x<3.46)
      glow*=vec3(.67,.72,.78)*(.93+.55*axisNormal.x*sign(local.x));
    if(x>3.31 && y>3.78)pool=1.4;
    if(${shell}.>.5){
     ao=1.-.43*exp(-abs(y-1.87)*1.5);
     pool=(0.52+1.3*smoothstep(2.,10.,y)+1.23*exp(-.06*(x-6.)*(x-6.)))*(.62+.38*smoothstep(0.,4.,z));
     glow=vec3(1.27,1.12,.63);
    }
    vec3 albedo=diffuseColor.rgb;
    if(y<.29)albedo=mix(albedo,vec3(.31,.18,.102),.63);
    if(y>3.76 && x>3.28 && x<8.62) albedo=mix(albedo,vec3(.36,.24,.16),.58);
    if(x>8.63 && y>.7)albedo=mix(albedo,vec3(.32,.16,.09),.68);
    if(${shell}.>.5 && y>3.)albedo=mix(albedo,vec3(.54,.32,.13),.65);
    if(z<8. && y<4.6 && ${shell}.<.5)albedo=diffuseColor.rgb;
    if(z<0. && ${shell}.>.5)albedo=diffuseColor.rgb;
    if(z<0. && ${shell}.>.5 && y>2.)glow=vec3(1.58,.9,.54);
    if(y>.3 && z>9.85 && z<13.25 && x<1.9 && y<3.2 && ${shell}.<.5){
       pool=.24*exp(-abs(z-10.)*.34);
       glow=vec3(.93,.47,.22);
    }
    if(z>10. && z<14.9 && y<.34 && x<1.622 && ${shell}.<.5) {
     ao*=.85-.59*smoothstep(10.,14.,z);
    }
    if(z<2. && z>-2. && x<1.47 && y>.42) {
      pool*=.36;
      if(y<1.46) pool*=.34+.68*smoothstep(.73,1.,abs(fract((y-.038)/.151)-.5)*2.);
      else if(albedo.r<.1) albedo+=vec3(.13,.051,.017)*pow(max(axisNormal.y,0.),4.);
    }
    if(${shell}.>.5 && z<0. && y>2.){
      pool*=2.34;
      glow=vec3(1.75,.87,.28);
    }
    if(y>.309 && y<.339 && z<14.2 && x<1.6 && ${shell}.<.5) {
      float seam=min(abs(fract((z+.16)*.63)-.5),abs(fract(x*.83)-.5));
      ao*=.68+.32*smoothstep(.0,.009,seam);
      pool*=1.25;
    }
    if(z<10.7 && x>3. && y>.39 && ${shell}.<.5)pool=.22;
    if(${shell}.<.5){
      if(y>3.77 && x>3.38 && x<8.7) pool=1.03;
      if(y>3.48 && y<3.78 && x>3.31 && x<8.59) {pool=.65;albedo+=vec3(.062,.035,.024);}
      if(x>8.64 && y>.8)pool*=1.62;
      if(z>12. && x<2.82 && y<.1)pool*=.96+.44*exp(-abs(z-23.)*.28);
      // Wall wash and reflected amber light soften the bays.
      pool+=.9*exp(-.44*(y-2.12)*(y-2.12)-.46*(dz-.25)*(dz-.25)-3.*abs(x-8.66));
      if(y>.27 && y<3.48 && z>13.4 && x>2.6 && x<3.45){
       pool=.84+.67*exp(-.02*(z-19.)*(z-19.));
       glow=vec3(.94,.63,.35)*(.71+.44*axisNormal.x*sign(local.x));
      }
      if(y<.27 && x<2.85) {
        float seam=min(abs(fract((z+.16)*.47)-.5),abs(fract(x*.53)-.5));
        ao*=.78+.22*smoothstep(.0005,.004,seam);
        float reflection=exp(-1.7*abs(x-2.25)+.0);
        pool+=.25*reflection*exp(-.12*abs(z-26.));
      }
      if(z>12.1 && z<13.65 && x<2.5 && y<3.17)pool*=1.4;
    }
    if(${shell}.>.5) {
     glow=vec3(1.35,.92,.36);
     pool*=.81+.08*sin(local.x*.6)+.08*cos(z*.81);
    }
    if(x>8.1 && x<8.64 && y>.56)albedo*=.54+.83*max(0.,axisNormal.y+.34);
    
    if(y<.27 || ${shell}.>.5) albedo=mix(albedo,vec3(.31,.238,.178),.11);
    if(x>8.11 && x<8.55 && y>.67) ao*=.73+.25*dot(axisNormal,normalize(vec3(.12,.95,.15)));
    if(x<2.75 && z>13. && y<.13){
      outgoingLight*=.76;
      pool*=.75*(1.-.21*smoothstep(24.,32.,z));
    }
    if(z>10. && z<13.3 && x<1.9 && y>.35 && ${shell}.<.5){
     pool*=.35+.5*max(0.,12.5-z);
     outgoingLight*=.05+.24*smoothstep(10.,13.,z);
    }
    if(z<.85 && z>-.85 && y>1.38 && x<.58 && y<4.5 && albedo.r<.055){
      float edge=pow(1.-abs(normal.z),3.);
      outgoingLight+=vec3(.82,.474,.2)*(edge*.26+.38*pow(max(0.,normal.y),12.)+.019);
    }
    if(${shell}.<.5 && y>=3.786 && x>=3.29 && x<8.61 && z>10.6){
      pool=.88;albedo=mix(albedo,vec3(.52,.25,.115),.69);
    }
    
    if(${shell}.<.5 && z>10. && z<34.){
      bool floorFace=y<.267 && x<8.7;
      bool wallFace=x>8.66 && x<8.71 && y>.25 && y<3.74;
      if(floorFace || wallFace) {
        float u=floorFace?(local.x+9.)/.0375:(local.x>0.?576.:480.)+y*24.;
        vec3 irradiance=textureLod(irradianceAtlas,vec2(u/672.,1.-(z-10.)/24.),0.).rgb;
        float fade=smoothstep(10.,12.,z)*smoothstep(0.,1.2,34.-z);
        float proximity=irradiance.r;
        float direct=irradiance.g;
        float openSky=irradiance.b;
        float scatter=.12+.88*proximity;
        float lights=wallFace?.32+1.29*direct:.29+direct*2.27+openSky*.16;
        pool=mix(pool,lights,fade*.78);
        ao*=mix(1.,scatter*scatter,fade);
        if(!wallFace && x>2.82)glow=vec3(1.,.62,.27);
        else if(wallFace)glow=vec3(.87,.55,.32);
        else {glow=vec3(.95,.49,.14);outgoingLight*=.47;}
        outgoingLight*=mix(1.,.63+.52*openSky,fade);
      }
    }
    if(${shell}.<.5 && y<.34 && z>10. && z<14.75 && x<1.75){
      albedo+=vec3(.15,.085,.041);glow=vec3(.95,.36,.104);pool+=.49;
    }
    if(${shell}.<.5 && y>.4 && y<2.8 && abs(x-1.75)<.25 && z>10. && z<13.6)
      outgoingLight+=lamp*vec3(.058,.019,.006)*max(0.,(12.8-z)*.41);
    if(${shell}.<.5 && y>2.75 && y<4.67 && z>12.3 && abs(x)<1.26)
      outgoingLight+=lamp*vec3(.021,.008,.004)*(.68+.32*axisNormal.y);
    // Warmer bounce from the gallery lamps than from the sky.
    if(${shell}.<.5){
     float litBay=exp(-.053*(z-18.)*(z-18.));
     if(y<.28 && x>2.83 && x<8.68 && axisNormal.y>.8){
      pool*=.79+1.25*key;
      ao*=.48+.52*smoothstep(2.8,4.8,x);
      glow=vec3(1.24,.69,.29);
      albedo=mix(albedo,vec3(.53,.399,.244),.49);
     }
     if(y<.12 && x<2.83 && z>13.){
      pool*=1.27+.46*litBay;
      float shaftShadow=exp(-1.65*abs(dz+.53)-.88*max(0.,1.36-x));
      ao*=1.-.57*lamp*shaftShadow;
      glow=vec3(1.29,.46,.17);
     }
     if(y>.22 && y<3.76 && x>2.78 && x<3.43 && z>13.){
      glow*=vec3(1.19,.79,.69);
      pool*=1.32+.36*axisNormal.x*sign(local.x);
      outgoingLight*=1.-.68*lamp;
     }
     if(z<11.17 && y>.28 && y<.38 && axisNormal.y>.8){
      pool=2.86-1.97*exp(-.44*(x*x+z*z));
      glow=vec3(1.2,.448,.093);
      outgoingLight*=.46;
     }
     if(z>=10. && z<14.66 && y<.34 && x<1.72 && axisNormal.y>.8){
       pool=1.16+1.9*exp(-.26*(z-10.6)*(z-10.6));
       ao*=.41+.59*smoothstep(0.,.73,1.63-x);
       if(z>10.51 && z<10.991)ao*=.3;
       glow=vec3(1.16,.394,.102);
     }
     if(z>10. && z<13.3 && x<1.91 && y>1.68 && y<3.1){
       pool+=.62*exp(-.72*(z-10.)*(z-10.));
     }
     if(x>8.65 && y>.68 && y<3.9){
       pool*=1.64;
       glow=vec3(1.12,.49,.166);
     }
     if(z>13. && y>3.43 && x>2.79 && x<8.72)glow=vec3(1.,.465,.26);
     if(z<2. && z>-2. && x<1.48 && y>.42)pool*=1.32;
     if(y<.36 && axisNormal.y<.5){
       if(z>10. && z<14.3 && x<1.94)pool=.16;
       if(x>2.83 && x<8.77 && z>10.)pool=.29;
     }
     if(x<.62 && z<.8 && z>-.8 && y>3.91)
       outgoingLight+=lamp*vec3(2.6,1.26,.53)*pow(max(0.,dot(axisNormal,normalize(vec3(-.46,1.,.47)))),8.);
     if(z>10. && z<13.3 && x<2.7 && y>1.68 && y<3.18)pool+=.09;
     if(z>10. && z<13.3 && x<2.7 && y<1.68 && x>1.56)pool*=.57;
    }else if(z<0.){
      glow*=vec3(1.68,.96,.73);
      pool*=.96+1.12*smoothstep(3.,8.,y);
    }
    outgoingLight=(outgoingLight+lamp*albedo*glow*pool)*ao*contact;
    #include <opaque_fragment>`)
  }
 })
 return group
}
function reliefs(f:Forms,s:number,z:number,seed:number){
 const r=random(seed),c=s*8.49
 f.box(cream,c,1.77,z,.16,1.84,2.51)
 for(const edge of [-1,1]){
  f.box(stone,c-.09*s,1.77+edge*.885,z,.11,.09,2.55)
  f.box(stone,c-.09*s,1.77,z+edge*1.22,.11,1.78,.085)
 }
 // Anonymised bas-relief studies of seated yogis beneath trees.
 // The Tamil account supplies the subject and number, not individual poses.
 const P=(u:number,h:number,b=.145)=>[c-s*b,1.75+h,z+u]
 const carve=(u:number,h:number,w:number,v:number,depth=.102,ax=0)=>{
  const [x,y,k]=P(u,h)
  f.ball(cream,x,y,k,depth,v,w,12).rotation.x=ax
 }
 const curve=(pts:number[][],radius:number)=>f.rope(cream,pts.map(([u,h])=>P(u,h,.115)),radius)
 const u=(r()-.5)*.6
 carve(u,.055,.209,.354)
 carve(u,.475,.141,.158,.127)
 carve(u+.028,.615,.084,.084)
 carve(u,-.304,.419,.118,.145,.12)
 carve(u,-.375,.408,.096,.154,-.15)
 for(const d of [-1,1]){
  curve([[u+d*.119,.29],[u+d*.256,.134],[u+d*.321,-.098],[u+.232*d,-.24]],.06)
  curve([[u+d*.114,-.32],[u-.322*d,-.221],[u-.389*d,-.277]],.053)
  curve([[u+d*.52,-.56],[d*.75,-.22],[d*.79,.32],[d*.58,.56],[d*.27,.67]],.047)
  for(let i=0;i<22;i++){
   const t=r()*1.49
   carve(d*(.92-.35*Math.pow(t,3)*.33)+r()*.169,t*.73-.36,.062,.13,.066,d*(r()*.92+.17))
  }
 }
 curve([[-1.1,-.6],[-.35,-.56],[.52,-.61],[1.1,-.58]],.047)
 f.box(cream,c-.3*s,.53,z,.15,.65,.33).rotation.z=-s*.24
}
function threshold(f:Forms){
 // Voussoirs on the shallow segmental arch
 const k=22
 for(let j=0;j<k;j++){
  const a=(j/k-.5)*1.87,b=((j+1)/k-.5)*1.87,t=(a+b)*.5
  for(const [r,h,m] of [[2.76,.3,stone],[2.97,.11,dark],[3.14,.2,stone]] as const){
   const block=f.box(m,r*Math.sin(t),.71+r*Math.cos(t),13.88,(r+.06)*(b-a)-.009,h,.93)
   block.rotation.z=-t
  }
 }
 for(const s of [-1,1]){
  f.box(ashlar,s*2.61,1.46,13.89,.83,2.4,.87)
  f.box(dark,s*2.61,2.51,13.89,.93,.17,1.04)
  for(let j=0;j<7;j++)f.box(stone,s*2.64,.47+j*.28,13.93,.86,.257,.91)
  f.ball(black,s*1.45,3.77,13.81,.64,.253,.43)
  f.box(ashlar,s*2.45,1.61,12.13,.75,2.9,3.1,1.56)
 }
 f.lathe(black,0,3.91,13.85,[[0,0],[.77,0],[.81,.16],[.58,.19],[.55,.54],[.31,.97],[0,.99]])
 for(let j=-3;j<=3;j++){
  const x=.338*j,h=5.11-.037*j*j
  f.rope(black,[[0,3.9,13.85],[x*.42,4.39,13.87],[x*.89,h-.05,14],[x,h,14.28]],.168)
  f.ball(black,x*.973,h,14.27,.312,.37,.258).rotation.z=-j*.205
 }
}
// Reconstruct only the visible axis from the approach and threshold references.
function glimpse(f:Forms){
 const copper=surface('',0xb36c37,.49,.51)
 const cloth=surface('',0xebd197)
 // Avoid polar UV compression on the circular floor and model a shallow threshold.
 const paving=surface('granite')
 paving.color.multiplyScalar(1.85)
 const floor=new T.CircleGeometry(11.12,112);tile(floor,8,8)
 f.add(floor,paving,0,.322,0).rotation.x=-PI/2
 f.box(paving,0,.163,12.52,3.35,.31,3.65,2.9)
 f.box(stone,0,.33,10.78,3.25,.055,.38)
 for(let i=-7;i<=7;i++)f.post(stone,i*.21,.356,10.78,.087,.012,.091,12)
 for(const s of [-1,1]){
  // A reveal of dark coursed stone just inside the arch, with a lighter spring line.
  for(let i=0;i<5;i++){
   const span=.705
   for(let j=0;j<5;j++){
    const z=10.36+j*span+.23*(i%2)
    f.box(stone,s*(1.832+.009*Math.cos(i*11+j)),.488+i*.273,z,.42,.268,span-.008,.94)
   }
  }
  f.box(stone,s*1.87,1.842,11.55,.53,.39,3.25)
  
 }
 for(let i=0;i<7;i++)f.lathe(copper,0,.46+.151*i,0,[[1.31,-.074],[1.39,-.062],[1.43,-.033],[1.44,.016],[1.42,.052],[1.33,.074],[0,.078]],52)
 f.lathe(black,0,1.32,0,[[0,0],[.57,0],[.57,2.57],[.54,2.75],[.45,2.92],[.27,3.06],[0,3.12]])
 for(let j=0;j<6;j++)f.post(gold,0,1.57+.408*j,0,.579,.022)
 f.post(cloth,0,2.16,0,.585,.091)
 f.box(cloth,0,1.79,.6,.19,.79,.061)
 for(const s of [-1,1]){
  diya(f,s*1.08,.33,1.75,.85)
  f.box(ashlar,s*2.36,1.72,11.37,1.36,3.02,1.32,1.57)
  f.box(ashlar,s*4.85,1.99,10.48,3.7,3.53,.5)
  f.box(dark,s*4.64,1.89,11.13,3.29,3.25,.37)
  f.box(ebony,s*4.59,1.56,11.34,2.76,2.61,.085)
  f.box(ashlar,s*2.6,1.83,12.67,.7,3.12,.81,1.4)
 }
 // Segmented masonry intrados, with a shallower opening on the approach side.
 for(let course=0;course<7;course++){
  const z=10.26+course*.418,rise=1.008-course*.076
  const arch=(a:number)=>[1.71*Math.sin(a),1.89+rise*Math.cos(a)]
  for(let i=0;i<24;i++){
   const a=i*PI/24-PI/2,b=a+PI/24
   const [ax,ay]=arch(a),[bx,by]=arch(b)
   const angle=Math.atan2(by-ay,bx-ax)
   const m=stone
   f.box(m,(ax+bx)/2-.106*Math.sin(angle),(ay+by)/2+.106*Math.cos(angle),z,
    Math.hypot(bx-ax,by-ay)+.014,.221,.417,.73).rotation.z=angle
  }
 }
 f.box(ashlar,0,3.32,11.48,3.7,.736,1.72)
 for(let j=-4;j<=4;j++)f.ball(lampFire,j*.137,.84,1.94,.028,.069,.028,9)
 f.rope(bronze,[[-1.11,.81,1.82],[0,.635,1.89],[1.11,.81,1.82]],.031)
 f.rope(gold,[[-.61,.84,1.89],[0,.799,1.95],[.61,.84,1.89]],.016)
 for(let j=-14;j<=14;j++)f.ball(gold,j*.042,1.68-.59*Math.pow(Math.abs(j/14),1.25),1.463,.045,.047,.05,7)
 f.box(black,0,.539,1.78,1.29,.09,.6)
 for(const d of [-1,1]){
  f.post(bronze,d*1.09,.86,1.78,.087,1.11,.075,10)
  f.rod(bronze,[d*1.09,1.24,1.78],[d*.60,.811,1.95],.039)
 }
 f.rope(gold,[[-1.11,.9,1.76],[0,.49,1.8],[1.11,.9,1.76]],.015)
}
export function sanctuary(){
 const f=new Forms()
 const slab=surface('granite'),wood=surface('bark',0x573727),wall=surface('clay')
 slab.color.multiplyScalar(1.36)
 f.box(slab,0,-.055,29.6,18,.15,36,3.6)
 f.box(pavers,0,-.053,61.4,10,.13,28.4,3.2)
 f.box(dark,0,.14,14.34,5.8,.24,1.52)
 f.box(stone,0,.27,14.34,5.8,.073,1.56)
 for(const s of [-1,1]){
  f.box(slab,s*5.83,.142,21.31,6,.235,22.02,3.6)
  f.box(stone,s*2.86,.14,21.31,.11,.235,22.02)
  f.box(wall,s*8.91,1.98,21.32,.46,3.9,22)
  f.box(ashlar,s*8.68,.52,21.32,.21,.54,22,2.71)
  f.box(wall,s*7.38,1.98,10.41,3.14,3.9,.33)
  for(let i=0;i<4;i++){
   const z=25.84-i*5.55
   f.box(stone,s*3.04,1.72,z,.375,2.94,.421)
   f.box(stone,s*3.04,3.30,z,.64,.44,.65)
   f.box(dark,s*3.04,3.071,z,.555,.061,.57)
   if(i<3)reliefs(f,s,[20.42,16.83,11.99][i],17+i*21+s)
  }
  f.box(stone,s*3.04,3.706,21.21,.41,.48,22.5)
  f.box(tiles,s*6.02,3.89,21.2,6.11,.16,22.5,2.82)
  for(let i=0;i<24;i++)f.box(wood,s*6.04,3.75,10.4+.935*i,5.72,.12,.11)
  f.box(wood,s*8.52,3.62,21.2,.24,.32,22.47)
  for(let i=0;i<3;i++)f.box(stone,s*6.06,.047+i*.043,32.91-i*.27,6.26,.086*(i+1),.3)
  f.box(ashlar,s*9.88,1.06,38,.65,2.12,19.8,2.75)
  f.box(stone,s*9.88,2.2,38,.8,.16,19.8)
  f.box(dark,s*9.88,.28,38,.96,.55,19.8)
  column(f,s*7.4,.017,39.15,3.75,.56)
 }
 glimpse(f)
 const gate=new Forms();threshold(gate)
 for(const piece of gate.group.children as T.Mesh[]){
  const crest=piece.position.y>3.7 || piece.geometry instanceof T.TubeGeometry || piece.geometry instanceof T.LatheGeometry
  piece.scale.multiply(new T.Vector3(crest?.64:.762,crest?1.02:.744,1))
  piece.position.x*=crest?.64:.762;piece.position.y=crest?(piece.position.y-3.91)*1.02+2.85:piece.position.y*.744;piece.position.z-=1.01
 }
 f.group.add(...[...gate.group.children])
 const g=lit(f.finish())
 g.add(dome())
 // Luminous finial and restrained halation, projected at their actual depths.
 const c=document.createElement('canvas');c.width=c.height=128
 const ctx=c.getContext('2d')!
 const grad=ctx.createRadialGradient(64,64,0,64,64,64)
 for(const [p,col] of [[0,'#fff9d0'],[.1,'#ffd975a3'],[.3,'#ffc34e33'],[1,'#ffaf4500']] as const)grad.addColorStop(p,col)
 ctx.fillStyle=grad;ctx.fillRect(0,0,128,128)
 const bloom=new T.CanvasTexture(c)
 for(const [x,y,z,w,h,alpha] of [[0,11.14,.64,2.4,2.4,.9],[0,11.14,.64,1.6,.051,.92],[0,11.14,.64,.058,1.4,.94],[0,.885,2.15,3.9,1.15,.69],[-6.52,1.28,18,6.7,4.9,.15],[6.52,1.28,18,6.7,4.9,.15]]){
  const mat=new T.SpriteMaterial({map:bloom,transparent:true,blending:T.AdditiveBlending,depthWrite:false})
  const glow=new T.Sprite(mat)
  glow.onBeforeRender=()=>{mat.opacity=alpha*illumination.value}
  glow.position.set(x,y,z);glow.scale.set(w,h,1);g.add(glow)
 }
 return g
}
export function core(){
 const f=new Forms()
 f.lathe(black,0,0,0,[[0,0],[.57,0],[.57,3.6],[.54,3.8],[.38,4.02],[0,4.14]])
 return f.finish()
}
