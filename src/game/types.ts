export type GamePhase =
  | 'menu'
  | 'hub'
  | 'playing'
  | 'paused'
  | 'levelComplete'
  | 'gameOver'
  | 'garage';

export type CameraMode = 'chase' | 'pov';

export type DriveMode = 'P' | 'R' | 'N' | 'D';

export type SteerMode = 'wheel' | 'buttons';

export type GearValue = 'P' | 'R' | 'N' | 1 | 2 | 3 | 4 | 5;

export const GEAR_ORDER: GearValue[] = ['P', 'R', 'N', 1, 2, 3, 4, 5];

export interface HubPrompt {
  kind: 'car' | 'shop';
  id: string;
  label: string;
  actionLabel: string;
  price?: number;
}

export type SpoilerStyle = 'lip' | 'sport' | 'gt' | 'dual' | 'ducktail' | 'none';

export type CarCategory =
  | 'classic'
  | 'sports'
  | 'suv'
  | 'offroad'
  | 'electric'
  | 'supercar'
  | 'rollsroyce';

export interface CarCategoryInfo {
  id: CarCategory;
  label: string;
  accent: string;
}

// Ordered from CHEAPEST (Classic) to MOST EXPENSIVE (Rolls-Royce Luxury)
export const CAR_CATEGORIES: CarCategoryInfo[] = [
  { id: 'classic', label: 'Classic', accent: '#eab308' },
  { id: 'sports', label: 'Sports', accent: '#3b82f6' },
  { id: 'suv', label: 'SUV', accent: '#10b981' },
  { id: 'offroad', label: 'Off-road', accent: '#f97316' },
  { id: 'electric', label: 'Electric', accent: '#a855f7' },
  { id: 'supercar', label: 'Supercars', accent: '#ef4444' },
  { id: 'rollsroyce', label: 'Rolls-Royce', accent: '#f59e0b' },
];

export interface CarDimensions {
  scaleX: number;
  scaleY: number;
  scaleZ: number;
  rideHeight: number;
  wheelRadius: number;
  wheelWidth: number;
  wheelTrack: number;
  wheelbaseHalf: number;
  povEyeY: number;
  halfWidth: number;
  halfLength: number;
}

export interface PaintSwatch {
  id: string;
  name: string;
  hex: string;
}

export const PAINT_SWATCHES: PaintSwatch[] = [
  { id: 'crimson', name: 'Red', hex: '#dc2626' },
  { id: 'cobalt', name: 'Blue', hex: '#0284c7' },
  { id: 'yellow', name: 'Yellow', hex: '#eab308' },
  { id: 'emerald', name: 'Green', hex: '#16a34a' },
  { id: 'violet', name: 'Purple', hex: '#9333ea' },
  { id: 'orange', name: 'Orange', hex: '#f97316' },
  { id: 'obsidian', name: 'Black', hex: '#18181b' },
  { id: 'pearl', name: 'White', hex: '#f1f5f9' },
];

export interface CarSkin {
  id: string;
  category: CarCategory;
  dimensions: CarDimensions;
  sizeLabel: string;
  name: string;
  tagline: string;
  price: number;
  bodyColor: string;
  secondaryColor: string;
  stripeColor: string;
  accentColor: string;
  rimColor: string;
  caliperColor: string;
  metalness: number;
  roughness: number;
  clearcoat: number;
  spoilerStyle: SpoilerStyle;
  topSpeedBonus: number;
  handlingBonus: number;
  fuelEfficiency: number;
  swatchGradient: string;
}

function dims(
  scaleX: number,
  scaleY: number,
  scaleZ: number,
  rideHeight: number,
  wheelRadius: number,
  wheelWidth: number,
  wheelTrack: number,
  wheelbaseHalf: number,
  povEyeY: number,
  halfWidth: number,
  halfLength: number,
): CarDimensions {
  return {
    scaleX,
    scaleY,
    scaleZ,
    rideHeight,
    wheelRadius,
    wheelWidth,
    wheelTrack,
    wheelbaseHalf,
    povEyeY,
    halfWidth,
    halfLength,
  };
}

function makeCar(
  id: string,
  category: CarCategory,
  name: string,
  tagline: string,
  sizeLabel: string,
  price: number,
  bodyColor: string,
  secondaryColor: string,
  stripeColor: string,
  accentColor: string,
  rimColor: string,
  caliperColor: string,
  spoilerStyle: SpoilerStyle,
  topSpeedBonus: number,
  handlingBonus: number,
  fuelEfficiency: number,
  dimensions: CarDimensions,
  metalness = 0.78,
  roughness = 0.22,
  clearcoat = 1.0,
): CarSkin {
  return {
    id,
    category,
    dimensions,
    sizeLabel,
    name,
    tagline,
    price,
    bodyColor,
    secondaryColor,
    stripeColor,
    accentColor,
    rimColor,
    caliperColor,
    metalness,
    roughness,
    clearcoat,
    spoilerStyle,
    topSpeedBonus,
    handlingBonus,
    fuelEfficiency,
    swatchGradient: `linear-gradient(135deg, ${bodyColor} 0%, ${secondaryColor} 100%)`,
  };
}

