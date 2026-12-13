/** Local tank water. The closed wall approximation avoids rendering the
 * exterior and unrelated ponds again while the camera is below grade. */
import * as T from 'three'
import { texture, PI } from './forms'
import { ripples } from './pond-water'

const slopes = ripples()
export function tankWater(solar: boolean, half: number, wall: number, lip: number) {
  const material = new T.ShaderMaterial({
    name: 'Tank water',
    transparent: true,
    depthWrite: false,
    lights: true,
    defines: solar ? { SOLAR_TANK: 1 } : {},
    uniforms: {
      ...T.UniformsUtils.clone(T.UniformsLib.lights),
      waves: { value: slopes },
      stone: { value: texture('granite') },
      plan: { value: new T.Vector3(half, wall, lip) },
    },
    vertexShader: `
    uniform vec3 plan;
    varying vec2 at;
    varying vec3 gaze;
    void main(){
      at=position.xz+vec2(0.,.5*(plan.y+plan.z));
      vec4 world = modelMatrix*vec4(position,1.);
      gaze=(cameraPosition-world.xyz)*mat3(modelMatrix);
      gl_Position=projectionMatrix*viewMatrix*world;
    }
    `,
    fragmentShader: `
    #include <common>
    #include <lights_pars_begin>
    uniform sampler2D waves,stone;
    uniform vec3 plan;
    varying vec2 at;
    varying vec3 gaze;
    void main(){
      vec3 eye=normalize(gaze);
      float fall=0.;
      #ifdef SOLAR_TANK
        float choppy=.29;
        float axis=clamp(at.x,-2.55,1.71);
        float d=length(at-vec2(axis,plan.y+.48));
        fall=1.-smoothstep(.05,.78,d);
        choppy+=.21*(1.-smoothstep(.12,2.45,d));

      #else
        float choppy=.013;

      #endif
      vec3 a=texture2D(waves,at*.18).rgb;
      vec3 b=texture2D(waves,at.yx*.47+.024*a.xy).rgb;
      vec2 slope=(a.xy-.5+.51*(b.yx-.5))*choppy;
      vec3 n=normalize(vec3(slope.x,1.,slope.y));
      vec3 outgoing=reflect(-eye,n);
      float ca=clamp(dot(eye,n),0.,1.);
      float F=.02037+.97963*pow(1.-ca,5.);
      // Intersect the reflected ray with the four bounding planes and
      // approximate the joint rhythm on the corresponding masonry.
      float dx=(plan.x-sign(outgoing.x)*at.x)/max(.00001,abs(outgoing.x));
      float dz=abs((outgoing.z>0.?plan.z:plan.y)-at.y)/max(.00001,abs(outgoing.z));
      vec3 hit=vec3(at.x,0.,at.y)+min(dx,dz)*outgoing;
      vec2 uv=vec2(dx<dz ? hit.z-plan.y : hit.x+plan.x,hit.y);
      float cover=1.-smoothstep(5.,8.,uv.y);
      #ifdef SOLAR_TANK
        vec2 courses=vec2(3.76,2.24);
      #else
        vec2 courses=vec2(2.24,1.39);
      #endif
      float h=(uv.y-.29)/courses.y;
      vec2 grid=fract(vec2(uv.x/courses.x+floor(h)*.37,h));
      float joint=smoothstep(.004,.021,min(min(grid.x,1.-grid.x),min(grid.y,1.-grid.y)));
      vec3 reflection=texture2D(stone,uv*.38).rgb;
      reflection*=mix(vec3(.30,.235,.17),vec3(1.),joint);
      reflection*=.56+.44*cover;
      vec3 sky=vec3(.3);
      #if NUM_HEMI_LIGHTS>0
        sky=hemisphereLights[0].skyColor;
      #endif
      #ifdef SOLAR_TANK
        float sunHigh=0.;
        #if NUM_DIR_LIGHTS>0
          sunHigh=smoothstep(.89,.987,(vec4(directionalLights[0].direction,0.)*viewMatrix).y)
           *smoothstep(.48,1.43,directionalLights[0].color.r);
        #endif
        vec2 p=at+.52*slope;
        float beam=smoothstep(-5.44,-3.84,p.x-.08*p.y)*(1.-smoothstep(5.65,8.13,p.x));
        beam+=.97*(1.-smoothstep(.23,.83,abs(p.x+11.99)));
        float lattice=1.-smoothstep(.019,.099,abs(fract(.71*p.y+.12*p.x)-.5));
        lattice+=1.-smoothstep(.024,.111,abs(fract(.57*p.x-.08*p.y)-.5));
        vec2 band=vec2(mod(p.x+4.5,9.)-4.5,p.y-.07);
        float nearBase=length(band);
        float body=1.-smoothstep(.21,.88,nearBase);
        float around=1.-smoothstep(.23,2.24,nearBase);
        float sunDisk=1.-smoothstep(1.13,1.99,distance(p,vec2(3.13,1.4))+.42*(b.r-.5));
        float sunlit=sunHigh*beam*(1.-sunDisk*.97);
        float sparkleMask=smoothstep(.08,.39,a.r+b.g-.85)*(.06+.49*around+.18*fall+.72*sunDisk);
        vec3 sparkle=vec3(.45,.67,.81)*sparkleMask;
        float foam=fall*smoothstep(.14,.74,b.b*.66+a.b*.55);
        sparkle+=vec3(.87)*foam;
        reflection=mix(reflection,vec3(.32,.49,.48),1.-cover);
        float shallows=smoothstep(3.82,4.66,p.y);
        float damp=1.-smoothstep(.13,1.16,min(plan.x-abs(p.x),p.y-plan.y));
        float scatter=mix(.81,.41,shallows)-.17*body;
        vec3 cool=mix(vec3(.006,.039,.044),vec3(.045,.25,.28),.41*a.b+.47*shallows);
        vec3 warm=mix(vec3(.035,.019,.006),vec3(.73,.392,.081),sunlit);
        warm*=max(.42,1.-lattice*.17)*(.62+.53*a.b+.29*b.r);
        vec3 tint=mix(cool,warm,sunHigh*(1.-shallows))*(1.-.64*damp)*(1.-.71*around);
        sparkle+=vec3(.25,.34,.29)*sunDisk*sparkleMask;
        tint+=sunlit*shallows*vec3(.38,.54,.362)*max(.18,1.-lattice*.46);
        float endShade=smoothstep(-6.1,7.1,p.x)*(1.-sunHigh);
        tint*=1.-.44*endShade;
        tint+=vec3(.012,.031,.044)*(1.-sunHigh)*(1.-endShade);
        sparkle*=.55+.45*sunHigh;
        sparkle+=vec3(.068,.051,.038)*beam*sunHigh*smoothstep(.765,.84,.53*a.b+.47*b.g);
      #else
        float shelf=smoothstep(-5.87,-5.53,at.y);
        float scatter=.78-.44*shelf;
        float foam=0.;
        vec3 sparkle=vec3(.0);
        reflection*=vec3(.49,.34,.148)*(.31+.82*smoothstep(-8.,-4.,hit.x));
        float close=1.-smoothstep(.37,1.25,distance(at,vec2(-3.62,-8.27)));
        vec3 tint=mix(vec3(.022,.016,.001),vec3(.12,.104,.034),shelf);
        tint*=1.-.69*close;
        sparkle=vec3(.42,.329,.203)*(1.-smoothstep(.022,.134,distance(at,vec2(-3.63,-7.79))));
      #endif
      float alpha=clamp(scatter+(1.-scatter)*F+foam*.55,.12,.98);
      vec3 bounced=mix(tint*scatter,reflection,F)+sparkle*.39;
      gl_FragColor=vec4(bounced*sky*.75/alpha,alpha);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }
    `,
  })
  const face = new T.Mesh(new T.PlaneGeometry(2 * half, lip - wall).rotateX(-PI / 2), material)
  face.position.z = 0.5 * (wall + lip)
  face.renderOrder = 1
  return face
}

