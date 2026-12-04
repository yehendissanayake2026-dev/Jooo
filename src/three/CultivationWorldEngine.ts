import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  ZONE_LABELS,
  createInitialMonsters,
  createInitialNpcs,
  createInitialResourceNodes,
} from '@/src/data/worldData';
import {
  NearbyPrompt,
  WorldHudSnapshot,
  WorldMonsterState,
  WorldNpcState,
  WorldResourceNode,
} from '@/src/types/world';
import {
  CultivatorRig,
  createBridgeModel,
  createCultivatorModel,
  createJadePillarModel,
  createMonsterModel,
  createPagodaModel,
  createResourceNodeModel,
  createRuinsSwordModel,
  createWorldFoliageAndRocks,
} from '@/src/three/models';
import { WORLD_RADIUS, createTerrainMesh, getRiverCenterX, getZoneAt, groundHeightAt } from '@/src/three/terrain';
import { soundEngine } from '@/src/utils/sound';

// Pre-allocated math helpers (zero GC inside animation loop)
const _moveDir = new THREE.Vector3();
const _camForward = new THREE.Vector3();
const _camRight = new THREE.Vector3();
const _desiredCamPos = new THREE.Vector3();
const _lookTarget = new THREE.Vector3();

export interface EngineCallbacks {
  getStats: () => {
    moveSpeed: number;
    attack: number;
    defense: number;
    hp: number;
    maxHp: number;
    spirit: number;
    maxSpirit: number;
    beadCharge: number;
    sectBounty: number;
  };
  onHudTick: (snapshot: WorldHudSnapshot) => void;
  onPlayerDamaged: (amount: number, sourceName: string) => void;
  onSpendResource: (spiritCost: number, beadCost: number) => boolean;
  onMeditationTick: (dt: number) => void;
  onMonsterKilled: (monster: WorldMonsterState) => void;
  onNpcRobbedOrDefeated: (npc: WorldNpcState) => void;
  onResourceGathered: (node: WorldResourceNode) => void;
  onInteractNpc: (npc: WorldNpcState) => void;
  onSystemMessage: (msg: string) => void;
}

interface ProjectileVfx {
  mesh: THREE.Mesh;
  vx: number;
  vz: number;
  life: number;
  damage: number;
  hitIds: Set<string>;
}

interface ShockwaveVfx {
  mesh: THREE.Mesh;
  life: number;
  maxLife: number;
}