// ============================================================================
// 36 UNIQUE CARS — Ordered Cheapest (Classic) -> Most Expensive (Supercars)
// Default starting FREE car: Classic #1 — Ford Mustang GT
// ============================================================================
export const CAR_SKINS: CarSkin[] = [
  // ---- 1. CLASSIC CARS (Cheapest: 0 -> 280 coins) ----
  makeCar('cl-mustang', 'classic', 'Ford Mustang GT', 'Free starter legend', 'Classic Fastback', 0, '#dc2626', '#18181b', '#f8fafc', '#ef4444', '#cbd5e1', '#dc2626', 'lip', 1.0, 1.0, 0.95, dims(0.98, 0.95, 1.04, 0.04, 0.39, 0.3, 0.96, 1.36, 1.32, 0.8, 1.94), 0.7, 0.22, 0.98),
  makeCar('cl-camaro', 'classic', 'Chevrolet Camaro SS', 'Blue stripe muscle', 'Classic Coupe', 60, '#1d4ed8', '#0f172a', '#f8fafc', '#60a5fa', '#e2e8f0', '#ef4444', 'lip', 1.03, 1.02, 0.94, dims(1.01, 0.93, 1.05, 0.03, 0.39, 0.31, 0.99, 1.38, 1.3, 0.82, 1.96), 0.74, 0.22),
  makeCar('cl-corvette', 'classic', 'Chevrolet Corvette Stingray', 'Low shark-nose icon', 'Low Classic GT', 110, '#facc15', '#18181b', '#18181b', '#fde047', '#cbd5e1', '#f59e0b', 'none', 1.06, 1.05, 0.96, dims(1.04, 0.86, 1.06, 0.01, 0.38, 0.32, 1.02, 1.38, 1.22, 0.84, 1.98), 0.72, 0.18, 1.0),
  makeCar('cl-gullwing', 'classic', 'Mercedes 300SL Gullwing', 'Open gullwing doors', 'Vintage Coupe', 170, '#111318', '#27272a', '#e2e8f0', '#cbd5e1', '#e2e8f0', '#94a3b8', 'none', 1.08, 1.07, 0.98, dims(0.96, 0.9, 1.04, 0.03, 0.38, 0.27, 0.94, 1.34, 1.28, 0.78, 1.92), 0.88, 0.14, 1.0),
  makeCar('cl-charger', 'classic', 'Dodge Charger R/T', 'Heavy V8 brawler', 'Long Muscle', 220, '#dc2626', '#18181b', '#f8fafc', '#f97316', '#cbd5e1', '#ef4444', 'none', 1.1, 1.06, 0.92, dims(1.04, 0.94, 1.14, 0.04, 0.4, 0.33, 1.02, 1.48, 1.34, 0.85, 2.08), 0.72, 0.19, 1.0),
  makeCar('cl-thunderbird', 'classic', 'Ford Thunderbird', 'Open-top cruiser', 'Convertible', 280, '#29b6f6', '#1e293b', '#f8fafc', '#e0f2fe', '#e2e8f0', '#0284c7', 'none', 1.12, 1.08, 0.96, dims(1.02, 0.88, 1.12, 0.05, 0.38, 0.28, 1.0, 1.46, 1.32, 0.84, 2.05), 0.68, 0.2, 1.0),

  // ---- 2. SPORTS CARS (400 -> 900 coins) ----
  makeCar('sp-gtr', 'sports', 'Nissan GT-R', 'AWD track monster', 'Sport Coupe', 400, '#2563eb', '#0f172a', '#60a5fa', '#ef4444', '#18181b', '#ef4444', 'sport', 1.17, 1.16, 0.92, dims(1.06, 0.93, 1.05, 0.01, 0.41, 0.34, 1.06, 1.4, 1.3, 0.85, 1.98), 0.82, 0.18),
  makeCar('sp-camaro', 'sports', 'Camaro SS', 'Twin-stripe modern', 'Muscle Coupe', 490, '#facc15', '#18181b', '#18181b', '#fde047', '#18181b', '#eab308', 'lip', 1.18, 1.14, 0.91, dims(1.05, 0.93, 1.06, 0.02, 0.41, 0.33, 1.04, 1.4, 1.3, 0.84, 2.0), 0.76, 0.18, 1.0),
  makeCar('sp-mustang', 'sports', 'Mustang GT', 'Modern V8 fastback', 'Fastback Coupe', 580, '#dc2626', '#0f172a', '#18181b', '#f87171', '#1e293b', '#ef4444', 'sport', 1.19, 1.15, 0.91, dims(1.04, 0.95, 1.06, 0.02, 0.41, 0.33, 1.03, 1.4, 1.32, 0.83, 2.0), 0.8, 0.19),
  makeCar('sp-m4', 'sports', 'BMW M4', 'Twin-kidney track', 'Wide Sport', 680, '#84cc16', '#09090b', '#18181b', '#a3e635', '#18181b', '#eab308', 'lip', 1.2, 1.18, 0.94, dims(1.05, 0.94, 1.04, 0.01, 0.41, 0.34, 1.05, 1.39, 1.31, 0.84, 1.96), 0.8, 0.19),
  makeCar('sp-r8', 'sports', 'Audi R8', 'Carbon side blades', 'Mid-Engine GT', 790, '#f1f5f9', '#18181b', '#0f172a', '#ef4444', '#18181b', '#ef4444', 'sport', 1.22, 1.2, 0.93, dims(1.1, 0.86, 1.04, 0.0, 0.41, 0.36, 1.1, 1.38, 1.22, 0.88, 1.96), 0.84, 0.17),
  makeCar('sp-porsche', 'sports', 'Porsche 911 Turbo S', 'Wide rear hips', 'Rear-Engine GT', 900, '#f97316', '#18181b', '#fb923c', '#f97316', '#18181b', '#eab308', 'sport', 1.24, 1.22, 0.95, dims(1.08, 0.89, 1.02, 0.01, 0.41, 0.36, 1.08, 1.35, 1.26, 0.86, 1.94), 0.84, 0.17),

  // ---- 3. SUV (1,050 -> 1,800 coins) ----
  makeCar('suv-landcruiser', 'suv', 'Toyota Land Cruiser', 'Full-size flagship', 'Full-Size SUV', 1050, '#f1f5f9', '#1e293b', '#94a3b8', '#cbd5e1', '#94a3b8', '#475569', 'none', 1.14, 1.13, 0.9, dims(1.16, 1.22, 1.16, 0.22, 0.51, 0.4, 1.13, 1.54, 1.9, 0.97, 2.18), 0.72, 0.22),
  makeCar('suv-gclass', 'suv', 'Mercedes G-Class', 'Iconic armored box', 'Boxy Heavy SUV', 1200, '#27272a', '#09090b', '#3f3f46', '#94a3b8', '#18181b', '#ef4444', 'none', 1.15, 1.14, 0.86, dims(1.14, 1.26, 1.1, 0.26, 0.52, 0.42, 1.12, 1.48, 1.98, 0.96, 2.08), 0.65, 0.32, 0.65),
  makeCar('suv-rangerover', 'suv', 'Range Rover Sport', 'Black floating roof', 'Luxury SUV', 1350, '#dc2626', '#09090b', '#18181b', '#f8fafc', '#1e293b', '#dc2626', 'lip', 1.17, 1.16, 0.91, dims(1.14, 1.15, 1.13, 0.2, 0.49, 0.39, 1.12, 1.5, 1.82, 0.95, 2.12), 0.82, 0.18),
  makeCar('suv-x5', 'suv', 'BMW X5', 'Sport kidney SUV', 'Sport SUV', 1500, '#1d4ed8', '#0f172a', '#38bdf8', '#cbd5e1', '#1e293b', '#0284c7', 'lip', 1.18, 1.17, 0.93, dims(1.13, 1.13, 1.12, 0.18, 0.49, 0.39, 1.11, 1.48, 1.78, 0.94, 2.1), 0.82, 0.17, 1.0),
  makeCar('suv-cherokee', 'suv', 'Jeep Grand Cherokee', '7-slot classic SUV', 'Mid-Size SUV', 1650, '#64748b', '#0f172a', '#cbd5e1', '#e2e8f0', '#475569', '#ef4444', 'none', 1.19, 1.18, 0.92, dims(1.13, 1.16, 1.13, 0.22, 0.5, 0.4, 1.12, 1.5, 1.84, 0.94, 2.12), 0.78, 0.2, 1.0),
  makeCar('suv-lexus', 'suv', 'Lexus RX', 'Sharp spindle SUV', 'Coupe SUV', 1800, '#f97316', '#18181b', '#fb923c', '#f59e0b', '#1e293b', '#f97316', 'lip', 1.2, 1.19, 0.95, dims(1.12, 1.12, 1.11, 0.17, 0.48, 0.38, 1.1, 1.46, 1.76, 0.93, 2.08), 0.82, 0.17, 1.0),

  // ---- 4. OFF-ROAD CARS (2,000 -> 3,000 coins) ----
  makeCar('off-raptor', 'offroad', 'Ford F-150 Raptor', 'Lifted Baja monster', 'Lifted 4x4 Truck', 2000, '#1d4ed8', '#0f172a', '#38bdf8', '#f59e0b', '#18181b', '#ef4444', 'none', 1.12, 1.25, 0.78, dims(1.22, 1.22, 1.24, 0.38, 0.61, 0.5, 1.26, 1.62, 2.08, 1.04, 2.3), 0.72, 0.22, 0.92),
  makeCar('off-wrangler', 'offroad', 'Jeep Wrangler Rubicon', 'Open-wheel crawler', 'Short 4x4 Rig', 2200, '#dc2626', '#18181b', '#18181b', '#ef4444', '#18181b', '#dc2626', 'none', 1.13, 1.26, 0.8, dims(1.15, 1.25, 0.96, 0.38, 0.59, 0.48, 1.2, 1.3, 2.06, 0.97, 1.88), 0.68, 0.24, 0.92),
  makeCar('off-hilux', 'offroad', 'Toyota Hilux Off-road', 'Snorkel trail rig', '4x4 Pickup', 2400, '#f1f5f9', '#18181b', '#ef4444', '#f59e0b', '#18181b', '#dc2626', 'none', 1.14, 1.25, 0.84, dims(1.18, 1.2, 1.2, 0.36, 0.58, 0.46, 1.21, 1.56, 2.02, 1.0, 2.22), 0.68, 0.22, 0.92),
  makeCar('off-defender', 'offroad', 'Land Rover Defender', 'Overland expedition', 'Tall 4x4 Wagon', 2600, '#4d7c0f', '#18181b', '#f8fafc', '#a3e635', '#18181b', '#eab308', 'none', 1.16, 1.27, 0.83, dims(1.17, 1.26, 1.1, 0.34, 0.57, 0.45, 1.19, 1.48, 2.04, 0.98, 2.08), 0.65, 0.26, 0.9),
  makeCar('off-g4x4', 'offroad', 'Mercedes G-Class 4x4²', 'Portal-axle beast', 'Monster 4x4', 2800, '#14161a', '#09090b', '#3f3f46', '#f59e0b', '#09090b', '#ef4444', 'none', 1.17, 1.28, 0.79, dims(1.22, 1.3, 1.14, 0.42, 0.63, 0.5, 1.26, 1.5, 2.16, 1.04, 2.14), 0.74, 0.24, 0.9),
  makeCar('off-bronco', 'offroad', 'Ford Bronco', 'Retro trail SUV', 'Boxy 4x4 SUV', 3000, '#facc15', '#18181b', '#18181b', '#fde047', '#18181b', '#f97316', 'none', 1.18, 1.28, 0.82, dims(1.16, 1.23, 1.02, 0.35, 0.58, 0.46, 1.2, 1.36, 2.02, 0.98, 1.96), 0.7, 0.2, 0.95),

  // ---- 5. ELECTRIC CARS (3,300 -> 4,600 coins) ----
  makeCar('ev-tesla', 'electric', 'Tesla Model S Plaid', 'Tri-motor stealth EV', 'Aero EV Sedan', 3300, '#7c3aed', '#0f172a', '#a855f7', '#22d3ee', '#18181b', '#ef4444', 'lip', 1.2, 1.18, 1.2, dims(1.06, 0.92, 1.1, 0.01, 0.41, 0.34, 1.06, 1.46, 1.3, 0.86, 2.05), 0.86, 0.16),
  makeCar('ev-rimac', 'electric', 'Rimac Nevera', '1914 HP hyper-EV', 'Low Hyper-EV', 3550, '#f1f5f9', '#0f172a', '#22d3ee', '#22d3ee', '#18181b', '#22d3ee', 'sport', 1.24, 1.22, 1.22, dims(1.12, 0.84, 1.08, 0.0, 0.42, 0.37, 1.12, 1.44, 1.2, 0.9, 2.02), 0.86, 0.15),
  makeCar('ev-lucid', 'electric', 'Lucid Air', 'Lightblade luxury EV', 'Sleek EV Sedan', 3800, '#0284c7', '#0f172a', '#bae6fd', '#38bdf8', '#1e293b', '#38bdf8', 'none', 1.22, 1.2, 1.28, dims(1.07, 0.93, 1.12, 0.02, 0.41, 0.33, 1.07, 1.48, 1.31, 0.86, 2.08), 0.86, 0.16),
  makeCar('ev-etron', 'electric', 'Audi e-tron GT', 'Wide touring EV', 'Low Touring EV', 4050, '#cbd5e1', '#0f172a', '#38bdf8', '#0ea5e9', '#1e293b', '#ef4444', 'lip', 1.23, 1.22, 1.24, dims(1.1, 0.89, 1.09, 0.01, 0.42, 0.35, 1.09, 1.45, 1.27, 0.89, 2.04), 0.88, 0.16),
  makeCar('ev-ix', 'electric', 'BMW iX', 'Futuristic EV SUV', 'Electric SUV', 4300, '#84cc16', '#0f172a', '#18181b', '#22d3ee', '#18181b', '#22d3ee', 'none', 1.21, 1.19, 1.3, dims(1.14, 1.12, 1.1, 0.16, 0.48, 0.38, 1.12, 1.48, 1.76, 0.95, 2.08), 0.84, 0.18),
  makeCar('ev-eqs', 'electric', 'Mercedes EQS SUV', 'One-bow electric SUV', 'Aero EV SUV', 4600, '#f8fafc', '#0f172a', '#38bdf8', '#22d3ee', '#1e293b', '#38bdf8', 'none', 1.23, 1.21, 1.32, dims(1.15, 1.14, 1.14, 0.17, 0.49, 0.39, 1.13, 1.52, 1.8, 0.96, 2.14), 0.84, 0.15),

  // ---- 6. SUPERCARS (Most Expensive: 5,200 -> 9,000 coins) ----
  makeCar('sc-vaykun', 'supercar', 'Vaykun GT', 'Signature flagship', 'Low Wide GT', 5200, '#dc2626', '#18181b', '#f59e0b', '#ef4444', '#dc2626', '#f59e0b', 'dual', 1.26, 1.24, 0.9, dims(1.12, 0.86, 1.1, 0.0, 0.42, 0.37, 1.12, 1.46, 1.23, 0.91, 2.04), 0.85, 0.16, 1.0),
  makeCar('sc-venom', 'supercar', 'Venom Lime', 'Mid-engine track', 'Low Wedge', 5900, '#65d01e', '#18181b', '#09090b', '#84cc16', '#18181b', '#ef4444', 'gt', 1.28, 1.26, 0.89, dims(1.11, 0.85, 1.06, 0.0, 0.42, 0.36, 1.1, 1.42, 1.21, 0.9, 1.98), 0.82, 0.16, 1.0),
  makeCar('sc-solar', 'supercar', 'Solar Pearl', 'Grand tour apex', 'Wide GT Coupe', 6600, '#f8fafc', '#0f172a', '#18181b', '#e2e8f0', '#18181b', '#ef4444', 'lip', 1.3, 1.27, 0.92, dims(1.09, 0.9, 1.12, 0.01, 0.42, 0.36, 1.09, 1.48, 1.26, 0.88, 2.06), 0.88, 0.14, 1.0),
  makeCar('sc-obsidian', 'supercar', 'Obsidian X', 'Armored hyper-SUV', 'Hyper Rally SUV', 7400, '#14161a', '#09090b', '#f59e0b', '#f59e0b', '#18181b', '#ef4444', 'none', 1.32, 1.28, 0.86, dims(1.22, 1.26, 1.16, 0.38, 0.61, 0.5, 1.24, 1.54, 2.08, 1.04, 2.2), 0.78, 0.24, 0.85),
  makeCar('sc-valkyrie', 'supercar', 'Valkyrie Gold', 'Twin-stripe muscle V12', 'Hyper Muscle', 8200, '#facc15', '#18181b', '#18181b', '#fde047', '#18181b', '#ef4444', 'lip', 1.34, 1.29, 0.88, dims(1.09, 0.94, 1.12, 0.02, 0.42, 0.36, 1.09, 1.46, 1.31, 0.89, 2.08), 0.8, 0.17, 1.0),
  makeCar('sc-diablo', 'supercar', 'Diablo Corsa', 'Ultimate track beast', 'Widebody Hyper', 9000, '#2563eb', '#09090b', '#60a5fa', '#38bdf8', '#18181b', '#facc15', 'gt', 1.38, 1.32, 0.87, dims(1.14, 0.85, 1.08, 0.0, 0.43, 0.38, 1.14, 1.46, 1.2, 0.92, 2.02), 0.86, 0.14, 1.0),

  // ---- 7. ROLLS-ROYCE LUXURY (Royal Flagships: 10,500 -> 17,000 coins) ----
  makeCar('rr-phantom', 'rollsroyce', 'Rolls-Royce Phantom', 'Royal flagship saloon', 'Long Luxury Saloon', 10500, '#e2e8f0', '#18181b', '#f8fafc', '#cbd5e1', '#e2e8f0', '#94a3b8', 'none', 1.25, 1.24, 1.02, dims(1.16, 1.06, 1.24, 0.1, 0.45, 0.34, 1.13, 1.66, 1.56, 0.96, 2.28), 0.9, 0.12, 1.0),
  makeCar('rr-ghost', 'rollsroyce', 'Rolls-Royce Ghost', 'Obsidian chrome grace', 'Luxury Saloon', 11500, '#18181b', '#334155', '#e2e8f0', '#cbd5e1', '#e2e8f0', '#64748b', 'none', 1.27, 1.26, 1.04, dims(1.14, 1.02, 1.2, 0.09, 0.44, 0.34, 1.11, 1.6, 1.52, 0.94, 2.22), 0.88, 0.12, 1.0),
  makeCar('rr-cullinan', 'rollsroyce', 'Rolls-Royce Cullinan', 'Royal crest luxury SUV', 'Ultra-Luxury SUV', 12800, '#64748b', '#1e293b', '#e2e8f0', '#f8fafc', '#e2e8f0', '#94a3b8', 'none', 1.26, 1.25, 0.98, dims(1.18, 1.24, 1.2, 0.22, 0.51, 0.4, 1.16, 1.58, 1.92, 0.98, 2.22), 0.86, 0.14, 1.0),
  makeCar('rr-spectre', 'rollsroyce', 'Rolls-Royce Spectre', 'Two-tone electric coupe', 'Royal EV Coupe', 14000, '#ca8a04', '#09090b', '#facc15', '#fde047', '#e2e8f0', '#f59e0b', 'none', 1.32, 1.3, 1.3, dims(1.15, 0.98, 1.2, 0.07, 0.45, 0.35, 1.12, 1.58, 1.44, 0.95, 2.2), 0.9, 0.12, 1.0),
  makeCar('rr-wraith', 'rollsroyce', 'Rolls-Royce Wraith', 'Silver-bonnet fastback', 'Grand Luxury Coupe', 15200, '#1e3a8a', '#cbd5e1', '#e2e8f0', '#93c5fd', '#e2e8f0', '#cbd5e1', 'none', 1.34, 1.31, 1.05, dims(1.14, 0.98, 1.18, 0.07, 0.44, 0.35, 1.11, 1.56, 1.44, 0.94, 2.18), 0.88, 0.12, 1.0),
  makeCar('rr-boat', 'rollsroyce', 'Rolls-Royce Boat Tail', 'Coachbuilt crown jewel', 'Royal Open Tourer', 17000, '#d97706', '#0f172a', '#fde68a', '#fef3c7', '#f8fafc', '#f59e0b', 'none', 1.36, 1.33, 1.1, dims(1.17, 0.94, 1.25, 0.07, 0.45, 0.35, 1.14, 1.66, 1.4, 0.96, 2.3), 0.92, 0.1, 1.0),
];

