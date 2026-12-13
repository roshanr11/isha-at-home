"""Offline CPU rendering of the application's Dhyanalinga arcade (metres)."""
import argparse
import base64
import json
import math
from pathlib import Path
import sys
import bpy
import numpy as np
from mathutils import Vector

root = Path(__file__).resolve().parents[2]
cache = root / '.cache' / 'cycles'
out = root / 'renders' / 'cycles'
out.mkdir(exist_ok=True, parents=True)

parser = argparse.ArgumentParser()
parser.add_argument('--width', type=int, default=500)
parser.add_argument('--samples', type=int, default=4)
parser.add_argument('--name', default='test')
parser.add_argument('--portal', action='store_true')
parser.add_argument('--x', type=float, default=0)
parser.add_argument('--detail',action='store_true',help='Render the physically refined material study')
parser.add_argument('--input',type=Path,default=cache/'sanctuary.json')
parser.add_argument("--denoise",action="store_true")
args = parser.parse_args(sys.argv[sys.argv.index('--') + 1:])

if args.detail:
    sys.path.insert(0,str(Path(__file__).resolve().parent))
    import detail
    cache_frames=cache/'detail'
    out=out/'detail'
    out.mkdir(exist_ok=True)
else:
    cache_frames=cache
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.render.threads_mode = 'FIXED'
scene.render.threads = 2
scene.render.resolution_x = args.width
scene.render.resolution_y = round(args.width * (.5625 if args.portal else .6))
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGB'
scene.cycles.device = 'CPU'
scene.cycles.samples = args.samples
scene.cycles.max_bounces = 5
scene.cycles.diffuse_bounces = 3
scene.cycles.glossy_bounces = 2
scene.cycles.use_denoising = False
scene.cycles.use_adaptive_sampling = True
scene.cycles.adaptive_threshold = .035
scene.cycles.seed = 1324
scene.cycles.sample_clamp_indirect = 5
scene.cycles.use_light_tree = True
scene.view_settings.view_transform = 'AgX'
scene.view_settings.look = 'AgX - Medium High Contrast'
scene.view_settings.exposure = 0
scene.world = bpy.data.worlds.new('Night')
scene.world.use_nodes = True
scene.world.node_tree.nodes['Background'].inputs['Color'].default_value = (.008, .003, .004, 1)

def point(xyz):
    x,y,z = xyz
    return Vector((x,-z,y))

def object_(name, data):
    obj = bpy.data.objects.new(name, data)
    scene.collection.objects.link(obj)
    return obj

def orient(obj, eye, target):
    obj.location = point(eye)
    obj.rotation_euler = (point(target) - obj.location).to_track_quat('-Z','Y').to_euler()

cam = bpy.data.cameras.new('Axial')
cam.sensor_fit = 'VERTICAL'
cam.sensor_height = 24
cam.lens = 12 / math.tan(math.radians(53/2))
scene.camera = object_('Axial', cam)
if args.portal:
    cam.lens = 12 / math.tan(math.radians(38.1631/2))
    orient(scene.camera, (-.09458,1.52,16.10996), (.0573,.61,0))
else:
    orient(scene.camera, (args.x,1.85,31.6), (1.37,1.71,0))