export class CultivationWorldEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private clock = new THREE.Clock();
  private isSoftwareGl: boolean;
  private frameId = 0;
  private disposed = false;

  // Player state
  private playerRig: CultivatorRig;
  private playerX = -8;
  private playerZ = 4;
  private playerY = 0;
  private velocityY = 0;
  private playerYaw = 0;
  private isGrounded = true;
  private isMeditating = false;
  private slashAnimTimer = 0;
  private artCooldowns: [number, number, number] = [0, 0, 0];

  // Camera orbit state
  private camYaw = 0.55;
  private camPitch = 0.48;
  private camDist = 15;
  private activeCameraPointerId: number | null = null;
  private lastPointerX = 0;
  private lastPointerY = 0;

  // Input state
  private keys = new Set<string>();
  private virtualMoveX = 0;
  private virtualMoveZ = 0;
  private virtualSprint = false;

  // Entities
  private monsters: WorldMonsterState[] = createInitialMonsters();
  private monsterMeshes = new Map<string, THREE.Group>();
  private monsterAttackCooldowns = new Map<string, number>();

  private npcs: WorldNpcState[] = createInitialNpcs();
  private npcRigs = new Map<string, CultivatorRig>();
  private npcAttackCooldowns = new Map<string, number>();

  private resources: WorldResourceNode[] = createInitialResourceNodes();
  private resourceMeshes = new Map<string, THREE.Group>();

  private projectiles: ProjectileVfx[] = [];
  private shockwaves: ShockwaveVfx[] = [];
  private hudSyncTimer = 0;

  constructor(container: HTMLElement, callbacks: EngineCallbacks) {
    this.container = container;
    this.callbacks = callbacks;

    this.isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.style.touchAction = 'none';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x101722);
    this.scene.fog = new THREE.FogExp2(0x101722, 0.0085);

    this.camera = new THREE.PerspectiveCamera(
      56,
      (container.clientWidth || window.innerWidth) / (container.clientHeight || window.innerHeight),
      0.2,
      360
    );

    // Studio environment reflection
    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    this.setupLighting();
    this.buildWorldEnvironment();

    // Player character
    this.playerRig = createCultivatorModel({
      robeColor: 0x1c2533,
      accentColor: 0x2eb88a,
      isPlayer: true,
    });
    this.playerY = groundHeightAt(this.playerX, this.playerZ);
    this.playerRig.group.position.set(this.playerX, this.playerY, this.playerZ);
    this.scene.add(this.playerRig.group);

    this.spawnWorldEntities();
    this.attachListeners();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.clock.start();
    this.tick();
  }

  private setupLighting() {
    const hemi = new THREE.HemisphereLight(0x88b4d8, 0x283226, 0.72);
    this.scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xffe1b8, 1.45);
    keyLight.position.set(55, 78, 35);
    keyLight.castShadow = !this.isSoftwareGl;
    keyLight.shadow.mapSize.width = 2048;
    keyLight.shadow.mapSize.height = 2048;
    keyLight.shadow.camera.near = 5;
    keyLight.shadow.camera.far = 210;
    const d = 95;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    this.scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x52c4a6, 0.45);
    rimLight.position.set(-60, 42, -55);
    this.scene.add(rimLight);
  }

  private buildWorldEnvironment() {
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    const terrain = createTerrainMesh(maxAniso);
    this.scene.add(terrain);

    // Spirit River ribbon along x = getRiverCenterX(z)
    const riverGeo = new THREE.PlaneGeometry(14, 190, 8, 48);
    riverGeo.rotateX(-Math.PI / 2);
    const rPos = riverGeo.attributes.position;
    for (let i = 0; i < rPos.count; i++) {
      const z = rPos.getZ(i);
      rPos.setX(i, rPos.getX(i) + getRiverCenterX(z));
    }
    riverGeo.computeVertexNormals();
    const riverMat = new THREE.MeshStandardMaterial({
      color: 0x195e63,
      emissive: 0x0b2e33,
      roughness: 0.14,
      metalness: 0.25,
      transparent: true,
      opacity: 0.86,
    });
    const riverMesh = new THREE.Mesh(riverGeo, riverMat);
    riverMesh.position.y = -1.08;
    this.scene.add(riverMesh);

    // Bridge across river at z = 0
    const bridge = createBridgeModel();
    bridge.position.set(getRiverCenterX(0), -0.45, 0);
    this.scene.add(bridge);

    // Hengyue Sect Landmarks (-48, -38)
    const pagoda = createPagodaModel(maxAniso);
    pagoda.position.set(-54, groundHeightAt(-54, -46), -46);
    this.scene.add(pagoda);

    const jadePillar = createJadePillarModel();
    jadePillar.position.set(-38, groundHeightAt(-38, -30), -30);
    this.scene.add(jadePillar);

    // Falling Star Ruins Colossal Stone Swords (-56, 58)
    const swordCoords: [number, number, number, number][] = [
      [-60, 56, 1.25, 0.35],
      [-46, 68, 0.95, -0.42],
      [-70, 62, 1.1, 0.28],
    ];
    swordCoords.forEach(([sx, sz, scale, tilt]) => {
      const sword = createRuinsSwordModel(scale);
      sword.position.set(sx, groundHeightAt(sx, sz) - 1.2, sz);
      sword.rotation.set(tilt, sx * 0.2, tilt * 0.6);
      this.scene.add(sword);
    });

    createWorldFoliageAndRocks(this.scene);
  }

  private spawnWorldEntities() {
    this.monsters.forEach((m) => {
      const mesh = createMonsterModel(m.kind);
      mesh.position.set(m.x, groundHeightAt(m.x, m.z), m.z);
      this.scene.add(mesh);
      this.monsterMeshes.set(m.uid, mesh);
    });

    this.npcs.forEach((npc) => {
      const isSect = npc.role.startsWith('sect');
      const isRogue = npc.role.startsWith('rogue');
      const rig = createCultivatorModel({
        robeColor: isSect ? 0x2a3b4f : isRogue ? 0x3b1f24 : 0x423a2c,
        accentColor: isSect ? 0xd4a853 : isRogue ? 0xc94a4a : 0x2eb88a,
        role: npc.role,
      });
      rig.group.position.set(npc.x, groundHeightAt(npc.x, npc.z), npc.z);
      this.scene.add(rig.group);
      this.npcRigs.set(npc.id, rig);
    });

    this.resources.forEach((res) => {
      const mesh = createResourceNodeModel(res.kind);
      mesh.position.set(res.x, groundHeightAt(res.x, res.z), res.z);
      this.scene.add(mesh);
      this.resourceMeshes.set(res.uid, mesh);
    });
  }

  private onKeyDown = (e: KeyboardEvent) => {
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
    const key = e.key.toLowerCase();
    this.keys.add(key);

    if (key === ' ') {
      if (this.isGrounded && !this.isMeditating) {
        this.velocityY = 9.8;
        this.isGrounded = false;
        soundEngine.playChime(392, 0.12);
      }
    } else if (key === '1' || key === 'j') {
      this.triggerArt(0);
    } else if (key === '2' || key === 'k') {
      this.triggerArt(1);
    } else if (key === '3' || key === 'l') {
      this.triggerArt(2);
    } else if (key === 'f') {
      this.triggerInteract();
    } else if (key === 'm') {
      this.toggleMeditation();
    }
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.key.toLowerCase());
  };

  private onPointerDown = (e: PointerEvent) => {
    if (this.activeCameraPointerId !== null) return;
    this.activeCameraPointerId = e.pointerId;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
  };

  private onPointerMove = (e: PointerEvent) => {
    if (this.activeCameraPointerId !== e.pointerId) return;
    const dx = e.clientX - this.lastPointerX;
    const dy = e.clientY - this.lastPointerY;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
    this.camYaw -= dx * 0.0065;
    this.camPitch = THREE.MathUtils.clamp(this.camPitch + dy * 0.005, 0.16, 1.15);
  };

  private onPointerUp = (e: PointerEvent) => {
    if (this.activeCameraPointerId === e.pointerId) {
      this.activeCameraPointerId = null;
    }
  };

  private onWheel = (e: WheelEvent) => {
    this.camDist = THREE.MathUtils.clamp(this.camDist + e.deltaY * 0.012, 7, 26);
  };

  private onResize = () => {
    if (this.disposed) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private attachListeners() {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('pointerup', this.onPointerUp);
    window.addEventListener('pointercancel', this.onPointerUp);
    window.addEventListener('resize', this.onResize);
    this.renderer.domElement.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    this.renderer.domElement.addEventListener('wheel', this.onWheel, { passive: true });
  }

  public setVirtualMove(x: number, z: number, sprint = false) {
    this.virtualMoveX = THREE.MathUtils.clamp(x, -1, 1);
    this.virtualMoveZ = THREE.MathUtils.clamp(z, -1, 1);
    this.virtualSprint = sprint;
  }

  public triggerJump() {
    if (this.isGrounded && !this.isMeditating) {
      this.velocityY = 9.8;
      this.isGrounded = false;
      soundEngine.playChime(392, 0.12);
    }
  }

  public toggleMeditation() {
    this.isMeditating = !this.isMeditating;
    soundEngine.playChime(this.isMeditating ? 528 : 440, 0.25);
    this.callbacks.onSystemMessage(
      this.isMeditating
        ? 'Entered lotus meditation. Heaven-Defying Bead is drawing ambient Spirit Qi.'
        : 'Ended meditation.'
    );
  }

  public setNpcHostile(npcId: string, hostile: boolean) {
    const npc = this.npcs.find((n) => n.id === npcId);
    if (npc) {
      npc.hostile = hostile;
      if (hostile) {
        this.isMeditating = false;
        soundEngine.playThunder();
      }
    }
  }

  public teleportTo(x: number, z: number) {
    this.playerX = x;
    this.playerZ = z;
    this.playerY = groundHeightAt(x, z);
    this.velocityY = 0;
    this.isGrounded = true;
    this.isMeditating = false;
  }

  public triggerArt(index: 0 | 1 | 2) {
    if (this.artCooldowns[index] > 0) return;
    if (this.isMeditating) this.isMeditating = false;

    const stats = this.callbacks.getStats();

    if (index === 0) {
      // Sword Slash (Melee arc, 0 cost)
      this.artCooldowns[0] = 0.45;
      this.slashAnimTimer = 0.28;
      soundEngine.playStrike();
      this.spawnShockwave(this.playerX, this.playerY + 1.1, this.playerZ, 0x2eb88a, 3.6, 0.24);
      this.damageEnemiesInRadius(this.playerX, this.playerZ, 4.4, stats.attack, true);
    } else if (index === 1) {
      // Bead Gravity Seal (AoE, 20 Spirit + 15 Bead Charge)
      if (!this.callbacks.onSpendResource(20, 15)) {
        this.callbacks.onSystemMessage('Need 20 Spirit Reserve and 15 Bead Charge for Bead Gravity Seal.');
        return;
      }
      this.artCooldowns[1] = 3.2;
      soundEngine.playThunder();
      this.spawnShockwave(this.playerX, this.playerY + 0.4, this.playerZ, 0xd4a853, 8.2, 0.45);
      this.damageEnemiesInRadius(this.playerX, this.playerZ, 8.0, Math.round(stats.attack * 1.9), false);
    } else if (index === 2) {
      // Flying Sword Ray (Projectile, 22 Spirit)
      if (!this.callbacks.onSpendResource(22, 0)) {
        this.callbacks.onSystemMessage('Need 22 Spirit Reserve for Flying Sword Ray.');
        return;
      }
      this.artCooldowns[2] = 1.6;
      this.slashAnimTimer = 0.22;
      soundEngine.playChime(659, 0.22);

      const projGeo = new THREE.ConeGeometry(0.18, 1.5, 6);
      projGeo.rotateX(Math.PI / 2);
      const projMat = new THREE.MeshBasicMaterial({ color: 0x4ef0ba });
      const mesh = new THREE.Mesh(projGeo, projMat);
      mesh.position.set(this.playerX, this.playerY + 1.25, this.playerZ);
      mesh.rotation.y = this.playerYaw;
      this.scene.add(mesh);

      const speed = 28;
      this.projectiles.push({
        mesh,
        vx: Math.sin(this.playerYaw) * speed,
        vz: Math.cos(this.playerYaw) * speed,
        life: 1.1,
        damage: Math.round(stats.attack * 1.65),
        hitIds: new Set(),
      });
    }
  }

  public triggerInteract() {
    const prompt = this.findNearbyPrompt();
    if (!prompt) {
      this.callbacks.onSystemMessage('Move closer to a Spirit Herb, Spirit Vein, or Cultivator to interact.');
      return;
    }

    if (prompt.kind === 'resource') {
      const node = this.resources.find((r) => r.uid === prompt.id);
      if (node && node.cooldown <= 0) {
        node.cooldown = 28;
        const mesh = this.resourceMeshes.get(node.uid);
        if (mesh) mesh.visible = false;
        soundEngine.playChime(587, 0.24);
        this.callbacks.onResourceGathered(node);
      }
    } else if (prompt.kind === 'npc') {
      const npc = this.npcs.find((n) => n.id === prompt.id);
      if (npc && npc.defeatedTimer <= 0) {
        this.callbacks.onInteractNpc(npc);
      }
    }
  }

  private damageEnemiesInRadius(cx: number, cz: number, radius: number, dmg: number, frontalBias: boolean) {
    const fx = Math.sin(this.playerYaw);
    const fz = Math.cos(this.playerYaw);

    this.monsters.forEach((m) => {
      if (m.respawnTimer > 0) return;
      const dx = m.x - cx;
      const dz = m.z - cz;
      const dist = Math.hypot(dx, dz);
      if (dist > radius) return;
      if (frontalBias && dist > 1.3) {
        const dot = (dx / dist) * fx + (dz / dist) * fz;
        if (dot < -0.25) return;
      }
      this.applyDamageToMonster(m, dmg);
    });

    this.npcs.forEach((npc) => {
      if (!npc.hostile || npc.defeatedTimer > 0) return;
      const dx = npc.x - cx;
      const dz = npc.z - cz;
      if (Math.hypot(dx, dz) <= radius) {
        this.applyDamageToNpc(npc, dmg);
      }
    });
  }

  private applyDamageToMonster(m: WorldMonsterState, dmg: number) {
    m.hp = Math.max(0, m.hp - dmg);
    m.aggro = true;
    if (m.hp <= 0) {
      m.respawnTimer = 24;
      m.aggro = false;
      const mesh = this.monsterMeshes.get(m.uid);
      if (mesh) mesh.visible = false;
      soundEngine.playBreakthrough();
      this.callbacks.onMonsterKilled(m);
    }
  }

  private applyDamageToNpc(npc: WorldNpcState, dmg: number) {
    npc.hp = Math.max(0, npc.hp - dmg);
    if (npc.hp <= 0) {
      npc.defeatedTimer = 45;
      npc.hostile = false;
      const rig = this.npcRigs.get(npc.id);
      if (rig) rig.group.visible = false;
      soundEngine.playBreakthrough();
      this.callbacks.onNpcRobbedOrDefeated(npc);
    }
  }

  private spawnShockwave(x: number, y: number, z: number, color: number, maxScale: number, duration: number) {
    const geo = new THREE.RingGeometry(0.45, 0.72, 28);
    geo.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    mesh.userData.maxScale = maxScale;
    this.scene.add(mesh);
    this.shockwaves.push({ mesh, life: duration, maxLife: duration });
  }

  private findNearbyPrompt(): NearbyPrompt | null {
    let bestDist = 4.6;
    let prompt: NearbyPrompt | null = null;

    for (const res of this.resources) {
      if (res.cooldown > 0) continue;
      const d = Math.hypot(res.x - this.playerX, res.z - this.playerZ);
      if (d < bestDist) {
        bestDist = d;
        prompt = {
          kind: 'resource',
          id: res.uid,
          label: `Gather ${res.label}`,
          sublabel: 'Press [F] or click to collect',
        };
      }
    }

    for (const npc of this.npcs) {
      if (npc.defeatedTimer > 0) continue;
      const d = Math.hypot(npc.x - this.playerX, npc.z - this.playerZ);
      if (d < bestDist && !npc.hostile) {
        bestDist = d;
        prompt = {
          kind: 'npc',
          id: npc.id,
          label: `${npc.name} (${npc.title})`,
          sublabel: 'Press [F] to Speak, Trade, or Rob',
        };
      }
    }

    return prompt;
  }

  private updatePlayer(dt: number, elapsed: number) {
    const stats = this.callbacks.getStats();

    // Camera keyboard rotation
    if (this.keys.has('q')) this.camYaw += dt * 1.9;
    if (this.keys.has('e')) this.camYaw -= dt * 1.9;

    for (let i = 0; i < 3; i++) {
      if (this.artCooldowns[i] > 0) this.artCooldowns[i] = Math.max(0, this.artCooldowns[i] - dt);
    }

    let inputX = this.virtualMoveX;
    let inputZ = this.virtualMoveZ;
    if (this.keys.has('w') || this.keys.has('arrowup')) inputZ += 1;
    if (this.keys.has('s') || this.keys.has('arrowdown')) inputZ -= 1;
    if (this.keys.has('a') || this.keys.has('arrowleft')) inputX -= 1;
    if (this.keys.has('d') || this.keys.has('arrowright')) inputX += 1;

    const inputMag = Math.min(1, Math.hypot(inputX, inputZ));
    const moving = inputMag > 0.08;
    if (moving && this.isMeditating) {
      this.isMeditating = false;
    }

    if (moving) {
      _camForward.set(-Math.sin(this.camYaw), 0, -Math.cos(this.camYaw)).normalize();
      _camRight.set(Math.cos(this.camYaw), 0, -Math.sin(this.camYaw)).normalize();
      _moveDir.set(0, 0, 0).addScaledVector(_camForward, inputZ).addScaledVector(_camRight, inputX).normalize();

      const sprint = this.keys.has('shift') || this.virtualSprint ? 1.48 : 1.0;
      const speed = stats.moveSpeed * sprint * inputMag;
      this.playerX += _moveDir.x * speed * dt;
      this.playerZ += _moveDir.z * speed * dt;

      // Clamp inside natural mountain rim
      const r = Math.hypot(this.playerX, this.playerZ);
      if (r > WORLD_RADIUS - 3) {
        const s = (WORLD_RADIUS - 3) / r;
        this.playerX *= s;
        this.playerZ *= s;
      }

      const targetYaw = Math.atan2(_moveDir.x, _moveDir.z);
      let diff = targetYaw - this.playerYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.playerYaw += diff * Math.min(1, dt * 12);
    }

    // Ground height & bridge height support
    let floorY = groundHeightAt(this.playerX, this.playerZ);
    if (Math.abs(this.playerZ) < 2.7 && Math.abs(this.playerX - getRiverCenterX(0)) < 7.2) {
      floorY = Math.max(floorY, -0.25);
    }

    if (!this.isGrounded || this.playerY > floorY) {
      this.velocityY -= 25 * dt;
      this.playerY += this.velocityY * dt;
      if (this.playerY <= floorY) {
        this.playerY = floorY;
        this.velocityY = 0;
        this.isGrounded = true;
      }
    } else {
      this.playerY = floorY;
    }

    // Meditation hover & Qi absorption
    if (this.isMeditating) {
      this.callbacks.onMeditationTick(dt);
      this.playerRig.group.position.set(this.playerX, this.playerY + 0.35 + Math.sin(elapsed * 2.5) * 0.12, this.playerZ);
      this.playerRig.leftLeg.rotation.x = -1.1;
      this.playerRig.rightLeg.rotation.x = -1.1;
      this.playerRig.leftArm.rotation.x = -0.5;
      this.playerRig.rightArm.rotation.x = -0.5;
    } else {
      this.playerRig.group.position.set(this.playerX, this.playerY, this.playerZ);
      const stride = moving ? Math.sin(elapsed * 11) * 0.52 : 0;
      this.playerRig.leftLeg.rotation.x = stride;
      this.playerRig.rightLeg.rotation.x = -stride;
      this.playerRig.leftArm.rotation.x = -stride * 0.7;
      this.playerRig.rightArm.rotation.x = stride * 0.7;
    }

    this.playerRig.group.rotation.y = this.playerYaw;

    // Sword slash animation
    if (this.slashAnimTimer > 0) {
      this.slashAnimTimer = Math.max(0, this.slashAnimTimer - dt);
      this.playerRig.swordPivot.rotation.x = 1.45;
      this.playerRig.swordPivot.rotation.z = Math.sin(this.slashAnimTimer * 22) * 1.1;
    } else {
      this.playerRig.swordPivot.rotation.x = THREE.MathUtils.damp(this.playerRig.swordPivot.rotation.x, 0.25, 10, dt);
      this.playerRig.swordPivot.rotation.z = THREE.MathUtils.damp(this.playerRig.swordPivot.rotation.z, 0, 10, dt);
    }

    // Orbiting Heaven-Defying Bead
    if (this.playerRig.beadOrb) {
      const orbitSpeed = this.isMeditating ? 3.2 : 1.1;
      this.playerRig.beadOrb.position.set(
        Math.cos(elapsed * orbitSpeed) * 0.72,
        1.78 + Math.sin(elapsed * 2.2) * 0.12,
        Math.sin(elapsed * orbitSpeed) * 0.72
      );
    }
    if (this.playerRig.auraRing) {
      this.playerRig.auraRing.visible = this.isMeditating;
      this.playerRig.auraRing.rotation.z = elapsed * 0.8;
    }

    // Smoothly damped 3rd-person orbit camera
    const horizDist = Math.cos(this.camPitch) * this.camDist;
    const vertDist = Math.sin(this.camPitch) * this.camDist + 1.8;
    const targetCamX = this.playerX + Math.sin(this.camYaw) * horizDist;
    const targetCamZ = this.playerZ + Math.cos(this.camYaw) * horizDist;
    const minCamY = groundHeightAt(targetCamX, targetCamZ) + 1.4;
    const targetCamY = Math.max(minCamY, this.playerY + vertDist);

    _desiredCamPos.set(targetCamX, targetCamY, targetCamZ);
    this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, _desiredCamPos.x, 10, dt);
    this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, _desiredCamPos.y, 10, dt);
    this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, _desiredCamPos.z, 10, dt);

    _lookTarget.set(this.playerX, this.playerY + 1.45, this.playerZ);
    this.camera.lookAt(_lookTarget);
  }

  private updateEntities(dt: number, elapsed: number) {
    const stats = this.callbacks.getStats();

    // Resource respawns & gentle bobbing
    this.resources.forEach((res) => {
      const mesh = this.resourceMeshes.get(res.uid);
      if (res.cooldown > 0) {
        res.cooldown = Math.max(0, res.cooldown - dt);
        if (res.cooldown === 0 && mesh) mesh.visible = true;
      } else if (mesh) {
        mesh.rotation.y = elapsed * 0.8;
      }
    });

    // Monsters AI
    this.monsters.forEach((m) => {
      const mesh = this.monsterMeshes.get(m.uid);
      if (m.respawnTimer > 0) {
        m.respawnTimer = Math.max(0, m.respawnTimer - dt);
        if (m.respawnTimer === 0) {
          m.hp = m.maxHp;
          m.x = m.homeX;
          m.z = m.homeZ;
          if (mesh) {
            mesh.position.set(m.x, groundHeightAt(m.x, m.z), m.z);
            mesh.visible = true;
          }
        }
        return;
      }

      const distToPlayer = Math.hypot(this.playerX - m.x, this.playerZ - m.z);
      if (distToPlayer < 14.5) m.aggro = true;
      else if (distToPlayer > 24) m.aggro = false;

      if (m.aggro) {
        if (distToPlayer > 2.4) {
          const speed = m.kind === 'shadow_wolf' ? 6.4 : m.kind === 'azure_boar' ? 5.2 : 4.1;
          const dirX = (this.playerX - m.x) / distToPlayer;
          const dirZ = (this.playerZ - m.z) / distToPlayer;
          m.x += dirX * speed * dt;
          m.z += dirZ * speed * dt;
          if (mesh) mesh.rotation.y = Math.atan2(dirX, dirZ);
        } else {
          const cd = (this.monsterAttackCooldowns.get(m.uid) || 0) - dt;
          if (cd <= 0) {
            this.monsterAttackCooldowns.set(m.uid, 1.4);
            const dmg = Math.max(3, m.attack - Math.round(stats.defense * 0.45));
            this.callbacks.onPlayerDamaged(dmg, m.name);
            soundEngine.playStrike();
          } else {
            this.monsterAttackCooldowns.set(m.uid, cd);
          }
        }
      } else {
        // Gentle patrol around home
        const targetX = m.homeX + Math.cos(elapsed * 0.45 + m.homeZ) * 3.5;
        const targetZ = m.homeZ + Math.sin(elapsed * 0.45 + m.homeX) * 3.5;
        const dx = targetX - m.x;
        const dz = targetZ - m.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 0.25) {
          m.x += (dx / dist) * 2.1 * dt;
          m.z += (dz / dist) * 2.1 * dt;
          if (mesh) mesh.rotation.y = Math.atan2(dx, dz);
        }
      }

      if (mesh) {
        mesh.position.set(m.x, groundHeightAt(m.x, m.z), m.z);
      }
    });

    // NPCs AI (Sect Bounty guards or robbed hostile cultivators)
    this.npcs.forEach((npc) => {
      const rig = this.npcRigs.get(npc.id);
      if (npc.defeatedTimer > 0) {
        npc.defeatedTimer = Math.max(0, npc.defeatedTimer - dt);
        if (npc.defeatedTimer === 0) {
          npc.hp = npc.maxHp;
          npc.hostile = false;
          if (rig) rig.group.visible = true;
        }
        return;
      }

      const distToPlayer = Math.hypot(this.playerX - npc.x, this.playerZ - npc.z);
      if (npc.role.startsWith('sect') && stats.sectBounty >= 2 && distToPlayer < 13) {
        npc.hostile = true;
      }

      if (npc.hostile) {
        if (distToPlayer > 2.5 && distToPlayer < 26) {
          const dirX = (this.playerX - npc.x) / distToPlayer;
          const dirZ = (this.playerZ - npc.z) / distToPlayer;
          npc.x += dirX * 6.2 * dt;
          npc.z += dirZ * 6.2 * dt;
          if (rig) {
            rig.group.rotation.y = Math.atan2(dirX, dirZ);
            rig.group.position.set(npc.x, groundHeightAt(npc.x, npc.z), npc.z);
          }
        } else if (distToPlayer <= 2.5) {
          const cd = (this.npcAttackCooldowns.get(npc.id) || 0) - dt;
          if (cd <= 0) {
            this.npcAttackCooldowns.set(npc.id, 1.3);
            const dmg = Math.max(4, npc.attack - Math.round(stats.defense * 0.45));
            this.callbacks.onPlayerDamaged(dmg, npc.name);
            soundEngine.playStrike();
          } else {
            this.npcAttackCooldowns.set(npc.id, cd);
          }
        }
      } else if (rig && distToPlayer < 9) {
        // Face player peacefully when nearby
        rig.group.rotation.y = Math.atan2(this.playerX - npc.x, this.playerZ - npc.z);
      }
    });

    // Update Flying Sword Projectiles
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life -= dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.z += p.vz * dt;
      p.mesh.position.y = Math.max(groundHeightAt(p.mesh.position.x, p.mesh.position.z) + 1.1, p.mesh.position.y);

      for (const m of this.monsters) {
        if (m.respawnTimer > 0 || p.hitIds.has(m.uid)) continue;
        if (Math.hypot(m.x - p.mesh.position.x, m.z - p.mesh.position.z) < 2.0) {
          p.hitIds.add(m.uid);
          this.applyDamageToMonster(m, p.damage);
          this.spawnShockwave(m.x, groundHeightAt(m.x, m.z) + 1.0, m.z, 0x4ef0ba, 2.2, 0.2);
        }
      }

      for (const npc of this.npcs) {
        if (!npc.hostile || npc.defeatedTimer > 0 || p.hitIds.has(npc.id)) continue;
        if (Math.hypot(npc.x - p.mesh.position.x, npc.z - p.mesh.position.z) < 2.0) {
          p.hitIds.add(npc.id);
          this.applyDamageToNpc(npc, p.damage);
          this.spawnShockwave(npc.x, groundHeightAt(npc.x, npc.z) + 1.0, npc.z, 0xc94a4a, 2.2, 0.2);
        }
      }

      if (p.life <= 0) {
        this.scene.remove(p.mesh);
        p.mesh.geometry.dispose();
        (p.mesh.material as THREE.Material).dispose();
        this.projectiles.splice(i, 1);
      }
    }

    // Update Shockwave Rings
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const s = this.shockwaves[i];
      s.life -= dt;
      const progress = 1 - s.life / s.maxLife;
      const maxScale = (s.mesh.userData.maxScale as number) || 4;
      s.mesh.scale.setScalar(1 + progress * maxScale);
      (s.mesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0, (1 - progress) * 0.8);
      if (s.life <= 0) {
        this.scene.remove(s.mesh);
        s.mesh.geometry.dispose();
        (s.mesh.material as THREE.Material).dispose();
        this.shockwaves.splice(i, 1);
      }
    }
  }

  private emitHudSnapshot() {
    const zone = getZoneAt(this.playerX, this.playerZ);
    const nearbyPrompt = this.findNearbyPrompt();

    // Find closest aggro or nearby monster/hostile NPC for target reticle bar
    let targetMonster: WorldHudSnapshot['targetMonster'] = null;
    let bestTargetDist = 15;

    for (const m of this.monsters) {
      if (m.respawnTimer > 0) continue;
      const d = Math.hypot(m.x - this.playerX, m.z - this.playerZ);
      if ((m.aggro || d < 8.5) && d < bestTargetDist) {
        bestTargetDist = d;
        targetMonster = { name: m.name, realmLabel: m.realmLabel, hp: m.hp, maxHp: m.maxHp };
      }
    }

    for (const npc of this.npcs) {
      if (!npc.hostile || npc.defeatedTimer > 0) continue;
      const d = Math.hypot(npc.x - this.playerX, npc.z - this.playerZ);
      if (d < bestTargetDist) {
        bestTargetDist = d;
        targetMonster = { name: npc.name, realmLabel: npc.title, hp: npc.hp, maxHp: npc.maxHp };
      }
    }

    this.callbacks.onHudTick({
      playerX: this.playerX,
      playerZ: this.playerZ,
      zone,
      zoneLabel: ZONE_LABELS[zone],
      isMeditating: this.isMeditating,
      nearbyPrompt,
      targetMonster,
      monsters: this.monsters.map((m) => ({
        uid: m.uid,
        x: m.x,
        z: m.z,
        alive: m.respawnTimer <= 0,
        kind: m.kind,
      })),
      npcs: this.npcs.map((n) => ({
        id: n.id,
        name: n.name,
        x: n.x,
        z: n.z,
        hostile: n.hostile,
        defeated: n.defeatedTimer > 0,
      })),
      resources: this.resources.map((r) => ({
        uid: r.uid,
        x: r.x,
        z: r.z,
        ready: r.cooldown <= 0,
        kind: r.kind,
      })),
      artCooldowns: [this.artCooldowns[0], this.artCooldowns[1], this.artCooldowns[2]],
    });
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
    if (!sync) {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick = () => {
    if (this.disposed) return;
    const dt = Math.min(0.08, this.clock.getDelta());
    const elapsed = this.clock.getElapsedTime();

    this.updatePlayer(dt, elapsed);
    this.updateEntities(dt, elapsed);

    this.hudSyncTimer += dt;
    if (this.hudSyncTimer >= 0.08) {
      this.hudSyncTimer = 0;
      this.emitHudSnapshot();
    }

    this.renderer.render(this.scene, this.camera);
    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);

    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('pointerup', this.onPointerUp);
    window.removeEventListener('pointercancel', this.onPointerUp);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('resize', this.onResize);
    this.renderer.domElement.removeEventListener('pointerdown', this.onPointerDown);
    this.renderer.domElement.removeEventListener('wheel', this.onWheel);

    this.scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
        else obj.material.dispose();
      }
    });

    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
