import * as THREE from 'three';
import {
  addCabinPillars,
  addCurvedWheelArches,
  addMirrorsAndHandles,
  createEqsStarPanelTexture,
  createGrilleTextTexture,
  createSideSplashTexture,
} from './carDecals';
import { CarSkin, LevelTheme, ROAD_WIDTH } from './types';

export interface PlayerCarRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  frontWheelPivots: THREE.Group[];
  wheelSpinners: THREE.Group[];
  nitroFlames: THREE.Mesh[];
  taillightMat: THREE.MeshStandardMaterial;
  blinkMaterials: THREE.MeshStandardMaterial[];
  povHideMeshes: THREE.Object3D[];
  cockpitGroup: THREE.Group;
  cockpitWheel: THREE.Group;
  cockpitShifter: THREE.Group;
  cockpitRpmBars: THREE.Mesh[];
  dispose: () => void;
}

function createVaykunPlateTexture(text = 'VAYKUN', bgHex = '#09090b', textHex = '#f59e0b'): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = bgHex;
    ctx.fillRect(0, 0, 256, 64);
    ctx.strokeStyle = textHex;
    ctx.lineWidth = 6;
    ctx.strokeRect(4, 4, 248, 56);
    ctx.fillStyle = textHex;
    ctx.font = 'bold 38px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 128, 34);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createDoorNumberTexture(num: string, bgHex: string, fgHex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = bgHex;
    ctx.fillRect(0, 0, 128, 128);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, 112, 112);
    ctx.fillStyle = fgHex;
    ctx.font = 'bold 74px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(num, 64, 68);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

type WheelStyle = 'sport' | 'vaykun' | 'offroad' | 'electric' | 'classic' | 'suv' | 'aero' | 'wire';

function createWheel(
  radius: number,
  width: number,
  rimColor: string,
  caliperColor: string,
  style: WheelStyle,
  whitewall = false,
  redLip = false,
): { container: THREE.Group; spinner: THREE.Group } {
  const container = new THREE.Group();
  const spinner = new THREE.Group();
  container.add(spinner);

  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x141518,
    roughness: style === 'offroad' ? 0.96 : 0.85,
    metalness: 0.05,
  });
  const tireGeo = new THREE.CylinderGeometry(radius, radius, width, style === 'offroad' ? 18 : 26);
  tireGeo.rotateZ(Math.PI / 2);
  const tire = new THREE.Mesh(tireGeo, tireMat);
  tire.castShadow = true;
  tire.receiveShadow = true;
  spinner.add(tire);

  if (style === 'offroad') {
    const lugGeo = new THREE.BoxGeometry(width * 0.96, radius * 0.13, radius * 0.22);
    for (let i = 0; i < 14; i++) {
      const a = (i * Math.PI * 2) / 14;
      const lug = new THREE.Mesh(lugGeo, tireMat);
      lug.position.set(0, Math.sin(a) * (radius - 0.008), Math.cos(a) * (radius - 0.008));
      lug.rotation.x = -a;
      spinner.add(lug);
    }
  }

  // Iconic whitewall ring for classic Ford Thunderbird
  if (whitewall) {
    const wwMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.55 });
    const wwGeo = new THREE.TorusGeometry(radius * 0.74, radius * 0.085, 8, 26);
    wwGeo.rotateY(Math.PI / 2);
    [-1, 1].forEach((side) => {
      const ww = new THREE.Mesh(wwGeo, wwMat);
      ww.position.x = side * (width * 0.5 + 0.008);
      spinner.add(ww);
    });
  }

  const rimRatio =
    style === 'offroad' ? 0.52 : style === 'suv' ? 0.64 : style === 'classic' || style === 'wire' ? 0.6 : 0.74;
  const rimRadius = radius * rimRatio;

  const rimMat = new THREE.MeshStandardMaterial({
    color: style === 'classic' || style === 'wire' ? 0xe2e8f0 : style === 'vaykun' ? 0x18181b : rimColor,
    roughness: style === 'classic' || style === 'wire' ? 0.12 : 0.22,
    metalness: 0.92,
  });
  const rimAccentMat = new THREE.MeshStandardMaterial({
    color: redLip ? 0xef4444 : style === 'electric' || style === 'aero' || style === 'vaykun' ? rimColor : caliperColor,
    emissive: style === 'electric' ? rimColor : 0x000000,
    emissiveIntensity: style === 'electric' ? 1.15 : 0,
    roughness: 0.22,
    metalness: 0.8,
  });

  const rimGeo = new THREE.CylinderGeometry(rimRadius, rimRadius, width + 0.02, 22);
  rimGeo.rotateZ(Math.PI / 2);
  spinner.add(new THREE.Mesh(rimGeo, rimMat));

  if (redLip || style === 'electric' || style === 'classic' || style === 'vaykun' || style === 'aero' || style === 'offroad') {
    const ringGeo = new THREE.TorusGeometry(rimRadius * 0.95, radius * 0.032, 8, 24);
    ringGeo.rotateY(Math.PI / 2);
    [-1, 1].forEach((side) => {
      const ring = new THREE.Mesh(ringGeo, style === 'classic' ? rimMat : rimAccentMat);
      ring.position.x = side * (width * 0.5 + 0.02);
      spinner.add(ring);
    });
  }

  const innerMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.6, metalness: 0.5 });
  const innerGeo = new THREE.CylinderGeometry(rimRadius * 0.85, rimRadius * 0.85, width + 0.03, 16);
  innerGeo.rotateZ(Math.PI / 2);
  spinner.add(new THREE.Mesh(innerGeo, innerMat));

  const spokeCount =
    style === 'wire' ? 10 : style === 'aero' ? 8 : style === 'suv' || style === 'offroad' ? 6 : 5;
  const spokeMat = style === 'vaykun' ? rimAccentMat : rimMat;
  const spokeThickness = style === 'wire' ? radius * 0.055 : style === 'vaykun' ? radius * 0.14 : radius * 0.11;
  const spokeGeo = new THREE.BoxGeometry(width + 0.055, rimRadius * 0.9, spokeThickness);
  for (let i = 0; i < spokeCount; i++) {
    const a = (i * Math.PI * 2) / spokeCount;
    const spoke = new THREE.Mesh(spokeGeo, spokeMat);
    spoke.position.set(0, Math.sin(a) * (rimRadius * 0.44), Math.cos(a) * (rimRadius * 0.44));
    spoke.rotation.x = style === 'vaykun' ? -a + 0.25 : -a + Math.PI / 2;
    spinner.add(spoke);
  }

  const caliperMat = new THREE.MeshStandardMaterial({ color: caliperColor, roughness: 0.3, metalness: 0.45 });
  const caliper = new THREE.Mesh(
    new THREE.BoxGeometry(width * 0.54, radius * 0.42, radius * 0.34),
    caliperMat,
  );
  caliper.position.set(0, radius * 0.14, -radius * 0.22);
  container.add(caliper);

  const capGeo = new THREE.CylinderGeometry(radius * 0.18, radius * 0.18, width + 0.08, 12);
  capGeo.rotateZ(Math.PI / 2);
  spinner.add(new THREE.Mesh(capGeo, style === 'wire' ? rimMat : caliperMat));

  return { container, spinner };
}

function addVaykunBadge(
  parent: THREE.Object3D,
  x: number,
  y: number,
  z: number,
  scale: number,
  mat: THREE.Material,
): void {
  const badge = new THREE.Group();
  badge.position.set(x, y, z);
  badge.rotation.x = -0.35;
  badge.scale.setScalar(scale);

  const left = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.025, 0.22), mat);
  left.position.set(-0.052, 0, 0);
  left.rotation.y = 0.42;
  badge.add(left);

  const right = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.025, 0.22), mat);
  right.position.set(0.052, 0, 0);
  right.rotation.y = -0.42;
  badge.add(right);

  parent.add(badge);
}

function addRoundLight(
  parent: THREE.Object3D,
  x: number,
  y: number,
  z: number,
  r: number,
  mat: THREE.Material,
  ringMat?: THREE.Material,
): void {
  const geo = new THREE.CylinderGeometry(r, r, 0.12, 14);
  geo.rotateX(Math.PI / 2);
  const lamp = new THREE.Mesh(geo, mat);
  lamp.position.set(x, y, z);
  parent.add(lamp);
  if (ringMat) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r * 1.05, r * 0.14, 8, 16), ringMat);
    ring.position.set(x, y, z - 0.03);
    parent.add(ring);
  }
}

function addKidneyGrille(
  parent: THREE.Object3D,
  y: number,
  z: number,
  w: number,
  h: number,
  frameMat: THREE.Material,
  slatMat: THREE.Material,
): void {
  [-w * 0.56, w * 0.56].forEach((kx) => {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.12), frameMat);
    frame.position.set(kx, y, z);
    parent.add(frame);

    const inner = new THREE.Mesh(new THREE.BoxGeometry(w - 0.09, h - 0.09, 0.14), slatMat);
    inner.position.set(kx, y, z - 0.01);
    parent.add(inner);
  });
}

function addSevenSlotGrille(
  parent: THREE.Object3D,
  y: number,
  z: number,
  width: number,
  height: number,
  bgMat: THREE.Material,
  slotMat: THREE.Material,
): void {
  const bg = new THREE.Mesh(new THREE.BoxGeometry(width, height, 0.1), bgMat);
  bg.position.set(0, y, z);
  parent.add(bg);
  for (let i = -3; i <= 3; i++) {
    const slot = new THREE.Mesh(new THREE.BoxGeometry(width * 0.085, height * 0.72, 0.12), slotMat);
    slot.position.set(i * (width * 0.125), y, z - 0.01);
    parent.add(slot);
  }
}

function addRoofLightBar(
  parent: THREE.Object3D,
  y: number,
  z: number,
  width: number,
  podCount: number,
  railMat: THREE.Material,
  colorHex: number,
  emissiveHex: number,
  povHideMeshes: THREE.Object3D[],
): void {
  const rail = new THREE.Mesh(new THREE.BoxGeometry(width, 0.08, 0.11), railMat);
  rail.position.set(0, y, z);
  parent.add(rail);
  povHideMeshes.push(rail);

  const podMat = new THREE.MeshStandardMaterial({
    color: colorHex,
    emissive: emissiveHex,
    emissiveIntensity: 2.3,
  });
  for (let i = 0; i < podCount; i++) {
    const px = podCount === 1 ? 0 : -width * 0.4 + (i / (podCount - 1)) * width * 0.8;
    const podGeo = new THREE.CylinderGeometry(0.085, 0.085, 0.12, 12);
    podGeo.rotateX(Math.PI / 2);
    const pod = new THREE.Mesh(podGeo, podMat);
    pod.position.set(px, y + 0.06, z - 0.02);
    parent.add(pod);
    povHideMeshes.push(pod);
  }
}

function addSpoiler(
  parent: THREE.Object3D,
  style: CarSkin['spoilerStyle'],
  yBase: number,
  zPos: number,
  widthScale: number,
  bodyMat: THREE.Material,
  secondaryMat: THREE.Material,
  accentMat: THREE.Material,
): void {
  if (style === 'none') return;
  if (style === 'lip' || style === 'ducktail') {
    const lip = new THREE.Mesh(
      new THREE.BoxGeometry(1.78 * widthScale, style === 'ducktail' ? 0.16 : 0.09, 0.28),
      style === 'ducktail' ? bodyMat : secondaryMat,
    );
    lip.position.set(0, yBase + 0.08, zPos + 0.06);
    lip.rotation.x = style === 'ducktail' ? 0.42 : 0.22;
    parent.add(lip);
  } else if (style === 'sport') {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(1.94 * widthScale, 0.075, 0.34), bodyMat);
    wing.position.set(0, yBase + 0.22, zPos);
    wing.rotation.x = 0.1;
    wing.castShadow = true;
    parent.add(wing);
    [-0.64 * widthScale, 0.64 * widthScale].forEach((px) => {
      const strut = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.24, 0.16), secondaryMat);
      strut.position.set(px, yBase + 0.1, zPos - 0.04);
      parent.add(strut);
    });
    [-0.98 * widthScale, 0.98 * widthScale].forEach((ex) => {
      const plate = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.22, 0.42), accentMat);
      plate.position.set(ex, yBase + 0.22, zPos);
      parent.add(plate);
    });
  } else if (style === 'gt' || style === 'dual') {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(2.14 * widthScale, 0.075, 0.44), secondaryMat);
    wing.position.set(0, yBase + 0.38, zPos);
    wing.rotation.x = 0.14;
    wing.castShadow = true;
    parent.add(wing);
    if (style === 'dual') {
      const wing2 = new THREE.Mesh(new THREE.BoxGeometry(1.96 * widthScale, 0.06, 0.28), accentMat);
      wing2.position.set(0, yBase + 0.21, zPos + 0.1);
      wing2.rotation.x = 0.18;
      parent.add(wing2);
    }
    [-0.6 * widthScale, 0.6 * widthScale].forEach((px) => {
      const strut = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.42, 0.22), secondaryMat);
      strut.position.set(px, yBase + 0.18, zPos - 0.04);
      parent.add(strut);
    });
    [-1.08 * widthScale, 1.08 * widthScale].forEach((ex) => {
      const plate = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.36, 0.56), accentMat);
      plate.position.set(ex, yBase + 0.36, zPos);
      parent.add(plate);
    });
  }
}