def material(m, label):
    mat = bpy.data.materials.new(label)
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    link = mat.node_tree.links.new
    bs = nodes['Principled BSDF']
    bs.inputs['Metallic'].default_value = m['metalness']
    bs.inputs['Roughness'].default_value = m['roughness']
    bs.inputs['Base Color'].default_value = (*m['albedo'],1)
    if m['unlit'] or max(m['emissive']) > 0:
        color = (1,.38,.06) if m['unlit'] else (1,.55,.16)
        bs.inputs['Emission Color'].default_value=(*color,1)
        bs.inputs['Emission Strength'].default_value=22 if m['unlit'] else .41
    if not m['texture']:
        return mat
    texture = m['texture']
    image = nodes.new('ShaderNodeTexImage')
    image.image = bpy.data.images.load(str(root/'public'/'materials'/texture),check_existing=True)
    base = image.outputs['Color']
    tint = nodes.new('ShaderNodeMixRGB')
    tint.blend_type = 'MULTIPLY'
    tint.inputs[0].default_value = 1
    albedo = m['albedo']
    surface = texture.split('.')[0]
    if surface=='plaster':
        albedo = (1.,2.1,1.45)
    if surface=='clay':
        albedo = (.64,1.19,1.99)
    if surface=='granite' and max(albedo)<.05:
        bs.inputs['Roughness'].default_value=.242
        albedo=(.024,.021,.019)
    split = surface=='granite' and abs(albedo[0]-.768)<.002
    if split:
        # Split-faced blocks are both darker and rougher than the lintel.
        albedo=(.23,.19,.166)
        bs.inputs['Roughness'].default_value=.97
    if surface=='granite' and min(albedo)>.76:
        # Reduce over-strong high-frequency contrast on smoothed granite.
        grit=nodes.new('ShaderNodeMixRGB')
        grit.inputs[0].default_value=.61
        grit.inputs[2].default_value=(.225,.204,.191,1)
        link(base,grit.inputs[1])
        base=grit.outputs[0]
    if surface=='bark':
        albedo = (.54,.43,.34)
    if surface=='brick':
        albedo = (1.2,1.5,1.9)
    tint.inputs[2].default_value = (*albedo,1)
    link(base,tint.inputs[1])
    col = tint.outputs[0]
    if surface=='plaster':
        # Multi-scale weathering in world coordinates avoids pole-stretched
        # vertical grain near the crown.
        noise=nodes.new('ShaderNodeTexNoise')
        noise.inputs['Scale'].default_value = 2.7
        noise.inputs['Detail'].default_value = 5
        noise.inputs['Roughness'].default_value = .71
        link(nodes.new('ShaderNodeTexCoord').outputs['Object'],noise.inputs['Vector'])
        ramp=nodes.new('ShaderNodeValToRGB')
        ramp.color_ramp.elements[0].color = (.26,.107,.04,1)
        ramp.color_ramp.elements[1].color = (.78,.42,.12,1)
        link(noise.outputs[0],ramp.inputs['Fac'])
        lime=nodes.new('ShaderNodeMixRGB')
        lime.inputs[0].default_value=.76
        link(col,lime.inputs[1])
        link(ramp.outputs[0],lime.inputs[2])
        col=lime.outputs[0]
    paving = surface=='granite' and abs(albedo[0]-1.85)<.01
    if paving or (surface=='granite' and abs(albedo[0]-1.36)<.01):
        # Shallow joints on the walkway, in local metric object coordinates.
        tex = nodes.new('ShaderNodeTexCoord')
        tile = nodes.new('ShaderNodeTexBrick')
        tile.offset = 0
        tile.squash = 1
        tile.inputs['Scale'].default_value = 1
        tile.inputs['Mortar Size'].default_value=.004
        tile.inputs['Mortar Smooth'].default_value=1
        tile.inputs['Brick Width'].default_value = .79 if paving else 1.89
        tile.inputs['Row Height'].default_value = 1.15 if paving else 2.14
        tile.inputs['Color1'].default_value=(.84,.75,.68,1)
        tile.inputs['Color2'].default_value=(.96,.91,.88,1)
        tile.inputs['Mortar'].default_value=(.32,.29,.22,1)
        link(tex.outputs['Object'],tile.inputs['Vector'])
        glaze=nodes.new('ShaderNodeMixRGB')
        glaze.blend_type='MULTIPLY'
        glaze.inputs[0].default_value=1
        link(tile.outputs[0],glaze.inputs[2])
        link(col,glaze.inputs[1])
        col=glaze.outputs[0]
        bs.inputs['Roughness'].default_value=.39
    link(col,bs.inputs['Base Color'])
    bump = nodes.new('ShaderNodeBump')
    bump.inputs['Distance'].default_value = .008 if surface!='granite' else .0016
    bump.inputs['Strength'].default_value = .29
    if split:
        noise=nodes.new('ShaderNodeTexNoise')
        noise.inputs['Scale'].default_value=19
        noise.inputs['Roughness'].default_value=.69
        noise.inputs['Detail'].default_value=3.3
        link(nodes.new('ShaderNodeTexCoord').outputs['Object'],noise.inputs['Vector'])
        bump.inputs['Distance'].default_value=.027
        bump.inputs['Strength'].default_value=.67
        link(noise.outputs[0],bump.inputs['Height'])
    else:
        link(col,bump.inputs['Height'])
    link(bump.outputs['Normal'],bs.inputs['Normal'])
    return mat

