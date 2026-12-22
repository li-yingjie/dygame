import * as THREE from '../vendor/three.module.js';
import { sfx } from './audio.js';
import { createCharacter, disposeCharacter } from './characters.js';
import { loadDemoAssets, createDemoAvatar } from './demo-avatar.js';
import { CHARACTERS } from './roster.js';
import { CharacterPicker } from './character-picker.js';
import {
  buildLevel,
  FINISH_Z,
  ROAD_HALF_WIDTH,
  RIVER_Z_START,
  RIVER_Z_END,
} from './level.js?v=5';

// 帽子配置（死亡越多解锁越搞笑）
const HATS = [
  { id: 'none', name: '裸奔头顶', note: '感受最纯粹的大自然重击', unlockDeaths: 0 },
  { id: 'straw', name: '野餐草帽', note: '刚野餐完的标准穿搭', unlockDeaths: 0 },
  { id: 'helmet', name: '施工安全帽', note: '提示：并不能防住大树砸脸', unlockDeaths: 3 },
  { id: 'leaf', name: '树叶伪装帽', note: '试图假装自己也是一棵树', unlockDeaths: 6 },
  { id: 'crown', name: '受苦黄金王冠', note: '献给百折不挠的森林勇士', unlockDeaths: 10 },
];

export class TreesHateYouGame {
  constructor() {
    this.container = document.getElementById('game-container');

    // UI 引用
    this.ui = {
      hud: document.getElementById('hud'),
      deathCount: document.getElementById('death-count'),
      timerText: document.getElementById('timer-text'),
      distanceText: document.getElementById('distance-text'),
      progressFill: document.getElementById('progress-fill'),
      progressPlayer: document.getElementById('progress-player'),
      toast: document.getElementById('toast-banner'),
      cpBanner: document.getElementById('cp-banner'),
      startOverlay: document.getElementById('start-overlay'),
      deathOverlay: document.getElementById('death-overlay'),
      deathTitle: document.getElementById('death-title'),
      deathReason: document.getElementById('death-reason'),
      winOverlay: document.getElementById('win-overlay'),
      winDeaths: document.getElementById('win-deaths'),
      winTime: document.getElementById('win-time'),
      winComment: document.getElementById('win-comment'),
      hatModal: document.getElementById('hat-modal'),
      hatList: document.getElementById('hat-list'),
      mobileControls: document.getElementById('mobile-controls'),
      muteBtn: document.getElementById('mute-btn'),
    };

    // 游戏状态
    this.state = 'menu'; // menu | playing | dead | won | paused
    this.deaths = 0;
    this.elapsedTime = 0;
    this.respawnPos = new THREE.Vector3(0, 0, 0);
    this.currentHat = 'none';
    let savedCharacter;
    try { savedCharacter=localStorage.getItem('forest-character'); } catch {}
    this.currentCharacter=CHARACTERS.find(c=>c.id===savedCharacter)||CHARACTERS[0];
    this.shakeTime = 0;
    this.shakeIntensity = 0;
    this.toastTimer = 0;
    this.cpTimer = 0;

    // 输入状态
    this.keys = {};
    this.joyInput = { x: 0, z: 0 };
    this.jumpBuffer = 0;

    // 玩家物理状态
    this.player = {
      pos: new THREE.Vector3(0, 0, 0),
      vel: new THREE.Vector3(0, 0, 0),
      onGround: true,
      coyoteTime: 0,
      facing: Math.PI,
      walkPhase: 0,
      deathMode: null,
      deathVel: new THREE.Vector3(),
      deathSpin: new THREE.Vector3(),
    };

    this.particles = [];
    this.particleGeometry = new THREE.BoxGeometry(.26, .26, .26);
    this.particleMaterials = new Map();
    this.activeTraps = [];

    this.initThree();
    this.buildPlayerMesh();
    this.level = buildLevel(this.scene);
    this.activeTraps = this.level.traps;
    this.picker=new CharacterPicker(person=>{
      this.currentCharacter=person;this.buildPlayerMesh();
      try {localStorage.setItem('forest-character',person.id);}catch{}
      this.updateCharacterLabel();
    },()=>{this.state=this.pickerReturnState;this.clearInput();});
    this.updateCharacterLabel();
    this.bindEvents();
    this.renderHatList();

    this.clock = new THREE.Clock();
    this.animate();
  }

