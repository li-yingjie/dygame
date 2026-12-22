import * as THREE from '../vendor/three.module.js';

// Seeded decoration keeps the trail identical on every retry.
export function addScenery(scene) {
  let seed = 4171850;
  const random = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  const dummy = new THREE.Object3D();
  const grass = new THREE.InstancedMesh(new THREE.ConeGeometry(.14, .65, 3), new THREE.MeshStandardMaterial({color: 0x8daa3e, flatShading:true}), 1800);
  const rocks = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshStandardMaterial({color:0xaaa48b, flatShading:true, roughness:1}), 170);
  const flowers = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.12,0), new THREE.MeshStandardMaterial({color:0xf5df89}), 240);
  const place = (mesh, count, kind) => {
    for(let i=0;i<count;i++) {
      const z = 10-random()*232;
      const river = z < -87 && z > -105;
      const side = random()>.5 ? 1:-1;
      const x = side*(5.1+random()*(kind==='rock'?17:10));
      const size = kind==='rock' ? .3+random()*1.5 : .6+random()*.9;
      dummy.position.set(x,river?-3:kind==='flower'?.3:kind==='rock'?size*.3:.18,z);
      dummy.rotation.set(0,random()*Math.PI,kind==='grass'?(random()-.5)*.4:0);
      dummy.scale.set(size,kind==='rock'?size*.7:size,size);
      dummy.updateMatrix(); mesh.setMatrixAt(i,dummy.matrix);
      mesh.setColorAt(i,new THREE.Color(kind==='grass'?(z<-162?0xc5b758:z<-120?0x669d8c:0xa8bc54):kind==='rock'?0xbab49a:i%3?0xfff2b0:0xe8a7a0));
    }
    mesh.receiveShadow=true; scene.add(mesh);
  };
  place(grass,1800,'grass'); place(rocks,170,'rock'); place(flowers,240,'flower');

  // Chunky raised banks frame the playable trail without hiding its hazards.
  const bankMat = new THREE.MeshStandardMaterial({color:0x9c9972,flatShading:true,roughness:1});
  const capMat = new THREE.MeshStandardMaterial({color:0x78944d,flatShading:true});
  for(let i=0;i<44;i++) {
    const z=8-i*5.4;
    if(z<-84&&z>-108)continue;
    for(const side of [-1,1]) {
      const height=.8+random()*2.3;
      const geo=new THREE.CylinderGeometry(3.2,3.8,height,5);
      const bank=new THREE.Mesh(geo,bankMat);
      bank.position.set(side*(12+random()*4),height/2-.4,z);
      bank.rotation.y=random()*2; bank.receiveShadow=true; scene.add(bank);
      const cap=new THREE.Mesh(new THREE.CylinderGeometry(3.22,3.22,.18,5),capMat);
      cap.position.copy(bank.position); cap.position.y+=height/2; cap.rotation.y=bank.rotation.y; scene.add(cap);
    }
  }
  function sign(z, title, subtitle, side=1) {
    const canvas=document.createElement('canvas'); canvas.width=768; canvas.height=256;
    const ctx=canvas.getContext('2d');
    ctx.fillStyle='#ede3bf';ctx.fillRect(0,0,768,256);
    ctx.strokeStyle='#42533a';ctx.lineWidth=12;ctx.strokeRect(12,12,744,232);
    ctx.textAlign='center';ctx.fillStyle='#2c4030';ctx.font='bold 60px sans-serif';ctx.fillText(title,384,108);
    ctx.font='30px sans-serif';ctx.fillText(subtitle,384,174);
    const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
    const board=new THREE.Mesh(new THREE.BoxGeometry(3,.98,.14),new THREE.MeshStandardMaterial({map:texture,roughness:1}));
    board.position.set(side*5.7,2,z); board.rotation.y=side*-.18;board.castShadow=true;scene.add(board);
    const post=new THREE.Mesh(new THREE.BoxGeometry(.16,2,.16),new THREE.MeshStandardMaterial({color:0x765638}));post.position.set(side*5.7,1,z);scene.add(post);
  }
  sign(-6,'回家 →','一条绝对安全的小路');
  sign(-57,'免费座椅','累了？坐一下吧。',-1);
  sign(-85,'桥梁质保 100 年','今天刚好到期。');
  sign(-124,'请勿奔跑','树木正在做早操。',-1);
  sign(-165,'欢迎回家','房屋位置以实物为准。');

  // Picnic checks are actual geometry; no external textures are required.
  const white=new THREE.MeshStandardMaterial({color:0xffecd3});
  for(let x=0;x<6;x++)for(let z=0;z<5;z++)if((x+z)%2===0){
    const tile=new THREE.Mesh(new THREE.PlaneGeometry(.62,.62),white);tile.rotation.x=-Math.PI/2;
    tile.position.set(-3.18+x*.63,.076,1.92+z*.63);scene.add(tile);
  }
}

export function terrainTexture(isRoad=false) {
  const canvas=document.createElement('canvas');canvas.width=canvas.height=256;
  const c=canvas.getContext('2d');c.fillStyle=isRoad?'#d2c29a':'#829c50';c.fillRect(0,0,256,256);
  let seed=91;const rnd=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296);
  for(let i=0;i<1600;i++){
    c.fillStyle=isRoad?(i%2?'#cbbb94':'#d9cba8'):(i%2?'#8aa558':'#799749');
    c.beginPath();const x=rnd()*256,y=rnd()*256;c.ellipse(x,y,rnd()*3+1,rnd()*1.2+.5,rnd()*3,0,Math.PI*2);c.fill();
  }
  const map=new THREE.CanvasTexture(canvas);map.wrapS=map.wrapT=THREE.RepeatWrapping;map.repeat.set(isRoad?2:12,20);map.colorSpace=THREE.SRGBColorSpace;return map;
}
