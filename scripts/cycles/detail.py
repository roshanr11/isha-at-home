"""Optional physically shaded studies of the actual sanctuary export.

The original mesh coordinates and the two fixed camera poses are the inputs.
Reconstruct only verifiable cuboids as six faces for a true geometric bevel.
All other geometry keeps the exported vertices, UVs and custom normals.
"""
from math import radians
import bpy
import numpy as np

def cuboids(xyz):
    """Three's two triangles per box face are ABD,BCD, in consecutive pairs."""
    p=xyz.reshape((-1,3,3))
    if len(p)<12:
        return []
    # Each candidate must have the two expected shared vertices per face.
    match=(p[:-1,1:]==p[1:,::2]).all(axis=(1,2))
    pair_starts=np.flatnonzero(np.logical_and.reduce([match[i:len(p)-11+i] for i in range(0,12,2)]))
    # Eliminate continuous tessellated planes before the per-prism checks.
    # A genuine box starts with two opposite parallel faces of equal area.
    indices=pair_starts[:,None]+np.array([0,2])
    tris=p[indices]
    axes=np.cross(tris[:,:,1]-tris[:,:,0],tris[:,:,2]-tris[:,:,0])
    pair_starts=pair_starts[np.sum(axes[:,0]*axes[:,1],axis=1)<0]
    end=-1
    boxes=[]
    for i in pair_starts:
        if i<end:
            continue
        indices=i*3+np.arange(0,36,6)[:,None]+[0,1,4,2]
        coords=xyz[indices]
        # Check the prism topology and perpendicular axes, excluding all
        # deformed blocks, collapsed triangles, strips and rounded corners.
        edges=coords[:,1:]-coords[:,:1]
        if (np.abs(edges[:,0]+edges[:,2]-edges[:,1])>.000009).any():
            continue
        dims=np.linalg.norm(edges[:,(0,2)],axis=2)
        if dims.min()<.015:
            continue
        unit=edges[:,(0,2)]/dims[:,:,None]
        if np.abs((unit[:,0]*unit[:,1]).sum(axis=1)).max()>.0003:
            continue
        v,inv,counts=np.unique(coords.reshape(-1,3),axis=0,return_inverse=True,return_counts=True)
        if len(v)!=8 or not (counts==3).all():
            continue
        boxes.append((i,v,inv.reshape(6,4),indices))
        end=i+12
    return boxes

def build_object(label,points,faces,uv,mat):
    mesh=bpy.data.meshes.new(label)
    mesh.from_pydata(points,[],faces)
    mesh.update()
    mesh.uv_layers.new(name='UV').data.foreach_set('uv',np.ascontiguousarray(uv).ravel())
    mesh.materials.append(mat)
    obj=bpy.data.objects.new(label,mesh)
    bpy.context.scene.collection.objects.link(obj)
    return obj

