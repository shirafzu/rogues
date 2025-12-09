/**
 * fire.js - 火属性定義
 * 燃え広がり、継続ダメージを与える
 */

const fireElement = {
  id: "fire",
  name: "火",
  category: "energy",
  phase: 1,
  accumulation: true,
  properties: {
    damaging: true,
    spreading: true,
    heatsource: true
  },
  defaultDuration: 2000,
  defaultIntensity: 1.0,
  tickInterval: 400,
  tickDamage: 1,
  spreadRadius: 150,
  visualEffect: {
    color: 0xff5722,
    pulseColors: [0xff5722, 0xff9800],
    pulseInterval: 120
  }
};

/**
 * 火属性専用ロジック
 */
const fireLogic = {
  /**
   * 燃え広がり処理
   * @param {Object} entity - 燃えているエンティティ
   * @param {Object} elementSystem - ElementSystemインスタンス
   * @param {Object} options - オプション
   */
  spread(entity, elementSystem, options = {}) {
    if (!entity || !entity.active) return;

    const scene = elementSystem.scene;
    const spreadRadius = options.spreadRadius || fireElement.spreadRadius;
    const windDirX = elementSystem.windDirX || 0;
    const windDirY = elementSystem.windDirY || 1;

    // 周囲のエンティティを取得
    const nearbyEntities = [
      ...(elementSystem.getTerrainObjects?.() || []),
      ...(elementSystem.getEnemies?.().map(e => e?.sprite).filter(Boolean) || []),
      ...(elementSystem.getCrates?.() || [])
    ];

    nearbyEntities.forEach(target => {
      if (!target || !target.active || target === entity) return;

      const dx = target.x - entity.x;
      const dy = target.y - entity.y;
      const distance = Math.hypot(dx, dy);

      if (distance > spreadRadius) return;

      // 風向きによる延焼確率補正
      const nx = dx / (distance || 1);
      const ny = dy / (distance || 1);
      const windAlignment = nx * windDirX + ny * windDirY;
      const windBonus = windAlignment > 0 ? windAlignment * 0.3 : 0;

      // 距離減衰
      const distanceFactor = 1 - (distance / spreadRadius);

      // 素材による燃えやすさ
      const material = target.getData?.('material') || 'flesh';
      const threshold = window.getMaterialThreshold?.(material, 'fire') || 0.5;

      // 延焼判定
      const spreadChance = distanceFactor * (0.1 + windBonus) * threshold;
      if (Math.random() < spreadChance) {
        elementSystem.applyElement(target, 'fire', {
          duration: fireElement.defaultDuration,
          intensity: options.intensity || 1.0,
          fromSpread: true
        });
      }
    });
  },

  /**
   * 継続ダメージ処理
   * @param {Object} entity - 燃えているエンティティ
   * @param {Object} elementSystem - ElementSystemインスタンス
   */
  tick(entity, elementSystem) {
    if (!entity || !entity.active) return;

    const damage = fireElement.tickDamage;
    elementSystem.damageEntity(entity, damage, 'fire');
  },

  /**
   * 消火条件チェック
   * @param {Object} entity - エンティティ
   * @param {string} otherElement - 他の属性ID
   * @returns {boolean} - 消火されるかどうか
   */
  canExtinguish(entity, otherElement) {
    return otherElement === 'water' || otherElement === 'cold';
  },

  /**
   * 燃焼開始時の処理
   * @param {Object} entity - エンティティ
   * @param {Object} elementSystem - ElementSystemインスタンス
   */
  onIgnite(entity, elementSystem) {
    // 煙を発生させる
    const material = entity.getData?.('material');
    if (material === 'wood' || material === 'vegetation') {
      const smokeChance = material === 'wood' ? 0.6 : 0.8;
      if (Math.random() < smokeChance) {
        // TODO: 煙パーティクル生成
      }
    }
  }
};

// グローバル公開
window.fireElement = fireElement;
window.fireLogic = fireLogic;