  initThree() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xcbdcc2);
    this.scene.fog = new THREE.Fog(0xcbdcc2, 36, 95);

    this.camera = new THREE.PerspectiveCamera(
      48,
      window.innerWidth / window.innerHeight,
      0.1,
      160
    );
    this.camera.position.set(0, 8.5, 11.5);

    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.container.appendChild(this.renderer.domElement);

    // 灯光：明快的卡通阳光氛围（与残酷整蛊形成反差）
    const hemiLight = new THREE.HemisphereLight(0xffffff, 0x82966a, 1.5);
    this.scene.add(hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff1cf, 2.5);
    this.sunLight.position.set(16, 28, 14);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.normalBias = 0.04;
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 90;
    const d = 26;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);
  }

  buildPlayerMesh(config = this.currentCharacter) {
    if(this.playerMesh) {
      this.scene.remove(this.playerMesh);
      disposeCharacter(this.playerMesh);
    }
    const root = createDemoAvatar(config) || createCharacter(config);
    Object.assign(this,root.userData);
    this.playerMesh=root;
    root.position.copy(this.player.pos);
    root.rotation.y=this.player.facing;
    this.scene.add(root);
    this.equipHat(this.currentHat);
  }

  equipHat(hatId) {
    this.currentHat = hatId;
    disposeCharacter(this.hatMount);
    this.hatMount.clear();

    if (hatId === 'straw') {
      const mat = new THREE.MeshStandardMaterial({ color: 0xf4d03f, roughness: 0.85 });
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.58, 0.08, 12), mat);
      const top = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.24, 12), mat);
      top.position.y = 0.14;
      const band = new THREE.Mesh(
        new THREE.CylinderGeometry(0.35, 0.35, 0.07, 12),
        new THREE.MeshBasicMaterial({ color: 0xe74c3c })
      );
      band.position.y = 0.06;
      this.hatMount.add(brim, top, band);
    } else if (hatId === 'helmet') {
      const mat = new THREE.MeshStandardMaterial({ color: 0xffc300, roughness: 0.4 });
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.34, 12, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat);
      const visor = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.06, 0.25), mat);
      visor.position.set(0, 0.02, 0.24);
      this.hatMount.add(dome, visor);
    } else if (hatId === 'leaf') {
      const leafMat = new THREE.MeshStandardMaterial({ color: 0x2ecc71, roughness: 0.8 });
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.65, 6), leafMat);
      cone.position.y = 0.28;
      this.hatMount.add(cone);
    } else if (hatId === 'crown') {
      const gold = new THREE.MeshStandardMaterial({ color: 0xffd700, metalness: 0.55, roughness: 0.25 });
      const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.28, 0.24, 8), gold);
      ring.position.y = 0.12;
      this.hatMount.add(ring);
    }
  }

  renderHatList() {
    this.ui.hatList.innerHTML = '';
    HATS.forEach((hat) => {
      const unlocked = this.deaths >= hat.unlockDeaths;
      const item = document.createElement('button');
      item.type = 'button';
      item.disabled = !unlocked;
      item.className = `hat-item ${this.currentHat === hat.id ? 'active' : ''} ${unlocked ? '' : 'locked'}`;
      item.innerHTML = `
        <div>
          <div class="hat-name">${hat.name}</div>
          <div class="hat-note">${hat.note}</div>
        </div>
        <span class="hat-tag">${
          this.currentHat === hat.id
            ? '已佩戴'
            : unlocked
            ? '佩戴'
            : `死 ${hat.unlockDeaths} 次解锁`
        }</span>
      `;
      if (unlocked) {
        item.addEventListener('click', () => {
          this.equipHat(hat.id);
          this.renderHatList();
          sfx.checkpoint();
        });
      }
      this.ui.hatList.appendChild(item);
    });
  }

  bindEvents() {
    window.addEventListener('resize', () => {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
    });

    window.addEventListener('keydown', (e) => {
      const code = e.code;
      if (this.picker.opened) {
        if(code==='Escape'){e.preventDefault();this.picker.close();}
        return;
      }
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(code)) e.preventDefault();
      if (e.repeat && ['Space', 'KeyR', 'Escape'].includes(code)) return;
      this.keys[code] = true;
      if (code === 'Escape') {
        if (!this.ui.hatModal.classList.contains('hidden')) {
          document.getElementById('close-hat-btn').click();
        } else this.togglePause();
      }

      if (code === 'Space') {
        e.preventDefault();
        if (this.state === 'dead') {
          this.respawn();
        } else if (this.state === 'playing') {
          this.jumpBuffer = 0.12;
        }
      }
      if (code === 'KeyR' && (this.state === 'playing' || this.state === 'dead')) {
        this.respawn();
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys[e.code] = false;
    });

    document.getElementById('choose-character-btn').addEventListener('click',()=>this.openCharacterPicker());
    document.getElementById('change-character-btn').addEventListener('click',()=>this.openCharacterPicker());
    document.getElementById('start-btn').addEventListener('click', () => {
      sfx.ensureContext();
      this.startGame();
    });

    document.getElementById('respawn-btn').addEventListener('click', () => this.respawn());
    document.getElementById('restart-cp-btn').addEventListener('click', () => this.respawn());
    document.getElementById('play-again-btn').addEventListener('click', () => this.fullReset());

    document.getElementById('hat-btn').addEventListener('click', () => {
      if (this.state !== 'playing') return;
      this.clearInput(); this.state = 'paused';
      this.renderHatList();
      this.ui.hatModal.classList.remove('hidden');
    });

    document.getElementById('close-hat-btn').addEventListener('click', () => {
      this.ui.hatModal.classList.add('hidden');
      if (this.state === 'paused') this.state = 'playing';
    });

    this.ui.muteBtn.addEventListener('click', () => {
      const muted = sfx.toggleMute();
      this.ui.muteBtn.textContent = muted ? '🔇' : '🔊';
    });

    document.getElementById('pause-btn').addEventListener('click', () => this.togglePause());
    document.getElementById('resume-btn').addEventListener('click', () => this.togglePause());
    window.addEventListener('blur', () => {
      this.clearInput();
      if (this.state === 'playing') this.togglePause();
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) { this.clearInput(); if (this.state === 'playing') this.togglePause(); }
    });

    // 移动端触控摇杆 + 跳跃按钮
    this.initMobileControls();
  }

  initMobileControls() {
    const isTouch = window.matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0;
    if (isTouch) {
      this.ui.mobileControls.classList.remove('hidden');
    }

    const zone = document.getElementById('joystick-zone');
    const knob = document.getElementById('joystick-knob');
    const jumpBtn = document.getElementById('mobile-jump-btn');
    let touchId = null;

    const updateStick = (clientX, clientY) => {
      const rect = zone.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const maxR = rect.width * 0.36;
      let dx = clientX - cx;
      let dy = clientY - cy;
      const len = Math.hypot(dx, dy);
      if (len > maxR) {
        dx = (dx / len) * maxR;
        dy = (dy / len) * maxR;
      }
      knob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
      this.joyInput.x = dx / maxR;
      this.joyInput.z = dy / maxR;
    };

    zone.addEventListener('touchstart', (e) => {
      e.preventDefault();
      const t = e.changedTouches[0];
      touchId = t.identifier;
      updateStick(t.clientX, t.clientY);
    });
    zone.addEventListener('touchmove', (e) => {
      e.preventDefault();
      for (const t of e.changedTouches) {
        if (t.identifier === touchId) updateStick(t.clientX, t.clientY);
      }
    });
    const resetStick = () => {
      touchId = null;
      this.joyInput.x = 0;
      this.joyInput.z = 0;
      knob.style.transform = 'translate(-50%, -50%)';
    };
    zone.addEventListener('touchend', resetStick);
    zone.addEventListener('touchcancel', resetStick);

    jumpBtn.addEventListener('touchstart', (e) => {
      e.preventDefault();
      if (this.state === 'dead') {
        this.respawn();
      } else if (this.state === 'playing') {
        this.jumpBuffer = 0.14;
      }
    });
  }

  updateCharacterLabel() {
    document.getElementById('choose-character-btn').textContent=`选择旅伴 · ${this.currentCharacter.name}  →`;
    document.getElementById('change-character-btn').textContent=this.currentCharacter.name;
  }

  openCharacterPicker() {
    if(!['menu','playing'].includes(this.state))return;
    this.pickerReturnState=this.state;this.state='paused';this.clearInput();this.picker.open(this.currentCharacter);
  }

  clearInput() {
    this.keys = {}; this.joyInput.x = 0; this.joyInput.z = 0; this.jumpBuffer = 0;
    document.getElementById('joystick-knob').style.transform = 'translate(-50%, -50%)';
  }

  togglePause() {
    const overlay = document.getElementById('pause-overlay');
    if (this.state === 'playing') { this.state = 'paused'; overlay.classList.remove('hidden'); }
    else if (this.state === 'paused' && !overlay.classList.contains('hidden')) {
      this.state = 'playing'; overlay.classList.add('hidden');
    }
    this.clearInput();
  }

  startGame() {
    this.ui.startOverlay.classList.add('hidden');
    this.ui.hud.classList.remove('hidden');
    this.state = 'playing';
    this.showToast('🧺 野餐结束！沿着小路走回家吧~');
  }

  fullReset() {
    this.deaths = 0;
    this.equipHat('none');
    this.elapsedTime = 0;
    this.respawnPos.set(0, 0, 0);
    this.ui.deathCount.textContent = '0';
    this.ui.winOverlay.classList.add('hidden');
    this.level.checkpoints.forEach((cp) => {
      cp.reached = false;
      cp.flagMat.color.setHex(0xff9f1a);
    });
    this.respawn();
  }

  respawn() {
    if (this.state !== 'playing' && this.state !== 'dead' && this.state !== 'won') return;
    this.clearInput();
    this.ui.toast.classList.add('hidden');
    this.ui.cpBanner.classList.add('hidden');
    this.state = 'playing';
    this.ui.deathOverlay.classList.add('hidden');

    this.player.pos.copy(this.respawnPos);
    this.player.vel.set(0, 0, 0);
    this.player.onGround = true;
    this.player.coyoteTime = 0;
    this.player.deathMode = null;
    this.player.facing = Math.PI;
    this.player.deathSpin.set(0, 0, 0);
    this.shakeTime = 0;

    this.playerMesh.scale.set(1, 1, 1);
    this.playerMesh.rotation.set(0, Math.PI, 0);
    this.playerMesh.position.copy(this.player.pos);

    // 重置所有整蛊机关，确保每次复活体验完整一致
    this.level.traps.forEach((t) => t.reset());
    // Completed sections cannot restart their chasers or overwrite current hints.
    this.activeTraps = this.level.traps.filter(t => (t.cfg.z ?? t.cfg.startZ) <= this.respawnPos.z);
    this.camera.position.set(this.player.pos.x * .55, 12, this.player.pos.z + 12);
    this.updateHUD();
  }

  killPlayer(mode, title, reason) {
    if (this.state !== 'playing') return;
    this.state = 'dead';
    this.deaths += 1;
    this.ui.deathCount.textContent = String(this.deaths);

    this.deathCameraPos = this.player.pos.clone();
    this.player.deathSpin.set(0, 0, 0);
    this.player.deathMode = mode;
    if (mode === 'flatten') {
      sfx.squash();
      this.playerMesh.scale.set(1.75, 0.14, 1.75);
      this.addShake(0.45);
    } else if (mode === 'sky') {
      this.player.deathVel.set((Math.random() - 0.5) * 6, 26, (Math.random() - 0.5) * 6);
      this.player.deathSpin.set(8, 12, 9);
    } else if (mode === 'launch') {
      sfx.squash();
      this.player.deathVel.set((Math.random() - 0.5) * 14, 13, 10);
      this.player.deathSpin.set(10, 7, 11);
      this.addShake(0.4);
    } else if (mode === 'water') {
      sfx.splash();
      this.player.deathVel.set(0, -3, 0);
      this.spawnDust(this.player.pos.x, -1.2, this.player.pos.z, 12, 0x8be9fd);
    }

    // 检查是否解锁了新帽子
    const newlyUnlocked = HATS.find((h) => h.unlockDeaths === this.deaths && h.unlockDeaths > 0);
    if (newlyUnlocked) {
      this.showToast(`🎩 死亡 ${this.deaths} 次！解锁新帽子：${newlyUnlocked.name}`);
    }

    this.ui.deathTitle.textContent = title;
    this.ui.deathReason.textContent = reason;
    this.ui.deathOverlay.classList.remove('hidden');
  }

  winGame() {
    if (this.state !== 'playing') return;
    this.state = 'won';
    sfx.win();
    this.ui.winDeaths.textContent = String(this.deaths);
    this.ui.winTime.textContent = this.formatTime(this.elapsedTime);

    let comment = '整片森林的树气得叶子都掉光了！';
    if (this.deaths === 0) comment = '零死亡通关？！你难道就是传说中的伐木之神？';
    else if (this.deaths <= 5) comment = '身手矫健！这些树根本奈何不了你！';
    else if (this.deaths >= 15) comment = '虽然被树拍扁了无数次，但你硬是靠毅力走回了家！';

    this.ui.winComment.textContent = comment;
    this.ui.winOverlay.classList.remove('hidden');
  }

  showToast(text, duration = 2.8) {
    this.ui.toast.textContent = text;
    this.ui.toast.classList.remove('hidden');
    this.toastTimer = duration;
  }

  showCheckpointBanner(text) {
    this.ui.cpBanner.textContent = `🚩 ${text}`;
    this.ui.cpBanner.classList.remove('hidden');
    this.cpTimer = 2.4;
  }

  addShake(intensity) {
    this.shakeTime = 0.28;
    this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
  }

  spawnDust(x, y, z, count = 8, colorHex = 0xdcc7a1) {
    if (!this.particleMaterials.has(colorHex)) this.particleMaterials.set(colorHex, new THREE.MeshBasicMaterial({ color: colorHex }));
    const mat = this.particleMaterials.get(colorHex);
    const geo = this.particleGeometry;
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      this.scene.add(m);
      this.particles.push({
        mesh: m,
        vel: new THREE.Vector3(
          (Math.random() - 0.5) * 7,
          2 + Math.random() * 5,
          (Math.random() - 0.5) * 7
        ),
        life: 0.5 + Math.random() * 0.35,
      });
    }
  }

  formatTime(sec) {
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  hasGroundSupport(x, z) {
    // 河流区域检查断桥木板支撑
    if (z <= RIVER_Z_START && z >= RIVER_Z_END) {
      return this.level.bridgePlanks.some((p) => p.isSupporting(x, z));
    }
    return true;
  }

  updatePlayer(dt) {
    const p = this.player;

    // 计算输入方向
    let moveX = this.joyInput.x;
    let moveZ = this.joyInput.z;
    if (this.keys['KeyA'] || this.keys['ArrowLeft']) moveX -= 1;
    if (this.keys['KeyD'] || this.keys['ArrowRight']) moveX += 1;
    if (this.keys['KeyW'] || this.keys['ArrowUp']) moveZ -= 1;
    if (this.keys['KeyS'] || this.keys['ArrowDown']) moveZ += 1;

    const len = Math.hypot(moveX, moveZ);
    if (len > 1) {
      moveX /= len;
      moveZ /= len;
    }

    const speed = 8.4;
    p.pos.x += moveX * speed * dt;
    p.pos.z += moveZ * speed * dt;

    // 限制在栅栏道路宽度内
    p.pos.x = THREE.MathUtils.clamp(p.pos.x, -ROAD_HALF_WIDTH + 0.3, ROAD_HALF_WIDTH - 0.3);
    p.pos.z = THREE.MathUtils.clamp(p.pos.z, FINISH_Z - 1, 6);

    // 跳跃缓冲与土狼时间
    if (p.onGround) {
      p.coyoteTime = 0.1;
    } else {
      p.coyoteTime = Math.max(0, p.coyoteTime - dt);
    }

    if (this.jumpBuffer > 0) {
      this.jumpBuffer -= dt;
      if (p.coyoteTime > 0) {
        p.vel.y = 11.4;
        p.onGround = false;
        p.coyoteTime = 0;
        this.jumpBuffer = 0;
        sfx.jump();
        this.spawnDust(p.pos.x, 0.1, p.pos.z, 5);
      }
    }

    // 重力与地面支撑
    p.vel.y += -29 * dt;
    p.pos.y += p.vel.y * dt;

    const supported = this.hasGroundSupport(p.pos.x, p.pos.z);
    if (supported && p.pos.y <= 0 && p.vel.y <= 0) {
      p.pos.y = 0;
      p.vel.y = 0;
      p.onGround = true;
    } else if (!supported && p.pos.y <= 0) {
      p.onGround = false;
    }

    // 落水判定
    if (p.pos.y < -1.3) {
      this.killPlayer('water', '扑通！掉进河里了！', '木板会塌的，助跑一口气跳过去！');
      return;
    }

    // 角色朝向与走路摆臂动画
    if (len > 0.1) {
      const targetAngle = Math.atan2(moveX, moveZ);
      let diff = targetAngle - p.facing;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      p.facing += diff * Math.min(1, dt * 14);

      p.walkPhase += dt * 14;
      const swing = p.onGround ? Math.sin(p.walkPhase) * 0.65 : 0.35;
      this.legL.rotation.x = swing;
      this.legR.rotation.x = -swing;
      this.armL.rotation.x = -swing * 0.85;
      this.armR.rotation.x = swing * 0.85;
    } else {
      this.legL.rotation.x *= 0.8;
      this.legR.rotation.x *= 0.8;
      this.armL.rotation.x *= 0.8;
      this.armR.rotation.x *= 0.8;
    }

    this.playerMesh.position.copy(p.pos);
    this.playerMesh.rotation.y = p.facing;

    // 检查点激活
    for (const cp of this.level.checkpoints) {
      if (!cp.reached && p.pos.z <= cp.z) {
        cp.reached = true;
        cp.flagMat.color.setHex(0x2ecc71);
        this.respawnPos.set(0, 0, cp.z);
        sfx.checkpoint();
        this.showCheckpointBanner(cp.label);
      }
    }

    // 胜利终点判定
    if (p.pos.z <= FINISH_Z + 1.8 && Math.abs(p.pos.x) < 2.6) {
      this.winGame();
    }
  }

  updateDeathAnimation(dt) {
    const p = this.player;
    if (p.deathMode === 'sky' || p.deathMode === 'launch' || p.deathMode === 'water') {
      p.deathVel.y -= 26 * dt;
      p.pos.addScaledVector(p.deathVel, dt);
      this.playerMesh.position.copy(p.pos);
      this.playerMesh.rotation.x += p.deathSpin.x * dt;
      this.playerMesh.rotation.y += p.deathSpin.y * dt;
      this.playerMesh.rotation.z += p.deathSpin.z * dt;
    }
  }

  updateParticles(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life -= dt;
      if (pt.life <= 0) {
        this.scene.remove(pt.mesh);
        this.particles.splice(i, 1);
      } else {
        pt.vel.y -= 18 * dt;
        pt.mesh.position.addScaledVector(pt.vel, dt);
        pt.mesh.scale.setScalar(pt.life * 1.4);
      }
    }
  }

  updateHUD() {
    const z = this.player.pos.z;
    document.getElementById('chapter-name').textContent = z > -68 ? '01 / 不太友善的森林' : z > -120 ? '02 / 百年保修的桥' : z > -162 ? '03 / 树木健身俱乐部' : '04 / 家，真的就在前方';
    document.getElementById('checkpoint-text').textContent = `营地 ${this.level.checkpoints.filter(cp => cp.reached).length} / ${this.level.checkpoints.length}`;
    const distLeft = Math.max(0, Math.round(this.player.pos.z - FINISH_Z));
    const progress = THREE.MathUtils.clamp((0 - this.player.pos.z) / (0 - FINISH_Z), 0, 1);
    const pct = `${(progress * 100).toFixed(1)}%`;
    this.ui.distanceText.textContent = `距离回家 ${distLeft}m`;
    this.ui.progressFill.style.width = pct;
    this.ui.progressPlayer.style.left = pct;
    this.ui.timerText.textContent = this.formatTime(this.elapsedTime);
  }

  updateCamera(dt) {
    const p = this.state === 'dead' ? this.deathCameraPos : this.player.pos;
    const targetCamX = p.x * 0.55;
    const targetCamY = 12;
    const targetCamZ = p.z + 12;

    this.camera.position.x += (targetCamX - this.camera.position.x) * Math.min(1, dt * 6);
    this.camera.position.y += (targetCamY - this.camera.position.y) * Math.min(1, dt * 6);
    this.camera.position.z += (targetCamZ - this.camera.position.z) * Math.min(1, dt * 7);

    // 震屏效果
    if (this.shakeTime > 0) {
      this.shakeTime -= dt;
      this.camera.position.x += (Math.random() - 0.5) * this.shakeIntensity;
      this.camera.position.y += (Math.random() - 0.5) * this.shakeIntensity;
    } else {
      this.shakeIntensity = 0;
    }

    this.camera.lookAt(p.x * 0.35, 0.8, p.z - 4.5);

    // 让太阳阴影跟随玩家移动，保证全程高清阴影
    this.sunLight.position.set(p.x + 14, 26, p.z + 12);
    this.sunLight.target.position.set(p.x, 0, p.z - 8);
  }

  animate() {
    requestAnimationFrame(() => this.animate());
    const dt = Math.min(this.clock.getDelta(), 0.05);

    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) this.ui.toast.classList.add('hidden');
    }
    if (this.cpTimer > 0) {
      this.cpTimer -= dt;
      if (this.cpTimer <= 0) this.ui.cpBanner.classList.add('hidden');
    }

    if (this.state === 'playing') {
      this.elapsedTime += dt;
      this.updatePlayer(dt);
      for (const trap of this.activeTraps) {
        trap.update(dt, this.player, this);
        if (this.state !== 'playing') break;
      }
      this.updateHUD();
    } else if (this.state === 'dead') {
      this.updateDeathAnimation(dt);
      // 死亡时也让已经触发的倒树/滚木把动画播完，更有喜剧感
      for (const trap of this.activeTraps) {
        trap.update(dt, this.player, this);
      }
    }

    // 终点光环呼吸闪烁
    if (this.level.winRing) {
      const s = 1 + Math.sin(performance.now() * 0.005) * 0.1;
      this.level.winRing.scale.setScalar(s);
    }

    this.picker.update(dt);
    this.updateParticles(dt);
    this.updateCamera(dt);
    this.renderer.render(this.scene, this.camera);
  }
}

window.addEventListener('DOMContentLoaded', async () => {
  const start=document.getElementById('start-btn');start.disabled=true;start.textContent='正在准备旅伴…';
  try { await loadDemoAssets(); }
  catch(error) {console.error(error);document.getElementById('asset-status').textContent='精细模型加载失败，已启用基础角色。刷新可重试。';}
  new TreesHateYouGame();
  document.getElementById('choose-character-btn').disabled=false;
  start.disabled=false;start.innerHTML='走吧，回家 <span>↗</span>';
});
