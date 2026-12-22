import * as THREE from '../vendor/three.module.js';
let library=null;
let treeTexture=null;
export async function loadDemoAssets() {
  const response=await fetch('./assets/demo/parts.json');
  if(!response.ok)throw new Error('Demo model data could not be loaded');
  library=await response.json();
  treeTexture=await new THREE.TextureLoader().loadAsync('./assets/demo/tree-atlas.png');
  treeTexture.colorSpace=THREE.SRGBColorSpace;
}
export function setDemoLibrary(data) { library=data; }
export function geometryFromPart(part) {
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(part.position,3));
  if(part.uv)g.setAttribute('uv',new THREE.Float32BufferAttribute(part.uv,2));
  const indices=[];
  part.groups.forEach((group,i)=>{g.addGroup(indices.length,group.length,i);indices.push(...group);});
  g.setIndex(indices);g.computeVertexNormals();
  if(part.skinIndex) {
    g.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(part.skinIndex,4));
    g.setAttribute('skinWeight',new THREE.Float32BufferAttribute(part.skinWeight,4));
  }
  return g;
}
export function createDemoAvatar(config) {
  if(!library)return null;
  const root=new THREE.Group();
  const bones=library.bones.map(b=>{const bone=new THREE.Bone();bone.name=b.name;return bone;});
  library.bones.forEach((b,i)=>{
    const pos=new THREE.Vector3().fromArray(b.position);
    if(b.parent>=0){pos.sub(new THREE.Vector3().fromArray(library.bones[b.parent].position));bones[b.parent].add(bones[i]);}
    else root.add(bones[i]);
    bones[i].position.copy(pos);
  });
  root.updateMatrixWorld(true);
  const skeleton=new THREE.Skeleton(bones);skeleton.calculateInverses();
  const mat=color=>new THREE.MeshStandardMaterial({color,roughness:.88,side:THREE.DoubleSide});
  function part(name,colors) {
    const p=library.parts[name];if(!p)return;
    const g=geometryFromPart(p);
    const materials=p.groups.map((_,i)=>mat(colors[i]??colors[0]));
    const m=p.skinIndex?new THREE.SkinnedMesh(g,materials):new THREE.Mesh(g,materials);
    m.name=name;m.castShadow=true;m.receiveShadow=true;
    if(p.skinIndex){root.add(m);m.bind(skeleton,new THREE.Matrix4());m.normalizeSkinWeights();}
    else {m.position.fromArray(library.bones[5].position).negate();bones[5].add(m);}
    return m;
  }
  // Clothing submeshes retain the demo's top / trousers / footwear separation.
  const colors=[config.coat,config.pants,config.shoes];
  part(config.clothes,colors);
  const arms=part('Arms_TShirt',[0xffffff]);
  if(arms) {
    const pos=arms.geometry.attributes.position;const colors=[];
    for(let i=0;i<pos.count;i++){const c=new THREE.Color(Math.abs(pos.getX(i))<.54?config.coat:config.skin);colors.push(c.r,c.g,c.b);}
    arms.geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));arms.material[0].vertexColors=true;
  }
  part(config.head,[config.skin]);
  part('Ears_Small',[config.skin]);
  part('Nose_Round',[config.skin]);
  part('Mouth_Basic',[config.skin]);

  part(config.hairMesh,[config.hair]);

  const add=(geo,color,parent,pos)=>{const m=new THREE.Mesh(geo,mat(color));m.position.set(...pos);m.castShadow=true;parent.add(m);return m;};
  // Rebuild the demo's shader-driven facial layers as small 3D eyes for WebGL.
  for(const side of [-1,1]) {
    const eye=add(new THREE.SphereGeometry(1,14,10),0xfaf4e4,bones[5],[side*.108,.33,.244]);eye.scale.set(.062,.047,.028);
    const pupil=add(new THREE.SphereGeometry(1,12,8),0x303832,bones[5],[side*.108,.329,.269]);pupil.scale.set(.024,.03,.012);
    add(new THREE.SphereGeometry(.007,8,6),0xffffff,bones[5],[side*.108-.006,.34,.28]);
    const brow=add(new THREE.BoxGeometry(.082,.016,.016),config.hair,bones[5],[side*.108,.396,.238]);brow.rotation.z=side*.08;
  }
  const mouth=add(new THREE.TorusGeometry(.032,.006,5,12,Math.PI),0x955d4b,bones[5],[0,.13,.239]);mouth.rotation.z=Math.PI;
  // Layered sleeves, cuffs and a visible zip distinguish jackets from bare T-shirts.
  for(const [upper,lower,side] of [[8,9,1],[12,13,-1]]) {
    const sleeve=add(new THREE.CapsuleGeometry(.052,.13,4,9),config.coat,bones[upper],[side*.09,0,0]);sleeve.rotation.z=Math.PI/2;
    const forearm=add(new THREE.CapsuleGeometry(.039,.11,4,9),config.coat,bones[lower],[side*.075,0,0]);forearm.rotation.z=Math.PI/2;
  }
  if(config.glasses) {
    for(const side of [-1,1]){
      const frame=add(new THREE.TorusGeometry(.077,.009,6,24),0x5b4431,bones[5],[side*.105,.33,.28]);frame.scale.y=.72;
      const lens=add(new THREE.CircleGeometry(.067,24),0x594b35,bones[5],[side*.105,.33,.279]);lens.scale.y=.72;
    }
    add(new THREE.BoxGeometry(.065,.012,.015),0x5b4431,bones[5],[0,.33,.28]);
  }
  const chest=bones[3];
  if(config.clothes!=='Clothes_Overalls') {
    add(new THREE.BoxGeometry(.009,.34,.009),0xced3c5,chest,[0,-.09,.133]);
    add(new THREE.BoxGeometry(.022,.03,.013),0xb3b9ae,chest,[0,.035,.14]);
  }
  if(config.bag) {
    const bag=add(new THREE.SphereGeometry(1,12,10),config.bag,chest,[0,-.07,-.19]);bag.scale.set(.19,.25,.105);
    add(new THREE.BoxGeometry(.24,.14,.045),config.bag,chest,[0,-.14,-.29]);
    for(const side of [-1,1])add(new THREE.BoxGeometry(.027,.3,.018),config.bag,chest,[side*.12,-.02,.13]);
  }
  if(config.accessory==='camera') {
    add(new THREE.BoxGeometry(.2,.12,.08),0x343733,chest,[0,-.13,.19]);
    const lens=add(new THREE.CylinderGeometry(.043,.043,.065,12),0x171d1c,chest,[0,-.13,.25]);lens.rotation.x=Math.PI/2;
    for(const side of [-1,1])add(new THREE.BoxGeometry(.014,.25,.012),0x494a3b,chest,[side*.1,.03,.155]);
  }
  if(config.accessory==='patch'){
    const patch=add(new THREE.CircleGeometry(.075,20),0xf4e9bd,chest,[0,-.01,.145]);
    for(const x of [-.025,.025])add(new THREE.SphereGeometry(.009,6,5),0x4a4e3a,patch,[x,.01,.006]);
  }
  if(config.scarf){const scarf=add(new THREE.TorusGeometry(.1,.028,6,14),config.scarf,bones[4],[0,.015,0]);scarf.rotation.x=Math.PI/2;add(new THREE.BoxGeometry(.075,.25,.025),config.scarf,chest,[-.08,-.02,.16]);}
  const hatMount=new THREE.Group();hatMount.position.set(0,.61,0);bones[5].add(hatMount);
  if(config.accessory==='beanie') {
    const cap=add(new THREE.SphereGeometry(.29,16,12,0,Math.PI*2,0,Math.PI/2),0xd9af72,bones[5],[0,.53,.015]);cap.scale.y=.65;
    add(new THREE.CylinderGeometry(.292,.292,.07,20),0xd9af72,bones[5],[0,.54,.015]);
  }
  bones[8].rotation.z=-1.15;bones[12].rotation.z=1.15;
  root.scale.setScalar(1.15);
  // Animate the source skeleton directly; accessories follow the head and torso.
  root.userData={armL:bones[8],armR:bones[12],legL:bones[15],legR:bones[20],hatMount,skeleton,demoAsset:true};
  const wrapper=new THREE.Group();wrapper.add(root);wrapper.userData=root.userData;return wrapper;
}

export function createDemoTree(height) {
  if(!library || !treeTexture)return null;
  const geometry=geometryFromPart(library.parts.Tree_Pine2);
  geometry.computeBoundingBox();const bounds=geometry.boundingBox;
  const scale=height/(bounds.max.y-bounds.min.y);
  geometry.translate(0,-bounds.min.y,0);geometry.scale(scale,scale,scale);
  return new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({map:treeTexture,roughness:1}));
}
