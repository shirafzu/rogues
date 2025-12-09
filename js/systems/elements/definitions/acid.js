/**
 * acid.js - 酸属性定義
 * 腐食、継続ダメージ
 */

const acidElement = {
  id: "acid",
  name: "酸",
  category: "fluid",
  phase: 3,
  accumulation: true,
  properties: {
    corrosive: true,
    damaging: true,
    flowing: true
  },
  defaultDuration: 6000,
  defaultIntensity: 1.0,
  tickInterval: 400,
  tickDamage: 2,
  metalCorrosionRate: 2.0,
  visualEffect: {
    color: 0x76ff03,
    bubbling: true
  }
};

/**
 * 酸属性専用ロジック
 */
const acidLogic = {
  /**
   * 継続ダメージ処理
   * @param {Object} entity - 酸が付着したエンティティ
   * @param {Object} elementSystem - ElementSystemインスタンス
   */
  tick(entity, elementSystem) {
    if (!entity || !entity.active) return;

    const elements = entity.getData?.('elements') || {};
    if (!elements.acid) return;

    const acidIntensity = elements.acid.intensity || 1.0;
    const material = entity.getData?.('material') || 'flesh';

    // 素材による腐食ダメージ調整
    let damageMultiplier = 1.0;
    if (material === 'metal') {
      damageMultiplier = acidElement.metalCorrosionRate;
    } else if (material === 'rock') {
      damageMultiplier = 0.5; // 岩は腐食しにくい
    } else if (material === 'glass') {
      damageMultiplier = 0.3; // ガラスは耐酸性
    }

    const damage = acidElement.tickDamage * acidIntensity * damageMultiplier;
    elementSystem.damageEntity(entity, damage, 'acid');
  },

  /**
   * 防御力低下効果
   * @param {Object} entity - エンティティ
   * @returns {number} - 防御力倍率（低いほど防御が弱い）
   */
  getDefenseReduction(entity) {
    const elements = entity.getData?.('elements') || {};
    if (!elements.acid) return 1.0;

    const acidIntensity = elements.acid.intensity || 1.0;
    // 強度に応じて防御力を最大50%低下
    return Math.max(0.5, 1 - (acidIntensity * 0.5));
  },

  /**
   * 金属腐食処理
   * @param {Object} entity - 金属エンティティ
   * @param {Object} elementSystem - ElementSystemインスタンス
   */
  corrodeMetal(entity, elementSystem) {
    if (!entity || !entity.active) return;

    const material = entity.getData?.('material');
    if (material !== 'metal') return;

    const elements = entity.getData?.('elements') || {};
    if (!elements.acid) return;

    // 金属の耐久度を減少（もしあれば）
    const durability = entity.getData?.('durability');
    if (durability !== undefined) {
      const newDurability = durability - acidElement.metalCorrosionRate;
      entity.setData?.('durability', Math.max(0, newDurability));

      if (newDurability <= 0) {
        // 金属が完全に腐食
        entity.destroy?.();
      }
    }
  },

  /**
   * 水による希釈
   * @param {Object} entity - エンティティ
   * @param {Object} elementSystem - ElementSystemインスタンス
   */
  dilute(entity, elementSystem) {
    const elements = entity.getData?.('elements') || {};
    if (elements.acid && elements.water) {
      const waterIntensity = elements.water.intensity || 1.0;
      // 水で酸を希釈
      elementSystem.modifyElementIntensity(entity, 'acid', -waterIntensity * 0.5);
    }
  }
};

// グローバル公開
window.acidElement = acidElement;
window.acidLogic = acidLogic;
