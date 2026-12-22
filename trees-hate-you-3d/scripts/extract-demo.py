"""Read-only conversion of selected meshes from the user-provided Unity demo."""
from pathlib import Path
import UnityPy,json,numpy as np
from UnityPy.helpers.MeshHelper import MeshHandler
SOURCE=Path('/Users/bytedance/Downloads/trees-hate-you-win/Trees Hate You_Data')
OUT=Path(__file__).resolve().parents[1]/'assets/demo'
names=set('Head_Basic Head_Round Head_Gaunt Head_Chin Eyes_Basic Eyes_Pupils Ears_Small Nose_Round Nose_Pointed Mouth_Basic Hair_Short Hair_Messy Hair_Part Hair_Long Hair_Bun Hair_Ponytail Hair_OverEye Hair_Bowl Hair_Fancy Clothes_BasicMale Clothes_BasicFemale Clothes_Fancy Clothes_Overalls Clothes_Dress Arms_LongSleeve Arms_TShirt Accessory_Glasses Accessory_GlassesRound Tree_Pine2'.split())
e=UnityPy.load(str(SOURCE/'sharedassets0.assets'))
parts={};srcMeshes={}
def convert(v):return [-v[0],v[2],-v[1]]
def clean(v):return [round(float(x),6) for x in v]
for o in e.objects:
 if o.type.name!='Mesh':continue
 d=o.read()
 if d.m_Name not in names:continue
 h=MeshHandler(d);h.process();srcMeshes[d.m_Name]=d
 verts=[convert(v) if d.m_Name!='Tree_Pine2' else [-v[0],v[1],v[2]] for v in h.m_Vertices]
 parts[d.m_Name]={'position':[x for p in verts for x in clean(p)],'groups':[[x for tri in tris for x in reversed(tri)] for tris in h.get_triangles()]}
 if h.m_UV0:parts[d.m_Name]['uv']=[x for p in h.m_UV0 for x in clean(p)]
 if h.m_BoneWeights:
  parts[d.m_Name]['skinIndex']=[int(x) for v in h.m_BoneIndices for x in v]
  weights=[]
  for weight in h.m_BoneWeights:
   values=list(weight)
   # Unity compressed weights quantize to 31; UnityPy's residual may remain an integer.
   if values[3]<0:values[3]=max(0,1-sum(values[:3]))
   total=sum(values)
   values=[v/total for v in values] if total else [1,0,0,0]
   weights.extend(clean(values))
  parts[d.m_Name]['skinWeight']=weights
 if d.m_Name=='Tree_Pine2' and h.m_Colors:parts[d.m_Name]['color']=[x for v in h.m_Colors for x in v[:3]]
bones=[]
for o in e.objects:
 if o.type.name!='SkinnedMeshRenderer':continue
 r=o.read()
 try:
  if r.m_Mesh.read().m_Name!='Clothes_BasicMale':continue
 except:continue
 ids=[b.path_id for b in r.m_Bones]
 for i,b in enumerate(r.m_Bones):
  t=b.read();bp=srcMeshes['Clothes_BasicMale'].m_BindPose[i]
  mat=np.array([[getattr(bp,f'e{row}{col}') for col in range(4)] for row in range(4)])
  position=convert(np.linalg.inv(mat)[:3,3])
  bones.append({'name':t.m_GameObject.read().m_Name,'parent':ids.index(t.m_Father.path_id) if t.m_Father.path_id in ids else -1,'position':clean(position)})
 break
OUT.mkdir(parents=True,exist_ok=True)
(OUT/'parts.json').write_text(json.dumps({'bones':bones,'parts':parts},separators=(',',':')))
print('Exported',len(parts),'meshes,',len(bones),'bones;',round((OUT/'parts.json').stat().st_size/1024),'KB')
# Resolve the tree material through the scene instead of assuming texture path IDs.
scene=UnityPy.load(str(SOURCE/'level0'))
exported=False
for obj in scene.objects:
 if obj.type.name!='MeshFilter':continue
 data=obj.read()
 try:
  if data.m_Mesh.read().m_Name!='Tree_Pine2':continue
  for component in data.m_GameObject.read().m_Component:
   renderer=component.component.read()
   if renderer.__class__.__name__!='MeshRenderer':continue
   for pointer in renderer.m_Materials:
    for key,value in pointer.read().m_SavedProperties.m_TexEnvs:
     if key=='_BaseMap' and value.m_Texture.path_id:
      value.m_Texture.read().image.save(OUT/'tree-atlas.png');exported=True
  if exported:break
 except (KeyError,FileNotFoundError):continue
if not exported:raise RuntimeError('Tree texture not found in demo')
print('Exported tree texture')
