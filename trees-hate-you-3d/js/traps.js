import * as THREE from '../vendor/three.module.js';
import { sfx } from './audio.js';
import { createDemoTree } from './demo-avatar.js';

// 公共材质缓存，保证低开销与鲜明 Low-Poly 风格
const MAT = {
  trunk: new THREE.MeshStandardMaterial({ color: 0x7c4a2d, roughness: 0.9 }),
  trunkDark: new THREE.MeshStandardMaterial({ color: 0x5c341d, roughness: 0.92 }),
  leaves1: new THREE.MeshStandardMaterial({ color: 0x2f8f46, roughness: 0.85 }),
  leaves2: new THREE.MeshStandardMaterial({ color: 0x3da854, roughness: 0.85 }),
  leavesAngry: new THREE.MeshStandardMaterial({ color: 0x267339, roughness: 0.82 }),
  eyeRed: new THREE.MeshBasicMaterial({ color: 0xff2e2e }),
  eyeWhite: new THREE.MeshBasicMaterial({ color: 0xffffff }),
  brow: new THREE.MeshBasicMaterial({ color: 0x1a1a1a }),
  woodPlank: new THREE.MeshStandardMaterial({ color: 0xb97a45, roughness: 0.85 }),
  springMetal: new THREE.MeshStandardMaterial({ color: 0xd9d9d9, metalness: 0.6, roughness: 0.3 }),
  warnRing: new THREE.MeshBasicMaterial({ color: 0xff3b30, transparent: true, opacity: 0.72, side: THREE.DoubleSide }),
  arrowGreen: new THREE.MeshBasicMaterial({ color: 0x2ecc71 }),
  houseWall: new THREE.MeshStandardMaterial({ color: 0xfff1d6, roughness: 0.85 }),
  houseRoof: new THREE.MeshStandardMaterial({ color: 0xd94e34, roughness: 0.75 }),
  door: new THREE.MeshStandardMaterial({ color: 0x6b3e26, roughness: 0.85 }),
};

