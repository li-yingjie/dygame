import * as THREE from '../vendor/three.module.js';

// All avatars share the same collision envelope; appearance never changes difficulty.
export function createCharacter(config) {
  const root = new THREE.Group();
  const material = color => new THREE.MeshStandardMaterial({color, roughness:.82});
  const skin = material(config.skin ?? 0xe8b895);
  const cloth = material(config.coat ?? 0x646e50);
  const inner = material(config.inner ?? 0xe9e1cf);
  const pants = material(config.pants ?? 0x333e49);
  const shoe = material(config.shoes ?? 0x493c33);
  const hair = material(config.hair ?? 0x282422);
  const ink = material(0x292522);
  const metal = new THREE.MeshStandardMaterial({color:0xbeb6a1,metalness:.55,roughness:.35});
  function mesh(geometry, mat, parent, x,y,z, sx=1,sy=1,sz=1) {
    const m = new THREE.Mesh(geometry,mat);m.position.set(x,y,z);m.scale.set(sx,sy,sz);
    m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;
  }
  const sphere = (mat,parent,x,y,z,sx,sy,sz) => mesh(new THREE.SphereGeometry(1,16,12),mat,parent,x,y,z,sx,sy,sz);
  const capsule = (mat,parent,x,y,z,r,len) => mesh(new THREE.CapsuleGeometry(r,len,5,10),mat,parent,x,y,z);
  const box = (mat,parent,x,y,z,w,h,d) => mesh(new THREE.BoxGeometry(w,h,d),mat,parent,x,y,z);
  const female = config.build==='slim';
  // Tapered coat, visible undershirt, collar, seams, pockets and brass closures.
  mesh(new THREE.CylinderGeometry(female?.245:.31,female?.27:.29,.57,14),cloth,root,0,1.04,0,1,1,.65);
  sphere(cloth,root,0,1.29,0,female?.25:.31,.12,.19);
  box(inner,root,0,1.12,.187,.2,.45,.025);
  for(const side of [-1,1]) {
    const collar=box(cloth,root,side*.09,1.33,.19,.14,.17,.035);collar.rotation.z=side*.38;
    if(config.jacket!==false) {
      box(cloth,root,side*.19,1.09,.2,.12,.11,.035);
      box(metal,root,side*.19,1.13,.223,.025,.018,.012);
    }
  }
  for(let i=0;i<4;i++)sphere(metal,root,.025,.91+i*.095,.215,.012,.012,.009);
  capsule(skin,root,0,1.4,0,.085,.09);
  // Articulated shoulders and hips make the walk animation swing around joints.
  const arms=[]; const legs=[];
  for(const side of [-1,1]) {
    const arm=new THREE.Group();arm.position.set(side*(female?.29:.35),1.28,0);root.add(arm);
    capsule(cloth,arm,side*.018,-.15,0,.092,.22);
    capsule(config.shortSleeves?skin:cloth,arm,side*.035,-.35,.01,.074,.16);
    sphere(skin,arm,side*.035,-.49,.025,.077,.095,.075);arms.push(arm);
    const leg=new THREE.Group();leg.position.set(side*.145,.78,0);root.add(leg);
    capsule(pants,leg,0,-.19,0,.105,.24);
    capsule(pants,leg,0,-.46,0,.088,.22);
    sphere(shoe,leg,0,-.68,.06,.112,.095,.19);
    box(material(0xddd5bd),leg,0,-.736,.065,.21,.025,.3);legs.push(leg);
  }
  if(config.skirt) mesh(new THREE.CylinderGeometry(.26,.38,.44,16),cloth,root,0,.72,0,1,1,.8);
  // Sculpted face with jaw, cheeks, ears, brows, nose and inset eyes.
  sphere(skin,root,0,1.68,0,.255,.29,.225);
  sphere(skin,root,0,1.54,.065,.195,.14,.17);
  for(const side of [-1,1]) {
    sphere(skin,root,side*.25,1.67,0,.055,.083,.045);
    sphere(material(0xf3e8d7),root,side*.092,1.70,.203,.047,.028,.018);
    sphere(ink,root,side*.09,1.70,.22,.019,.022,.01);
    const brow=box(hair,root,side*.09,1.758,.205,.087,.017,.018);brow.rotation.z=side*.07;
  }
  sphere(skin,root,0,1.646,.222,.037,.055,.043);
  const mouth=box(material(0x996453),root,0,1.565,.216,.075,.011,.008);
  mouth.rotation.z=-.025;
  // A cap of hair plus individually shaped locks, rather than a second box.
  mesh(new THREE.SphereGeometry(1,18,12,0,Math.PI*2,0,Math.PI*.56),hair,root,0,1.72,-.025,.266,.27,.23);
  for(let i=0;i<7;i++) {
    const lock=sphere(hair,root,-.22+i*.069,1.845-Math.sin(i*.6)*.035,.13,.068,.12,.077);
    lock.rotation.z=-.35+i*.07;
  }
  if(config.hairStyle==='long' || config.hairStyle==='bob') {
    const long=config.hairStyle==='long';
    sphere(hair,root,0,long?1.48:1.63,-.12,.27,long?.37:.24,.16);
    for(const side of [-1,1])sphere(hair,root,side*.23,long?1.51:1.65,0,.075,long?.3:.18,.16);
  }
  if(config.hairStyle==='curly')for(let i=0;i<16;i++) {
    const a=i*2.4; sphere(hair,root,Math.cos(a)*.22,1.87+(i%3)*.025,Math.sin(a)*.18,.09,.09,.09);
  }
  if(config.beard) {
    sphere(hair,root,0,1.50,.108,.177,.085,.13);
    for(const side of [-1,1])sphere(hair,root,side*.049,1.597,.231,.052,.015,.009);
  }
  if(config.glasses) {
    const frame = material(config.glasses==='sun'?0x302c25:0x675d4a);
    for(const side of [-1,1]) {
      mesh(new THREE.TorusGeometry(.066,.009,6,18),frame,root,side*.1,1.70,.232,1,.77,1);
      if(config.glasses==='sun')sphere(frame,root,side*.1,1.70,.232,.061,.045,.009);
      box(frame,root,side*.21,1.70,.12,.013,.014,.23);
    }
    box(frame,root,0,1.70,.232,.075,.012,.012);
  }
  if(config.bag) {
    const bag = material(config.bag);
    sphere(bag,root,0,1.09,-.25,.25,.31,.13);
    box(bag,root,0,1.00,-.38,.3,.2,.06);
    for(const side of [-1,1])box(bag,root,side*.2,1.16,.21,.045,.41,.035);
    box(metal,root,.2,.96,.234,.055,.045,.012);
  }
  if(config.scarf) {
    const scarf=material(config.scarf);
    mesh(new THREE.TorusGeometry(.12,.045,8,16),scarf,root,0,1.39,0).rotation.x=Math.PI/2;
    const tail=box(scarf,root,-.095,1.18,.235,.1,.36,.035);tail.rotation.z=-.12;
  }
  const hatMount=new THREE.Group();hatMount.position.set(0,1.99,0);root.add(hatMount);
  root.userData={armL:arms[0],armR:arms[1],legL:legs[0],legR:legs[1],hatMount};
  return root;
}

export function disposeCharacter(root) {
  const geometries=new Set(),materials=new Set(),skeletons=new Set();
  root.traverse(node=>{if(node.isMesh){if(node.skeleton)skeletons.add(node.skeleton);geometries.add(node.geometry);for(const m of [].concat(node.material))materials.add(m);}});
  skeletons.forEach(s=>s.dispose());geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());
}
