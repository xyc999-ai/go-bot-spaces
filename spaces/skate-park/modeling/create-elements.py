"""Build unbranded, vertex-coloured park elements with Blender / Blender MCP."""
import bpy, math, pathlib
from mathutils import Vector

ROOT=pathlib.Path(__file__).resolve().parents[1]
OUT=ROOT/'public/models'
OUT.mkdir(parents=True,exist_ok=True)
for obj in list(bpy.data.objects):
    bpy.data.objects.remove(obj,do_unlink=True)

def mat(name,color):
    m=bpy.data.materials.new(name);m.diffuse_color=(*color,1);m.use_nodes=True
    p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*color,1);p.inputs['Roughness'].default_value=.64
    return m
sea=mat('seafoam',(.28,.53,.50));land=mat('warm-sand',(.78,.72,.56));polar=mat('ivory',(.91,.89,.79));teal=mat('deep-teal',(.12,.30,.29));clay=mat('muted-clay',(.65,.36,.24))

def inside(x,y,poly):
    hit=False;j=len(poly)-1
    for i in range(len(poly)):
        a,b=poly[i];c,d=poly[j]
        if (b>y)!=(d>y) and x<(c-a)*(y-b)/(d-b)+a:hit=not hit
        j=i
    return hit
continents=[
 [(-166,68),(-135,72),(-114,66),(-100,51),(-70,48),(-60,34),(-81,20),(-89,10),(-106,22),(-121,42),(-150,55)],
 [(-80,11),(-62,7),(-35,-7),(-49,-26),(-69,-56),(-77,-34),(-72,-9)],
 [(-18,34),(5,39),(34,30),(49,10),(36,-25),(17,-35),(7,-12),(-14,4)],
 [(-10,36),(-2,58),(29,72),(57,65),(82,76),(123,66),(173,60),(151,43),(125,20),(105,0),(80,9),(60,28),(32,31)],
 [(112,-12),(143,-11),(154,-29),(143,-40),(115,-33)],
 [(45,-13),(51,-15),(49,-26),(44,-24)],
 [(-54,60),(-23,72),(-28,83),(-57,80)]
]
bpy.ops.mesh.primitive_uv_sphere_add(segments=72,ring_count=40,radius=1)
ocean=bpy.context.object;ocean.name='Earth ocean';ocean.data.materials.append(sea)
for p in ocean.data.polygons:p.use_smooth=True
verts=[];faces=[];indices=[]
for lat in range(-85,85,3):
 for lon in range(-180,180,3):
  ispolar=abs(lat)>72
  if not ispolar and not any(inside(lon+1.5,lat+1.5,p) for p in continents):continue
  first=len(verts)
  for a,b in [(lon,lat),(lon+3,lat),(lon+3,lat+3),(lon,lat+3)]:
   t=math.radians(a);p=math.radians(b);r=1.012
   verts.append((r*math.cos(p)*math.cos(t),r*math.cos(p)*math.sin(t),r*math.sin(p)))
  faces.append(tuple(range(first,first+4)));indices.append(1 if ispolar else 0)
mesh=bpy.data.meshes.new('Continent patches');mesh.from_pydata(verts,[],faces);mesh.materials.append(land);mesh.materials.append(polar)
continentsObj=bpy.data.objects.new('Earth continents',mesh);bpy.context.collection.objects.link(continentsObj)
for p,i in zip(mesh.polygons,indices):p.material_index=i;p.use_smooth=True

def combine(objects,name):
 bpy.ops.object.select_all(action='DESELECT')
 for obj in objects:obj.select_set(True)
 bpy.context.view_layer.objects.active=objects[0];bpy.ops.object.join();obj=bpy.context.object;obj.name=name
 colors=obj.data.color_attributes.new(name='Color',type='FLOAT_COLOR',domain='CORNER')
 for face in obj.data.polygons:
  color=obj.data.materials[face.material_index].diffuse_color
  for corner in face.loop_indices:colors.data[corner].color=color
 unified=mat(name+' vertex colours',(1,1,1));v=unified.node_tree.nodes.new('ShaderNodeVertexColor');v.layer_name='Color';unified.node_tree.links.new(v.outputs['Color'],unified.node_tree.nodes.get('Principled BSDF').inputs['Base Color'])
 obj.data.materials.clear();obj.data.materials.append(unified)
 for face in obj.data.polygons:face.material_index=0
 return obj

def export(obj,name):
 bpy.ops.object.select_all(action='DESELECT');obj.select_set(True);bpy.context.view_layer.objects.active=obj
 bpy.ops.export_scene.gltf(filepath=str(OUT/name),export_format='GLB',use_selection=True,export_apply=True,export_yup=True)

earth=combine([ocean,continentsObj],'Earth');export(earth,'earth.glb')
earth.location.x=-3.5
parts=[]
for i,(radius,depth,z,material) in enumerate([(1,.32,-.76,teal),(.77,.42,-.39,land),(.54,.50,.06,clay),(.35,.50,.58,sea)]):
 bpy.ops.mesh.primitive_cylinder_add(vertices=8,radius=radius,depth=depth,location=(0,0,z),rotation=(0,0,i*.32));obj=bpy.context.object;obj.name='Park sculpture '+str(i);obj.data.materials.append(material)
 bevel=obj.modifiers.new('Soft edges','BEVEL');bevel.width=.055;bevel.segments=3
 bpy.context.view_layer.objects.active=obj;bpy.ops.object.modifier_apply(modifier=bevel.name);parts.append(obj)
sculpture=combine(parts,'Park sculpture');export(sculpture,'sculpture.glb')
# Keep a normal editable Blender document in the source project.
bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'modeling/park-elements.blend'))
print({'earth':str(OUT/'earth.glb'),'sculpture':str(OUT/'sculpture.glb'),'objects':len(bpy.data.objects)})