def unpack(encoded, n):
    return np.frombuffer(base64.b64decode(encoded), dtype='<f4').reshape((-1,n))

def coords(encoded):
    xyz = unpack(encoded,3)
    return np.ascontiguousarray(xyz[:,[0,2,1]] * np.array([1,-1,1],np.float32))

source = json.loads(args.input.read_text())
print('Scene digest',source.get('meshDigest'), flush=True)
for i,m in enumerate(source['meshes']):
    label = f"{i:02d}-{m['texture'] or 'solid'}"
    mesh = bpy.data.meshes.new(label)
    xyz = coords(m['positions'])
    normals = coords(m['normals'])
    uv = unpack(m['uv'],2)
    nf = m['triangles']
    if m['back']:
        xyz = xyz.reshape(-1,3,3)[:,::-1,:].copy().reshape(-1,3)
        uv = uv.reshape(-1,3,2)[:,::-1,:].copy().reshape(-1,2)
        normals = -normals.reshape(-1,3,3)[:,::-1,:].reshape(-1,3)
    if args.detail:
        detail.attach(m,label,xyz,uv,normals,root)
        bpy.data.meshes.remove(mesh)
        continue
    mesh.vertices.add(nf*3)
    mesh.vertices.foreach_set('co',xyz.ravel())
    mesh.loops.add(nf*3)
    mesh.loops.foreach_set('vertex_index',np.arange(nf*3,dtype=np.int32))
    mesh.polygons.add(nf)
    mesh.polygons.foreach_set('loop_start',np.arange(nf,dtype=np.int32)*3)
    mesh.polygons.foreach_set('use_smooth',np.ones(nf,dtype=bool))
    mesh.update()
    mesh.uv_layers.new(name='UV').data.foreach_set('uv',uv.ravel())
    mesh.normals_split_custom_set_from_vertices(normals.tolist())
    mesh.materials.append(material(m,label))
    object_(label,mesh)

def area(name,location,target,power,color,size,spread=160):
    data=bpy.data.lights.new(name,'AREA')
    data.energy=power
    data.color=color
    data.shape='DISK'
    data.size=size
    data.spread=math.radians(spread)
    orient(object_(name,data),location,target)

if args.detail:
    detail.illuminate(scene,cam,area,args.portal)
else:
    warm = (1,.55,.159)
    for s in (-1,1):
        for i,z in enumerate((15.39,20.94,26.49,31.7)):
            area('Aisle',(s*5.87,3.42,z),(s*4.6,.1,z),344 if i<3 else 38,(1,.583,.133),.65,93)

            area('Soffit',(s*5.37,3.35,z),(s*6,3.9,z),46,(1,.52,.265),1.6)
        area('Rim',(s*1.81,.75,25.37),(s*2.94,1.62,25.64),13,(1,.52,.26),1.3,95)
        area('Dome flood',(s*7.33,5.6,14.7),(s*4.5,8.05,4),1150 if s==-1 else 1392,(1,.85,.174),2.9,114)
        area('Dome return',(s*8.5,10.1,3),(s*3,10.4,0),3050,(1,.71,.157),1.6,90)
        area('Inner vault',(s*4.25,3.6,-4.4),(s*.65,4.1,-10.6),646,(1,.435,.12),2.45,140)
        area('Cross aisle',(s*4.2,2.85,18),(s*3.31,1.57,14.4),143,(1,.565,.212),1.,104)
        for z in [11.99,16.83,20.42]:
            area('Relief',(s*7.09,3.46,z),(s*8.42,1.57,z),84,(1,.677,.179),.62,83)
        area('Capital',(s*.97,2.68,27.1),(s*2.8,2.,25.46),30,(1,.53,.25),1.15,81)
        area('Return',(s*6.,2.93,12.36),(s*7.88,.16,12.8),78,warm,.84,110)
        area('Cloister',(s*5,2.93,15.43),(s*4.23,.12,13.75),167,warm,.81,92)
        area('Bounce',(s*1.88,1.2,23),(s*2.86,2.16,20.23),63,(1,.51,.322),2.6,119)
        area('Altar',(s*1.6,4,1.6),(0,.41,0),62,(1,.5,.16),.6)
    area("Upper crown",(0,10.13,16.36),(0,6.4,8.12),547,(1,.41,.135),6.4,108)
    area('Walk',(0,5,32),(0,1,22),86,(1,.42,.19),4.3)
    area('Portal',(0,2.6,21.7),(0,2,12),16,(1,.362,.199),3.9,69)
    for s in (-1,1):
        area('Interior glow',(s*3.68,3.36,5.42),(s*2.1,.15,5.8),267,(1,.518,.151),1.63,125)
        area('Basin rim',(s*.23,1.91,3.04),(s*.84,.31,5.21),74,(1,.568,.164),.36,102)
    area('Crown pin',(0,6.09,1.14),(0,4.06,0),198,(1,.7,.32),.417,73)
    area('Threshold',(0,2.23,8.86),(0,.14,10.22),109,(1,.457,.112),1.73,113)
    area('Doorway',(0,2.08,9.7),(0,.95,1.),139,(1,.45,.13),1.61,112)
    area('Skylight',(0,6.74,23.3),(0,.3,24.),93,(1,.543,.22),4.,72)
    area('Front wash',(0,3.2,34.),(0,2.33,23.7),67,(1,.39,.52),4.8)
    area('Finial',(0,11.33,3.8),(0,10.28,0),11,warm,.31,48)