// 工具：构造一棵卡通松树（支点在树根底部 y=0）
export function createCartoonTree({ height = 6.2, trunkRadius = 0.42, angry = false, scale = 1 } = {}) {
  const group = new THREE.Group();

  const demoTree=createDemoTree(height);
  if(demoTree){demoTree.castShadow=true;demoTree.receiveShadow=true;group.add(demoTree);}
  else {
  const trunkGeo = new THREE.CylinderGeometry(trunkRadius * 0.72, trunkRadius, height * 0.48, 7);
  const trunk = new THREE.Mesh(trunkGeo, angry ? MAT.trunkDark : MAT.trunk);
  trunk.position.y = height * 0.24;
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  group.add(trunk);

  const leafMat = angry ? MAT.leavesAngry : MAT.leaves1;
  // Sculpted tier profiles: a curved crown with scalloped edges and layered needles.
  const crown = (radius, length, y, tier) => {
    const points = [new THREE.Vector2(radius * .72, 0), new THREE.Vector2(radius, length * .1),
      new THREE.Vector2(radius * .77, length * .27), new THREE.Vector2(radius * .56, length * .48),
      new THREE.Vector2(radius * .32, length * .74), new THREE.Vector2(.025, length)];
    const geometry = new THREE.LatheGeometry(points, 12);
    const pos = geometry.attributes.position;
    for (let i=0;i<pos.count;i++) {
      const angle = Math.atan2(pos.getX(i),pos.getZ(i));
      const ripple = 1 + Math.sin(angle*6+tier)*.075;
      pos.setX(i,pos.getX(i)*ripple);pos.setZ(i,pos.getZ(i)*ripple);
    }
    geometry.computeVertexNormals();
    const leaves = new THREE.Mesh(geometry, tier===1 ? MAT.leaves2 : leafMat);
    leaves.position.y = y; leaves.rotation.y = tier*.35;
    leaves.castShadow = true; leaves.receiveShadow = true; group.add(leaves);
  };
  crown(trunkRadius*4.3,height*.46,height*.32,0);
  crown(trunkRadius*3.35,height*.39,height*.54,1);
  crown(trunkRadius*2.25,height*.31,height*.76,2);
  // Root flares, tapering branches and bark ridges read well at gameplay distance.
  for(let i=0;i<5;i++) {
    const a=i*Math.PI*2/5;
    const root=new THREE.Mesh(new THREE.ConeGeometry(trunkRadius*.36,height*.14,5),MAT.trunkDark);
    root.position.set(Math.cos(a)*trunkRadius*.8,height*.045,Math.sin(a)*trunkRadius*.8);
    root.rotation.z=Math.sin(a)*.5;root.rotation.x=Math.cos(a)*.5;root.castShadow=true;group.add(root);
    const ridge=new THREE.Mesh(new THREE.CylinderGeometry(.025,.045,height*.35,4),MAT.trunkDark);
    ridge.position.set(Math.cos(a)*trunkRadius*.84,height*.23,Math.sin(a)*trunkRadius*.84);group.add(ridge);
  }
  for(let i=0;i<3;i++) {
    const branch=new THREE.Mesh(new THREE.CylinderGeometry(.055,.13,height*.17,6),MAT.trunk);
    branch.position.set((i%2?1:-1)*trunkRadius*.8,height*(.29+i*.07),0);
    branch.rotation.z=(i%2?1:-1)*-.85;branch.castShadow=true;group.add(branch);
  }

  }
  // 愤怒表情组（默认隐藏，触发整蛊时亮出！）
  const faceGroup = new THREE.Group();
  faceGroup.position.set(0, height * 0.36, trunkRadius * 0.92);
  faceGroup.visible = false;

  const eyeGeo = new THREE.SphereGeometry(0.14, 8, 8);
  const leftEye = new THREE.Mesh(eyeGeo, MAT.eyeRed);
  leftEye.position.set(-0.2, 0.08, 0);
  const rightEye = new THREE.Mesh(eyeGeo, MAT.eyeRed);
  rightEye.position.set(0.2, 0.08, 0);

  const browGeo = new THREE.BoxGeometry(0.28, 0.07, 0.08);
  const leftBrow = new THREE.Mesh(browGeo, MAT.brow);
  leftBrow.position.set(-0.2, 0.24, 0.04);
  leftBrow.rotation.z = -0.38;
  const rightBrow = new THREE.Mesh(browGeo, MAT.brow);
  rightBrow.position.set(0.2, 0.24, 0.04);
  rightBrow.rotation.z = 0.38;

  faceGroup.add(leftEye, rightEye, leftBrow, rightBrow);
  group.add(faceGroup);
  group.userData.faceGroup = faceGroup;

  group.scale.setScalar(scale);
  return group;
}

// 点到 2D 线段距离（用于倒树与横扫树干碰撞）
function distToSegment2D(px, pz, ax, az, bx, bz) {
  const abx = bx - ax;
  const abz = bz - az;
  const apx = px - ax;
  const apz = pz - az;
  const abLenSq = abx * abx + abz * abz || 0.0001;
  const t = Math.max(0, Math.min(1, (apx * abx + apz * abz) / abLenSq));
  const cx = ax + abx * t;
  const cz = az + abz * t;
  return Math.hypot(px - cx, pz - cz);
}

/**
 * 1. 经典背刺倒树（FallingTree）
 * 走到触发线时突然朝路中央（或微预判玩家方向）砸落
 */
export class FallingTree {
  constructor(scene, cfg) {
    this.cfg = {
      x: 4.4,
      z: -20,
      triggerZ: -14,
      fallDirX: -1, // -1 向左倒，1 向右倒
      fallDirZ: 0,
      height: 7.4,
      fallSpeed: 4.4,
      delay: 0,
      reason: '路边的树突然对你行了个大礼（物理）',
      toast: null,
      ...cfg,
    };

    this.pivot = new THREE.Group();
    this.pivot.position.set(this.cfg.x, 0, this.cfg.z);

    this.tree = createCartoonTree({ height: this.cfg.height, trunkRadius: 0.44, angry: true });
    // 表情面向小路中心
    if (this.tree.userData.faceGroup) {
      this.tree.userData.faceGroup.rotation.y = this.cfg.fallDirX < 0 ? -Math.PI / 2 : Math.PI / 2;
      this.tree.userData.faceGroup.position.set(this.cfg.fallDirX * 0.45, 2.2, 0);
    }
    this.pivot.add(this.tree);
    scene.add(this.pivot);

    // 归一化倒下方向
    const len = Math.hypot(this.cfg.fallDirX, this.cfg.fallDirZ) || 1;
    this.dirX = this.cfg.fallDirX / len;
    this.dirZ = this.cfg.fallDirZ / len;
    // 绕水平轴倒下：方向向量 (dirX, 0, dirZ) 对应的旋转轴是 (dirZ, 0, -dirX)
    this.rotAxis = new THREE.Vector3(this.dirZ, 0, -this.dirX).normalize();

    this.reset();
  }