export function createPlayerCar(
  skin: CarSkin,
  shadowTexture: THREE.Texture,
  overrideBodyColor?: string,
): PlayerCarRig {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const id = skin.id;
  const dims = skin.dimensions;
  const isVaykunGt = id === 'sc-vaykun';
  const isElectric = skin.category === 'electric';
  const isClassic = skin.category === 'classic';
  const isSuv = skin.category === 'suv';
  const isOffroad = skin.category === 'offroad';
  const isRollsRoyce = skin.category === 'rollsroyce';
  const isObsidianX = id === 'sc-obsidian';

  const shellGroup = new THREE.Group();
  shellGroup.scale.set(dims.scaleX, dims.scaleY, dims.scaleZ);
  shellGroup.position.y = dims.rideHeight;
  bodyGroup.add(shellGroup);

  // Contact shadow grounding plane
  const shadowMat = new THREE.MeshBasicMaterial({
    map: shadowTexture,
    transparent: true,
    depthWrite: false,
    opacity: 0.68,
  });
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(dims.wheelTrack * 2 + 1.45, dims.wheelbaseHalf * 2 + 2.75),
    shadowMat,
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.025;
  root.add(shadow);

  // Shared materials
  const primaryHex = overrideBodyColor ?? skin.bodyColor;
  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: primaryHex,
    metalness: skin.metalness,
    roughness: skin.roughness,
    clearcoat: skin.clearcoat,
    clearcoatRoughness: 0.07,
  });
  const secondaryMat = new THREE.MeshStandardMaterial({
    color: skin.secondaryColor,
    roughness: isVaykunGt ? 0.3 : 0.64,
    metalness: isVaykunGt ? 0.55 : 0.25,
  });
  const stripeMat = new THREE.MeshPhysicalMaterial({
    color: skin.stripeColor,
    roughness: 0.22,
    metalness: 0.3,
    clearcoat: 0.9,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: isVaykunGt ? primaryHex : skin.accentColor,
    roughness: 0.24,
    metalness: 0.72,
  });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.92, roughness: 0.2 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.96, roughness: 0.12 });
  const matteBlackMat = new THREE.MeshStandardMaterial({ color: 0x16181d, roughness: 0.86, metalness: 0.15 });
  const tanLeatherMat = new THREE.MeshStandardMaterial({ color: 0xd6b48c, roughness: 0.82, metalness: 0.05 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x0b1220,
    metalness: 0.25,
    roughness: 0.05,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
  });
  const headlightMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: isClassic ? 0xfef08a : 0xe0f2fe,
    emissiveIntensity: 2.15,
    roughness: 0.14,
  });
  const taillightMat = new THREE.MeshStandardMaterial({
    color: 0xff2244,
    emissive: 0xff1133,
    emissiveIntensity: 1.9,
    roughness: 0.2,
  });
  const neonCyanMat = new THREE.MeshStandardMaterial({
    color: 0x22d3ee,
    emissive: 0x22d3ee,
    emissiveIntensity: 2.5,
    roughness: 0.1,
  });
  const amberLedMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xf59e0b,
    emissiveIntensity: 2.2,
  });

  const extraTextures: THREE.Texture[] = [];
  const plateTex = createVaykunPlateTexture(
    isVaykunGt ? 'VAYKUN' : 'VAYKUN',
    isVaykunGt ? '#18181b' : '#0f172a',
    isVaykunGt ? '#f59e0b' : '#f8fafc',
  );
  extraTextures.push(plateTex);
  const plateMat = new THREE.MeshStandardMaterial({ map: plateTex, roughness: 0.35, metalness: 0.3 });

  const povHideMeshes: THREE.Object3D[] = [];
  const nitroFlames: THREE.Mesh[] = [];

  const flameGeo = new THREE.ConeGeometry(0.14, 1.15, 10);
  flameGeo.rotateX(Math.PI / 2);
  const flameMat = new THREE.MeshBasicMaterial({
    color: isElectric ? 0x22d3ee : 0x38bdf8,
    transparent: true,
    opacity: 0.9,
  });

  const addRearPlateAndExhausts = (
    yPlate: number,
    zRear: number,
    exhaustXs: number[],
    yExhaust: number,
    sideOnly = false,
  ) => {
    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.19, 0.04), plateMat);
    plate.position.set(0, yPlate, zRear + 0.04);
    shellGroup.add(plate);

    const fPlate = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.16, 0.04), plateMat);
    fPlate.position.set(0, 0.34, -zRear - 0.04);
    if (isSuv || isOffroad || isObsidianX) {
      fPlate.position.y = 0.56;
      shellGroup.add(fPlate);
    }

    exhaustXs.forEach((ex) => {
      if (!isElectric && !sideOnly) {
        const pipeGeo = new THREE.CylinderGeometry(0.085, 0.095, 0.26, 12);
        pipeGeo.rotateX(Math.PI / 2);
        const pipe = new THREE.Mesh(pipeGeo, chromeMat);
        pipe.position.set(ex, yExhaust, zRear + 0.04);
        shellGroup.add(pipe);
      }
      const flame = new THREE.Mesh(flameGeo, flameMat);
      flame.position.set(ex, yExhaust, zRear + 0.72);
      flame.visible = false;
      shellGroup.add(flame);
      nitroFlames.push(flame);
    });
  };

  // Helper to build extruded hull quickly
  const makeExtrudedHull = (
    pts: Array<[number, number]>,
    depth: number,
    bevel = 0.1,
    mat: THREE.Material = bodyMat,
    yPos = 0.6,
    zPos = 0,
  ) => {
    const shape = new THREE.Shape();
    shape.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) shape.lineTo(pts[i][0], pts[i][1]);
    shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth,
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: bevel * 0.72,
      bevelSegments: 3,
    });
    geo.center();
    geo.rotateY(-Math.PI / 2);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(0, yPos, zPos);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    shellGroup.add(mesh);
    return mesh;
  };

  const addTwinStripes = (yHood: number, yRoof: number, yTrunk: number, zHood = -1.42, hoodRot = 0.05) => {
    [-0.22, 0.22].forEach((sx) => {
      const hs = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.032, 1.44), stripeMat);
      hs.position.set(sx, yHood, zHood);
      hs.rotation.x = hoodRot;
      shellGroup.add(hs);

      const rs = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.032, 1.15), stripeMat);
      rs.position.set(sx, yRoof, 0.24);
      shellGroup.add(rs);
      povHideMeshes.push(rs);

      const ts = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.032, 0.72), stripeMat);
      ts.position.set(sx, yTrunk, 1.82);
      shellGroup.add(ts);
    });
  };

  // =========================================================================
  // CATEGORY 1: CLASSIC CARS (6 Unique Vintage Models)
  // =========================================================================
  if (skin.category === 'classic') {
    if (id === 'cl-gullwing') {
      // Mercedes 300SL Gullwing — Rounded vintage coupe with OPEN RAISED GULLWING DOORS!
      makeExtrudedHull(
        [[-2.2, 0.3], [-2.12, 0.76], [-0.9, 0.86], [1.1, 0.84], [2.08, 0.68], [2.16, 0.34]],
        1.64,
        0.16,
      );
      // Interior cream/red cabin floor + seats visible under open doors!
      const cabinFloor = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.14, 1.38), tanLeatherMat);
      cabinFloor.position.set(0, 0.86, 0.16);
      shellGroup.add(cabinFloor);
      [-0.36, 0.36].forEach((sx) => {
        const seat = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.42, 0.42), tanLeatherMat);
        seat.position.set(sx, 1.06, 0.48);
        shellGroup.add(seat);
      });
      // Rounded dome roof & glass windshield/rear
      const cabin = makeExtrudedHull(
        [[-0.88, 0], [-0.36, 0.52], [0.76, 0.52], [1.56, 0]],
        1.26,
        0.12,
        glassMat,
        1.14,
        0.24,
      );
      const roof = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.08, 1.02), bodyMat);
      roof.position.set(0, 1.44, 0.24);
      shellGroup.add(roof);
      povHideMeshes.push(cabin, roof);

      // Iconic RAISED OPEN GULLWING DOORS on BOTH sides!
      [-1, 1].forEach((side) => {
        const doorPivot = new THREE.Group();
        doorPivot.position.set(side * 0.54, 1.42, 0.14);
        doorPivot.rotation.z = side * 0.92;
        const panel = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.08, 1.04), bodyMat);
        panel.position.set(side * 0.38, 0, 0);
        panel.castShadow = true;
        doorPivot.add(panel);
        const win = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.09, 0.86), glassMat);
        win.position.set(side * 0.32, 0.01, 0);
        doorPivot.add(win);
        shellGroup.add(doorPivot);
        povHideMeshes.push(doorPivot);
      });

      // Signature oval chrome Mercedes grille w/ horizontal bar
      const grille = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.32, 0.12), matteBlackMat);
      grille.position.set(0, 0.62, -2.26);
      shellGroup.add(grille);
      const bar = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.06, 0.14), chromeMat);
      bar.position.set(0, 0.62, -2.28);
      shellGroup.add(bar);
      addRoundLight(shellGroup, 0, 0.62, -2.31, 0.1, chromeMat);
      [-0.72, 0.72].forEach((hx) => addRoundLight(shellGroup, hx, 0.76, -2.18, 0.16, headlightMat, chromeMat));
      // Chrome side gill vents
      [-0.99, 0.99].forEach((gx) => {
        const gill = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.12, 0.42), chromeMat);
        gill.position.set(gx, 0.78, -0.78);
        shellGroup.add(gill);
      });
      // Classic rounded chrome bumpers
      const fb = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.14, 0.18), chromeMat);
      fb.position.set(0, 0.36, -2.3);
      shellGroup.add(fb);
      const rb = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.14, 0.18), chromeMat);
      rb.position.set(0, 0.36, 2.22);
      shellGroup.add(rb);
      [-0.64, 0.64].forEach((tx) => {
        const tl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 0.08), taillightMat);
        tl.position.set(tx, 0.66, 2.18);
        shellGroup.add(tl);
      });
      addRearPlateAndExhausts(0.56, 2.2, [-0.48, 0.48], 0.32);

    } else if (id === 'cl-thunderbird') {
      // Ford Thunderbird — Sky Blue OPEN-TOP CONVERTIBLE w/ tailfins & cream seats!
      makeExtrudedHull(
        [[-2.24, 0.3], [-2.22, 0.76], [-0.82, 0.82], [1.96, 0.82], [2.24, 0.88], [2.2, 0.36]],
        1.78,
        0.1,
      );
      // Open cream convertible cockpit interior
      const tub = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.24, 1.88), tanLeatherMat);
      tub.position.set(0, 0.84, 0.24);
      shellGroup.add(tub);
      [-0.4, 0.4].forEach((sx) => {
        const back = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.44, 0.16), tanLeatherMat);
        back.position.set(sx, 1.12, 0.78);
        back.rotation.x = 0.22;
        shellGroup.add(back);
      });
      // Chrome wraparound windshield (no roof!)
      const ws = new THREE.Mesh(new THREE.BoxGeometry(1.64, 0.48, 0.08), glassMat);
      ws.position.set(0, 1.24, -0.52);
      ws.rotation.x = 0.56;
      shellGroup.add(ws);
      const wsTop = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.06, 0.1), chromeMat);
      wsTop.position.set(0, 1.44, -0.39);
      shellGroup.add(wsTop);
      povHideMeshes.push(ws, wsTop);

      // Iconic tailfins + round jet taillights
      [-0.86, 0.86].forEach((fx) => {
        const fin = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.26, 1.2), bodyMat);
        fin.position.set(fx, 1.0, 1.62);
        fin.rotation.x = -0.14;
        shellGroup.add(fin);
        const spear = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.08, 4.18), chromeMat);
        spear.position.set(fx * 1.16, 0.58, 0);
        shellGroup.add(spear);
        addRoundLight(shellGroup, fx * 0.84, 0.76, 2.22, 0.15, taillightMat, chromeMat);
        addRoundLight(shellGroup, fx * 0.84, 0.72, -2.28, 0.15, headlightMat, chromeMat);
      });
      // Classic wide chrome bumpers + hood scoop
      const fg = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.24, 0.14), chromeMat);
      fg.position.set(0, 0.56, -2.26);
      shellGroup.add(fg);
      const fb = new THREE.Mesh(new THREE.BoxGeometry(2.12, 0.18, 0.24), chromeMat);
      fb.position.set(0, 0.36, -2.32);
      shellGroup.add(fb);
      const rb = new THREE.Mesh(new THREE.BoxGeometry(2.12, 0.18, 0.24), chromeMat);
      rb.position.set(0, 0.38, 2.28);
      shellGroup.add(rb);
      addRearPlateAndExhausts(0.62, 2.24, [-0.62, 0.62], 0.32);

    } else if (id === 'cl-corvette') {
      // Chevrolet Corvette Stingray — Low yellow shark-nose Coke-bottle coupe!
      makeExtrudedHull(
        [[-2.34, 0.34], [-2.12, 0.68], [-0.72, 0.84], [1.18, 0.84], [2.16, 0.78], [2.2, 0.36]],
        1.72,
        0.14,
      );
      // Pronounced curved Stingray front & rear fender humps
      [-0.9, 0.9].forEach((fx) => {
        const fHump = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.26, 1.38), bodyMat);
        fHump.position.set(fx, 0.86, -1.32);
        shellGroup.add(fHump);
        const rHump = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.24, 1.24), bodyMat);
        rHump.position.set(fx, 0.84, 1.26);
        shellGroup.add(rHump);
        // Side shark gill vents
        const vent = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.24, 0.34), matteBlackMat);
        vent.position.set(fx * 1.1, 0.64, -0.78);
        shellGroup.add(vent);
        // Chrome bumperettes
        const fB = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.14, 0.22), chromeMat);
        fB.position.set(fx * 0.68, 0.38, -2.32);
        shellGroup.add(fB);
        const rB = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.14, 0.22), chromeMat);
        rB.position.set(fx * 0.68, 0.4, 2.24);
        shellGroup.add(rB);
        // Twin Corvette round taillights per side
        addRoundLight(shellGroup, fx * 0.56, 0.72, 2.22, 0.1, taillightMat, chromeMat);
        addRoundLight(shellGroup, fx * 0.82, 0.72, 2.22, 0.1, taillightMat, chromeMat);
        // Hidden pop-up seam headlights
        const hl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.08, 0.18), headlightMat);
        hl.position.set(fx * 0.72, 0.78, -2.14);
        shellGroup.add(hl);
      });
      const cabin = makeExtrudedHull(
        [[-0.86, 0], [-0.36, 0.44], [0.84, 0.44], [1.62, 0]],
        1.32,
        0.08,
        glassMat,
        1.14,
        0.38,
      );
      const roof = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.08, 0.96), bodyMat);
      roof.position.set(0, 1.38, 0.36);
      shellGroup.add(roof);
      povHideMeshes.push(cabin, roof);
      addRearPlateAndExhausts(0.56, 2.22, [-0.54, 0.54], 0.3);

    } else if (id === 'cl-charger') {
      // Dodge Charger R/T — Red aggressive wide long muscle car w/ "01" door badge!
      makeExtrudedHull(
        [[-2.28, 0.32], [-2.28, 0.8], [-0.78, 0.86], [2.18, 0.84], [2.26, 0.36]],
        1.8,
        0.09,
      );
      // Signature wide recessed black Charger full-width grille
      const grille = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.32, 0.16), matteBlackMat);
      grille.position.set(0, 0.68, -2.26);
      shellGroup.add(grille);
      [-0.68, 0.68].forEach((hx) => {
        const hl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.12), headlightMat);
        hl.position.set(hx, 0.68, -2.29);
        shellGroup.add(hl);
      });
      // Iconic "01" door number decals!
      const numTex = createDoorNumberTexture('01', '#18181b', '#f8fafc');
      extraTextures.push(numTex);
      const numMat = new THREE.MeshStandardMaterial({ map: numTex, roughness: 0.4 });
      [-1.02, 1.02].forEach((dx) => {
        const decal = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 0.46), numMat);
        decal.position.set(dx, 0.68, 0.08);
        decal.rotation.y = dx < 0 ? -Math.PI / 2 : Math.PI / 2;
        shellGroup.add(decal);
      });
      // Black Charger buttress rear cabin
      const cabin = makeExtrudedHull(
        [[-0.84, 0], [-0.42, 0.52], [0.92, 0.52], [1.46, 0]],
        1.42,
        0.07,
        glassMat,
        1.22,
        0.24,
      );
      const roof = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.09, 1.16), matteBlackMat);
      roof.position.set(0, 1.5, 0.22);
      shellGroup.add(roof);
      povHideMeshes.push(cabin, roof);
      // Full-width recessed Charger tailbar + chrome bumpers
      const tb = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.2, 0.1), taillightMat);
      tb.position.set(0, 0.72, 2.24);
      shellGroup.add(tb);
      const fb = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.18, 0.22), chromeMat);
      fb.position.set(0, 0.36, -2.32);
      shellGroup.add(fb);
      const rb = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.18, 0.22), chromeMat);
      rb.position.set(0, 0.38, 2.28);
      shellGroup.add(rb);
      addRearPlateAndExhausts(0.56, 2.26, [-0.62, 0.62], 0.3);

    } else if (id === 'cl-camaro') {
      // Chevrolet Camaro SS (Classic 69) — Blue w/ wide white nose band & stripes!
      makeExtrudedHull(
        [[-2.24, 0.32], [-2.24, 0.8], [-0.82, 0.86], [2.14, 0.84], [2.22, 0.38]],
        1.78,
        0.1,
      );
      // Signature white Camaro nose wrap stripe + twin hood stripes
      const noseBand = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.22, 0.28), stripeMat);
      noseBand.position.set(0, 0.68, -2.18);
      shellGroup.add(noseBand);
      addTwinStripes(0.97, 1.52, 0.96);
      const grille = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.26, 0.14), matteBlackMat);
      grille.position.set(0, 0.66, -2.26);
      shellGroup.add(grille);
      [-0.64, 0.64].forEach((hx) => addRoundLight(shellGroup, hx, 0.66, -2.29, 0.12, headlightMat, chromeMat));
      const cabin = makeExtrudedHull(
        [[-0.82, 0], [-0.38, 0.52], [0.84, 0.5], [1.62, 0]],
        1.4,
        0.08,
        glassMat,
        1.22,
        0.3,
      );
      const roof = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.09, 1.1), bodyMat);
      roof.position.set(0, 1.49, 0.26);
      shellGroup.add(roof);
      povHideMeshes.push(cabin, roof);
      const fb = new THREE.Mesh(new THREE.BoxGeometry(2.12, 0.18, 0.22), chromeMat);
      fb.position.set(0, 0.36, -2.32);
      shellGroup.add(fb);
      const rb = new THREE.Mesh(new THREE.BoxGeometry(2.12, 0.18, 0.22), chromeMat);
      rb.position.set(0, 0.38, 2.28);
      shellGroup.add(rb);
      [-0.72, 0.72].forEach((tx) => {
        const tl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.16, 0.08), taillightMat);
        tl.position.set(tx, 0.72, 2.22);
        shellGroup.add(tl);
      });
      addSpoiler(shellGroup, 'lip', 0.94, 2.08, 0.96, bodyMat, matteBlackMat, stripeMat);
      addRearPlateAndExhausts(0.6, 2.22, [-0.56, 0.56], 0.32);

    } else {
      // Classic #1 FREE STARTER: Ford Mustang GT (Red w/ white twin stripes, fastback louvers, chrome bumpers)
      makeExtrudedHull(
        [[-2.26, 0.32], [-2.26, 0.8], [-0.8, 0.86], [2.14, 0.86], [2.22, 0.38]],
        1.76,
        0.1,
      );
      addTwinStripes(0.96, 1.51, 0.96);
      const scoop = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.12, 0.68), bodyMat);
      scoop.position.set(0, 1.0, -1.32);
      shellGroup.add(scoop);
      // Iconic Mustang chrome corral grille + round headlights
      const grille = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.28, 0.12), matteBlackMat);
      grille.position.set(0, 0.66, -2.24);
      shellGroup.add(grille);
      addVaykunBadge(shellGroup, 0, 0.67, -2.31, 0.75, chromeMat);
      [-0.8, 0.8].forEach((hx) => addRoundLight(shellGroup, hx, 0.66, -2.26, 0.13, headlightMat, chromeMat));
      const fb = new THREE.Mesh(new THREE.BoxGeometry(2.12, 0.19, 0.24), chromeMat);
      fb.position.set(0, 0.38, -2.32);
      shellGroup.add(fb);
      const rb = new THREE.Mesh(new THREE.BoxGeometry(2.12, 0.19, 0.24), chromeMat);
      rb.position.set(0, 0.4, 2.28);
      shellGroup.add(rb);
      [-0.99, 0.99].forEach((sx) => {
        const trim = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 4.18), chromeMat);
        trim.position.set(sx, 0.36, 0);
        shellGroup.add(trim);
      });
      // Iconic Mustang GT white lower rocker stripe decal
      const mustangStripeTex = createSideSplashTexture('mustang');
      extraTextures.push(mustangStripeTex);
      const mustangStripeMat = new THREE.MeshStandardMaterial({
        map: mustangStripeTex,
        transparent: true,
        roughness: 0.3,
      });
      [-1, 1].forEach((side) => {
        const dec = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 0.42), mustangStripeMat);
        dec.position.set(side * 1.005, 0.5, 0.04);
        dec.rotation.y = side < 0 ? -Math.PI / 2 : Math.PI / 2;
        shellGroup.add(dec);
      });
      const cabin = makeExtrudedHull(
        [[-0.82, 0], [-0.38, 0.52], [0.84, 0.5], [1.78, 0]],
        1.4,
        0.08,
        glassMat,
        1.2,
        0.34,
      );
      const roof = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.09, 1.1), bodyMat);
      roof.position.set(0, 1.48, 0.28);
      shellGroup.add(roof);
      // Fastback rear window louvers!
      for (let i = 0; i < 4; i++) {
        const l = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.03, 0.12), matteBlackMat);
        l.position.set(0, 1.38 - i * 0.1, 1.05 + i * 0.2);
        l.rotation.x = 0.52;
        shellGroup.add(l);
      }
      povHideMeshes.push(cabin, roof);
      // Classic triple bar taillights
      [-0.74, 0.74].forEach((hx) => {
        [-0.14, 0, 0.14].forEach((tx) => {
          const bar = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.2, 0.08), taillightMat);
          bar.position.set(hx + tx, 0.72, 2.2);
          shellGroup.add(bar);
        });
      });
      addSpoiler(shellGroup, 'lip', 0.94, 2.08, 0.95, bodyMat, matteBlackMat, stripeMat);
      addRearPlateAndExhausts(0.62, 2.2, [-0.56, 0.56], 0.32);
    }

  // =========================================================================
  // CATEGORY 2: SPORTS CARS (6 Unique Modern Models)
  // =========================================================================
  } else if (skin.category === 'sports') {
    if (id === 'sp-porsche') {
      // Porsche 911 Turbo S — Orange w/ iconic curved teardrop roof, round frog-eye lights & wide hips!
      makeExtrudedHull(
        [[-2.14, 0.26], [-2.18, 0.62], [-1.38, 0.84], [1.18, 0.88], [2.14, 0.8], [2.2, 0.38]],
        1.8,
        0.16,
      );
      // Wide rear turbo hips & side intake scoops
      [-0.98, 0.98].forEach((sx) => {
        const hip = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.42, 1.56), bodyMat);
        hip.position.set(sx, 0.66, 1.12);
        shellGroup.add(hip);
        const vent = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.24, 0.38), matteBlackMat);
        vent.position.set(sx * 1.14, 0.62, 0.74);
        shellGroup.add(vent);
        // Round tilted Porsche headlights
        addRoundLight(shellGroup, sx * 0.72, 0.78, -2.02, 0.17, headlightMat, chromeMat);
      });
      const cabin = makeExtrudedHull(
        [[-0.96, 0], [-0.28, 0.54], [0.68, 0.52], [1.72, 0]],
        1.38,
        0.14,
        glassMat,
        1.2,
        0.26,
      );
      const roof = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.1, 0.96), bodyMat);
      roof.position.set(0, 1.48, 0.18);
      shellGroup.add(roof);
      povHideMeshes.push(cabin, roof);
      // Full-width glowing 911 LED rear strip
      const tb = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.08, 0.08), taillightMat);
      tb.position.set(0, 0.82, 2.22);
      shellGroup.add(tb);
      addSpoiler(shellGroup, 'sport', 0.98, 2.02, 1.0, bodyMat, matteBlackMat, accentMat);
      addRearPlateAndExhausts(0.56, 2.2, [-0.54, 0.54], 0.32);

    } else if (id === 'sp-r8') {
      // Audi R8 — White low mid-engine wedge w/ BLACK CARBON SIDE BLADES!
      makeExtrudedHull(
        [[-2.2, 0.22], [-2.28, 0.44], [-1.62, 0.78], [1.2, 0.86], [2.16, 0.82], [2.22, 0.4]],
        1.86,
        0.1,
      );
      // Signature R8 carbon side blades behind doors!
      [-1.06, 1.06].forEach((sx) => {
        const blade = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.54, 0.68), matteBlackMat);
        blade.position.set(sx, 0.84, 0.62);
        shellGroup.add(blade);
        const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 0.1), headlightMat);
        lamp.position.set(sx * 0.68, 0.66, -2.18);
        shellGroup.add(lamp);
      });
      const grille = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.3, 0.14), matteBlackMat);
      grille.position.set(0, 0.48, -2.22);
      shellGroup.add(grille);
      const cabin = makeExtrudedHull(
        [[-1.02, 0], [-0.3, 0.46], [0.84, 0.44], [1.62, 0]],
        1.4,
        0.09,
        glassMat,
        1.14,
        0.2,
      );
      const roof = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.08, 1.08), bodyMat);
      roof.position.set(0, 1.4, 0.2);
      shellGroup.add(roof);
      povHideMeshes.push(cabin, roof);
      const tb = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.09, 0.08), taillightMat);
      tb.position.set(0, 0.8, 2.22);
      shellGroup.add(tb);
      addSpoiler(shellGroup, 'sport', 0.96, 2.04, 1.02, matteBlackMat, matteBlackMat, accentMat);
      addRearPlateAndExhausts(0.56, 2.22, [-0.62, 0.62], 0.32);

    } else if (id === 'sp-m4') {
      // BMW M4 — Lime Green w/ TALL VERTICAL TWIN KIDNEY GRILLES!
      makeExtrudedHull(
        [[-2.18, 0.26], [-2.22, 0.78], [-0.88, 0.88], [1.2, 0.9], [2.14, 0.86], [2.2, 0.4]],
        1.8,
        0.11,
      );
      // Iconic giant tall M4 twin kidney grilles
      addKidneyGrille(shellGroup, 0.56, -2.24, 0.44, 0.54, matteBlackMat, secondaryMat);
      const cabin = makeExtrudedHull(
        [[-0.9, 0], [-0.32, 0.5], [0.84, 0.48], [1.5, 0]],
        1.42,
        0.08,
        glassMat,
        1.22,
        0.26,
      );
      const carbonRoof = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.09, 1.14), matteBlackMat);
      carbonRoof.position.set(0, 1.5, 0.24);
      shellGroup.add(carbonRoof);
      povHideMeshes.push(cabin, carbonRoof);
      [-0.76, 0.76].forEach((hx) => {
        const hl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.1, 0.1), headlightMat);
        hl.position.set(hx, 0.74, -2.2);
        shellGroup.add(hl);
        const tl = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.12, 0.08), taillightMat);
        tl.position.set(hx, 0.8, 2.2);
        shellGroup.add(tl);
      });
      addSpoiler(shellGroup, 'lip', 0.98, 2.08, 0.98, matteBlackMat, matteBlackMat, matteBlackMat);
      addRearPlateAndExhausts(0.56, 2.2, [-0.52, -0.26, 0.26, 0.52], 0.34);

    } else if (id === 'sp-gtr') {
      // Nissan GT-R — Blue w/ quad round glowing red taillights & twin hood vents!
      makeExtrudedHull(
        [[-2.2, 0.26], [-2.22, 0.8], [-0.9, 0.9], [1.22, 0.92], [2.14, 0.9], [2.22, 0.42]],
        1.82,
        0.1,
      );
      // Black boxy front grille + red GT-R emblem + hood vents
      const gtrTex = createGrilleTextTexture('GT-R', '#0b0e14', '#ef4444', '#1e293b');
      extraTextures.push(gtrTex);
      const mouth = new THREE.Mesh(
        new THREE.BoxGeometry(1.22, 0.44, 0.14),
        new THREE.MeshStandardMaterial({ map: gtrTex, roughness: 0.4, metalness: 0.3 }),
      );
      mouth.position.set(0, 0.56, -2.23);
      shellGroup.add(mouth);
      [-0.38, 0.38].forEach((vx) => {
        const vent = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.05, 0.44), matteBlackMat);
        vent.position.set(vx, 0.96, -1.36);
        shellGroup.add(vent);
      });
      const cabin = makeExtrudedHull(
        [[-0.9, 0], [-0.36, 0.5], [0.84, 0.48], [1.5, 0]],
        1.42,
        0.08,
        glassMat,
        1.24,
        0.24,
      );
      const roof = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.09, 1.14), bodyMat);
      roof.position.set(0, 1.52, 0.22);
      shellGroup.add(roof);
      povHideMeshes.push(cabin, roof);
      // Iconic QUAD ROUND GT-R taillights!
      [-0.82, -0.52, 0.52, 0.82].forEach((tx, idx) => {
        addRoundLight(shellGroup, tx, 0.84, 2.22, idx === 0 || idx === 3 ? 0.13 : 0.11, taillightMat);
      });
      [-0.78, 0.78].forEach((hx) => {
        const hl = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.12, 0.1), headlightMat);
        hl.position.set(hx, 0.76, -2.2);
        shellGroup.add(hl);
      });
      addSpoiler(shellGroup, 'sport', 1.0, 2.04, 1.0, bodyMat, matteBlackMat, accentMat);
      addRearPlateAndExhausts(0.56, 2.22, [-0.66, -0.44, 0.44, 0.66], 0.34);

    } else {
      // sp-camaro (yellow w/ black stripes) & sp-mustang (red modern fastback)
      makeExtrudedHull(
        [[-2.18, 0.28], [-2.22, 0.78], [-0.88, 0.9], [1.22, 0.92], [2.14, 0.88], [2.2, 0.42]],
        1.8,
        0.11,
      );
      if (id === 'sp-camaro') {
        addTwinStripes(0.99, 1.55, 1.02);
      }
      const grille = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.3, 0.12), matteBlackMat);
      grille.position.set(0, 0.58, -2.22);
      shellGroup.add(grille);
      const cabin = makeExtrudedHull(
        [[-0.92, 0], [-0.34, 0.52], [0.84, 0.5], [1.52, 0]],
        1.42,
        0.08,
        glassMat,
        1.24,
        0.26,
      );
      const roof = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.08, 1.16), bodyMat);
      roof.position.set(0, 1.52, 0.24);
      shellGroup.add(roof);
      povHideMeshes.push(cabin, roof);
      [-0.76, 0.76].forEach((hx) => {
        const hl = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.1, 0.1), headlightMat);
        hl.position.set(hx, 0.76, -2.2);
        shellGroup.add(hl);
        [-0.14, 0, 0.14].forEach((tx) => {
          const bar = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.22, 0.08), taillightMat);
          bar.position.set(hx * 0.92 + tx, 0.82, 2.2);
          shellGroup.add(bar);
        });
      });
      addSpoiler(shellGroup, skin.spoilerStyle, 1.0, 2.04, 0.98, bodyMat, matteBlackMat, accentMat);
      addRearPlateAndExhausts(0.56, 2.2, [-0.64, 0.64], 0.36);
    }

  // =========================================================================
  // CATEGORY 3: SUV (6 Distinct Full-Size & Luxury SUVs)
  // =========================================================================
  } else if (skin.category === 'suv') {
    const isG = id === 'suv-gclass';
    const isRange = id === 'suv-rangerover';
    const isX5 = id === 'suv-x5';
    const isJeep = id === 'suv-cherokee';
    const isLexus = id === 'suv-lexus';

    const bodyBox = new THREE.Mesh(
      new THREE.BoxGeometry(2.08, isG ? 0.98 : 0.92, isG ? 4.28 : 4.44),
      bodyMat,
    );
    bodyBox.position.set(0, 0.82, 0);
    bodyBox.castShadow = true;
    bodyBox.receiveShadow = true;
    shellGroup.add(bodyBox);

    const hood = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.14, 1.48), bodyMat);
    hood.position.set(0, isG ? 1.34 : 1.28, -1.36);
    shellGroup.add(hood);

    // Side steps & arches
    [-1.08, 1.08].forEach((sx) => {
      const step = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.09, 2.18), matteBlackMat);
      step.position.set(sx, 0.32, 0.05);
      shellGroup.add(step);
      [-1.32, 1.32].forEach((fz) => {
        const arch = new THREE.Mesh(
          new THREE.BoxGeometry(isG ? 0.2 : 0.14, 0.48, 1.18),
          isG ? matteBlackMat : bodyMat,
        );
        arch.position.set(sx, 0.62, fz);
        shellGroup.add(arch);
      });
    });

    // Signature per-brand grilles!
    if (isX5) {
      addKidneyGrille(shellGroup, 0.92, -2.23, 0.52, 0.44, chromeMat, matteBlackMat);
    } else if (isJeep) {
      addSevenSlotGrille(shellGroup, 0.92, -2.23, 1.36, 0.38, chromeMat, matteBlackMat);
    } else if (isLexus) {
      // Bold hourglass pinched spindle grille (wide bottom, pinched middle, wide top)
      const spindle = makeExtrudedHull(
        [[-0.78, 0], [-0.46, 0.38], [-0.64, 0.66], [0.64, 0.66], [0.46, 0.38], [0.78, 0]],
        0.16,
        0.02,
        matteBlackMat,
        0.78,
        -2.23,
      );
      spindle.rotation.y = Math.PI / 2;
      const rim = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.055, 0.18), chromeMat);
      rim.position.set(0, 0.46, -2.24);
      shellGroup.add(rim);
    } else if (isG) {
      const gBg = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.46, 0.14), matteBlackMat);
      gBg.position.set(0, 0.96, -2.14);
      shellGroup.add(gBg);
      for (let i = 0; i < 3; i++) {
        const s = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.05, 0.16), chromeMat);
        s.position.set(0, 0.84 + i * 0.12, -2.16);
        shellGroup.add(s);
      }
      // G-Class signature fender-top turn indicators!
      [-0.86, 0.86].forEach((tx) => {
        const ind = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 0.18), amberLedMat);
        ind.position.set(tx, 1.4, -1.78);
        shellGroup.add(ind);
      });
      // Exposed rear spare tire on G-Class tailgate!
      const spGeo = new THREE.CylinderGeometry(0.48, 0.48, 0.32, 16);
      spGeo.rotateX(Math.PI / 2);
      const sp = new THREE.Mesh(spGeo, matteBlackMat);
      sp.position.set(0, 1.24, 2.26);
      sp.castShadow = true;
      shellGroup.add(sp);
    } else if (isRange) {
      const rBg = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.28, 0.12), matteBlackMat);
      rBg.position.set(0, 0.94, -2.23);
      shellGroup.add(rBg);
      const rBar = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.06, 0.14), chromeMat);
      rBar.position.set(0, 0.94, -2.25);
      shellGroup.add(rBar);
    } else {
      // Toyota Land Cruiser — Huge bold 4-slat horizontal chrome grille!
      const gBg = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.56, 0.14), matteBlackMat);
      gBg.position.set(0, 0.88, -2.22);
      shellGroup.add(gBg);
      for (let i = 0; i < 4; i++) {
        const slat = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.065, 0.18), chromeMat);
        slat.position.set(0, 0.68 + i * 0.13, -2.24);
        shellGroup.add(slat);
      }
    }

    // Thick bumpers
    const zF = isG ? -2.16 : -2.24;
    const zR = isG ? 2.16 : 2.22;
    const fB = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.28, 0.24), isG ? matteBlackMat : bodyMat);
    fB.position.set(0, 0.48, zF);
    shellGroup.add(fB);
    const rB = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.28, 0.24), isG ? matteBlackMat : bodyMat);
    rB.position.set(0, 0.48, zR);
    shellGroup.add(rB);

    // Tall boxy cabin (Range Rover Sport gets signature black floating roof!)
    const cabin = makeExtrudedHull(
      isG
        ? [[-0.86, 0], [-0.74, 0.84], [1.96, 0.84], [2.04, 0]]
        : isLexus
          ? [[-0.88, 0], [-0.46, 0.74], [1.62, 0.74], [2.04, 0]]
          : [[-0.88, 0], [-0.5, 0.8], [1.92, 0.8], [2.06, 0]],
      1.82,
      0.06,
      glassMat,
      1.66,
      0.5,
    );
    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(1.88, 0.12, isLexus ? 2.18 : 2.66),
      isRange ? matteBlackMat : bodyMat,
    );
    roof.position.set(0, isG ? 2.12 : isLexus ? 2.02 : 2.08, 0.62);
    roof.castShadow = true;
    shellGroup.add(roof);
    povHideMeshes.push(cabin, roof);

    if (!isG) {
      [-0.78, 0.78].forEach((rx) => {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.12, 2.16), chromeMat);
        rail.position.set(rx, isLexus ? 2.12 : 2.18, 0.62);
        shellGroup.add(rail);
        povHideMeshes.push(rail);
      });
    }

    [-0.8, 0.8].forEach((hx) => {
      if (isG) addRoundLight(shellGroup, hx, 0.96, zF - 0.02, 0.16, headlightMat, chromeMat);
      else {
        const hl = new THREE.Mesh(new THREE.BoxGeometry(0.42, isLexus ? 0.12 : 0.22, 0.12), headlightMat);
        hl.position.set(hx, 0.96, zF);
        shellGroup.add(hl);
      }
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.24, 0.1), taillightMat);
      tl.position.set(hx, 1.0, zR);
      shellGroup.add(tl);
    });
    addRearPlateAndExhausts(0.72, zR, [-0.62], 0.36);

  // =========================================================================
  // CATEGORY 4: OFF-ROAD CARS + SC-OBSIDIAN ARMORED HYPER-SUV (7 Models)
  // =========================================================================
  } else if (skin.category === 'offroad' || isObsidianX) {
    const isTruck = id === 'off-raptor' || id === 'off-hilux';
    const isWrangler = id === 'off-wrangler';
    const isDefender = id === 'off-defender';
    const isG4x4 = id === 'off-g4x4';
    const isBronco = id === 'off-bronco';

    const chassisLen = isTruck ? 4.46 : isWrangler ? 3.74 : 4.18;
    const baseChassis = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.24, chassisLen), matteBlackMat);
    baseChassis.position.set(0, 0.44, 0);
    shellGroup.add(baseChassis);

    if (isTruck) {
      const lowerCab = new THREE.Mesh(new THREE.BoxGeometry(2.06, 0.74, 2.7), bodyMat);
      lowerCab.position.set(0, 0.9, -0.82);
      lowerCab.castShadow = true;
      shellGroup.add(lowerCab);

      const bedFloor = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.16, 1.8), matteBlackMat);
      bedFloor.position.set(0, 0.64, 1.38);
      shellGroup.add(bedFloor);
      [-0.95, 0.95].forEach((bx) => {
        const wall = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.7, 1.82), bodyMat);
        wall.position.set(bx, 0.92, 1.38);
        shellGroup.add(wall);
      });
      const tailgate = new THREE.Mesh(new THREE.BoxGeometry(2.06, 0.7, 0.18), bodyMat);
      tailgate.position.set(0, 0.92, 2.22);
      shellGroup.add(tailgate);

      const spareGeo = new THREE.CylinderGeometry(0.46, 0.46, 0.34, 16);
      const spare = new THREE.Mesh(spareGeo, matteBlackMat);
      spare.position.set(0, 1.08, 1.48);
      spare.rotation.x = 0.52;
      shellGroup.add(spare);

      // Black roll bar
      [-0.82, 0.82].forEach((rx) => {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.92, 8), matteBlackMat);
        leg.position.set(rx, 1.56, 0.82);
        leg.rotation.x = 0.32;
        shellGroup.add(leg);
      });
      const cross = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 1.72, 8), matteBlackMat);
      cross.rotation.z = Math.PI / 2;
      cross.position.set(0, 1.94, 0.64);
      shellGroup.add(cross);

      const cabGlass = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.72, 1.36), glassMat);
      cabGlass.position.set(0, 1.56, -0.18);
      shellGroup.add(cabGlass);
      const cabRoof = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.12, 1.42), bodyMat);
      cabRoof.position.set(0, 1.96, -0.18);
      shellGroup.add(cabRoof);
      povHideMeshes.push(cabGlass, cabRoof);

      // Toyota Hilux snorkel + mountain side splash decals!
      if (id === 'off-hilux') {
        const snorkel = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 1.12, 8), matteBlackMat);
        snorkel.position.set(1.06, 1.44, -0.84);
        snorkel.rotation.x = 0.16;
        shellGroup.add(snorkel);
        const hiluxTex = createSideSplashTexture('hilux');
        extraTextures.push(hiluxTex);
        const hiluxMat = new THREE.MeshStandardMaterial({ map: hiluxTex, transparent: true, roughness: 0.45 });
        [-1, 1].forEach((side) => {
          const dec = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.68), hiluxMat);
          dec.position.set(side * 1.055, 0.9, 0.85);
          dec.rotation.y = side < 0 ? -Math.PI / 2 : Math.PI / 2;
          shellGroup.add(dec);
        });
      }
      // Ford F-150 Raptor cyan/black splash decals + 3 amber grille marker lights + skid plate!
      if (id === 'off-raptor') {
        [-0.36, 0, 0.36].forEach((ax) => {
          const m = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.07, 0.14), amberLedMat);
          m.position.set(ax, 1.14, -2.27);
          shellGroup.add(m);
        });
        const skid = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.24, 0.34), chromeMat);
        skid.position.set(0, 0.44, -2.18);
        skid.rotation.x = 0.32;
        shellGroup.add(skid);
        const rapTex = createSideSplashTexture('raptor');
        extraTextures.push(rapTex);
        const rapMat = new THREE.MeshStandardMaterial({ map: rapTex, transparent: true, roughness: 0.35 });
        [-1, 1].forEach((side) => {
          const dec = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 0.72), rapMat);
          dec.position.set(side * 1.055, 0.92, 0.72);
          dec.rotation.y = side < 0 ? -Math.PI / 2 : Math.PI / 2;
          shellGroup.add(dec);
        });
      }
    } else {
      // Boxy 4x4 SUV / Crawler / Defender / G4x4 / Bronco / Obsidian X
      const len = isWrangler ? 3.68 : 4.08;
      const lowerBody = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.84, len), bodyMat);
      lowerBody.position.set(0, 0.9, 0);
      lowerBody.castShadow = true;
      shellGroup.add(lowerBody);

      const boxCabin = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.76, isWrangler ? 2.08 : 2.38), glassMat);
      boxCabin.position.set(0, 1.66, 0.52);
      shellGroup.add(boxCabin);

      const hardTop = new THREE.Mesh(
        new THREE.BoxGeometry(1.9, 0.12, isWrangler ? 2.18 : 2.48),
        isDefender ? chromeMat : matteBlackMat,
      );
      hardTop.position.set(0, 2.08, 0.52);
      shellGroup.add(hardTop);

      // Exposed rear tailgate spare tire
      const spGeo = new THREE.CylinderGeometry(0.5, 0.5, 0.36, 16);
      spGeo.rotateX(Math.PI / 2);
      const sp = new THREE.Mesh(spGeo, matteBlackMat);
      sp.position.set(0, 1.18, len / 2 + 0.16);
      sp.castShadow = true;
      shellGroup.add(sp);

      // Defender overland roof rack + side storage box
      if (isDefender) {
        const rack = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.12, 2.1), matteBlackMat);
        rack.position.set(0, 2.22, 0.54);
        shellGroup.add(rack);
        const sideBox = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.42, 0.56), matteBlackMat);
        sideBox.position.set(1.02, 1.62, 1.05);
        shellGroup.add(sideBox);
        povHideMeshes.push(rack);
      }
      if (isG4x4) {
        [-0.86, 0.86].forEach((tx) => {
          const ind = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 0.18), amberLedMat);
          ind.position.set(tx, 1.4, -1.78);
          shellGroup.add(ind);
        });
      }
      povHideMeshes.push(boxCabin, hardTop);
    }

    // Wide flared matte-black wheel arches
    const archZ = isWrangler ? 1.24 : 1.32;
    [-1.1, 1.1].forEach((ax) => {
      [-archZ, archZ].forEach((az) => {
        const flare = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.28, 1.22), matteBlackMat);
        flare.position.set(ax, 0.86, az);
        shellGroup.add(flare);
      });
    });

    const zFront = isWrangler ? -1.94 : isTruck ? -2.28 : -2.14;
    const bullBar = new THREE.Mesh(new THREE.BoxGeometry(2.18, 0.26, 0.32), matteBlackMat);
    bullBar.position.set(0, 0.62, zFront);
    shellGroup.add(bullBar);
    const hoop = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.44, 0.12), matteBlackMat);
    hoop.position.set(0, 0.92, zFront - 0.06);
    shellGroup.add(hoop);
    // Red tow hooks!
    [-0.56, 0.56].forEach((tx) => {
      const hook = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.14, 0.14), taillightMat);
      hook.position.set(tx, 0.54, zFront - 0.14);
      shellGroup.add(hook);
    });

    if (isWrangler) {
      addSevenSlotGrille(shellGroup, 0.98, zFront + 0.08, 1.36, 0.44, matteBlackMat, bodyMat);
    } else if (id === 'off-raptor') {
      const fTex = createGrilleTextTexture('FORD', '#09090b', '#cbd5e1', '#1e293b');
      extraTextures.push(fTex);
      const gr = new THREE.Mesh(
        new THREE.BoxGeometry(1.42, 0.46, 0.12),
        new THREE.MeshStandardMaterial({ map: fTex, roughness: 0.55, metalness: 0.25 }),
      );
      gr.position.set(0, 0.98, zFront + 0.08);
      shellGroup.add(gr);
    } else if (id === 'off-hilux') {
      const tTex = createGrilleTextTexture('TOYOTA', '#0f172a', '#f8fafc', '#334155');
      extraTextures.push(tTex);
      const gr = new THREE.Mesh(
        new THREE.BoxGeometry(1.4, 0.44, 0.12),
        new THREE.MeshStandardMaterial({ map: tTex, roughness: 0.5, metalness: 0.25 }),
      );
      gr.position.set(0, 0.98, zFront + 0.08);
      shellGroup.add(gr);
    } else if (isBronco) {
      const bTex = createGrilleTextTexture('BRONCO', '#111318', '#f8fafc');
      extraTextures.push(bTex);
      const gr = new THREE.Mesh(
        new THREE.BoxGeometry(1.42, 0.42, 0.12),
        new THREE.MeshStandardMaterial({ map: bTex, roughness: 0.5 }),
      );
      gr.position.set(0, 0.98, zFront + 0.08);
      shellGroup.add(gr);
    } else if (isDefender) {
      const dTex = createGrilleTextTexture('DEFENDER', '#18181b', '#e2e8f0', '#334155');
      extraTextures.push(dTex);
      const gr = new THREE.Mesh(
        new THREE.BoxGeometry(1.38, 0.42, 0.12),
        new THREE.MeshStandardMaterial({ map: dTex, roughness: 0.5 }),
      );
      gr.position.set(0, 0.98, zFront + 0.08);
      shellGroup.add(gr);
    } else {
      const gr = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.44, 0.1), matteBlackMat);
      gr.position.set(0, 0.98, zFront + 0.08);
      shellGroup.add(gr);
    }

    [-0.7, 0.7].forEach((hx) => {
      if (isBronco) {
        addRoundLight(shellGroup, hx, 0.98, zFront + 0.1, 0.16, headlightMat);
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.06, 0.12), headlightMat);
        bar.position.set(hx * 0.4, 0.98, zFront + 0.11);
        shellGroup.add(bar);
      } else if (isWrangler || isG4x4 || isDefender) {
        addRoundLight(shellGroup, hx, 0.98, zFront + 0.1, 0.16, headlightMat, chromeMat);
      } else {
        const hl = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.22, 0.12), headlightMat);
        hl.position.set(hx, 0.98, zFront + 0.1);
        shellGroup.add(hl);
      }
    });

    // Roof amber LED light bar on trucks, G4x4 & Obsidian X!
    if (isTruck || isG4x4 || isObsidianX || isDefender) {
      addRoofLightBar(
        shellGroup,
        isTruck ? 2.06 : 2.18,
        isTruck ? -0.78 : -0.58,
        1.44,
        5,
        matteBlackMat,
        0xfef08a,
        0xf59e0b,
        povHideMeshes,
      );
    }

    const zRear = isWrangler ? 1.88 : isTruck ? 2.24 : 2.08;
    [-0.86, 0.86].forEach((tx) => {
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.34, 0.1), taillightMat);
      tl.position.set(tx, 0.92, zRear);
      shellGroup.add(tl);
    });
    addRearPlateAndExhausts(0.76, zRear, [-0.56, 0.56], 0.44);

  // =========================================================================
  // CATEGORY 5: ELECTRIC CARS (6 Futuristic EVs)
  // =========================================================================
  } else if (skin.category === 'electric') {
    const isEvSuv = id === 'ev-ix' || id === 'ev-eqs';
    const isLucid = id === 'ev-lucid';
    const isRimac = id === 'ev-rimac';
    const isEtron = id === 'ev-etron';

    if (isEvSuv) {
      // BMW iX (Lime tall kidney) & Mercedes EQS SUV (Smooth rounded one-bow EV SUV)
      makeExtrudedHull(
        [[-2.2, 0.3], [-2.26, 0.88], [-1.0, 1.06], [1.96, 1.06], [2.2, 0.54]],
        1.9,
        0.16,
      );
      const cabin = makeExtrudedHull(
        [[-0.94, 0], [-0.36, 0.68], [1.62, 0.68], [2.04, 0]],
        1.64,
        0.12,
        glassMat,
        1.64,
        0.48,
      );
      const roof = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.09, 2.1), bodyMat);
      roof.position.set(0, 2.0, 0.54);
      shellGroup.add(roof);
      povHideMeshes.push(cabin, roof);

      if (id === 'ev-ix') {
        addKidneyGrille(shellGroup, 0.72, -2.26, 0.44, 0.62, matteBlackMat, neonCyanMat);
      } else {
        // Mercedes EQS glossy curved black star-pattern front panel + LED blade
        const eqsTex = createEqsStarPanelTexture();
        extraTextures.push(eqsTex);
        const panel = new THREE.Mesh(
          new THREE.BoxGeometry(1.62, 0.42, 0.14),
          new THREE.MeshPhysicalMaterial({ map: eqsTex, roughness: 0.08, metalness: 0.4, clearcoat: 1.0 }),
        );
        panel.position.set(0, 0.76, -2.26);
        shellGroup.add(panel);
        const blade = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.07, 0.12), neonCyanMat);
        blade.position.set(0, 0.98, -2.26);
        shellGroup.add(blade);
      }
      const rBlade = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.08, 0.1), taillightMat);
      rBlade.position.set(0, 0.92, 2.24);
      shellGroup.add(rBlade);
      addRearPlateAndExhausts(0.58, 2.24, [-0.58, 0.58], 0.38);
    } else {
      // Low sleek EV Hypercar / Sedan (Tesla Model S, Rimac Nevera, Lucid Air, Audi e-tron GT)
      makeExtrudedHull(
        [[-2.2, 0.24], [-2.32, 0.48], [-1.66, 0.8], [-0.62, 0.9], [1.24, 0.9], [2.14, 0.84], [2.26, 0.46]],
        1.82,
        0.14,
      );
      const cabin = makeExtrudedHull(
        [[-1.08, 0], [-0.32, 0.46], [0.92, 0.44], [1.72, 0]],
        1.42,
        0.1,
        glassMat,
        1.14,
        0.14,
      );
      povHideMeshes.push(cabin);

      if (isLucid) {
        // Signature horizontal blade lightbar front & rear
        const bar = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.075, 0.1), chromeMat);
        bar.position.set(0, 0.7, -2.28);
        shellGroup.add(bar);
        const led = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.045, 0.12), neonCyanMat);
        led.position.set(0, 0.7, -2.3);
        shellGroup.add(led);
      } else if (isEtron) {
        const mask = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.36, 0.12), matteBlackMat);
        mask.position.set(0, 0.56, -2.26);
        shellGroup.add(mask);
      } else if (isRimac) {
        // Deep dark boomerang aero channels on sides
        [-1.02, 1.02].forEach((sx) => {
          const ch = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.32, 1.24), matteBlackMat);
          ch.position.set(sx, 0.54, 0.18);
          shellGroup.add(ch);
        });
      }

      // Luminous EV neon side skirts & full-width light bars
      [-1.04, 1.04].forEach((sx) => {
        const strip = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 3.2), neonCyanMat);
        strip.position.set(sx, 0.28, 0);
        shellGroup.add(strip);
      });
      const rLed = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.08, 0.09), isLucid ? neonCyanMat : taillightMat);
      rLed.position.set(0, 0.8, 2.26);
      shellGroup.add(rLed);
      [-0.72, 0.72].forEach((hx) => {
        const hl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.075, 0.1), headlightMat);
        hl.position.set(hx, 0.68, -2.26);
        shellGroup.add(hl);
      });

      addSpoiler(shellGroup, skin.spoilerStyle, 0.96, 2.08, 1.0, bodyMat, matteBlackMat, neonCyanMat);
      addRearPlateAndExhausts(0.5, 2.26, [-0.55, 0.55], 0.34);
    }

  // =========================================================================
  // CATEGORY 7: ROLLS-ROYCE LUXURY (Pantheon Grille + Spirit of Ecstasy!)
  // =========================================================================
  } else if (skin.category === 'rollsroyce') {
    const isRrSuv = id === 'rr-cullinan';
    const isTwoTone = id !== 'rr-cullinan' && id !== 'rr-ghost';
    const zF = -2.28;
    const zR = 2.26;
    const hoodY = isRrSuv ? 1.18 : 1.02;

    if (isRrSuv) {
      // Rolls-Royce Cullinan: majestic tall boxed ultra-luxury SUV
      makeExtrudedHull(
        [[-2.24, 0.28], [-2.28, 1.14], [-0.92, 1.18], [2.04, 1.16], [2.24, 0.42]],
        1.94,
        0.1,
      );
      const cabin = makeExtrudedHull(
        [[-0.86, 0], [-0.42, 0.72], [1.82, 0.72], [2.12, 0]],
        1.74,
        0.08,
        glassMat,
        1.8,
        0.62,
      );
      const roof = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.09, 2.34), secondaryMat);
      roof.position.set(0, 2.02, 0.72);
      shellGroup.add(roof);
      povHideMeshes.push(cabin, roof);
    } else {
      // Phantom / Ghost / Spectre / Wraith / Boat Tail: long stately royal bonnet + cabin
      const cabinTop = id === 'rr-phantom' || id === 'rr-ghost' ? 0.62 : 0.5;
      const rearDeck = id === 'rr-wraith' ? 1.65 : id === 'rr-boat' ? 1.98 : 1.88;
      makeExtrudedHull(
        [[-2.26, 0.24], [-2.3, hoodY], [-0.72, hoodY + 0.03], [rearDeck, 0.94], [2.26, 0.36]],
        1.9,
        0.08,
      );
      const cabin = makeExtrudedHull(
        [[-0.68, 0], [-0.24, cabinTop], [1.28, cabinTop], [1.72, 0]],
        1.64,
        0.07,
        glassMat,
        1.6,
        0.44,
      );
      const roof = new THREE.Mesh(
        new THREE.BoxGeometry(1.6, 0.08, 1.62),
        isTwoTone ? secondaryMat : bodyMat,
      );
      roof.position.set(0, hoodY + cabinTop + 0.04, 0.46);
      shellGroup.add(roof);
      povHideMeshes.push(cabin, roof);

      if (isTwoTone) {
        // Signature satin-contrast Rolls-Royce long bonnet panel
        const bonnet = new THREE.Mesh(new THREE.BoxGeometry(1.64, 0.06, 1.54), secondaryMat);
        bonnet.position.set(0, hoodY + 0.02, -1.48);
        shellGroup.add(bonnet);
      }
    }

    // Iconic towering vertical Chrome Pantheon Grille
    const gW = isRrSuv ? 0.98 : 0.9;
    const gH = isRrSuv ? 0.72 : 0.64;
    const gY = isRrSuv ? 0.78 : 0.66;
    const bezel = new THREE.Mesh(new THREE.BoxGeometry(gW + 0.14, gH + 0.14, 0.14), chromeMat);
    bezel.position.set(0, gY, zF - 0.02);
    shellGroup.add(bezel);
    const core = new THREE.Mesh(new THREE.BoxGeometry(gW, gH, 0.15), matteBlackMat);
    core.position.set(0, gY, zF - 0.025);
    shellGroup.add(core);
    // 11 gleaming vertical chrome vanes
    for (let i = -5; i <= 5; i++) {
      const vane = new THREE.Mesh(new THREE.BoxGeometry(0.032, gH - 0.02, 0.05), chromeMat);
      vane.position.set(i * (gW / 11.8), gY, zF - 0.09);
      shellGroup.add(vane);
    }
    // Small royal RR chrome crest plaque on grille brow
    const plaque = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.11, 0.05), chromeMat);
    plaque.position.set(0, gY + gH * 0.5 + 0.02, zF - 0.1);
    shellGroup.add(plaque);

    // Spirit of Ecstasy winged ornament standing atop the radiator crest
    const ornamentGroup = new THREE.Group();
    ornamentGroup.position.set(0, gY + gH * 0.5 + 0.1, zF - 0.04);
    const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.06, 0.05, 10), chromeMat);
    ornamentGroup.add(pedestal);
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.032, 0.16, 8), goldMat);
    torso.position.set(0, 0.1, 0);
    torso.rotation.x = -0.18;
    ornamentGroup.add(torso);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 8), goldMat);
    head.position.set(0, 0.2, -0.02);
    ornamentGroup.add(head);
    [-1, 1].forEach((side) => {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.06, 0.025), goldMat);
      wing.position.set(side * 0.04, 0.13, 0.035);
      wing.rotation.y = side * 0.45;
      wing.rotation.x = -0.35;
      ornamentGroup.add(wing);
    });
    shellGroup.add(ornamentGroup);

    // Slim royal rectangular LED headlights + lower chrome bumper blade
    [-0.72, 0.72].forEach((hx) => {
      const housing = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.16, 0.12), chromeMat);
      housing.position.set(hx, gY + 0.16, zF - 0.01);
      shellGroup.add(housing);
      const lens = new THREE.Mesh(new THREE.BoxGeometry(0.39, 0.09, 0.13), headlightMat);
      lens.position.set(hx, gY + 0.16, zF - 0.025);
      shellGroup.add(lens);
    });
    const frontBlade = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.06, 0.16), chromeMat);
    frontBlade.position.set(0, 0.34, zF);
    shellGroup.add(frontBlade);

    // Signature gleaming chrome side sill & waist molding
    [-0.99, 0.99].forEach((sx) => {
      const sill = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.07, 3.6), chromeMat);
      sill.position.set(sx, 0.32, 0);
      shellGroup.add(sill);
      const coachLine = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.035, 3.5), goldMat);
      coachLine.position.set(sx, hoodY - 0.1, 0);
      shellGroup.add(coachLine);
    });

    // Chrome-framed vertical jewel taillights + rear chrome bumper trim
    [-0.78, 0.78].forEach((tx) => {
      const tFrame = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.36, 0.08), chromeMat);
      tFrame.position.set(tx, isRrSuv ? 0.92 : 0.78, zR);
      shellGroup.add(tFrame);
      const tLens = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.28, 0.09), taillightMat);
      tLens.position.set(tx, isRrSuv ? 0.92 : 0.78, zR + 0.02);
      shellGroup.add(tLens);
    });
    const rearBlade = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.06, 0.14), chromeMat);
    rearBlade.position.set(0, 0.34, zR);
    shellGroup.add(rearBlade);
    addRearPlateAndExhausts(isRrSuv ? 0.64 : 0.56, zR + 0.02, [-0.58, 0.58], 0.33);

  // =========================================================================
  // CATEGORY 6: SUPERCARS (Most Expensive — Vaykun GT + 5 Unique Beasts!)
  // =========================================================================
  } else {
    if (isVaykunGt) {
      // Flagship VAYKUN GT — Red/Carbon/Gold hypercar with hood fangs, roof scoop & dual GT wing!
      makeExtrudedHull(
        [[-2.22, 0.2], [-2.34, 0.36], [-1.82, 0.66], [-0.82, 0.84], [1.22, 0.9], [2.14, 0.86], [2.26, 0.44]],
        1.78,
        0.12,
        secondaryMat,
        0.58,
      );
      const chin = new THREE.Mesh(new THREE.BoxGeometry(2.22, 0.09, 0.2), bodyMat);
      chin.position.set(0, 0.22, -2.44);
      shellGroup.add(chin);
      [-0.24, 0.24].forEach((sx) => {
        const fang = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.08, 1.48), bodyMat);
        fang.position.set(sx, 0.8, -1.48);
        fang.rotation.x = 0.21;
        fang.rotation.y = sx < 0 ? -0.18 : 0.18;
        shellGroup.add(fang);
      });
      [-0.95, 0.95].forEach((sx) => {
        const ff = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.34, 1.25), bodyMat);
        ff.position.set(sx, 0.62, -1.35);
        ff.rotation.x = 0.12;
        shellGroup.add(ff);
        const sb = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.28, 1.85), bodyMat);
        sb.position.set(sx * 1.03, 0.52, 0.16);
        shellGroup.add(sb);
        const rh = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.44, 1.55), bodyMat);
        rh.position.set(sx * 1.01, 0.72, 1.38);
        shellGroup.add(rh);
      });
      addVaykunBadge(shellGroup, 0, 0.64, -2.14, 1.15, goldMat);
      [-0.68, 0.68].forEach((hx) => {
        const bez = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.14, 0.12), bodyMat);
        bez.position.set(hx, 0.66, -2.2);
        bez.rotation.y = hx < 0 ? 0.24 : -0.24;
        shellGroup.add(bez);
        const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.06, 0.14), headlightMat);
        lamp.position.set(hx, 0.66, -2.22);
        lamp.rotation.y = hx < 0 ? 0.24 : -0.24;
        shellGroup.add(lamp);
      });
      const cabin = makeExtrudedHull(
        [[-1.02, 0], [-0.34, 0.48], [0.88, 0.44], [1.56, 0]],
        1.32,
        0.08,
        glassMat,
        1.14,
        0.16,
      );
      const roof = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.09, 1.32), bodyMat);
      roof.position.set(0, 1.41, 0.2);
      shellGroup.add(roof);
      const scoop = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.18, 0.72), bodyMat);
      scoop.position.set(0, 1.5, 0.16);
      shellGroup.add(scoop);
      povHideMeshes.push(cabin, roof, scoop);
      const tb = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.09, 0.08), taillightMat);
      tb.position.set(0, 0.84, 2.26);
      shellGroup.add(tb);
      addSpoiler(shellGroup, 'dual', 0.98, 2.08, 1.02, bodyMat, secondaryMat, accentMat);
      addRearPlateAndExhausts(0.56, 2.26, [-0.55, 0, 0.55], 0.34);

    } else if (id === 'sc-valkyrie') {
      // Valkyrie Gold — Yellow twin-black-stripe hyper muscle coupe (Screenshot 11 bottom center!)
      makeExtrudedHull(
        [[-2.24, 0.28], [-2.26, 0.82], [-0.84, 0.9], [1.34, 0.9], [2.18, 0.86], [2.24, 0.4]],
        1.86,
        0.11,
      );
      addTwinStripes(0.98, 1.54, 0.98);
      const gr = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.3, 0.14), matteBlackMat);
      gr.position.set(0, 0.68, -2.26);
      shellGroup.add(gr);
      [-0.72, -0.46, 0.46, 0.72].forEach((hx) => addRoundLight(shellGroup, hx, 0.68, -2.28, 0.1, headlightMat));
      const cabin = makeExtrudedHull(
        [[-0.86, 0], [-0.36, 0.52], [0.84, 0.5], [1.46, 0]],
        1.44,
        0.08,
        glassMat,
        1.24,
        0.24,
      );
      const roof = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.09, 1.16), bodyMat);
      roof.position.set(0, 1.5, 0.22);
      shellGroup.add(roof);
      povHideMeshes.push(cabin, roof);
      const tb = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.14, 0.08), taillightMat);
      tb.position.set(0, 0.8, 2.24);
      shellGroup.add(tb);
      addSpoiler(shellGroup, 'lip', 0.96, 2.1, 0.98, matteBlackMat, matteBlackMat, goldMat);
      addRearPlateAndExhausts(0.56, 2.24, [-0.62, 0.62], 0.34);

    } else if (id === 'sc-solar') {
      // Solar Pearl — Sleek white grand-touring coupe w/ wide honeycomb grille
      makeExtrudedHull(
        [[-2.2, 0.24], [-2.28, 0.58], [-1.3, 0.84], [1.26, 0.86], [2.14, 0.8], [2.2, 0.38]],
        1.82,
        0.14,
      );
      const gr = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.34, 0.14), matteBlackMat);
      gr.position.set(0, 0.5, -2.26);
      shellGroup.add(gr);
      [-0.74, 0.74].forEach((hx) => {
        const hl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.1, 0.1), headlightMat);
        hl.position.set(hx, 0.74, -2.18);
        shellGroup.add(hl);
      });
      const cabin = makeExtrudedHull(
        [[-0.92, 0], [-0.34, 0.48], [0.84, 0.46], [1.56, 0]],
        1.38,
        0.09,
        glassMat,
        1.16,
        0.26,
      );
      const roof = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.08, 1.08), bodyMat);
      roof.position.set(0, 1.42, 0.24);
      shellGroup.add(roof);
      povHideMeshes.push(cabin, roof);
      const tb = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.09, 0.08), taillightMat);
      tb.position.set(0, 0.78, 2.2);
      shellGroup.add(tb);
      addSpoiler(shellGroup, 'lip', 0.92, 2.08, 0.96, bodyMat, matteBlackMat, accentMat);
      addRearPlateAndExhausts(0.54, 2.2, [-0.58, 0.58], 0.32);

    } else {
      // Venom Lime & Diablo Corsa — Low wide mid-engine track wedge supercars with high GT wings!
      makeExtrudedHull(
        [[-2.22, 0.2], [-2.34, 0.38], [-1.72, 0.68], [-0.7, 0.84], [1.24, 0.88], [2.18, 0.84], [2.26, 0.44]],
        1.84,
        0.1,
      );
      const splitter = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.08, 0.46), matteBlackMat);
      splitter.position.set(0, 0.21, -2.24);
      shellGroup.add(splitter);
      [-0.78, 0.78].forEach((ix) => {
        const intake = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.22, 0.16), matteBlackMat);
        intake.position.set(ix, 0.42, -2.18);
        shellGroup.add(intake);
        const sideVent = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.34, 0.78), matteBlackMat);
        sideVent.position.set(ix * 1.28, 0.58, 0.46);
        shellGroup.add(sideVent);
        const hl = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.08, 0.1), headlightMat);
        hl.position.set(ix * 0.92, 0.66, -2.18);
        hl.rotation.y = ix < 0 ? 0.22 : -0.22;
        shellGroup.add(hl);
      });
      const cabin = makeExtrudedHull(
        [[-1.05, 0], [-0.28, 0.44], [0.82, 0.42], [1.62, 0]],
        1.36,
        0.08,
        glassMat,
        1.1,
        0.18,
      );
      const roof = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.08, 1.08), bodyMat);
      roof.position.set(0, 1.35, 0.18);
      shellGroup.add(roof);
      povHideMeshes.push(cabin, roof);
      const tb = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.1, 0.08), taillightMat);
      tb.position.set(0, 0.82, 2.24);
      shellGroup.add(tb);
      addSpoiler(shellGroup, skin.spoilerStyle, 0.96, 2.06, 1.02, bodyMat, matteBlackMat, accentMat);
      addRearPlateAndExhausts(0.55, 2.24, [-0.62, -0.2, 0.2, 0.62], 0.32);
    }
  }

  // ===== SHARED AUTOMOTIVE EXTERIOR SCULPTURE (Arches, Pillars, Mirrors & Handles) =====
  const bodyHalfX = isSuv || isOffroad || isObsidianX || isRollsRoyce ? 1.01 : 0.95;
  addCurvedWheelArches(
    shellGroup,
    bodyHalfX,
    isOffroad || isObsidianX ? 0.56 : isSuv || id === 'rr-cullinan' ? 0.5 : 0.42,
    -dims.wheelbaseHalf / dims.scaleZ,
    dims.wheelbaseHalf / dims.scaleZ,
    (dims.wheelRadius / dims.scaleY) * 1.12,
    isOffroad || isObsidianX ? 0.095 : 0.055,
    isOffroad || isObsidianX || id === 'suv-gclass'
      ? matteBlackMat
      : isRollsRoyce
        ? chromeMat
        : bodyMat,
  );
  addMirrorsAndHandles(
    shellGroup,
    bodyHalfX,
    isSuv || isOffroad || isObsidianX || id === 'rr-cullinan' ? 1.38 : isRollsRoyce ? 1.08 : 0.96,
    isSuv || isOffroad || isObsidianX ? -0.52 : -0.48,
    isSuv || isOffroad || isObsidianX || id === 'rr-cullinan' ? 1.04 : 0.74,
    0.22,
    id === 'suv-rangerover' || id === 'sc-vaykun' ? matteBlackMat : isRollsRoyce ? chromeMat : bodyMat,
    isClassic || isRollsRoyce ? chromeMat : matteBlackMat,
    glassMat,
    povHideMeshes,
  );
  if (id !== 'cl-thunderbird' && id !== 'cl-gullwing') {
    const isTall =
      isSuv || isOffroad || isObsidianX || id === 'ev-ix' || id === 'ev-eqs' || id === 'rr-cullinan';
    addCabinPillars(
      shellGroup,
      isTall ? 0.91 : 0.71,
      isTall ? 1.28 : 0.94,
      isTall ? 2.02 : 1.44,
      isTall ? -0.8 : -0.84,
      isTall ? -0.42 : -0.3,
      0.24,
      isTall ? 1.66 : 0.88,
      isTall ? 1.98 : 1.54,
      id === 'suv-rangerover' || id === 'sp-m4'
        ? matteBlackMat
        : isClassic || isRollsRoyce
          ? chromeMat
          : bodyMat,
      povHideMeshes,
    );
  }

  // ===== 3D POV COCKPIT INTERIOR =====
  const cockpitGroup = new THREE.Group();
  cockpitGroup.visible = false;
  cockpitGroup.position.set(0, dims.povEyeY - 1.32, 0);
  bodyGroup.add(cockpitGroup);

  const dashMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.78, metalness: 0.12 });
  const trimMat = new THREE.MeshStandardMaterial({
    color: isVaykunGt ? primaryHex : skin.accentColor,
    roughness: 0.35,
    metalness: 0.65,
  });
  const pillarMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.7, metalness: 0.18 });

  const dashBase = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.28, 0.56), dashMat);
  dashBase.position.set(0, 0.92, -0.58);
  cockpitGroup.add(dashBase);
  const dashTopLip = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.06, 0.62), dashMat);
  dashTopLip.position.set(0, 1.06, -0.58);
  cockpitGroup.add(dashTopLip);
  const dashAccentStrip = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.025, 0.04), trimMat);
  dashAccentStrip.position.set(0, 0.99, -0.295);
  cockpitGroup.add(dashAccentStrip);

  const clusterHood = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.18, 0.22), pillarMat);
  clusterHood.position.set(-0.24, 1.12, -0.54);
  cockpitGroup.add(clusterHood);

  const cockpitRpmBars: THREE.Mesh[] = [];
  for (let i = 0; i < 8; i++) {
    const colorHex = i < 4 ? 0x22c55e : i < 6 ? 0xf59e0b : 0xef4444;
    const ledMat = new THREE.MeshStandardMaterial({
      color: colorHex,
      emissive: colorHex,
      emissiveIntensity: 0.15,
      roughness: 0.2,
    });
    const led = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.035, 0.02), ledMat);
    led.position.set(-0.44 + i * 0.056, 1.14, -0.425);
    cockpitGroup.add(led);
    cockpitRpmBars.push(led);
  }

  [-0.84, 0.84].forEach((px) => {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.72, 0.09), pillarMat);
    pillar.position.set(px, 1.32, -0.55);
    pillar.rotation.x = 0.56;
    pillar.rotation.z = px < 0 ? -0.18 : 0.18;
    cockpitGroup.add(pillar);
  });

  const topHeader = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.09, 0.14), pillarMat);
  topHeader.position.set(0, 1.56, -0.36);
  cockpitGroup.add(topHeader);

  const consoleBase = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.34, 0.78), dashMat);
  consoleBase.position.set(0.22, 0.72, -0.18);
  cockpitGroup.add(consoleBase);
  const boot = new THREE.Mesh(
    new THREE.ConeGeometry(0.085, 0.09, 8),
    new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.92 }),
  );
  boot.position.set(0.22, 0.92, -0.22);
  cockpitGroup.add(boot);

  const cockpitShifter = new THREE.Group();
  cockpitShifter.position.set(0.22, 0.9, -0.22);
  cockpitGroup.add(cockpitShifter);
  const stalk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.014, 0.018, 0.22, 10),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.95, roughness: 0.16 }),
  );
  stalk.position.y = 0.11;
  cockpitShifter.add(stalk);
  const knob = new THREE.Mesh(
    new THREE.SphereGeometry(0.044, 14, 12),
    new THREE.MeshPhysicalMaterial({ color: primaryHex, metalness: 0.65, roughness: 0.2, clearcoat: 1.0 }),
  );
  knob.position.y = 0.23;
  cockpitShifter.add(knob);

  const cockpitWheel = new THREE.Group();
  cockpitWheel.position.set(-0.24, 1.02, -0.26);
  cockpitWheel.rotation.x = -0.26;
  cockpitGroup.add(cockpitWheel);
  cockpitWheel.add(
    new THREE.Mesh(
      new THREE.TorusGeometry(0.185, 0.026, 12, 28),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.62, metalness: 0.22 }),
    ),
  );
  const marker = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.056, 0.056), trimMat);
  marker.position.set(0, 0.185, 0);
  cockpitWheel.add(marker);
  const spokeMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.85, roughness: 0.25 });
  cockpitWheel.add(new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.034, 0.022), spokeMat));
  const vSpoke = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.17, 0.022), spokeMat);
  vSpoke.position.set(0, -0.09, 0);
  cockpitWheel.add(vSpoke);
  const hubGeo = new THREE.CylinderGeometry(0.055, 0.058, 0.045, 16);
  hubGeo.rotateX(Math.PI / 2);
  cockpitWheel.add(new THREE.Mesh(hubGeo, dashMat));

  // 4 Wheel assemblies tuned per car model!
  const wheelStyle: WheelStyle = isVaykunGt
    ? 'vaykun'
    : id === 'cl-gullwing'
      ? 'wire'
      : id === 'ev-lucid' || id === 'ev-eqs'
        ? 'aero'
        : isOffroad || isObsidianX
          ? 'offroad'
          : isSuv
            ? 'suv'
            : isElectric
              ? 'electric'
              : isClassic
                ? 'classic'
                : 'sport';

  const wheelPositions: Array<[number, number, number, boolean]> = [
    [-dims.wheelTrack, dims.wheelRadius, -dims.wheelbaseHalf, true],
    [dims.wheelTrack, dims.wheelRadius, -dims.wheelbaseHalf, true],
    [-dims.wheelTrack, dims.wheelRadius, dims.wheelbaseHalf, false],
    [dims.wheelTrack, dims.wheelRadius, dims.wheelbaseHalf, false],
  ];

  const frontWheelPivots: THREE.Group[] = [];
  const wheelSpinners: THREE.Group[] = [];

  const useWhitewall = id === 'cl-thunderbird';
  const useRedLip = isVaykunGt || id === 'sc-venom' || id === 'off-raptor' || isObsidianX || id === 'sp-gtr';

  wheelPositions.forEach(([x, y, z, isFront]) => {
    const { container, spinner } = createWheel(
      dims.wheelRadius,
      dims.wheelWidth,
      isVaykunGt ? primaryHex : skin.rimColor,
      skin.caliperColor,
      wheelStyle,
      useWhitewall,
      useRedLip,
    );
    container.position.set(x, y, z);
    root.add(container);
    wheelSpinners.push(spinner);
    if (isFront) frontWheelPivots.push(container);
  });

  const dispose = () => {
    extraTextures.forEach((t) => t.dispose());
    root.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
        else obj.material.dispose();
      }
    });
  };

  return {
    root,
    bodyGroup,
    frontWheelPivots,
    wheelSpinners,
    nitroFlames,
    taillightMat,
    blinkMaterials: [bodyMat, stripeMat, accentMat],
    povHideMeshes,
    cockpitGroup,
    cockpitWheel,
    cockpitShifter,
    cockpitRpmBars,
    dispose,
  };
}

