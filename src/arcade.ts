import { chamberLight } from './chamber'
import { specular, strength, viewSize } from './floor'
import * as T from 'three'
import { minerals } from './scans'
import { texture } from './forms'
import baked from './lighting.json'
import fit from '../data/gallery-fit.json'

// Lossless data textures. "bounce" stores one texel per non-indexed vertex
// in export order. The larger planar surfaces use metric UVs per fragment.
const stream = location.pathname === '/cycles-capture' ? new T.Texture() : texture('bounce')
const court = location.pathname === '/cycles-capture' ? new T.Texture() : texture('court')
for (const t of [stream, court]) {
  t.flipY = false
  t.colorSpace = T.NoColorSpace
  t.wrapS = t.wrapT = T.ClampToEdgeWrapping
  t.generateMipmaps = false
  t.minFilter = t.magFilter = t === stream ? T.NearestFilter : T.LinearFilter
}
const uniforms = `
varying vec3 bakedLight;
varying vec3 eyeLocal;
uniform sampler2D patchLighting;
uniform sampler2D mineral;
uniform sampler2D mirrorRadiance;
uniform float mirrorStrength;
uniform float lampRows;
uniform vec2 viewSize;
// Derivatives inside divergent branches are undefined. The caller computes
// the sample footprint unconditionally, before choosing a surface finish.
vec4 stoneSample(vec2 uvStone,float radius){
 return textureLod(mineral,uvStone,log2(max(1.,radius)));
}
float variation(vec2 p){
 vec3 m=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
 m+=dot(m,m.yzx+33.33);
 return fract((m.x+m.y)*m.z);
}
vec3 plate(vec3 c){return vec3(16.*c.r*c.r,2.25*c.g*c.g,c.b);}
`
export function assignLighting(group: T.Group) {
  let index = 0,
    offset = 0
  for (const o of group.children) {
    if (!(o instanceof T.Mesh)) continue
    const n = o.geometry.attributes.position.count
    o.userData.lightIndex = offset
    o.userData.aligned =
      n === baked.counts[index] && offset === baked.counts.slice(0, index).reduce((a, b) => a + b, 0)
    offset += n
    index++
  }
}
export function illuminate(shader: T.WebGLProgramParametersWithUniforms, o: T.Mesh, shell: number) {
  const layer = o.userData
  if (o.geometry.hasAttribute('bed')) {
    shader.vertexShader =
      'attribute vec4 bed; varying vec4 margins;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n margins=bed;')
    shader.fragmentShader = '#define SPLIT_STONE\n varying vec4 margins;\n' + shader.fragmentShader
  }
  if (!shell && !layer.aligned) return
  shader.uniforms.lampRows = chamberLight
  shader.uniforms.mirrorRadiance = specular
  shader.uniforms.mirrorStrength = strength
  shader.uniforms.viewSize = viewSize
  shader.uniforms.patchLighting = { value: court }
  shader.uniforms.vertexLighting = { value: stream }
  shader.uniforms.mineral = { value: texture('gneiss') }
  shader.uniforms.batchOffset = { value: layer.lightIndex || 0 }
  const vertex = `
    eyeLocal=transpose(mat3(modelMatrix))*(cameraPosition-modelMatrix[3].xyz);
    int idx=gl_VertexID+batchOffset;
    vec3 flux=texelFetch(vertexLighting,ivec2(idx%1024,idx/1024),0).rgb;
    bakedLight=vec3(flux.r*flux.r*16.,flux.g*flux.g*2.25,flux.b);
 `
  shader.vertexShader =
    'varying vec3 bakedLight; varying vec3 eyeLocal; uniform highp sampler2D vertexLighting; uniform highp int batchOffset;\n' +
    shader.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\n' + (shell ? 'bakedLight=vec3(0.); eyeLocal=transpose(mat3(modelMatrix))*(cameraPosition-modelMatrix[3].xyz);' : vertex),
    )
  shader.fragmentShader =
    uniforms +
    shader.fragmentShader
      .replace('float x=abs(local.x)', 'vec3 solar=outgoingLight; vec3 pixel=fwidth(local); float footprint=length(pixel)*766.; float x=abs(local.x)')
      .replace('#include <opaque_fragment>', (shell ? crown : gallery) + '\n outgoingLight=atmosphereInHall(outgoingLight,local,eyeLocal);\n #include <opaque_fragment>')
  minerals(shader)
}