  reset() {
    this.state = 'idle'; // idle -> delay -> falling -> fallen
    this.timer = 0;
    this.angle = 0;
    this.pivot.quaternion.identity();
    if (this.tree.userData.faceGroup) {
      this.tree.userData.faceGroup.visible = false;
    }
  }

  update(dt, player, game) {
    if (this.state === 'idle') {
      if (game.state === 'playing' && player.pos.z <= this.cfg.triggerZ) {
        this.state = 'delay';
        this.timer = 0;
        if (this.tree.userData.faceGroup) {
          this.tree.userData.faceGroup.visible = true;
        }
        if (this.cfg.toast) game.showToast(this.cfg.toast);
      }
      return;
    }

    if (this.state === 'delay') {
      this.timer += dt;
      // 倒下前先微微颤抖一下
      this.pivot.rotation.z = Math.sin(this.timer * 45) * 0.04;
      if (this.timer >= this.cfg.delay) {
        this.state = 'falling';
        sfx.creak();
      }
      return;
    }

    if (this.state === 'falling') {
      // 加速砸落，极具冲击感
      this.angle += this.cfg.fallSpeed * (0.45 + this.angle * 1.4) * dt;
      if (this.angle >= Math.PI / 2) {
        this.angle = Math.PI / 2;
        this.state = 'fallen';
        sfx.thud();
        game.addShake(0.45);
        // 落地瞬间尘土粒子
        const tipX = this.cfg.x + this.dirX * (this.cfg.height * 0.65);
        const tipZ = this.cfg.z + this.dirZ * (this.cfg.height * 0.65);
        game.spawnDust(tipX, 0.2, tipZ, 10);
      }
      this.pivot.quaternion.setFromAxisAngle(this.rotAxis, this.angle);

      // 当树砸到中低高度时判定砸扁玩家
      if (this.angle > 0.72) {
        const reach = Math.sin(this.angle) * (this.cfg.height * 0.92);
        const ax = this.cfg.x;
        const az = this.cfg.z;
        const bx = ax + this.dirX * reach;
        const bz = az + this.dirZ * reach;
        const d = distToSegment2D(player.pos.x, player.pos.z, ax, az, bx, bz);
        if (d < 0.95 && player.pos.y < 1.65) {
          game.killPlayer('flatten', '被倒树精准拍扁！', this.cfg.reason);
        }
      }
    } else if (this.state === 'fallen') {
      // 倒下后树干依然横在路上，需要跳过（撞到会被绊倒或挡住）
      const reach = this.cfg.height * 0.85;
      const ax = this.cfg.x;
      const az = this.cfg.z;
      const bx = ax + this.dirX * reach;
      const bz = az + this.dirZ * reach;
      const d = distToSegment2D(player.pos.x, player.pos.z, ax, az, bx, bz);
      if (d < 0.72 && player.pos.y < 0.65) {
        // 轻微把玩家推开，防止卡死
        const pushZ = player.pos.z >= this.cfg.z ? 1 : -1;
        player.pos.z += pushZ * 6 * dt;
      }
    }
  }
}

/**
 * 2. 暴走追击树（ChaserTree）
 * 平时装无辜，玩家路过后突然睁开红眼拔腿狂追！
 */
export class ChaserTree {
  constructor(scene, cfg) {
    this.cfg = {
      x: -4.2,
      z: -48,
      triggerZ: -44,
      speed: 7.4,
      maxChaseDist: 26,
      reason: '谁说树不能长腿追着你跑的？',
      toast: '👀 那棵树好像睁眼了……快跑！！',
      ...cfg,
    };

    this.mesh = createCartoonTree({ height: 5.5, trunkRadius: 0.42, angry: true });
    scene.add(this.mesh);
    this.reset();
  }