// The top is recessed against dark wet masonry. The falling curtain fans
// forward, thinning as velocity increases. Vertical streaks are deterministic.
export function cascade() {
  const g = new T.PlaneGeometry(4.28, 8.15, 48, 36)
  const { position, uv } = g.attributes
  for (let j = 0; j < position.count; j++) {
    const t = Math.sqrt(Math.max(0, 1 - uv.getY(j)))
    const x = position.getX(j)
    position.setZ(j, 0.42 * t + 0.042 * Math.sin(x * 13) * t + 0.064 * t ** 5 * Math.sin(33 * x))
    position.setX(j, x * (0.978 + 0.052 * t ** 3))
  }
  g.computeVertexNormals()
  const mat = new T.ShaderMaterial({
    name: 'Falling sheet',
    lights: true,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    uniforms: { ...T.UniformsUtils.clone(T.UniformsLib.lights), waves: { value: slopes } },
    vertexShader: `
      varying vec2 tc;
      void main(){
        tc=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      #include <common>
      #include <lights_pars_begin>
      varying vec2 tc;
      uniform sampler2D waves;
      void main(){
        float t=sqrt(max(0.,1.-tc.y));
        float u=tc.x+.004*sin(18.*t+tc.x*38.);
        vec3 streak=texture2D(waves,vec2(u*1.7,t*.14)).rgb;
        vec3 thin=texture2D(waves,vec2(u*5.,t*.18)).rgb;
        float edge=smoothstep(.0,.052,min(tc.x,1.-tc.x));
        float plume=smoothstep(.76,1.,t)*texture2D(waves,tc*2.37).r;
        float v=smoothstep(.24,.82,.41*thin.r+.49*streak.g+.19*streak.b);
        float flare=0.;
        #if NUM_DIR_LIGHTS>0
          flare=smoothstep(.89,.987,(vec4(directionalLights[0].direction,0.)*viewMatrix).y);
        #endif
        float stream=.042+(.47+.24*flare)*v*v+.32*plume;
        vec3 light=vec3(.5);
        #if NUM_HEMI_LIGHTS>0
          light=hemisphereLights[0].skyColor;
        #endif
        gl_FragColor=vec4(light*mix(vec3(.063,.097,.1),vec3(.59,.71,.78),clamp(stream,0.,1.)),clamp(stream*edge,0.,.89));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
  const m = new T.Mesh(g, mat)
  m.position.set(-0.39, 4.055, -5.14)
  m.renderOrder = 2
  return m
}
