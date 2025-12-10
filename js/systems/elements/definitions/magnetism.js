/**
 * magnetism.js - 磁力属性定義
 * 金属吸引/反発
 */

const magnetismElement = {
  id: "magnetism",
  name: "磁力",
  category: "special",
  phase: 3,
  accumulation: true,
  properties: {
    attracting: true,
    repelling: true,
    metalAffecting: true
  },
  defaultDuration: 5000,
  defaultIntensity: 1.0,
  pullForce: 10,
  pushForce: 10,
  effectRadius: 150,
  visualEffect: {
    color: 0x3f51b5,
    fieldLines: true
  }
};

/**
 * 磁力属性専用ロジック
 */
const magnetismLogic = {
  /**
   * 磁力場の効果を適用
   * @param {Object} source - 磁力の発生源
   * @param {Object} elementSystem - ElementSystemインスタンス
   * @param {string} mode - 'attract' または 'repel'
   */
  applyField(source, elementSystem, mode = 'attract') {
    if (!source || !source.active) return;

    const elements = source.getData?.('elements') || {};
    if (!elements.magnetism) return;

    const intensity = elements.magnetism.intensity || 1.0;
    const radius = magnetismElement.effectRadius * intensity;
    const force = mode === 'attract' ? magnetismElement.pullForce : magnetismElement.pushForce;

    // 周囲の金属オブジェクトを探す
    const nearbyEntities = [
      ...(elementSystem.getTerrainObjects?.() || []),
      ...(elementSystem.getEnemies?.().map(e => e?.sprite).filter(Boolean) || []),
      ...(elementSystem.getCrates?.() || []),
      elementSystem.getPlayer?.()
    ].filter(Boolean);

    nearbyEntities.forEach(target => {
      if (!target || !target.active || target === source) return;

      const material = target.getData?.('material');
      if (material !== 'metal') return;

      const dx = target.x - source.x;
      const dy = target.y - source.y;
      const distance = Math.hypot(dx, dy);

      if (distance > radius || distance === 0) return;

      // 距離に応じた力の減衰
      const distanceFactor = 1 - (distance / radius);
      const actualForce = force * intensity * distanceFactor;

      // 方向を計算
      const nx = dx / distance;
      const ny = dy / distance;

      // 吸引または反発
      const direction = mode === 'attract' ? -1 : 1;
      target.setVelocity?.(
        nx * actualForce * direction * 10,
        ny * actualForce * direction * 10
      );
    });
  },

  /**
   * 金属武器の無効化
   * @param {Object} entity - 磁化されたエンティティ
   * @returns {boolean} - 武器が無効化されるかどうか
   */
  nullifyMetalWeapon(entity) {
    const elements = entity.getData?.('elements') || {};
    if (!elements.magnetism) return false;

    // 強度が高いほど武器無効化確率が上がる
    const intensity = elements.magnetism.intensity || 1.0;
    return Math.random() < intensity * 0.5;
  },

  /**
   * 磁力による拘束
   * @param {Object} entity - エンティティ
   * @param {Object} elementSystem - ElementSystemインスタンス
   * @param {number} duration - 拘束時間（ms）
   */
  restrain(entity, elementSystem, duration = 3000) {
    if (!entity || !entity.active) return;

    const material = entity.getData?.('material');
    if (material !== 'metal') return;

    entity.setData?.('restrained', true);
    entity.setData?.('restrainedUntil', elementSystem.scene.time.now + duration);
    entity.setVelocity?.(0, 0);
  },

  /**
   * 電気との相互作用（相殺）
   * @param {Object} entity - エンティティ
   * @param {Object} elementSystem - ElementSystemインスタンス
   */
  counterElectric(entity, elementSystem) {
    const elements = entity.getData?.('elements') || {};
    if (elements.magnetism && elements.electric) {
      // 磁力と電気は互いに影響
      const magnetismIntensity = elements.magnetism.intensity || 1.0;
      const electricIntensity = elements.electric.intensity || 1.0;

      // 両方の強度を減少
      elementSystem.modifyElementIntensity(entity, 'magnetism', -electricIntensity * 0.5);
      elementSystem.modifyElementIntensity(entity, 'electric', -magnetismIntensity * 0.5);
    }
  }
};

// グローバル公開
window.magnetismElement = magnetismElement;
window.magnetismLogic = magnetismLogic;
