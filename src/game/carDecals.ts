import * as THREE from 'three';

export function createGrilleTextTexture(
  text: string,
  bgHex: string,
  fgHex: string,
  borderHex?: string,
  subText?: string,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = bgHex;
    ctx.fillRect(0, 0, 512, 128);

    // Subtle dark honeycomb mesh background
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    for (let y = 10; y < 120; y += 16) {
      for (let x = 10; x < 504; x += 22) {
        const ox = ((y / 16) % 2) * 11;
        ctx.fillRect(x + ox, y, 10, 6);
      }
    }

    if (borderHex) {
      ctx.strokeStyle = borderHex;
      ctx.lineWidth = 10;
      ctx.strokeRect(5, 5, 502, 118);
    }

    ctx.fillStyle = fgHex;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = text.length > 6 ? '900 58px sans-serif' : '900 76px sans-serif';
    ctx.fillText(text, 256, subText ? 54 : 66);

    if (subText) {
      ctx.fillStyle = '#f59e0b';
      ctx.font = '800 22px sans-serif';
      ctx.fillText(subText, 256, 102);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createEqsStarPanelTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const g = ctx.createLinearGradient(0, 0, 0, 128);
    g.addColorStop(0, '#0f172a');
    g.addColorStop(1, '#020617');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 128);

    // Subtle micro-star EV grille pattern
    ctx.fillStyle = 'rgba(226,232,240,0.45)';
    for (let y = 18; y < 118; y += 22) {
      for (let x = 22; x < 496; x += 28) {
        const ox = ((y / 22) % 2) * 14;
        ctx.beginPath();
        ctx.arc(x + ox, y, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Center emblem ring
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(256, 64, 30, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(256, 36);
    ctx.lineTo(256, 64);
    ctx.lineTo(232, 82);
    ctx.moveTo(256, 64);
    ctx.lineTo(280, 82);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createSideSplashTexture(
  variant: 'raptor' | 'hilux' | 'mustang',
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 512, 128);
    if (variant === 'raptor') {
      // Angular cyan/blue/black Baja splash decals
      ctx.fillStyle = '#09090b';
      ctx.beginPath();
      ctx.moveTo(140, 128);
      ctx.lineTo(290, 22);
      ctx.lineTo(512, 10);
      ctx.lineTo(512, 128);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.moveTo(60, 128);
      ctx.lineTo(240, 32);
      ctx.lineTo(420, 18);
      ctx.lineTo(310, 72);
      ctx.lineTo(512, 48);
      ctx.lineTo(512, 82);
      ctx.lineTo(190, 128);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#e0f2fe';
      ctx.font = 'italic 900 28px sans-serif';
      ctx.fillText('RAPTOR', 368, 42);
    } else if (variant === 'hilux') {
      // Black/grey mountain trail splash decal
      ctx.fillStyle = '#18181b';
      ctx.beginPath();
      ctx.moveTo(120, 128);
      ctx.lineTo(210, 30);
      ctx.lineTo(270, 76);
      ctx.lineTo(350, 18);
      ctx.lineTo(435, 62);
      ctx.lineTo(512, 28);
      ctx.lineTo(512, 128);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#64748b';
      ctx.beginPath();
      ctx.moveTo(180, 128);
      ctx.lineTo(290, 48);
      ctx.lineTo(340, 86);
      ctx.lineTo(460, 34);
      ctx.lineTo(512, 72);
      ctx.lineTo(512, 128);
      ctx.closePath();
      ctx.fill();
    } else {
      // Classic Mustang GT white lower rocker stripe
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(0, 56, 512, 26);
      ctx.fillRect(0, 90, 512, 10);
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(46, 48, 72, 42);
      ctx.fillStyle = '#f8fafc';
      ctx.font = '900 32px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('GT', 82, 70);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function addCurvedWheelArches(
  parent: THREE.Object3D,
  xHalf: number,
  yCenter: number,
  zFront: number,
  zRear: number,
  radius: number,
  thickness: number,
  mat: THREE.Material,
): void {
  const geo = new THREE.TorusGeometry(radius, thickness, 8, 18, Math.PI);
  geo.rotateY(Math.PI / 2);
  [-1, 1].forEach((side) => {
    [zFront, zRear].forEach((zPos) => {
      const arch = new THREE.Mesh(geo, mat);
      arch.position.set(side * xHalf, yCenter, zPos);
      parent.add(arch);
    });
  });
}

export function addMirrorsAndHandles(
  parent: THREE.Object3D,
  bodyHalfX: number,
  mirrorY: number,
  mirrorZ: number,
  handleY: number,
  handleZ: number,
  mirrorMat: THREE.Material,
  handleMat: THREE.Material,
  glassMat: THREE.Material,
  povHideMeshes: THREE.Object3D[],
): void {
  [-1, 1].forEach((side) => {
    // Sculpted side mirror stalk + aero housing
    const stalk = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.055, 0.07), mirrorMat);
    stalk.position.set(side * (bodyHalfX + 0.06), mirrorY - 0.03, mirrorZ);
    parent.add(stalk);

    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.12, 0.15), mirrorMat);
    cap.position.set(side * (bodyHalfX + 0.16), mirrorY + 0.01, mirrorZ + 0.02);
    cap.rotation.y = side * -0.14;
    parent.add(cap);

    const mirrorGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 0.085), glassMat);
    mirrorGlass.position.set(side * (bodyHalfX + 0.16), mirrorY + 0.01, mirrorZ + 0.098);
    parent.add(mirrorGlass);
    povHideMeshes.push(stalk, cap, mirrorGlass);

    // Door handle
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.045, 0.22), handleMat);
    handle.position.set(side * (bodyHalfX + 0.018), handleY, handleZ);
    parent.add(handle);
  });
}

export function addCabinPillars(
  parent: THREE.Object3D,
  halfWidth: number,
  baseY: number,
  topY: number,
  zFrontBase: number,
  zFrontTop: number,
  zMid: number,
  zRearTop: number,
  zRearBase: number,
  pillarMat: THREE.Material,
  povHideMeshes: THREE.Object3D[],
): void {
  const makeStrut = (x: number, y1: number, z1: number, y2: number, z2: number, w: number, d: number) => {
    const dy = y2 - y1;
    const dz = z2 - z1;
    const len = Math.hypot(dy, dz);
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, len, d), pillarMat);
    mesh.position.set(x, (y1 + y2) / 2, (z1 + z2) / 2);
    mesh.rotation.x = Math.atan2(dz, dy);
    parent.add(mesh);
    povHideMeshes.push(mesh);
  };

  [-halfWidth, halfWidth].forEach((sx) => {
    makeStrut(sx, baseY, zFrontBase, topY, zFrontTop, 0.075, 0.09);
    makeStrut(sx, baseY, zMid, topY, zMid, 0.065, 0.11);
    makeStrut(sx, baseY, zRearBase, topY, zRearTop, 0.085, 0.15);
  });
}
