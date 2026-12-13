"""Optional render pipeline. Read only a linear Cycles frame generated above."""
import bpy, numpy as np, sys
from pathlib import Path
name = sys.argv[-1]
detail='--detail' in sys.argv
if (not detail and name not in ('axial-night','portal-night')) or Path(name).name!=name or name in ('.','..'):
    raise ValueError('Expected axial-night or portal-night')
portal='portal' in name
subdir='detail' if detail else ''
cache=Path.cwd()/'.cache'/'cycles'/subdir/name
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.render.engine='CYCLES'
scene.cycles.samples=1
scene.cycles.use_denoising=False
scene.render.threads_mode='FIXED'
scene.render.threads=2
scene.view_settings.look='AgX - Medium High Contrast'
with (cache/'clean.pfm').open('rb') as f:
 assert f.readline().strip()==b'PF'
 w,h=map(int,f.readline().split())
 assert float(f.readline())<0
 data=np.frombuffer(f.read(),'<f4').reshape(h,w,3)
rgba=np.ones((h,w,4),np.float32)
rgba[:,:,:3]=data
buf=bpy.data.images.new('Cycles camera',width=w,height=h,float_buffer=True)
buf.pixels.foreach_set(rgba.ravel())
buf.update()
scene.render.resolution_x=w
scene.render.resolution_y=h
scene.render.resolution_percentage=100
scene.render.image_settings.file_format='PNG'
scene.render.image_settings.color_mode='RGB'
cam=bpy.data.cameras.new('Exposure')
scene.camera=bpy.data.objects.new('Exposure',cam)
scene.collection.objects.link(scene.camera)
scene.use_nodes=True
nodes=scene.node_tree.nodes
link=scene.node_tree.links.new
im=nodes.new('CompositorNodeImage')
im.image=buf
bloom=nodes.new('CompositorNodeGlare')
bloom.glare_type='FOG_GLOW'
bloom.quality='HIGH'
bloom.size=7
bloom.threshold=1.03 if detail else 1.4
bloom.mix=-.42 if detail else -.58
link(im.outputs[0],bloom.inputs[0])
streaks=nodes.new('CompositorNodeGlare')
streaks.glare_type='STREAKS'
streaks.quality='HIGH'
streaks.streaks=6
streaks.fade=.81
streaks.threshold=5.7
streaks.mix=-.78 if portal else -.38
streaks.angle_offset=.14
streaks.color_modulation=.029
if detail:
    broader=nodes.new('CompositorNodeGlare')
    broader.glare_type='FOG_GLOW'
    broader.quality='HIGH'
    broader.size=8 if w<=900 else 9
    broader.threshold=.73
    broader.mix=-.74
    link(bloom.outputs[0],broader.inputs[0])
    streaks.threshold=8.14
    streaks.mix=-.88 if portal else -.62
    link(broader.outputs[0],streaks.inputs[0])
else:
    link(bloom.outputs[0],streaks.inputs[0])
balance=nodes.new('CompositorNodeColorBalance')
balance.lift=(.992,.946,1.072)
balance.gamma=(1.012,.976,1.026)
balance.gain=(1.01,1.,.995)
if portal:
    balance.lift=(.994,.968,1.006)
    balance.gamma=(1.024,.957,.969)
    balance.gain=(1.16,1.03,.933)
if detail:
    # A slight radial colour separation with zero geometric distortion.
    aberration=nodes.new('CompositorNodeLensdist')
    aberration.inputs['Distortion'].default_value=0
    aberration.inputs['Dispersion'].default_value=.0034
    link(streaks.outputs[0],aberration.inputs['Image'])
    link(aberration.outputs[0],balance.inputs[1])
    balance.lift=(.99,.948,1.057) if not portal else (.978,.917,.971)
    balance.gamma=(1.032,1.01,1.057) if not portal else (1.056,.99,1.017)
    balance.gain=(1.074,1.01,1.031) if not portal else (1.31,1.231,1.066)
else:
    link(streaks.outputs[0],balance.inputs[1])
mask=nodes.new('CompositorNodeEllipseMask')
mask.width=.625 if portal else .916
mask.height=.591 if portal else .663
blur=nodes.new('CompositorNodeBlur')
blur.filter_type='FAST_GAUSS'
blur.size_x=w//7 if portal else w//4
blur.size_y=h//5 if portal else h//3
link(mask.outputs[0],blur.inputs[0])
mix=nodes.new('CompositorNodeMixRGB')
mix.blend_type='MULTIPLY'
mix.inputs[0].default_value=.662 if portal else .33
if detail:
    mask.width=.666 if portal else .86
    mask.y=.45 if portal else .515
    mask.height=.625 if portal else .652
    blur.size_x=w//9 if portal else w//4
    blur.size_y=h//5 if portal else h//3
    mix.inputs[0].default_value=.833 if portal else .483
link(balance.outputs[0],mix.inputs[1])
link(blur.outputs[0],mix.inputs[2])
link(mix.outputs[0],nodes['Composite'].inputs[0])
scene.render.filepath=str(Path.cwd()/'renders'/'cycles'/subdir/(name.removesuffix('-night')+'-film.png'))
bpy.ops.render.render(write_still=True)
