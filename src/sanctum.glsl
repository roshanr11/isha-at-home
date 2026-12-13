// Working in scene-linear radiance. There is no illumination survey. The
// apparent sources are broad discs, lamp rows and warm bounce from below.
varying vec3 station, originalNormal, sourceEye;
varying vec2 layerUV;
uniform float lampRows, lamp;
uniform int finishId;
uniform sampler2D crystal, hallLight, offeringLight;
uniform vec2 offeringVisibility;

// Coefficients are measured on four surface charts at their true scale.
// Red is key visibility, green is the free fraction of a short diffuse
// hemisphere and blue is the visibility of the light near the entrance.
vec3 hallAccess(vec2 q,vec2 cell,float footprint) {
  vec2 st=clamp(q,vec2(.005),vec2(.995));
  return textureLod(hallLight,(st+cell)*.5,clamp(log2(max(1.,footprint)),0.,2.48)).rgb;
}
vec3 ceremony(vec2 q,float halfSheet,float footprint) {
  if(offeringVisibility.x<.5 || max(abs(q.x-.5),abs(q.y-.5))>.5)return vec3(1.);
  vec2 uv=vec2(q.x,(clamp(q.y,.006,.994)+halfSheet)*.5);
  vec3 a=textureLod(offeringLight,uv,clamp(log2(max(1.,footprint)),0.,2.4)).rgb;
  return mix(vec3(1.),a,offeringVisibility.xxy);
}
float irradiance(vec3 e) {
  return .052+.229*e.g*e.g+.541*e.r+.178*e.b;
}

float mottling(vec2 p) {
  vec3 m=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
  m+=dot(m,m.yzx+33.33);
  return fract((m.x+m.y)*m.z);
}