export function createTrafficCar(colorHex: string, shadowTexture: THREE.Texture): THREE.Group {
  const group = new THREE.Group();
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(3.0, 5.1),
    new THREE.MeshBasicMaterial({ map: shadowTexture, transparent: true, depthWrite: false, opacity: 0.55 }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.025;
  group.add(shadow);

  const paintMat = new THREE.MeshStandardMaterial({ color: colorHex, metalness: 0.45, roughness: 0.38 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.12, metalness: 0.5 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 });
  const tailMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 1.4 });
  const headMat = new THREE.MeshStandardMaterial({ color: 0xfef9c3, emissive: 0xfef08a, emissiveIntensity: 1.0 });

  const lower = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.68, 4.2), paintMat);
  lower.position.y = 0.66;
  lower.castShadow = true;
  lower.receiveShadow = true;
  group.add(lower);
  const upper = new THREE.Mesh(new THREE.BoxGeometry(1.64, 0.58, 2.25), glassMat);
  upper.position.set(0, 1.24, 0.2);
  upper.castShadow = true;
  group.add(upper);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.09, 2.02), paintMat);
  roof.position.set(0, 1.54, 0.2);
  group.add(roof);
  const tailBar = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.16, 0.08), tailMat);
  tailBar.position.set(0, 0.72, 2.11);
  group.add(tailBar);
  [-0.64, 0.64].forEach((hx) => {
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.14, 0.08), headMat);
    head.position.set(hx, 0.68, -2.11);
    group.add(head);
  });
  const wheelGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.26, 12);
  wheelGeo.rotateZ(Math.PI / 2);
  [[-0.95, 0.36, -1.24], [0.95, 0.36, -1.24], [-0.95, 0.36, 1.24], [0.95, 0.36, 1.24]].forEach(([x, y, z]) => {
    const w = new THREE.Mesh(wheelGeo, darkMat);
    w.position.set(x, y, z);
    w.castShadow = true;
    group.add(w);
  });
  return group;
}

