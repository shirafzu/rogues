/**
 * poison.js - 毒属性定義
 * 継続ダメージ、回復阻害
 */

const poisonElement = {
  id: "poison",
  name: "毒",
  category: "fluid",
  phase: 3,
  accumulation: true,
  properties: {
    toxic: true,
    damaging: true
  },
  defaultDuration: 15000,
  defaultIntensity: 1.0,
  tickInterval: 500,
  tickDamage: 0.5,
  slowMultiplier: 0.8,
  healReduction: 0.5,
  visualEffect: {
    color: 0x9c27b0,
    pulseColors: [0x9c27b0, 0x7b1fa2]
  }
};

/**
 * 毒属性専用ロジック
 */
const poisonLogic = {
  /**
   * 継続ダメージ処理
   * @param {Object} entity - 毒状態のエンティティ
   * @param {Object} elementSystem - ElementSystemインスタンス
   */
  tick(entity, elementSystem) {
    if (!entity || !entity.active) return;

    const elements = entity.getData?.('elements') || {};
    if (!elements.poison) return;

    const poisonIntensity = elements.poison.intensity || 1.0;
    const material = entity.getData?.('material') || 'flesh';

    // 有機物のみにダメージ（骨・岩・金属は毒無効）
    if (material === 'bone' || material === 'rock' || material === 'metal' || material === 'glass') {
      return;
    }

    const damage = poisonElement.tickDamage * poisonIntensity;
    elementSystem.damageEntity(entity, damage, 'poison');
  },

  /**
   * 回復阻害効果
   * @param {Object} entity - エンティティ
   * @returns {number} - 回復量倍率（低いほど回復が弱い）
   */
  getHealReduction(entity) {
    const elements = entity.getData?.('elements') || {};
    if (!elements.poison) return 1.0;

    const poisonIntensity = elements.poison.intensity || 1.0;
    return Math.max(poisonElement.healReduction, 1 - poisonIntensity);
  },

  /**
   * 減速効果
   * @param {Object} entity - エンティティ
   * @returns {number} - 速度倍率
   */
  getSlowMultiplier(entity) {
    const elements = entity.getData?.('elements') || {};
    if (!elements.poison) return 1.0;

    const poisonIntensity = elements.poison.intensity || 1.0;
    return 1 - (1 - poisonElement.slowMultiplier) * poisonIntensity;
  },

  /**
   * 中毒状態の適用
   * @param {Object} entity - エンティティ
   * @param {Object} elementSystem - ElementSystemインスタンス
   * @param {Object} options - オプション
   */
  applyIntoxication(entity, elementSystem, options = {}) {
    if (!entity || !entity.active) return;

    const duration = options.duration || poisonElement.defaultDuration;
    const intensity = options.intensity || 1.0;

    entity.setData?.('statuses', {
      ...(entity.getData?.('statuses') || {}),
      poisoned: {
        type: 'poisoned',
        endTime: elementSystem.scene.time.now + duration,
        intensity: intensity,
        tickDamage: poisonElement.tickDamage * intensity,
        tickInterval: poisonElement.tickInterval,
        slowMultiplier: poisonLogic.getSlowMultiplier(entity),
        healReduction: poisonLogic.getHealReduction(entity)
      }
    });
  },

  /**
   * 解毒処理
   * @param {Object} entity - エンティティ
   * @param {Object} elementSystem - ElementSystemインスタンス
   * @param {string} antidoteType - 解毒手段
   */
  cure(entity, elementSystem, antidoteType) {
    if (!entity || !entity.active) return;

    const elements = entity.getData?.('elements') || {};
    if (!elements.poison) return;

    // 解毒手段による効果
    switch (antidoteType) {
      case 'antidote':
        // 完全解毒
        elementSystem.removeElement(entity, 'poison');
        break;
      case 'water':
        // 一部希釈
        elementSystem.modifyElementIntensity(entity, 'poison', -0.3);
        break;
      case 'fire':
        // 焼き払い（ダメージと引き換えに解毒）
        elementSystem.removeElement(entity, 'poison');
        elementSystem.damageEntity(entity, 2, 'fire');
        break;
    }
  }
};

// グローバル公開
window.poisonElement = poisonElement;
window.poisonLogic = poisonLogic;
