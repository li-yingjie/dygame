import * as THREE from '../vendor/three.module.js';
import { addScenery, terrainTexture } from './scenery.js?v=5';
import {
  createCartoonTree,
  createHouseMesh,
  FallingTree,
  ChaserTree,
  SpringStump,
  SkyDropTree,
  RollingLog,
  SweeperTree,
  PincherTrees,
  FakeBridgePlank,
  FakeHouse,
} from './traps.js?v=5';

export const FINISH_Z = -210;
export const ROAD_HALF_WIDTH = 4.6;
export const RIVER_Z_START = -88;
export const RIVER_Z_END = -104;

export function buildLevel(scene) {
  const traps = [];
  const bridgePlanks = [];
  const checkpoints = [];

  // 1. 地面分段（避开河流区间 [-104, -88]）
  const grassMat = new THREE.MeshStandardMaterial({ color: 0xffffff, map: terrainTexture(), roughness: 0.95 });
  const roadMat = new THREE.MeshStandardMaterial({ color: 0xffffff, map: terrainTexture(true), roughness: 0.92 });
  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x2ea8e6,
    roughness: 0.25,
    metalness: 0.1,
    transparent: true,
    opacity: 0.9,
  });

  function addGroundSegment(zStart, zEnd, tint = 0xffffff) {
    const len = Math.abs(zEnd - zStart);
    const midZ = (zStart + zEnd) / 2;

    const material = grassMat.clone(); material.color.setHex(tint);
    const grass = new THREE.Mesh(new THREE.BoxGeometry(70, 2, len), material);
    grass.position.set(0, -1, midZ);
    grass.receiveShadow = true;
    scene.add(grass);

    const road = new THREE.Mesh(new THREE.BoxGeometry(ROAD_HALF_WIDTH * 2, 0.08, len), roadMat);
    road.position.set(0, 0.01, midZ);
    road.receiveShadow = true;
    scene.add(road);
  }

  // 第一段地面（起点到河边）
  addGroundSegment(14, RIVER_Z_START);
  // 第二段地面（河对岸到终点后方）
  addGroundSegment(RIVER_Z_END, -120);
  addGroundSegment(-120, -162, 0xa8d8c9);
  addGroundSegment(-162, -230, 0xe8cd8c);
  addScenery(scene);

  // 河水与河床
  const riverLen = Math.abs(RIVER_Z_END - RIVER_Z_START);
  const riverMidZ = (RIVER_Z_START + RIVER_Z_END) / 2;
  const water = new THREE.Mesh(new THREE.PlaneGeometry(70, riverLen), waterMat);
  water.rotation.x = -Math.PI / 2;
  water.position.set(0, -1.4, riverMidZ);
  scene.add(water);

  // 2. 起点野餐毯与野餐篮（还原“刚野餐完走回家”的设定）
  const blanket = new THREE.Mesh(
    new THREE.BoxGeometry(3.8, 0.06, 3.2),
    new THREE.MeshStandardMaterial({ color: 0xe74c3c, roughness: 0.9 })
  );
  blanket.position.set(-1.6, 0.04, 3.2);
  blanket.receiveShadow = true;
  scene.add(blanket);

  const basket = new THREE.Mesh(
    new THREE.BoxGeometry(0.9, 0.65, 0.7),
    new THREE.MeshStandardMaterial({ color: 0xc68642, roughness: 0.85 })
  );
  basket.position.set(-2.3, 0.38, 3.4);
  basket.castShadow = true;
  scene.add(basket);

  // 3. 道路两侧木栅栏 + 密集背景森林（限制玩家走小路，并营造浓密森林氛围）
  const fenceMat = new THREE.MeshStandardMaterial({ color: 0x8d5b32, roughness: 0.9 });
  for (let z = 8; z >= -216; z -= 6) {
    if (z <= RIVER_Z_START && z >= RIVER_Z_END) continue;
    for (const side of [-1, 1]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.0, 0.24), fenceMat);
      post.position.set(side * (ROAD_HALF_WIDTH + 0.6), 0.5, z);
      post.castShadow = true;
      scene.add(post);

      // 背景装饰树（不影响主路，纯粹营造氛围）
      const bgTree = createCartoonTree({
        height: 5.5 + (Math.abs(z * 13) % 30) * 0.12,
        trunkRadius: 0.4,
        scale: 0.95 + ((Math.abs(z) % 5) * 0.08),
      });
      const offsetX = side * (ROAD_HALF_WIDTH + 3.2 + (Math.abs(z * 7) % 10));
      bgTree.position.set(offsetX, 0, z - (Math.abs(z) % 3));
      scene.add(bgTree);
    }
  }

  // 天空漂浮卡通白云
  const cloudMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.92 });
  for (let i = 0; i < 16; i++) {
    const cloud = new THREE.Group();
    const c1 = new THREE.Mesh(new THREE.SphereGeometry(2.2, 8, 8), cloudMat);
    const c2 = new THREE.Mesh(new THREE.SphereGeometry(1.7, 8, 8), cloudMat);
    c2.position.set(2.0, -0.3, 0.2);
    const c3 = new THREE.Mesh(new THREE.SphereGeometry(1.6, 8, 8), cloudMat);
    c3.position.set(-1.9, -0.4, -0.1);
    cloud.add(c1, c2, c3);
    cloud.position.set(((i * 19) % 44) - 22, 17 + (i % 4) * 2.2, 10 - i * 16);
    scene.add(cloud);
  }

  // 4. 检查点旗帜生成器
  function addCheckpoint(z, label) {
    const group = new THREE.Group();
    group.position.set(-ROAD_HALF_WIDTH + 0.4, 0, z);

    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.08, 3.2, 8),
      new THREE.MeshStandardMaterial({ color: 0xeeeeee })
    );
    pole.position.y = 1.6;
    group.add(pole);

    const flagMat = new THREE.MeshStandardMaterial({ color: 0xff9f1a, emissive: 0x442200 });
    const flag = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.75, 0.08), flagMat);
    flag.position.set(0.68, 2.75, 0);
    group.add(flag);

    scene.add(group);
    checkpoints.push({ z, label, reached: false, flagMat, group });
  }

  addCheckpoint(-40, '检查点 1：欢迎来到森林');
  addCheckpoint(-68, '检查点 2：密林深处');
  addCheckpoint(-120, '检查点 3：渡河成功');
  addCheckpoint(-162, '检查点 4：家就在前面（真的吗？）');

  // ==========================================================
  // 5. 核心整蛊机关编排（18+ 处初见杀，节奏由浅入深）
  // ==========================================================

  // [路段一：开局下马威 0 ~ -68]
  traps.push(new FallingTree(scene, {
    x: 4.5, z: -16, triggerZ: -10.5, fallDirX: -1, fallDirZ: 0.1,
    reason: '刚出门第一棵树就想送你走！',
    toast: '🌲 小心！这片林子的树脾气不太好！',
  }));

  traps.push(new FallingTree(scene, {
    x: -4.5, z: -25, triggerZ: -19.5, fallDirX: 1, fallDirZ: 0.08,
    reason: '躲过了右边，忘了左边还有一棵！',
  }));

  // 双树延迟连倒
  traps.push(new FallingTree(scene, {
    x: 4.4, z: -34, triggerZ: -29, fallDirX: -1, delay: 0.0,
    reason: '左右开弓第一击！',
  }));
  traps.push(new FallingTree(scene, {
    x: -4.4, z: -38.5, triggerZ: -31, fallDirX: 1, delay: 0.32,
    reason: '树：没想到吧，还有二段连招！',
  }));

  // 第一棵暴走追击树！
  traps.push(new ChaserTree(scene, {
    x: -4.1, z: -47, triggerZ: -43, speed: 7.2, maxChaseDist: 22,
    toast: '👀 等等……那棵树是不是长腿追过来了？！',
    reason: '被一棵精力过剩的松树追上撞飞！',
  }));

  // 路中间诱惑弹射树桩（旁边留有绕行空间）
  traps.push(new SpringStump(scene, {
    x: 0.2, z: -59,
    reason: '路中间的树桩居然是弹射座椅！绕着走啊喂！',
  }));
  // 顺便在左侧也藏一个阴人的弹射树桩
  traps.push(new SpringStump(scene, {
    x: -2.9, z: -63,
    reason: '走左边的路也被树桩安排起飞了！',
  }));

  // [路段二：天降正义与坑爹断桥 -68 ~ -120]
  traps.push(new SkyDropTree(scene, {
    x: 0, z: -76, triggerZ: -71, warnTime: 0.52, trackPlayerX: true,
    toast: '⚠️ 抬头看天！树会空降！',
  }));
  traps.push(new SkyDropTree(scene, {
    x: 0, z: -82, triggerZ: -77, warnTime: 0.48, trackPlayerX: true,
    reason: '二连空投松树，精准制导！',
  }));

  // 坑爹断桥木板（跨越 z = -88 ~ -104）
  const plankZs = [-89.5, -92.1, -94.7, -97.3, -99.9, -102.5];
  plankZs.forEach((pz, idx) => {
    const plank = new FakeBridgePlank(scene, {
      x: idx % 2 === 0 ? -0.4 : 0.4,
      z: pz,
      width: 3.9,
      depth: 2.35,
      fallDelay: 0.28,
    });
    traps.push(plank);
    bridgePlanks.push(plank);
  });

  // 刚过河立刻给你滚木保龄球！
  traps.push(new RollingLog(scene, {
    startX: -11, startZ: -110, vx: 11.2, vz: 0, triggerZ: -103.5, loop: true, loopResetDist: 24,
    toast: '🎳 过河别松懈！滚木保龄球来啦！',
    reason: '刚上岸就被横冲直撞的滚木带走！',
  }));
  traps.push(new RollingLog(scene, {
    startX: 11, startZ: -115.5, vx: -12.0, vz: 0, triggerZ: -107, loop: true, loopResetDist: 24,
    reason: '左滚木躲过了，右滚木来补刀！',
  }));

  // [路段三：功夫树林 -120 ~ -162]
  traps.push(new SweeperTree(scene, {
    x: -0.8, z: -131, armLength: 4.5, speed: 2.6, triggerZ: -121,
    reason: '被旋转树干一记扫堂腿放倒！记得按空格跳！',
  }));
  traps.push(new SweeperTree(scene, {
    x: 0.8, z: -139.5, armLength: 4.5, speed: -3.0, triggerZ: -129,
    reason: '反向大风车扫堂腿！',
  }));

  // 两对夹心饼干树
  traps.push(new PincherTrees(scene, {
    z: -149, triggerZ: -145.5, speed: 13.5,
    toast: '🥪 这两棵树站得这么对称，肯定有诈！',
    reason: '被两棵树合拢夹成了夹心饼干！',
  }));
  traps.push(new PincherTrees(scene, {
    z: -156.5, triggerZ: -153, speed: 15.0,
    reason: '梅开二度三明治！',
  }));

  // [路段四：假家名场面与终极冲刺 -162 ~ -210]
  traps.push(new FakeHouse(scene, { z: -176, triggerZ: -167 }));

  // 假家门口的“欢迎”背刺双树
  traps.push(new FallingTree(scene, {
    x: 4.2, z: -174, triggerZ: -167.5, fallDirX: -1, delay: 0.15,
    reason: '房子跑了不说，门口的迎客松还顺手拍了你一下！',
  }));
  traps.push(new FallingTree(scene, {
    x: -4.2, z: -179, triggerZ: -172, fallDirX: 1, delay: 0.08,
    reason: '追着房子跑的路上惨遭伏击！',
  }));

  // 最后冲刺：暴走树 + 迎面滚木 + 门口最后一棵老六树！
  traps.push(new ChaserTree(scene, {
    x: 3.8, z: -186, triggerZ: -181, speed: 7.6, maxChaseDist: 22,
    toast: '🔥 最后 25 米！全森林的树都急眼了！',
    reason: '倒在了距离家门 20 米的黎明前！',
  }));
  traps.push(new RollingLog(scene, {
    startX: 0, startZ: -206, vx: 0, vz: 12.5, length: 4.8, triggerZ: -186, loop: true, loopResetDist: 26,
    reason: '正前方滚木迎面而来！快起跳或者左右闪！',
  }));
  traps.push(new FallingTree(scene, {
    x: 4.3, z: -203.5, triggerZ: -199, fallDirX: -1, delay: 0.0,
    reason: '经典老六！在真家门口最后一步被树拍扁！',
  }));

  // 6. 真正的家（终点小屋 + 绿色胜利光环）
  const realHome = createHouseMesh();
  realHome.position.set(0, 0, FINISH_Z - 3.2);
  scene.add(realHome);

  const winRing = new THREE.Mesh(
    new THREE.RingGeometry(1.5, 2.2, 32),
    new THREE.MeshBasicMaterial({ color: 0x2ecc71, side: THREE.DoubleSide })
  );
  winRing.rotation.x = -Math.PI / 2;
  winRing.position.set(0, 0.08, FINISH_Z + 0.5);
  scene.add(winRing);

  return { traps, bridgePlanks, checkpoints, winRing };
}
