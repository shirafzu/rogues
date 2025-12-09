/**
 * oil.js - 油属性定義
 * 可燃性、滑り、爆発
 */

const oilElement = {
  id: "oil",
  name: "油",
  category: "fluid",
  phase: 1,
  accumulation: true,
  properties: {
    flammable: true,
    slippery: true,
    flowing: true,
    explosive: true
  },
  defaultDuration: 8000,
  defaultIntensity: 1.0,
  explosionDamage: 5,
  explosionRadius: 250,
  explosionKnockback: 20,
  slipMultiplier: 1.5,
  visualEffect: {
    color: 0x5d4037,
    alpha: 0.7
  }
};

/**
 * 油属性専用ロジック
 */
const oilLogic = {
  /**
   * 引火処理
   * @param {Object} entity - 油が付着したエンティティ
   * @param {Object} elementSystem - ElementSystemインスタンス
   * @returns {boolean} - 引火したかどうか
   */
  ignite(entity, elementSystem) {
    if (!entity || !entity.active) return false;

    const elements = entity.getData?.('elements') || {};
    if (!elements.oil) return false;

    const oilIntensity = elements.oil.intensity || 1.0;

    // 油が付着していると非常に燃えやすい
    elementSystem.applyElement(entity, 'fire', {
      duration: 3000 * oilIntensity,
      intensity: 1.5 * oilIntensity,
      fromOilIgnite: true
    });

    // 油を消費
    elementSystem.removeElement(entity, 'oil');

    return true;
  },

  /**
   * 爆発処理
   * @param {Object} entity - 爆発の中心
   * @param {Object} elementSystem - ElementSystemインスタンス
   * @param {Object} options - オプション
   */
  explode(entity, elementSystem, options = {}) {
    if (!entity || !entity.active) return;

    const elements = entity.getData?.('elements') || {};
    if (!elements.oil) return;

    const oilIntensity = elements.oil.intensity || 1.0;
    const radius = (options.radius || oilElement.explosionRadius) * oilIntensity;
    const damage = (options.damage || oilElement.explosionDamage) * oilIntensity;
    const knockback = (options.knockback || oilElement.explosionKnockback) * oilIntensity;

    // 爆発範囲内のエンティティにダメージ
    const nearbyEntities = [
      ...(elementSystem.getTerrainObjects?.() || []),
      ...(elementSystem.getEnemies?.().map(e => e?.sprite).filter(Boolean) || []),
      ...(elementSystem.getCrates?.() || []),
      elementSystem.getPlayer?.()
    ].filter(Boolean);

    nearbyEntities.forEach(target => {
      if (!target || !target.active) return;

      const dx = target.x - entity.x;
      const dy = target.y - entity.y;
      const distance = Math.hypot(dx, dy);

      if (distance > radius) return;

      // 距離減衰
      const distanceFactor = 1 - (distance / radius);
      const actualDamage = damage * distanceFactor;
      const actualKnockback = knockback * distanceFactor;

      // ダメージ適用
      elementSystem.damageEntity(target, actualDamage, 'explosion');

      // ノックバック
      if (distance > 0) {
        const nx = dx / distance;
        const ny = dy / distance;
        target.setVelocity?.(nx * actualKnockback * 10, ny * actualKnockback * 10);
      }

      // 火を付ける
      elementSystem.applyElement(target, 'fire', {
        duration: 2000,
        intensity: distanceFactor,
        fromExplosion: true
      });
    });

    // 油を消費
    elementSystem.removeElement(entity, 'oil');
  },

  /**
   * 滑り効果
   * @param {Object} entity - エンティティ
   * @returns {number} - 滑り倍率
   */
  getSlipMultiplier(entity) {
    const elements = entity.getData?.('elements') || {};
    if (!elements.oil) return 1.0;
    return oilElement.slipMultiplier;
  }
};

// グローバル公開
window.oilElement = oilElement;
window.oilLogic = oilLogic;