float spot(vec3 ray, vec3 to, float exponent) {
  return pow(max(0.,dot(ray,normalize(to))),exponent);
}
float boxEdge(vec2 p,vec2 halfSize) {
  vec2 q=abs(p)-halfSize;
  return length(max(q,vec2(0.)))+min(max(q.x,q.y),0.);
}
// Cook-Torrance with GGX, height-correlated masking and finite source
// broadening. F0 is coloured on the copper and brass, neutral on the stone.
vec3 lobe(vec3 N,vec3 V,vec3 L,float slope,vec3 f0){
  vec3 H=normalize(V+L);
  float nv=clamp(abs(dot(N,V)),.0005,1.);
  float nl=max(dot(N,L),0.);
  float nh=max(dot(N,H),0.);
  float v=max(dot(V,H),0.);
  float a=slope*slope;
  float a2=a*a;
  float k=nh*nh*(a2-1.)+1.;
  float d=.31830989*a2/(k*k+.000001);
  float g=.5/max(.0001,nl*sqrt(nv*nv*(1.-a2)+a2)+nv*sqrt(nl*nl*(1.-a2)+a2));
  vec3 F=f0+(1.-f0)*pow(clamp(1.-v,0.,1.),5.);
  return nl*d*g*F;
}
float nearestWick(vec2 p) {
  // Closest lamp carried by each side of the frame. Distances outside a
  // run clamp to the terminal cup, including in the diagonal corners.
  float i=clamp(floor((2.646-p.y)/.6615+.5),0.,8.);
  float j=clamp(floor((abs(p.x)-.965)/.439+.5),0.,3.);
  vec2 q=vec2(abs(p.x),p.y);
  float a=length(q-vec2(2.7145,2.646-i*.6615));
  float b=length(q-vec2(.965+.439*j,2.646));
  return min(a,b);
}
vec3 interiorRadiance(vec3 sun,vec3 base) {
  vec3 p=station;
  vec3 V=normalize(sourceEye-p);
  vec3 N=normalize(originalNormal);
  if(dot(V,N)<0.)N=-N;
  vec3 ray=reflect(-V,N);
  float nv=clamp(dot(N,V),0.,1.);
  vec3 L=normalize(vec3(-.32,7.92,1.57)-p);
  float distant=smoothstep(10.57,15.37,length(sourceEye.xz));
  float h=p.y, r=length(p.xz);
  float day=1.-smoothstep(.21,.795,lamp);
  float light=1.-.742*lampRows;
  float scale=(.79+.21*lamp)*light*mix(.934,1.66,distant);
  float low=sparseLight;
  vec2 st=abs(N.y)>.68 ? p.xz : vec2(p.x-.76*p.z,p.y);
  vec3 steps=fwidth(p);
  vec2 cellPixel=clamp(fwidth(layerUV),vec2(.0003),vec2(.48));
  float texel=max(1.,length(steps)*760.);
  vec3 fine=textureLod(crystal,st*1.462,log2(texel*1.46)).rgb;
  vec3 broad=textureLod(crystal,st*.33,log2(texel*.33)).rgb;
  float grain=clamp(.373+1.02*fine.g+.974*broad.r,.39,1.61);
  float patina=clamp(.55+.73*fine.r+.41*broad.g,.42,1.47);
  float top=max(0.,N.y);
  float direct=max(.0,dot(N,L));
  float edge=pow(1.-nv,4.);
  vec3 amber=vec3(1.,.482,.162);
  vec3 warm=vec3(1.,.712,.412);
  vec3 result=vec3(.0);
  float channel=boxEdge(p.xz,vec2(2.83553,2.76712));
  float pad=boxEdge(p.xz,vec2(1.69,1.752));
  float stand=boxEdge(p.xz-vec2(0.,3.174),vec2(.667,.726));
  float wick=nearestWick(p.xz);
  float halo=exp(-12.*wick)*(1.-low)*offeringVisibility.x;
  float domeBeam=exp(-.162*(p.x*p.x+(p.z-.4)*(p.z-.4)));
  vec2 shelf=vec2(p.x+3.6,p.z+3.05)/7.2;
  float lobeSize=texel*.117;
  if(finishId==0) {
    // Burnished black stone. Slight spatial variation in the slope
    // produces an elongated crown reflection and dark grazing flanks.
    float crown=smoothstep(3.695,4.18,h);
    vec3 dark=vec3(.013,.0093,.0086);
    float sides=pow(max(0.,dot(N,normalize(vec3(.59,.11,.806)))),15.)+
                .8*pow(max(0.,dot(N,normalize(vec3(-.6,.12,.789)))),13.);
    vec3 refl=lobe(N,V,L,.372+.108*(grain-.91),vec3(.052))*
      vec3(12.21,10.87,8.53);
    refl+=warm*spot(ray,vec3(.05,.982,.24),21.)*1.34;
    refl+=vec3(.51,.29,.196)*spot(ray,vec3(.18,.25,-.8),34.);
    float lap=.21+1.16*direct+.78*sides;
    float join=1.-.59*exp(-18.*max(.0,h-1.697));
    result=(dark*lap*patina+refl+.043*warm*sides+edge*vec3(.17,.104,.064))*join;
    result+=crown*crown*vec3(.292,.179,.08);
    result*=mix(1.,.018+.81*smoothstep(.0,.62,-N.z+.54*N.y),low);
    if(low>.5){
      float rimLight=max(0.,dot(N,normalize(vec3(-.093,.925,.37))));
      result=vec3(.003,.0024,.0018)*patina+vec3(1.895,1.72,1.267)*pow(rimLight,4.6);
      result+=vec3(.759,.604,.436)*pow(max(0.,N.z),14.);
    }else if(backLight>.5)result=vec3(.0065,.002,.00076)*patina+vec3(.816,.38,.068)*edge*.056;
    else {
      float rimSpot=exp(-15.*abs(N.x-.783))*max(.0,N.z);
      float sideGlow=.038+.127*rimSpot;
      result*=.838+.248*grain;
      result+=sideGlow*warm*pow(abs(N.x),4.)*smoothstep(1.71,2.3,h);
    }
    if(rearLight>.5)return vec3(.055,.043,.046)*(.871+.212*grain)
      +vec3(.207,.193,.217)*edge+vec3(.11,.108,.136)*crown*crown;
    if(lampRows>.5)result=(result*.235+vec3(.032,.0092,.0043))*(.53+.48*grain);
    if(distant>.1)result*=mix(vec3(1.),vec3(1.92,.728,.339),distant);
    return result*(.91+.093*grain)*(1.+distant*.34);
  } else if(finishId==2 || finishId==1 || finishId==8) {
    bool coil=finishId==2;
    bool wire=finishId==8;
    vec3 tint=coil ? vec3(.543,.232,.088) : wire ? vec3(.66,.326,.158) : vec3(.758,.372,.089);
    vec3 f0=coil?vec3(.822,.463,.269):vec3(.954,.715,.287);
    float turns=sin((r+.012*broad.g)*87.);
    float rub=.89+.084*turns+.085*grain;
    float seam=abs(fract((h-.468)/.17736)-.5);
    float groove=1.-.58*smoothstep(.212,.486,seam)*(1.-smoothstep(1.575,1.709,h));
    float green=.88+.61*(broad.g-.235);
    float stage=clamp(.11+top*.36+max(ray.y,0.)*.21+direct*.13,.04,.95);
    float sweep=pow(max(0.,dot(ray,normalize(vec3(.77,.27,.31)))),12.)+
      .6*pow(max(0.,dot(ray,normalize(vec3(-.79,.18,.6)))),16.);
    vec3 emitter=lobe(N,V,L,coil?.564:.367,f0)*(.9+.18*grain)*warm;
    vec3 metal=tint*stage*patina+warm*f0*(.069*edge+.24*sweep+.294*spot(ray,vec3(0.,1.,-.07),11.));
    if(coil) {
      float shine=.59+.42*top+.16*step(.5,N.y);
      float joint=1.-.79*exp(-9.*max(.0,r-.518));
      float drip=1.-.26*exp(-12.*max(.0,2.49-p.z))*smoothstep(.66,1.37,h);
      result=(metal*shine*green*joint+emitter*.82+vec3(.064,.024,.006)*top)*rub*groove*drip;
      float ringShade=1.-.84*exp(-6.3*max(.0,r-.509))*smoothstep(1.522,1.691,h);
      float sideShade=mix(.338,1.,smoothstep(-.49,.94,N.y));
      float polish=.742+.33*grain+.368*(broad.r-.311)+.094*sin(48.*h-10.*r);
      float hood=smoothstep(1.638,1.863,p.z)*(1.-smoothstep(.0,.464,abs(p.x)));
      float darkLip=1.-hood*.67*max(.0,.62-N.y);
      result*=sideShade*ringShade*polish*darkLip;
      result+=vec3(.147,.089,.023)*pow(top,11.)*grain*ringShade;
      if(h>1.57 && top>.24){
        vec2 onLip=(p.xz+vec2(1.8,1.73))/vec2(3.6,4.4);
        vec3 flux=hallAccess(onLip,vec2(0.,1.),texel*.21);
        vec3 clothShade=ceremony(onLip,1.,texel*.21);
        float patination=1.-.548*exp(-57.*abs(r-.526))*grain;
        float edgeWear=.766+.23*grain+.17*clamp((broad.r-.26)*4.,-.8,1.);
        float recess=1.-.273*exp(-57.*abs(r-1.172+.018*broad.g));
        float vis=irradiance(flux)*(.43+.57*clothShade.b);
        result*=mix(1.,vis*edgeWear*recess*patination,smoothstep(.24,.79,top));
      }
      if(rearLight>.5)return (vec3(.053,.023,.016)*(.613+.297*grain)+.168*result)*groove;
      if(backLight>.5)result*=vec3(.146,.107,.052)*(.77+.33*grain);
      if(lampRows>.5)result*=vec3(.486,.19,.11);
      if(distant>.1)result*=mix(vec3(1.),vec3(2.41,.778,.276),distant);
    }else if(wire) {
      if(rearLight>.5)return vec3(.081,.034,.015)*(.69+.31*grain);
      result=metal*.83+vec3(.124,.053,.027)*(.55+.55*patina)+emitter*.84;
    }else{
      float horizon=pow(1.-min(1.,abs(ray.y)),4.);
      float az=atan(ray.x,ray.z);
      float spark=pow(.5+.5*cos(az*4.257+1.1*ray.y),8.)*exp(-3.6*abs(ray.y-.43));
      result=metal*.342+emitter*1.27+f0*(.016+.34*horizon+spark*2.17+halo*.21)*warm;
      result*=smoothstep(-1.,.396,N.y)*.94+.06;
      if(abs(p.x)>.7&&abs(p.x)<1.15&&p.z>2.894&&h<.62){
        float band=pow(1.-min(1.,abs(ray.y-.36)),19.);
        float curved=pow(max(.0,dot(ray,normalize(vec3(.2,.884,-.3)))),11.);
        result=metal*.117+warm*f0*(.013+band*.42+curved*6.7)+emitter*1.9;
      }
      if(backLight>.5)result*=.31;
    }
    if(low>.5) {
      float rim=pow(top,7.)*smoothstep(1.583,1.724,h)+.043*pow(max(.0,N.z),5.);
      result=result*vec3(.009,.014,.023)+vec3(1.581,1.372,.937)*rim*domeBeam*grain;
    }
    return result*(.55+.45*scale);
  } else if(finishId==3) {
    float folds=1.+.046*sin(269.*p.x+h*.8)+.057*sin(h*142.+p.x*7.);
    float hem=1.-.49*exp(-43.*abs(h-1.608));
    result=vec3(1.97,1.352,.613)*(.57+.773*direct)*folds*hem*patina;
    if(rearLight>.5)return vec3(.608,.483,.361)*folds*(.681+.27*grain);
    if(backLight>.5)return result*vec3(.551,.13,.008);
    if(lampRows>.5)return result*vec3(2.71,1.24,.31);
    if(distant>.0)return result*mix(vec3(1.),vec3(1.46,.721,.224),distant);
    return result*mix(1.,.049+1.1*max(0.,-N.z),low)*(.58+.42*scale);
  } else if(finishId==4) return vec3(.006,.002,.001);
  else if(finishId==5) {
    // Approximate local reflections of the coils with a plane-reflected
    // ray and the actual cylinder dimensions. Never sample a screen image.
    float t=clamp((.901-p.y)/max(.02,ray.y),0.,8.);
    float body=1.-smoothstep(1.405,1.733,length(p.xz+t*ray.xz));
    float Fresnel=.023+.977*pow(1.-nv,5.);
    float surround=clamp(min(min(pad,-channel-.219),stand)*14.,0.,1.);
    float ripple=.93+.29*fine.g+.087*sin(58.*p.z+19.*p.x+broad.r*7.);
    vec3 pool=vec3(.094,.057,.026)*(.56+.447*patina);
    vec3 reflected=mix(vec3(.333,.167,.098)*(.64+.24*top),vec3(.022,.013,.011),body);
    result=mix(pool,reflected,Fresnel*ripple)+vec3(.23,.09,.011)*halo;
    vec3 flux=hallAccess(shelf,vec2(1.,0.),lobeSize);
    if(rearLight>.5){
      vec3 sky=vec3(.538,.691,.85);
      return mix(sky,sky*.091,body)*(.68+.389*ripple)*(.701+.292*surround);
    }
    result*= (.44+.56*surround)*(.21+.79*irradiance(flux));
  } else if(finishId==6 || finishId==7) {
    float shade=1.-.77*exp(-10.*max(.0,r-1.491));
    vec3 c=finishId==6 ? vec3(.856,.483,.211) : vec3(.302,.152,.061);
    float bed=finishId==7?.316:.61;
    float sub=.79+.21*smoothstep(.318,.479,h);
    float lightCup=1.-.83*exp(-23.*abs(wick-.029))*offeringVisibility.x;
    result=c*sub*shade*(.173+bed*direct+top*.29)*(.64+.355*grain)*lightCup;
    result+=vec3(.65,.293,.061)*halo*top;
    result+=lobe(N,V,L,.581,vec3(.049))*warm;
    FaceSample slab=sampleFace(1,fract(st*.78),0.,texel/974.);
    result*=mix(vec3(1.),slab.reflectance,.389);
    if (h>.48 && p.z>2.2)result*=.925;
    vec3 flux=hallAccess(shelf,vec2(1.,0.),lobeSize);
    vec3 extra=ceremony(shelf,0.,lobeSize);
    float vis=irradiance(flux)*(.176+.21*extra.g+.614*extra.r)*(.32+.68*extra.b);
    result*=mix(.801,vis,top);
    result+=vec3(.51,.149,.012)*halo*top;
    if(rearLight>.5){
      float specular=smoothstep(.72,.991,top)*smoothstep(1.732,2.57,abs(p.x))*(.89+.259*grain);
      result=result*.485+vec3(1.761,2.128,2.44)*specular;
    }
    if(backLight>.5)result*=vec3(.318,.238,.112);
    if(lampRows>.5)result*=vec3(2.406,1.32,.54);
    if(distant>.0)result*=mix(vec3(1.),vec3(2.73,1.03,.337),distant);
  } else if(finishId==9) {
    // Fractured granite and the darker inset pavement share a laying
    // direction. Respect each slab's edges instead of stamping source grout.
    vec2 tile=vec2(.633,.482);
    vec2 at=(p.xz+vec2(0.,.121))/tile;
    vec2 cell=floor(at), uv=fract(at);
    float seed=mottling(cell);
    vec2 edges=min(uv,1.-uv)*tile;
    float seam=min(edges.x,edges.y);
    float footprint=texel/760.;
    float w=clamp(min(steps.x,steps.z)*.34,.001,.047);
    float grout=(1.-smoothstep(.0001,.0039+w,seam))*.004/(w+.0038);
    float cut=exp(-abs(seam-.007)*256.)*.007/(w+.006);
    FaceSample slab=sampleFace(1,uv,seed*3.995,footprint/.533);
    FaceSample salt=sampleFace(0,.731*p.xz+seed,0.,footprint*.731);
    float gleam=clamp(.51+.94*(slab.roughness-.53),.31,.90);
    vec3 ng=normalize(N+vec3(.69*slab.tilt.x+.157*salt.tilt.x,.0,.71*slab.tilt.y+.144*salt.tilt.y));
    vec3 fleck=mix(vec3(.79),vec3(1.22),seed)*(.65+.35*grain);
    fleck*=mix(vec3(1.),slab.reflectance,.64)*mix(vec3(1.),salt.reflectance,.279);
    float inlay=1.-step(5.21,abs((cell.x+.5)*tile.x));
    inlay*=1.-step(5.14,abs((cell.y+.5)*tile.y-.121));
    float stripe=1.-smoothstep(.061,.081,abs(channel-.075));
    vec3 flux=hallAccess(.5+p.xz/23.,vec2(0.),texel*.0366);
    vec3 extra=ceremony(shelf,0.,lobeSize);
    float shadeVessels=.085+.713*extra.r+.202*extra.g;
    float shadow=irradiance(flux)*shadeVessels*(1.-.484*exp(-7.43*max(0.,min(stand,channel))));
    float sunbeam=exp(-.121*(p.x*p.x+.61*(p.z+4.41)*(p.z+4.41)));
    float spill=exp(-.197*(p.x*p.x+.69*(p.z-6.88)*(p.z-6.88)));
    float pool=exp(-.051*((p.x+5.81)*(p.x+5.81)+(p.z+.93)*(p.z+.93)));
    float peripheral=1.-.721*smoothstep(5.95,11.4,r);
    float fall=.371+1.31*sunbeam+1.1*spill+.975*pool;
    fall*=peripheral*(.79+.66*smoothstep(.123,.54,broad.r));
    vec3 c=mix(vec3(.615,.284,.098),vec3(.392,.187,.052),inlay);
    vec3 bounce=c*fall+.814*vec3(.91,.56,.194)*stripe;
    result=bounce*fleck*(1.-1.01*grout+.239*cut);
    vec3 reflected=reflect(-V,ng);
    float brushed=spot(reflected,vec3(.012,.591,-.643),21.);
    result+=.198*brushed*warm*(.54+.47*grain);
    result+=lobe(ng,V,L,gleam,vec3(.057))*vec3(3.66,1.87,.687);
    result+=.34*halo*amber+sun*day*.16;
    result*=shadow*(1.-.34*smoothstep(9.87,10.91,r));
    if(low>.5)result+=.536*warm*length(flux.rg)*domeBeam*fleck;
    if(stand<.32)result*=1.-.54*exp(-15.*max(.0,stand));
    if(lampRows>.5){
      float trail=exp(-2.46*abs(p.z-7.17))*exp(-3.65*max(.0,abs(p.x)-.92));
      float line=exp(-9.24*abs(abs(p.x)-.945))*exp(-.68*abs(p.z-5.766));
      result*=vec3(1.49,.91,.376);
      float spark=pow(.5+.5*cos((p.x+.052)*55.115),5.);
      result+=vec3(5.65,2.54,.67)*trail*spark*exp(-abs(p.z-7.1)*3.51);
      result+=vec3(1.54,.636,.126)*grain*(trail+.673*line);
    }
    if(rearLight>.5){
      float occluder=1.-smoothstep(.433,1.08,abs(p.x)+.039*grain);
      float glint=pow(1.-nv,1.26)*1.105*exp(-1.649*abs(abs(p.x)-1.184))*(.737+.261*grain);
      result=.278*result+vec3(.061,.041,.038)*(.773+.236*grain)+vec3(.739,.738,.765)*glint*(1.-occluder)*shadow;
    }
    if (backLight>.5)result*=vec3(.8,.606,.431);
    if(distant>.0)result=mix(result,result*vec3(2.57,1.248,.292)+vec3(.315,.066,.001)*shadow,distant);
  } else if(finishId==18) {
    float d=exp(-5.*max(0.,h-.322));
    float exposure=clamp(.53-.4*N.z+.31*N.y-.23*N.x,.075,1.19);
    float stain=1.-.31*exp(-14.*abs(h-.35))*grain;
    vec3 surface=vec3(.399,.242,.143)*(.53+.57*grain)*stain;
    surface*=vec3(1.04,.84,.651)*(.537+exposure*.61)*(1.-.327*d);
    if(lampRows>.5)surface*=vec3(1.499,.937,.575)+vec3(1.97,.63,.051)*d;
    if(distant>.0)surface*=mix(vec3(1.),vec3(1.319,.639,.307),distant);
    return surface*mix(1.,.014,low);
  } else if(finishId==19) {
    float polished=spot(ray,vec3(.19,.793,.418),63.);
    return (vec3(.038,.014,.007)*(.42+.54*direct)+polished*warm*1.32)*mix(1.,.017,low);
  } else if(finishId==20) {
    float horizon=pow(max(.0,1.-abs(ray.y)),11.);
    float ring=pow(.5+.5*sin(7.*atan(ray.x,ray.z)),7.);
    float glint=spot(ray,vec3(.09,.983,-.17),12.);
    vec3 simple=vec3(.068,.023,.007)*grain*(.25+.71*direct);
    simple+=vec3(.849,.371,.129)*(.287*horizon*ring+1.84*glint+.213*pow(top,6.));
    return simple*mix(1.,.011,low);
  } else if(finishId==10) {
    return base*vec3(1.913,.958,.499)*(.73+.795*direct)*(.63+.37*scale)*(1.-.83*backLight);
  } else if(finishId==11) {
    return vec3(24.3,9.1,1.17);
  } else if(finishId==12) {
    if(rearLight>.5)return vec3(.023,.017,.013)*grain;
    float leaves=.71+1.31*fine.r+.364*sin(127.*p.y+.79*sin(p.x*169.));
    return vec3(.354,.274,.027)*(.228+direct*2.38+.32*fine.g)*(.82+.39*scale)*leaves;
  } else {
    // Ring of 27 recessed cells. Shade the returns according to their
    // true distance behind the stone face and the overhead lintel.
    vec2 strips=vec2(atan(p.x,-p.z)*11.04,h);
    float stain=textureLod(crystal,strips*.72,log2(texel*.72)).g;
    vec2 cell=floor(layerUV), uv=fract(layerUV);
    float q=mottling(cell);
    float footprint=max(cellPixel.x,cellPixel.y);
    float salt=.682+.493*stain+.176*q;
    float recess=exp(-max(.0,r-10.535)*2.69);
    float soffit=1.-.43*exp(-max(.0,1.46-h)*11.);
    float ground=.71+.46*smoothstep(.323,1.461,h);
    if(finishId==13) {
      // The lateral ends have a stronger occlusion term. Recover the
      // face frame from the local radius, rather than world X or Z.
      FaceSample face=sampleFace(2,uv,q*3.999,footprint);
      float lightSide=max(.0,dot(N,normalize(vec3(-p.x,.28,-p.z))));
      float chip=clamp(.691+1.291*face.tilt.y+.32*face.reflectance.g,.252,1.41);
      float block=.397+.829*q;
      float opening=.191+.809*lightSide;
      // Smooth the *coverage* of each mortar stripe over the receiving
      // pixel. Hard clamping turns shallow joints into sparkling dots.
      vec2 normalEdge=min(uv,1.-uv);
      vec2 border=vec2(.055,.067)*clamp(.949+.35*(grain-1.)+.22*(face.reflectance.g-.93),.66,1.28);
      vec2 coverage=clamp((border-normalEdge)/cellPixel+.5,0.,1.);
      coverage=min(coverage,border*2./cellPixel);
      float join=1.-(1.-coverage.x)*(1.-coverage.y);
      float line=1.-smoothstep(.004,.12+footprint,min(normalEdge.x,normalEdge.y));
      vec3 bed=vec3(.147,.067,.024)*(.67+.309*grain)*block*chip;
      bed*=mix(vec3(1.),face.reflectance,.342)*(1.-.37*line);
      vec3 grout=vec3(.637,.364,.149)*(.75+.279*grain);
      result=mix(bed,grout,join)*salt*(.027+.964*recess)*soffit*ground*opening;
    } else if(finishId==14) {
      FaceSample slab=sampleFace(1,uv,q*3.999,footprint);
      float joint=1.-smoothstep(.001,.004+cellPixel.x*.47,min(uv.x,1.-uv.x));
      float soot=.945-.267*exp(-24.*abs(h-2.04))-.122*exp(-23.*abs(h-1.474));
      result=vec3(.311,.171,.083)*(.641+.382*grain)*(.43+.57*recess)*soot;
      result*=mix(vec3(1.),slab.reflectance,.35)*(.847+.19*q)*(1.-.767*joint);
    } else if(finishId==15) {
      float bounce=.208+.569*max(.0,N.y)+.29*abs(N.x);
      result=vec3(.347,.196,.086)*bounce*salt*grain;
    } else if(finishId==16) {
      if(h>2.02)return rearLight>.5 ? vec3(.148,.233,.262):vec3(.003,.002,.002);
      vec2 id=vec2(strips.x*3.63+mod(floor((h-.336)/.227),2.)*.386,(h-.336)/.227);
      vec2 edge=abs(fract(id)-.5);
      float mortar=smoothstep(.418,.491,max(edge.x,edge.y));
      float mark=mottling(floor(id));
      FaceSample face=sampleFace(2,fract(id),mark*3.999,texel/227.);
      float block=.589+.82*mark+1.381*mortar;
      float opening=.29+.721*(1.-smoothstep(.376,1.486,h));
      result=vec3(.099,.047,.018)*block*grain*opening*soffit;
      result*=mix(vec3(1.),face.reflectance,.413);
    } else {
      float threshold=1.-smoothstep(.328,.435,h);
      vec3 ledge=vec3(.277,.139,.06)*(.497+top*.27+.24*recess);
      vec3 stone=vec3(.175,.093,.033)*(.49+.661*recess)*grain;
      result=mix(ledge,stone,threshold)*salt;
    }
    vec2 drum=vec2(.5+strips.x/(6.2831853*11.04),(p.y-.3)/1.79);
    vec3 flux=hallAccess(drum,vec2(1.),texel*.171);
    result*=.91+.23*sin(strips.x*.85)+.151*cos(strips.x*.297);
    result*=.52+.384*flux.r+.563*flux.g+.197*flux.b;
    if(low>.5)result+=.023*warm*grain;
    result+=day*sun*.056;
    result*=mix(vec3(1.),vec3(.459,.447,.333),backLight);
    result*=mix(vec3(1.),vec3(1.6,.936,.341),distant);
    if(lampRows>.5) {
      float t=atan(p.x,-p.z)*4.933803;
      float glint=exp(-15.*abs(fract(t)-.5));
      result+=vec3(4.27,1.194,.083)*exp(-5.59*abs(h-2.071))*(.43+.58*glint);
      result*=vec3(1.34,.991,.638);
    }
  }
  return result*scale*mix(vec3(1.),vec3(.021,.032,.037)+.27*domeBeam*top*vec3(.89,1.,1.54),low);
}
