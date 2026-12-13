// WebGL uses the bottom left corner. The compiler writes rows from the
// top so the upper half is rock, then granite. The lower half holds split
// stone and red weathering. At mip level four a full edge texel remains.
uniform sampler2D tintSheet, reliefSheet;
uniform float sparseLight, backLight, rearLight;
struct FaceSample {
  vec3 reflectance;
  vec2 tilt;
  float roughness;
};
FaceSample sampleFace(int mat, vec2 st, float panelNumber, float scalePx) {
  bool single=mat==0||mat==3;
  float edge=single?768.:384.;
  vec2 origin=vec2(mat==1||mat==3?768.:0.,mat<2?768.:0.);
  if(!single)origin+=384.*vec2(mod(floor(panelNumber),2.),1.-mod(floor(panelNumber*.5),2.));
  float region=edge-32.;
  vec2 coord=(origin+16.+region*(single?fract(st):clamp(st,0.,1.)))/1536.;
  float target=log2(max(1.,scalePx*region));
  float level=min(4.,target);
  vec3 tint=textureLod(tintSheet,coord,level).rgb;
  vec3 packedSample=textureLod(reliefSheet,coord,level).rgb;
  // sRGB is decoded in hardware for diffuse. Vector and roughness channels
  // remain linear. Filter fine relief towards the pixel's geometric normal.
  float fade=1.-smoothstep(3.1,5.8,target);
  vec3 mean=mat==0?vec3(.161,.12,.085):mat==1?vec3(.078,.078,.08):
           mat==2?vec3(.475,.371,.263):vec3(.301,.135,.085);
  vec3 normalizedTint=mix(vec3(1.),clamp(tint/mean,vec3(.066),vec3(3.4)),fade);
  return FaceSample(normalizedTint,(2.*packedSample.rg-1.)*fade,packedSample.b);
}
// Closed-form line integral of a Gaussian with a finite segment cutoff.
// The source shape and its placement are illustrative. Move the eye and the
// brightest part shifts against the masonry and stops at the central stone.
float columnLight(vec3 p, vec3 eye, vec3 center, vec3 radius, float slope) {
  vec3 a=p-center, b=eye-p;
  a.z-=slope*a.y;
  b.z-=slope*b.y;
  a/=radius;
  b/=radius;
  float farEnd=max(length(b),.001);
  vec3 D=b/farEnd;
  float along=dot(-a,D);
  vec3 offset=a+along*D;
  float segment=smoothstep(-1.79,1.79,along)*smoothstep(-1.79,1.79,farEnd-along);
  return exp(-dot(offset,offset))*segment;
}
vec3 atmosphereInHall(vec3 source, vec3 p, vec3 eye) {
  if(rearLight>.5) {
    // A cool, broad entrance source behind the central stone. All distances
    // are finite and local. A ray ending on the shaft never reaches the
    // bright air several metres behind it.
    float bright=columnLight(p,eye,vec3(.0,2.19,3.74),vec3(1.192,1.78,1.77),.24);
    float fan=columnLight(p,eye,vec3(.0,2.08,5.2),vec3(4.17,2.238,2.817),.21);
    float air=columnLight(p,eye,vec3(.0,2.46,7.46),vec3(11.38,9.47,4.17),.0);
    float hall=1.-smoothstep(12.27,14.26,length(p.xz));
    float nearDust=columnLight(p,eye,vec3(.0,2.79,-1.46),vec3(4.46,3.57,3.4),.0);
    float medium=max(.0,.179*air+.198*fan+1.246*bright);
    vec3 segment=p-eye;
    float u=clamp((3.78-eye.z)*sign(segment.z)/max(.003,abs(segment.z)),.0,1.);
    vec3 onRay=eye+u*segment;
    FaceSample fog=sampleFace(3,onRay.xy*vec2(.132,.171),0.,.009);
    float density=.759+.249*clamp(fog.reflectance.g,.43,1.79);
    medium*=density;
    vec3 direct=mix(vec3(.687,.93,1.269),vec3(1.18,1.06,1.064),smoothstep(1.574,4.196,onRay.y))*medium;
    direct+=vec3(.047,.045,.044)*nearDust;
    vec3 shade=source*mix(vec3(1.),vec3(.221,.239,.305),hall)*exp(-2.678*medium);
    return shade+direct;
  }
  if(backLight<.5)return source;
  float cloud=columnLight(p,eye,vec3(2.02,2.95,.15),vec3(1.77,3.23,3.49),.0);
  float beam=columnLight(p,eye,vec3(1.74,3.36,-1.33),vec3(.79,2.96,.63),-.28);
  beam+=columnLight(p,eye,vec3(1.83,3.05,1.18),vec3(.97,3.22,.769),.36);
  // Vary the optical depth with a field in the same local frame. A
  // differential haze streak should move against the dome during travel.
  vec3 delta=p-eye;
  float t=clamp((1.84-eye.x)*sign(delta.x)/max(.001,abs(delta.x)),.0,1.);
  vec3 locationOnRay=eye+t*delta;
  FaceSample roll=sampleFace(3,locationOnRay.zy*.274,0.,.004);
  FaceSample grain=sampleFace(0,locationOnRay.zy*vec2(.461,.708),0.,.009);
  float swirl=clamp(.517+.34*roll.reflectance.g+.133*grain.reflectance.g,.42,1.65);
  float scattering=(cloud*.396+beam*1.68)*swirl;
  return source*exp(-.367*scattering)+scattering*vec3(1.124,.716,.356);
}
