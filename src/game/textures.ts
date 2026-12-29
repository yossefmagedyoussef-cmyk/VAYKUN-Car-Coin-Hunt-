import * as THREE from 'three';
import { LevelTheme } from './types';

function configureColorTexture(
  canvas: HTMLCanvasElement,
  maxAnisotropy: number,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = Math.min(maxAnisotropy, 8);
  tex.needsUpdate = true;
  return tex;
}

export function createRoadTexture(theme: LevelTheme, maxAnisotropy: number): THREE.CanvasTexture {
  const width = 512;
  const height = 512;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  // Base asphalt
  ctx.fillStyle = theme.asphaltBase;
  ctx.fillRect(0, 0, width, height);

  // Fine asphalt grain
  for (let i = 0; i < 6500; i++) {
    const x = Math.random() * width;
    const y = Math.random() * height;
    const v = 25 + Math.floor(Math.random() * 48);
    ctx.fillStyle = `rgba(${v},${v},${v + 4},0.22)`;
    ctx.fillRect(x, y, 2, 2);
  }

  // Subtle darkened tire tracks across 3 lanes
  const laneOffsets = [width * 0.22, width * 0.5, width * 0.78];
  laneOffsets.forEach((cx) => {
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    ctx.fillRect(cx - 28, 0, 14, height);
    ctx.fillRect(cx + 14, 0, 14, height);
  });

  // Left & Right rumble curbs
  const curbW = 28;
  const segCount = 8;
  const segH = height / segCount;
  for (let i = 0; i < segCount; i++) {
    ctx.fillStyle = i % 2 === 0 ? theme.curbPrimary : theme.curbSecondary;
    ctx.fillRect(0, i * segH, curbW, segH);
    ctx.fillRect(width - curbW, i * segH, curbW, segH);
  }

  // Crisp inner white shoulder lines
  ctx.fillStyle = 'rgba(248,250,252,0.86)';
  ctx.fillRect(curbW + 8, 0, 7, height);
  ctx.fillRect(width - curbW - 15, 0, 7, height);

  // Dashed lane dividers for 3 lanes
  const divX1 = width * 0.36;
  const divX2 = width * 0.64;
  ctx.fillStyle = 'rgba(254,240,138,0.88)';
  const dashCount = 4;
  const dashStep = height / dashCount;
  for (let i = 0; i < dashCount; i++) {
    ctx.fillRect(divX1 - 4, i * dashStep + 18, 8, dashStep * 0.5);
    ctx.fillRect(divX2 - 4, i * dashStep + 18, 8, dashStep * 0.5);
  }

  return configureColorTexture(canvas, maxAnisotropy, 1, 2);
}

export function createTerrainTexture(theme: LevelTheme, maxAnisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = theme.groundColor;
  ctx.fillRect(0, 0, size, size);

  // Subtle horizontal speed-readable lawn/sand bands
  ctx.fillStyle = theme.groundAltColor;
  ctx.fillRect(0, 0, size, size * 0.5);

  // Soft surface speckles
  for (let i = 0; i < 1600; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const dark = Math.random() > 0.5;
    ctx.fillStyle = dark ? 'rgba(0,0,0,0.06)' : 'rgba(255,255,255,0.06)';
    ctx.fillRect(x, y, 3, 3);
  }

  return configureColorTexture(canvas, maxAnisotropy, 4, 2);
}

export function createSkyTexture(theme: LevelTheme): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 16;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, theme.skyTop);
  grad.addColorStop(0.42, theme.skyMid);
  grad.addColorStop(0.62, theme.skyHorizon);
  grad.addColorStop(1, theme.fogColor);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 16, 256);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

export function createShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(
    size / 2,
    size / 2,
    size * 0.08,
    size / 2,
    size / 2,
    size * 0.48,
  );
  grad.addColorStop(0, 'rgba(0,0,0,0.58)');
  grad.addColorStop(0.55, 'rgba(0,0,0,0.28)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createHazardTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 256, 64);

  ctx.fillStyle = '#ea580c';
  for (let x = -64; x < 320; x += 48) {
    ctx.beginPath();
    ctx.moveTo(x, 64);
    ctx.lineTo(x + 24, 64);
    ctx.lineTo(x + 56, 0);
    ctx.lineTo(x + 32, 0);
    ctx.closePath();
    ctx.fill();
  }

  return configureColorTexture(canvas, maxAnisotropy, 1, 1);
}

export function createCoinFaceTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(size * 0.38, size * 0.32, 8, size / 2, size / 2, size * 0.5);
  grad.addColorStop(0, '#fef08a');
  grad.addColorStop(0.55, '#f59e0b');
  grad.addColorStop(1, '#b45309');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Outer engraved ring
  ctx.strokeStyle = '#fde047';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, size * 0.38, 0, Math.PI * 2);
  ctx.stroke();

  // Stylized V emblem for Vaykun
  ctx.fillStyle = '#fef9c3';
  ctx.beginPath();
  ctx.moveTo(size * 0.31, size * 0.33);
  ctx.lineTo(size * 0.43, size * 0.33);
  ctx.lineTo(size * 0.5, size * 0.58);
  ctx.lineTo(size * 0.57, size * 0.33);
  ctx.lineTo(size * 0.69, size * 0.33);
  ctx.lineTo(size * 0.55, size * 0.72);
  ctx.lineTo(size * 0.45, size * 0.72);
  ctx.closePath();
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(maxAnisotropy, 4);
  tex.needsUpdate = true;
  return tex;
}