export type BiomeTreeType = 'palm' | 'cactus' | 'pine' | 'cypress';

export type LandmarkType =
  | 'pyramid'
  | 'skyscraper'
  | 'desertTower'
  | 'eiffel'
  | 'colosseum'
  | 'clockTower'
  | 'neonTorii'
  | 'nyc'
  | 'rioMountain'
  | 'alps';

export const LEVELS_PER_COUNTRY = 25;
export const TOTAL_LEVELS = 250;

export interface LevelTheme {
  id: string;
  name: string;
  country: string;
  city: string;
  countryCode: string;
  flag: string;
  startLevel: number;
  endLevel: number;
  landmark: LandmarkType;
  buildingPrimary: string;
  buildingSecondary: string;
  buildingAccent: string;
  musicTempoMs: number;
  musicScale: number[];
  skyTop: string;
  skyMid: string;
  skyHorizon: string;
  fogColor: string;
  fogDensity: number;
  sunColor: string;
  sunIntensity: number;
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  groundColor: string;
  groundAltColor: string;
  curbPrimary: string;
  curbSecondary: string;
  asphaltBase: string;
  treeType: BiomeTreeType;
  treeLeafColor: string;
  rockColor: string;
  hasLampPosts: boolean;
  isNight: boolean;
  coinTarget: number;
  isBoss?: boolean;
}