export function createCoinMesh(
  faceTexture: THREE.Texture,
  sharedRimMat: THREE.MeshStandardMaterial,
  sharedFaceMat: THREE.MeshStandardMaterial,
): THREE.Group {
  const group = new THREE.Group();
  group.add(new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.1, 10, 22), sharedRimMat));
  const discGeo = new THREE.CylinderGeometry(0.53, 0.53, 0.11, 22);
  discGeo.rotateX(Math.PI / 2);
  sharedFaceMat.map = faceTexture;
  const disc = new THREE.Mesh(discGeo, sharedFaceMat);
  disc.castShadow = true;
  group.add(disc);
  return group;
}

export function createRoadBarrier(hazardTex: THREE.Texture, shadowTex: THREE.Texture): THREE.Group {
  const group = new THREE.Group();
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(3.2, 1.4),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.45 }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.025;
  group.add(shadow);
  const legMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.7, metalness: 0.5 });
  const board = new THREE.Mesh(new THREE.BoxGeometry(2.85, 0.62, 0.2), new THREE.MeshStandardMaterial({ map: hazardTex, roughness: 0.45, metalness: 0.1 }));
  board.position.y = 0.96;
  board.castShadow = true;
  group.add(board);
  const rail = new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.16, 0.14), legMat);
  rail.position.y = 0.46;
  group.add(rail);
  const beaconMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xf59e0b, emissiveIntensity: 1.8, roughness: 0.2 });
  [-1.08, 1.08].forEach((lx) => {
    const legA = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.1, 0.14), legMat);
    legA.position.set(lx, 0.52, 0.16);
    legA.rotation.x = 0.22;
    group.add(legA);
    const legB = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.1, 0.14), legMat);
    legB.position.set(lx, 0.52, -0.16);
    legB.rotation.x = -0.22;
    group.add(legB);
    const beacon = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.16, 0.2, 10), beaconMat);
    beacon.position.set(lx, 1.38, 0);
    group.add(beacon);
  });
  return group;
}

