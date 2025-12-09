/**
 * water.js - 水属性定義
 * 濡らし、消火、電気伝導を促進
 */

const waterElement = {
  id: "water",
  name: "水",
  category: "fluid",
  phase: 1,
  accumulation: true,
  properties: {
    extinguishing: true,
    conductive: true,
    wetting: true,
    flowing: true
  },
  defaultDuration: 5000,
  defaultIntensity: 1.0,
  extinguishChance: 0.8,
  conductMultiplier: 1.5,
  visualEffect: {
    color: 0x2196f3,
    alpha: 0.6
  }
};

/**
 * 水属性専用ロジック
 */
const waterLogic = {
  /**
   * 消火処理
   * @param {Object} entity - 濡れたエンティティ
   * @param {Object} elementSystem - ElementSystemインスタンス
   */
  extinguish(entity, elementSystem) {
    if (!entity || !entity.active) return false;

    const elements = entity.getData?.('elements') || {};
    if (elements.fire) {
      if (Math.random() < waterElement.extinguishChance) {
        elementSystem.removeElement(entity, 'fire');
        return true;
      }
    }
    return false;
  },

  /**
   * 電気伝導処理
   * @param {Object} entity - 濡れたエンティティ
   * @param {Object} elementSystem - ElementSystemインスタンス
   * @param {Object} electricSource - 電気の発生源
   */
  conductElectricity(entity, elementSystem, electricSource) {
    if (!entity || !entity.active) return;

    const elements = entity.getData?.('elements') || {};
    if (!elements.water) return;

    // 濡れているエンティティへの電気ダメージ増加
    const waterIntensity = elements.water.intensity || 1.0;
    const conductBonus = waterIntensity * waterElement.conductMultiplier;

    return conductBonus;
  },

  /**
   * 流れる処理（地形上）
   * @param {Object} entity - 水が付着したエンティティ
   * @param {Object} elementSystem - ElementSystemインスタンス
   */
  flow(entity, elementSystem) {
    // TODO: 水の流れシミュレーション
  },

  /**
   * 凍結チェック
   * @param {Object} entity - エンティティ
   * @param {number} coldIntensity - 冷気の強度
   * @returns {boolean} - 凍結するかどうか
   */
  canFreeze(entity, coldIntensity) {
    const elements = entity.getData?.('elements') || {};
    const waterIntensity = elements.water?.intensity || 0;
    return waterIntensity > 0 && coldIntensity >= 1.0;
  }
};

// グローバル公開
window.waterElement = waterElement;
window.waterLogic = waterLogic;