  reset() {
    this.active = false;
    this.tired = false;
    this.traveled = 0;
    this.wobble = 0;
    this.mesh.position.set(this.cfg.x, 0, this.cfg.z);
    this.mesh.rotation.set(0, 0, 0);
    if (this.mesh.userData.faceGroup) {
      this.mesh.userData.faceGroup.visible = false;
    }
  }

  update(dt, player, game) {
    if (!this.active && !this.tired) {
      if (game.state === 'playing' && player.pos.z <= this.cfg.triggerZ) {
        this.active = true;
        sfx.alert();
        if (this.mesh.userData.faceGroup) {
          this.mesh.userData.faceGroup.visible = true;
        }
        if (this.cfg.toast) game.showToast(this.cfg.toast);
      }
      return;
    }

    if (!this.active) return;

    const dx = player.pos.x - this.mesh.position.x;
    const dz = player.pos.z - this.mesh.position.z;
    const dist = Math.hypot(dx, dz) || 0.001;

    const step = this.cfg.speed * dt;
    this.mesh.position.x += (dx / dist) * step;
    this.mesh.position.z += (dz / dist) * step;
    this.traveled += step;

    // 奔跑魔性左右摇摆 + 面向玩家
    this.wobble += dt * 16;
    this.mesh.position.y = Math.abs(Math.sin(this.wobble)) * 0.45;
    this.mesh.rotation.y = Math.atan2(dx, dz);
    this.mesh.rotation.z = Math.sin(this.wobble) * 0.16;

    if (dist < 1.02 && player.pos.y < 2.2) {
      game.killPlayer('launch', '被暴走大树撞飞！', this.cfg.reason);
      return;
    }

    if (this.traveled >= this.cfg.maxChaseDist) {
      this.active = false;
      this.tired = true;
      this.mesh.position.y = 0;
      this.mesh.rotation.z = 0.22; // 累歪了
    }
  }
}

/**
 * 3. 树桩弹射陷阱（SpringStump）
 * 看起来像路中间无害的小树桩，一踩上去直接弹飞上天！
 */
export class SpringStump {
  constructor(scene, cfg) {
    this.cfg = {
      x: 0,
      z: -62,
      radius: 1.05,
      reason: '路中间的树桩居然藏着工业级弹簧！',
      ...cfg,
    };

    this.group = new THREE.Group();
    this.group.position.set(this.cfg.x, 0, this.cfg.z);

    this.stump = new THREE.Mesh(
      new THREE.CylinderGeometry(0.85, 1.0, 0.52, 9),
      MAT.trunk
    );
    this.stump.position.y = 0.26;
    this.stump.castShadow = true;
    this.stump.receiveShadow = true;

    // 顶部年轮盖子
    const topCap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.76, 0.76, 0.06, 9),
      MAT.woodPlank
    );
    topCap.position.y = 0.53;
    this.stump.add(topCap);

    // 藏在里面的弹簧
    this.spring = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.32, 0.2, 8),
      MAT.springMetal
    );
    this.spring.position.y = 0.1;
    this.spring.visible = false;

    this.group.add(this.spring, this.stump);
    scene.add(this.group);
    this.reset();
  }

  reset() {
    this.triggered = false;
    this.anim = 0;
    this.stump.position.y = 0.26;
    this.spring.visible = false;
    this.spring.scale.y = 1;
  }

  update(dt, player, game) {
    if (!this.triggered) {
      if (game.state !== 'playing') return;
      const d = Math.hypot(player.pos.x - this.cfg.x, player.pos.z - this.cfg.z);
      if (d < this.cfg.radius && player.pos.y < 0.85) {
        this.triggered = true;
        this.spring.visible = true;
        sfx.spring();
        game.addShake(0.35);
        game.killPlayer('sky', '起飞了！！', this.cfg.reason);
      }
    } else if (this.anim < 1) {
      this.anim = Math.min(1, this.anim + dt * 9);
      this.stump.position.y = 0.26 + this.anim * 2.2;
      this.spring.scale.y = 1 + this.anim * 11;
      this.spring.position.y = this.anim * 1.1;
    }
  }
}