export const LEVEL_THEMES: LevelTheme[] = [
  {
    id: 'cairo',
    name: 'Egypt · Cairo',
    country: 'Egypt',
    city: 'Cairo',
    countryCode: 'EG',
    flag: '🇪🇬',
    startLevel: 1,
    endLevel: 25,
    landmark: 'pyramid',
    buildingPrimary: '#d99e4b',
    buildingSecondary: '#b67d34',
    buildingAccent: '#fde047',
    musicTempoMs: 360,
    // Hijaz-inspired golden desert scale (Hz)
    musicScale: [293.66, 311.13, 369.99, 392.0, 440.0, 466.16, 554.37, 587.33],
    skyTop: '#1d4ed8',
    skyMid: '#f59e0b',
    skyHorizon: '#fde68a',
    fogColor: '#f3cb84',
    fogDensity: 0.0046,
    sunColor: '#ffe7aa',
    sunIntensity: 2.45,
    hemiSky: '#fde68a',
    hemiGround: '#92400e',
    hemiIntensity: 1.0,
    groundColor: '#d9a45b',
    groundAltColor: '#c78f46',
    curbPrimary: '#eab308',
    curbSecondary: '#78350f',
    asphaltBase: '#3c3631',
    treeType: 'palm',
    treeLeafColor: '#3b7f36',
    rockColor: '#b3874f',
    hasLampPosts: false,
    isNight: false,
    coinTarget: 120,
  },
  {
    id: 'dubai',
    name: 'UAE · Dubai',
    country: 'UAE',
    city: 'Dubai',
    countryCode: 'AE',
    flag: '🇦🇪',
    startLevel: 26,
    endLevel: 50,
    landmark: 'skyscraper',
    buildingPrimary: '#1e3a5f',
    buildingSecondary: '#38bdf8',
    buildingAccent: '#fbbf24',
    musicTempoMs: 320,
    musicScale: [329.63, 349.23, 415.3, 440.0, 493.88, 523.25, 622.25, 659.25],
    skyTop: '#0f2d6b',
    skyMid: '#0284c7',
    skyHorizon: '#fdba74',
    fogColor: '#cbd5e1',
    fogDensity: 0.0048,
    sunColor: '#ffedd5',
    sunIntensity: 2.3,
    hemiSky: '#bae6fd',
    hemiGround: '#b45309',
    hemiIntensity: 1.05,
    groundColor: '#d6b482',
    groundAltColor: '#c7a26d',
    curbPrimary: '#0ea5e9',
    curbSecondary: '#f8fafc',
    asphaltBase: '#2d3440',
    treeType: 'palm',
    treeLeafColor: '#258a48',
    rockColor: '#a8a29e',
    hasLampPosts: true,
    isNight: false,
    coinTarget: 200,
  },
  {
    id: 'riyadh',
    name: 'Saudi Arabia · Riyadh',
    country: 'Saudi Arabia',
    city: 'Riyadh',
    countryCode: 'SA',
    flag: '🇸🇦',
    startLevel: 51,
    endLevel: 75,
    landmark: 'desertTower',
    buildingPrimary: '#334155',
    buildingSecondary: '#10b981',
    buildingAccent: '#fde68a',
    musicTempoMs: 340,
    musicScale: [261.63, 277.18, 329.63, 349.23, 392.0, 415.3, 493.88, 523.25],
    skyTop: '#1e3a8a',
    skyMid: '#d97706',
    skyHorizon: '#fef08a',
    fogColor: '#e9c47f',
    fogDensity: 0.005,
    sunColor: '#ffe4a1',
    sunIntensity: 2.4,
    hemiSky: '#fcd34d',
    hemiGround: '#854d0e',
    hemiIntensity: 0.98,
    groundColor: '#cc9758',
    groundAltColor: '#b78144',
    curbPrimary: '#16a34a',
    curbSecondary: '#f8fafc',
    asphaltBase: '#363432',
    treeType: 'palm',
    treeLeafColor: '#2f7a38',
    rockColor: '#a97748',
    hasLampPosts: true,
    isNight: false,
    coinTarget: 280,
  },
  {
    id: 'paris',
    name: 'France · Paris',
    country: 'France',
    city: 'Paris',
    countryCode: 'FR',
    flag: '🇫🇷',
    startLevel: 76,
    endLevel: 100,
    landmark: 'eiffel',
    buildingPrimary: '#475569',
    buildingSecondary: '#e2e8f0',
    buildingAccent: '#f59e0b',
    musicTempoMs: 390,
    // Warm French major waltz feel
    musicScale: [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25],
    skyTop: '#1e1b4b',
    skyMid: '#6366f1',
    skyHorizon: '#fda4af',
    fogColor: '#c4b5fd',
    fogDensity: 0.0049,
    sunColor: '#fde68a',
    sunIntensity: 1.95,
    hemiSky: '#fbcfe8',
    hemiGround: '#334155',
    hemiIntensity: 0.95,
    groundColor: '#4c7552',
    groundAltColor: '#3f6345',
    curbPrimary: '#2563eb',
    curbSecondary: '#ef4444',
    asphaltBase: '#303644',
    treeType: 'cypress',
    treeLeafColor: '#2d6a4f',
    rockColor: '#94a3b8',
    hasLampPosts: true,
    isNight: false,
    coinTarget: 360,
  },
  {
    id: 'rome',
    name: 'Italy · Rome',
    country: 'Italy',
    city: 'Rome',
    countryCode: 'IT',
    flag: '🇮🇹',
    startLevel: 101,
    endLevel: 125,
    landmark: 'colosseum',
    buildingPrimary: '#c29b70',
    buildingSecondary: '#9c7852',
    buildingAccent: '#fef08a',
    musicTempoMs: 330,
    // Bright Mediterranean tarantella-inspired notes
    musicScale: [329.63, 369.99, 392.0, 440.0, 493.88, 554.37, 659.25],
    skyTop: '#1d4ed8',
    skyMid: '#60a5fa',
    skyHorizon: '#fde68a',
    fogColor: '#edd7b4',
    fogDensity: 0.0047,
    sunColor: '#fff1c9',
    sunIntensity: 2.35,
    hemiSky: '#fef3c7',
    hemiGround: '#78350f',
    hemiIntensity: 1.0,
    groundColor: '#6f9c4e',
    groundAltColor: '#5c853f',
    curbPrimary: '#dc2626',
    curbSecondary: '#f8fafc',
    asphaltBase: '#3d3936',
    treeType: 'cypress',
    treeLeafColor: '#266039',
    rockColor: '#a89f91',
    hasLampPosts: false,
    isNight: false,
    coinTarget: 440,
  },
  {
    id: 'london',
    name: 'United Kingdom · London',
    country: 'United Kingdom',
    city: 'London',
    countryCode: 'GB',
    flag: '🇬🇧',
    startLevel: 126,
    endLevel: 150,
    landmark: 'clockTower',
    buildingPrimary: '#4b5563',
    buildingSecondary: '#b45309',
    buildingAccent: '#ef4444',
    musicTempoMs: 350,
    // Dorian British night groove
    musicScale: [293.66, 329.63, 349.23, 392.0, 440.0, 493.88, 523.25, 587.33],
    skyTop: '#0f172a',
    skyMid: '#334155',
    skyHorizon: '#94a3b8',
    fogColor: '#475569',
    fogDensity: 0.0058,
    sunColor: '#e2e8f0',
    sunIntensity: 1.65,
    hemiSky: '#94a3b8',
    hemiGround: '#1e293b',
    hemiIntensity: 0.92,
    groundColor: '#364d3d',
    groundAltColor: '#2b3e31',
    curbPrimary: '#dc2626',
    curbSecondary: '#1d4ed8',
    asphaltBase: '#222730',
    treeType: 'pine',
    treeLeafColor: '#1f4e3d',
    rockColor: '#64748b',
    hasLampPosts: true,
    isNight: true,
    coinTarget: 520,
  },
  {
    id: 'tokyo',
    name: 'Japan · Tokyo',
    country: 'Japan',
    city: 'Tokyo',
    countryCode: 'JP',
    flag: '🇯🇵',
    startLevel: 151,
    endLevel: 175,
    landmark: 'neonTorii',
    buildingPrimary: '#1e1b4b',
    buildingSecondary: '#e879f9',
    buildingAccent: '#22d3ee',
    musicTempoMs: 255,
    // Japanese Hirajoshi-inspired neon pentatonic
    musicScale: [293.66, 329.63, 349.23, 440.0, 466.16, 587.33, 659.25],
    skyTop: '#0c0622',
    skyMid: '#3b0764',
    skyHorizon: '#ec4899',
    fogColor: '#2e1065',
    fogDensity: 0.006,
    sunColor: '#f0abfc',
    sunIntensity: 1.45,
    hemiSky: '#38bdf8',
    hemiGround: '#1e1b4b',
    hemiIntensity: 0.92,
    groundColor: '#1d1436',
    groundAltColor: '#140d28',
    curbPrimary: '#e879f9',
    curbSecondary: '#22d3ee',
    asphaltBase: '#181c2c',
    treeType: 'cypress',
    treeLeafColor: '#be185d',
    rockColor: '#4c1d95',
    hasLampPosts: true,
    isNight: true,
    coinTarget: 600,
    isBoss: true,
  },
  {
    id: 'newyork',
    name: 'USA · New York',
    country: 'USA',
    city: 'New York',
    countryCode: 'US',
    flag: '🇺🇸',
    startLevel: 176,
    endLevel: 200,
    landmark: 'nyc',
    buildingPrimary: '#1e293b',
    buildingSecondary: '#64748b',
    buildingAccent: '#facc15',
    musicTempoMs: 270,
    // Energetic urban minor synth riff
    musicScale: [261.63, 311.13, 349.23, 392.0, 466.16, 523.25, 622.25],
    skyTop: '#0f172a',
    skyMid: '#1e3a8a',
    skyHorizon: '#fb7185',
    fogColor: '#2a2e4d',
    fogDensity: 0.0056,
    sunColor: '#fed7aa',
    sunIntensity: 1.85,
    hemiSky: '#93c5fd',
    hemiGround: '#1e293b',
    hemiIntensity: 0.95,
    groundColor: '#252b3b',
    groundAltColor: '#1c202e',
    curbPrimary: '#facc15',
    curbSecondary: '#18181b',
    asphaltBase: '#202632',
    treeType: 'cypress',
    treeLeafColor: '#334155',
    rockColor: '#475569',
    hasLampPosts: true,
    isNight: true,
    coinTarget: 690,
  },
  {
    id: 'rio',
    name: 'Brazil · Rio de Janeiro',
    country: 'Brazil',
    city: 'Rio de Janeiro',
    countryCode: 'BR',
    flag: '🇧🇷',
    startLevel: 201,
    endLevel: 225,
    landmark: 'rioMountain',
    buildingPrimary: '#059669',
    buildingSecondary: '#0284c7',
    buildingAccent: '#facc15',
    musicTempoMs: 260,
    // Bright sunny Bossa/Samba vibe
    musicScale: [293.66, 369.99, 440.0, 493.88, 554.37, 587.33, 659.25],
    skyTop: '#0284c7',
    skyMid: '#38bdf8',
    skyHorizon: '#bef264',
    fogColor: '#a7f3d0',
    fogDensity: 0.0046,
    sunColor: '#fef9c3',
    sunIntensity: 2.38,
    hemiSky: '#bae6fd',
    hemiGround: '#15803d',
    hemiIntensity: 1.08,
    groundColor: '#2f9b4d',
    groundAltColor: '#24803e',
    curbPrimary: '#facc15',
    curbSecondary: '#16a34a',
    asphaltBase: '#313942',
    treeType: 'palm',
    treeLeafColor: '#16a34a',
    rockColor: '#64748b',
    hasLampPosts: false,
    isNight: false,
    coinTarget: 780,
  },
  {
    id: 'swissalps',
    name: 'Switzerland · Swiss Alps',
    country: 'Switzerland',
    city: 'Swiss Alps',
    countryCode: 'CH',
    flag: '🇨🇭',
    startLevel: 226,
    endLevel: 250,
    landmark: 'alps',
    buildingPrimary: '#e2e8f0',
    buildingSecondary: '#78350f',
    buildingAccent: '#ef4444',
    musicTempoMs: 295,
    // Crisp bright Alpine bell arpeggio
    musicScale: [392.0, 440.0, 493.88, 587.33, 659.25, 783.99, 880.0],
    skyTop: '#0369a1',
    skyMid: '#7dd3fc',
    skyHorizon: '#f8fafc',
    fogColor: '#dcecf7',
    fogDensity: 0.0052,
    sunColor: '#ffffff',
    sunIntensity: 2.35,
    hemiSky: '#e0f2fe',
    hemiGround: '#64748b',
    hemiIntensity: 1.15,
    groundColor: '#e2ecf7',
    groundAltColor: '#c7dbf0',
    curbPrimary: '#ef4444',
    curbSecondary: '#f8fafc',
    asphaltBase: '#2f3b4a',
    treeType: 'pine',
    treeLeafColor: '#1f5e4d',
    rockColor: '#94a3b8',
    hasLampPosts: true,
    isNight: false,
    coinTarget: 900,
    isBoss: true,
  },
];