const gallery = `
 // Grazing highlights across the dressed voussoirs and recessed split faces.
 if(z>9.94 && z<14.3 && y>.325 && x<2.76){
   vec2 coord=abs(axisNormal.x)>.64?local.zy:local.xy;
   float vein=stoneSample(coord*1.49,footprint*1.49).g;
   float salt=stoneSample(coord*.43,footprint*0.43).r;
   float ridges=stoneSample(coord*3.2,footprint*3.2).r;
   float rough=clamp(.19+vein*.98+salt*.51+ridges*.51,.46,1.62);
   float graze=clamp(dot(normalize(vec3(.14,.81,-.48)),axisNormal),-.5,.54);
   if(y<1.652 && x>1.36 && x<1.92 && z<13.31){
     // The recessed backing between the individual stones gets little light.
     outgoingLight*=mix(1.,.038,lamp);
   }else if(y>1.658 && y<3.17){
     float distanceIn=max(0.,z-10.36);
     outgoingLight*=rough*(1.+.26*graze)*vec3(.91,.46,.26)*exp(-distanceIn*.86);
     float overhead=smoothstep(1.8,2.72,y);
     float arc=atan(local.x/1.74,(y-2.024)/max(.4,1.-.237*(z-10.22)))*7.6394;
     vec2 bed=vec2(arc,(z-10.014)/.418);
     float seam=max(abs(fract(bed.x)-.5),abs(fract(bed.y)-.5));
     float archStone=(.71+.56*variation(floor(bed)))*(1.-.49*smoothstep(.441,.499,seam));
     float high=exp(-.94*distanceIn)*(.36+.64*overhead);
     outgoingLight+=lamp*vec3(.289,.087,.009)*rough*high*archStone;
     outgoingLight+=lamp*vec3(.097,.026,.005)*rough*archStone*overhead*exp(-1.44*x*x);
     outgoingLight*=vec3(1.49,1.13,.138);
     // Reflected light on the vaulted underside dies away at the lip.
     float underArch=exp(-1.44*distanceIn)*smoothstep(1.611,2.062,y);
     outgoingLight+=lamp*vec3(.153,.045,.001)*underArch*archStone*rough;
     outgoingLight+=lamp*vec3(.115,.034,.004)*exp(-.61*(z-10.))*rough;
   }
 }
 // The front rim and pier courses catch aisle light on the outward face.
 // Keep this independent of the dark inner surface of the same arch.
 if(z>12.26 && z<13.97 && x<2.795 && y>.316 && y<3.141) {
    float face=smoothstep(.21,.88,axisNormal.z);
    float inset=exp(-2.9*max(0.,13.46-z));
    float high=smoothstep(1.49,2.28,y);
    float cut=stoneSample(local.xy*.93,footprint*.92).r;
    float seam=stoneSample(local.xy*2.4,footprint*2.46).g;
    float contrast=.49+.69*cut+.81*seam;
    float hood=1.-.62*smoothstep(2.62,3.16,y)*exp(-2.02*x*x);
    float shade=exp(-2.8*max(0.,x-2.249));
    float block=clamp(.29+diffuseColor.r*2.85,.42,1.16);
    vec3 arch=vec3(.376,.131,.044)*contrast*hood*shade*(.61+.39*high);
    vec3 pier=mix(arch*.57,arch*1.23,inset)*block;
    float burn=smoothstep(12.65,13.19,z);
    vec3 base=outgoingLight*mix(1.,.12,burn);
    if(x<1.81 && y<2.34 && axisNormal.z<.31)base*=1.-.84*smoothstep(12.19,13.31,z);
    // Carved bands around the throat have a much lower albedo than
    // freshly split stone. Light from the inner floor reaches the soffit.
    float radial=length(vec2(x,y-.381));
    float rim=(1.-smoothstep(2.37,2.426,radial))*smoothstep(1.56,1.89,y);
    float line=exp(-96.*abs(radial-2.124))+exp(-88.*abs(radial-2.251));
    float bed=1.-.25*smoothstep(.432,.493,abs(fract(atan(x,y-.381)*11.8)-.5));
    float under=smoothstep(.21,.77,-axisNormal.y)*smoothstep(1.98,2.26,y);
    vec3 lip=vec3(.124,.034,.006)*under*contrast;
    pier*=mix(vec3(.942,.677,.509),vec3(.48,.348,.272),rim);
    pier*=1.-.51*line;
    vec3 returned=lip+face*pier*mix(1.,bed,smoothstep(1.86,2.33,y));
    // Exposure adapts toward the chamber as it occupies more of the
    // view. The outside face then falls into shadow beside the opening.
    float entry=smoothstep(13.48,14.9,eyeLocal.z)*(1.-smoothstep(16.6,23.,eyeLocal.z))
               *(1.-smoothstep(.72,3.21,abs(eyeLocal.x)));
    float surfaceWeight=smoothstep(13.26,13.57,z)*max(face,.87*smoothstep(1.32,1.42,x));
    outgoingLight=mix(outgoingLight,(base+returned)*(1.-.969*entry*surfaceWeight),lamp);
 }
 #ifdef SPLIT_STONE
 // Each scan spans one actual block. Margins are interpolated metric
 // distances so that variations stay fixed on all four chipped edges.
 {
   vec2 size=max(vec2(.01),vec2(margins.x+margins.y,margins.z+margins.w));
   vec2 st=margins.xw/size;
   // Width is constant across a rotated face. A world-z key can split it.
   vec2 key=floor(vec2(size.x,y-margins.w)*512.+.5)+sign(local.x)*7.;
   float seed=variation(key);
   FaceSample stone=sampleFace(2,st,floor(seed*4.),max(pixel.z/size.x,pixel.y/size.y));
   float chisel=stoneSample(local.zy*3.4,footprint*3.4).r-.33;
   float chip=.036*chisel+.005*stone.tilt.y;
   float gap=min(min(margins.x,margins.y),min(margins.z,margins.w));
   float grout=smoothstep(.001,.016,gap+chip);
   float spall=exp(-abs(margins.x+chip-.013)*85.)+.72*exp(-abs(margins.z+chip-.01)*109.);
   // Grazing rays from the hall and weaker warm bounce off the pavement.
   float rake=max(0.,.069-axisNormal.z-.77*stone.tilt.x+.18*stone.tilt.y+chisel*.86);
   float depth=max(.0,z-10.02);
   float spill=exp(-1.05*depth);
   float floorBounce=exp(-1.9*(y-.31));
   float energy=(.066+spill)*(.020+.19*spall+1.23*rake)+.021*floorBounce;
   float textureGain=clamp(.82+1.37*chisel+.31*seed,.32,1.51);
   vec3 split=vec3(1.45,.298,.031)*energy*textureGain*(.09+.91*grout);
   split*=mix(vec3(1.),stone.reflectance,.72);
   outgoingLight=mix(outgoingLight,split,lamp);
 }
 #endif
 // Burnished copper bands, split stone and the metallic glint from individual
 // lamp cups are shaded in object coordinates. No image of the interior.
 if(z> -2.35 && z<7.38 && x<2.85 && y>.363 && y<4.5){
   vec3 e=normalize(eyeLocal-local);
   vec3 ray=reflect(-e,normalize(axisNormal));
   if(y>1.36 && x<.59 && abs(z)<.63 && diffuseColor.r<.065){
     float spot=pow(max(0.,dot(ray,normalize(vec3(.14,.95,.28)))),13.);
     float rim=pow(1.-min(1.,abs(dot(e,axisNormal))),3.);
     float crown=smoothstep(3.767,4.18,y);
     outgoingLight=outgoingLight*.19+lamp*vec3(.78,.331,.118)*
       (.006+24.1*spot+.61*rim+7.06*crown*crown*crown);
   }
   if(y>.462 && y<1.493 && abs(z)<1.446 && x<1.46){
     float line=pow(.5+.5*cos(41.612*(y-.509)),4.);
     float glow=pow(max(0.,ray.z),9.)+.55*pow(max(0.,ray.y),4.);
     float pool=pow(.5+.5*cos(3.04*local.x),6.);
     outgoingLight*=.25+.43*line;
     outgoingLight+=lamp*vec3(.83,.318,.078)*(.23*glow+.54*line*(.42+.69*pool));
   }
   if(y<1.52 && y>.541 && z<3.21 && x<1.49)outgoingLight*=vec3(.73,.391,.209);
   if(z>6.84 && z<7.108 && y<1.268 && x>.515 && x<.764){
     float up=clamp(dot(axisNormal,normalize(vec3(-sign(local.x),.52,-.5))),0.,1.);
     outgoingLight*=vec3(.61,.19,.025);
     outgoingLight+=lamp*vec3(.24,.058,.004)*(.31+.79*up);
   }
   if(z>5.82 && z<7.02 && y<.604 && x<.674){
     outgoingLight*=.5;
     outgoingLight+=lamp*vec3(.65,.245,.064)*(.023+.56*pow(max(0.,ray.y),12.)+.22*pow(abs(ray.x),6.));
   }
 }
 if(x<2.62 && z<3.39 && y>.381 && y<.56){
    float lampFall=exp(-7.39*(2.432-x)*(2.432-x));
    if(y<.47){
      vec2 p=local.xz;
      float flecks=variation(floor(p*26.));
      float flicker=stoneSample(p*2.61,footprint*2.61).g;
      float halo=smoothstep(.76,2.22,x);
      float sparkle=smoothstep(.73,1.19,.62*flecks+flicker);
      outgoingLight*=vec3(.61,.151,.046);
      outgoingLight+=lamp*halo*vec3(3.95,1.69,.424)*(.199+sparkle*5.95)*max(0.,axisNormal.y);
    }
    outgoingLight+=lamp*vec3(2.73,.978,.194)*lampFall;
 }
 // Light reaching the worn approach varies across a flagstone. Constrain
 // broad bounce to the chamber, with shadows cast toward the camera.
 if(y>.31 && y<.33 && z<10.55 && axisNormal.y>.85){
   float soft=smoothstep(.0,.49,z-6.92);
   float gap=abs(x-.643-.22*max(0.,z-6.92));
   float shadow=exp(-9.*max(0.,gap-.085))*exp(-2.35*abs(z-6.92));
   float patina=stoneSample(local.xz*.29,footprint*.29).r;
   float pool=exp(-.18*(z-6.91)*(z-6.91));
   vec3 base=vec3(2.48,.727,.113)*lamp*(.89+.21*patina)*(.59+.41*pool);
   float dark=1.-.86*shadow*(1.-soft*.53);
   float contactBowl=length(vec2(x,z-6.45));
   dark*=.06+.94*smoothstep(.2,.56,contactBowl);
   vec2 slab=abs(fract(local.xz/vec2(.85,.86))-.5);
   float line=1.-smoothstep(.001,.006,min(slab.x,slab.y));
   float polishBand=1.-.16*line;
   outgoingLight=mix(outgoingLight*vec3(.79,.46,.22),base,.36+.24*pool)*dark*polishBand;
 }
 if(y>.7 && y<3.13 && x>1.99 && x<3.05 && z<13.75 && z>10.75){
    float wash=pow(max(0.,axisNormal.z),2.)*exp(-2.2*(x-2.28)*(x-2.28));
    outgoingLight+=lamp*vec3(.098,.031,.007)*wash;
 }
 if(y>.305 && y<.372 && z>10.36 && z<11.02 && x<1.81){
   outgoingLight*=axisNormal.y>.8?vec3(.926,.431,.23):vec3(.071,.028,.014);
 }
 if(y>.3 && y<.35 && z<14.47 && z>11. && x<2.1){
   float falloff=1.-.48*smoothstep(11.3,14.46,z);
   float gleam=stoneSample(local.xz*.67,footprint*0.67).g;
   outgoingLight*=falloff*(.85+.45*gleam);
   if(y<.32 && axisNormal.y>.85){
     // Spacings estimated by intersecting photographed joints with
     // the fitted horizontal threshold. One worn bevel toward the light.
     vec2 size=vec2(.566,.756);
     vec2 grid=(local.xz-vec2(-.062,12.184))/size;
     vec2 tile=floor(grid+.5);
     vec2 edge=(fract(grid)-.5)*size;
     vec2 aa=clamp(pixel.xz*.57,.0006,.035);
     float seed=variation(tile);
     FaceSample flag=sampleFace(1,fract(grid+.5),floor(seed*4.),max(pixel.x/.566,pixel.z/.756));
     float grit=stoneSample(local.xz*2.14,footprint*2.14).g-.34;
     edge+=grit*.008;
     vec2 crack=(1.-smoothstep(vec2(.0004),aa+.002,abs(edge)))*min(vec2(1.),.003/aa);
     vec2 rim=exp(-abs(edge-.005)/(.0015+aa))*min(vec2(1.),.003/aa);
     float sheen=exp(-abs(z-11.8)*.83);
     float pooled=1.-smoothstep(.24,1.79,x);
     vec3 tint=lamp*vec3(.76,.201,.052)*(.28+.74*gleam+.66*pooled+.29*sheen);
     vec3 ground=mix(outgoingLight*vec3(.85,.49,.282),tint,.62);
     ground*=mix(vec3(1.),flag.reflectance,.38)*clamp(.88+.21*seed+grit*.89,.48,1.45);
     ground*=1.-.46*max(crack.x,crack.y);
     ground+=vec3(.59,.29,.109)*lamp*max(rim.x,rim.y)*(.71+grit);
     outgoingLight=ground*(.368+1.019*pooled)*clamp(1.+1.27*grit,.47,1.51);
   }
 }

 // Reflect the small border lights on the dark paving. Directions and
 // offsets are locked to the actual lamp runs, including the lower edge.
 if(lampRows>.5 && z<10.12 && y<4.32) {
    if(y<.34 && axisNormal.y>.87){
       float range=max(0.,z-7.16);
       float shimmer=stoneSample(local.xz*vec2(3.,.76),footprint*1.58).r;
       float strip=exp(-abs(fract((x+.021)/.064)-.5)*8.);
       float lit=exp(-range*3.01)*smoothstep(7.01,7.16,z)*(1.-smoothstep(.86,.93,x));
       float side=exp(-abs(x-.93)*12.)*smoothstep(3.8,4.6,z)*(1.-smoothstep(7.,7.26,z));
       float sideLamp=exp(-abs(x-2.48)*1.94)*exp(-abs(z-3.21)*.96);
       outgoingLight*=vec3(.083,.084,.036);
       float ripple=stoneSample(local.xz*vec2(1.35,.148),footprint*.74).g;
       float streak=exp(-3.82*abs(x-.82))*exp(-1.22*abs(z-3.72));
       float stripes=streak+.31*exp(-.77*abs(x-2.43+ripple*.33));
       float shine=exp(-abs(z-3.2)*.54)*stripes*(.39+ripple);
       outgoingLight+=vec3(.462,.167,.025)*shine*shimmer;
       outgoingLight+=vec3(.116,.047,.005)*max(.0,axisNormal.y)*shimmer;
       outgoingLight+=vec3(1.52,.55,.103)*(.43+shimmer)*
          (lit*(.05+.77*strip)+side*.15+sideLamp*.36);
    }else if(y>.32 && z>5.8 && z<7.3){
       outgoingLight*=vec3(.62,.69,.36);
       float torch=exp(-abs(z-7.12)*4.1)*exp(-abs(y-.36)*3.28);
       outgoingLight+=torch*vec3(.67,.281,.034);
    }else if(y>1.49 && abs(z)<.73){
       outgoingLight*=vec3(.61,.293,.242);
    }
 }
 if(z>13.39 && z<15.48 && y<.324 && x<2.104 && y>.012) {
   float stone=stoneSample(local.xz*.753,footprint).r;
   float rise=.036+.964*max(0.,axisNormal.y);
   outgoingLight*=vec3(.57,.43,.31)*(.47+.24*stone);
   outgoingLight+=vec3(.248,.088,.039)*lamp*rise*(.55+.8*stone);
 }
 float axisSpan = ${fit.r26} + ${fit.splay}*(z-26.);
 float aisleX = x-axisSpan+3.04;
 if(z>10. && z<33.98 && wallX<8.86 && ((aisleX>2.8 && x>1.97) || z>15.49) && y<4.38){
   float innerRoof=innerWeight;
   float localY=y-(.17883+.12*clamp(y-3.30483,0.,1.))*innerRoof*smoothstep(.26,3.305,y);
   bool galleryWall=abs(wallX-8.68)<.006 && abs(axisNormal.x)>.94 && y>.24;
   bool path=y<.266 && y>.01 && wallX<8.71 && axisNormal.y>.88;
   bool walkway=path && y<.09;
   bool carving=wallX>8.30 && wallX<8.427 && y>.86 && y<2.79;
   bool pillar=aisleX>2.619 && aisleX<3.399 && y>.25 && localY<3.57;
   bool ceiling=localY>3.12 && aisleX>3.28;
   vec3 light=bakedLight;
   if(path||galleryWall){
     float u=path?local.x+9.:(local.x>0.?22.:18.)+y;
     light=plate(textureLod(patchLighting,vec2(u/26.,(z-10.)/24.),0.).rgb);
   }
   float direct=light.r;
   float returned=light.g;
   float sky=clamp(light.b,0.,1.);
   vec3 original=diffuseColor.rgb;
   vec3 incidence=vec3(1.,.56,.217);
   vec3 bounceHue=vec3(1.,.422,.186);
   vec3 surfaceColor=original;
   vec3 viewRay=normalize(eyeLocal-local);
   float gloss=0.;
   float fill=.073;
   if(path){
     vec2 p=local.xz/vec2(1.42,1.82);
     vec2 id=floor(p+.5);
     vec2 q=abs(fract(p)-.5);
     vec2 fw=min(pixel.xz/vec2(1.42,1.82),.16);
     float edge=min(q.x,q.y);
     float aa=.001+min(fw.x,fw.y)*.31;
     float grout=.23*(1.-smoothstep(.0001,.002+aa,edge))*.002/(aa+.0006);
     float quartz=stoneSample(local.xz*.196+id*.173,footprint*0.196).g;
     float wear=.78+.72*quartz+.082*(variation(id)-.5);
     surfaceColor=mix(original,walkway?vec3(.326,.242,.183):vec3(.48,.436,.352),.81)*wear*(1.-grout);
     if(walkway){
       incidence=vec3(.449,.165,.071);
       direct*=.94-.12*smoothstep(24.,27.7,z);
       direct*=mix(1.,smoothstep(.24,.945,direct),smoothstep(24.2,26.8,z));
       direct*=.974+.664*smoothstep(25.7,28.2,z);
       direct+=.68*exp(-2.*abs(z-15.35));
       fill=.035+.124*smoothstep(26.72,28.99,z);
       float edgeAO=.6+.4*smoothstep(0.,.23,2.81-aisleX);
       returned*=edgeAO;
     }
     vec3 R=reflect(-viewRay,vec3(.028*(quartz-.28),1.,.024*(original.r-.4)));
     vec3 lampDir=normalize(vec3(4.21*sign(local.x)-local.x,3.39,23.36-z));
     gloss=.031*pow(max(0.,dot(R,lampDir)),13.)*min(1.,direct);
     gloss+=.029*pow(max(0.,R.y*.35-R.z*.934),17.)*smoothstep(0.,.4,direct);
     if(!walkway){
       incidence=vec3(.66,.298,.089);
       float center=min(abs(z-23.36),min(abs(z-17.78),abs(z-12.54)));
       // The side lamps illuminate pools, with a dark interval at
       // each column line and a stronger key on the right aisle.
       direct*=(.33+.65*exp(-.51*center*center))*(local.x<0.?.78:1.);
       incidence*=vec3(1.,1.09,.93);
       returned+=.17*exp(-.68*center*center);
       float station=min(abs(z-11.74),min(abs(z-15.7579),min(abs(z-20.8947),abs(z-26.0315))));
       float foot=length(max(vec2(abs(aisleX-3.04)-.19,station-.207),0.));
       surfaceColor*=.54+.46*smoothstep(0.,.208,foot);
       surfaceColor*=.55+.45*smoothstep(0.,.74,8.56-wallX);
       fill=.132;
     }
     solar*=.79+.28*quartz;
   }else if(galleryWall){
     surfaceColor=mix(vec3(.37,.142,.071),original,.56);
     incidence=vec3(.81,.514,.227);
     float nearest=min(abs(z-${fit.reliefCenters[0]}),min(abs(z-${fit.reliefCenters[1]}),abs(z-${fit.reliefCenters[2]})));
     float wash=exp(-1.32*nearest*nearest*pow(.52+.52*y,2.)-2.48*(y-2.64)*(y-2.64));
     direct*=.53+1.36*wash;
     fill=.43+1.22*wash;
   }else if(carving){
     incidence=vec3(1.,.681,.213);
     surfaceColor=mix(original,original*vec3(1.25,1.35,1.61),.91);
     returned+=.32;
     direct*=.55;
   }else if(pillar || (aisleX<3.29 && localY>3.5)){
     vec2 slab=abs(axisNormal.y)>.5 ? local.xz : vec2((local.x+.98*local.z)*.814,local.y);
     vec3 vein=stoneSample(slab*.54,footprint*0.54).rgb;
     vec3 mica=stoneSample(slab*1.191+vein.rg*.057,footprint*1.191).rgb;
     float stain=vein.r;
     surfaceColor=mix(original,vec3(.312,.269,.242),.49)*(.74+.75*stain);
     float flowing=exp(-10.*abs(y-3.094))+.89*exp(-6.8*abs(y-.261));
     float pores=1.-smoothstep(.15,.28,mica.g);
     float rust=1.-smoothstep(.15,.293,vein.g);
     float deposits=rust*exp(-max(0.,3.124-y)*1.4);
     surfaceColor*=1.-flowing*.27;
     surfaceColor*=1.-.27*pores-.31*rust-.22*deposits;
     surfaceColor+=.011*vec3(.79,.821,1.);
     surfaceColor+=vec3(.092,.092,.096)*smoothstep(.52,.71,mica.r);
     if(localY<3.12){
       float streak=stoneSample(slab*vec2(1.3,.14)+.2*vein.r,footprint*0.707).g;
       surfaceColor*=.77+.79*streak;
       float wash=stoneSample(slab*.21+mica.rg*.03,footprint*0.21).r;
       surfaceColor*=.66+.82*wash;
     }
     bounceHue=vec3(1.,.487,.341);
     if(localY>3.085 && localY<3.6){
        returned+=.157;
        fill+=.22;
     }
     if(z>24.1 && localY<3.63) {
        direct*=local.x<0.?.55:1.24;
        returned*=local.x<0.?.48:1.23;
     }else if(localY>3.53){
        direct*=.24; returned*=.52;
     }else{
        direct*=.84; returned*=1.11;
     }
     incidence=vec3(1.,.462,.164);
     direct*=1.03;
     fill=y>3.07?.153:.046;
     // Light from the flags reaches the inner faces of the nearest
     // two posts and the underside of the stone beams.
     float inward=max(0.,-axisNormal.x*sign(local.x));
     float underside=max(0.,-axisNormal.y);
     float closeBay=smoothstep(21.2,26.03,z);
     returned+=closeBay*(.58*inward+.34*underside)*(.74+.26*stain);
     incidence*=vec3(1.,.94,.81);
     bounceHue=mix(bounceHue,vec3(1.,.414,.177),max(inward,underside));
   }else if(ceiling){
     surfaceColor=mix(original,vec3(.41,.199,.128),smoothstep(.06,.245,original.r)*.41);
     incidence=vec3(1.,.52,.285);
     returned*=.865;
     direct=min(direct*.23,.63);
     fill=.285;
     float roofX=wallX+(3.04-axisSpan)*innerRoof;
     float tiles=3.94-.093*(roofX-3.24)-localY;
     if(tiles<.058 && aisleX>3.237){
       float gap=abs(fract((roofX-3.17)/.315)-.5);
       float darkBed=smoothstep(.457,.505,gap);
       float mottled=stoneSample(local.xz*.51,footprint*0.51).g;
       mottled*=.63+.61*variation(vec2(floor((roofX-3.17)/.315),floor((z-9.96)/1.876)));
       surfaceColor=mix(original,vec3(.406,.165,.118),.66)*(.84+.51*mottled);
       surfaceColor*=1.-.65*darkBed;
       float support=abs(fract((z-10.01)/1.49)-.5);
       float vignetting=1.-.56*smoothstep(.32,.5,support);
       surfaceColor*=vignetting*vec3(.58,.53,.48);
       returned*=local.x<0.?.58:.87;
       fill=(.109+.52*smoothstep(16.3,27.35,z))*(local.x<0.?.55:1.);
       bounceHue=vec3(1.,.559,.456);
     }
   }else if(y<.28 && aisleX>2.775 && aisleX<2.93){
     float face=stoneSample(vec2(z*.69,y*.96),footprint*0.8).r;
     surfaceColor=vec3(.32,.252,.194)*(.7+face);
     returned+=.14;
   }else if(x>3.3 && x<5.4 && z>24.4 && z<25.92){
     returned+=.28;
   }
   if(wallX>8.51 && y<.811 && y>.26){
     returned+=.39;
     fill=.58;
   }
   if(x>3.2 && z<11.54 && y>.26)fill=.19;
   if(aisleX>2.79 && aisleX<2.924 && abs(axisNormal.x)>.98 && y<.263){
     float u=fract(z*.762);
     float wear=stoneSample(vec2(.77*z,.88*y),footprint*0.81).r;
     surfaceColor*=.62+wear;
     returned+=.19*(.56+.54*smoothstep(.003,.015,min(u,1.-u)));
   }
   float occ=.18+.82*smoothstep(.01,.78,sky);
   vec3 warm=incidence*direct+bounceHue*(returned*1.33+fill*occ);
   vec3 artificial=lamp*(surfaceColor*warm+gloss*vec3(1.,.59,.228));
   vec3 daytime=solar*mix(occ,.13*occ,smoothstep(.16,.91,lamp));
   vec3 total=artificial+daytime;
   if(path){
     vec2 p=local.xz;
     float wear=stoneSample(p*.37,footprint*0.37).g;
     float patina=stoneSample(p*.143+wear*.061,footprint*0.143).g;
     vec2 pores=stoneSample(p*1.15,footprint*1.15).rg;
     vec2 grid=p/vec2(1.42,1.82);
     vec2 under=abs(fract(grid)-.5);
     float crack=min(under.x,under.y);
     float width=clamp(.5*min(pixel.x/1.42,pixel.z/1.82),.0005,.012);
     float joint=1.-smoothstep(.0003,.0012+width,crack);
     float polish=clamp(.88+(patina-.28)*2.61+(wear-.302)*2.12,.24,1.541);
     total*=clamp(.82+.36*patina+.28*pores.x,.58,1.26)*(1.-joint*.15);
     if(walkway){
       float approach=smoothstep(21.75,27.05,z);
       total+=lamp*vec3(.062,.027,.006)*approach*exp(-.18*aisleX*aisleX)*(.6+wear);
     }
     if(walkway && mirrorStrength>.0){
        vec2 t=gl_FragCoord.xy/viewSize;
        vec2 tilt=(pores-.37)*vec2(.021,.071)+
          vec2((patina-.32)*.042,(wear-.31)*.177);
        tilt.y+=.022*(variation(floor(grid+.5))-.5);
        vec2 probe=vec2(t.x,1.-t.y)+tilt;
        float blur=mix(3.48,2.71,clamp(polish*.61,0.,1.));
        vec3 bounced=textureLod(mirrorRadiance,probe,blur).rgb;
        float fresnel=.15+.85*pow(1.-min(1.,abs(viewRay.y)),3.);
        float energy=mirrorStrength*polish*fresnel*(1.-.72*joint)*.51;
        total+=energy*(bounced*vec3(1.05,.889,.752)-total*.33);
     }
   }
   if(pillar || (aisleX>2.85 && aisleX<3.27 && localY>3.6)){
     float edge=pow(1.-clamp(abs(dot(axisNormal,viewRay)),0.,1.),4.);
     total+=lamp*vec3(.082,.049,.037)*(.28+.82*edge)*(.44+surfaceColor.r);
   }
   if(z<11.99 && x>2.046 && x<5.6 && abs(axisNormal.z)>.6 && y>.26){
      float shadow=1.-.79*smoothstep(.51,1.58,y);
      float shelf=1.-.67*exp(-8.*abs(y-2.39));
      vec3 bleed=vec3(.029,.008,.004)*exp(-max(0.,y-.26)*2.1);
      total=(total*shadow*.28+bleed)*shelf;
   }
   float confidence=smoothstep(9.99,10.39,z)*(1.-smoothstep(31.95,33.11,z));
   outgoingLight=mix(outgoingLight,total,confidence);
 }
`

