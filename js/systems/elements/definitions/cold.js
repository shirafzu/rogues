/**
 * cold.js - 冷却属性定義
 * 減速、凍結
 */

const coldElement = {
  id: "cold",
  name: "冷却",
  category: "energy",
  phase: 1,
  accumulation: true,
  properties: {
    damaging: false,
    slowing: true,
    coldsource: true
  },
  defaultDuration: 3000,
  defaultIntensity: 1.0,
  slowMultiplier: 0.5,
  freezeThreshold: 2.0,
  visualEffect: {
    color: 0x81d4fa,
    pulseColors: [0x81d4fa, 0xb3e5fc],
    pulseInterval: 200
  }
};

/**
 * 冷却属性専用ロジック
 */
const coldLogic = {
  /**
   * 減速効果を適用
   * @param {Object} entity - エンティティ
   * @param {number} intensity - 冷気の強度
   * @returns {number} - 速度倍率
   */
  getSlowMultiplier(entity, intensity = 1.0) {
    const baseMultiplier = coldElement.slowMultiplier;
    // 強度に応じて減速効果を調整
    return 1 - (1 - baseMultiplier) * Math.min(intensity, 1.0);
  },

  /**
   * 凍結チェック
   * @param {Object} entity - エンティティ
   * @param {Object} elementSystem - ElementSystemインスタンス
   * @returns {boolean} - 凍結したかどうか
   */
  checkFreeze(entity, elementSystem) {
    if (!entity || !entity.active) return false;

    const elements = entity.getData?.('elements') || {};
    const coldData = elements.cold;
    if (!coldData) return false;

    // 水が付着している場合は凍結しやすい
    const hasWater = elements.water;
    const threshold = hasWater ? coldElement.freezeThreshold * 0.5 : coldElement.freezeThreshold;

    if (coldData.intensity >= threshold) {
      // 凍結状態に移行
      elementSystem.applyElement(entity, 'ice_solid', {
        duration: 5000,
        intensity: 1.0,
        fromFreeze: true
      });

      // 水と冷却を消費
      if (hasWater) {
        elementSystem.removeElement(entity, 'water');
      }
      elementSystem.removeElement(entity, 'cold');

      return true;
    }

    return false;
  },

  /**
   * 火との相互作用
   * @param {Object} entity - エンティティ
   * @param {Object} elementSystem - ElementSystemインスタンス
   */
  counterFire(entity, elementSystem) {
    if (!entity || !entity.active) return;

    const elements = entity.getData?.('elements') || {};
    if (elements.fire && elements.cold) {
      const fireIntensity = elements.fire.intensity || 1.0;
      const coldIntensity = elements.cold.intensity || 1.0;

      // 互いに打ち消し合う
      if (coldIntensity >= fireIntensity) {
        elementSystem.removeElement(entity, 'fire');
        elementSystem.modifyElementIntensity(entity, 'cold', -fireIntensity);
      } else {
        elementSystem.removeElement(entity, 'cold');
        elementSystem.modifyElementIntensity(entity, 'fire', -coldIntensity);
      }
    }
  }
};

// グローバル公開
window.coldElement = coldElement;
window.coldLogic = coldLogic;
