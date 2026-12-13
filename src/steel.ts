/** Lighting of the outdoor casting and ornaments. See research/steel.md. */
import type * as T from 'three'

// Local solid noise returns a value and its analytic spatial derivative.
// Tangent-plane projection of that derivative bends reflections smoothly
// across the face, including steep surfaces with no shared UV coordinates.
const surface = /* glsl */ `
uniform float bustLamp;
varying vec3 casting;
varying vec4 blockedCone;

float sheetHash(vec3 p){
  p=fract(p*vec3(.1031,.11369,.13787));
  p+=dot(p,p.zyx+31.7);
  return fract((p.x+p.y)*p.z);
}
vec4 sheetNoise(vec3 p) {
  vec3 corner=floor(p),t=fract(p),u=t*t*(3.-2.*t);
  vec3 e=vec3(1.,0.,0.);
  vec4 a=vec4(sheetHash(corner),sheetHash(corner+e.xyz),sheetHash(corner+e.yxz),sheetHash(corner+e.xxy));
  vec4 b=vec4(sheetHash(corner+e.yzx),sheetHash(corner+e.xyx),sheetHash(corner+e.yxx),sheetHash(corner+e.xxx));
  vec4 c=mix(a,b,u.z);
  vec2 rows=mix(c.xz,c.yw,u.x);
  vec2 dz=mix(b.xz-a.xz,b.yw-a.yw,u.x);
  vec3 gradient=vec3(mix(c.y-c.x,c.w-c.z,u.y),rows.y-rows.x,mix(dz.x,dz.y,u.y));
  return vec4(mix(rows.x,rows.y,u.y),gradient*(6.*t*(1.-t)));
}
`

const coating = /* glsl */ `
  #include <normal_fragment_maps>
  // The underlying steel is dark coated. The crescent, hoops, tilak and
  // beads share the batch but require very different surface responses.
  float metal=smoothstep(.5,.8,metalnessFactor);
  float body=(1.-smoothstep(.09,.21,diffuseColor.g))*(1.-metal);
  float cord=body*smoothstep(.012,.021,diffuseColor.r-diffuseColor.g);
  body-=cord;
  float footprint=max(length(dFdx(casting)), length(dFdy(casting)));
  float detail=1.-smoothstep(.043,.126,footprint);
  vec4 broad=sheetNoise(casting*vec3(.84,.73,.96));
  vec4 small=sheetNoise(casting*vec3(2.36,3.12,2.86));
  vec4 fine=sheetNoise(casting*10.64);
  float runoff=sheetNoise(casting*vec3(6.4,.43,5.7)).x;
  vec3 slope=.029*broad.yzw+.015*small.yzw+.009*detail*fine.yzw;
  // A shallow rolled sheet pattern follows horizontal courses. Coarse
  // footprints fade the subpixel joints instead of producing dotted lines.
  float course=casting.y*.87+.008*broad.x;
  float line=fract(course+.5)-.5;
  float profile=exp(-3100.*line*line);
  slope.y+=.015*profile*line*70.*detail;
  vec3 gradient=mat3(viewMatrix)*slope;
  gradient-=normal*dot(normal,gradient);
  normal=normalize(normal-(body+.22*metal)*gradient);
  float wear=.062*body+.076*(broad.x-.5)+.051*(small.x-.5)+.094*(runoff-.5)+.036*(fine.x-.5)*detail;
  roughnessFactor=clamp(roughnessFactor+wear+.066*(1.-smoothstep(3.,9.,casting.y))+.04*profile*detail+.29*cord,.27,.75);
  // Limit unstable narrow glints over high curvature and small projected
  // details. Bound the variation of the shading normal over one pixel.
  vec3 nx=dFdx(normal),ny=dFdy(normal);
  float variance=min(.054,.162*(dot(nx,nx)+dot(ny,ny)));
  roughnessFactor=sqrt(roughnessFactor*roughnessFactor+variance);
  float tint=.842+.18*(broad.x-.5)+.079*(small.x-.5)+.066*(runoff-.5)+.077*detail*(fine.x-.5);
  diffuseColor.rgb*=mix(vec3(1.),vec3(1.,.92,.78)*tint,body);
`