export function createFinishBannerTexture(level: number, maxAnisotropy: number): THREE.CanvasTexture {
  const width = 512;
  const height = 128;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  // Dark banner base
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, width, height);

  // Checker strips on left & right
  const cell = 16;
  for (let r = 0; r < height / cell; r++) {
    for (let c = 0; c < 6; c++) {
      const white = (r + c) % 2 === 0;
      ctx.fillStyle = white ? '#f8fafc' : '#0f172a';
      ctx.fillRect(c * cell, r * cell, cell, cell);
      ctx.fillRect(width - (c + 1) * cell, r * cell, cell, cell);
    }
  }

  // Gold accent border bars
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(96, 0, width - 192, 8);
  ctx.fillRect(96, height - 8, width - 192, 8);

  // Crisp level text
  ctx.fillStyle = '#fef08a';
  ctx.font = '700 44px "Chakra Petch", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`LEVEL ${level}`, width / 2, height * 0.42);

  ctx.fillStyle = '#e2e8f0';
  ctx.font = '600 20px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('FINISH GATE', width / 2, height * 0.75);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(maxAnisotropy, 8);
  tex.needsUpdate = true;
  return tex;
}

export function createGaragePadTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(size / 2, size / 2, 16, size / 2, size / 2, size / 2);
  grad.addColorStop(0, '#334155');
  grad.addColorStop(0.55, '#1e3a5f');
  grad.addColorStop(0.84, '#0ea5e9');
  grad.addColorStop(0.92, '#e0f2fe');
  grad.addColorStop(0.96, '#0284c7');
  grad.addColorStop(1, '#0b1628');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = 'rgba(224, 242, 254, 0.95)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, size * 0.445, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(56, 189, 248, 0.72)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, size * 0.36, 0, Math.PI * 2);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(maxAnisotropy, 8);
  tex.needsUpdate = true;
  return tex;
}

export function createShowroomSignTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const width = 512;
  const height = 256;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0f2042';
  ctx.fillRect(0, 0, width, height);

  // Subtle glowing panel border
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, width - 16, height - 16);

  // Glowing V emblem
  ctx.save();
  ctx.shadowColor = '#38bdf8';
  ctx.shadowBlur = 18;
  ctx.fillStyle = '#e0f2fe';
  ctx.beginPath();
  ctx.moveTo(width / 2 - 48, 36);
  ctx.lineTo(width / 2 - 22, 36);
  ctx.lineTo(width / 2, 96);
  ctx.lineTo(width / 2 + 22, 36);
  ctx.lineTo(width / 2 + 48, 36);
  ctx.lineTo(width / 2 + 10, 118);
  ctx.lineTo(width / 2 - 10, 118);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#f8fafc';
  ctx.font = '800 58px "Chakra Petch", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('VAYKUN', width / 2, 162);

  ctx.fillStyle = '#7dd3fc';
  ctx.font = '600 24px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('STUDIOS', width / 2, 206);
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(maxAnisotropy, 8);
  tex.needsUpdate = true;
  return tex;
}

export function createShowroomBackdropTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const width = 1024;
  const height = 512;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  // Dusk blue-to-violet showroom window skyline matching screenshots
  const sky = ctx.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, '#1e3a8a');
  sky.addColorStop(0.38, '#3b82f6');
  sky.addColorStop(0.68, '#93c5fd');
  sky.addColorStop(0.84, '#fed7aa');
  sky.addColorStop(1, '#1e293b');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);

  // Soft horizon glow
  const glow = ctx.createRadialGradient(width * 0.56, height * 0.72, 20, width * 0.56, height * 0.72, 340);
  glow.addColorStop(0, 'rgba(255,237,213,0.75)');
  glow.addColorStop(1, 'rgba(255,237,213,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  // Silhouette skyline towers
  const towers = [
    [60, 260, 56], [130, 210, 68], [210, 290, 54], [280, 175, 62],
    [358, 240, 74], [450, 195, 58], [528, 250, 66], [610, 160, 72],
    [700, 230, 60], [776, 185, 76], [870, 255, 64], [945, 220, 68],
  ];
  towers.forEach(([x, y, w], idx) => {
    ctx.fillStyle = idx % 2 === 0 ? 'rgba(30, 58, 138, 0.58)' : 'rgba(15, 23, 42, 0.65)';
    ctx.fillRect(x, y, w, height - y);
    ctx.fillStyle = 'rgba(254, 240, 138, 0.45)';
    for (let wy = y + 14; wy < height - 50; wy += 18) {
      for (let wx = x + 8; wx < x + w - 10; wx += 14) {
        if ((wx + wy + idx) % 3 !== 0) {
          ctx.fillRect(wx, wy, 5, 8);
        }
      }
    }
  });

  // Subtle floor-to-ceiling glass mullions
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.58)';
  ctx.lineWidth = 8;
  for (let gx = 0; gx <= width; gx += 170) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, height);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
  ctx.fillRect(0, 0, width, 26);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(maxAnisotropy, 8);
  tex.needsUpdate = true;
  return tex;
}

export function createShowroomFloorTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(size / 2, size / 2, 20, size / 2, size / 2, size * 0.56);
  grad.addColorStop(0, '#3b82f6');
  grad.addColorStop(0.28, '#1e3a8a');
  grad.addColorStop(0.75, '#0f172a');
  grad.addColorStop(1, '#090d16');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Clean subtle polished showroom tiles
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
  ctx.lineWidth = 2;
  for (let i = 0; i <= size; i += 64) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(size, i);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(maxAnisotropy, 8);
  tex.needsUpdate = true;
  return tex;
}