const crown = `
 // The inner octant of the shell is drawn with a reverse-facing material.
 #ifdef FLIP_SIDED
 if(y>1.84 && y<9.86){
   vec2 p=vec2(atan(local.x,-local.z)*11.13,y);
   float noise=stoneSample(p*.34,footprint*0.34).g;
   float radius=length(local.xz);
   float sectorWidth=max(.02,radius/11.13);
   float rise=asin(clamp((y-1.84)/7.98,.002,.997));
   // Use meridian distance rather than height to avoid a stretched
   // checker at the top of the flattened brick vault.
   float arcHeight=rise*(7.98+1.545*rise*rise/(1.+.58*rise*rise));
   vec2 strip=vec2(p.x*sectorWidth,arcHeight);
   FaceSample patchScan=sampleFace(3,vec2(p.x*.261,arcHeight*.32),0.,footprint/2464.);
   FaceSample fineScan=sampleFace(0,strip*.73,0.,footprint/1049.);
   float scarNoise=stoneSample(vec2(p.x*.149,y*.55),footprint*.426).g;
   float weather=clamp(.26+.57*patchScan.reflectance.g+.17*fineScan.reflectance.r,.42,1.72);
   float h=(arcHeight+.011*noise+.019*scarNoise)/.073;
   float course=abs(fract(h)-.5);
   float alias=1.-smoothstep(16.,68.,footprint);
   float mortar=smoothstep(.396,.494,course)*alias;
   float run=variation(vec2(floor(h),.72));
   float count=floor(sectorWidth*255.);
   float bed=atan(local.x,-local.z)*count*.15915494+.46*mod(floor(h),2.)+run*.27;
   float joint=smoothstep(.42,.498,abs(fract(bed)-.5));
   float burn=variation(vec2(floor(h),floor(bed)));
   float textureValue=.79+.154*noise+.22*burn+.1*run-.249*mortar-.154*joint*alias;
   float sheen=.963+patchScan.tilt.y*1.55+fineScan.tilt.y*.62;
   float scar=fract((arcHeight+.021*noise)*1.38);
   textureValue*=weather*sheen*(.983-.269*exp(-scar*42.)+.247*exp(-63.*abs(.962-scar)));
   float overhead=smoothstep(2.41,7.04,y);
   float rear=exp(-.021*local.x*local.x)*smoothstep(.7,7.,-z);
   float broad=exp(-.031*pow(abs(p.x+2.68),2.));
   float band=exp(-1.87*abs(y-5.841));
   float fill=.745+.137*noise+.14*scarNoise+.49*rear*overhead+.36*broad*band+.132*overhead;
   vec3 terracotta=mix(vec3(.303,.087,.022),vec3(.381,.128,.049),overhead);
   float entry=smoothstep(10.59,16.2,length(eyeLocal.xz));
   vec3 amber=mix(vec3(1.),vec3(4.82,1.33,.185),entry);
   // Stains follow beds of the vault. Perturb them in surface distance
   // so a seam cannot drift across a brick when viewed from the side.
   float rings=arcHeight+.037*scarNoise+.019*noise+.021*sin(p.x*1.53);
   float lime=exp(-abs(fract(rings*1.51)-.57)*21.);
   float shadowLine=exp(-abs(fract((rings+.041)*1.51)-.57)*27.);
   float streak=stoneSample(vec2(p.x*.115,arcHeight*2.84),footprint*1.38).r;
   textureValue*=clamp(1.+(.29*lime-.38*shadowLine+1.58*(streak-.336))*alias,.53,1.62);
   amber*=mix(vec3(1.),vec3(1.07,.77,.54),entry*(1.-overhead));
   vec3 bounced=terracotta*fill*(.63+.37*lamp)*amber;
   outgoingLight=textureValue*(bounced+.15*solar*(1.-lamp));
   if(backLight>.5){
     float relief=.42+.55*exp(-.025*z*z);
     outgoingLight=vec3(.251,.116,.044)*mix(1.,textureValue,.4)*relief;
   }
   if(lampRows>.5) {
      // Angles measured around the central axis. Grazing light broadens
      // across successive horizontal brick courses above each second bay.
      float sector=atan(local.x,-local.z)*4.933803;
      float offset=abs(mod(abs(sector)-1.,3.)-1.5);
      if(abs(sector)>9.93)offset=2.;
      if(abs(sector)<1.)offset=2.;
      float reach=smoothstep(2.14,6.75,y);
      float taper=1.-smoothstep(5.51,9.16,y);
      float spread=.064+.492*reach;
      float fall=exp(-1.54*offset*offset/(spread*spread));
      float key=(.113+fall*5.32*taper+.087*reach)*(.613+1.07*noise);
      float scratch=stoneSample(p*vec2(.42,2.01),footprint*.76).g;
      float radiance=(.43+.79*scratch+.45*noise)*mix(textureValue,1.,.11)*(1.-.084*mortar);
      float rib=exp(-64.*abs(fract((y-.31)*1.54+noise*.062)-.51));
      radiance*=1.-.37*rib;
      outgoingLight=key*vec3(1.,.325,.037)*radiance;
      outgoingLight+=vec3(.53,.166,.017)*exp(-6.1*abs(y-2.066));
   }
 }else if(y<1.84 && y>.05 && z<1.){
    vec2 q=vec2(atan(local.x,-local.z)*24.,y*4.1);
    q.x+=mod(floor(q.y),2.)*.48;
    vec2 e=abs(fract(q)-.5);
    float joints=smoothstep(.429,.49,max(e.x,e.y));
    float level=(.61+.98*variation(floor(q)))*(.31+.93*(1.-smoothstep(.25,1.61,y)));
    outgoingLight=lamp*vec3(.482,.165,.047)*(level+.432*joints)+solar*.23;
 }
 if(z<0. && y>1.467 && y<2.073){
   outgoingLight+=lamp*vec3(.917,.236,.041);
 }
 if(lampRows>.5 && y<2.07)outgoingLight*=vec3(.24,.194,.093);
 if(sparseLight>.5) {
   float spill=.23+1.35*exp(-.144*(local.z-1.681)*(local.z-1.681));
   outgoingLight*=vec3(.021,.037,.058)*spill;
 }

 #else
 if(z<0. && y>.28 && y<1.934){
   // Irregular dressed courses under the ring. The bays are recessed
   // and still catch some warm light on the back wall.
   vec2 p=vec2(atan(local.x,-local.z)*27.,y*4.1);
   p.x+=.37*mod(floor(p.y),2.);
   float q=variation(floor(p));
   vec2 beds=abs(fract(p)-.5);
   float mortar=smoothstep(.412,.477,max(beds.x,beds.y));
   float dark=smoothstep(.02,.16,diffuseColor.r);
   vec3 lining=vec3(.731,.16,.018)*(.074+.52*q+.34*mortar+.19*dark)*lamp;
   outgoingLight=mix(outgoingLight,lining,.9);
   if(y>1.47)outgoingLight+=lamp*vec3(.876,.19,.032)*(.68+.32*q);

 }
 if(y>2.08 && y<9.86 && length(local.xz)>.17 && dot(axisNormal.xz,local.xz)>0. && diffuseColor.r>.036){
   vec3 n=normalize(axisNormal);
   vec3 p=local*.268;
   vec3 weight=pow(abs(n),vec3(3.));
   weight/=dot(weight,vec3(1.));
   float fleck=dot(weight,vec3(stoneSample(p.yz,footprint*0.268).g,stoneSample(p.xz,footprint*0.268).g,stoneSample(p.xy,footprint*0.268).g));
   float age=dot(weight,vec3(stoneSample(p.yz*.31,footprint*0.083).g,stoneSample(p.xz*.31,footprint*0.083).g,stoneSample(p.xy*.31,footprint*0.083).g));
   float highlight=pow(max(0.,dot(vec3(abs(n.x),n.yz),normalize(vec3(.58,.72,.698)))),9.);
   float shade=.65+.35*smoothstep(3.,8.,y);
   vec3 flood=mix(vec3(1.44,.284,.067),vec3(1.79,.946,.174),highlight);
   float grain=.57+.54*fleck+.38*age;
   float runoff=stoneSample(vec2(atan(local.x,local.z)*2.88,y*.14),footprint*.37).r;
   float streak=clamp(.96+.58*(runoff-.34)+.057*cos(local.x*1.42+age),.58,1.23);
   flood*=vec3(1.,.96,.74);
   outgoingLight=(mix(solar*.18,solar*.88,1.-lamp)+lamp*flood*shade*(.77+.2*highlight)*streak)*grain;
   outgoingLight*=1.+.23*(age-.31)+.18*(fleck-.31);
 }

 if(diffuseColor.r<.018 && z<0.){
    outgoingLight*=.06;
    if(y<1.78)outgoingLight+=lamp*vec3(.23,.089,.027)*exp(-1.86*(y-.29));
 }
 if(y>8.19 && y<9.82 && length(local.xz)<.861){
    vec3 V=normalize(eyeLocal-local);
    vec3 R=reflect(-V,normalize(axisNormal));
    float azimuth=atan(R.x,R.z);
    float rays=pow(.5+.5*cos(6.5*azimuth+.85+1.98*R.z),17.);
    float horizon=exp(-abs(R.y+.661)*7.24);
    float dish=smoothstep(9.32,9.49,y);
    float gleam=pow(max(0.,dot(R,normalize(vec3(.24,.62,.84)))),32.);
    float band=.046+(.18+2.64*rays)*horizon+2.04*gleam+.25*max(0.,axisNormal.z);
    band*=.63+1.19*stoneSample(local.xy*.53,footprint*.63).g;
    outgoingLight=vec3(.94,.382,.048)*band*mix(1.,.049,dish);
 }
 if(lampRows>.5 && y<2.86) {
   float a=atan(local.x,-local.z)*4.933803;
   float halo=exp(-16.*abs(fract(a)-.5));
   outgoingLight*=vec3(.214,.198,.167);
   outgoingLight+=vec3(.777,.254,.055)*exp(-7.21*abs(y-2.09))*(.35+halo);
   outgoingLight+=vec3(1.09,.424,.057)*halo*exp(-6.48*abs(y-2.55));
 }
 if(y>=9.87 && x<.69){
   float rib=pow(abs(cos(atan(local.x,local.z)*5.)),8.);
   float polish=pow(max(0.,dot(axisNormal,normalize(vec3(-.41,.24,1.)))),7.);
   outgoingLight*=vec3(.78,.572,.61)*(.44+.49*rib+.63*polish);
   outgoingLight+=lamp*vec3(.51,.274,.061)*polish;
 }
 #endif
`