/**
 * 4. 天降正义树（SkyDropTree）
 * 脚下突然出现红圈预警，0.55 秒后整棵树垂直插下来
 */
export class SkyDropTree {
  constructor(scene, cfg) {
    this.cfg = {
      x: 0,
      z: -80,
      triggerZ: -74,
      warnTime: 0.52,
      trackPlayerX: true,
      reason: '走路不看天，大树从天降！',
      toast: null,
      ...cfg,
    };

    this.ring = new THREE.Mesh(new THREE.RingGeometry(0.75, 1.25, 24), MAT.warnRing);
    this.ring.rotation.x = -Math.PI / 2;
    this.ring.position.set(this.cfg.x, 0.06, this.cfg.z);
    scene.add(this.ring);

    this.tree = createCartoonTree({ height: 6.0, trunkRadius: 0.45, angry: true });
    scene.add(this.tree);
    this.reset();
  }

  reset() {
    this.state = 'idle'; // idle -> warn -> drop -> landed
    this.timer = 0;
    this.dropX = this.cfg.x;
    this.dropZ = this.cfg.z;
    this.ring.visible = false;
    this.tree.visible = false;
    this.tree.position.set(this.dropX, 24, this.dropZ);
  }

  update(dt, player, game) {
    if (this.state === 'idle') {
      if (game.state === 'playing' && player.pos.z <= this.cfg.triggerZ) {
        this.state = 'warn';
        this.timer = 0;
        if (this.cfg.trackPlayerX) {
          this.dropX = THREE.MathUtils.clamp(player.pos.x, -3.5, 3.5);
        }
        this.ring.position.set(this.dropX, 0.07, this.dropZ);
        this.ring.visible = true;
        this.tree.position.set(this.dropX, 22, this.dropZ);
        this.tree.visible = true;
        if (this.tree.userData.faceGroup) this.tree.userData.faceGroup.visible = true;
        sfx.alert();
        if (this.cfg.toast) game.showToast(this.cfg.toast);
      }
      return;
    }

    if (this.state === 'warn') {
      this.timer += dt;
      const pulse = 1 + Math.sin(this.timer * 32) * 0.16;
      this.ring.scale.setScalar(pulse);
      if (this.timer >= this.cfg.warnTime) {
        this.state = 'drop';
      }
      return;
    }

    if (this.state === 'drop') {
      this.tree.position.y -= 58 * dt;
      if (this.tree.position.y <= 0) {
        this.tree.position.y = 0;
        this.state = 'landed';
        this.ring.visible = false;
        sfx.thud();
        game.addShake(0.5);
        game.spawnDust(this.dropX, 0.2, this.dropZ, 12);

        const d = Math.hypot(player.pos.x - this.dropX, player.pos.z - this.dropZ);
        if (d < 1.25 && player.pos.y < 2.0) {
          game.killPlayer('flatten', '天降正义树！', this.cfg.reason);
        }
      }
    }
  }
}

/**
 * 5. 滚木保龄球（RollingLog）
 * 横穿小路或迎面滚来的巨木，考验跳跃或闪避
 */