export function createConeCluster(shadowTex: THREE.Texture): THREE.Group {
  const group = new THREE.Group();
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(2.8, 1.6),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.42 }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.025;
  group.add(shadow);
  const orangeMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.48 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.28, metalness: 0.1 });
  const baseMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.9 });
  [[-0.85, 0.15], [0, -0.2], [0.85, 0.15]].forEach(([ox, oz]) => {
    const cone = new THREE.Group();
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.1, 0.68), baseMat);
    base.position.y = 0.05;
    cone.add(base);
    const body = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.95, 12), orangeMat);
    body.position.y = 0.56;
    body.castShadow = true;
    cone.add(body);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.205, 0.18, 12), whiteMat);
    band.position.y = 0.56;
    cone.add(band);
    cone.position.set(ox, 0, oz);
    group.add(cone);
  });
  return group;
}

export function createJerseyBarrier(shadowTex: THREE.Texture): THREE.Group {
  const group = new THREE.Group();
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(3.2, 1.5),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.45 }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.025;
  group.add(shadow);
  const shape = new THREE.Shape();
  shape.moveTo(-0.46, 0);
  shape.lineTo(0.46, 0);
  shape.lineTo(0.32, 0.34);
  shape.lineTo(0.18, 1.05);
  shape.lineTo(-0.18, 1.05);
  shape.lineTo(-0.32, 0.34);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 2.6, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.04, bevelSegments: 2 });
  geo.center();
  geo.rotateY(Math.PI / 2);
  const body = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.88, metalness: 0.02 }));
  body.position.y = 0.54;
  body.castShadow = true;
  group.add(body);
  const topCap = new THREE.Mesh(new THREE.BoxGeometry(2.68, 0.12, 0.4), new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0x7f1d1d, emissiveIntensity: 0.4, roughness: 0.35 }));
  topCap.position.y = 1.1;
  group.add(topCap);
  return group;
}

