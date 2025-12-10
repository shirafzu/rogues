/**
 * time.js - 時間属性定義
 * 加速/減速/停止
 */

const timeElement = {
  id: "time",
  name: "時間",
  category: "special",
  phase: 3,
  accumulation: true,
  properties: {
    timeManipulating: true
  },
  defaultDuration: 5000,
  defaultIntensity: 1.0,
  accelerateMultiplier: 2.0,
  decelerateMultiplier: 0.5,
  stopDuration: 3000,
  effectRadius: 200,
  visualEffect: {
    color: 0x00bcd4,
    distortion: true
  }
};

/**
 * 時間属性専用ロジック
 */
const timeLogic = {
  /**
   * 時間加速効果
   * @param {Object} entity - エンティティ
   * @param {Object} elementSystem - ElementSystemインスタンス
   * @returns {number} - 速度倍率
   */
  accelerate(entity, elementSystem) {
    if (!entity || !entity.active) return 1.0;

    const elements = entity.getData?.('elements') || {};
    if (!elements.time) return 1.0;

    const intensity = elements.time.intensity || 1.0;
    const timeMode = entity.getData?.('timeMode') || 'normal';

    if (timeMode === 'accelerate') {
      return 1 + (timeElement.accelerateMultiplier - 1) * intensity;
    }

    return 1.0;
  },

  /**
   * 時間減速効果
   * @param {Object} entity - エンティティ
   * @param {Object} elementSystem - ElementSystemインスタンス
   * @returns {number} - 速度倍率
   */
  decelerate(entity, elementSystem) {
    if (!entity || !entity.active) return 1.0;

    const elements = entity.getData?.('elements') || {};
    if (!elements.time) return 1.0;

    const intensity = elements.time.intensity || 1.0;
    const timeMode = entity.getData?.('timeMode') || 'normal';

    if (timeMode === 'decelerate') {
      return 1 - (1 - timeElement.decelerateMultiplier) * intensity;
    }

    return 1.0;
  },

  /**
   * 時間停止効果
   * @param {Object} entity - エンティティ
   * @param {Object} elementSystem - ElementSystemインスタンス
   */
  stop(entity, elementSystem) {
    if (!entity || !entity.active) return;

    const elements = entity.getData?.('elements') || {};
    if (!elements.time) return;

    const intensity = elements.time.intensity || 1.0;
    const timeMode = entity.getData?.('timeMode') || 'normal';

    if (timeMode === 'stop' && intensity >= 1.0) {
      entity.setData?.('timeStopped', true);
      entity.setData?.('timeStoppedUntil',
        elementSystem.scene.time.now + timeElement.stopDuration
      );
      entity.setVelocity?.(0, 0);
    }
  },

  /**
   * 時間フィールドを展開
   * @param {Object} source - フィールドの中心
   * @param {Object} elementSystem - ElementSystemインスタンス
   * @param {string} mode - 'accelerate', 'decelerate', 'stop'
   */
  deployField(source, elementSystem, mode = 'decelerate') {
    if (!source || !source.active) return;

    const elements = source.getData?.('elements') || {};
    if (!elements.time) return;

    const intensity = elements.time.intensity || 1.0;
    const radius = timeElement.effectRadius * intensity;

    // 範囲内のエンティティに時間効果を適用
    const nearbyEntities = [
      ...(elementSystem.getTerrainObjects?.() || []),
      ...(elementSystem.getEnemies?.().map(e => e?.sprite).filter(Boolean) || []),
      ...(elementSystem.getCrates?.() || [])
    ].filter(Boolean);

    nearbyEntities.forEach(target => {
      if (!target || !target.active || target === source) return;

      const dx = target.x - source.x;
      const dy = target.y - source.y;
      const distance = Math.hypot(dx, dy);

      if (distance > radius) return;

      // 距離による効果減衰
      const distanceFactor = 1 - (distance / radius);
      const effectIntensity = intensity * distanceFactor;

      // 時間効果を適用
      elementSystem.applyElement(target, 'time', {
        duration: 2000,
        intensity: effectIntensity,
        fromField: true
      });
      target.setData?.('timeMode', mode);
    });
  },

  /**
   * 時間効果の速度倍率を取得
   * @param {Object} entity - エンティティ
   * @returns {number} - 総合速度倍率
   */
  getSpeedMultiplier(entity) {
    if (!entity || !entity.active) return 1.0;

    const timeStopped = entity.getData?.('timeStopped');
    if (timeStopped) return 0;

    const timeMode = entity.getData?.('timeMode') || 'normal';
    const elements = entity.getData?.('elements') || {};
    const intensity = elements.time?.intensity || 1.0;

    switch (timeMode) {
      case 'accelerate':
        return 1 + (timeElement.accelerateMultiplier - 1) * intensity;
      case 'decelerate':
        return 1 - (1 - timeElement.decelerateMultiplier) * intensity;
      case 'stop':
        return intensity >= 1.0 ? 0 : 1 - (1 - timeElement.decelerateMultiplier) * intensity;
      default:
        return 1.0;
    }
  }
};

// グローバル公開
window.timeElement = timeElement;
window.timeLogic = timeLogic;