export class RollingLog {
  constructor(scene, cfg) {
    this.cfg = {
      startX: -12,
      startZ: -115,
      vx: 11.5,
      vz: 0,
      triggerZ: -106,
      length: 3.4,
      radius: 0.62,
      loop: false,
      loopResetDist: 26,
      reason: '森林保龄球：一击全中！',
      toast: null,
      ...cfg,
    };

    const geo = new THREE.CylinderGeometry(this.cfg.radius, this.cfg.radius, this.cfg.length, 10);
    this.mesh = new THREE.Mesh(geo, MAT.trunk);
    this.mesh.castShadow = true;

    // 给滚木加点小树枝凸显滚动感
    const twig = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.15, 0.9, 6), MAT.trunkDark);
    twig.position.set(this.cfg.radius * 0.9, 0.4, 0);
    twig.rotation.z = -0.8;
    this.mesh.add(twig);

    // 如果沿 X 滚动，木头轴向沿 Z；如果沿 Z 滚动，木头轴向沿 X
    if (Math.abs(this.cfg.vx) >= Math.abs(this.cfg.vz)) {
      this.mesh.rotation.x = Math.PI / 2;
      this.rollAlong = 'x';
    } else {
      this.mesh.rotation.z = Math.PI / 2;
      this.rollAlong = 'z';
    }

    scene.add(this.mesh);
    this.reset();
  }

  reset() {
    this.active = false;
    this.traveled = 0;
    this.mesh.position.set(this.cfg.startX, this.cfg.radius, this.cfg.startZ);
    this.mesh.visible = false;
  }

  update(dt, player, game) {
    if (!this.active) {
      if (game.state === 'playing' && player.pos.z <= this.cfg.triggerZ) {
        this.active = true;
        this.mesh.visible = true;
        sfx.creak();
        if (this.cfg.toast) game.showToast(this.cfg.toast);
      }
      return;
    }

    const dx = this.cfg.vx * dt;
    const dz = this.cfg.vz * dt;
    this.mesh.position.x += dx;
    this.mesh.position.z += dz;
    this.traveled += Math.hypot(dx, dz);

    if (this.rollAlong === 'x') {
      this.mesh.rotation.y -= (dx / this.cfg.radius);
    } else {
      this.mesh.rotation.x += (dz / this.cfg.radius);
    }

    // 碰撞检测（轴对齐盒子近似）
    const halfLen = this.cfg.length * 0.5;
    const hitX = this.rollAlong === 'z'
      ? Math.abs(player.pos.x - this.mesh.position.x) < halfLen + 0.35
      : Math.abs(player.pos.x - this.mesh.position.x) < this.cfg.radius + 0.38;
    const hitZ = this.rollAlong === 'x'
      ? Math.abs(player.pos.z - this.mesh.position.z) < halfLen + 0.35
      : Math.abs(player.pos.z - this.mesh.position.z) < this.cfg.radius + 0.38;

    if (hitX && hitZ && player.pos.y < this.cfg.radius * 1.75) {
      game.killPlayer('launch', '被滚木碾成保龄球瓶！', this.cfg.reason);
      return;
    }

    if (this.traveled > this.cfg.loopResetDist) {
      if (this.cfg.loop) {
        this.traveled = 0;
        this.mesh.position.set(this.cfg.startX, this.cfg.radius, this.cfg.startZ);
      } else {
        this.mesh.visible = false;
        this.active = false;
      }
    }
  }
}

/**
 * 6. 旋风扫堂腿树（SweeperTree）
 * 贴地 360° 旋转树干，需要跳过去
 */
export class SweeperTree {
  constructor(scene, cfg) {
    this.cfg = {
      x: 0,
      z: -135,
      armLength: 4.5,
      speed: 2.8,
      triggerZ: -124,
      reason: '这棵树练过十年少林扫堂腿！',
      ...cfg,
    };

    this.group = new THREE.Group();
    this.group.position.set(this.cfg.x, 0, this.cfg.z);

    // 中心树桩
    const base = createCartoonTree({ height: 4.5, trunkRadius: 0.42, angry: true });
    if (base.userData.faceGroup) base.userData.faceGroup.visible = true;
    this.group.add(base);

    // 旋转横扫臂
    this.armPivot = new THREE.Group();
    this.armPivot.position.y = 0.55;
    const arm = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.28, this.cfg.armLength, 8),
      MAT.trunkDark
    );
    arm.rotation.z = Math.PI / 2;
    arm.position.x = this.cfg.armLength * 0.5;
    arm.castShadow = true;
    this.armPivot.add(arm);
    this.group.add(this.armPivot);

    scene.add(this.group);
    this.reset();
  }

  reset() {
    this.spinning = false;
    this.angle = 0;
    this.armPivot.rotation.y = 0;
  }

  update(dt, player, game) {
    if (game.state === 'playing' && !this.spinning && player.pos.z <= this.cfg.triggerZ) {
      this.spinning = true;
    }
    if (!this.spinning) return;

    this.angle += this.cfg.speed * dt;
    this.armPivot.rotation.y = this.angle;

    // 计算横扫臂端点
    const ax = this.cfg.x;
    const az = this.cfg.z;
    const bx = ax + Math.cos(-this.angle) * this.cfg.armLength;
    const bz = az + Math.sin(-this.angle) * this.cfg.armLength;

    const d = distToSegment2D(player.pos.x, player.pos.z, ax, az, bx, bz);
    if (d < 0.65 && player.pos.y < 1.0) {
      game.killPlayer('launch', '吃了一记树木扫堂腿！', this.cfg.reason);
    }
  }
}