export function isCountryFinale(level: number): boolean {
  return level > 0 && level % LEVELS_PER_COUNTRY === 0;
}

export function isBossLevel(level: number): boolean {
  return level > 0 && level % 5 === 0;
}

export function getCountryIndexForLevel(level: number): number {
  const safe = Math.max(1, Math.min(TOTAL_LEVELS, Math.floor(level)));
  return Math.floor((safe - 1) / LEVELS_PER_COUNTRY) % LEVEL_THEMES.length;
}

export function getCountryTheme(level: number): LevelTheme {
  return LEVEL_THEMES[getCountryIndexForLevel(level)];
}

export function getLevelCoinTarget(level: number): number {
  const safe = Math.max(1, Math.min(TOTAL_LEVELS, Math.floor(level)));
  const country = getCountryTheme(safe);
  const stage = (safe - 1) % LEVELS_PER_COUNTRY; // 0..24
  return Math.round(country.coinTarget + stage * 5 + (isBossLevel(safe) ? 25 : 0));
}

export interface LevelConfig {
  level: number;
  theme: LevelTheme;
  targetDistance: number;
  baseSpeed: number;
  maxSpeed: number;
  obstacleInterval: number;
  movingTrafficChance: number;
  doubleObstacleChance: number;
  coinBonus: number;
}

