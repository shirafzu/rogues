/**
 * MaterialResistance.js
 * 素材別の属性耐性定義
 *
 * 閾値ルール:
 * - 0 = 蓄積しない（効果なし/免疫）
 * - 1.0 = 即時発生（非常に蓄積しやすい）
 * - 0〜1の範囲、数値が高いほど蓄積しやすい
 */

// 蓄積対象の属性ID
const ACCUMULATION_ELEMENTS = [
  "fire",
  "cold",
  "water",
  "oil",
  "electric",
  "poison",
  "acid",
  "magnetism",
  "time"
];

// 素材別耐性マトリクス（基本閾値）
const MATERIAL_THRESHOLDS = {
  wood: {
    fire: 0.6,
    cold: 0.3,
    water: 0.7,
    oil: 0.8,
    electric: 0.3,
    poison: 0.3,
    acid: 0.5,
    magnetism: 0,
    time: 1.0
  },
  rock: {
    fire: 0,
    cold: 0.2,
    water: 0.1,
    oil: 0.2,
    electric: 0,
    poison: 0,
    acid: 0.3,
    magnetism: 0,
    time: 1.0
  },
  vegetation: {
    fire: 0.9,
    cold: 0.5,
    water: 0.9,
    oil: 0.6,
    electric: 0.3,
    poison: 0.5,
    acid: 0.5,
    magnetism: 0,
    time: 1.0
  },
  metal: {
    fire: 0,
    cold: 0.6,
    water: 0.3,
    oil: 0.3,
    electric: 1.0,
    poison: 0,
    acid: 0.6,
    magnetism: 1.0,
    time: 0.8
  },
  glass: {
    fire: 0.2,
    cold: 0.6,
    water: 0.2,
    oil: 0.3,
    electric: 0,
    poison: 0,
    acid: 0.2,
    magnetism: 0,
    time: 1.0
  },
  bone: {
    fire: 0.4,
    cold: 0.3,
    water: 0.3,
    oil: 0.3,
    electric: 0.3,
    poison: 0.3,
    acid: 0.6,
    magnetism: 0,
    time: 1.0
  },
  flesh: {
    fire: 0.6,
    cold: 0.5,
    water: 0.6,
    oil: 0.6,
    electric: 0.5,
    poison: 0.6,
    acid: 0.6,
    magnetism: 0,
    time: 1.0
  },
  // water属性が付与された状態での耐性（複合計算用）
  water_element: {
    fire: 0,
    cold: 0.8,
    water: 1.0,
    oil: 0.1,
    electric: 0.9,
    poison: 0.3,
    acid: 0.2,
    magnetism: 0,
    time: 1.0
  }
};

// 素材別減衰率（1秒あたり、0〜1）
const MATERIAL_DECAY_RATES = {
  wood: {
    fire: 0.1,
    cold: 0.2,
    water: 0.3,
    oil: 0.1,
    electric: 0.4,
    poison: 0.2,
    acid: 0.1,
    magnetism: 0,
    time: 0.3
  },
  rock: {
    fire: 0,
    cold: 0.1,
    water: 0.1,
    oil: 0.1,
    electric: 0,
    poison: 0,
    acid: 0.1,
    magnetism: 0,
    time: 0.3
  },
  vegetation: {
    fire: 0.1,
    cold: 0.3,
    water: 0.4,
    oil: 0.2,
    electric: 0.4,
    poison: 0.3,
    acid: 0.2,
    magnetism: 0,
    time: 0.3
  },
  metal: {
    fire: 0,
    cold: 0.3,
    water: 0.2,
    oil: 0.1,
    electric: 0.1,
    poison: 0,
    acid: 0.1,
    magnetism: 0.2,
    time: 0.2
  },
  glass: {
    fire: 0.1,
    cold: 0.3,
    water: 0.1,
    oil: 0.1,
    electric: 0,
    poison: 0,
    acid: 0.1,
    magnetism: 0,
    time: 0.3
  },
  bone: {
    fire: 0.1,
    cold: 0.2,
    water: 0.2,
    oil: 0.1,
    electric: 0.3,
    poison: 0.2,
    acid: 0.1,
    magnetism: 0,
    time: 0.3
  },
  flesh: {
    fire: 0.1,
    cold: 0.3,
    water: 0.3,
    oil: 0.2,
    electric: 0.3,
    poison: 0.2,
    acid: 0.2,
    magnetism: 0,
    time: 0.3
  },
  water_element: {
    fire: 0,
    cold: 0.2,
    water: 0.3,
    oil: 0.1,
    electric: 0.2,
    poison: 0.1,
    acid: 0.1,
    magnetism: 0,
    time: 0.3
  }
};