/**
 * 7. 夹心饼干树（PincherTrees）
 * 路左右两棵大树在玩家经过中间时突然合拢夹人
 */
export class PincherTrees {
  constructor(scene, cfg) {
    this.cfg = {
      z: -152,
      startOffset: 4.6,
      endOffset: 0.72,
      triggerZ: -148.5,
      speed: 14,
      reason: '两棵树合起伙来把你夹成了三明治！',
      toast: null,
      ...cfg,
    };

    this.leftTree = createCartoonTree({ height: 6.4, trunkRadius: 0.48, angry: true });
    this.rightTree = createCartoonTree({ height: 6.4, trunkRadius: 0.48, angry: true });
    scene.add(this.leftTree, this.rightTree);
    this.reset();
  }

  reset() {
    this.state = 'idle'; // idle -> closing -> closed -> opening
    this.offset = this.cfg.startOffset;
    this.timer = 0;
    this.leftTree.position.set(-this.offset, 0, this.cfg.z);
    this.rightTree.position.set(this.offset, 0, this.cfg.z);
    if (this.leftTree.userData.faceGroup) this.leftTree.userData.faceGroup.visible = false;
    if (this.rightTree.userData.faceGroup) this.rightTree.userData.faceGroup.visible = false;
  }

  update(dt, player, game) {
    if (this.state === 'idle') {
      if (game.state === 'playing' && player.pos.z <= this.cfg.triggerZ) {
        this.state = 'closing';
        sfx.alert();
        if (this.leftTree.userData.faceGroup) this.leftTree.userData.faceGroup.visible = true;
        if (this.rightTree.userData.faceGroup) this.rightTree.userData.faceGroup.visible = true;
        if (this.cfg.toast) game.showToast(this.cfg.toast);
      }
      return;
    }

    if (this.state === 'closing') {
      this.offset -= this.cfg.speed * dt;
      if (this.offset <= this.cfg.endOffset) {
        this.offset = this.cfg.endOffset;
        this.state = 'closed';
        this.timer = 0;
        sfx.thud();
        game.addShake(0.4);
      }
    } else if (this.state === 'closed') {
      this.timer += dt;
      if (this.timer > 0.9) {
        this.state = 'opening';
      }
    } else if (this.state === 'opening') {
      this.offset += this.cfg.speed * 0.45 * dt;
      if (this.offset >= this.cfg.startOffset) {
        this.offset = this.cfg.startOffset;
        this.state = 'done';
      }
    }

    this.leftTree.position.x = -this.offset;
    this.rightTree.position.x = this.offset;

    // 碰撞判定
    if (this.state === 'closing' || this.state === 'closed') {
      const dz = Math.abs(player.pos.z - this.cfg.z);
      if (dz < 0.95 && player.pos.y < 3.2) {
        const hitLeft = Math.abs(player.pos.x - (-this.offset)) < 0.92;
        const hitRight = Math.abs(player.pos.x - this.offset) < 0.92;
        if (hitLeft || hitRight || (this.offset < 1.1 && Math.abs(player.pos.x) < 1.0)) {
          game.killPlayer('flatten', '被夹成森林三明治！', this.cfg.reason);
        }
      }
    }
  }
}

/**
 * 8. 坑爹断桥木板（FakeBridgePlank）
 * 踩上去 0.25 秒后抖动并坠入河中
 */
export class FakeBridgePlank {
  constructor(scene, cfg) {
    this.cfg = {
      x: 0,
      z: -95,
      width: 3.6,
      depth: 2.2,
      fallDelay: 0.26,
      instant: false,
      ...cfg,
    };

    this.mesh = new THREE.Mesh(
      new THREE.BoxGeometry(this.cfg.width, 0.26, this.cfg.depth),
      MAT.woodPlank
    );
    this.mesh.receiveShadow = true;
    this.mesh.castShadow = true;
    scene.add(this.mesh);
    this.reset();
  }

