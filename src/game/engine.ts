import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { SoundEngine } from './audio';
import {
  createBiomeTree,
  createCoinMesh,
  createConeCluster,
  createCountryLandmark,
  createFinishGate,
  createFuelCan,
  createJerseyBarrier,
  createLampPost,
  createPlayerCar,
  createRoadBarrier,
  createRockCluster,
  createTrafficCar,
  PlayerCarRig,
} from './models';
import {
  deleteSaveSlot,
  getActiveSlot,
  getDefaultSave,
  getSaveSlotSummaries,
  loadSaveData,
  persistSaveData,
  setActiveSlot,
} from './storage';
import {
  createCoinFaceTexture,
  createFinishBannerTexture,
  createGaragePadTexture,
  createHazardTexture,
  createRoadTexture,
  createShadowTexture,
  createShowroomBackdropTexture,
  createShowroomFloorTexture,
  createShowroomSignTexture,
  createSkyTexture,
  createTerrainTexture,
} from './textures';
import {
  ACHIEVEMENTS,
  BOSS_NAMES,
  CameraMode,
  CAR_MAX_X,
  CAR_SKINS,
  CarSkin,
  GamePhase,
  GEAR_ORDER,
  GearValue,
  getLevelCoinTarget,
  getLevelConfig,
  HudSnapshot,
  isBossLevel,
  LANE_CENTERS,
  LevelConfig,
  MAX_SHIELDS,
  MISSIONS,
  OwnedBoosts,
  ROAD_WIDTH,
  SaveData,
  SHOP_ITEMS,
  TOTAL_LEVELS,
} from './types';
import { HubWorld } from './hubWorld';
import { DriveMode, HubPrompt } from './types';

function getTodayKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

interface CoinEntity {
  mesh: THREE.Group;
  laneX: number;
  baseY: number;
  z: number;
  phase: number;
  collected: boolean;
}

interface ObstacleEntity {
  mesh: THREE.Group;
  kind: 'barrier' | 'cones' | 'jersey' | 'traffic';
  laneX: number;
  z: number;
  halfWidth: number;
  halfLength: number;
  forwardSpeed: number;
  hit: boolean;
}

interface FuelCanEntity {
  mesh: THREE.Group;
  laneX: number;
  baseY: number;
  z: number;
  phase: number;
  collected: boolean;
}

interface SceneryProp {
  mesh: THREE.Group;
  side: -1 | 1;
  baseX: number;
  z: number;
}

interface BurstParticle {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
  active: boolean;
}

const TRAFFIC_COLORS = ['#64748b', '#475569', '#2563eb', '#16a34a', '#9333ea', '#0f766e', '#ca8a04'];
const SCENERY_SPAN = 220;
const ROAD_LEN = 260;
const HERO_FRONT_ANGLE = Math.PI - 0.56;

// Reusable module-level helpers to prevent GC in animation loop
const _tmpColor = new THREE.Color();

export class VaykunEngine {
  private container: HTMLElement;
  private onHudUpdate: (snapshot: HudSnapshot) => void;
  private sound: SoundEngine;
  private save: SaveData;

  private renderer: THREE.WebGLRenderer | null = null;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private isSoftwareGl = false;
  private maxAnisotropy = 1;
  private webglError: string | null = null;

  // Lights & Environment
  private sunLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private rimLight: THREE.DirectionalLight;
  private skyMesh: THREE.Mesh;
  private envRT: THREE.WebGLRenderTarget | null = null;

  // Road & World
  private roadMesh!: THREE.Mesh;
  private roadMat!: THREE.MeshStandardMaterial;
  private roadTexture: THREE.CanvasTexture | null = null;
  private terrainMat!: THREE.MeshStandardMaterial;
  private terrainTexture: THREE.CanvasTexture | null = null;
  private skyTexture: THREE.CanvasTexture | null = null;
  private shadowTexture: THREE.CanvasTexture;
  private hazardTexture: THREE.CanvasTexture;
  private coinFaceTexture: THREE.CanvasTexture;
  private sharedCoinRimMat: THREE.MeshStandardMaterial;
  private sharedCoinFaceMat: THREE.MeshStandardMaterial;
  private garagePad!: THREE.Mesh;
  private garageShowroom = new THREE.Group();
  private showroomTextures: THREE.CanvasTexture[] = [];
  private sceneryGroup = new THREE.Group();
  private sceneryProps: SceneryProp[] = [];
  private finishGate: THREE.Group | null = null;
  private finishGateTexture: THREE.CanvasTexture | null = null;

  // Guardrails
  private guardrailPosts: THREE.InstancedMesh | null = null;
  private guardrailOffset = 0;

  // Entities
  private playerRig!: PlayerCarRig;
  private coins: CoinEntity[] = [];
  private fuelCans: FuelCanEntity[] = [];
  private obstacles: ObstacleEntity[] = [];
  private particles: BurstParticle[] = [];

  // Game state
  private phase: GamePhase = 'menu';
  private cameraMode: CameraMode = 'chase';
  private gear: GearValue = 2;
  private driveMode: DriveMode = 'D';
  private braking = false;
  private lastAutoGear = 2;
  private brakeSoundCooldown = 0;
  private rpm = 0.35;
  private steerAngleDeg = 0;
  private fuel = 100;
  private outOfFuel = false;
  private fuelSpawnDist = 0;
  private level = 1;
  private levelConfig: LevelConfig = getLevelConfig(1);
  private previewCarId: string;
  private activeCarSkin: CarSkin;

  private carX = 0;
  private carVelX = 0;
  private carRoll = 0;
  private steerAngle = 0;
  private currentSpeed = 24;
  private distanceTraveled = 0;
  private spawnZCursor = -48;
  private runCoins = 0;
  private levelCoins = 0;
  private combo = 0;
  private comboTimer = 0;
  private shields = MAX_SHIELDS;
  private invulnTimer = 0;
  private boostCharge = 45;
  private boosting = false;
  private hitShake = 0;
  private elapsed = 0;
  private garageAngle = HERO_FRONT_ANGLE;
  private garageOrbitTime = 0;
  private finishSpawned = false;
  private gateZ = -180;

  // Boss race mode & active run upgrades
  private isBossRace = false;
  private bossName = BOSS_NAMES[0];
  private bossRig: PlayerCarRig | null = null;
  private bossDistance = 0;
  private bossX: number = LANE_CENTERS[2];
  private bossTargetX: number = LANE_CENTERS[2];
  private bossWeaveTimer = 0;
  private bossWon = false;
  private magnetActive = false;
  private lastLevelStarsEarned = 0;

  // Connected 3D walkable Garage + Shop world
  private hubWorld: HubWorld | null = null;
  private hubPos = new THREE.Vector3(-1.5, 0, 7.2);
  private hubVelY = 0;
  private hubGrounded = true;
  private hubFacing = Math.PI;
  private hubYaw = 0; // 0 = camera behind looking toward -Z (cars & signs)
  private hubPitch = 0.24;
  private hubWalkPhase = 0;
  private hubMoveX = 0;
  private hubMoveY = 0;
  private hubSprint = false;
  private hubKeyW = false;
  private hubKeyS = false;
  private hubKeyA = false;
  private hubKeyD = false;
  private hubZone: 'Garage' | 'Shop' | 'Upper Deck' = 'Garage';
  private hubPrompt: HubPrompt | null = null;
  private hubOrbitPointerId: number | null = null;
  private hubLastPointerX = 0;
  private hubLastPointerY = 0;
  private swordEquipped = true;
  private autoSword = false;
  private attackTimer = 0;
  private autoAttackCooldown = 0;
  private hubAutoSaveAccum = 0;
  private activeSaveSlot = getActiveSlot();

  // Real 3D car thumbnail generator (async 1/frame, cached per car+paint)
  private thumbCache = new Map<string, string>();
  private thumbQueue: string[] = [];
  private onThumbnail: ((carId: string, dataUrl: string) => void) | null = null;
  private thumbCam = new THREE.PerspectiveCamera(40, 240 / 126, 0.5, 100);
  private thumbCanvas: HTMLCanvasElement | null = null;

  // Input flags
  private inputLeft = false;
  private inputRight = false;
  private inputBoost = false;
  private wheelSteerActive = false;
  private wheelSteerInput = 0;
  private pointerActiveId: number | null = null;
  private pointerStartX = 0;
  private pointerSteer = 0;
  private pointerTargetActive = false;

  // Loop management
  private frameId = 0;
  private isTimeoutId = false;
  private disposed = false;
  private lastTime = 0;
  private hudEmitAccum = 0;
  private boundResize: () => void;
  private boundKeyDown: (e: KeyboardEvent) => void;
  private boundKeyUp: (e: KeyboardEvent) => void;
  private boundContextLost: (e: Event) => void;
  private boundContextRestored: () => void;