export function getLevelConfig(level: number): LevelConfig {
  const safeLevel = Math.max(1, Math.min(TOTAL_LEVELS, Math.floor(level)));
  const theme = getCountryTheme(safeLevel);
  const progress = (safeLevel - 1) / (TOTAL_LEVELS - 1); // 0.0 -> 1.0 (Level 250 hardest)
  const stageBonus = ((safeLevel - 1) % LEVELS_PER_COUNTRY) / (LEVELS_PER_COUNTRY - 1);
  const boss = isBossLevel(safeLevel);
  const finale = isCountryFinale(safeLevel);

  return {
    level: safeLevel,
    theme,
    targetDistance: Math.round(520 + progress * 1180 + (boss ? 120 : 0) + (finale ? 180 : 0)),
    baseSpeed: Math.min(34 + progress * 32 + stageBonus * 2.2, 69),
    maxSpeed: Math.min(48 + progress * 36 + stageBonus * 2.4, 86),
    obstacleInterval: Math.max(24 - progress * 12.2 - (boss ? 0.6 : 0), 9.6),
    movingTrafficChance: safeLevel === 1 ? 0 : Math.min(0.16 + progress * 0.56, 0.72),
    doubleObstacleChance: safeLevel === 1 ? 0.08 : Math.min(0.14 + progress * 0.58 + (finale ? 0.08 : 0), 0.74),
    coinBonus: Math.round(35 + safeLevel * 6 + (boss ? 60 : 0) + (finale ? 140 : 0)),
  };
}

