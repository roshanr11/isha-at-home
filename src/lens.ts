import * as T from 'three'

// Scene-linear lens response and near-field shade. Accumulate each era in its
// own frame before the scissor test so nothing spills through the time divider.
export function lens(renderer: T.WebGLRenderer) {
  if (!renderer.extensions.has('EXT_color_buffer_float')) return
  const depth = new T.DepthTexture(1, 1, T.UnsignedIntType)
  const buffer = new T.WebGLRenderTarget(1, 1, {
    type: T.HalfFloatType,
    depthTexture: depth,
    minFilter: T.LinearMipmapLinearFilter,
    generateMipmaps: true,
    samples: Math.min(4, renderer.capabilities.maxSamples),
  })
  const view = new T.OrthographicCamera(-1, 1, 1, -1, 0, 2)
  const display = new T.Scene()
  const dim = new T.Vector2()
  const shader = new T.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    uniforms: {
      image: { value: buffer.texture },
      depthMap: { value: depth },
      sunlit: { value: 0 },
      clip: { value: new T.Vector4() },
      px: { value: new T.Vector2() },
    },
    vertexShader: `
      varying vec2 tc;
      void main(){
        tc=uv; gl_Position=vec4(position.xy,0.,1.);
      }
    `,
    fragmentShader: `
      varying vec2 tc;
      uniform sampler2D image;
      uniform vec2 px;
      uniform highp sampler2D depthMap;
      uniform vec4 clip;
      uniform float sunlit;
      // Reconstruct view-space coordinates from the perspective depth buffer.
      // Use texel centers rather than interpolating across silhouettes.
      vec3 whereAt(vec2 uv){
        float sampleZ=textureLod(depthMap,uv,0.).r;
        float z=clip.z/(1.-sampleZ*(1.-clip.z/clip.w));
        return vec3((uv*2.-1.)*clip.xy*z,-z);
      }
      vec3 tangent(vec3 p,vec2 delta){
        vec3 a=whereAt(tc+delta)-p;
        vec3 b=p-whereAt(tc-delta);
        return abs(a.z)<abs(b.z)?a:b;
      }
      // Short-range ambient occlusion. Avoid crossing folds at the silhouettes,
      // and discard contributions more than one small architectural step away.
      float contact(){
        vec3 p=whereAt(tc);
        float d=-p.z;
        if(d>76.)return 1.;
        vec3 n=cross(tangent(p,vec2(px.x,0.)),tangent(p,vec2(0.,px.y)));
        n/=max(.0000001,length(n));
        float rad=clamp(.13+d*.024,.14,1.1);
        float extent=clamp(rad/(2.*d*px.y*clip.y),3.,63.);
        vec2 axis=vec2(.884,.468);
        float shade=0.;
        for(int i=0;i<16;i++){
          float t=(float(i)+.66)/16.;
          vec2 delta=round(axis*max(1.62,extent*t*t));
          vec3 ray=whereAt(tc+delta*px)-p;
          float l=length(ray)+.000025;
          float area=max(0.,(dot(n,ray)-.0017-.00023*d)/l-.102);
          shade+=area*(1.-smoothstep(.18*rad,rad,l));
          axis=mat2(-.737369,.67549,-.67549,-.737369)*axis;
        }
        float influence=1.-smoothstep(42.,76.,d);
        return max(.45,1.-shade*mix(.082,.145,sunlit)*influence);
      }
      float hash(vec2 p){
        vec3 t=fract(vec3(p.xyx)*.1031);
        t+=dot(t,t.yzx+33.33);
        return fract((t.x+t.y)*t.z);
      }
      vec3 spread(float level){
        vec2 delta=px*exp2(level)*.53;
        return (textureLod(image,tc+delta,level).rgb+
                textureLod(image,tc-delta,level).rgb+
                textureLod(image,tc+vec2(delta.x,-delta.y),level).rgb+
                textureLod(image,tc+vec2(-delta.x,delta.y),level).rgb)*.25;
      }
      void main(){
        vec2 d=tc*2.-1.;
        float vignette=dot(d,d);
        vec3 c=textureLod(image,tc,0.).rgb;
        float nearShade=contact();
        // Modest diffusion, no warping. Mid-frequency contrast remains in
        // focus. Bright sources scatter over a broader area than stone.
        vec3 scatter=spread(2.7)*.038+spread(4.44)*.046+spread(6.3)*.025;
        c=mix(c,textureLod(image,tc,1.).rgb,.116);
        c=c*mix(.922,.968,sunlit)*nearShade+scatter*vec3(1.,.92,.89)*mix(1.,.385,sunlit);
        c*=exp(-mix(.24,.145,sunlit)*vignette);
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        vec3 col=gl_FragColor.rgb;
        vec3 toe=mix(vec3(.038,.011,.017),vec3(.021,.026,.031),sunlit)*(1.-smoothstep(.035,.51,col.r));
        col=1.028*col-.021+toe;
        col+=mix(vec3(.0,.012,.052),vec3(0.),sunlit)*smoothstep(.1,.22,col.r)*(1.-smoothstep(.32,.74,col.r));
        col=mix(col,vec3(dot(col,vec3(.236,.68,.084))),.052);
        float grain=(hash(gl_FragCoord.xy)+hash(gl_FragCoord.yx+158.78)-1.)*mix(.021,.013,sunlit);
        gl_FragColor=vec4(col+grain*(.28+.72*smoothstep(.002,.23,col.r)),1.);
      }
    `,
  })
  display.add(new T.Mesh(new T.PlaneGeometry(2, 2), shader))
  return function capture(scene: T.Scene, camera: T.PerspectiveCamera, day: boolean) {
    renderer.getDrawingBufferSize(dim)
    buffer.setSize(dim.x, dim.y)
    const m = camera.projectionMatrix.elements
    shader.uniforms.sunlit.value = day ? 1 : 0
    shader.uniforms.clip.value.set(1 / m[0], 1 / m[5], camera.near, camera.far)
    shader.uniforms.px.value.set(1 / dim.x, 1 / dim.y)
    renderer.setRenderTarget(buffer)
    renderer.render(scene, camera)
    const info = { ...renderer.info.render }
    renderer.setRenderTarget(null)
    renderer.render(display, view)
    renderer.info.render.calls += info.calls
    renderer.info.render.triangles += info.triangles
  }
}
