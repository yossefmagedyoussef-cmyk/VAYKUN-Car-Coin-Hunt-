import * as THREE from 'three';
import { createPlayerCar, PlayerCarRig } from './models';
import {
  createShowroomBackdropTexture,
  createShowroomFloorTexture,
  createShowroomSignTexture,
} from './textures';
import { CAR_SKINS, CarSkin, HubPrompt, SHOP_ITEMS } from './types';

export interface HubCarSpot {
  id: string;
  carId: string;
  skin: CarSkin;
  x: number;
  z: number;
  rig: PlayerCarRig;
  ring: THREE.Mesh;
}

export interface HubShopSpot {
  id: 'fuelPack' | 'shieldPack' | 'turboStart' | 'coinMagnet';
  name: string;
  price: number;
  x: number;
  z: number;
  icon: THREE.Object3D;
}

export interface HubCoinCrate {
  x: number;
  y: number;
  z: number;
  mesh: THREE.Group;
  alive: boolean;
  respawnTimer: number;
}

export interface PlayerAvatar {
  root: THREE.Group;
  body: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  sword: THREE.Group;
  slashArc: THREE.Mesh;
  footRing: THREE.Mesh;
}

export class HubWorld {
  public readonly root = new THREE.Group();
  public readonly avatar: PlayerAvatar;
  public readonly carSpots: HubCarSpot[] = [];
  public readonly shopSpots: HubShopSpot[] = [];
  public readonly coinCrates: HubCoinCrate[] = [];

  private readonly shadowTexture: THREE.CanvasTexture;
  private readonly maxAnisotropy: number;
  private readonly textures: THREE.CanvasTexture[] = [];
  private readonly heroCarMount = new THREE.Group();
  private readonly featuredCarMount = new THREE.Group();

  // Floor & bounds
  public readonly minX = -17.0;
  public readonly maxX = 16.8;
  public readonly minZ = -10.5;
  public readonly maxZ = 12.2;

  constructor(
    shadowTexture: THREE.CanvasTexture,
    initialCarSkin: CarSkin,
    initialPaint?: string,
    maxAnisotropy = 4,
  ) {
    this.shadowTexture = shadowTexture;
    this.maxAnisotropy = maxAnisotropy;
    this.root.visible = false;

    this.buildArchitecture();
    this.buildStairsAndUpperDeck();
    this.buildShopWing();
    this.buildCarPedestals(initialCarSkin, initialPaint);
    this.buildCoinCrates();

    this.avatar = this.buildPlayerAvatar();
    this.avatar.root.position.set(-1.5, 0, 7.5);
    this.root.add(this.avatar.root);
  }