scene.render.filepath = str(out / (args.name+'.png'))
print('Rendering',args,flush=True)
if args.denoise:
    import subprocess
    # The Debian Cycles package has no linked denoiser. Pass the untouched
    # linear HDR beauty, albedo and normal buffers to the CPU RT filter.
    tool = cache / 'oidn-2.4.1.x86_64.linux' / 'bin' / 'oidnDenoise'
    if not tool.is_file():
        raise RuntimeError('Run sh scripts/cycles/get-oidn.sh first')
    folder = cache_frames / args.name
    folder.mkdir(parents=True,exist_ok=True)
    scene.use_nodes = True
    scene.view_layers[0].cycles.denoising_store_passes = True
    tree = scene.node_tree
    rl = next(n for n in tree.nodes if n.type=='R_LAYERS')
    for name,source in [('color','Image'),('albedo','Denoising Albedo'),('normal','Denoising Normal')]:
        output = tree.nodes.new('CompositorNodeOutputFile')
        output.base_path = str(folder)
        output.format.file_format = 'OPEN_EXR'
        output.format.color_mode = 'RGB'
        output.format.color_depth = '32'
        output.file_slots[0].path = name
        tree.links.new(rl.outputs[source], output.inputs[0])
    bpy.ops.render.render()
    width,height = scene.render.resolution_x,scene.render.resolution_y
    for name in ['color','albedo','normal']:
        buf = bpy.data.images.load(str(folder/(name+'0001.exr')),check_existing=False)
        rgba = np.empty((height,width,4), np.float32)
        buf.pixels.foreach_get(rgba.ravel())
        with (folder/(name+'.pfm')).open('wb') as f:
            f.write(f'PF\n{width} {height}\n-1.0\n'.encode())
            f.write(rgba[:,:,:3].astype('<f4').tobytes())
        bpy.data.images.remove(buf)
    # Procedural microrelief and lens blur also introduce variance into the auxiliary passes.
    distinctions=[] if args.detail else ['--clean_aux']
    subprocess.run([str(tool),'-d','cpu','--threads','2','--hdr','color.pfm',
        '--alb','albedo.pfm','--nrm','normal.pfm',*distinctions,'-o','clean.pfm'],
        cwd=folder,check=True)
    with (folder/'clean.pfm').open('rb') as f:
        if f.readline().strip()!=b'PF' or f.readline().split()!=[str(width).encode(),str(height).encode()] or float(f.readline())>=0:
            raise ValueError('Expected RGB little-endian PFM at render resolution')
        rgba[:,:,:3]=np.frombuffer(f.read(),'<f4').reshape(height,width,3)
        rgba[:,:,3]=1
    buf=bpy.data.images.new('Cycles denoised',width=width,height=height,float_buffer=True)
    buf.pixels.foreach_set(rgba.ravel())
    buf.update()
    buf.save_render(scene.render.filepath,scene=scene)
else:
    bpy.ops.render.render(write_still=True)