export interface OwnedBoosts {
  fuelPack: number;
  shieldPack: number;
  turboStart: number;
  coinMagnet: number;
}

export interface MissionDef {
  id: string;
  title: string;
  desc: string;
  target: number;
  reward: number;
  stat: 'coins' | 'level' | 'combo' | 'boss' | 'cars';
}

export interface ShopItemDef {
  id: keyof OwnedBoosts;
  name: string;
  desc: string;
  price: number;
  accent: string;
}

export const MISSIONS: MissionDef[] = [
  { id: 'm-coins-50', title: 'Coin Rookie', desc: 'Collect 50 coins total', target: 50, reward: 60, stat: 'coins' },
  { id: 'm-combo-5', title: 'Combo Driver', desc: 'Hit a 5x coin combo', target: 5, reward: 75, stat: 'combo' },
  { id: 'm-level-2', title: 'Highway Star', desc: 'Reach Level 2', target: 2, reward: 90, stat: 'level' },
  { id: 'm-cars-2', title: 'Collector', desc: 'Own 2 cars in Garage', target: 2, reward: 120, stat: 'cars' },
  { id: 'm-boss-1', title: 'Boss Hunter', desc: 'Defeat 1 Boss rival', target: 1, reward: 180, stat: 'boss' },
  { id: 'm-coins-400', title: 'Coin Tycoon', desc: 'Collect 400 coins total', target: 400, reward: 220, stat: 'coins' },
];

