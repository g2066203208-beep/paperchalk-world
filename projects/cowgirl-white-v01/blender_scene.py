"""Build editable native Blender file and render the actual quad mesh, CPU Cycles."""
from pathlib import Path
import bpy, json, math, bmesh
from mathutils import Vector
P=Path(__file__).resolve().parent
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
for d in list(bpy.data.materials):bpy.data.materials.remove(d)
col=bpy.data.collections.new('MODEL - editable white quad meshes');bpy.context.scene.collection.children.link(col)
white=bpy.data.materials.new('White clay - no textures');white.use_nodes=True
node=white.node_tree.nodes.get('Principled BSDF');node.inputs['Base Color'].default_value=(.82,.82,.82,1);node.inputs['Roughness'].default_value=.93
if 'Specular IOR Level'in node.inputs:node.inputs['Specular IOR Level'].default_value=.2
elif 'Specular'in node.inputs:node.inputs['Specular'].default_value=.2
objects=[]
for m in json.loads((P/'mesh.json').read_text())['meshes']:
    mesh=bpy.data.meshes.new(m['name']);mesh.from_pydata(m['vertices'],[],m['faces']);mesh.update()
    obj=bpy.data.objects.new(m['name'],mesh);col.objects.link(obj);objects.append(obj);mesh.materials.append(white)
    for face in mesh.polygons:face.use_smooth=False
    bm=bmesh.new();bm.from_mesh(mesh);assert all(e.is_manifold for e in bm.edges);bm.free()
    assert not mesh.uv_layers and not mesh.color_attributes
    obj['purpose']='Minimal silhouette blockout, editable quads, not rigged'
scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.device='CPU';scene.cycles.samples=48;scene.cycles.use_denoising=False
# Ubuntu's Blender may be compiled without OpenImageDenoiser. Raw CPU samples only.
scene.render.resolution_x=1024;scene.render.resolution_y=1024;scene.render.resolution_percentage=100
scene.render.image_settings.file_format='PNG';scene.render.film_transparent=False
scene.world.color=(.18,.18,.18)
scene.view_settings.view_transform='Standard'
try:scene.view_settings.look='Medium High Contrast'
except TypeError:pass
scene.view_settings.exposure=0;scene.view_settings.gamma=1
floor_mat=bpy.data.materials.new('Studio floor');floor_mat.diffuse_color=(.105,.125,.145,1);floor_mat.use_nodes=True
floor_mat.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(.105,.125,.145,1)
floor_mat.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value=1
bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,-.018));floor=bpy.context.object;floor.name='STUDIO floor - not part of character';floor.data.materials.append(floor_mat)
def light(name,loc,power,size):
    data=bpy.data.lights.new(name,'AREA');data.energy=power;data.shape='DISK';data.size=size;obj=bpy.data.objects.new(name,data);scene.collection.objects.link(obj);obj.location=loc;obj.rotation_euler=(Vector((0,0,1))-obj.location).to_track_quat('-Z','Y').to_euler()
light('Large soft key',(-3,-4,6),350,4);light('Front fill',(4,-2,3),180,3);light('Top rim',(1,4,5),250,3)
data=bpy.data.cameras.new('Orthographic review');camera=bpy.data.objects.new('Orthographic review',data);scene.collection.objects.link(camera);scene.camera=camera;data.type='ORTHO';data.ortho_scale=2.45

def view(az,el):
    a,e=math.radians(az),math.radians(el);center=Vector((0,0,1.0));camera.location=center+Vector((math.sin(a)*math.cos(e),-math.cos(a)*math.cos(e),math.sin(e)))*5;camera.rotation_euler=(center-camera.location).to_track_quat('-Z','Y').to_euler()
view(30,12)
# Store semantic selection groups; these are NOT an animation rig.
body=objects[0]
for name,fn in [('LOOP_neck',lambda v:abs(v.co.z-.91)<1e-5),('RG_head',lambda v:v.co.z>.98),('RG_body',lambda v:v.co.z<=.98),('RG_left_arm',lambda v:v.co.x>.23 and .70<v.co.z<.90),('RG_right_arm',lambda v:v.co.x<-.23 and .70<v.co.z<.90)]:
    ids=[v.index for v in body.data.vertices if fn(v)];g=body.vertex_groups.new(name=name)
    if ids:g.add(ids,1,'REPLACE')
scene['asset']='Cowgirl white V1';scene['textures']=0;scene['rigged']=False
for o in bpy.context.selected_objects:o.select_set(False)
for o in objects:o.select_set(True)
bpy.context.view_layer.objects.active=body
bpy.ops.wm.save_as_mainfile(filepath=str(P/'cowgirl_white.blend'))
for name,az,el in [('blender_three_quarter',30,12),('blender_front',0,0),('blender_side',90,0),('blender_back',180,0)]:
    view(az,el);scene.render.filepath=str(P/(name+'.png'));bpy.ops.render.render(write_still=True)
# Wire overlay copies are only for review rendering, never part of the saved asset.
dark=bpy.data.materials.new('Wire review only');dark.diffuse_color=(.045,.06,.075,1);dark.use_nodes=True;dark.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(.045,.06,.075,1)
wires=[]
for obj in objects:
    w=obj.copy();w.data=obj.data.copy();scene.collection.objects.link(w);w.data.materials.clear();w.data.materials.append(dark);mod=w.modifiers.new('Quad edges','WIREFRAME');mod.thickness=.0016;mod.use_replace=True;mod.offset=1;wires.append(w)
view(30,12);scene.render.filepath=str(P/'blender_wire.png');bpy.ops.render.render(write_still=True)
for w in wires:bpy.data.objects.remove(w,do_unlink=True)
for o in objects[1:]:o.hide_render=True
view(25,5);scene.render.filepath=str(P/'blender_body.png');bpy.ops.render.render(write_still=True)
for o in objects[1:]:o.hide_render=False
view(30,12)
print('PASS native Blender: closed quad meshes, one white character material, no UVs/textures; CPU renders complete')
