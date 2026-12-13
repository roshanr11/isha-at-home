// Working in scene-linear radiance. There is no illumination survey. The
// apparent sources are broad discs, lamp rows and warm bounce from below.
varying vec3 station, originalNormal, sourceEye;
uniform float lampRows, lamp;
uniform int finishId;
uniform sampler2D crystal;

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
  float halo=exp(-12.*wick)*(1.-low);
  float domeBeam=exp(-.16*(p.x*p.x+(p.z-.53)*(p.z-.53)));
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
    if(backLight>.5)result=vec3(.019,.008,.0037)*patina+vec3(1.62,.91,.33)*edge*.056;
    if(lampRows>.5)result*=vec3(.38,.196,.085);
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
      if(backLight>.5)result*=vec3(.171,.131,.087)*(.79+.32*grain);
      if(lampRows>.5)result*=vec3(.332,.174,.113);
    }else if(wire) {
      result=metal*.83+vec3(.124,.053,.027)*(.55+.55*patina)+emitter*.84;
    }else{
      float horizon=pow(1.-min(1.,abs(ray.y)),4.);
      float az=atan(ray.x,ray.z);
      float spark=pow(.5+.5*cos(az*4.257+1.1*ray.y),8.)*exp(-3.6*abs(ray.y-.43));
      result=metal*.342+emitter*1.27+f0*(.016+.34*horizon+spark*2.17+halo*.21)*warm;
      result*=smoothstep(-1.,.396,N.y)*.94+.06;
      if(backLight>.5)result*=.31;
    }
    if(low>.5) {
      float rim=pow(top,6.)+pow(max(.0,-N.z),5.);
      result=result*vec3(.023,.04,.059)+vec3(.513,.431,.33)*rim*domeBeam*grain;
    }
    return result*(.55+.45*scale);
  } else if(finishId==3) {
    float folds=1.+.046*sin(269.*p.x+h*.8)+.057*sin(h*142.+p.x*7.);
    float hem=1.-.49*exp(-43.*abs(h-1.608));
    result=vec3(1.97,1.352,.613)*(.57+.773*direct)*folds*hem*patina;
    if(backLight>.5)return result*vec3(.406,.136,.014);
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
    result*=.44+.56*surround;
  } else if(finishId==6 || finishId==7) {
    float shade=1.-.77*exp(-10.*max(.0,r-1.491));
    vec3 c=finishId==6 ? vec3(.856,.483,.211) : vec3(.302,.152,.061);
    float bed=finishId==7?.316:.61;
    float sub=.79+.21*smoothstep(.318,.479,h);
    float lightCup=1.-.83*exp(-23.*abs(wick-.029));
    result=c*sub*shade*(.173+bed*direct+top*.29)*(.64+.355*grain)*lightCup;
    result+=vec3(.65,.293,.061)*halo*top;
    result+=lobe(N,V,L,.581,vec3(.049))*warm;
    FaceSample slab=sampleFace(1,fract(st*.78),0.,texel/974.);
    result*=mix(vec3(1.),slab.reflectance,.389);
    if (h>.48 && p.z>2.2)result*=.925;
    if(backLight>.5)result*=vec3(.38,.31,.186);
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
    float shadow=1.-.877*exp(-5.87*max(0.,min(stand,channel)));
    vec2 column=vec2(abs(p.x)-.643,p.z-6.96);
    float post=boxEdge(column,vec2(.092,.109));
    shadow*=1.-.77*exp(-9.*max(.0,post));
    shadow*=1.-.85*exp(-9.*max(.0,length(p.xz-vec2(.0,6.43))-.2));
    vec2 axis=vec2(abs(p.x)-.643-.21*(p.z-6.96),p.z-6.96);
    shadow*=1.-.746*exp(-11.*max(0.,abs(axis.x)-.091))*smoothstep(-.12,.12,axis.y)*exp(-2.4*abs(axis.y));
    float vessels=length(vec2(abs(p.x)-.922,p.z-3.125));
    shadow*=1.-(1.-low)*.912*exp(-15.*max(0.,vessels-.19));
    float sunbeam=exp(-.121*(p.x*p.x+.61*(p.z+4.41)*(p.z+4.41)));
    float spill=exp(-.197*(p.x*p.x+.69*(p.z-6.88)*(p.z-6.88)));
    float pool=exp(-.051*((p.x+5.81)*(p.x+5.81)+(p.z+.93)*(p.z+.93)));
    float fall=.47+.861*sunbeam+.84*spill+1.081*pool;
    vec3 c=mix(vec3(.667,.312,.094),vec3(.314,.154,.047),inlay);
    vec3 bounce=c*fall+.814*vec3(.91,.56,.194)*stripe;
    result=bounce*fleck*(1.-.94*grout+.37*cut);
    vec3 reflected=reflect(-V,ng);
    float brushed=spot(reflected,vec3(.012,.591,-.643),21.);
    result+=.198*brushed*warm*(.54+.47*grain);
    result+=lobe(ng,V,L,gleam,vec3(.057))*vec3(3.66,1.87,.687);
    result+=.34*halo*amber+sun*day*.16;
    result*=shadow*(1.-.6*smoothstep(9.87,10.91,r));
    if(lampRows>.5){
      float trail=exp(-2.46*abs(p.z-7.17))*exp(-3.65*max(.0,abs(p.x)-.92));
      float line=exp(-9.24*abs(abs(p.x)-.945))*exp(-.68*abs(p.z-5.766));
      result*=vec3(1.87,1.15,.68);
      result+=vec3(1.54,.636,.126)*grain*(trail+.673*line);
    }
    if (backLight>.5)result*=vec3(.8,.606,.431);
    if(distant>.0)result=mix(result,result*vec3(2.09,1.231,.39)+vec3(.287,.071,.004),distant);
  } else if(finishId==10) {
    return base*vec3(1.913,.958,.499)*(.73+.795*direct)*(.63+.37*scale)*(1.-.83*backLight);
  } else if(finishId==11) {
    return vec3(24.3,9.1,1.17);
  } else if(finishId==12) {
    return vec3(.37,.286,.053)*(.424+direct*1.58+.39*fine.g)*(.82+.46*scale);
  } else {
    // Ring of 27 recessed cells. Shade the returns according to their
    // true distance behind the stone face and the overhead lintel.
    vec2 strips=vec2(atan(p.x,-p.z)*11.04,h);
    float stain=textureLod(crystal,strips*.72,log2(texel*.72)).g;
    float q=mottling(floor(vec2(strips.x*4.5,h*4.3)));
    FaceSample face=sampleFace(2,fract(vec2(strips.x*3.17,h*4.38)),q*3.99,texel/198.);
    float salt=.722+.432*stain+.17*q;
    float chips=clamp(.77+.518*face.tilt.y+.164*face.reflectance.g,.271,1.59);
    float line=abs(fract((h-.336)/.227)-.5);
    float lightJoint=smoothstep(.441,.499,line);
    float recess=exp(-max(.0,r-10.6)*2.16);
    float soffit=1.-.46*exp(-max(.0,1.463-h)*9.);
    float ground=.73+.47*smoothstep(.336,.947,h);
    if(finishId==13) {
      float block=.37+.816*mottling(floor(vec2(strips.x*2.943,h*4.405)));
      result=vec3(.178,.072,.019)*salt*grain*block*recess*soffit*ground*chips;
      result+=vec3(.39,.231,.103)*lightJoint*recess;
    } else if(finishId==14) {
      result=vec3(.509,.241,.081)*(.63+.419*grain)*(.34+.66*recess);
      result*=1.-.44*smoothstep(.481,.5,abs(fract(strips.x*.433)-.5));
    } else if(finishId==15) {
      result=vec3(.316,.181,.087)*(.38+.66*max(.0,N.y)+.22*abs(N.x))*salt;
    } else if(finishId==16) {
      if(h>2.02)return vec3(.003,.002,.002);
      vec2 id=vec2(strips.x*3.89+mod(floor(h*4.3),2.)*.37,h*4.3);
      vec2 e=abs(fract(id)-.5);
      float mortar=smoothstep(.421,.493,max(e.x,e.y));
      float block=.37+.76*mottling(floor(id))+1.49*mortar;
      result=vec3(.161,.068,.022)*block*grain*(.52+1.04*recess)*soffit*chips;
    } else result=vec3(.423,.217,.106)*salt*(.43+top*.67+.28*recess);
    result*=.92+.156*sin(strips.x*.85);
    result+=day*sun*.136;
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