export const ACHIEVEMENTS: MissionDef[] = [
  { id: 'a-first-level', title: 'First Finish', desc: 'Reach Level 2', target: 2, reward: 50, stat: 'level' },
  { id: 'a-level-4', title: 'Night Legend', desc: 'Reach Level 4', target: 4, reward: 150, stat: 'level' },
  { id: 'a-combo-10', title: 'Drift Streak', desc: 'Hit a 10x coin combo', target: 10, reward: 140, stat: 'combo' },
  { id: 'a-boss-3', title: 'Apex Champion', desc: 'Defeat 3 Boss rivals', target: 3, reward: 300, stat: 'boss' },
  { id: 'a-cars-6', title: 'Showroom Pro', desc: 'Own 6 cars in Garage', target: 6, reward: 250, stat: 'cars' },
  { id: 'a-coins-1000', title: 'Millionaire', desc: 'Collect 1,000 coins total', target: 1000, reward: 350, stat: 'coins' },
];

export const SHOP_ITEMS: ShopItemDef[] = [
  { id: 'fuelPack', name: 'Full Fuel Tank', desc: 'Start your next run with extra +35% reserve fuel', price: 80, accent: '#ef4444' },
  { id: 'shieldPack', name: 'Armor Shield', desc: 'Start your next run with +1 extra shield', price: 110, accent: '#38bdf8' },
  { id: 'turboStart', name: 'Nitro Tank', desc: 'Begin your next race with 100% BOOST charge', price: 120, accent: '#f59e0b' },
  { id: 'coinMagnet', name: 'Coin Magnet', desc: 'Auto-pulls nearby coins into your lane all run', price: 180, accent: '#a855f7' },
];

export const BOSS_NAMES = ['Viper Red', 'Iron Phantom', 'Apex Reaper', 'Shadow King'];

export interface SaveData {
  totalCoins: number;
  unlockedCarIds: string[];
  selectedCarId: string;
  customPaints: Record<string, string>;
  highestLevel: number;
  bestRunCoins: number;
  muted: boolean;
  totalCoinsCollected: number;
  bossesDefeated: number;
  maxCombo: number;
  claimedMissionIds: string[];
  claimedAchievementIds: string[];
  lastDailyClaimDay: string;
  dailyStreak: number;
  ownedBoosts: OwnedBoosts;
  steerMode: SteerMode;
  hubPosX: number;
  hubPosY: number;
  hubPosZ: number;
  hubYaw: number;
  lastSavedAt: number;
  lastPhase: 'menu' | 'hub';
  levelStars: Record<string, number>;
  levelBestCoins: Record<string, number>;
}

export interface SaveSlotSummary {
  slot: number;
  exists: boolean;
  totalCoins: number;
  highestLevel: number;
  carsUnlocked: number;
  hubZone: string;
  updatedAt: number;
}

export interface HudSnapshot {
  phase: GamePhase;
  cameraMode: CameraMode;
  gear: GearValue;
  driveMode: DriveMode;
  steerMode: SteerMode;
  braking: boolean;
  rpm: number;
  steerAngleDeg: number;
  fuel: number;
  outOfFuel: boolean;
  level: number;
  levelName: string;
  totalCoins: number;
  runCoins: number;
  levelCoins: number;
  levelBonus: number;
  combo: number;
  progress: number;
  speedKmh: number;
  shields: number;
  maxShields: number;
  boostCharge: number;
  boosting: boolean;
  isBossRace: boolean;
  bossName: string;
  bossGap: number;
  bossWon: boolean;
  magnetActive: boolean;
  highestLevel: number;
  bestRunCoins: number;
  muted: boolean;
  selectedCarId: string;
  previewCarId: string;
  unlockedCarIds: string[];
  customPaints: Record<string, string>;
  totalCoinsCollected: number;
  bossesDefeated: number;
  maxCombo: number;
  claimedMissionIds: string[];
  claimedAchievementIds: string[];
  dailyAvailable: boolean;
  dailyStreak: number;
  ownedBoosts: OwnedBoosts;
  hubZone: 'Garage' | 'Shop' | 'Upper Deck';
  hubPrompt: HubPrompt | null;
  swordEquipped: boolean;
  autoSword: boolean;
  activeSaveSlot: number;
  saveSlots: SaveSlotSummary[];
  hasContinueSave: boolean;
  lastSavedLabel: string;
  levelStars: Record<string, number>;
  levelBestCoins: Record<string, number>;
  lastLevelStarsEarned: number;
  webglError: string | null;
}

export const ROAD_WIDTH = 12;
export const LANE_WIDTH = 3.4;
export const LANE_CENTERS = [-LANE_WIDTH, 0, LANE_WIDTH] as const;
export const CAR_MAX_X = ROAD_WIDTH / 2 - 1.25;
export const MAX_SHIELDS = 3;
