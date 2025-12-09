/**
 * other.js - 非蓄積属性定義
 * 素材属性、環境属性、複合属性など
 */

// ============================================
// エネルギー系（非蓄積）
// ============================================
const lightElement = {
  id: "light",
  name: "光",
  category: "energy",
  phase: 3,
  properties: { illuminating: true },
  defaultDuration: 5000,
  defaultIntensity: 1.0,
  visualEffect: { color: 0xffffff, glow: true, glowRadius: 100 }
};

const darknessElement = {
  id: "darkness",
  name: "闇",
  category: "energy",
  phase: 3,
  properties: { obscuring: true, fearInducing: true },
  defaultDuration: 5000,
  defaultIntensity: 1.0,
  fearDuration: 5000,
  visualEffect: { color: 0x212121, alpha: 0.7 }
};

const soundElement = {
  id: "sound",
  name: "音波",
  category: "energy",
  phase: 3,
  properties: { penetrating: true, stunning: true },
  defaultDuration: 500,
  defaultIntensity: 1.0,
  stunDuration: 1000,
  visualEffect: { color: 0x9c27b0, waveEffect: true }
};

const pressureElement = {
  id: "pressure",
  name: "圧力",
  category: "energy",
  phase: 3,
  properties: { pushing: true, damaging: true },
  defaultDuration: 100,
  defaultIntensity: 1.0,
  knockbackForce: 15,
  visualEffect: { color: 0x607d8b, shockwave: true }
};

// ============================================
// 物質系・固体（非蓄積）
// ============================================
const fleshElement = {
  id: "flesh",
  name: "肉",
  category: "solid",
  phase: 1,
  properties: { organic: true, flammable: true, conductive: false },
  defaultDuration: 0,
  defaultIntensity: 1.0,
  bleedChance: 0.2,
  bleedDamage: 0.3,
  bleedDuration: 5000,
  visualEffect: { color: 0xe57373 }
};

const boneElement = {
  id: "bone",
  name: "骨",
  category: "solid",
  phase: 3,
  properties: { organic: true, hard: true, piercing: true },
  defaultDuration: 0,
  defaultIntensity: 1.0,
  pierceDamageBonus: 1.3,
  visualEffect: { color: 0xefebe9 }
};

const woodElement = {
  id: "wood",
  name: "木",
  category: "solid",
  phase: 1,
  properties: { organic: true, flammable: true, breakable: true },
  defaultDuration: 0,
  defaultIntensity: 1.0,
  burnMultiplier: 2.5,
  smokeChance: 0.6,
  visualEffect: { color: 0x8d6e63 }
};

const metalElement = {
  id: "metal",
  name: "金属",
  category: "solid",
  phase: 1,
  properties: { conductive: true, hard: true, magnetic: true },
  defaultDuration: 0,
  defaultIntensity: 1.0,
  conductRadius: 180,
  heatDuration: 8000,
  heatContactDamage: 1,
  visualEffect: { color: 0x9e9e9e, heatColor: 0xff5722 }
};

const rockElement = {
  id: "rock",
  name: "岩",
  category: "solid",
  phase: 1,
  properties: { hard: true, heavy: true, brittle_when_heated: true },
  defaultDuration: 0,
  defaultIntensity: 1.0,
  brittleDuration: 15000,
  brittleDamageMultiplier: 1.8,
  visualEffect: { color: 0x757575 }
};

const vegetationElement = {
  id: "vegetation",
  name: "植生",
  category: "solid",
  phase: 2,
  properties: { organic: true, flammable: true, growing: true, restraining: true },
  defaultDuration: 0,
  defaultIntensity: 1.0,
  burnMultiplier: 3.0,
  growthRate: 1.5,
  restrainDuration: 3000,
  visualEffect: { color: 0x4caf50 }
};

// ============================================
// 物質系・液体/気体（非蓄積）
// ============================================
const windElement = {
  id: "wind",
  name: "風",
  category: "fluid",
  phase: 2,
  properties: { spreading: true, pushing: true, moving: true },
  defaultDuration: 3000,
  defaultIntensity: 1.0,
  pushForce: 5,
  spreadMultiplier: 2.0,
  visualEffect: { color: 0xeceff1, alpha: 0.3, windLines: true }
};

