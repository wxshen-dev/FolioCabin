"""Inspect the tailored studio GLBs with the same orthographic camera as the ink suits."""
from pathlib import Path
import sys
import bpy
sys.path.insert(0,str(Path(__file__).resolve().parent))
import studio
root=Path(__file__).resolve().parents[2]
out=root/"artifacts/11/jianghu"
for person,items in [('05',['pine','ranger','wraps']),('06',['lilac','crane','cloud'])]:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.render.fps=30
    bpy.ops.import_scene.gltf(filepath=str(out/(person+'-reference.glb')))
    for obj in [*bpy.data.objects,*bpy.data.shape_keys]:
        data=obj.animation_data
        if data:
            data.action=None
            for track in data.nla_tracks: track.mute=True
    for keys in bpy.data.shape_keys:
        for key in keys.key_blocks: key.value=0
    bpy.data.objects['FolioCabin'].data.pose_position="REST"
    scene=studio.setup()
    scene.cycles.use_denoising=True
    studio.framing(scene,0,.737,1.602,760,1440,.065)
    studio.still(scene,out/(person+'-front.png'),12 if '--draft' in sys.argv else 30)
    if '--draft' in sys.argv: continue
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.file.pack_all()
    bpy.ops.wm.save_as_mainfile(filepath=str(out/(person+'-studio.blend')),compress=True)
    studio.framing(scene,-.69,.737,1.602,760,1440,.065)
    studio.still(scene,out/(person+'-turn.png'),20)
    scene.render.film_transparent=True
    scene.render.image_settings.color_mode='RGBA'
    for item,prefix,height,size,angle in zip(items,[('Top_',),('Bottom_',),('Shoes_',)],[.793,.424,.083],[.746,.806,.434],[-.16,-.16,-.7]):
        for obj in bpy.data.objects:
            if obj.type=='MESH': obj.hide_render=obj.name == 'Top_cloudpin' or not obj.name.startswith(prefix)
        studio.framing(scene,angle,height,size,360,360,.19 if height>.2 else 1.42)
        studio.still(scene,root/('assets/wardrobe/thumbs/'+item+'.png'),16)
