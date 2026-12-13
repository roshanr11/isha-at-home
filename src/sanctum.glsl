// Working in scene-linear radiance. There is no illumination survey. The
// apparent sources are broad discs, lamp rows and warm bounce from below.
varying vec3 station, originalNormal, sourceEye;
uniform float lampRows, sparseLight, lamp;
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
  float i=clamp(floor((3.35-p.y)/.736+.5),0.,8.);
  float j=clamp(floor((abs(p.x)-1.064)/.532+.5),0.,3.);
  vec2 q=vec2(abs(p.x),p.y);
  float a=length(q-vec2(2.721,3.35-i*.736));
  float b=length(q-vec2(1.064+.532*j,3.35));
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
  float light=1.-.796*lampRows;
  float scale=(.79+.21*lamp)*light*mix(.878,1.69,distant);
  float low=sparseLight;
  vec2 st=abs(N.y)>.68 ? p.xz : vec2(p.x-.76*p.z,p.y);
  float texel=max(1.,length(fwidth(p))*760.);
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
  float channel=boxEdge(p.xz-vec2(0.,.37),vec2(2.847,3.11));
  float pad=boxEdge(p.xz-vec2(0.,.246),vec2(1.761,2.07));
  float stand=boxEdge(p.xz-vec2(0.,3.932),vec2(.684,.842));
  float wick=nearestWick(p.xz);
  float halo=exp(-12.*wick);
  if(finishId==0) {
    // Burnished black stone. Slight spatial variation in the slope
    // produces an elongated crown reflection and dark grazing flanks.
    float crown=smoothstep(3.58,4.17,h);
    vec3 dark=vec3(.013,.0093,.0086);
    float sides=pow(max(0.,dot(N,normalize(vec3(.59,.11,.806)))),15.)+
                .8*pow(max(0.,dot(N,normalize(vec3(-.6,.12,.789)))),13.);
    vec3 refl=lobe(N,V,L,.415+.087*(grain-.91),vec3(.052))*
      vec3(8.41,7.08,5.02);
    refl+=warm*spot(ray,vec3(.05,.982,.24),21.)*1.34;
    refl+=vec3(.51,.29,.196)*spot(ray,vec3(.18,.25,-.8),34.);
    float lap=.21+1.16*direct+.78*sides;
    float join=1.-.59*exp(-18.*max(.0,h-1.564));
    result=(dark*lap*patina+refl+.043*warm*sides+edge*vec3(.17,.104,.064))*join;
    result+=crown*crown*vec3(.36,.253,.146);
    result*=mix(1.,.024+.83*smoothstep(.0,.62,-N.z+.29*N.y),low);
    return result*(.91+.093*grain)*(1.+distant*.34);
  } else if(finishId==2 || finishId==1 || finishId==8) {
    bool coil=finishId==2;
    bool wire=finishId==8;
    vec3 tint=coil ? vec3(.76,.34,.142) : wire ? vec3(.66,.326,.158) : vec3(.953,.579,.196);
    vec3 f0=coil?vec3(.822,.463,.269):vec3(.954,.715,.287);
    float turns=sin((r+.012*broad.g)*87.);
    float rub=.89+.084*turns+.085*grain;
    float seam=abs(fract((h-.459)/.1562)-.5);
    float groove=1.-.58*smoothstep(.212,.486,seam)*(1.-smoothstep(1.423,1.548,h));
    float green=.88+.61*(broad.g-.235);
    float stage=clamp(.11+top*.36+max(ray.y,0.)*.21+direct*.13,.04,.95);
    float sweep=pow(max(0.,dot(ray,normalize(vec3(.77,.27,.31)))),12.)+
      .6*pow(max(0.,dot(ray,normalize(vec3(-.79,.18,.6)))),16.);
    vec3 emitter=lobe(N,V,L,coil?.564:.367,f0)*(.9+.18*grain)*warm;
    vec3 metal=tint*stage*patina+warm*f0*(.069*edge+.24*sweep+.294*spot(ray,vec3(0.,1.,-.07),11.));
    if(coil) {
      float shine=.67+.47*top+.19*step(.5,N.y);
      float joint=1.-.79*exp(-9.*max(.0,r-.575));
      float drip=1.-.26*exp(-12.*max(.0,2.49-p.z))*smoothstep(.66,1.37,h);
      result=(metal*shine*green*joint+emitter*.82+vec3(.064,.024,.006)*top)*rub*groove*drip;
    }else if(wire) {
      result=metal*.83+vec3(.124,.053,.027)*(.55+.55*patina)+emitter*.84;
    }else{
      float horizon=pow(1.-min(1.,abs(ray.y)),4.);
      result=metal*1.39+emitter*1.57+f0*(.116+.85*horizon+halo*.55)*warm;
    }
    return result*(.55+.45*scale)*mix(1.,.017+.95*top+.14*max(-N.z,0.),low);
  } else if(finishId==3) {
    float folds=1.+.046*sin(269.*p.x+h*.8)+.057*sin(h*142.+p.x*7.);
    float hem=1.-.49*exp(-43.*abs(h-1.608));
    result=vec3(1.97,1.352,.613)*(.57+.773*direct)*folds*hem*patina;
    return result*mix(1.,.29+1.26*max(0.,-N.z),low)*(.58+.42*scale);
  } else if(finishId==4) return vec3(.006,.002,.001);
  else if(finishId==5) {
    // Approximate local reflections of the coils with a plane-reflected
    // ray and the actual cylinder dimensions. Never sample a screen image.
    float t=clamp((.901-p.y)/max(.02,ray.y),0.,8.);
    float body=1.-smoothstep(1.405,1.733,length(p.xz+t*ray.xz));
    float Fresnel=.023+.977*pow(1.-nv,5.);
    float surround=clamp(min(min(pad,-channel-.219),stand)*14.,0.,1.);
    float ripple=.93+.29*fine.g+.087*sin(58.*p.z+19.*p.x+broad.r*7.);
    vec3 pool=vec3(.058,.036,.021)*(.56+.447*patina);
    vec3 reflected=mix(vec3(.443,.174,.056)*(.64+.24*top),vec3(.022,.013,.011),body);
    result=mix(pool,reflected,Fresnel*ripple)+vec3(.23,.09,.011)*halo;
    result*=.44+.56*surround;
  } else if(finishId==6 || finishId==7) {
    float shade=1.-.83*exp(-15.*max(.0,r-1.433));
    vec3 c=finishId==6 ? vec3(.814,.447,.17) : vec3(.266,.143,.073);
    float bed=finishId==7?.316:.61;
    float sub=.79+.21*smoothstep(.318,.479,h);
    float lightCup=1.-.83*exp(-23.*abs(wick-.029));
    result=c*sub*shade*(.173+bed*direct+top*.29)*(.64+.355*grain)*lightCup;
    result+=vec3(.65,.293,.061)*halo*top;
    result+=lobe(N,V,L,.581,vec3(.049))*warm;
    if (h>.48 && p.z>2.8)result*=.712;
  } else if(finishId==9) {
    vec2 tile=vec2(.627,.456);
    vec2 at=(p.xz+vec2(.0,.181))/tile;
    vec2 cell=floor(at);
    vec2 edges=min(fract(at),1.-fract(at))*tile;
    float seam=min(edges.x,edges.y);
    float w=clamp(min(fwidth(at).x,fwidth(at).y)*.264,.001,.078);
    float grout=(1.-smoothstep(.0,.0018+w,seam))*.0018/(w+.0019);
    float veining=mottling(cell);
    float fleck=.714+.298*veining+.11*broad.r+.17*fine.g;
    float inlay=1.-step(4.02,abs((cell.x+.5)*tile.x));
    inlay*=1.-step(5.61,abs((cell.y+.5)*tile.y-.269));
    float line=1.-smoothstep(.023,.088,abs(channel-.116));
    float contactShade=1.-.894*exp(-4.85*max(0.,min(stand,channel)));
    vec2 column=vec2(abs(p.x)-.643,p.z-6.96);
    float post=boxEdge(column,vec2(.092,.109));
    contactShade*=1.-.77*exp(-9.*max(.0,post));
    contactShade*=1.-.85*exp(-9.*max(.0,length(p.xz-vec2(.0,6.43))-.2));
    vec2 axis=vec2(abs(p.x)-.643-.21*(p.z-6.96),p.z-6.96);
    contactShade*=1.-.746*exp(-11.*max(0.,abs(axis.x)-.091))*smoothstep(-.12,.12,axis.y)*exp(-2.4*abs(axis.y));
    float sunbeam=exp(-.077*(p.x*p.x+.61*(p.z+4.14)*(p.z+4.14)));
    float spill=exp(-.124*(p.x*p.x+.67*(p.z-7.06)*(p.z-7.06)));
    float rings=.453+.193*smoothstep(4.,6.,r)+.57*sunbeam+.43*spill;
    vec3 c=mix(vec3(.72,.354,.128),vec3(.237,.121,.058),inlay);
    result=(c*rings+.417*warm*line)*contactShade*fleck*(1.-.63*grout);
    result+=.19*spot(ray,vec3(.012,.613,-.571),22.)*warm*contactShade;
    result+=.18*halo*amber;
    result+=sun*day*.16;
    result*=1.-.65*smoothstep(9.97,10.81,r);
    result*=1.+1.16*distant*smoothstep(3.45,7.619,p.z);
  } else if(finishId==10) {
    return base*vec3(1.401,.94,.85)*(.55+.684*direct)*(.51+.49*scale);
  } else if(finishId==11) {
    return vec3(12.1,5.7,1.07);
  } else if(finishId==12) {
    return vec3(.37,.286,.053)*(.424+direct*1.58+.39*fine.g)*(.82+.46*scale);
  } else {
    // Ring of 27 recessed cells. Shade the returns according to their
    // true distance behind the stone face and the overhead lintel.
    vec2 strips=vec2(atan(p.x,-p.z)*11.04,h);
    float stain=textureLod(crystal,strips*.72,log2(texel*.72)).g;
    float q=mottling(floor(vec2(strips.x*4.5,h*4.3)));
    float salt=.644+.432*stain+.47*q;
    float recess=exp(-max(.0,r-10.6)*2.16);
    float soffit=1.-.46*exp(-max(.0,1.463-h)*9.);
    float ground=.73+.47*smoothstep(.336,.947,h);
    if(finishId==13) {
      result=vec3(.256,.121,.058)*salt*grain*(.55+.35*q)*recess*soffit*ground;
    } else if(finishId==14) {
      result=vec3(.678,.362,.158)*(.72+.39*grain)*(.32+.68*recess);
    } else if(finishId==15) {
      result=vec3(.316,.181,.087)*(.38+.66*max(.0,N.y)+.22*abs(N.x))*salt;
    } else if(finishId==16) {
      if(h>2.02)return vec3(.003,.002,.002);
      vec2 id=vec2(strips.x*3.89+mod(floor(h*4.3),2.)*.37,h*4.3);
      vec2 e=abs(fract(id)-.5);
      float mortar=smoothstep(.421,.493,max(e.x,e.y));
      float block=.37+.71*mottling(floor(id))+.438*mortar;
      result=vec3(.098,.044,.017)*block*grain*(.31+1.33*recess)*soffit;
    } else result=vec3(.423,.217,.106)*salt*(.43+top*.67+.28*recess);
    result*=.92+.156*sin(strips.x*.85);
    result+=day*sun*.136;
  }
  return result*scale*mix(1.,.058+.394*exp(-.098*r*r)*top,low);
}