// 種族別素材マッピング
const RACE_MATERIALS = {
  human: "flesh",
  dryad: "vegetation",
  skeleton: "bone",
  golem: "rock",
  slime: "water_element",
  ghost: null,  // 特殊処理（物理属性無効）
  metal_golem: "metal",
  // デフォルト
  default: "flesh"
};

// 対立属性（互いに打ち消し合う）
const OPPOSING_ELEMENTS = {
  fire: ["water", "cold"],
  water: ["fire"],
  cold: ["fire"],
  magnetism: ["electric"],
  electric: ["magnetism"]
};

/**
 * 素材の閾値を取得
 * @param {string} material - 素材ID
 * @param {string} elementId - 属性ID
 * @returns {number} - 閾値（0-1）
 */
function getMaterialThreshold(material, elementId) {
  const thresholds = MATERIAL_THRESHOLDS[material];
  if (!thresholds) return 0.5; // デフォルト値
  return thresholds[elementId] ?? 0;
}

/**
 * 素材の減衰率を取得
 * @param {string} material - 素材ID
 * @param {string} elementId - 属性ID
 * @returns {number} - 減衰率（1秒あたり）
 */
function getMaterialDecayRate(material, elementId) {
  const rates = MATERIAL_DECAY_RATES[material];
  if (!rates) return 0.2; // デフォルト値
  return rates[elementId] ?? 0.2;
}

/**
 * 種族から素材を取得
 * @param {string} race - 種族ID
 * @returns {string|null} - 素材ID（ghostはnull）
 */
function getMaterialForRace(race) {
  return RACE_MATERIALS[race] ?? RACE_MATERIALS.default;
}

/**
 * 属性が蓄積対象かどうか
 * @param {string} elementId - 属性ID
 * @returns {boolean}
 */
function isAccumulationElement(elementId) {
  return ACCUMULATION_ELEMENTS.includes(elementId);
}

/**
 * 対立属性を取得
 * @param {string} elementId - 属性ID
 * @returns {string[]} - 対立属性の配列
 */
function getOpposingElements(elementId) {
  return OPPOSING_ELEMENTS[elementId] || [];
}

/**
 * サイズによる閾値調整係数を取得
 * サイズが大きいほど蓄積に必要な量が増える
 * @param {number} size - エンティティのサイズ（半径など）
 * @returns {number} - 調整係数（1.0 = 標準）
 */
function getSizeAdjustmentFactor(size) {
  // 基準サイズを30として、サイズに応じて係数を計算
  const baseSize = 30;
  // サイズが大きいほど係数が大きくなる（蓄積に必要な量が増える）
  return Math.max(0.5, size / baseSize);
}

/**
 * 複合耐性を計算（オブジェクトに付与された属性の影響を考慮）
 * @param {string} baseMaterial - 基本素材
 * @param {string} targetElement - 蓄積しようとしている属性
 * @param {Object} appliedElements - 付与されている属性 { elementId: intensity(0-1) }
 * @returns {number} - 実効閾値（0-1）
 */
function calculateEffectiveThreshold(baseMaterial, targetElement, appliedElements = {}) {
  const baseThreshold = getMaterialThreshold(baseMaterial, targetElement);

  if (baseThreshold === 0) return 0; // 免疫

  let effectiveThreshold = baseThreshold;

  // 付与されている各属性の影響を計算
  for (const [elementId, intensity] of Object.entries(appliedElements)) {
    if (intensity <= 0) continue;

    // その属性の耐性を取得（water_elementの耐性を参照）
    const elementMaterial = `${elementId}_element`;
    const elementThreshold = MATERIAL_THRESHOLDS[elementMaterial]?.[targetElement];

    if (elementThreshold !== undefined) {
      // 付与強度に応じて閾値をブレンド
      // 例: 木(0.6) + 50%水(0) → 0.6 * (1 - 0.5) + 0 * 0.5 = 0.3
      effectiveThreshold = effectiveThreshold * (1 - intensity) + elementThreshold * intensity;
    }
  }

  return Math.max(0, Math.min(1, effectiveThreshold));
}

// グローバル公開
window.ACCUMULATION_ELEMENTS = ACCUMULATION_ELEMENTS;
window.MATERIAL_THRESHOLDS = MATERIAL_THRESHOLDS;
window.MATERIAL_DECAY_RATES = MATERIAL_DECAY_RATES;
window.RACE_MATERIALS = RACE_MATERIALS;
window.OPPOSING_ELEMENTS = OPPOSING_ELEMENTS;
window.getMaterialThreshold = getMaterialThreshold;
window.getMaterialDecayRate = getMaterialDecayRate;
window.getMaterialForRace = getMaterialForRace;
window.isAccumulationElement = isAccumulationElement;
window.getOpposingElements = getOpposingElements;
window.getSizeAdjustmentFactor = getSizeAdjustmentFactor;
window.calculateEffectiveThreshold = calculateEffectiveThreshold;
