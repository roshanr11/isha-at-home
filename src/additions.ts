import * as T from 'three'

// Draw a thin veil on the visible surfaces themselves. A bounding box would
// include future descendants and the empty space between distant structures.
// Proxies only borrow vertex buffers and instance transforms from the world.
export function additions() {
  const overlay = new T.Group()
  overlay.name = 'difference'
  const proxies = new WeakMap<T.Mesh,T.Mesh>()
  const tints = new Map<T.Side,T.ShaderMaterial>()
  const shown = new Set<string>()
  function tint(side:T.Side){
    const current=tints.get(side)
    if(current) return current
    const material=new T.ShaderMaterial({
      transparent:true,
      depthWrite:false,
      // Keep the comparison on the receiving surface. A negative slope
      // bias could make a grazing wall bleed over nearer features.
      polygonOffset:true,polygonOffsetFactor:0,polygonOffsetUnits:-1,
      side,
      vertexShader:`
        varying float edge;
        void main(){
          #include <beginnormal_vertex>
          #include <defaultnormal_vertex>
          #include <begin_vertex>
          #include <project_vertex>
          edge=1.-abs(dot(normalize(transformedNormal),normalize(mvPosition.xyz)));
        }
      `,
      fragmentShader:`
        varying float edge;
        void main(){
          gl_FragColor=vec4(1.275,.527,.038,.21+.445*edge*edge);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `,
    })
    material.forceSinglePass=true
    tints.set(side,material)
    return material
  }
  function mark(group:T.Object3D, id:string){
    group.traverseVisible(o=>{
      if (!(o instanceof T.Mesh) || Array.isArray(o.material) || o.material.transparent || o.material.alphaTest>0) return
      let proxy=proxies.get(o)
      if (!proxy){
        const m=tint(o.material.side)
        if(o instanceof T.InstancedMesh){
          const instances=new T.InstancedMesh(o.geometry,m,0)
          instances.instanceMatrix=o.instanceMatrix
          instances.count=o.count
          instances.boundingSphere=o.boundingSphere
          proxy=instances
        } else proxy=new T.Mesh(o.geometry,m)
        proxy.matrixAutoUpdate=false
        proxy.layers.mask=o.layers.mask
        proxies.set(o,proxy)
      }
      if(proxy.parent)return
      proxy.matrix.copy(o.matrixWorld)
      proxy.matrixWorldNeedsUpdate=true
      proxy.renderOrder=3
      overlay.add(proxy)
      shown.add(id)
    })
  }
  function reset(){
    overlay.clear()
    shown.clear()
  }
  return {overlay,mark,reset,shown}
}
