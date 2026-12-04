import json,struct,pathlib,copy
R=pathlib.Path(__file__).resolve().parents[1]
def load(p):
 b=p.read_bytes(); n=struct.unpack_from('<I',b,12)[0];return json.loads(b[20:20+n]),bytearray(b[28+n:])
def save(p,d,b):
 d['buffers'][0]['byteLength']=len(b);j=json.dumps(d,separators=(',',':')).encode();j+=b' '*(-len(j)%4);b+=b'\0'*(-len(b)%4);p.write_bytes(struct.pack('<III',0x46546c67,2,28+len(j)+len(b))+struct.pack('<II',len(j),0x4e4f534a)+j+struct.pack('<II',len(b),0x004e4942)+b)
def append(d,b,s,sb):
 b+=b'\0'*(-len(b)%4);off=len(b);vo=len(d['bufferViews']);ao=len(d['accessors']);mo=len(d['materials']);mi=len(d['meshes']);
 for v in s['bufferViews']:v['byteOffset']=v.get('byteOffset',0)+off
 for a in s['accessors']:
  if 'bufferView'in a:a['bufferView']+=vo
 for m in s['meshes']:
  for p in m['primitives']:
   p['attributes']={k:v+ao for k,v in p['attributes'].items()}
   if 'indices'in p:p['indices']+=ao
   if 'material'in p:p['material']+=mo
 d['bufferViews']+=s['bufferViews'];d['accessors']+=s['accessors'];d['materials']+=s['materials'];d['meshes']+=s['meshes'];b+=sb
 return mi
# Retain original park collision and authoring extras. Append fresh Blender geometry
# without re-exporting the rest of the scene or changing the physics mesh.
src=R/'modeling/base-park.glb'
d,b=load(src)
def bounds(m):
 a=[d['accessors'][p['attributes']['POSITION']] for p in d['meshes'][m]['primitives']];return [min(x['min'][i] for x in a) for i in range(3)],[max(x['max'][i] for x in a) for i in range(3)]
def replacement(node,file):
 s,sb=load(R/'public/models'/file);oldmin,oldmax=bounds(node['mesh']);newmi=append(d,b,s,sb);newmin,newmax=bounds(newmi)
 # Fit positions into the existing local mesh bounds, retaining each node transform.
 for prim in d['meshes'][newmi]['primitives']:
  a=d['accessors'][prim['attributes']['POSITION']];v=d['bufferViews'][a['bufferView']];off=v.get('byteOffset',0)+a.get('byteOffset',0);stride=v.get('byteStride',12)
  # Uniform scaling preserves the spherical globe.
  scale=min((oldmax[i]-oldmin[i])/max(.00001,newmax[i]-newmin[i]) for i in range(3))
  for n in range(a['count']):
   xyz=struct.unpack_from('<fff',b,off+n*stride);xyz=[(xyz[i]-(newmax[i]+newmin[i])/2)*scale+(oldmax[i]+oldmin[i])/2 for i in range(3)];struct.pack_into('<fff',b,off+n*stride,*xyz)
  a['min']=[(newmin[i]-(newmax[i]+newmin[i])/2)*scale+(oldmax[i]+oldmin[i])/2 for i in range(3)];a['max']=[(newmax[i]-(newmax[i]+newmin[i])/2)*scale+(oldmax[i]+oldmin[i])/2 for i in range(3)]
 node['mesh']=newmi
 info=json.loads(node.get('extras',{}).get('bfcm_obj','{}'));info['noBatch']=True;node.setdefault('extras',{})['bfcm_obj']=json.dumps(info)
for node in d['nodes']:
 name=node.get('name','').lower()
 if name=='globe':replacement(node,'earth.glb')
 elif name in ['shopify_logo','shop logo','shopify_logo_box']:
  replacement(node,'sculpture.glb')
 # Decorative logos are removed; original grind/collision paths remain.
 elif ('shopify' in name or 'shop_logo' in name) and not name.startswith(('grind','coping')):node.pop('mesh',None)
# Replace logo/sales textures with neutral surfaces; custom runtime metadata gets a
# plain vertex-coloured material for our original replacements.
for m in d['materials']:
 if m.get('name','').lower()=='vertex-colors':
  m.pop('extras',None)
# The original pre-baked aggregate still contains removed logos. Render the
# editable individual meshes instead, so runtime geometry reflects these edits.
for node in d['nodes']:
 if 'bfcm_uber' in node.get('extras',{}):
  node.pop('mesh',None);node['extras'].pop('bfcm_uber',None)
save(R/'public/assets/beach-BNRVQRXQ.glb',d,b)
# Replace the collectible letter meshes with abstract shapes in their own bounds.
# Quest identities remain internal; none of the original letter geometry is shown.
letter_path=R/'public/assets/bfcm_letters-BPLgSIu5.glb'
d,b=load(R/'modeling/base-collectibles.glb')
d.setdefault('materials',[])
for node in d['nodes']:
 if 'mesh' in node:replacement(node,'sculpture.glb')
save(letter_path,d,b)
print('Patched original globe/logo nodes; physics and remaining scene preserved')