  constructor(container: HTMLElement, onHudUpdate: (snapshot: HudSnapshot) => void) {
    this.container = container;
    this.onHudUpdate = onHudUpdate;
    this.save = loadSaveData();
    this.sound = new SoundEngine(this.save.muted);
    this.previewCarId = this.save.selectedCarId;
    this.activeCarSkin = CAR_SKINS.find((c) => c.id === this.save.selectedCarId) ?? CAR_SKINS[0];

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(
      60,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.5,
      360,
    );
    this.camera.position.set(0, 5.2, 10.5);

    this.sunLight = new THREE.DirectionalLight(0xfff5d6, 2.35);
    this.hemiLight = new THREE.HemisphereLight(0x93c5fd, 0xd6c38d, 1.05);
    this.rimLight = new THREE.DirectionalLight(0x7dd3fc, 0.75);
    this.skyMesh = new THREE.Mesh(
      new THREE.SphereGeometry(240, 24, 16),
      new THREE.MeshBasicMaterial({ side: THREE.BackSide, depthWrite: false, fog: false }),
    );
    this.scene.add(this.skyMesh);

    this.shadowTexture = createShadowTexture();
    this.hazardTexture = createHazardTexture(4);
    this.coinFaceTexture = createCoinFaceTexture(4);
    this.sharedCoinRimMat = new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      metalness: 0.92,
      roughness: 0.16,
      emissive: 0x92400e,
      emissiveIntensity: 0.35,
    });
    this.sharedCoinFaceMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      metalness: 0.85,
      roughness: 0.22,
      emissive: 0x78350f,
      emissiveIntensity: 0.28,
    });

    this.boundResize = this.handleResize.bind(this);
    this.boundKeyDown = this.handleKeyDown.bind(this);
    this.boundKeyUp = this.handleKeyUp.bind(this);
    this.boundContextLost = this.handleContextLost.bind(this);
    this.boundContextRestored = this.handleContextRestored.bind(this);

    this.initRenderer();
    if (!this.webglError) {
      this.initLightsAndEnv();
      this.initRoadAndWorld();
      this.hubWorld = new HubWorld(
        this.shadowTexture,
        this.activeCarSkin,
        this.save.customPaints[this.activeCarSkin.id],
        this.maxAnisotropy,
      );
      this.scene.add(this.hubWorld.root);
      this.initParticles();
      this.applyLevelTheme(this.levelConfig.theme);
      this.rebuildPlayerCar(this.activeCarSkin);
      this.attachEvents();
      this.lastTime = performance.now();
      this.scheduleNextFrame();
    }
    this.emitHud(true);
  }

  private detectSoftwareGl(): boolean {
    try {
      const probe = document.createElement('canvas');
      const gl = probe.getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    } catch {
      return true;
    }
  }

  private initRenderer(): void {
    this.isSoftwareGl = this.detectSoftwareGl();
    try {
      const renderer = new THREE.WebGLRenderer({
        antialias: !this.isSoftwareGl,
        powerPreference: 'high-performance',
      });
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.1;
      renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(
        Math.max(1, this.container.clientWidth),
        Math.max(1, this.container.clientHeight),
      );
      renderer.shadowMap.enabled = !this.isSoftwareGl;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.domElement.style.display = 'block';
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';
      renderer.domElement.style.touchAction = 'none';

      this.container.appendChild(renderer.domElement);
      this.renderer = renderer;
      this.maxAnisotropy = renderer.capabilities.getMaxAnisotropy();

      renderer.domElement.addEventListener('webglcontextlost', this.boundContextLost, false);
      renderer.domElement.addEventListener('webglcontextrestored', this.boundContextRestored, false);
    } catch {
      this.webglError = 'WebGL graphics could not be initialized on this device.';
    }
  }

  private initLightsAndEnv(): void {
    if (!this.renderer) return;
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRT.texture;
    pmrem.dispose();

    // Key sun light with tight shadow frustum
    this.sunLight.position.set(18, 28, 16);
    this.sunLight.castShadow = !this.isSoftwareGl;
    this.sunLight.shadow.mapSize.width = 1024;
    this.sunLight.shadow.mapSize.height = 1024;
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 95;
    this.sunLight.shadow.camera.left = -26;
    this.sunLight.shadow.camera.right = 26;
    this.sunLight.shadow.camera.top = 34;
    this.sunLight.shadow.camera.bottom = -26;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.02;
    this.scene.add(this.sunLight);

    // Cool/warm hemisphere fill
    this.hemiLight.position.set(0, 40, 0);
    this.scene.add(this.hemiLight);

    // Crisp rim light separating car silhouette
    this.rimLight.position.set(-14, 10, -24);
    this.scene.add(this.rimLight);
  }

  private initRoadAndWorld(): void {
    // Extended ground plane beyond road for natural horizon fade-off
    const terrainGeo = new THREE.PlaneGeometry(340, ROAD_LEN);
    this.terrainMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.95,
      metalness: 0.0,
    });
    const terrain = new THREE.Mesh(terrainGeo, this.terrainMat);
    terrain.rotation.x = -Math.PI / 2;
    terrain.position.set(0, -0.04, -ROAD_LEN * 0.36);
    terrain.receiveShadow = true;
    this.scene.add(terrain);

    // Main asphalt road surface elevated slightly above terrain to prevent Z-fighting
    const roadGeo = new THREE.PlaneGeometry(ROAD_WIDTH, ROAD_LEN);
    this.roadMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.86,
      metalness: 0.04,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    this.roadMesh = new THREE.Mesh(roadGeo, this.roadMat);
    this.roadMesh.rotation.x = -Math.PI / 2;
    this.roadMesh.position.set(0, 0, -ROAD_LEN * 0.36);
    this.roadMesh.receiveShadow = true;
    this.scene.add(this.roadMesh);

    // Continuous side metal guardrails
    const railMat = new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      metalness: 0.72,
      roughness: 0.34,
    });
    [-1, 1].forEach((side) => {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.28, ROAD_LEN), railMat);
      rail.position.set(side * (ROAD_WIDTH / 2 + 0.35), 0.72, -ROAD_LEN * 0.36);
      this.scene.add(rail);
    });

    // Instanced guardrail posts
    const postGeo = new THREE.BoxGeometry(0.14, 0.86, 0.14);
    const postMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.7, metalness: 0.5 });
    const postCountPerSide = 36;
    this.guardrailPosts = new THREE.InstancedMesh(postGeo, postMat, postCountPerSide * 2);
    this.guardrailPosts.frustumCulled = false;
    this.scene.add(this.guardrailPosts);
    this.updateGuardrailPosts(0);

    // Garage turntable pad (visible only during garage view)
    const padTex = createGaragePadTexture(this.maxAnisotropy);
    const padGeo = new THREE.CylinderGeometry(4.1, 4.4, 0.22, 48);
    const padMat = new THREE.MeshStandardMaterial({
      map: padTex,
      roughness: 0.28,
      metalness: 0.65,
    });
    this.garagePad = new THREE.Mesh(padGeo, padMat);
    this.garagePad.position.set(0, -0.02, 0);
    this.garagePad.receiveShadow = true;
    this.garagePad.visible = false;

    // Glowing cyan neon showroom rings matching garage screenshots
    const outerRingMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe });
    const outerRing = new THREE.Mesh(new THREE.TorusGeometry(4.12, 0.065, 10, 64), outerRingMat);
    outerRing.rotation.x = Math.PI / 2;
    outerRing.position.y = 0.1;
    this.garagePad.add(outerRing);

    const innerRingMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.85 });
    const innerRing = new THREE.Mesh(new THREE.TorusGeometry(4.28, 0.09, 8, 64), innerRingMat);
    innerRing.rotation.x = Math.PI / 2;
    innerRing.position.y = 0.07;
    this.garagePad.add(innerRing);

    this.scene.add(this.garagePad);

    // Build Vaykun Studios 3D showroom environment (visible only in Garage & thumbnails)
    const floorTex = createShowroomFloorTexture(this.maxAnisotropy);
    const signTex = createShowroomSignTexture(this.maxAnisotropy);
    const backdropTex = createShowroomBackdropTexture(this.maxAnisotropy);
    this.showroomTextures.push(floorTex, signTex, backdropTex);

    const studioFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(42, 42),
      new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.18, metalness: 0.65 }),
    );
    studioFloor.rotation.x = -Math.PI / 2;
    studioFloor.position.set(0, -0.05, 0);
    studioFloor.receiveShadow = true;
    this.garageShowroom.add(studioFloor);

    // Back dusk skyline glass wall
    const backWall = new THREE.Mesh(
      new THREE.PlaneGeometry(34, 14),
      new THREE.MeshBasicMaterial({ map: backdropTex }),
    );
    backWall.position.set(1.5, 6.2, -10.5);
    this.garageShowroom.add(backWall);

    // Angled left studio wall featuring illuminated VAYKUN STUDIOS sign
    const leftWall = new THREE.Mesh(
      new THREE.BoxGeometry(0.4, 12, 16),
      new THREE.MeshStandardMaterial({ color: 0x0f1f3d, roughness: 0.45, metalness: 0.4 }),
    );
    leftWall.position.set(-7.6, 5.5, -3.5);
    leftWall.rotation.y = 0.42;
    this.garageShowroom.add(leftWall);

    const signMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(5.6, 2.8),
      new THREE.MeshBasicMaterial({ map: signTex }),
    );
    signMesh.position.set(-7.1, 3.05, -3.1);
    signMesh.rotation.y = Math.PI / 2 + 0.42;
    this.garageShowroom.add(signMesh);

    // Overhead glowing studio softbox light strips
    const stripMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe });
    [-3.8, 0, 3.8].forEach((sz) => {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.12, 0.55), stripMat);
      strip.position.set(0, 6.8, sz - 1.5);
      this.garageShowroom.add(strip);
    });

    this.garageShowroom.visible = false;
    this.scene.add(this.garageShowroom);

    this.scene.add(this.sceneryGroup);
  }

  private updateGuardrailPosts(offsetZ: number): void {
    if (!this.guardrailPosts) return;
    const dummy = new THREE.Object3D();
    const spacing = 6.5;
    const wrap = 36 * spacing;
    let idx = 0;
    for (let sideIdx = 0; sideIdx < 2; sideIdx++) {
      const side = sideIdx === 0 ? -1 : 1;
      for (let i = 0; i < 36; i++) {
        let z = ((i * spacing + offsetZ) % wrap) - (wrap - 28);
        if (z > 28) z -= wrap;
        dummy.position.set(side * (ROAD_WIDTH / 2 + 0.42), 0.43, z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        this.guardrailPosts.setMatrixAt(idx++, dummy.matrix);
      }
    }
    this.guardrailPosts.instanceMatrix.needsUpdate = true;
  }

  private initParticles(): void {
    const geo = new THREE.BoxGeometry(0.22, 0.22, 0.22);
    for (let i = 0; i < 64; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.particles.push({
        mesh,
        vel: new THREE.Vector3(),
        life: 0,
        maxLife: 0.6,
        active: false,
      });
    }
  }

  private spawnBurst(x: number, y: number, z: number, colorHex: number, count: number, power = 10): void {
    let spawned = 0;
    for (const p of this.particles) {
      if (p.active) continue;
      p.active = true;
      p.life = 0;
      p.maxLife = 0.42 + Math.random() * 0.34;
      p.mesh.visible = true;
      p.mesh.position.set(x, y, z);
      p.mesh.scale.setScalar(0.8 + Math.random() * 0.8);
      (p.mesh.material as THREE.MeshBasicMaterial).color.setHex(colorHex);
      p.vel.set(
        (Math.random() - 0.5) * power * 1.4,
        2.5 + Math.random() * power * 0.85,
        (Math.random() - 0.5) * power * 1.1,
      );
      spawned++;
      if (spawned >= count) break;
    }
  }

  private applyLevelTheme(theme: LevelConfig['theme']): void {
    // Textures
    this.roadTexture?.dispose();
    this.roadTexture = createRoadTexture(theme, this.maxAnisotropy);
    this.roadTexture.repeat.set(1, 22);
    this.roadMat.map = this.roadTexture;
    this.roadMat.needsUpdate = true;

    this.terrainTexture?.dispose();
    this.terrainTexture = createTerrainTexture(theme, this.maxAnisotropy);
    this.terrainTexture.repeat.set(22, 18);
    this.terrainMat.map = this.terrainTexture;
    this.terrainMat.needsUpdate = true;

    this.skyTexture?.dispose();
    this.skyTexture = createSkyTexture(theme);
    const skyMat = this.skyMesh.material as THREE.MeshBasicMaterial;
    skyMat.map = this.skyTexture;
    skyMat.needsUpdate = true;

    // Atmosphere & lights
    _tmpColor.set(theme.fogColor);
    this.scene.background = _tmpColor.clone();
    this.scene.fog = new THREE.FogExp2(theme.fogColor, theme.fogDensity);

    this.sunLight.color.set(theme.sunColor);
    this.sunLight.intensity = theme.sunIntensity;
    this.hemiLight.color.set(theme.hemiSky);
    this.hemiLight.groundColor.set(theme.hemiGround);
    this.hemiLight.intensity = theme.hemiIntensity;
    this.rimLight.intensity = theme.isNight ? 1.25 : 0.72;

    this.rebuildScenery(theme);
  }

  private rebuildScenery(theme: LevelConfig['theme']): void {
    while (this.sceneryGroup.children.length > 0) {
      const child = this.sceneryGroup.children[0];
      this.sceneryGroup.remove(child);
    }
    this.sceneryProps = [];

    const propCount = 34;
    for (let i = 0; i < propCount; i++) {
      const side: -1 | 1 = i % 2 === 0 ? -1 : 1;
      const z = 18 - (i / propCount) * SCENERY_SPAN;
      const isLamp = theme.hasLampPosts && i % 4 === 0;
      const isLandmark = !isLamp && i % 6 === 2;
      const isRock = !isLamp && !isLandmark && Math.random() < 0.28;

      let mesh: THREE.Group;
      let baseX: number;
      if (isLamp) {
        mesh = createLampPost(side, theme.isNight);
        baseX = side * (ROAD_WIDTH / 2 + 1.45);
      } else if (isLandmark) {
        mesh = createCountryLandmark(theme, side);
        const s = 0.85 + Math.random() * 0.35;
        mesh.scale.setScalar(s);
        baseX = side * (ROAD_WIDTH / 2 + 18 + Math.random() * 14);
      } else if (isRock) {
        mesh = createRockCluster(theme.rockColor);
        const s = 0.85 + Math.random() * 0.9;
        mesh.scale.setScalar(s);
        mesh.rotation.y = Math.random() * Math.PI * 2;
        baseX = side * (ROAD_WIDTH / 2 + 5.5 + Math.random() * 20);
      } else {
        mesh = createBiomeTree(theme);
        const s = 0.82 + Math.random() * 0.45;
        mesh.scale.setScalar(s);
        mesh.rotation.y = Math.random() * Math.PI * 2;
        baseX = side * (ROAD_WIDTH / 2 + 4.8 + Math.random() * 22);
      }

      mesh.position.set(baseX, 0, z);
      this.sceneryGroup.add(mesh);
      this.sceneryProps.push({ mesh, side, baseX, z });
    }
  }

  private rebuildPlayerCar(skin: CarSkin): void {
    if (this.playerRig) {
      this.scene.remove(this.playerRig.root);
      this.playerRig.dispose();
    }
    this.activeCarSkin = skin;
    this.sound.setCarCategory(skin.category);
    const customHex = this.save.customPaints[skin.id];
    this.playerRig = createPlayerCar(skin, this.shadowTexture, customHex);
    this.playerRig.root.position.set(this.carX, 0, 0);
    this.scene.add(this.playerRig.root);
  }

  private clearDynamicEntities(): void {
    for (const c of this.coins) this.scene.remove(c.mesh);
    this.coins = [];
    for (const f of this.fuelCans) this.scene.remove(f.mesh);
    this.fuelCans = [];
    for (const o of this.obstacles) this.scene.remove(o.mesh);
    this.obstacles = [];
    if (this.finishGate) {
      this.scene.remove(this.finishGate);
      this.finishGate = null;
    }
    this.finishGateTexture?.dispose();
    this.finishGateTexture = null;
    this.finishSpawned = false;
    if (this.bossRig) {
      this.scene.remove(this.bossRig.root);
      this.bossRig.dispose();
      this.bossRig = null;
    }
  }

  private spawnCoinPattern(startZ: number, primaryLaneIdx: number): void {
    const roll = Math.random();
    if (roll < 0.48) {
      // Straight line of 5 golden coins
      const laneX = LANE_CENTERS[primaryLaneIdx];
      for (let i = 0; i < 5; i++) {
        this.addCoin(laneX, startZ - i * 3.4);
      }
    } else if (roll < 0.78) {
      // Diagonal sweep across lanes
      const dir = primaryLaneIdx === 0 ? 1 : primaryLaneIdx === 2 ? -1 : Math.random() < 0.5 ? 1 : -1;
      for (let i = 0; i < 5; i++) {
        const lane = Math.max(0, Math.min(2, primaryLaneIdx + Math.round((i / 4) * dir)));
        this.addCoin(LANE_CENTERS[lane], startZ - i * 3.6);
      }
    } else {
      // Double-lane bonus strip
      const laneA = LANE_CENTERS[primaryLaneIdx];
      const laneB = LANE_CENTERS[(primaryLaneIdx + 1) % 3];
      for (let i = 0; i < 3; i++) {
        this.addCoin(laneA, startZ - i * 3.2);
        this.addCoin(laneB, startZ - i * 3.2);
      }
    }
  }

  private addCoin(laneX: number, z: number): void {
    const mesh = createCoinMesh(this.coinFaceTexture, this.sharedCoinRimMat, this.sharedCoinFaceMat);
    const baseY = 1.08;
    mesh.position.set(laneX, baseY, z);
    this.scene.add(mesh);
    this.coins.push({
      mesh,
      laneX,
      baseY,
      z,
      phase: z * 0.14,
      collected: false,
    });
  }

  private addObstacle(laneX: number, z: number, allowMoving: boolean): void {
    const isTraffic = allowMoving && Math.random() < this.levelConfig.movingTrafficChance;
    let mesh: THREE.Group;
    let kind: ObstacleEntity['kind'];
    let halfWidth = 1.15;
    let halfLength = 0.65;
    let forwardSpeed = 0;

    if (isTraffic) {
      kind = 'traffic';
      const color = TRAFFIC_COLORS[Math.floor(Math.random() * TRAFFIC_COLORS.length)];
      mesh = createTrafficCar(color, this.shadowTexture);
      halfWidth = 0.96;
      halfLength = 2.05;
      forwardSpeed = 12 + Math.random() * 6;
    } else {
      const pick = Math.random();
      if (pick < 0.36) {
        kind = 'barrier';
        mesh = createRoadBarrier(this.hazardTexture, this.shadowTexture);
        halfWidth = 1.28;
        halfLength = 0.52;
      } else if (pick < 0.72) {
        kind = 'cones';
        mesh = createConeCluster(this.shadowTexture);
        halfWidth = 1.08;
        halfLength = 0.6;
      } else {
        kind = 'jersey';
        mesh = createJerseyBarrier(this.shadowTexture);
        halfWidth = 1.26;
        halfLength = 0.58;
      }
    }

    mesh.position.set(laneX, 0, z);
    this.scene.add(mesh);
    this.obstacles.push({
      mesh,
      kind,
      laneX,
      z,
      halfWidth,
      halfLength,
      forwardSpeed,
      hit: false,
    });
  }

  private populateAhead(): void {
    const remainingToFinish = this.levelConfig.targetDistance - this.distanceTraveled;
    // Spawn finish gate when we get close to the target distance
    if (!this.finishSpawned && remainingToFinish <= 155) {
      this.finishSpawned = true;
      this.gateZ = -remainingToFinish;
      this.finishGateTexture = createFinishBannerTexture(this.level, this.maxAnisotropy);
      this.finishGate = createFinishGate(this.finishGateTexture);
      this.finishGate.position.set(0, 0, this.gateZ);
      this.scene.add(this.finishGate);
    }

    const horizonLimit = this.finishSpawned ? Math.max(-175, this.gateZ + 22) : -175;
    while (this.spawnZCursor > horizonLimit) {
      const laneIndices = [0, 1, 2];
      // Shuffle lanes
      for (let i = laneIndices.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const tmp = laneIndices[i];
        laneIndices[i] = laneIndices[j];
        laneIndices[j] = tmp;
      }

      const safeLane = laneIndices[0];
      const obsLane1 = laneIndices[1];
      const obsLane2 = laneIndices[2];

      // Always keep at least 1 clear lane filled with inviting golden coins!
      this.addObstacle(LANE_CENTERS[obsLane1], this.spawnZCursor, this.level >= 2);
      if (Math.random() < this.levelConfig.doubleObstacleChance) {
        this.addObstacle(LANE_CENTERS[obsLane2], this.spawnZCursor - 1.5, this.level >= 3);
      }

      this.spawnCoinPattern(this.spawnZCursor + 5.5, safeLane);

      // Spawn glowing 3D red fuel jerry-can periodically (more often when fuel is low!)
      this.fuelSpawnDist += this.levelConfig.obstacleInterval;
      const fuelThreshold = this.fuel < 45 ? 58 : 88;
      if (this.fuelSpawnDist >= fuelThreshold) {
        this.fuelSpawnDist = 0;
        const canMesh = createFuelCan(this.shadowTexture);
        const canY = 1.05;
        const canZ = this.spawnZCursor - 6.5;
        canMesh.position.set(LANE_CENTERS[safeLane], canY, canZ);
        this.scene.add(canMesh);
        this.fuelCans.push({
          mesh: canMesh,
          laneX: LANE_CENTERS[safeLane],
          baseY: canY,
          z: canZ,
          phase: Math.random() * Math.PI * 2,
          collected: false,
        });
      }

      this.spawnZCursor -= this.levelConfig.obstacleInterval * (0.92 + Math.random() * 0.25);
    }
  }

  public startLevel(levelNum: number, resetRunCoins = false, bossMode = false): void {
    this.sound.unlock();
    this.sound.playClick(true);
    this.isBossRace = bossMode;
    this.bossWon = false;
    this.level = Math.max(1, Math.min(TOTAL_LEVELS, Math.floor(levelNum)));
    this.levelConfig = getLevelConfig(this.level);
    this.applyLevelTheme(this.levelConfig.theme);
    this.sound.setCountryMusic(this.levelConfig.theme, true);
    this.clearDynamicEntities();

    this.carX = 0;
    this.carVelX = 0;
    this.carRoll = 0;
    this.steerAngle = 0;
    this.steerAngleDeg = 0;
    this.driveMode = 'D';
    this.gear = 1;
    this.lastAutoGear = 1;
    this.braking = false;
    this.rpm = 0.35;
    this.currentSpeed = this.levelConfig.baseSpeed * 0.55;
    this.distanceTraveled = 0;
    this.spawnZCursor = -42;
    this.levelCoins = 0;
    this.outOfFuel = false;
    this.fuelSpawnDist = 35;

    // Apply owned Shop consumables on fresh run / boss race
    if (resetRunCoins) {
      this.runCoins = 0;
      this.shields = MAX_SHIELDS + (this.save.ownedBoosts.shieldPack > 0 ? 1 : 0);
      if (this.save.ownedBoosts.shieldPack > 0) this.save.ownedBoosts.shieldPack -= 1;

      this.boostCharge = this.save.ownedBoosts.turboStart > 0 ? 100 : 50;
      if (this.save.ownedBoosts.turboStart > 0) this.save.ownedBoosts.turboStart -= 1;

      this.fuel = 100;
      if (this.save.ownedBoosts.fuelPack > 0) {
        this.fuel = 100;
        this.save.ownedBoosts.fuelPack -= 1;
      }

      this.magnetActive = this.save.ownedBoosts.coinMagnet > 0;
      if (this.save.ownedBoosts.coinMagnet > 0) this.save.ownedBoosts.coinMagnet -= 1;
      persistSaveData(this.save);
    } else {
      // Restore 1 shield & +30% fuel between levels
      this.shields = Math.min(MAX_SHIELDS + 1, this.shields + 1);
      this.boostCharge = Math.min(100, this.boostCharge + 25);
      this.fuel = Math.min(100, this.fuel + 30);
    }

    if (bossMode) {
      const bossIdx = this.save.bossesDefeated % BOSS_NAMES.length;
      this.bossName = BOSS_NAMES[bossIdx];
      this.bossDistance = 14; // Starts slightly ahead of player
      this.bossX = LANE_CENTERS[2];
      this.bossTargetX = LANE_CENTERS[2];
      this.bossWeaveTimer = 1.6;
      const bossSkin =
        CAR_SKINS.find((c) => c.id === (bossIdx % 2 === 0 ? 'sc-vaykun' : 'sc-diablo')) ??
        CAR_SKINS[CAR_SKINS.length - 1];
      this.bossRig = createPlayerCar(bossSkin, this.shadowTexture, bossIdx % 2 === 0 ? '#7f1d1d' : '#111827');
      this.bossRig.root.position.set(this.bossX, 0, -this.bossDistance);
      this.scene.add(this.bossRig.root);
    }

    this.combo = 0;
    this.comboTimer = 0;
    this.invulnTimer = 0.6;
    this.boosting = false;
    this.inputLeft = false;
    this.inputRight = false;
    this.inputBoost = false;
    this.wheelSteerActive = false;
    this.wheelSteerInput = 0;
    this.pointerSteer = 0;
    this.pointerTargetActive = false;

    this.garagePad.visible = false;
    this.garageShowroom.visible = false;
    if (this.hubWorld) this.hubWorld.root.visible = false;
    this.roadMesh.visible = true;
    this.sceneryGroup.visible = true;
    this.skyMesh.visible = true;
    this.playerRig.root.position.set(0, 0, 0);
    this.playerRig.root.rotation.set(0, 0, 0);
    this.playerRig.root.visible = true;

    this.phase = 'playing';
    this.syncCockpitVisibility();
    this.populateAhead();
    this.emitHud(true);
  }

  public startNewGame(): void {
    this.startLevel(1, true, false);
  }

  public startBossRace(): void {
    this.startLevel(Math.max(1, this.save.highestLevel), true, true);
  }

  public startSelectedLevel(levelNum: number): void {
    const safe = Math.max(1, Math.min(TOTAL_LEVELS, Math.floor(levelNum)));
    this.startLevel(safe, true, isBossLevel(safe));
  }

  public nextLevel(): void {
    const next = Math.min(TOTAL_LEVELS, this.level + 1);
    this.startLevel(next, false, isBossLevel(next));
  }

  public restartCurrentLevel(): void {
    this.startLevel(this.level, this.shields <= 0, this.isBossRace);
  }

  public togglePause(): void {
    if (this.phase === 'playing') {
      this.phase = 'paused';
      this.sound.playClick(false);
      this.sound.updateEngine(false, 0, false);
      this.sound.stopMusic();
      this.inputLeft = false;
      this.inputRight = false;
      this.inputBoost = false;
      this.emitHud(true);
    } else if (this.phase === 'paused') {
      this.phase = 'playing';
      this.lastTime = performance.now();
      this.sound.playClick(true);
      this.sound.setCountryMusic(this.levelConfig.theme, true);
      this.emitHud(true);
    }
  }

  public goToMenu(): void {
    this.sound.playClick(false);
    this.sound.updateEngine(false, 0, false);
    this.sound.stopMusic();
    this.clearDynamicEntities();
    this.phase = 'menu';
    this.garagePad.visible = false;
    this.garageShowroom.visible = false;
    if (this.hubWorld) this.hubWorld.root.visible = false;
    this.roadMesh.visible = true;
    this.sceneryGroup.visible = true;
    this.skyMesh.visible = true;
    this.applyLevelTheme(this.levelConfig.theme);
    this.carX = 0;
    this.carVelX = 0;
    this.playerRig.root.position.set(0, 0, 0);
    this.playerRig.root.rotation.set(0, 0, 0);
    this.playerRig.root.visible = true;
    // Ensure equipped car is shown
    const equipped = CAR_SKINS.find((c) => c.id === this.save.selectedCarId) ?? CAR_SKINS[0];
    this.previewCarId = equipped.id;
    this.rebuildPlayerCar(equipped);
    this.syncCockpitVisibility();
    this.emitHud(true);
  }

  public openGarage(): void {
    this.sound.unlock();
    this.sound.playClick(true);
    this.sound.updateEngine(false, 0, false);
    this.sound.stopMusic();
    this.clearDynamicEntities();
    this.phase = 'garage';
    this.garageAngle = HERO_FRONT_ANGLE;
    this.garageOrbitTime = 0;
    this.carX = 0;
    this.playerRig.root.position.set(0, 0.08, 0);
    this.playerRig.root.rotation.set(0, this.garageAngle, 0);
    this.playerRig.root.visible = true;
    this.garagePad.visible = true;
    this.garageShowroom.visible = true;
    if (this.hubWorld) this.hubWorld.root.visible = false;
    this.roadMesh.visible = false;
    this.sceneryGroup.visible = false;
    this.skyMesh.visible = false;
    this.scene.background = new THREE.Color('#0c1b36');
    this.scene.fog = null;
    this.sunLight.color.set('#ffffff');
    this.sunLight.intensity = 2.6;
    this.hemiLight.color.set('#bfdbfe');
    this.hemiLight.groundColor.set('#1e3a8a');
    this.hemiLight.intensity = 1.35;
    this.rimLight.intensity = 1.5;
    this.previewCarId = this.save.selectedCarId;
    const skin = CAR_SKINS.find((c) => c.id === this.previewCarId) ?? CAR_SKINS[0];
    this.rebuildPlayerCar(skin);
    this.syncCockpitVisibility();
    this.emitHud(true);
  }

  public openHub(): void {
    this.sound.unlock();
    this.sound.playClick(true);
    this.sound.updateEngine(false, 0, false);
    this.sound.stopMusic();
    this.clearDynamicEntities();
    this.phase = 'hub';
    this.garagePad.visible = false;
    this.garageShowroom.visible = false;
    this.roadMesh.visible = false;
    this.sceneryGroup.visible = false;
    this.skyMesh.visible = false;
    this.playerRig.root.visible = false;
    this.scene.background = new THREE.Color('#0f172a');
    this.scene.fog = new THREE.FogExp2('#0f172a', 0.012);
    this.sunLight.color.set('#f8fafc');
    this.sunLight.intensity = 2.2;
    this.hemiLight.color.set('#dbeafe');
    this.hemiLight.groundColor.set('#1e293b');
    this.hemiLight.intensity = 1.45;
    this.rimLight.intensity = 1.3;

    if (this.hubWorld) {
      const equipped = CAR_SKINS.find((c) => c.id === this.save.selectedCarId) ?? CAR_SKINS[0];
      this.hubWorld.syncEquippedCar(equipped, this.save.customPaints[equipped.id]);
      this.hubWorld.root.visible = true;
      // Restore player's last saved position inside Garage / Shop!
      this.hubPos.set(
        THREE.MathUtils.clamp(this.save.hubPosX ?? -1.5, this.hubWorld.minX, this.hubWorld.maxX),
        Math.max(0, this.save.hubPosY ?? 0),
        THREE.MathUtils.clamp(this.save.hubPosZ ?? 7.2, this.hubWorld.minZ, this.hubWorld.maxZ),
      );
      this.hubVelY = 0;
      this.hubGrounded = true;
      this.hubYaw = this.save.hubYaw ?? 0;
      this.hubPitch = 0.24;
      this.hubFacing = Math.PI - this.hubYaw;
      this.hubWorld.avatar.root.position.copy(this.hubPos);
      this.hubWorld.avatar.root.rotation.y = this.hubFacing;
      this.hubWorld.avatar.sword.visible = this.swordEquipped;
      this.hubPrompt = this.hubWorld.findNearbyPrompt(
        this.hubPos.x,
        this.hubPos.z,
        this.save.unlockedCarIds,
      );
      this.hubZone = this.hubWorld.getZone(this.hubPos.x, this.hubPos.y);
    }
    this.save.lastPhase = 'hub';
    this.hubMoveX = 0;
    this.hubMoveY = 0;
    this.syncCockpitVisibility();
    this.emitHud(true);
  }

  public toggleSword(): void {
    this.sound.unlock();
    this.swordEquipped = !this.swordEquipped;
    if (this.hubWorld) {
      this.hubWorld.avatar.sword.visible = this.swordEquipped;
    }
    this.sound.playClick(this.swordEquipped);
    this.emitHud(true);
  }

  public toggleAutoSword(): void {
    this.sound.unlock();
    this.autoSword = !this.autoSword;
    if (this.autoSword && !this.swordEquipped) {
      this.swordEquipped = true;
      if (this.hubWorld) this.hubWorld.avatar.sword.visible = true;
    }
    this.sound.playClick(this.autoSword);
    this.emitHud(true);
  }

  public triggerHubAttack(): void {
    if (this.phase !== 'hub' || !this.hubWorld) return;
    if (this.attackTimer > 0.12) return;
    this.sound.unlock();
    this.attackTimer = 0.34;
    this.sound.playSwordSlash(this.swordEquipped);
    this.hubWorld.avatar.slashArc.visible = this.swordEquipped;

    const hitCrate = this.hubWorld.tryHitCrate(
      this.hubPos.x,
      this.hubPos.y,
      this.hubPos.z,
      this.swordEquipped ? 3.2 : 2.3,
    );
    if (hitCrate) {
      this.save.totalCoins += 10;
      this.save.totalCoinsCollected += 10;
      persistSaveData(this.save, this.activeSaveSlot);
      this.sound.playCoin(this.combo + 1);
      this.spawnBurst(hitCrate.x, hitCrate.y + 0.8, hitCrate.z, 0xfacc15, 16, 8);
      this.emitHud(true);
    }
  }

  public saveGame(slot?: number): void {
    const targetSlot = slot ?? this.activeSaveSlot;
    this.activeSaveSlot = targetSlot;
    setActiveSlot(targetSlot);
    if (this.phase === 'hub') {
      this.save.hubPosX = this.hubPos.x;
      this.save.hubPosY = this.hubPos.y;
      this.save.hubPosZ = this.hubPos.z;
      this.save.hubYaw = this.hubYaw;
      this.save.lastPhase = 'hub';
    }
    persistSaveData(this.save, targetSlot);
    this.sound.unlock();
    this.sound.playClick(true);
    this.emitHud(true);
  }

  public loadGameSlot(slot: number): void {
    this.activeSaveSlot = slot;
    setActiveSlot(slot);
    this.save = loadSaveData(slot);
    this.sound.setMuted(this.save.muted);
    const equipped = CAR_SKINS.find((c) => c.id === this.save.selectedCarId) ?? CAR_SKINS[0];
    this.previewCarId = equipped.id;
    this.rebuildPlayerCar(equipped);
    this.sound.unlock();
    this.sound.playLevelComplete();
    this.openHub();
  }

  public deleteGameSlot(slot: number): void {
    deleteSaveSlot(slot);
    if (slot === this.activeSaveSlot) {
      this.save = getDefaultSave();
      const starter = CAR_SKINS[0];
      this.previewCarId = starter.id;
      this.rebuildPlayerCar(starter);
    }
    this.sound.playClick(false);
    this.emitHud(true);
  }

  public continueFromSave(): void {
    this.save = loadSaveData(this.activeSaveSlot);
    const equipped = CAR_SKINS.find((c) => c.id === this.save.selectedCarId) ?? CAR_SKINS[0];
    this.previewCarId = equipped.id;
    this.rebuildPlayerCar(equipped);
    this.openHub();
  }

  public setHubMove(x: number, y: number): void {
    this.hubMoveX = THREE.MathUtils.clamp(x, -1, 1);
    this.hubMoveY = THREE.MathUtils.clamp(y, -1, 1);
  }

  public hubJump(): void {
    if (this.phase !== 'hub' || !this.hubGrounded) return;
    this.sound.unlock();
    this.sound.playJump();
    this.hubVelY = 7.4;
    this.hubGrounded = false;
  }

  public hubInteract(): void {
    if (this.phase !== 'hub' || !this.hubWorld) return;
    this.sound.unlock();
    const prompt = this.hubWorld.findNearbyPrompt(
      this.hubPos.x,
      this.hubPos.z,
      this.save.unlockedCarIds,
    );
    if (!prompt) {
      // Default helpful action: if player presses Enter near nothing, open the 36-car Garage selector!
      this.openGarage();
      return;
    }
    if (prompt.kind === 'car') {
      if (this.save.unlockedCarIds.includes(prompt.id)) {
        this.save.selectedCarId = prompt.id;
        persistSaveData(this.save);
        this.startNewGame();
      } else {
        this.openGarage();
        this.previewCar(prompt.id);
      }
    } else if (prompt.kind === 'shop') {
      this.buyShopItem(prompt.id as keyof OwnedBoosts);
    }
  }

  public previewCar(carId: string): void {
    const skin = CAR_SKINS.find((c) => c.id === carId);
    if (!skin) return;
    this.sound.playClick(false);
    this.previewCarId = skin.id;
    this.garageAngle = HERO_FRONT_ANGLE;
    this.garageOrbitTime = 0;
    this.rebuildPlayerCar(skin);
    this.playerRig.root.position.set(0, this.phase === 'garage' ? 0.08 : 0, 0);
    this.playerRig.root.rotation.y = this.garageAngle;
    this.emitHud(true);
  }

  public buyOrEquipPreviewCar(): boolean {
    const skin = CAR_SKINS.find((c) => c.id === this.previewCarId);
    if (!skin) return false;
    const unlocked = this.save.unlockedCarIds.includes(skin.id);
    if (unlocked) {
      this.save.selectedCarId = skin.id;
      persistSaveData(this.save);
      this.sound.playClick(true);
      this.emitHud(true);
      return true;
    }
    if (this.save.totalCoins >= skin.price) {
      this.save.totalCoins -= skin.price;
      this.save.unlockedCarIds = [...this.save.unlockedCarIds, skin.id];
      this.save.selectedCarId = skin.id;
      persistSaveData(this.save);
      this.sound.playLevelComplete();
      this.spawnBurst(0, 1.4, 0, 0xfbbf24, 24, 9);
      this.emitHud(true);
      return true;
    }
    this.sound.playCrash(false);
    return false;
  }

  public setCustomPaint(carId: string, colorHex: string): void {
    const skin = CAR_SKINS.find((c) => c.id === carId);
    if (!skin) return;
    this.sound.unlock();
    this.sound.playClick(true);
    this.save.customPaints = { ...this.save.customPaints, [carId]: colorHex };
    persistSaveData(this.save);
    if (this.previewCarId === carId) {
      this.rebuildPlayerCar(skin);
      this.playerRig.root.position.set(0, this.phase === 'garage' ? 0.08 : 0, 0);
      this.playerRig.root.rotation.y = this.garageAngle;
    }
    // Invalidate & re-render thumbnail for the repainted car
    this.thumbQueue.push(carId);
    this.emitHud(true);
  }

  public setThumbnailListener(cb: (carId: string, dataUrl: string) => void): void {
    this.onThumbnail = cb;
  }

  public queueThumbnails(carIds: string[]): void {
    for (const id of carIds) {
      const hex = this.save.customPaints[id] ?? '';
      const key = `${id}|${hex}`;
      const cached = this.thumbCache.get(key);
      if (cached) {
        this.onThumbnail?.(id, cached);
      } else if (!this.thumbQueue.includes(id)) {
        this.thumbQueue.push(id);
      }
    }
  }

  private renderNextThumbnail(): void {
    if (!this.renderer || this.thumbQueue.length === 0) return;
    const carId = this.thumbQueue.shift()!;
    const skin = CAR_SKINS.find((c) => c.id === carId);
    if (!skin) return;

    const customHex = this.save.customPaints[carId] ?? '';
    const cacheKey = `${carId}|${customHex}`;
    if (this.thumbCache.has(cacheKey)) {
      this.onThumbnail?.(carId, this.thumbCache.get(cacheKey)!);
      return;
    }

    if (!this.thumbCanvas) {
      this.thumbCanvas = document.createElement('canvas');
      this.thumbCanvas.width = 240;
      this.thumbCanvas.height = 126;
    }
    const ctx = this.thumbCanvas.getContext('2d');
    if (!ctx) return;

    // Save current scene visibility
    const prevPlayerVis = this.playerRig.root.visible;
    const prevPadVis = this.garagePad.visible;
    const prevShowroomVis = this.garageShowroom.visible;
    const prevSceneryVis = this.sceneryGroup.visible;
    const prevRoadVis = this.roadMesh.visible;
    const prevSkyVis = this.skyMesh.visible;
    const prevBg = this.scene.background;
    const prevFog = this.scene.fog;

    const tempRig = createPlayerCar(skin, this.shadowTexture, customHex || undefined);
    tempRig.root.position.set(0, 0.08, 0);
    // Heroic FRONT 3/4 view matching all 6 reference garage screenshots!
    tempRig.root.rotation.y = HERO_FRONT_ANGLE;
    this.scene.add(tempRig.root);

    this.playerRig.root.visible = false;
    this.garagePad.visible = true;
    this.garageShowroom.visible = true;
    this.sceneryGroup.visible = false;
    this.roadMesh.visible = false;
    this.skyMesh.visible = false;
    this.scene.background = new THREE.Color('#0c1b36');
    this.scene.fog = null;

    const dims = skin.dimensions;
    const dist = 5.2 + Math.max(dims.scaleZ, dims.scaleX) * 0.92;
    this.thumbCam.position.set(0.18, 1.38 + dims.scaleY * 0.36 + dims.rideHeight * 0.55, dist);
    this.thumbCam.lookAt(0, 0.62 + dims.rideHeight * 0.7 + (dims.scaleY - 0.9) * 0.45, 0);

    this.renderer.render(this.scene, this.thumbCam);
    ctx.drawImage(this.renderer.domElement, 0, 0, this.thumbCanvas.width, this.thumbCanvas.height);
    const dataUrl = this.thumbCanvas.toDataURL('image/jpeg', 0.86);
    this.thumbCache.set(cacheKey, dataUrl);
    this.onThumbnail?.(carId, dataUrl);

    // Restore scene state cleanly before main frame draw
    this.scene.remove(tempRig.root);
    tempRig.dispose();
    this.playerRig.root.visible = prevPlayerVis;
    this.garagePad.visible = prevPadVis;
    this.garageShowroom.visible = prevShowroomVis;
    this.sceneryGroup.visible = prevSceneryVis;
    this.roadMesh.visible = prevRoadVis;
    this.skyMesh.visible = prevSkyVis;
    this.scene.background = prevBg;
    this.scene.fog = prevFog;
  }

  private getMissionProgress(stat: 'coins' | 'level' | 'combo' | 'boss' | 'cars'): number {
    if (stat === 'coins') return this.save.totalCoinsCollected;
    if (stat === 'level') return this.save.highestLevel;
    if (stat === 'combo') return this.save.maxCombo;
    if (stat === 'boss') return this.save.bossesDefeated;
    return this.save.unlockedCarIds.length;
  }

  public claimMission(id: string): boolean {
    const m = MISSIONS.find((x) => x.id === id);
    if (!m || this.save.claimedMissionIds.includes(id)) return false;
    if (this.getMissionProgress(m.stat) < m.target) return false;
    this.save.claimedMissionIds = [...this.save.claimedMissionIds, id];
    this.save.totalCoins += m.reward;
    persistSaveData(this.save);
    this.sound.playLevelComplete();
    this.emitHud(true);
    return true;
  }

  public claimAchievement(id: string): boolean {
    const a = ACHIEVEMENTS.find((x) => x.id === id);
    if (!a || this.save.claimedAchievementIds.includes(id)) return false;
    if (this.getMissionProgress(a.stat) < a.target) return false;
    this.save.claimedAchievementIds = [...this.save.claimedAchievementIds, id];
    this.save.totalCoins += a.reward;
    persistSaveData(this.save);
    this.sound.playLevelComplete();
    this.emitHud(true);
    return true;
  }

  public claimDailyReward(): number {
    const today = getTodayKey();
    if (this.save.lastDailyClaimDay === today) return 0;
    const reward = 100 + Math.min(this.save.dailyStreak, 6) * 25;
    this.save.lastDailyClaimDay = today;
    this.save.dailyStreak += 1;
    this.save.totalCoins += reward;
    persistSaveData(this.save);
    this.sound.playLevelComplete();
    this.emitHud(true);
    return reward;
  }

  public buyShopItem(id: keyof OwnedBoosts): boolean {
    const item = SHOP_ITEMS.find((x) => x.id === id);
    if (!item || this.save.totalCoins < item.price) {
      this.sound.playCrash(false);
      return false;
    }
    this.save.totalCoins -= item.price;
    this.save.ownedBoosts = {
      ...this.save.ownedBoosts,
      [id]: (this.save.ownedBoosts[id] ?? 0) + 1,
    };
    persistSaveData(this.save);
    this.sound.playClick(true);
    this.emitHud(true);
    return true;
  }

  public resetProgress(): void {
    this.save = getDefaultSave();
    persistSaveData(this.save);
    const starter = CAR_SKINS[0];
    this.previewCarId = starter.id;
    this.rebuildPlayerCar(starter);
    this.emitHud(true);
  }

  public toggleMute(): void {
    this.sound.unlock();
    this.save.muted = !this.save.muted;
    this.sound.setMuted(this.save.muted);
    persistSaveData(this.save);
    if (!this.save.muted) this.sound.playClick(true);
    this.emitHud(true);
  }

  private syncCockpitVisibility(): void {
    if (!this.playerRig) return;
    const showPov =
      this.cameraMode === 'pov' && (this.phase === 'playing' || this.phase === 'paused');
    this.playerRig.cockpitGroup.visible = showPov;
    this.playerRig.povHideMeshes.forEach((m) => {
      m.visible = !showPov;
    });
  }

  public toggleCameraMode(): void {
    this.sound.unlock();
    this.cameraMode = this.cameraMode === 'chase' ? 'pov' : 'chase';
    this.sound.playClick(true);
    this.syncCockpitVisibility();
    this.emitHud(true);
  }

  public setWheelSteer(norm: number, active: boolean): void {
    this.sound.unlock();
    this.wheelSteerActive = active;
    this.wheelSteerInput = active ? THREE.MathUtils.clamp(norm, -1, 1) : 0;
  }

  public setDriveMode(mode: DriveMode): void {
    this.sound.unlock();
    if (this.driveMode === mode) return;
    this.driveMode = mode;
    if (mode === 'D') {
      this.gear = this.lastAutoGear >= 1 ? this.lastAutoGear as GearValue : 1;
      this.sound.playGearShift(1);
    } else if (mode === 'R') {
      this.gear = 'R';
      this.sound.playGearShift(-1);
    } else if (mode === 'N') {
      this.gear = 'N';
      this.sound.playGearShift(0);
    } else {
      this.gear = 'P';
      this.sound.playGearShift(-1);
    }
    this.emitHud(true);
  }

  public setBraking(active: boolean): void {
    this.sound.unlock();
    if (active && !this.braking && Math.abs(this.currentSpeed) > 10 && this.brakeSoundCooldown <= 0) {
      this.sound.playBrake();
      this.brakeSoundCooldown = 0.55;
    }
    this.braking = active;
  }

  public toggleSteerMode(): void {
    this.sound.unlock();
    this.save.steerMode = this.save.steerMode === 'wheel' ? 'buttons' : 'wheel';
    persistSaveData(this.save);
    this.sound.playClick(true);
    this.emitHud(true);
  }

  public setGear(nextGear: GearValue): void {
    this.sound.unlock();
    if (this.gear === nextGear) return;
    this.gear = nextGear;
    if (nextGear === 'P' || nextGear === 'R' || nextGear === 'N') {
      this.driveMode = nextGear;
    } else {
      this.driveMode = 'D';
      this.lastAutoGear = nextGear;
    }
    const numeric = typeof nextGear === 'number' ? nextGear : nextGear === 'R' ? -1 : 0;
    this.sound.playGearShift(numeric);
    this.emitHud(true);
  }

  public shiftGear(dir: 'up' | 'down'): void {
    const idx = GEAR_ORDER.indexOf(this.gear);
    if (dir === 'up' && idx < GEAR_ORDER.length - 1) {
      this.setGear(GEAR_ORDER[idx + 1]);
    } else if (dir === 'down' && idx > 0) {
      this.setGear(GEAR_ORDER[idx - 1]);
    }
  }

  public setTouchSteer(dir: 'left' | 'right', active: boolean): void {
    this.sound.unlock();
    if (dir === 'left') this.inputLeft = active;
    if (dir === 'right') this.inputRight = active;
  }

  public setTouchBoost(active: boolean): void {
    this.sound.unlock();
    if (active && !this.inputBoost && this.boostCharge >= 20 && this.phase === 'playing') {
      this.sound.playBoost();
    }
    this.inputBoost = active;
  }

  public handleCanvasPointerDown(clientX: number, pointerId: number, clientY = 0): void {
    if (this.phase === 'hub') {
      this.sound.unlock();
      if (this.hubOrbitPointerId !== null) return;
      this.hubOrbitPointerId = pointerId;
      this.hubLastPointerX = clientX;
      this.hubLastPointerY = clientY;
      return;
    }
    if (this.phase !== 'playing') return;
    this.sound.unlock();
    if (this.pointerActiveId !== null) return;
    this.pointerActiveId = pointerId;
    this.pointerStartX = clientX;
    this.pointerTargetActive = true;
    const width = Math.max(1, this.container.clientWidth);
    const norm = (clientX - width / 2) / (width * 0.38);
    this.pointerSteer = THREE.MathUtils.clamp(norm, -1, 1);
  }

  public handleCanvasPointerMove(clientX: number, pointerId: number, clientY = 0): void {
    if (this.phase === 'hub' && this.hubOrbitPointerId === pointerId) {
      const dx = clientX - this.hubLastPointerX;
      const dy = clientY - this.hubLastPointerY;
      this.hubLastPointerX = clientX;
      this.hubLastPointerY = clientY;
      this.hubYaw -= dx * 0.0085;
      this.hubPitch = THREE.MathUtils.clamp(this.hubPitch + dy * 0.0055, -0.05, 0.72);
      return;
    }
    if (this.phase !== 'playing' || this.pointerActiveId !== pointerId) return;
    const width = Math.max(1, this.container.clientWidth);
    const dragDelta = (clientX - this.pointerStartX) / (width * 0.16);
    if (Math.abs(dragDelta) > 0.08) {
      this.pointerSteer = THREE.MathUtils.clamp(dragDelta, -1, 1);
    } else {
      const norm = (clientX - width / 2) / (width * 0.38);
      this.pointerSteer = THREE.MathUtils.clamp(norm, -1, 1);
    }
  }

  public handleCanvasPointerUp(pointerId: number): void {
    if (this.hubOrbitPointerId === pointerId) {
      this.hubOrbitPointerId = null;
    }
    if (this.pointerActiveId === pointerId) {
      this.pointerActiveId = null;
      this.pointerTargetActive = false;
      this.pointerSteer = 0;
    }
  }

  private handleKeyDown(e: KeyboardEvent): void {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].includes(e.key)) {
      e.preventDefault();
    }
    if (this.phase === 'hub') {
      if (e.key === 'w' || e.key === 'W' || e.key === 'ArrowUp') this.hubKeyW = true;
      else if (e.key === 's' || e.key === 'S' || e.key === 'ArrowDown') this.hubKeyS = true;
      else if (e.key === 'a' || e.key === 'A' || e.key === 'ArrowLeft') this.hubKeyA = true;
      else if (e.key === 'd' || e.key === 'D' || e.key === 'ArrowRight') this.hubKeyD = true;
      else if (e.key === 'Shift') this.hubSprint = true;
      else if (e.key === ' ' && !e.repeat) this.hubJump();
      else if ((e.key === 'e' || e.key === 'E' || e.key === 'f' || e.key === 'F') && !e.repeat) {
        this.hubInteract();
      }
      return;
    }
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
      this.sound.unlock();
      this.inputLeft = true;
    } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
      this.sound.unlock();
      this.inputRight = true;
    } else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W' || e.key === ' ') {
      if (this.phase === 'playing' && !this.inputBoost && this.boostCharge >= 20) {
        this.sound.playBoost();
      }
      this.inputBoost = true;
    } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S' || e.key === 'b' || e.key === 'B') {
      if (this.phase === 'playing') this.setBraking(true);
    } else if ((e.key === 'e' || e.key === 'E' || e.key === 'Shift') && !e.repeat) {
      if (this.phase === 'playing') this.shiftGear('up');
    } else if ((e.key === 'q' || e.key === 'Q') && !e.repeat) {
      if (this.phase === 'playing') this.shiftGear('down');
    } else if ((e.key === 'c' || e.key === 'C') && !e.repeat) {
      if (this.phase === 'playing' || this.phase === 'paused') this.toggleCameraMode();
    } else if (e.key === '1' && !e.repeat && this.phase === 'playing') {
      this.setGear(1);
    } else if (e.key === '2' && !e.repeat && this.phase === 'playing') {
      this.setGear(2);
    } else if (e.key === '3' && !e.repeat && this.phase === 'playing') {
      this.setGear(3);
    } else if (e.key === '4' && !e.repeat && this.phase === 'playing') {
      this.setGear(4);
    } else if (e.key === '5' && !e.repeat && this.phase === 'playing') {
      this.setGear(5);
    } else if ((e.key === 'r' || e.key === 'R') && !e.repeat && this.phase === 'playing') {
      this.setDriveMode('R');
    } else if ((e.key === 'n' || e.key === 'N') && !e.repeat && this.phase === 'playing') {
      this.setDriveMode('N');
    } else if ((e.key === 'Escape' || e.key === 'p' || e.key === 'P') && !e.repeat) {
      if (this.phase === 'playing' || this.phase === 'paused') {
        this.togglePause();
      }
    }
  }

  private handleKeyUp(e: KeyboardEvent): void {
    if (e.key === 'w' || e.key === 'W' || e.key === 'ArrowUp') {
      this.hubKeyW = false;
      this.inputBoost = false;
    } else if (e.key === 's' || e.key === 'S' || e.key === 'ArrowDown') {
      this.hubKeyS = false;
      this.setBraking(false);
    } else if (e.key === 'a' || e.key === 'A' || e.key === 'ArrowLeft') {
      this.hubKeyA = false;
      this.inputLeft = false;
    } else if (e.key === 'd' || e.key === 'D' || e.key === 'ArrowRight') {
      this.hubKeyD = false;
      this.inputRight = false;
    } else if (e.key === 'Shift') {
      this.hubSprint = false;
    } else if (e.key === ' ') {
      this.inputBoost = false;
    } else if (e.key === 'b' || e.key === 'B') {
      this.setBraking(false);
    }
  }

  private handleResize(): void {
    if (!this.renderer || this.disposed) return;
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  private handleContextLost(e: Event): void {
    e.preventDefault();
    this.cancelScheduledFrame();
    this.webglError = 'Graphics context was lost. Tap reload to continue.';
    this.emitHud(true);
  }

  private handleContextRestored(): void {
    this.webglError = null;
    this.lastTime = performance.now();
    this.scheduleNextFrame();
    this.emitHud(true);
  }

  private attachEvents(): void {
    window.addEventListener('resize', this.boundResize);
    window.addEventListener('keydown', this.boundKeyDown);
    window.addEventListener('keyup', this.boundKeyUp);
  }

  private cancelScheduledFrame(): void {
    if (this.isTimeoutId) {
      window.clearTimeout(this.frameId);
    } else {
      window.cancelAnimationFrame(this.frameId);
    }
    this.frameId = 0;
  }

  private scheduleNextFrame(): void {
    if (this.disposed) return;
    if (this.isSoftwareGl && this.renderer) {
      const gl = this.renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      gl.flush();
      const poll = () => {
        if (this.disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          this.isTimeoutId = true;
          this.frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          this.isTimeoutId = true;
          this.frameId = window.setTimeout(() => this.tick(), 80);
        }
      };
      this.isTimeoutId = true;
      this.frameId = window.setTimeout(poll, 5);
    } else {
      this.isTimeoutId = false;
      this.frameId = window.requestAnimationFrame(() => this.tick());
    }
  }

  private tick(): void {
    if (this.disposed || !this.renderer) return;
    const now = performance.now();
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;
    this.elapsed += dt;

    if (this.phase === 'playing') {
      this.stepGameplay(dt);
    } else if (this.phase === 'hub') {
      this.stepHub(dt);
    } else if (this.phase === 'menu') {
      this.stepMenuShowcase(dt);
    } else if (this.phase === 'garage') {
      this.stepGarageShowcase(dt);
    } else if (this.phase === 'levelComplete' || this.phase === 'gameOver') {
      this.stepParticles(dt);
      this.currentSpeed = THREE.MathUtils.damp(this.currentSpeed, 0, 2.2, dt);
      this.scrollWorld(dt, this.currentSpeed);
      this.updateCameraForResult(dt);
    }

    if (this.phase === 'garage' && this.thumbQueue.length > 0) {
      this.renderNextThumbnail();
    }
    this.renderer.render(this.scene, this.camera);
    this.scheduleNextFrame();
  }

  private scrollWorld(dt: number, speed: number): void {
    if (this.roadTexture) {
      this.roadTexture.offset.y += (speed * dt * 22) / ROAD_LEN;
    }
    if (this.terrainTexture) {
      this.terrainTexture.offset.y += (speed * dt * 18) / ROAD_LEN;
    }

    this.guardrailOffset = (this.guardrailOffset + speed * dt) % (36 * 6.5);
    this.updateGuardrailPosts(this.guardrailOffset);

    for (const prop of this.sceneryProps) {
      prop.z += speed * dt;
      if (prop.z > 24) {
        prop.z -= SCENERY_SPAN;
      }
      prop.mesh.position.z = prop.z;
    }
  }

  private stepMenuShowcase(dt: number): void {
    const cruiseSpeed = 16;
    this.scrollWorld(dt, cruiseSpeed);
    for (const spinner of this.playerRig.wheelSpinners) {
      spinner.rotation.x -= (cruiseSpeed * dt) / 0.4;
    }
    this.playerRig.root.position.set(0, Math.sin(this.elapsed * 3) * 0.018, 0);
    this.playerRig.root.rotation.set(0, 0, 0);
    // Pulsing blue nitro flame in the hero Main Menu shot
    const heroFlicker = 0.9 + Math.sin(this.elapsed * 32) * 0.25;
    this.playerRig.nitroFlames.forEach((f) => {
      f.visible = true;
      f.scale.set(0.95, 0.95, heroFlicker * 1.15);
    });

    // Gentle heroic showcase orbit behind & slightly right of the car
    const camX = 1.65 + Math.sin(this.elapsed * 0.35) * 1.6;
    const camZ = 7.4 + Math.cos(this.elapsed * 0.35) * 0.9;
    this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, camX, 3.0, dt);
    this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, 2.55, 3.0, dt);
    this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, camZ, 3.0, dt);
    this.camera.fov = THREE.MathUtils.damp(this.camera.fov, 54, 3.0, dt);
    this.camera.updateProjectionMatrix();
    this.camera.lookAt(0.45, 0.9, -4.0);
  }

  private stepGarageShowcase(dt: number): void {
    // Keep car angled heroically front-left with a smooth subtle showroom sway
    this.garageOrbitTime += dt;
    this.garageAngle = HERO_FRONT_ANGLE + Math.sin(this.garageOrbitTime * 0.52) * 0.42;
    this.playerRig.root.rotation.y = this.garageAngle;
    this.playerRig.root.position.set(0, 0.09, 0);
    this.playerRig.nitroFlames.forEach((f) => {
      f.visible = false;
    });
    this.stepParticles(dt);

    const dims = this.activeCarSkin.dimensions;
    const camDist = 6.2 + Math.max(dims.scaleZ, dims.scaleX) * 0.92;
    const targetY = 0.54 + dims.rideHeight * 0.8 + (dims.scaleY - 0.9) * 0.45;
    this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, 0.72, 4.5, dt);
    this.camera.position.y = THREE.MathUtils.damp(
      this.camera.position.y,
      1.62 + dims.scaleY * 0.36 + dims.rideHeight * 0.48,
      4.5,
      dt,
    );
    this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, camDist, 4.5, dt);
    this.camera.fov = THREE.MathUtils.damp(this.camera.fov, 43, 4.5, dt);
    this.camera.updateProjectionMatrix();
    this.camera.lookAt(0.55, targetY, 0);
  }

  private updateCameraForResult(dt: number): void {
    const camX = Math.sin(this.elapsed * 0.7) * 5.2;
    this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, camX, 2.4, dt);
    this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, 3.6, 2.4, dt);
    this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, 8.8, 2.4, dt);
    this.camera.lookAt(this.carX * 0.4, 0.9, -1.5);
  }

  private stepParticles(dt: number): void {
    for (const p of this.particles) {
      if (!p.active) continue;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        p.mesh.visible = false;
        continue;
      }
      p.vel.y -= 18 * dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      p.mesh.rotation.x += dt * 7;
      p.mesh.rotation.y += dt * 5;
      const ratio = 1 - p.life / p.maxLife;
      p.mesh.scale.setScalar(ratio * 1.1);
    }
  }

  private stepHub(dt: number): void {
    const hw = this.hubWorld;
    if (!hw) return;

    // Combine Joystick + WASD / Arrow keys relative to 360° camera yaw
    let ix = this.hubMoveX;
    let iy = this.hubMoveY;
    if (this.hubKeyA) ix -= 1;
    if (this.hubKeyD) ix += 1;
    if (this.hubKeyW) iy -= 1;
    if (this.hubKeyS) iy += 1;
    const len = Math.hypot(ix, iy);
    if (len > 1) {
      ix /= len;
      iy /= len;
    }

    const forwardX = -Math.sin(this.hubYaw);
    const forwardZ = -Math.cos(this.hubYaw);
    const rightX = Math.cos(this.hubYaw);
    const rightZ = -Math.sin(this.hubYaw);

    const worldX = rightX * ix + forwardX * -iy;
    const worldZ = rightZ * ix + forwardZ * -iy;
    const moveMag = Math.hypot(worldX, worldZ);
    const isRunning = this.hubSprint || moveMag > 0.78;
    const speed = isRunning ? 9.8 : 5.6;

    if (moveMag > 0.05) {
      this.hubPos.x += worldX * speed * dt;
      this.hubPos.z += worldZ * speed * dt;
      const targetFacing = Math.atan2(worldX, worldZ);
      let diff = targetFacing - this.hubFacing;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.hubFacing += diff * Math.min(1, dt * 12);
      this.hubWalkPhase += dt * (isRunning ? 13 : 8.5) * moveMag;
    }

    // Clamp player cleanly inside connected Garage + Shop walls
    this.hubPos.x = THREE.MathUtils.clamp(this.hubPos.x, hw.minX, hw.maxX);
    this.hubPos.z = THREE.MathUtils.clamp(this.hubPos.z, hw.minZ, hw.maxZ);

    // Stairs / Ramp / Upper Deck elevation + Jump gravity
    const floorY = hw.getFloorHeight(this.hubPos.x, this.hubPos.z);
    if (!this.hubGrounded || this.hubPos.y > floorY + 0.05) {
      this.hubVelY -= 20 * dt;
      this.hubPos.y += this.hubVelY * dt;
      if (this.hubPos.y <= floorY) {
        this.hubPos.y = floorY;
        this.hubVelY = 0;
        this.hubGrounded = true;
      }
    } else {
      this.hubPos.y = THREE.MathUtils.damp(this.hubPos.y, floorY, 18, dt);
      this.hubGrounded = true;
    }

    // Animate third-person character limbs + Sword swing + Foot Ring
    const swing = moveMag > 0.05 && this.hubGrounded ? Math.sin(this.hubWalkPhase) * (isRunning ? 0.85 : 0.55) : 0;
    hw.avatar.root.position.copy(this.hubPos);
    hw.avatar.root.rotation.y = this.hubFacing;
    hw.avatar.leftLeg.rotation.x = swing;
    hw.avatar.rightLeg.rotation.x = -swing;
    hw.avatar.leftArm.rotation.x = -swing * 0.85;
    hw.avatar.body.position.y =
      this.hubGrounded && moveMag > 0.05 ? Math.abs(Math.sin(this.hubWalkPhase)) * 0.08 : 0;

    // Sword & Attack animation
    if (this.attackTimer > 0) {
      this.attackTimer = Math.max(0, this.attackTimer - dt);
      const t = 1 - this.attackTimer / 0.34;
      hw.avatar.rightArm.rotation.x = -1.6 + Math.sin(t * Math.PI) * 2.2;
      hw.avatar.rightArm.rotation.z = -0.35 + Math.cos(t * Math.PI) * 0.9;
      hw.avatar.slashArc.visible = this.swordEquipped;
      hw.avatar.slashArc.rotation.z = (t - 0.5) * 1.4;
    } else {
      hw.avatar.rightArm.rotation.x = swing * 0.85 - (this.swordEquipped ? 0.25 : 0);
      hw.avatar.rightArm.rotation.z = this.swordEquipped ? -0.15 : 0;
      hw.avatar.slashArc.visible = false;
    }

    // Glowing sword pulse & foot ring rotation
    hw.avatar.sword.visible = this.swordEquipped;
    hw.avatar.footRing.scale.setScalar(1 + Math.sin(this.elapsed * 3.5) * 0.04);

    // Auto Sword triggers automatically near alive Coin Crates!
    if (this.autoAttackCooldown > 0) this.autoAttackCooldown -= dt;
    if (
      this.autoSword &&
      this.autoAttackCooldown <= 0 &&
      this.attackTimer <= 0 &&
      hw.hasAliveCrateNear(this.hubPos.x, this.hubPos.y, this.hubPos.z, 3.2)
    ) {
      this.autoAttackCooldown = 0.65;
      this.triggerHubAttack();
    }

    hw.tickCrates(dt, this.elapsed);
    hw.animateProps(this.elapsed);
    this.stepParticles(dt);

    // 360° Orbit Camera smoothly following behind the player
    const camDist = 6.2;
    const targetCamX = this.hubPos.x + Math.sin(this.hubYaw) * Math.cos(this.hubPitch) * camDist;
    const targetCamY = Math.max(0.8, this.hubPos.y + 1.9 + Math.sin(this.hubPitch) * camDist);
    const targetCamZ = this.hubPos.z + Math.cos(this.hubYaw) * Math.cos(this.hubPitch) * camDist;

    this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, targetCamX, 8, dt);
    this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, targetCamY, 8, dt);
    this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, targetCamZ, 8, dt);
    this.camera.fov = THREE.MathUtils.damp(this.camera.fov, 58, 5, dt);
    this.camera.updateProjectionMatrix();
    this.camera.lookAt(this.hubPos.x, this.hubPos.y + 1.35, this.hubPos.z);

    // Auto-save player's position inside Garage & Shop every 2.5s
    this.hubAutoSaveAccum += dt;
    if (this.hubAutoSaveAccum >= 2.5) {
      this.hubAutoSaveAccum = 0;
      const moved =
        Math.hypot(this.hubPos.x - this.save.hubPosX, this.hubPos.z - this.save.hubPosZ) > 0.25 ||
        Math.abs(this.hubPos.y - this.save.hubPosY) > 0.1;
      if (moved) {
        this.save.hubPosX = this.hubPos.x;
        this.save.hubPosY = this.hubPos.y;
        this.save.hubPosZ = this.hubPos.z;
        this.save.hubYaw = this.hubYaw;
        this.save.lastPhase = 'hub';
        persistSaveData(this.save, this.activeSaveSlot);
      }
    }

    // Update interactive proximity prompt & zone periodically
    this.hudEmitAccum += dt;
    if (this.hudEmitAccum >= 0.1) {
      this.hudEmitAccum = 0;
      const nextZone = hw.getZone(this.hubPos.x, this.hubPos.y);
      const nextPrompt = hw.findNearbyPrompt(this.hubPos.x, this.hubPos.z, this.save.unlockedCarIds);
      this.hubZone = nextZone;
      this.hubPrompt = nextPrompt;
      this.emitHud(false);
    }
  }

  private stepGameplay(dt: number): void {
    if (this.brakeSoundCooldown > 0) this.brakeSoundCooldown = Math.max(0, this.brakeSoundCooldown - dt);

    // Boost state (works in Drive mode D)
    const isForward = this.driveMode === 'D';
    const canBoost = isForward && !this.braking && this.boostCharge > (this.boosting ? 2 : 18);
    this.boosting = this.inputBoost && canBoost;
    if (this.boosting) {
      this.boostCharge = Math.max(0, this.boostCharge - 34 * dt);
    } else {
      this.boostCharge = Math.min(100, this.boostCharge + 4.5 * dt);
    }

    // Drive-mode target speed (P / R / N / D) + BRAKE + automatic shifting in D
    const speedBonus = this.activeCarSkin.topSpeedBonus;
    let baseTarget = 0;
    if (this.fuel <= 0 || this.driveMode === 'N' || this.driveMode === 'P') {
      baseTarget = 0;
    } else if (this.driveMode === 'R') {
      baseTarget = this.distanceTraveled > 2 ? -14 : 0;
    } else {
      baseTarget = this.levelConfig.baseSpeed * 1.18 * speedBonus;
    }
    const effectiveTarget = this.braking
      ? 0
      : this.boosting && this.fuel > 0
        ? baseTarget * 1.32
        : baseTarget;
    const accelLambda = this.driveMode === 'P'
      ? 9.5
      : this.braking
        ? 6.4
        : this.fuel <= 0 || this.driveMode === 'N'
          ? 1.05
          : this.boosting
            ? 5.2
            : this.driveMode === 'R'
              ? 3.4
              : 2.8;
    this.currentSpeed = THREE.MathUtils.damp(this.currentSpeed, effectiveTarget, accelLambda, dt);

    // Realistic automatic shifting (D1 -> D5) with gear shift audio!
    if (this.driveMode === 'D' && this.fuel > 0) {
      const ratio = Math.max(0, this.currentSpeed / Math.max(1, baseTarget * 1.32));
      const autoGear = Math.min(5, Math.max(1, Math.floor(ratio * 5) + 1));
      if (autoGear !== this.lastAutoGear) {
        this.lastAutoGear = autoGear;
        this.gear = autoGear as GearValue;
        this.sound.playGearShift(autoGear);
        this.rpm = Math.max(0.32, this.rpm - 0.34); // realistic RPM drop on shift
      }
    }

    // RPM within current gear band (0..1)
    let targetRpm = 0.14;
    if (this.driveMode === 'P') {
      targetRpm = 0.12;
    } else if (this.driveMode === 'R') {
      targetRpm = 0.25 + Math.min(0.6, Math.abs(this.currentSpeed) / 16);
    } else if (this.driveMode === 'N') {
      targetRpm = this.inputBoost ? 0.88 : 0.15;
    } else {
      const gearRatio = Math.max(1, Number(this.gear));
      const localBand = (this.currentSpeed / Math.max(1, baseTarget * 1.32)) * 5 - (gearRatio - 1);
      targetRpm = THREE.MathUtils.clamp(
        0.28 + localBand * 0.58 + (this.boosting ? 0.16 : 0) - (this.braking ? 0.22 : 0),
        0.16,
        1,
      );
    }
    this.rpm = THREE.MathUtils.damp(this.rpm, targetRpm, 7.5, dt);

    const stepDist = this.currentSpeed * dt;
    this.distanceTraveled = Math.max(0, this.distanceTraveled + stepDist);
    this.scrollWorld(dt, this.currentSpeed);

    // Steering input (-1..1) from Steering Wheel (دركسيون), keyboard, or touch drag
    let steerInput = 0;
    if (this.inputLeft) steerInput -= 1;
    if (this.inputRight) steerInput += 1;
    if (steerInput === 0 && this.wheelSteerActive) {
      steerInput = this.wheelSteerInput;
    } else if (steerInput === 0 && this.pointerTargetActive) {
      steerInput = this.pointerSteer;
    }

    const handlingScale = this.gear === 'R' ? -0.65 : this.gear === 'N' ? 0.55 : 1.0;
    const handling = 14.5 * this.activeCarSkin.handlingBonus * handlingScale;
    const targetVelX = steerInput * handling;
    this.carVelX = THREE.MathUtils.damp(this.carVelX, targetVelX, 11.5, dt);
    this.carX = THREE.MathUtils.clamp(this.carX + this.carVelX * dt, -CAR_MAX_X, CAR_MAX_X);
    if (Math.abs(this.carX) >= CAR_MAX_X - 0.01) {
      this.carVelX *= 0.25;
    }

    // Subtle body roll, yaw & visual steering wheel rotation
    const targetRoll = THREE.MathUtils.clamp(-this.carVelX * 0.011, -0.14, 0.14);
    const targetSteerAngle = THREE.MathUtils.clamp(-steerInput * 0.34, -0.34, 0.34);
    const targetWheelDeg = THREE.MathUtils.clamp(steerInput * 135, -135, 135);
    this.carRoll = THREE.MathUtils.damp(this.carRoll, targetRoll, 12, dt);
    this.steerAngle = THREE.MathUtils.damp(this.steerAngle, targetSteerAngle, 14, dt);
    this.steerAngleDeg = THREE.MathUtils.damp(this.steerAngleDeg, targetWheelDeg, 12, dt);

    this.playerRig.root.position.set(this.carX, 0, 0);
    this.playerRig.bodyGroup.rotation.z = this.carRoll;
    this.playerRig.bodyGroup.rotation.y = this.steerAngle * 0.22;
    this.playerRig.bodyGroup.position.y = Math.sin(this.elapsed * 18) * (this.boosting ? 0.025 : 0.01);

    // Sync 3D interior steering wheel, shifter (فتيس), and RPM shift lights
    this.playerRig.cockpitWheel.rotation.z = -THREE.MathUtils.degToRad(this.steerAngleDeg);

    // Physical H-pattern shifter position
    let shiftX = 0;
    let shiftZ = 0;
    if (this.gear === 'R') {
      shiftX = 0.28;
      shiftZ = 0.28;
    } else if (this.gear === 'N') {
      shiftX = 0;
      shiftZ = 0;
    } else if (this.gear === 1) {
      shiftX = -0.26;
      shiftZ = -0.28;
    } else if (this.gear === 2) {
      shiftX = -0.26;
      shiftZ = 0.28;
    } else if (this.gear === 3) {
      shiftX = 0;
      shiftZ = -0.28;
    } else if (this.gear === 4) {
      shiftX = 0;
      shiftZ = 0.28;
    } else if (this.gear === 5) {
      shiftX = 0.26;
      shiftZ = -0.28;
    }
    this.playerRig.cockpitShifter.rotation.z = THREE.MathUtils.damp(
      this.playerRig.cockpitShifter.rotation.z,
      -shiftX,
      16,
      dt,
    );
    this.playerRig.cockpitShifter.rotation.x = THREE.MathUtils.damp(
      this.playerRig.cockpitShifter.rotation.x,
      shiftZ,
      16,
      dt,
    );

    const litCount = Math.round(this.rpm * this.playerRig.cockpitRpmBars.length);
    this.playerRig.cockpitRpmBars.forEach((led, idx) => {
      const mat = led.material as THREE.MeshStandardMaterial;
      mat.emissiveIntensity = idx < litCount ? 2.4 : 0.08;
    });

    this.playerRig.frontWheelPivots.forEach((p) => {
      p.rotation.y = this.steerAngle;
    });
    for (const spinner of this.playerRig.wheelSpinners) {
      spinner.rotation.x -= stepDist / 0.4;
    }

    // Nitro exhaust flames
    const flicker = 0.85 + Math.sin(this.elapsed * 55) * 0.35;
    this.playerRig.nitroFlames.forEach((f) => {
      f.visible = this.boosting;
      if (this.boosting) {
        f.scale.set(0.95, 0.95, flicker * 1.4);
      }
    });
    this.playerRig.taillightMat.emissiveIntensity = this.boosting ? 3.2 : 1.6;

    // Invulnerability flash (keep visible in POV so interior never vanishes!)
    if (this.invulnTimer > 0 && this.cameraMode === 'chase') {
      this.invulnTimer = Math.max(0, this.invulnTimer - dt);
      const flash = Math.floor(this.invulnTimer * 14) % 2 === 0;
      this.playerRig.root.visible = this.invulnTimer <= 0 || flash;
    } else {
      if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
      this.playerRig.root.visible = true;
    }

    // Fuel consumption scaled by gear, Power boost, and car fuel efficiency
    if (this.fuel > 0) {
      const speedFactor = 0.65 + (Math.abs(this.currentSpeed) / 55) * 1.1;
      const boostFactor = this.boosting ? 2.1 : 1.0;
      const gearFactor = this.gear === 'N' ? 0.25 : 1.0;
      const drainRate = (1.75 * speedFactor * boostFactor * gearFactor) / this.activeCarSkin.fuelEfficiency;
      this.fuel = Math.max(0, this.fuel - drainRate * dt);
      if (this.fuel <= 0) {
        this.sound.playOutOfFuel();
        this.boosting = false;
      }
    } else if (Math.abs(this.currentSpeed) < 3.5) {
      this.outOfFuel = true;
      this.save.bestRunCoins = Math.max(this.save.bestRunCoins, this.runCoins);
      this.save.highestLevel = Math.max(this.save.highestLevel, this.level);
      persistSaveData(this.save);
      this.sound.updateEngine(false, 0, false);
      this.sound.stopMusic();
      this.playerRig.root.visible = true;
      this.phase = 'gameOver';
      this.syncCockpitVisibility();
      this.emitHud(true);
      return;
    }

    // Engine roar reacts smoothly to RPM, speed, boosting, and braking
    this.sound.updateEngine(this.fuel > 0, 0.18 + this.rpm * 1.25, this.boosting, this.braking);

    // Advance combo decay
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) {
        this.combo = 0;
      }
    }

    // Spawn ahead and move spawn cursor
    this.spawnZCursor += stepDist;
    this.populateAhead();

    // Update finish gate
    if (this.finishGate) {
      this.gateZ += stepDist;
      this.finishGate.position.z = this.gateZ;
      if (this.gateZ >= 0) {
        this.completeLevel();
        return;
      }
    }

    // Update 3D Fuel Jerry-Cans & collect (+38% Fuel!)
    for (let i = this.fuelCans.length - 1; i >= 0; i--) {
      const f = this.fuelCans[i];
      f.z += stepDist;
      f.mesh.rotation.y += dt * 2.2;
      f.mesh.position.y = f.baseY + Math.sin(this.elapsed * 3.8 + f.phase) * 0.14;
      f.mesh.position.z = f.z;

      if (!f.collected && Math.abs(this.carX - f.laneX) < 1.85 && f.z > -2.6 && f.z < 2.4) {
        f.collected = true;
        this.scene.remove(f.mesh);
        this.fuelCans.splice(i, 1);
        this.fuel = Math.min(100, this.fuel + 38);
        this.boostCharge = Math.min(100, this.boostCharge + 15);
        this.sound.playFuelPickup();
        this.spawnBurst(this.carX, 1.3, -0.4, 0x34d399, 14, 8.5);
        continue;
      }
      if (f.z > 14) {
        this.scene.remove(f.mesh);
        this.fuelCans.splice(i, 1);
      }
    }

    // Update Boss Rival Car AI during Boss Race mode
    if (this.isBossRace && this.bossRig) {
      const bossTargetSpeed = this.levelConfig.baseSpeed * (0.96 + (this.level % 3) * 0.04);
      const bossSpeed =
        this.bossDistance < this.distanceTraveled - 12
          ? bossTargetSpeed * 1.12
          : this.bossDistance > this.distanceTraveled + 34
            ? bossTargetSpeed * 0.84
            : bossTargetSpeed;
      this.bossDistance += bossSpeed * dt;
      this.bossWeaveTimer -= dt;
      if (this.bossWeaveTimer <= 0) {
        this.bossWeaveTimer = 1.4 + Math.random() * 1.6;
        this.bossTargetX = LANE_CENTERS[Math.floor(Math.random() * 3)];
      }
      this.bossX = THREE.MathUtils.damp(this.bossX, this.bossTargetX, 3.8, dt);
      const relZ = this.distanceTraveled - this.bossDistance;
      this.bossRig.root.position.set(this.bossX, 0, relZ);
      this.bossRig.bodyGroup.rotation.y = (this.bossTargetX - this.bossX) * -0.06;
      this.bossRig.wheelSpinners.forEach((s) => {
        s.rotation.x -= (bossSpeed * dt) / 0.4;
      });
      this.bossRig.nitroFlames.forEach((f) => {
        f.visible = true;
        f.scale.set(0.8, 0.8, 0.9 + Math.sin(this.elapsed * 42) * 0.25);
      });
      this.bossRig.root.visible = relZ > -145 && relZ < 16;
    }

    // Update coins & collect
    const magnetRange = this.magnetActive ? 10.5 : this.boosting ? 3.8 : 2.35;
    for (let i = this.coins.length - 1; i >= 0; i--) {
      const c = this.coins[i];
      c.z += stepDist;
      c.mesh.rotation.y += dt * 3.4;
      c.mesh.position.y = c.baseY + Math.sin(this.elapsed * 4.5 + c.phase) * 0.16;

      if (!c.collected) {
        const dx = this.carX - c.mesh.position.x;
        const dz = 0 - c.z;
        const distSq = dx * dx + dz * dz;
        if (distSq < magnetRange * magnetRange && c.z > (this.magnetActive ? -12 : -4.5) && c.z < 2.2) {
          c.mesh.position.x = THREE.MathUtils.damp(
            c.mesh.position.x,
            this.carX,
            this.magnetActive ? 22 : 14,
            dt,
          );
        }
        const hitDx = this.carX - c.mesh.position.x;
        if (Math.abs(hitDx) < 1.65 && c.z > -2.5 && c.z < 2.3) {
          c.collected = true;
          this.scene.remove(c.mesh);
          this.coins.splice(i, 1);

          this.combo += 1;
          this.comboTimer = 2.6;
          if (this.combo > this.save.maxCombo) this.save.maxCombo = this.combo;
          const reward = this.combo >= 10 ? 3 : this.combo >= 5 ? 2 : 1;
          this.levelCoins += reward;
          this.runCoins += reward;
          this.save.totalCoins += reward;
          this.save.totalCoinsCollected += reward;
          this.boostCharge = Math.min(100, this.boostCharge + 4.5);
          this.sound.playCoin(this.combo);
          this.spawnBurst(this.carX, 1.15, -0.5, 0xfde047, 7, 7.5);
          continue;
        }
      }

      c.mesh.position.z = c.z;
      if (c.z > 14) {
        this.scene.remove(c.mesh);
        this.coins.splice(i, 1);
      }
    }

    // Update obstacles & collision checks
    for (let i = this.obstacles.length - 1; i >= 0; i--) {
      const o = this.obstacles[i];
      o.z += (this.currentSpeed - o.forwardSpeed) * dt;
      o.mesh.position.z = o.z;

      if (!o.hit && this.invulnTimer <= 0) {
        const dims = this.activeCarSkin.dimensions;
        const dx = Math.abs(this.carX - o.laneX);
        const dz = Math.abs(o.z);
        if (dx < o.halfWidth + dims.halfWidth && dz < o.halfLength + dims.halfLength) {
          o.hit = true;
          this.handleCollision(o);
          if (this.phase !== 'playing') return;
        }
      }

      if (o.z > 18) {
        this.scene.remove(o.mesh);
        this.obstacles.splice(i, 1);
      }
    }

    this.stepParticles(dt);

    // Smooth chase OR driver-seat POV cockpit camera
    this.hitShake = Math.max(0, this.hitShake - dt * 2.8);
    const shakeX = (Math.random() - 0.5) * this.hitShake * 0.65;
    const shakeY = (Math.random() - 0.5) * this.hitShake * 0.45;

    const dims = this.activeCarSkin.dimensions;
    if (this.cameraMode === 'pov') {
      const driverX = this.carX - 0.22 + shakeX * 0.35;
      const driverY =
        dims.povEyeY + Math.sin(this.elapsed * 16) * (this.boosting ? 0.012 : 0.005) + shakeY * 0.3;
      const driverZ = 0.26;
      const povFov = this.boosting ? 76 : 66 + Math.max(0, this.currentSpeed - 20) * 0.14;

      this.camera.position.set(driverX, driverY, driverZ);
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, THREE.MathUtils.clamp(povFov, 64, 78), 5.0, dt);
      this.camera.updateProjectionMatrix();
      this.camera.lookAt(this.carX - 0.18 + this.carVelX * 0.16, dims.povEyeY - 0.28, -18);
    } else {
      const chaseLift = Math.max(0, dims.scaleY - 0.92) * 0.95 + dims.rideHeight * 0.45;
      const chaseBack = Math.max(0, dims.scaleZ - 1.0) * 1.9;
      const targetCamX = this.carX * 0.68 + shakeX;
      const targetFov = this.boosting ? 73 : 60 + Math.max(0, this.currentSpeed - 28) * 0.14;

      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, targetCamX, 7.0, dt);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, 3.65 + chaseLift + shakeY, 7.0, dt);
      this.camera.position.z = THREE.MathUtils.damp(
        this.camera.position.z,
        (this.boosting ? 8.15 : 7.35) + chaseBack,
        5.5,
        dt,
      );
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, THREE.MathUtils.clamp(targetFov, 58, 75), 4.8, dt);
      this.camera.updateProjectionMatrix();
      this.camera.lookAt(this.carX * 0.52, 1.02 + chaseLift * 0.35, -18);
    }

    // Throttled HUD updates
    this.hudEmitAccum += dt;
    if (this.hudEmitAccum >= 0.065) {
      this.hudEmitAccum = 0;
      this.emitHud(false);
    }
  }

  private handleCollision(obs: ObstacleEntity): void {
    this.shields = Math.max(0, this.shields - 1);
    this.combo = 0;
    this.comboTimer = 0;
    this.boosting = false;
    this.hitShake = 1.0;
    this.currentSpeed *= 0.52;
    this.invulnTimer = 1.6;
    this.spawnBurst(this.carX, 1.0, obs.z, 0xf97316, 18, 11);

    // Push player away from obstacle smoothly
    const pushDir = this.carX >= obs.laneX ? 1 : -1;
    this.carVelX = pushDir * 10;

    const fatal = this.shields <= 0;
    this.sound.playCrash(fatal);

    if (fatal) {
      this.save.bestRunCoins = Math.max(this.save.bestRunCoins, this.runCoins);
      this.save.highestLevel = Math.max(this.save.highestLevel, this.level);
      persistSaveData(this.save);
      this.sound.updateEngine(false, 0, false);
      this.sound.stopMusic();
      this.playerRig.root.visible = true;
      this.phase = 'gameOver';
      this.syncCockpitVisibility();
    }
    this.emitHud(true);
  }

  private completeLevel(): void {
    const bossVictoryBonus = this.isBossRace && this.distanceTraveled >= this.bossDistance ? 200 : 0;
    this.bossWon = bossVictoryBonus > 0;
    if (this.bossWon) {
      this.save.bossesDefeated += 1;
    }
    const totalBonus = this.levelConfig.coinBonus + bossVictoryBonus;
    this.save.totalCoins += totalBonus;
    this.save.totalCoinsCollected += totalBonus;
    this.runCoins += totalBonus;
    this.save.highestLevel = Math.min(TOTAL_LEVELS, Math.max(this.save.highestLevel, this.level + 1));
    this.save.bestRunCoins = Math.max(this.save.bestRunCoins, this.runCoins);

    // Record best coins & 1-3 stars per level (1..250)
    const lvlKey = String(this.level);
    const target = getLevelCoinTarget(this.level);
    const rawStars =
      this.levelCoins >= target ? 3 : this.levelCoins >= Math.round(target * 0.55) ? 2 : 1;
    const earnedStars = this.bossWon ? Math.max(2, rawStars) : rawStars;
    this.lastLevelStarsEarned = earnedStars;
    this.save.levelBestCoins[lvlKey] = Math.max(
      this.save.levelBestCoins[lvlKey] ?? 0,
      this.levelCoins
    );
    this.save.levelStars[lvlKey] = Math.max(
      this.save.levelStars[lvlKey] ?? 0,
      earnedStars
    );
    persistSaveData(this.save, this.activeSaveSlot);

    this.sound.updateEngine(false, 0, false);
    this.sound.stopMusic();
    this.sound.playLevelComplete();
    this.spawnBurst(this.carX, 2.2, -1, 0xfde047, 26, 12);
    this.spawnBurst(this.carX, 2.5, -1, 0x38bdf8, 18, 11);
    this.spawnBurst(this.carX, 2.1, -1, 0xf43f5e, 14, 10);

    this.playerRig.root.visible = true;
    this.phase = 'levelComplete';
    this.syncCockpitVisibility();
    this.emitHud(true);
  }

  private emitHud(force: boolean): void {
    if (this.disposed && !force) return;
    this.onHudUpdate({
      phase: this.phase,
      cameraMode: this.cameraMode,
      gear: this.gear,
      driveMode: this.driveMode,
      steerMode: this.save.steerMode,
      braking: this.braking,
      rpm: this.rpm,
      steerAngleDeg: Math.round(this.steerAngleDeg),
      fuel: Math.round(this.fuel),
      outOfFuel: this.outOfFuel,
      level: this.level,
      levelName: this.levelConfig.theme.name,
      totalCoins: this.save.totalCoins,
      runCoins: this.runCoins,
      levelCoins: this.levelCoins,
      levelBonus: this.levelConfig.coinBonus + (this.bossWon ? 200 : 0),
      combo: this.combo,
      progress: THREE.MathUtils.clamp(this.distanceTraveled / this.levelConfig.targetDistance, 0, 1),
      speedKmh: Math.round(Math.abs(this.currentSpeed) * 3.1),
      shields: this.shields,
      maxShields: MAX_SHIELDS,
      boostCharge: Math.round(this.boostCharge),
      boosting: this.boosting,
      isBossRace: this.isBossRace,
      bossName: this.bossName,
      bossGap: Math.round(this.distanceTraveled - this.bossDistance),
      bossWon: this.bossWon,
      magnetActive: this.magnetActive,
      highestLevel: this.save.highestLevel,
      bestRunCoins: this.save.bestRunCoins,
      muted: this.save.muted,
      selectedCarId: this.save.selectedCarId,
      previewCarId: this.previewCarId,
      unlockedCarIds: [...this.save.unlockedCarIds],
      customPaints: { ...this.save.customPaints },
      totalCoinsCollected: this.save.totalCoinsCollected,
      bossesDefeated: this.save.bossesDefeated,
      maxCombo: this.save.maxCombo,
      claimedMissionIds: [...this.save.claimedMissionIds],
      claimedAchievementIds: [...this.save.claimedAchievementIds],
      dailyAvailable: this.save.lastDailyClaimDay !== getTodayKey(),
      dailyStreak: this.save.dailyStreak,
      ownedBoosts: { ...this.save.ownedBoosts },
      hubZone: this.hubZone,
      hubPrompt: this.hubPrompt,
      swordEquipped: this.swordEquipped,
      autoSword: this.autoSword,
      activeSaveSlot: this.activeSaveSlot,
      saveSlots: getSaveSlotSummaries(),
      hasContinueSave: this.save.lastSavedAt > 0 || this.save.totalCoinsCollected > 0 || this.save.highestLevel > 1,
      lastSavedLabel:
        this.save.lastSavedAt > 0
          ? new Date(this.save.lastSavedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
          : 'Not saved',
      levelStars: { ...this.save.levelStars },
      levelBestCoins: { ...this.save.levelBestCoins },
      lastLevelStarsEarned: this.lastLevelStarsEarned,
      webglError: this.webglError,
    });
  }

  public dispose(): void {
    this.disposed = true;
    this.cancelScheduledFrame();
    window.removeEventListener('resize', this.boundResize);
    window.removeEventListener('keydown', this.boundKeyDown);
    window.removeEventListener('keyup', this.boundKeyUp);

    this.clearDynamicEntities();
    this.hubWorld?.dispose();
    this.playerRig?.dispose();
    this.sound.dispose();

    this.roadTexture?.dispose();
    this.terrainTexture?.dispose();
    this.skyTexture?.dispose();
    this.showroomTextures.forEach((t) => t.dispose());
    this.shadowTexture.dispose();
    this.hazardTexture.dispose();
    this.coinFaceTexture.dispose();
    this.finishGateTexture?.dispose();
    this.envRT?.dispose();

    if (this.renderer) {
      this.renderer.domElement.removeEventListener('webglcontextlost', this.boundContextLost);
      this.renderer.domElement.removeEventListener('webglcontextrestored', this.boundContextRestored);
      this.renderer.dispose();
      this.renderer.domElement.remove();
      this.renderer = null;
    }
  }
}
