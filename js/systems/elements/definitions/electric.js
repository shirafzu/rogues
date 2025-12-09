/**
 * electric.js - 雷属性定義
 * 瞬間ダメージ、連鎖伝導
 */

const electricElement = {
  id: "electric",
  name: "雷",
  category: "energy",
  phase: 1,
  accumulation: true,
  properties: {
    damaging: true,
    conductive: true,
    instant: true
  },
  defaultDuration: 200,
  defaultIntensity: 1.0,
  tickDamage: 2,
  chainRadius: 200,
  maxChain: 5,
  chainDecay: 0.7,
  visualEffect: {
    color: 0xffeb3b,
    flashColor: 0xffffff,
    flashDuration: 50
  }
};

/**
 * 雷属性専用ロジック
 */
const electricLogic = {
  /**
   * 連鎖伝導処理
   * @param {Object} source - 電気の発生源
   * @param {Object} elementSystem - ElementSystemインスタンス
   * @param {Object} options - オプション
   */
  chain(source, elementSystem, options = {}) {
    if (!source || !source.active) return;

    const chainRadius = options.chainRadius || electricElement.chainRadius;
    const maxChain = options.maxChain || electricElement.maxChain;
    const chainDecay = options.chainDecay || electricElement.chainDecay;
    let currentIntensity = options.intensity || 1.0;

    const visited = new Set([source]);
    const queue = [source];
    let chainCount = 0;

    while (queue.length > 0 && chainCount < maxChain) {
      const current = queue.shift();

      // 周囲の伝導対象を探す
      const nearbyEntities = [
        ...(elementSystem.getTerrainObjects?.() || []),
        ...(elementSystem.getEnemies?.().map(e => e?.sprite).filter(Boolean) || []),
        ...(elementSystem.getCrates?.() || [])
      ];

      nearbyEntities.forEach(target => {
        if (!target || !target.active || visited.has(target)) return;

        const dx = target.x - current.x;
        const dy = target.y - current.y;
        const distance = Math.hypot(dx, dy);

        if (distance > chainRadius) return;

        // 伝導性チェック
        const material = target.getData?.('material') || 'flesh';
        const elements = target.getData?.('elements') || {};
        const isConductive = material === 'metal' || elements.water;

        if (isConductive) {
          visited.add(target);
          queue.push(target);
          chainCount++;

          // 濡れている場合のダメージ増加
          const wetBonus = elements.water ?
            (window.waterLogic?.conductElectricity(target, elementSystem, source) || 1.5) : 1.0;

          elementSystem.applyElement(target, 'electric', {
            duration: electricElement.defaultDuration,
            intensity: currentIntensity * wetBonus,
            fromChain: true
          });

          currentIntensity *= chainDecay;
        }
      });
    }
  },

  /**
   * スタン処理
   * @param {Object} entity - 感電したエンティティ
   * @param {Object} elementSystem - ElementSystemインスタンス
   */
  stun(entity, elementSystem) {
    if (!entity || !entity.active) return;

    // スタン状態を適用
    const stunDuration = 500; // 0.5秒
    entity.setData?.('stunned', true);
    entity.setData?.('stunnedUntil', elementSystem.scene.time.now + stunDuration);
  },

  /**
   * 瞬間ダメージ処理
   * @param {Object} entity - エンティティ
   * @param {Object} elementSystem - ElementSystemインスタンス
   * @param {number} intensity - 強度
   */
  instantDamage(entity, elementSystem, intensity = 1.0) {
    if (!entity || !entity.active) return;

    const damage = electricElement.tickDamage * intensity;
    elementSystem.damageEntity(entity, damage, 'electric');
  }
};

// グローバル公開
window.electricElement = electricElement;
window.electricLogic = electricLogic;
