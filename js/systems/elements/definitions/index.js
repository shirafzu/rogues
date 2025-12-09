/**
 * definitions/index.js
 * 全属性定義の集約とユーティリティ関数
 */

// 属性カテゴリ
const ELEMENT_CATEGORIES = {
  energy: {
    id: "energy",
    name: "エネルギー系",
    description: "伝播性が高く、瞬間的な効果を持つ"
  },
  solid: {
    id: "solid",
    name: "物質系（固体）",
    description: "物理攻撃に使用され、持続的に存在する"
  },
  fluid: {
    id: "fluid",
    name: "物質系（液体・気体）",
    description: "拡散し、地形に影響を与える"
  },
  special: {
    id: "special",
    name: "複合・特殊系",
    description: "2つ以上の属性から生成され、強力な効果を持つ"
  }
};

// 全属性定義を集約
const ELEMENT_DEFINITIONS = {
  // 蓄積属性（個別ファイルから）
  fire: window.fireElement,
  water: window.waterElement,
  electric: window.electricElement,
  cold: window.coldElement,
  oil: window.oilElement,
  acid: window.acidElement,
  poison: window.poisonElement,
  magnetism: window.magnetismElement,
  time: window.timeElement,

  // 非蓄積属性（other.jsから）
  light: window.lightElement,
  darkness: window.darknessElement,
  sound: window.soundElement,
  pressure: window.pressureElement,
  flesh: window.fleshElement,
  bone: window.boneElement,
  wood: window.woodElement,
  metal: window.metalElement,
  rock: window.rockElement,
  vegetation: window.vegetationElement,
  wind: window.windElement,
  smoke: window.smokeElement,
  steam: window.steamElement,
  ice_solid: window.iceSolidElement,
  plasma: window.plasmaElement,
  lava: window.lavaElement,
  mud: window.mudElement,
  glass: window.glassElement,
  sand: window.sandElement
};

// 属性ロジックを集約
const ELEMENT_LOGIC = {
  fire: window.fireLogic,
  water: window.waterLogic,
  electric: window.electricLogic,
  cold: window.coldLogic,
  oil: window.oilLogic,
  acid: window.acidLogic,
  poison: window.poisonLogic,
  magnetism: window.magnetismLogic,
  time: window.timeLogic
};

// 属性IDの配列（検証用）
const ELEMENT_IDS = Object.keys(ELEMENT_DEFINITIONS);

// フェーズ別の属性リスト
const ELEMENTS_BY_PHASE = {
  1: ELEMENT_IDS.filter(id => ELEMENT_DEFINITIONS[id]?.phase === 1),
  2: ELEMENT_IDS.filter(id => ELEMENT_DEFINITIONS[id]?.phase === 2),
  3: ELEMENT_IDS.filter(id => ELEMENT_DEFINITIONS[id]?.phase === 3)
};

// カテゴリ別の属性リスト
const ELEMENTS_BY_CATEGORY = {
  energy: ELEMENT_IDS.filter(id => ELEMENT_DEFINITIONS[id]?.category === "energy"),
  solid: ELEMENT_IDS.filter(id => ELEMENT_DEFINITIONS[id]?.category === "solid"),
  fluid: ELEMENT_IDS.filter(id => ELEMENT_DEFINITIONS[id]?.category === "fluid"),
  special: ELEMENT_IDS.filter(id => ELEMENT_DEFINITIONS[id]?.category === "special")
};

// 蓄積対象の属性リスト
const ACCUMULATION_ELEMENTS = ELEMENT_IDS.filter(id => ELEMENT_DEFINITIONS[id]?.accumulation === true);

// ユーティリティ関数

/**
 * 属性が有効かチェック
 * @param {string} elementId - 属性ID
 * @returns {boolean}
 */
function isValidElement(elementId) {
  return ELEMENT_IDS.includes(elementId);
}

/**
 * 属性定義を取得
 * @param {string} elementId - 属性ID
 * @returns {Object|null}
 */
function getElementDefinition(elementId) {
  return ELEMENT_DEFINITIONS[elementId] || null;
}

/**
 * 属性ロジックを取得
 * @param {string} elementId - 属性ID
 * @returns {Object|null}
 */
function getElementLogic(elementId) {
  return ELEMENT_LOGIC[elementId] || null;
}

/**
 * 属性がプロパティを持つかチェック
 * @param {string} elementId - 属性ID
 * @param {string} propertyName - プロパティ名
 * @returns {boolean}
 */
function elementHasProperty(elementId, propertyName) {
  const def = ELEMENT_DEFINITIONS[elementId];
  return def && def.properties && def.properties[propertyName] === true;
}

/**
 * 属性が蓄積対象かチェック
 * @param {string} elementId - 属性ID
 * @returns {boolean}
 */
function isAccumulationElement(elementId) {
  return ACCUMULATION_ELEMENTS.includes(elementId);
}

// グローバル公開
window.ELEMENT_CATEGORIES = ELEMENT_CATEGORIES;
window.ELEMENT_DEFINITIONS = ELEMENT_DEFINITIONS;
window.ELEMENT_LOGIC = ELEMENT_LOGIC;
window.ELEMENT_IDS = ELEMENT_IDS;
window.ELEMENTS_BY_PHASE = ELEMENTS_BY_PHASE;
window.ELEMENTS_BY_CATEGORY = ELEMENTS_BY_CATEGORY;
window.ACCUMULATION_ELEMENTS = ACCUMULATION_ELEMENTS;
window.isValidElement = isValidElement;
window.getElementDefinition = getElementDefinition;
window.getElementLogic = getElementLogic;
window.elementHasProperty = elementHasProperty;
window.isAccumulationElement = isAccumulationElement;
