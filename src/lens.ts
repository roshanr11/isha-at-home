import * as T from 'three'

// Scene-linear lens response for the night walk. Accumulate each era in its
// own frame before the scissor test so nothing spills through the time divider.
export function lens(renderer: T.WebGLRenderer) {
  if (!renderer.extensions.has('EXT_color_buffer_float')) return
  const buffer = new T.WebGLRenderTarget(1, 1, {
    type: T.HalfFloatType,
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
    uniforms: { image: { value: buffer.texture }, px: { value: new T.Vector2() } },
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
        // Modest diffusion, no warping. Mid-frequency contrast remains in
        // focus. Bright sources scatter over a broader area than stone.
        vec3 scatter=spread(2.7)*.038+spread(4.44)*.046+spread(6.3)*.025;
        c=mix(c,textureLod(image,tc,1.).rgb,.116);
        c=c*.922+scatter*vec3(1.,.92,.89);
        c*=exp(-.24*vignette);
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        vec3 col=gl_FragColor.rgb;
        vec3 toe=vec3(.038,.011,.017)*(1.-smoothstep(.035,.51,col.r));
        col=1.028*col-.021+toe;
        col+=vec3(.0,.012,.052)*smoothstep(.1,.22,col.r)*(1.-smoothstep(.32,.74,col.r));
        col=mix(col,vec3(dot(col,vec3(.236,.68,.084))),.052);
        float grain=(hash(gl_FragCoord.xy)+hash(gl_FragCoord.yx+158.78)-1.)*.021;
        gl_FragColor=vec4(col+grain*(.28+.72*smoothstep(.002,.23,col.r)),1.);
      }
    `,
  })
  display.add(new T.Mesh(new T.PlaneGeometry(2, 2), shader))
  return function capture(scene: T.Scene, camera: T.Camera) {
    renderer.getDrawingBufferSize(dim)
    buffer.setSize(dim.x, dim.y)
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