def attach(m,label,xyz,uv,normals,root):
    mat=material(m,label,root)
    nf=len(xyz)//3
    keep=np.ones(nf,dtype=bool)
    boxes=cuboids(xyz)
    if boxes:
        verts=[]
        faces=[]
        coords=[]
        for i,v,idx,ix in boxes:
            keep[i:i+12]=False
            faces.extend((idx+len(verts)).tolist())
            verts.extend(v.tolist())
            coords.append(uv[ix])
        obj=build_object(label+'-edges',verts,faces,np.array(coords),mat)
        bevel=obj.modifiers.new('Dressed edges','BEVEL')
        bevel.width={'granite.webp':.011,'basalt.webp':.009,
                     'bark.webp':.006,'clay.webp':.008}.get(m['texture'],.0035)
        bevel.segments=3
        bevel.use_clamp_overlap=True
        bevel.harden_normals=True
        bevel.limit_method='ANGLE'
        bevel.angle_limit=radians(43)
        obj.modifiers.new('Retain the broad face normals','WEIGHTED_NORMAL')
        print(label,len(boxes),'beveled cuboids',flush=True)
    if not keep.any():
        return
    keep=np.repeat(keep,3)
    count=keep.sum()
    obj=build_object(label,xyz[keep].tolist(),np.arange(count).reshape(-1,3).tolist(),uv[keep],mat)
    obj.data.polygons.foreach_set('use_smooth',np.ones(count//3,dtype=bool))
    obj.data.normals_split_custom_set_from_vertices(normals[keep].tolist())

def material(m,label,root):
    """Physical surface values use linear RGB and local metre coordinates."""
    mat=bpy.data.materials.new(label)
    mat.use_nodes=True
    nodes=mat.node_tree.nodes
    link=mat.node_tree.links.new
    bs=nodes['Principled BSDF']
    xyz=nodes.new('ShaderNodeTexCoord').outputs['Object']
    kind=(m['texture'] or '').split('.')[0]
    tint=m['albedo']
    r=tint[0]
    roughness=m['roughness']
    metal=m['metalness']
    def noise(freq,detail=3.0,rough=.6,vector=xyz):
        node=nodes.new('ShaderNodeTexNoise')
        link(vector,node.inputs['Vector'])
        node.inputs['Scale'].default_value=freq
        node.inputs['Detail'].default_value=detail
        node.inputs['Roughness'].default_value=rough
        return node.outputs['Fac']
    def ramp(fac,low,high,a=.23,b=.77):
        n=nodes.new('ShaderNodeValToRGB')
        n.color_ramp.elements[0].position=a
        n.color_ramp.elements[1].position=b
        n.color_ramp.elements[0].color=(*low,1)
        n.color_ramp.elements[1].color=(*high,1)
        link(fac,n.inputs['Fac'])
        return n.outputs[0]
    def mix(x,y,ratio=1.,mode='MULTIPLY'):
        node=nodes.new('ShaderNodeMixRGB')
        node.blend_type=mode
        node.inputs[0].default_value=ratio
        for key,value in enumerate([x,y],1):
            if isinstance(value,tuple):
                node.inputs[key].default_value=(*value,1)
            else:
                link(value,node.inputs[key])
        return node.outputs[0]
    def scale(x,y,z):
        n=nodes.new('ShaderNodeVectorMath')
        n.operation='MULTIPLY'
        link(xyz,n.inputs[0])
        n.inputs[1].default_value=(x,y,z)
        return n.outputs[0]
    def relief(height,distance,strength,normal=None):
        n=nodes.new('ShaderNodeBump')
        link(height,n.inputs['Height'])
        if normal:
            link(normal,n.inputs['Normal'])
        n.inputs['Distance'].default_value=distance
        n.inputs['Strength'].default_value=strength
        return n.outputs['Normal']
    def ao(distance,weight):
        n=nodes.new('ShaderNodeAmbientOcclusion')
        n.samples=3
        n.inputs['Distance'].default_value=distance
        return mix(color,n.outputs['Color'],weight)
    bs.inputs['Base Color'].default_value=(*tint,1)
    bs.inputs['Roughness'].default_value=roughness
    bs.inputs['Metallic'].default_value=metal
    if m['unlit'] or max(m['emissive'])>0:
        bs.inputs['Emission Color'].default_value=(1,.37,.045,1) if m['unlit'] else (1,.55,.16,1)
        bs.inputs['Emission Strength'].default_value=50 if m['unlit'] else .68
        return mat
    if not kind and metal<.2:
        if .007<r<.012:
            # The back row reads as dark blockwork between the low piers
            # in the inward view. Retain black above the spring and on the
            # separately positioned exterior screens.
            axes=nodes.new('ShaderNodeSeparateXYZ')
            link(xyz,axes.inputs[0])
            uv=nodes.new('ShaderNodeCombineXYZ')
            link(axes.outputs['X'],uv.inputs['X'])
            link(axes.outputs['Z'],uv.inputs['Y'])
            rear=nodes.new('ShaderNodeMath')
            rear.operation='GREATER_THAN'
            link(axes.outputs['Y'],rear.inputs[0])
            rear.inputs[1].default_value=3
            low=nodes.new('ShaderNodeMath')
            low.operation='LESS_THAN'
            link(axes.outputs['Z'],low.inputs[0])
            low.inputs[1].default_value=1.69
            brick=nodes.new('ShaderNodeTexBrick')
            brick.inputs['Scale'].default_value=1.
            brick.inputs['Mortar Size'].default_value=.009
            brick.inputs['Mortar Smooth'].default_value=.66
            brick.inputs['Brick Width'].default_value=.388
            brick.inputs['Row Height'].default_value=.21
            brick.inputs['Color1'].default_value=(.092,.078,.06,1)
            brick.inputs['Color2'].default_value=(.038,.031,.026,1)
            brick.inputs['Mortar'].default_value=(.209,.164,.119,1)
            link(uv.outputs[0],brick.inputs['Vector'])
            screen=nodes.new('ShaderNodeMixRGB')
            link(mix(rear.outputs[0],low.outputs[0]),screen.inputs[0])
            screen.inputs[1].default_value=(*tint,1)
            link(brick.outputs[0],screen.inputs[2])
            link(screen.outputs[0],bs.inputs['Base Color'])
            link(relief(brick.outputs[0],-.011,.62),bs.inputs['Normal'])
        return mat
    if kind:
        img=nodes.new('ShaderNodeTexImage')
        img.image=bpy.data.images.load(str(root/'public'/'materials'/m['texture']),check_existing=True)
        base=img.outputs['Color']
    color=None
    normal=None
    bump_level=.0018
    grain=noise(112,2.2,.62)
    grit=ramp(grain,(.711,.693,.676),(1.15,1.17,1.195),.34,.68)
    native=tuple(tint)
    if kind=='granite':
        split=abs(r-.768)<.003
        paving=abs(r-1.85)<.015 or abs(r-1.36)<.015
        dark=r<.05
        color=mix(base,native)
        if split:
            color=mix(color,(.338,.249,.191))
            roughness=.86
            normal=relief(noise(10.7,3.2,.67),.058,.73)
            bump_level=.0055
        elif paving:
            inner=r>1.8
            tile=nodes.new('ShaderNodeTexBrick')
            tile.offset=0
            tile.inputs['Scale'].default_value=1
            tile.inputs['Mortar Size'].default_value=.003
            tile.inputs['Mortar Smooth'].default_value=.86
            tile.inputs['Brick Width'].default_value=.79 if inner else 1.89
            tile.inputs['Row Height'].default_value=1.15 if inner else 2.14
            tile.inputs['Color1'].default_value=(.79,.69,.55,1)
            tile.inputs['Color2'].default_value=(.925,.843,.787,1)
            tile.inputs['Mortar'].default_value=(.34,.296,.241,1)
            link(xyz,tile.inputs['Vector'])
            color=mix(color,tile.outputs['Color'])
            color=mix(color,ramp(noise(.88,4.5),(.69,.606,.498),(.944,.858,.75)))
            normal=relief(tile.outputs['Color'],.006,.58)
            roughness=.703 if inner else .62
            bump_level=.00049
        elif dark:
            color=mix(base,(.029,.023,.019))
            roughness=.297
            bump_level=.000047
            bs.inputs['Coat Weight'].default_value=.25
            bs.inputs['Coat Roughness'].default_value=.245
        else:
            color=mix(color,ramp(noise(2.1,5),(.45,.394,.375),(1.09,1.08,1.02)))
            color=mix(color,ramp(noise(1.2,3.7,.63,scale(1.1,1.09,7.2)),(.576,.53,.483),(1.09,1.045,1.03)),.65)
            roughness=.67
            normal=relief(noise(21,2.9,.64),.0036,.48)
            bump_level=.00132
        if abs(r-1.)<.001:
            # The stone at the portal is a warmer, darker cut than the
            # freestanding pillars. Bound this treatment to the gate itself.
            coords=nodes.new('ShaderNodeSeparateXYZ')
            link(xyz,coords.inputs[0])
            front=nodes.new('ShaderNodeMath')
            front.operation='LESS_THAN'
            link(coords.outputs['Y'],front.inputs[0])
            front.inputs[1].default_value=-9.9
            back=nodes.new('ShaderNodeMath')
            back.operation='GREATER_THAN'
            link(coords.outputs['Y'],back.inputs[0])
            back.inputs[1].default_value=-13.5
            gate=nodes.new('ShaderNodeMixRGB')
            link(mix(front.outputs[0],back.outputs[0]),gate.inputs[0])
            gate.inputs[1].default_value=(1.,1.,1.,1.)
            gate.inputs[2].default_value=(.57,.424,.28,1.)
            color=mix(color,gate.outputs[0])
        color=mix(color,grit,.408)
        if not dark:
            color=ao(.33,.54)
    elif kind=='gneiss':
        # The web model already gives the shafts, echinus and capital
        # courses their own worn fillets. Retain their vertex normals.
        color=mix(base,native)
        color=mix(color,ramp(noise(1.7,4.2,.673),(.687,.598,.534),(1.055,1.07,1.035)),.72)
        roughness=.693 if r>.56 else m['roughness']
        if r>.64:
            # A partial honed finish softens the strong mineral pattern.
            color=mix(color,(.191,.174,.165),.34,'MIX')
            color=mix(color,(1.08,1.087,1.106))
        normal=relief(base,.0028,.311)
        normal=relief(noise(8.7,4.2,.66),.0028,.38,normal)
        color=ao(.261,.62)
        bump_level=.00115
    elif kind=='figures':
        # The sculpted panels are already displaced in the exported mesh.
        # Retain all six sets of atlas UVs and add only fine chisel grain.
        color=mix(base,(.977,1.039,1.094))
        color=mix(color,grit,.245)
        color=ao(.119,.55)
        roughness=.825
        bump_level=.00108
    elif kind=='plaster':
        # A lime wash over the brick shell. Suppress polar UV streaks.
        color=ramp(noise(1.79,5.7,.718),(.361,.246,.074),(.619,.429,.108))
        color=mix(color,base,.125)
        color=mix(color,grit,.27)
        normal=relief(noise(5.5,5.3),.012,.83)
        roughness=.831
    elif kind=='clay':
        if r<.1:
            color=mix(base,native)
        elif r<.99:
            color=mix(base,(.461,.627,.72))
        else:
            color=mix(base,(.75,1.16,1.52))
        color=mix(color,ramp(noise(1.41,4.2,.66),(.54,.46,.39),(1.09,1.14,1.21)))
        color=mix(color,grit,.26)
        color=ao(.41,.61)
        normal=relief(noise(7,4),.017,.46)
        roughness=.838
    elif kind=='brick':
        color=mix(base,(1.04,1.28,1.51))
        if m['back']:
            # Long thin earthen courses wrap around the inside of the dome.
            color=mix(color,(.508,.126,.021),.41,'MIX')
            bands=noise(1.15,3.5,.61,scale(.215,.215,16.39))
            color=mix(color,ramp(bands,(.47,.426,.39),(1.32,1.27,1.15)),.73)
            # The rear earthen shell has deeper horizontal seams between
            # some courses. Use elevation so each seam wraps continuously.
            wave=nodes.new('ShaderNodeTexWave')
            wave.wave_type='BANDS'
            wave.bands_direction='Z'
            wave.inputs['Scale'].default_value=1.943
            wave.inputs['Distortion'].default_value=.27
            wave.inputs['Detail'].default_value=3.04
            wave.inputs['Detail Scale'].default_value=.43
            link(xyz,wave.inputs['Vector'])
            grooves=ramp(wave.outputs['Fac'],(.49,.278,.132),(1.,1.,1.),.002,.021)
            color=mix(color,grooves,.67)
            normal=relief(bands,.007,.44,relief(grooves,.016,.49))
        else:
            color=mix(color,(.216,.071,.025),.87,'MIX')
            color=mix(color,ramp(noise(2.7,4),(.51,.409,.289),(1.02,.945,.912)))
        roughness=.816
    elif kind=='basalt':
        color=mix(base,(1.26,1.22,1.15))
        color=ao(.28,.49)
        normal=relief(base,.018,.78)
        roughness=.857
    elif kind=='bark':
        color=mix(base,(.74,.619,.56))
        fibre=noise(1.1,4.5,.62,scale(.61,89.,108.))
        color=mix(color,ramp(fibre,(.36,.266,.169),(1.16,1.107,1.038)),.78)
        normal=relief(fibre,.008,.68)
        roughness=.716
    elif not kind:
        color=mix(native,ramp(noise(9.4,4),(.53,.41,.32),(.95,.905,.827)))
        bs.inputs['Metallic'].default_value=.87
        roughness=.31 if r>.63 else .462
        bump_level=.00026
    else:
        color=mix(base,native)
    normal=relief(grain,bump_level,.63,normal)
    # Vary the reflection lobe at mineral and grain boundaries.
    lo=max(.122,roughness-.102)
    hi=min(.99,roughness+.105)
    variation=ramp(noise(24,3), (lo,)*3,(hi,)*3)
    link(variation,bs.inputs['Roughness'])
    link(normal,bs.inputs['Normal'])
    link(color,bs.inputs['Base Color'])
    return mat

def illuminate(scene,cam,area,portal):
    """Approximate the illumination visible in the two night references."""
    cam.dof.use_dof=True
    cam.dof.focus_distance=11.7 if portal else 15.2
    cam.dof.aperture_fstop=4.5 if portal else 5.6
    cam.dof.aperture_blades=6
    warm=(1,.548,.139)
    for s in (-1,1):
        # Grazing pools from just behind the main pillars, leaving the first
        # pair dark and casting separate tapering shadows towards the viewer.
        for i,z in enumerate((12.48,18.03,23.09,29.13)):
            area('Aisle',(s*4.98,3.35,z),(s*3.82,.11,z+.65),[181,339,427,32][i],(1,.612,.156),.442,91)
            area('Soffit',(s*5.62,3.13,z),(s*5.47,3.91,z),46,(1,.57,.209),1.27)
        for z in [11.99,16.83,20.42]:
            area('Relief',(s*7.01,3.15,z-.19),(s*8.55,1.61,z+.11),91,(1,.69,.223),.37,79)
        area('Relief spill',(s*6.83,3.18,24.14),(s*8.07,1.72,24.26),109,(1,.544,.148),.63,94)
        area('Rim',(s*1.45,.93,25.71),(s*2.94,1.92,25.75),23,(1,.52,.26),1.3,95)
        area('Dome flood',(s*7.27,5.6,14.7),(s*4.5,8.05,4),977 if s==-1 else 1197,(1,.893,.109),3.2,114)
        area('Dome return',(s*8.5,10.1,3),(s*3,10.4,0),2820,(1,.794,.105),1.65,90)
        area('Inner vault',(s*4.25,3.6,-4.4),(s*.65,4.1,-10.6),952,(1,.438,.083),2.45,140)
        area('Cross aisle',(s*4.2,2.85,18),(s*3.31,1.57,14.4),201,(1,.56,.176),.84,94)
        area('Capital',(s*1.43,2.83,27.1),(s*2.82,2.,25.44),14,(1,.461,.241),1.23,77)
        area('Return',(s*6.,2.93,12.36),(s*7.88,.16,12.8),96,warm,.84,110)
        area('Cloister',(s*5,2.93,15.43),(s*4.23,.12,13.75),251,warm,.81,92)
        area('Bounce',(s*1.88,1.2,22.9),(s*2.86,2.16,20.23),93,(1,.526,.21),2.6,119)
        area('Altar rim',(s*.899,3.21,-1.44),(0,2.8,0),58,(1,.58,.139),.732,83)
        area('Floor',(s*3.24,3.75,5.12),(s*2.9,.19,5.34),379,(1,.59,.161),1.78,135)
        area('Lamp plinth',(s*1.99,1.99,-.54),(s*2.12,.5,1.28),38,(1,.609,.185),1.04,113)
        area('Basin rim',(s*.23,1.68,4.33),(s*.81,.31,6.62),38,(1,.641,.196),.21,82)
        area('Rear stone',(s*5.39,2.22,-3.91),(s*4.12,.67,-10.1),199,(1,.59,.157),1.41,112)
    area('Upper crown',(0,10.13,16.36),(0,6.4,8.12),421,(1,.61,.133),6.4,108)
    area('Walk',(0,5,32),(0,1,22),43,(1,.42,.19),4.3)
    area('Portal',(0,2.6,21.7),(0,2,12),3,(1,.362,.199),3.9,69)
    area('Crown pin',(0,5.451,1.17),(0,3.811,0),213,(1,.647,.129),.693,68)
    area('Crown bounce',(0,5.421,-1.6),(0,3.851,0),88,(1,.519,.083),1.07,128)
    area('Crown halo',(0,4.75,-6.29),(0,6.08,-9.21),649,(1,.585,.135),2.31,130)
    area('Threshold',(0,2.37,8.39),(0,.14,10.57),186,(1,.461,.127),1.79,99)
    area('Doorway',(0,2.08,9.7),(0,.95,1.),124,(1,.471,.121),1.61,109)
    area('Garland',(0,2.37,3.13),(0,1.2,1.32),18,(1,.683,.14),.83,62)
    area('Skylight',(0,6.74,23.3),(0,.3,24.),57,(1,.543,.22),4.,72)
    area('Front wash',(0,3.2,34.),(0,2.33,23.7),29,(1,.36,.48),4.8)
    area('Finial',(0,11.33,3.8),(0,10.28,0),18,warm,.31,48)