const lighting = /* glsl */ `
  vec3 P=casting;
  vec3 viewDir=normalize(vViewPosition);
  vec3 N=inverseTransformDirection(normal,viewMatrix);
  vec3 R=inverseTransformDirection(reflect(-viewDir,normal),viewMatrix);
  vec3 Ng=inverseTransformDirection(nonPerturbedNormal,viewMatrix);
  vec3 sunDir=normalize(vec3(1.,1.,.67));
  vec3 sunColor=vec3(1.);
  #if NUM_DIR_LIGHTS > 0
    sunDir=inverseTransformDirection(directionalLights[0].direction,viewMatrix);
    sunColor=directionalLights[0].color;
  #endif
  float night=smoothstep(.16,1.,bustLamp);
  float day=1.-night;
  float clear=smoothstep(.48,1.74,sunColor.r);
  float rough=material.roughness, alpha=rough*rough;
  float obscured=clamp(blockedCone.w,0.,1.);
  float access=1.-obscured;
  // Midpoint of the visible cosine lobe, with a small regularizer in
  // completely closed recesses. The aperture narrows at the brow, within
  // the ear, under the chin and behind each separate hair lock.
  vec3 bent=normalize(.72*Ng-blockedCone.xyz);
  float width=.14+2.18*alpha;
  float edge=sqrt(obscured);
  float lobe=smoothstep(edge-width,edge+width,dot(R,bent));
  float horizon=clamp(1.+dot(R,Ng),0.,1.);
  float mirrorVisibility=horizon*horizon*mix(1.,.06+.94*lobe,smoothstep(.014,.23,obscured));
  mirrorVisibility*=mix(.44,1.,access);
  // Analytic prefilter of a low-frequency exterior environment. The
  // broad sky, distant hills, trees and paving move in the reflection
  // with the eye. The sun disk is handled by Three's own shadowed GGX.
  // First four Fourier pairs of sin(elevation) at the Adiyogi court
  // from data/terrain-horizon.json. East is +x, true north is -z.
  // Fade high angular frequencies as the GGX lobe widens.
  vec2 bearing=vec2(R.x,-R.z)/max(.001,length(R.xz));
  vec2 harmonic2=vec2(2.*bearing.x*bearing.y,1.-2.*bearing.x*bearing.x);
  vec2 harmonic3=vec2(bearing.x*(3.-4.*bearing.x*bearing.x),bearing.y*(4.*bearing.y*bearing.y-3.));
  vec2 harmonic4=vec2(2.*harmonic2.x*harmonic2.y,1.-2.*harmonic2.x*harmonic2.x);
  float sigma=.056+1.41*alpha;
  float ridge=.096697+dot(bearing,vec2(-.073264,.012209))
    +dot(harmonic2,vec2(-.001896,.015459))*exp(-2.*sigma*sigma)
    +dot(harmonic3,vec2(.007614,-.004072))*exp(-4.5*sigma*sigma)
    +dot(harmonic4,vec2(.017268,-.010979))*exp(-8.*sigma*sigma);
  float openSky=smoothstep(ridge-sigma,ridge+sigma,R.y);
  float foreground=smoothstep(-.08-sigma,-.08+sigma,R.y);
  vec3 ground=mix(vec3(.159,.155,.162),vec3(.062,.089,.122),foreground);
  // Broad atmospheric reflection. Match the direct lighting's changing
  // hue and the sky's forward-scattering halo, leaving solar highlights
  // to the direct BRDF rather than counting them twice.
  float solarCos=clamp(dot(R,sunDir),-1.,1.);
  float highSun=smoothstep(-.09,.31,sunDir.y);
  vec3 low=mix(vec3(1.47,.66,.34),vec3(.79,.953,1.17),highSun);
  vec3 zenith=vec3(.092,.227,.497)*(.91+.39*solarCos*solarCos);
  float vertical=smoothstep(.026,.784,R.y);
  vec3 sky=mix(vec3(.512,.585,.666),mix(low,zenith,vertical),clear);
  sky*=mix(vec3(.73,.53,.58),vec3(1.),highSun);
  float g=.758-.394*alpha;
  float den=1.+g*g-2.*g*solarCos;
  sky+=sunColor*.029*(1.-g*g)/(den*sqrt(den));
  vec3 environment=mix(ground,sky,openSky);
  vec3 brdf=EnvironmentBRDF(normal,viewDir,material.specularColorBlended,material.specularF90,rough);
  float visibility=.526+.474*access;
  vec3 skyDiffuse=reflectedLight.indirectDiffuse*vec3(.82,1.,1.33)*(.91+.49*bent.y);
  vec3 uplight=diffuseColor.rgb*vec3(.748,.91,1.241)*(1.-.81*metal)*(.644-.37*Ng.y)*visibility;
  vec3 indirect=skyDiffuse*visibility+(environment*brdf*mirrorVisibility+uplight)*day;
  // Modest supplementary self-shadow outside the camera's shadow tile.
  float sunOpen=smoothstep(edge-.33,edge+.33,dot(bent,sunDir));
  float directAccess=mix(1.,.17+.83*sunOpen,smoothstep(.09,.36,obscured));
  vec3 direct=reflectedLight.directDiffuse+reflectedLight.directSpecular*mix(.48,1.,clear);
  outgoingLight=direct*directAccess+indirect;
  // Lamps at dusk. Cool floodlight from the sides, warm local spill
  // concentrated on the ear fittings and beneath the chin.
  if(night>0.) {
    vec3 left=normalize(vec3(-.82,.14,.49));
    vec3 right=normalize(vec3(.84,.09,.55));
    float l=max(0.,dot(N,left)),r=max(0.,dot(N,right));
    float spot=exp(-1.42*length(vec3(abs(P.x)-5.3,P.y-17.8,P.z-3.6)));
    vec3 amber=vec3(1.,.47,.114)*spot;
    vec3 blue=vec3(.14,.49,1.16)*(.28+1.48*l+.41*r);
    vec3 glow=vec3(.091,.388,.91)*pow(max(0.,dot(R,left)),9.)*4.5;
    glow+=vec3(.71,.44,.108)*pow(max(0.,dot(R,right)),8.)*1.98;
    glow+=vec3(.11,.21,.49)*openSky;
    outgoingLight+=night*(blue*diffuseColor.rgb*visibility+
      glow*brdf*mirrorVisibility+amber*sqrt(max(diffuseColor.rgb,vec3(0.)))*2.83);
    // Civil twilight reference. Directional light is the sun until the
    // sky changes to the night field. Ordinary daylight and late-evening
    // lighting use the paths above. Flood locations are estimates.
    float twilight=night*(1.-smoothstep(.106,.186,sunDir.y));
    if(twilight>.0) {
      vec3 east=vec3(17.3,3.47,27.3)-P;
      vec3 west=vec3(-21.9,1.57,21.4)-P;
      float e2=dot(east,east),w2=dot(west,west);
      east=normalize(east);
      west=normalize(west);
      float eCone=dot(east,normalize(vec3(12.2,-16.8,21.3)));
      float wCone=dot(west,normalize(vec3(-15.7,-11.1,19.1)));
      float wrapEast=smoothstep(-.18,1.,dot(N,east));
      float wrapWest=smoothstep(-.18,1.,dot(N,west));
      float eLight=smoothstep(.693,.958,eCone)*wrapEast*1261./(133.+e2);
      float wLight=smoothstep(.675,.975,wCone)*wrapWest*637./(138.+w2);
      // The broad shoulder wash overlaps only along the neck. Each
      // shoulder catches its own pool from below, near the collar line.
      vec3 shoulder=vec3(sign(P.x)*14.68,1.38,15.49)-P;
      float s2=dot(shoulder,shoulder);
      shoulder=normalize(shoulder);
      float sCone=dot(shoulder,normalize(vec3(sign(P.x)*-.74,-2.61,6.231)));
      float sLight=smoothstep(.571,.96,sCone)*smoothstep(-.12,1.,dot(N,shoulder))*166./(29.+s2);
      vec3 irradiance=eLight*vec3(.121,.831,3.086)+wLight*vec3(.126,.231,2.846)+sLight*vec3(.061,.131,4.889);
      vec3 skyAmbient=vec3(.093,.214,.891)*(.61+.39*bent.y);
      // Azimuths on the lateral banks separate the throat and the
      // temples from the face without painting light onto the mesh.
      vec3 rake=normalize(vec3(24.92,28.02,21.53)-P);
      float eastEdge=smoothstep(-.061,.93,dot(rake,N));
      skyAmbient+=vec3(.014,.633,.934)*eastEdge;
      vec3 neck=vec3(-5.18,2.431,21.81)-P;
      float n2=dot(neck,neck);
      neck=normalize(neck);
      float bank=smoothstep(.935,.996,dot(neck,normalize(vec3(-.347,-.527,.864))));
      bank*=smoothstep(-.236,.93,dot(N,neck))*487./(27.+n2);
      irradiance+=vec3(.136,.115,2.766)*bank;
      // Estimate a slotted uplight on the central fold. Its visible
      // height follows the incident angle on the curved throat.
      vec3 uplamp=vec3(.082,.965,18.33)-P;
      float u2=dot(uplamp,uplamp);
      uplamp=normalize(uplamp);
      vec3 axis=normalize(vec3(0.,-.503,.835));
      float slot=smoothstep(.971,.994,dot(uplamp,axis));
      slot*=1.-smoothstep(.002,.047,abs(uplamp.x));
      slot*=(.183+.817*smoothstep(-.19,.721,dot(uplamp,N)))*301./(74.+u2);
      irradiance+=vec3(.071,.255,5.21)*slot;
      // Grazing banks on each side point across the chest. The local
      // clavicle, deltoid and central fold govern the light boundary.
      vec3 crossLight=vec3(sign(P.x)*1.32,1.17,15.58)-P;
      float c2=dot(crossLight,crossLight);
      crossLight=normalize(crossLight);
      float wash=smoothstep(.632,.93,dot(crossLight,normalize(vec3(-sign(P.x)*.868,-.313,.452))));
      wash*=smoothstep(-.219,.884,dot(N,crossLight))*289./(44.+c2);
      irradiance+=vec3(.083,.199,3.542)*wash;
      vec3 edgeRay=normalize(vec3(18.04,5.071,11.85)-P);
      float edgeSpot=smoothstep(.907,.99,dot(edgeRay,normalize(vec3(.891,-.381,.361))));
      float rimAmt=smoothstep(-.003,.827,dot(N,edgeRay));
      irradiance+=vec3(.101,.061,2.951)*edgeSpot*rimAmt;
      vec3 reflected=vec3(.139,.573,.88)*(.66+.34*R.x)*openSky;
      reflected+=vec3(.009,.018,.061)*(1.-openSky);
      reflected+=vec3(.037,.15,.8)*pow(max(0.,dot(east,R)),17.);
      reflected+=vec3(.021,.046,.59)*pow(max(0.,dot(west,R)),21.);
      float ambientAccess=.33+.67*access;
      vec3 bodyLight=diffuseColor.rgb*(irradiance+skyAmbient)*ambientAccess;
      // Rough beads return a broader, cooler lobe than the dark
      // coating. Their silhouette stays defined against the chest.
      bodyLight+=cord*vec3(.001,.016,.041)*smoothstep(-.343,.986,N.x+.43*N.y);
      vec3 wetSky=reflected*brdf*mirrorVisibility;
      vec3 blueWash=bodyLight+.431*wetSky;
      // The copper hoops sit in shadow below the side curls. The bright
      // crescent above is exposed to the open sky, over the light bank.
      vec3 rimLight=vec3(.183,.732,1.66)*pow(max(0.,dot(R,east)),12.);
      rimLight+=vec3(.14,.182,1.521)*pow(max(0.,dot(R,west)),17.);
      vec3 fittings=brdf*(reflected+rimLight)+vec3(.006,.024,.071);
      fittings+=vec3(.098,.211,.099)*smoothstep(26.1,29.1,P.y);
      blueWash=mix(blueWash,fittings,metal);
      // Downward reflections on the bright bottom edge of each hoop.
      blueWash+=metal*mix(vec3(.004,.021,.187),vec3(.045,.077,.11),smoothstep(-.56,.16,P.x))*smoothstep(-.39,.71,-R.y)*(1.-smoothstep(17.,19.,P.y));
      float whiteMark=smoothstep(.14,.298,diffuseColor.g)*(1.-metal);
      blueWash=mix(blueWash,vec3(.028,.246,.442)*(.76-.54*N.y),whiteMark);
      outgoingLight=mix(outgoingLight,blueWash,twilight);
    }
  }
  outgoingLight*=mix(.23,1.,smoothstep(.09,1.14,P.y));
  // Keep subpixel metal edges out of the HDR mip chain on all drivers.
  if(any(isnan(outgoingLight)) || any(isinf(outgoingLight))) outgoingLight=diffuseColor.rgb*.58;
  outgoingLight=clamp(outgoingLight,vec3(0.),vec3(12.));
  #include <opaque_fragment>
`

export function coatSteel(shader: T.WebGLProgramParametersWithUniforms) {
  shader.vertexShader =
    'attribute vec4 steelCone; varying vec4 blockedCone; varying vec3 casting;\n' +
    shader.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\n casting=position; blockedCone=vec4(mat3(modelMatrix)*steelCone.xyz,steelCone.w);',
    )
  shader.fragmentShader =
    surface +
    shader.fragmentShader
      .replace('#include <normal_fragment_maps>', coating)
      .replace('#include <opaque_fragment>', lighting)
}