const smokeElement = {
  id: "smoke",
  name: "煙",
  category: "fluid",
  phase: 2,
  properties: { obscuring: true, gaseous: true, spreading: true },
  defaultDuration: 5000,
  defaultIntensity: 1.0,
  visionReduction: 0.8,
  suffocationDamage: 0.3,
  spreadRadius: 250,
  visualEffect: { color: 0x616161, alpha: 0.6 }
};

const steamElement = {
  id: "steam",
  name: "蒸気",
  category: "fluid",
  phase: 2,
  properties: { obscuring: true, gaseous: true, hot: true, damaging: true },
  defaultDuration: 3000,
  defaultIntensity: 1.0,
  tickDamage: 0.5,
  visionReduction: 0.7,
  visualEffect: { color: 0xfafafa, alpha: 0.5 }
};

// ============================================
// 複合・特殊系
// ============================================
const iceSolidElement = {
  id: "ice_solid",
  name: "氷（固体）",
  category: "special",
  phase: 2,
  generatedBy: ["water", "cold"],
  properties: { coldsource: true, slippery: true, breakable: true, meltable: true },
  defaultDuration: 10000,
  defaultIntensity: 1.0,
  slipMultiplier: 1.3,
  controlMultiplier: 0.5,
  coldDamageBonus: 1.2,
  visualEffect: { color: 0x4fc3f7, alpha: 0.8 }
};

const plasmaElement = {
  id: "plasma",
  name: "プラズマ",
  category: "special",
  phase: 3,
  generatedBy: ["fire", "electric"],
  properties: { damaging: true, melting: true, illuminating: true, unstable: true },
  defaultDuration: 1000,
  defaultIntensity: 1.0,
  tickDamage: 10,
  meltMetal: true,
  visualEffect: { color: 0xe040fb, glow: true, glowRadius: 80, flicker: true }
};

const lavaElement = {
  id: "lava",
  name: "溶岩",
  category: "special",
  phase: 3,
  generatedBy: ["rock", "fire"],
  properties: { damaging: true, heatsource: true, flowing: true, terraforming: true },
  defaultDuration: 20000,
  defaultIntensity: 1.0,
  tickInterval: 200,
  tickDamage: 8,
  flowSpeed: 0.3,
  visualEffect: { color: 0xff5722, pulseColors: [0xff5722, 0xff9100], glow: true }
};

const mudElement = {
  id: "mud",
  name: "泥",
  category: "special",
  phase: 3,
  generatedBy: ["rock", "water"],
  properties: { slowing: true, restraining: true },
  defaultDuration: 15000,
  defaultIntensity: 1.0,
  slowMultiplier: 0.5,
  restrainChance: 0.3,
  visualEffect: { color: 0x795548, alpha: 0.8 }
};

const glassElement = {
  id: "glass",
  name: "ガラス",
  category: "special",
  phase: 3,
  generatedBy: ["sand", "fire"],
  properties: { breakable: true, transparent: true, sharp: true },
  defaultDuration: 0,
  defaultIntensity: 1.0,
  shardDamage: 2,
  soundVulnerable: true,
  visualEffect: { color: 0x80deea, alpha: 0.4 }
};

const sandElement = {
  id: "sand",
  name: "砂",
  category: "special",
  phase: 2,
  properties: { obscuring: true, flowing: true, abrasive: true },
  defaultDuration: 4000,
  defaultIntensity: 1.0,
  visionReduction: 0.5,
  abrasionDamage: 0.2,
  visualEffect: { color: 0xffcc80, alpha: 0.6 }
};

// グローバル公開
window.lightElement = lightElement;
window.darknessElement = darknessElement;
window.soundElement = soundElement;
window.pressureElement = pressureElement;
window.fleshElement = fleshElement;
window.boneElement = boneElement;
window.woodElement = woodElement;
window.metalElement = metalElement;
window.rockElement = rockElement;
window.vegetationElement = vegetationElement;
window.windElement = windElement;
window.smokeElement = smokeElement;
window.steamElement = steamElement;
window.iceSolidElement = iceSolidElement;
window.plasmaElement = plasmaElement;
window.lavaElement = lavaElement;
window.mudElement = mudElement;
window.glassElement = glassElement;
window.sandElement = sandElement;
