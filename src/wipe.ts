import * as T from 'three'

// Only the divider changed. Keep the two complete views at their actual
// drawing-buffer size. The next camera or historical change regenerates
// them with the normal scene, shadow, mirror and lens passes.
export function dateWipe(renderer:T.WebGLRenderer) {
  const scene = new T.Scene()
  const eye = new T.OrthographicCamera(-1,1,1,-1,0,2)
  const cut = {value:0}
  const frames = [{value:null as T.FramebufferTexture | null},{value:null as T.FramebufferTexture | null}]
  const material = new T.ShaderMaterial({
    uniforms: {today:frames[0], earlier:frames[1],cut},
    depthWrite:false,depthTest:false,toneMapped:false,
    vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}',
    // Captures are already graded and encoded for display. An exact integer
    // fetch avoids an additional colour transform or a filter at the seam.
    fragmentShader: `
      uniform sampler2D today,earlier;
      uniform float cut;
      void main(){
        ivec2 p=ivec2(gl_FragCoord.xy);
        gl_FragColor=gl_FragCoord.x<cut?texelFetch(earlier,p,0):texelFetch(today,p,0);
      }`,
  })
  scene.add(new T.Mesh(new T.PlaneGeometry(2,2),material))
  let key=''
  let stats:object={}
  const clear=()=>{
    for(const frame of frames) {
      frame.value?.dispose()
      frame.value=null
    }
    key=''
    stats={}
  }
  renderer.domElement.addEventListener('webglcontextlost',clear)
  const show=(split:number)=>{
    cut.value=Math.floor(innerWidth*split*renderer.getPixelRatio())
    renderer.render(scene,eye)
  }
  function copy(i: number) {
    const {width,height}=renderer.domElement
    if (!frames[i].value) {
      // Opaque WebGL backbuffers can only supply RGB on some drivers.
      const texture = new T.FramebufferTexture(width,height)
      texture.format = T.RGBFormat
      texture.internalFormat = "RGB8"
      frames[i].value = texture
    }
    renderer.copyFramebufferToTexture(frames[i].value)
  }
  return {
    replay(id:string,split:number) {
      if (!id || id!==key) {
        if (key) clear()
        return false
      }
      show(split)
      Object.assign(window,{stats:{...stats,comparisonCached:true,drawCalls:1,triangles:2}})
      return true
    },
    captureRight(){copy(0)},
    captureLeft(id:string,split:number,summary:object){
      copy(1)
      key=id
      stats=summary
      show(split)
    },
  }
}