  reset() {
    this.state = 'solid'; // solid -> shaking -> fallen
    this.timer = 0;
    this.vy = 0;
    this.mesh.position.set(this.cfg.x, -0.1, this.cfg.z);
    this.mesh.rotation.set(0, 0, 0);
    this.mesh.visible = true;
  }

  isSupporting(px, pz) {
    if (this.state === 'fallen') return false;
    return (
      Math.abs(px - this.cfg.x) <= this.cfg.width * 0.5 + 0.25 &&
      Math.abs(pz - this.cfg.z) <= this.cfg.depth * 0.5 + 0.25
    );
  }

  update(dt, player, game) {
    if (this.state === 'solid') {
      if (game.state !== 'playing') return;
      if (player.pos.y <= 0.15 && this.isSupporting(player.pos.x, player.pos.z)) {
        this.state = 'shaking';
        this.timer = 0;
        sfx.creak();
        if (this.cfg.instant) {
          this.state = 'fallen';
        }
      }
    } else if (this.state === 'shaking') {
      this.timer += dt;
      this.mesh.position.x = this.cfg.x + Math.sin(this.timer * 55) * 0.1;
      if (this.timer >= this.cfg.fallDelay) {
        this.state = 'fallen';
      }
    } else if (this.state === 'fallen') {
      this.vy -= 26 * dt;
      this.mesh.position.y += this.vy * dt;
      this.mesh.rotation.x += 2.2 * dt;
      if (this.mesh.position.y < -12) {
        this.mesh.visible = false;
      }
    }
  }
}

/**
 * 9. 终极整蛊：会逃跑的假家（FakeHouse）
 * 走到附近以为通关了，结果房子长腿狂奔逃走，还嘲讽你！
 */
export class FakeHouse {
  constructor(scene, cfg) {
    this.cfg = {
      z: -176,
      triggerZ: -166,
      ...cfg,
    };

    this.group = createHouseMesh();
    scene.add(this.group);
    this.reset();
  }

  reset() {
    this.state = 'idle'; // idle -> running -> gone
    this.timer = 0;
    this.group.position.set(0, 0, this.cfg.z);
    this.group.rotation.set(0, 0, 0);
    this.group.visible = true;
  }

  update(dt, player, game) {
    if (this.state === 'idle') {
      if (game.state === 'playing' && player.pos.z <= this.cfg.triggerZ) {
        this.state = 'running';
        sfx.spring();
        game.showToast('🏠 房子：不好意思，我也和树是一伙的！拜拜~');
      }
      return;
    }

    if (this.state === 'running') {
      this.timer += dt;
      this.group.position.z -= 20 * dt;
      this.group.position.y = Math.abs(Math.sin(this.timer * 18)) * 1.1;
      this.group.rotation.z = Math.sin(this.timer * 18) * 0.12;
      if (this.timer > 1.8) {
        this.state = 'gone';
        this.group.visible = false;
      }
    }
  }
}

// 构造温馨小木屋（假家和真家共用模型）
export function createHouseMesh() {
  const g = new THREE.Group();

  const wall = new THREE.Mesh(new THREE.BoxGeometry(5.2, 3.6, 4.4), MAT.houseWall);
  wall.position.y = 1.8;
  wall.castShadow = true;
  wall.receiveShadow = true;
  g.add(wall);

  const roof = new THREE.Mesh(new THREE.ConeGeometry(4.3, 2.6, 4), MAT.houseRoof);
  roof.position.y = 4.85;
  roof.rotation.y = Math.PI / 4;
  roof.castShadow = true;
  g.add(roof);

  const door = new THREE.Mesh(new THREE.BoxGeometry(1.2, 2.1, 0.15), MAT.door);
  door.position.set(0, 1.05, 2.22);
  g.add(door);

  const winMat = new THREE.MeshBasicMaterial({ color: 0xffe57f });
  const winL = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.95, 0.15), winMat);
  winL.position.set(-1.55, 2.0, 2.22);
  const winR = winL.clone();
  winR.position.x = 1.55;
  g.add(winL, winR);

  return g;
}