export function createFinishGate(bannerTexture: THREE.Texture): THREE.Group {
  const group = new THREE.Group();
  const halfW = ROAD_WIDTH / 2 + 1.05;
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.72, roughness: 0.35 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.82, roughness: 0.25, emissive: 0x78350f, emissiveIntensity: 0.35 });
  [-halfW, halfW].forEach((px) => {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.65, 7.6, 0.65), steelMat);
    pillar.position.set(px, 3.8, 0);
    pillar.castShadow = true;
    group.add(pillar);
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.7, 1.1), goldMat);
    plinth.position.set(px, 0.35, 0);
    group.add(plinth);
  });
  const banner = new THREE.Mesh(new THREE.BoxGeometry(halfW * 2 + 0.8, 2.3, 0.6), new THREE.MeshStandardMaterial({ map: bannerTexture, roughness: 0.4, metalness: 0.1 }));
  banner.position.set(0, 6.45, 0);
  banner.castShadow = true;
  group.add(banner);
  const topBar = new THREE.Mesh(new THREE.BoxGeometry(halfW * 2 + 1.2, 0.26, 0.85), goldMat);
  topBar.position.set(0, 7.68, 0);
  group.add(topBar);
  const line = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_WIDTH, 1.5), new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.55 }));
  line.rotation.x = -Math.PI / 2;
  line.position.y = 0.03;
  group.add(line);
  return group;
}