  private makeTextBanner(
    text: string,
    sub: string,
    bg: string,
    fg: string,
    accent: string,
    w = 512,
    h = 160,
  ): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, w - 10, h - 10);
    ctx.fillStyle = fg;
    ctx.font = '900 72px "Arial Black", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, w / 2, sub ? h * 0.42 : h * 0.52);
    if (sub) {
      ctx.fillStyle = accent;
      ctx.font = 'bold 28px Arial, sans-serif';
      ctx.fillText(sub, w / 2, h * 0.78);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    this.textures.push(tex);
    return tex;
  }

  private makeHoodieBackTexture(): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, 256, 256);
    // Subtle hoodie fold shadows
    const g = ctx.createLinearGradient(0, 0, 256, 0);
    g.addColorStop(0, 'rgba(15,23,42,0.12)');
    g.addColorStop(0.5, 'rgba(255,255,255,0)');
    g.addColorStop(1, 'rgba(15,23,42,0.12)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);

    // Golden crown icon
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.moveTo(92, 108);
    ctx.lineTo(100, 74);
    ctx.lineTo(116, 94);
    ctx.lineTo(128, 68);
    ctx.lineTo(140, 94);
    ctx.lineTo(156, 74);
    ctx.lineTo(164, 108);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#0f172a';
    ctx.font = '900 32px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('VAYKUN', 128, 146);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    this.textures.push(tex);
    return tex;
  }

  private buildArchitecture(): void {
    const floorTex = createShowroomFloorTexture(this.maxAnisotropy);
    floorTex.repeat.set(3, 3);
    this.textures.push(floorTex);
    const floorMat = new THREE.MeshStandardMaterial({
      map: floorTex,
      roughness: 0.28,
      metalness: 0.35,
    });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(38, 30), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, 0, 1);
    floor.receiveShadow = true;
    this.root.add(floor);

    // Yellow floor directional lane arrows leading to cars & shop
    const arrowMat = new THREE.MeshBasicMaterial({ color: '#e2e8f0', transparent: true, opacity: 0.7 });
    const yellowMat = new THREE.MeshBasicMaterial({ color: '#f59e0b', transparent: true, opacity: 0.85 });
    for (let i = 0; i < 3; i++) {
      const z = 5.5 - i * 2.1;
      const barL = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.24), arrowMat);
      barL.rotation.set(-Math.PI / 2, 0, 0.55);
      barL.position.set(-1.5 - 0.36, 0.015, z);
      const barR = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.24), arrowMat);
      barR.rotation.set(-Math.PI / 2, 0, -0.55);
      barR.position.set(-1.5 + 0.36, 0.015, z);
      this.root.add(barL, barR);
    }
    // Shop floor guide stripe
    const shopGuide = new THREE.Mesh(new THREE.PlaneGeometry(6.5, 0.32), yellowMat);
    shopGuide.rotation.x = -Math.PI / 2;
    shopGuide.position.set(6.2, 0.015, 2.2);
    this.root.add(shopGuide);

    // Perimeter walls (low-ceiling architectural showroom feel)
    const wallMat = new THREE.MeshStandardMaterial({
      color: '#1e293b',
      roughness: 0.55,
      metalness: 0.35,
    });
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(38, 9.5, 0.6), wallMat);
    backWall.position.set(0, 4.75, -12);
    this.root.add(backWall);

    // City skyline window backdrop in Garage
    const bgTex = createShowroomBackdropTexture(this.maxAnisotropy);
    this.textures.push(bgTex);
    const windowPanel = new THREE.Mesh(
      new THREE.PlaneGeometry(18, 5.8),
      new THREE.MeshBasicMaterial({ map: bgTex }),
    );
    windowPanel.position.set(-4.2, 3.6, -11.65);
    this.root.add(windowPanel);

    // VAYKUN illuminated wall sign
    const signTex = createShowroomSignTexture(this.maxAnisotropy);
    this.textures.push(signTex);
    const vaykunSign = new THREE.Mesh(
      new THREE.PlaneGeometry(9.2, 3.4),
      new THREE.MeshBasicMaterial({ map: signTex }),
    );
    vaykunSign.position.set(-1.8, 6.2, -11.55);
    this.root.add(vaykunSign);

    // Left & Right outer walls
    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.6, 9.5, 29), wallMat);
    leftWall.position.set(-18.7, 4.75, 1.5);
    const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.6, 9.5, 29), wallMat);
    rightWall.position.set(18.7, 4.75, 1.5);
    this.root.add(leftWall, rightWall);

    // Overhead light strips for crisp showroom reflections
    const lightStripMat = new THREE.MeshBasicMaterial({ color: '#e0f2fe' });
    [-9, -1, 7, 13.5].forEach((lx) => {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.14, 14), lightStripMat);
      strip.position.set(lx, 8.8, -1);
      this.root.add(strip);
    });

    // Potted showroom plants
    const potMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.6 });
    const leafMat = new THREE.MeshStandardMaterial({ color: '#16a34a', roughness: 0.7 });
    [
      [-9.5, -10],
      [6.8, -10],
      [16.8, 6.5],
      [-16.8, 10],
    ].forEach(([px, pz]) => {
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.35, 0.85, 10), potMat);
      pot.position.set(px, 0.425, pz);
      const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.75, 0), leafMat);
      bush.position.set(px, 1.4, pz);
      bush.scale.set(1, 1.25, 1);
      this.root.add(pot, bush);
    });

    // Wall billboard "DRIVE / COLLECT / UPGRADE"
    const promoTex = this.makeTextBanner('DRIVE • COLLECT', 'UPGRADE YOUR RIDE', '#0f172a', '#ffffff', '#38bdf8');
    const promo = new THREE.Mesh(
      new THREE.PlaneGeometry(5.6, 1.9),
      new THREE.MeshBasicMaterial({ map: promoTex }),
    );
    promo.position.set(5.4, 5.2, -11.6);
    this.root.add(promo);
  }

  private buildStairsAndUpperDeck(): void {
    const deckMat = new THREE.MeshStandardMaterial({
      color: '#1e3a5f',
      roughness: 0.35,
      metalness: 0.45,
    });
    const trimMat = new THREE.MeshBasicMaterial({ color: '#38bdf8' });
    const stepMat = new THREE.MeshStandardMaterial({
      color: '#334155',
      roughness: 0.5,
      metalness: 0.3,
    });

    // Elevated Upper Deck balcony on the back-left corner (x: -17.8..-10.2, z: -11.2..-2.0, y: 2.4)
    const deck = new THREE.Mesh(new THREE.BoxGeometry(7.8, 0.32, 9.2), deckMat);
    deck.position.set(-14.0, 2.24, -6.6);
    deck.receiveShadow = true;
    this.root.add(deck);

    // Support pillars
    [
      [-17.2, -2.5],
      [-10.6, -2.5],
      [-10.6, -10.8],
    ].forEach(([px, pz]) => {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.45, 2.2, 0.45), stepMat);
      col.position.set(px, 1.1, pz);
      this.root.add(col);
    });

    // Glowing deck trim + safety rail
    const railFront = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.08, 0.08), trimMat);
    railFront.position.set(-14.0, 3.2, -2.1);
    const railSide = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 9.0), trimMat);
    railSide.position.set(-10.2, 3.2, -6.6);
    this.root.add(railFront, railSide);

    // Upper Deck sign
    const deckBanner = this.makeTextBanner('UPPER DECK', 'VIP VIEW', '#172554', '#f8fafc', '#f59e0b');
    const deckSign = new THREE.Mesh(
      new THREE.PlaneGeometry(4.4, 1.4),
      new THREE.MeshBasicMaterial({ map: deckBanner }),
    );
    deckSign.position.set(-14.0, 5.2, -11.55);
    this.root.add(deckSign);

    // Stepped STAIRS (x: -13.2..-10.6, z: -2.0..+4.8 rising from y=0 at z=+4.8 to y=2.4 at z=-2.0)
    const stepsCount = 10;
    const zStart = 4.8;
    const zEnd = -2.0;
    const stepDepth = (zStart - zEnd) / stepsCount;
    const stepRise = 2.4 / stepsCount;
    for (let i = 0; i < stepsCount; i++) {
      const h = (i + 1) * stepRise;
      const zCenter = zStart - (i + 0.5) * stepDepth;
      const step = new THREE.Mesh(new THREE.BoxGeometry(2.6, h, stepDepth + 0.05), stepMat);
      step.position.set(-11.9, h / 2, zCenter);
      this.root.add(step);
      const lip = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.04, 0.08), trimMat);
      lip.position.set(-11.9, h + 0.01, zCenter + stepDepth / 2 - 0.04);
      this.root.add(lip);
    }

    // Smooth walkable RAMP right beside the stairs (x: -17.0..-14.0, z: -2.0..+4.8)
    const rampLen = Math.hypot(zStart - zEnd, 2.4);
    const rampAngle = Math.atan2(2.4, zStart - zEnd);
    const ramp = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.25, rampLen), deckMat);
    ramp.position.set(-15.5, 1.15, (zStart + zEnd) / 2);
    ramp.rotation.x = rampAngle;
    this.root.add(ramp);
    const rampGlowL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.3, rampLen), trimMat);
    rampGlowL.position.set(-16.95, 1.25, (zStart + zEnd) / 2);
    rampGlowL.rotation.x = rampAngle;
    this.root.add(rampGlowL);

    // Small trophy showcase orb on the upper deck for fun exploration
    const trophy = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.55, 0),
      new THREE.MeshStandardMaterial({ color: '#facc15', emissive: '#f59e0b', emissiveIntensity: 0.7, metalness: 0.85, roughness: 0.15 }),
    );
    trophy.position.set(-14.0, 3.6, -7.2);
    this.root.add(trophy);
  }

  private buildShopWing(): void {
    // Open Archway Frame connecting Garage -> Shop at x = 8.4 (wide open so player walks straight through!)
    const archMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.4, metalness: 0.6 });
    const glowYellow = new THREE.MeshBasicMaterial({ color: '#facc15' });
    const archTop = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.6, 13.5), archMat);
    archTop.position.set(8.6, 6.2, -1.0);
    this.root.add(archTop);
    const archStrip = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.2, 13.5), glowYellow);
    archStrip.position.set(8.6, 5.45, -1.0);
    this.root.add(archStrip);

    // Glowing "SHOP" sign facing the Garage
    const shopSignTex = this.makeTextBanner('SHOP', 'BOOSTS & UPGRADES', '#09090b', '#facc15', '#fbbf24', 512, 170);
    const shopSign = new THREE.Mesh(
      new THREE.PlaneGeometry(7.2, 2.2),
      new THREE.MeshBasicMaterial({ map: shopSignTex }),
    );
    shopSign.position.set(8.0, 6.3, -1.0);
    shopSign.rotation.y = -Math.PI / 2;
    this.root.add(shopSign);

    // Back illuminated shop counter & colorful stocked shelves
    const shelfBg = new THREE.Mesh(
      new THREE.BoxGeometry(0.4, 5.2, 14.0),
      new THREE.MeshStandardMaterial({ color: '#172554', roughness: 0.4, emissive: '#1e3a8a', emissiveIntensity: 0.45 }),
    );
    shelfBg.position.set(17.6, 2.6, -1.0);
    this.root.add(shelfBg);

    const shelfColors = ['#ef4444', '#38bdf8', '#f59e0b', '#a855f7', '#22c55e', '#facc15'];
    for (let row = 0; row < 3; row++) {
      const y = 1.2 + row * 1.15;
      const plank = new THREE.Mesh(
        new THREE.BoxGeometry(0.95, 0.12, 12.6),
        new THREE.MeshStandardMaterial({ color: '#0f172a', metalness: 0.6, roughness: 0.3 }),
      );
      plank.position.set(17.2, y, -1.0);
      this.root.add(plank);
      for (let k = 0; k < 10; k++) {
        const box = new THREE.Mesh(
          new THREE.BoxGeometry(0.48, 0.62, 0.72),
          new THREE.MeshStandardMaterial({
            color: shelfColors[(row + k) % shelfColors.length],
            emissive: shelfColors[(row + k) % shelfColors.length],
            emissiveIntensity: 0.25,
            roughness: 0.3,
          }),
        );
        box.position.set(17.15, y + 0.38, -6.4 + k * 1.2);
        this.root.add(box);
      }
    }

    // 4 Interactive Product Pedestals in the Shop wing
    const pedPositions: Array<[number, number]> = [
      [11.8, -5.2],
      [11.8, -1.8],
      [11.8, 1.8],
      [11.8, 5.2],
    ];
    const baseMat = new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.6, roughness: 0.3 });

    SHOP_ITEMS.forEach((item, idx) => {
      const [x, z] = pedPositions[idx];
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.05, 0.4, 18), baseMat);
      base.position.set(x, 0.2, z);
      this.root.add(base);

      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.95, 0.06, 8, 28),
        new THREE.MeshBasicMaterial({ color: item.accent }),
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.set(x, 0.42, z);
      this.root.add(ring);

      const iconMat = new THREE.MeshStandardMaterial({
        color: item.accent,
        emissive: item.accent,
        emissiveIntensity: 0.55,
        metalness: 0.65,
        roughness: 0.2,
      });
      const iconGeo =
        item.id === 'fuelPack'
          ? new THREE.BoxGeometry(0.65, 0.9, 0.38)
          : item.id === 'shieldPack'
            ? new THREE.OctahedronGeometry(0.55, 0)
            : item.id === 'turboStart'
              ? new THREE.ConeGeometry(0.42, 1.05, 6)
              : new THREE.TorusGeometry(0.42, 0.14, 10, 20);
      const icon = new THREE.Mesh(iconGeo, iconMat);
      icon.position.set(x, 1.35, z);
      this.root.add(icon);

      this.shopSpots.push({
        id: item.id,
        name: item.name,
        price: item.price,
        x,
        z,
        icon,
      });
    });

    // Subtle warm golden shop floor wash
    const shopFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(9.6, 17.0),
      new THREE.MeshBasicMaterial({ color: '#f59e0b', transparent: true, opacity: 0.08 }),
    );
    shopFloor.rotation.x = -Math.PI / 2;
    shopFloor.position.set(13.2, 0.012, -0.5);
    this.root.add(shopFloor);
  }

  private buildCarPedestals(equippedSkin: CarSkin, equippedPaint?: string): void {
    const padMat = new THREE.MeshStandardMaterial({
      color: '#0f172a',
      metalness: 0.72,
      roughness: 0.24,
    });

    // Hero Car Pedestal (Equipped Car)
    const pad1 = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.45, 0.16, 36), padMat);
    pad1.position.set(-5.2, 0.08, -4.4);
    const ring1 = new THREE.Mesh(
      new THREE.TorusGeometry(3.32, 0.09, 10, 48),
      new THREE.MeshBasicMaterial({ color: '#38bdf8' }),
    );
    ring1.rotation.x = Math.PI / 2;
    ring1.position.set(-5.2, 0.17, -4.4);
    this.root.add(pad1, ring1);

    this.heroCarMount.position.set(-5.2, 0.16, -4.4);
    this.heroCarMount.rotation.y = Math.PI - 0.52;
    this.root.add(this.heroCarMount);

    const rig1 = createPlayerCar(equippedSkin, this.shadowTexture, equippedPaint);
    this.heroCarMount.add(rig1.root);
    this.carSpots.push({
      id: 'equipped-spot',
      carId: equippedSkin.id,
      skin: equippedSkin,
      x: -5.2,
      z: -4.4,
      rig: rig1,
      ring: ring1,
    });

    // Featured Showcase Pedestal (Vaykun GT / Diablo Corsa)
    const pad2 = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.45, 0.16, 36), padMat);
    pad2.position.set(2.4, 0.08, -4.4);
    const ring2 = new THREE.Mesh(
      new THREE.TorusGeometry(3.32, 0.09, 10, 48),
      new THREE.MeshBasicMaterial({ color: '#ef4444' }),
    );
    ring2.rotation.x = Math.PI / 2;
    ring2.position.set(2.4, 0.17, -4.4);
    this.root.add(pad2, ring2);

    this.featuredCarMount.position.set(2.4, 0.16, -4.4);
    this.featuredCarMount.rotation.y = Math.PI + 0.52;
    this.root.add(this.featuredCarMount);

    const featured =
      CAR_SKINS.find((c) => c.id === (equippedSkin.id === 'sc-vaykun' ? 'sc-diablo' : 'sc-vaykun')) ??
      CAR_SKINS[CAR_SKINS.length - 1];
    const rig2 = createPlayerCar(featured, this.shadowTexture);
    this.featuredCarMount.add(rig2.root);
    this.carSpots.push({
      id: 'featured-spot',
      carId: featured.id,
      skin: featured,
      x: 2.4,
      z: -4.4,
      rig: rig2,
      ring: ring2,
    });
  }

  public syncEquippedCar(skin: CarSkin, customPaint?: string): void {
    const spot = this.carSpots[0];
    if (!spot) return;
    this.heroCarMount.remove(spot.rig.root);
    spot.rig.dispose();
    const newRig = createPlayerCar(skin, this.shadowTexture, customPaint);
    this.heroCarMount.add(newRig.root);
    spot.rig = newRig;
    spot.carId = skin.id;
    spot.skin = skin;
  }

  private buildPlayerAvatar(): PlayerAvatar {
    const root = new THREE.Group();
    const body = new THREE.Group();
    root.add(body);

    // Soft ground shadow disc
    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(1.1, 1.1),
      new THREE.MeshBasicMaterial({ map: this.shadowTexture, transparent: true, opacity: 0.65, depthWrite: false }),
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.02;
    root.add(shadow);

    // Glowing golden selection ring under the player's feet
    const footRing = new THREE.Mesh(
      new THREE.RingGeometry(0.62, 0.72, 36),
      new THREE.MeshBasicMaterial({
        color: '#facc15',
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.9,
      }),
    );
    footRing.rotation.x = -Math.PI / 2;
    footRing.position.y = 0.03;
    root.add(footRing);

    // Sweeping glowing blue slash arc VFX (shown during attacks)
    const slashArc = new THREE.Mesh(
      new THREE.RingGeometry(1.15, 2.05, 24, 1, -Math.PI * 0.42, Math.PI * 0.84),
      new THREE.MeshBasicMaterial({
        color: '#38bdf8',
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
      }),
    );
    slashArc.rotation.x = -Math.PI / 2;
    slashArc.position.set(0, 1.15, 0.65);
    slashArc.visible = false;
    root.add(slashArc);

    const hoodieMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.72 });
    const hoodieBackTex = this.makeHoodieBackTexture();
    const hoodieBackMat = new THREE.MeshStandardMaterial({ map: hoodieBackTex, roughness: 0.7 });
    const pantsMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.8 });
    const stripeMat = new THREE.MeshBasicMaterial({ color: '#f8fafc' });
    const skinMat = new THREE.MeshStandardMaterial({ color: '#eab696', roughness: 0.6 });
    const hairMat = new THREE.MeshStandardMaterial({ color: '#18181b', roughness: 0.75 });
    const shoeMat = new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.45 });
    const soleMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.55 });

    // Torso (VAYKUN white hoodie)
    const torso = new THREE.Mesh(
      new THREE.BoxGeometry(0.56, 0.72, 0.34),
      [hoodieMat, hoodieMat, hoodieMat, hoodieMat, hoodieMat, hoodieBackMat],
    );
    torso.position.y = 1.16;
    torso.castShadow = true;
    body.add(torso);

    // Hood resting behind neck
    const hood = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.2, 0.22), hoodieMat);
    hood.position.set(0, 1.56, -0.1);
    body.add(hood);

    // Head + dark hair
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.21, 14, 14), skinMat);
    head.position.set(0, 1.76, 0.02);
    body.add(head);
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.58), hairMat);
    hair.position.set(0, 1.8, -0.02);
    body.add(hair);

    // Arms
    const makeArm = (side: -1 | 1) => {
      const pivot = new THREE.Group();
      pivot.position.set(side * 0.36, 1.44, 0);
      const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.08, 0.56, 10), hoodieMat);
      sleeve.position.y = -0.26;
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), skinMat);
      hand.position.y = -0.56;
      pivot.add(sleeve, hand);
      body.add(pivot);
      return pivot;
    };
    const leftArm = makeArm(-1);
    const rightArm = makeArm(1);

    // Glowing Blue Energy Sword mounted in the right hand!
    const sword = new THREE.Group();
    sword.position.set(0, -0.56, 0.14);
    sword.rotation.x = Math.PI * 0.42;

    const gripMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.5, metalness: 0.6 });
    const goldMat = new THREE.MeshStandardMaterial({ color: '#f59e0b', emissive: '#b45309', emissiveIntensity: 0.35, metalness: 0.85, roughness: 0.2 });
    const bladeMat = new THREE.MeshBasicMaterial({ color: '#bae6fd' });
    const auraMat = new THREE.MeshBasicMaterial({ color: '#0ea5e9', transparent: true, opacity: 0.55 });

    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.32, 8), gripMat);
    const pommel = new THREE.Mesh(new THREE.OctahedronGeometry(0.065, 0), goldMat);
    pommel.position.y = -0.18;
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.07, 0.1), goldMat);
    guard.position.y = 0.16;
    const blade = new THREE.Mesh(new THREE.ConeGeometry(0.075, 1.55, 4), bladeMat);
    blade.scale.set(1, 1, 0.32);
    blade.position.y = 0.94;
    const aura = new THREE.Mesh(new THREE.ConeGeometry(0.135, 1.68, 4), auraMat);
    aura.scale.set(1, 1, 0.45);
    aura.position.y = 0.96;

    sword.add(grip, pommel, guard, blade, aura);
    rightArm.add(sword);

    // Legs (dark track joggers with white side stripe + red/white sneakers)
    const makeLeg = (side: -1 | 1) => {
      const pivot = new THREE.Group();
      pivot.position.set(side * 0.145, 0.8, 0);
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.085, 0.68, 10), pantsMat);
      leg.position.y = -0.34;
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.62, 0.04), stripeMat);
      stripe.position.set(side * 0.1, -0.34, 0);
      const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.3), shoeMat);
      shoe.position.set(0, -0.71, 0.05);
      const sole = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.04, 0.31), soleMat);
      sole.position.set(0, -0.78, 0.05);
      pivot.add(leg, stripe, shoe, sole);
      body.add(pivot);
      return pivot;
    };
    const leftLeg = makeLeg(-1);
    const rightLeg = makeLeg(1);

    return { root, body, leftArm, rightArm, leftLeg, rightLeg, sword, slashArc, footRing };
  }

  private buildCoinCrates(): void {
    const spots: Array<[number, number, number]> = [
      [-6.5, 0, 4.2],
      [4.8, 0, 4.8],
      [13.8, 0, 8.2],
      [-14.0, 2.4, -4.4],
    ];
    const crateMat = new THREE.MeshStandardMaterial({
      color: '#f59e0b',
      emissive: '#92400e',
      emissiveIntensity: 0.25,
      metalness: 0.35,
      roughness: 0.35,
    });
    const bandMat = new THREE.MeshBasicMaterial({ color: '#38bdf8' });

    spots.forEach(([x, y, z]) => {
      const g = new THREE.Group();
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.95, 0.95), crateMat);
      box.position.y = 0.48;
      const trim = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.14, 1.02), bandMat);
      trim.position.y = 0.48;
      const coinTop = new THREE.Mesh(
        new THREE.CylinderGeometry(0.32, 0.32, 0.1, 16),
        new THREE.MeshBasicMaterial({ color: '#fde047' }),
      );
      coinTop.rotation.x = Math.PI / 2;
      coinTop.position.y = 1.38;
      g.add(box, trim, coinTop);
      g.position.set(x, y, z);
      this.root.add(g);
      this.coinCrates.push({ x, y, z, mesh: g, alive: true, respawnTimer: 0 });
    });
  }

  public tryHitCrate(px: number, py: number, pz: number, range = 2.8): HubCoinCrate | null {
    for (const c of this.coinCrates) {
      if (!c.alive) continue;
      if (Math.abs(py - c.y) > 1.6) continue;
      if (Math.hypot(px - c.x, pz - c.z) <= range) {
        c.alive = false;
        c.respawnTimer = 5.0;
        c.mesh.visible = false;
        return c;
      }
    }
    return null;
  }

  public hasAliveCrateNear(px: number, py: number, pz: number, range = 2.8): boolean {
    return this.coinCrates.some(
      (c) => c.alive && Math.abs(py - c.y) <= 1.6 && Math.hypot(px - c.x, pz - c.z) <= range,
    );
  }

  public tickCrates(dt: number, elapsed: number): void {
    for (let i = 0; i < this.coinCrates.length; i++) {
      const c = this.coinCrates[i];
      if (!c.alive) {
        c.respawnTimer -= dt;
        if (c.respawnTimer <= 0) {
          c.alive = true;
          c.mesh.visible = true;
        }
      } else {
        c.mesh.children[2].rotation.z = elapsed * 2.5 + i;
      }
    }
  }

  /**
   * Computes exact floor height so the character walks smoothly up both
   * the stepped STAIRS (x: -13.2..-10.6) and the smooth RAMP (x: -17.0..-14.0)
   * onto the Upper Deck mezzanine (y = 2.4).
   */
  public getFloorHeight(x: number, z: number): number {
    // Upper Deck platform
    if (x >= -17.8 && x <= -10.2 && z >= -11.2 && z <= -2.0) {
      return 2.4;
    }
    // Stairs OR Ramp slope rising from z=4.8 (y=0) to z=-2.0 (y=2.4)
    const onStairs = x >= -13.4 && x <= -10.4;
    const onRamp = x >= -17.2 && x <= -13.8;
    if ((onStairs || onRamp) && z >= -2.0 && z <= 4.8) {
      const t = (4.8 - z) / (4.8 - -2.0);
      return Math.max(0, Math.min(2.4, t * 2.4));
    }
    return 0;
  }

  public getZone(x: number, y: number): 'Garage' | 'Shop' | 'Upper Deck' {
    if (y >= 1.8) return 'Upper Deck';
    if (x >= 8.2) return 'Shop';
    return 'Garage';
  }

  public findNearbyPrompt(x: number, z: number, ownedCars: string[]): HubPrompt | null {
    // Check car pedestals first
    for (const spot of this.carSpots) {
      const d = Math.hypot(x - spot.x, z - spot.z);
      if (d <= 4.6) {
        const unlocked = ownedCars.includes(spot.carId);
        return {
          kind: 'car',
          id: spot.carId,
          label: spot.skin.name,
          actionLabel: unlocked ? 'Drive Car' : `View (${spot.skin.price})`,
          price: spot.skin.price,
        };
      }
    }
    // Check Shop pedestals
    for (const item of this.shopSpots) {
      const d = Math.hypot(x - item.x, z - item.z);
      if (d <= 2.7) {
        return {
          kind: 'shop',
          id: item.id,
          label: item.name,
          actionLabel: `Buy · ${item.price}`,
          price: item.price,
        };
      }
    }
    return null;
  }

  public animateProps(elapsed: number): void {
    // Spin showroom shop icons gently & pulse pedestals
    for (let i = 0; i < this.shopSpots.length; i++) {
      const s = this.shopSpots[i];
      s.icon.rotation.y = elapsed * 1.4 + i;
      s.icon.position.y = 1.32 + Math.sin(elapsed * 2.8 + i) * 0.14;
    }
    this.carSpots.forEach((spot, i) => {
      spot.rig.root.rotation.y = Math.sin(elapsed * 0.45 + i * 1.5) * 0.28;
    });
  }

  public dispose(): void {
    this.carSpots.forEach((s) => s.rig.dispose());
    this.textures.forEach((t) => t.dispose());
  }
}