export function createBiomeTree(theme: LevelTheme): THREE.Group {
  const group = new THREE.Group();
  const leafMat = new THREE.MeshStandardMaterial({ color: theme.treeLeafColor, roughness: 0.82 });
  if (theme.treeType === 'palm') {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.32, 5.2, 7), new THREE.MeshStandardMaterial({ color: 0x8b6240, roughness: 0.92 }));
    trunk.position.y = 2.6;
    trunk.rotation.z = 0.08;
    trunk.castShadow = true;
    group.add(trunk);
    for (let i = 0; i < 6; i++) {
      const frond = new THREE.Mesh(new THREE.ConeGeometry(0.42, 2.8, 5), leafMat);
      frond.position.set(-0.2, 5.1, 0);
      frond.rotation.z = Math.PI * 0.42;
      frond.rotation.y = (i * Math.PI * 2) / 6;
      frond.castShadow = true;
      group.add(frond);
    }
  } else if (theme.treeType === 'cactus') {
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 3.6, 8), leafMat);
    stem.position.y = 1.8;
    group.add(stem);
    const armL = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 1.6, 7), leafMat);
    armL.position.set(-0.55, 2.25, 0);
    armL.rotation.z = Math.PI * 0.12;
    group.add(armL);
    const armR = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 1.35, 7), leafMat);
    armR.position.set(0.55, 1.85, 0);
    armR.rotation.z = -Math.PI * 0.14;
    group.add(armR);
  } else if (theme.treeType === 'cypress') {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 1.5, 6), new THREE.MeshStandardMaterial({ color: 0x5c4033, roughness: 0.92 }));
    trunk.position.y = 0.75;
    group.add(trunk);
    const crown = new THREE.Mesh(new THREE.ConeGeometry(0.88, 5.6, 8), leafMat);
    crown.position.y = 4.0;
    crown.castShadow = true;
    group.add(crown);
  } else {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.28, 1.8, 7), new THREE.MeshStandardMaterial({ color: 0x523a28, roughness: 0.92 }));
    trunk.position.y = 0.9;
    group.add(trunk);
    [[1.8, 2.6, 2.6], [1.4, 2.3, 4.1], [0.95, 2.0, 5.4]].forEach(([r, h, y]) => {
      const tier = new THREE.Mesh(new THREE.ConeGeometry(r, h, 8), leafMat);
      tier.position.y = y;
      tier.castShadow = true;
      group.add(tier);
    });
  }
  return group;
}

export function createRockCluster(colorHex: string): THREE.Group {
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.94, flatShading: true });
  const main = new THREE.Mesh(new THREE.DodecahedronGeometry(1.15, 0), mat);
  main.scale.set(1.25, 0.75, 1.0);
  main.position.y = 0.55;
  main.castShadow = true;
  group.add(main);
  const sub = new THREE.Mesh(new THREE.DodecahedronGeometry(0.68, 0), mat);
  sub.position.set(0.95, 0.35, 0.35);
  group.add(sub);
  return group;
}

export function createLampPost(side: -1 | 1, isNight: boolean): THREE.Group {
  const group = new THREE.Group();
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.75, roughness: 0.38 });
  const lampMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, emissive: 0xfde68a, emissiveIntensity: isNight ? 2.4 : 0.6, roughness: 0.15 });
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 6.4, 8), poleMat);
  pole.position.y = 3.2;
  group.add(pole);
  const arm = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.14, 0.14), poleMat);
  arm.position.set(-side * 0.85, 6.3, 0);
  group.add(arm);
  const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.12, 0.34), lampMat);
  bulb.position.set(-side * 1.5, 6.18, 0);
  group.add(bulb);
  return group;
}

export function createFuelCan(shadowTexture: THREE.Texture): THREE.Group {
  const group = new THREE.Group();
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.4, 1.4),
    new THREE.MeshBasicMaterial({ map: shadowTexture, transparent: true, depthWrite: false, opacity: 0.45 }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = -0.82;
  group.add(shadow);
  const canMat = new THREE.MeshPhysicalMaterial({ color: 0xef4444, metalness: 0.35, roughness: 0.28, clearcoat: 0.9, emissive: 0x7f1d1d, emissiveIntensity: 0.35 });
  const capMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.3, metalness: 0.4, emissive: 0x854d0e, emissiveIntensity: 0.3 });
  const emblemMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfde047, emissiveIntensity: 0.9 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.96, 0.42), canMat);
  body.castShadow = true;
  group.add(body);
  [Math.PI / 4, -Math.PI / 4].forEach((rot) => {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.08, 0.46), capMat);
    rib.position.y = -0.04;
    rib.rotation.z = rot;
    group.add(rib);
  });
  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 0.12), canMat);
  handle.position.set(0.06, 0.56, 0);
  group.add(handle);
  const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.28, 10), capMat);
  spout.position.set(-0.24, 0.58, 0);
  spout.rotation.z = 0.38;
  group.add(spout);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.035, 8, 24), emblemMat);
  ring.position.y = 0.02;
  group.add(ring);
  return group;
}

export function createCountryLandmark(theme: LevelTheme, side: -1 | 1): THREE.Group {
  const group = new THREE.Group();
  const primaryMat = new THREE.MeshStandardMaterial({
    color: theme.buildingPrimary,
    roughness: theme.isNight ? 0.35 : 0.68,
    metalness: theme.landmark === 'skyscraper' || theme.landmark === 'nyc' ? 0.55 : 0.15,
  });
  const secondaryMat = new THREE.MeshStandardMaterial({
    color: theme.buildingSecondary,
    roughness: 0.45,
    metalness: 0.35,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: theme.buildingAccent,
    emissive: theme.isNight ? theme.buildingAccent : 0x000000,
    emissiveIntensity: theme.isNight ? 1.4 : 0.0,
    roughness: 0.25,
  });

  switch (theme.landmark) {
    case 'pyramid': {
      const p1 = new THREE.Mesh(new THREE.ConeGeometry(8.5, 11.5, 4), primaryMat);
      p1.position.y = 5.75;
      p1.rotation.y = Math.PI * 0.25;
      group.add(p1);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(1.9, 2.5, 4), accentMat);
      cap.position.y = 10.35;
      cap.rotation.y = Math.PI * 0.25;
      group.add(cap);
      const p2 = new THREE.Mesh(new THREE.ConeGeometry(5.2, 7.0, 4), secondaryMat);
      p2.position.set(side * 6.5, 3.5, -5.5);
      p2.rotation.y = Math.PI * 0.25;
      group.add(p2);
      break;
    }
    case 'skyscraper': {
      // Dubai Burj-inspired stepped glass spire + neighboring tower
      const tiers: [number, number, number][] = [
        [2.9, 10, 5],
        [2.2, 9, 13.5],
        [1.4, 8, 21],
        [0.7, 7, 27.5],
      ];
      tiers.forEach(([r, h, y]) => {
        const seg = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.85, r, h, 6), primaryMat);
        seg.position.y = y;
        group.add(seg);
      });
      const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.35, 6, 6), secondaryMat);
      spire.position.y = 33.5;
      group.add(spire);
      const sideTower = new THREE.Mesh(new THREE.BoxGeometry(4.2, 16, 4.2), secondaryMat);
      sideTower.position.set(side * 5.2, 8, -3.5);
      group.add(sideTower);
      break;
    }
    case 'desertTower': {
      // Riyadh Kingdom Centre-inspired split-top skyscraper
      const lower = new THREE.Mesh(new THREE.BoxGeometry(5.4, 15, 3.6), primaryMat);
      lower.position.y = 7.5;
      group.add(lower);
      const legL = new THREE.Mesh(new THREE.BoxGeometry(1.7, 8, 3.6), primaryMat);
      legL.position.set(-1.85, 18.5, 0);
      group.add(legL);
      const legR = new THREE.Mesh(new THREE.BoxGeometry(1.7, 8, 3.6), primaryMat);
      legR.position.set(1.85, 18.5, 0);
      group.add(legR);
      const bridge = new THREE.Mesh(new THREE.BoxGeometry(5.4, 1.3, 2.2), accentMat);
      bridge.position.y = 21.2;
      group.add(bridge);
      const palmBase = new THREE.Mesh(new THREE.BoxGeometry(3.8, 10, 3.8), secondaryMat);
      palmBase.position.set(side * 6.0, 5, 3);
      group.add(palmBase);
      break;
    }
    case 'eiffel': {
      // Paris Eiffel Tower silhouette
      const legMat = new THREE.MeshStandardMaterial({ color: 0x6b5c4d, metalness: 0.5, roughness: 0.55 });
      const base = new THREE.Mesh(new THREE.ConeGeometry(4.8, 12, 4, 1, true), legMat);
      base.position.y = 6;
      base.rotation.y = Math.PI * 0.25;
      group.add(base);
      const deck1 = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.7, 5.2), secondaryMat);
      deck1.position.y = 8.5;
      group.add(deck1);
      const mid = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 2.6, 12, 4), legMat);
      mid.position.y = 14.5;
      mid.rotation.y = Math.PI * 0.25;
      group.add(mid);
      const deck2 = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.6, 2.8), accentMat);
      deck2.position.y = 18.5;
      group.add(deck2);
      const top = new THREE.Mesh(new THREE.ConeGeometry(1.1, 9, 4), legMat);
      top.position.y = 24.5;
      top.rotation.y = Math.PI * 0.25;
      group.add(top);
      break;
    }
    case 'colosseum': {
      // Rome Colosseum rounded tiered amphitheater
      const wall = new THREE.Mesh(new THREE.CylinderGeometry(6.5, 6.8, 7.2, 16, 1, true), primaryMat);
      wall.material.side = THREE.DoubleSide;
      wall.position.y = 3.6;
      group.add(wall);
      const band1 = new THREE.Mesh(new THREE.TorusGeometry(6.65, 0.3, 6, 20), secondaryMat);
      band1.rotation.x = Math.PI / 2;
      band1.position.y = 4.2;
      group.add(band1);
      const band2 = new THREE.Mesh(new THREE.TorusGeometry(6.55, 0.32, 6, 20), secondaryMat);
      band2.rotation.x = Math.PI / 2;
      band2.position.y = 7.0;
      group.add(band2);
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI * 2) / 8;
        const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.9, 7.2, 0.9), secondaryMat);
        pillar.position.set(Math.cos(a) * 6.5, 3.6, Math.sin(a) * 6.5);
        group.add(pillar);
      }
      break;
    }
    case 'clockTower': {
      // London Big Ben clock tower
      const shaft = new THREE.Mesh(new THREE.BoxGeometry(3.8, 19, 3.8), primaryMat);
      shaft.position.y = 9.5;
      group.add(shaft);
      const dial = new THREE.Mesh(new THREE.BoxGeometry(4.05, 3.0, 4.05), new THREE.MeshStandardMaterial({ color: 0xfef3c7, emissive: 0xfde68a, emissiveIntensity: theme.isNight ? 1.5 : 0.2 }));
      dial.position.y = 17.2;
      group.add(dial);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(3.0, 7.0, 4), secondaryMat);
      roof.position.y = 22.5;
      roof.rotation.y = Math.PI * 0.25;
      group.add(roof);
      const hall = new THREE.Mesh(new THREE.BoxGeometry(9.0, 6.2, 4.0), primaryMat);
      hall.position.set(side * 5.2, 3.1, 0);
      group.add(hall);
      break;
    }
    case 'neonTorii': {
      // Tokyo glowing Torii gate + neon tower
      const gateMat = new THREE.MeshStandardMaterial({
        color: 0xf43f5e,
        emissive: 0xe11d48,
        emissiveIntensity: 1.35,
        roughness: 0.3,
      });
      const pillarL = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.55, 8.8, 8), gateMat);
      pillarL.position.set(-3.2, 4.4, 0);
      group.add(pillarL);
      const pillarR = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.55, 8.8, 8), gateMat);
      pillarR.position.set(3.2, 4.4, 0);
      group.add(pillarR);
      const beamTop = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.85, 0.9), gateMat);
      beamTop.position.y = 8.4;
      group.add(beamTop);
      const beamMid = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.6, 0.65), accentMat);
      beamMid.position.y = 6.8;
      group.add(beamMid);
      const tower = new THREE.Mesh(new THREE.BoxGeometry(4.6, 20, 4.6), primaryMat);
      tower.position.set(side * 6.5, 10, -4);
      group.add(tower);
      const strip = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.6, 4.8), secondaryMat);
      strip.position.set(side * 6.5, 15.5, -4);
      group.add(strip);
      break;
    }
    case 'nyc': {
      // New York Empire-style stepped skyline cluster
      const b1 = new THREE.Mesh(new THREE.BoxGeometry(4.8, 22, 4.8), primaryMat);
      b1.position.y = 11;
      group.add(b1);
      const b1Top = new THREE.Mesh(new THREE.BoxGeometry(3.1, 6, 3.1), secondaryMat);
      b1Top.position.y = 24.5;
      group.add(b1Top);
      const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.25, 6.5, 6), accentMat);
      ant.position.y = 30.5;
      group.add(ant);
      const b2 = new THREE.Mesh(new THREE.BoxGeometry(4.2, 15, 4.2), secondaryMat);
      b2.position.set(side * 5.2, 7.5, -2.5);
      group.add(b2);
      const band = new THREE.Mesh(new THREE.BoxGeometry(4.95, 0.45, 4.95), accentMat);
      band.position.y = 14;
      group.add(band);
      break;
    }
    case 'rioMountain': {
      // Rio Sugarloaf rounded green peak + yellow resort block
      const peak = new THREE.Mesh(new THREE.ConeGeometry(7.2, 15, 9), primaryMat);
      peak.scale.set(1.15, 1.0, 0.9);
      peak.position.y = 7.5;
      group.add(peak);
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(4.4, 0), secondaryMat);
      rock.position.set(side * 5.2, 3.4, 2.5);
      group.add(rock);
      const statueBase = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.8, 1.1), new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 }));
      statueBase.position.y = 15.6;
      group.add(statueBase);
      const arms = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.45, 0.5), new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 }));
      arms.position.y = 16.4;
      group.add(arms);
      break;
    }
    case 'alps': {
      // Swiss Alps dramatic snow-capped peak + wooden chalet
      const rockMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.9, flatShading: true });
      const snowMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.72 });
      const peak = new THREE.Mesh(new THREE.ConeGeometry(8.5, 16, 6), rockMat);
      peak.position.y = 8;
      group.add(peak);
      const snow = new THREE.Mesh(new THREE.ConeGeometry(4.5, 8.2, 6), snowMat);
      snow.position.y = 12.2;
      group.add(snow);
      const chalet = new THREE.Mesh(new THREE.BoxGeometry(3.8, 2.4, 3.2), secondaryMat);
      chalet.position.set(side * 5.4, 1.2, 3.8);
      group.add(chalet);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(3.1, 1.8, 4), accentMat);
      roof.position.set(side * 5.4, 3.2, 3.8);
      roof.rotation.y = Math.PI * 0.25;
      group.add(roof);
      break;
    }
  }
  return group;
}

