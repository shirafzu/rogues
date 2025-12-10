/**
 * ElementSystem.js
 * 属性システムのコアクラス
 *
 * 責務:
 * - エンティティの属性状態管理
 * - 相互作用の検出と処理
 * - 視覚効果の管理
 * - ステータス効果の適用
 *
 * 拡張方法:
 * 1. 新しいリアクションタイプを追加:
 *    elementSystem.registerReactionHandler("newType", handlerFunction)
 * 2. 新しい属性を追加:
 *    ElementDefinitions.js に定義を追加
 * 3. 新しい相互作用を追加:
 *    ElementInteractions.js に定義を追加
 */

class ElementSystem {
  constructor(scene, options = {}) {
    this.scene = scene;

    // 設定
    this.tickInterval = options.tickInterval ?? 400;
    this.lastTickTime = 0;
    this.enabledPhases = options.enabledPhases ?? [1, 2, 3];

    // コールバック
    this.getEnemies = options.getEnemies || (() => []);
    this.getCrates = options.getCrates || (() => []);
    this.getPlayer = options.getPlayer || (() => null);
    this.getTerrainObjects = options.getTerrainObjects || (() => []);
    this.damageEnemy = options.damageEnemy || (() => {});
    this.damageCrate = options.damageCrate || (() => {});
    this.damagePlayer = options.damagePlayer || (() => {});

    // 外部システム参照
    this.combatSystem = options.combatSystem || null;
    this.effectManager = options.effectManager || null;
    this.accumulationSystem = options.accumulationSystem || null;

    // 風の設定
    this.windDirX = options.windDirX ?? 0;
    this.windDirY = options.windDirY ?? 1;

    // アクティブなエンティティ追跡
    this.activeEntities = new Set();

    // リアクションハンドラー（拡張可能）
    this.reactionHandlers = {
      [REACTION_TYPES.explosion]: this.handleExplosion.bind(this),
      [REACTION_TYPES.transform]: this.handleTransform.bind(this),
      [REACTION_TYPES.damage]: this.handleDamage.bind(this),
      [REACTION_TYPES.statusEffect]: this.handleStatusEffect.bind(this),
      [REACTION_TYPES.spawn]: this.handleSpawn.bind(this),
      [REACTION_TYPES.chain]: this.handleChain.bind(this),
      [REACTION_TYPES.neutralize]: this.handleNeutralize.bind(this),
      [REACTION_TYPES.multiply]: this.handleMultiply.bind(this),
      [REACTION_TYPES.spread]: this.handleSpread.bind(this),
      [REACTION_TYPES.physical]: this.handlePhysical.bind(this)
    };

    // イベントリスナー
    this.eventListeners = {
      elementApplied: [],
      elementRemoved: [],
      interactionTriggered: [],
      statusApplied: [],
      statusRemoved: []
    };
  }

  // ============================================
  // リアクションハンドラーの登録（拡張用）
  // ============================================

  registerReactionHandler(type, handler) {
    this.reactionHandlers[type] = handler.bind(this);
  }

  // ============================================
  // イベントシステム
  // ============================================

  on(eventName, callback) {
    if (this.eventListeners[eventName]) {
      this.eventListeners[eventName].push(callback);
    }
  }

  emit(eventName, data) {
    if (this.eventListeners[eventName]) {
      this.eventListeners[eventName].forEach(callback => callback(data));
    }
  }

  // ============================================
  // 属性の適用と削除
  // ============================================

  /**
   * エンティティに属性を適用
   * @param {Object} entity - 対象エンティティ（sprite）
   * @param {string} elementId - 属性ID
   * @param {Object} options - オプション
   *   - fromAccumulation: 蓄積システムからの呼び出しかどうか
   *   - accumulationAmount: 蓄積量（蓄積システム経由の場合に使用）
   */
  applyElement(entity, elementId, options = {}) {
    if (!entity || !entity.active) return false;
    if (!isValidElement(elementId)) {
      console.warn(`Invalid element ID: ${elementId}`);
      return false;
    }

    const def = getElementDefinition(elementId);

    // 蓄積システム対象かつ、蓄積システム経由でない場合
    if (def.accumulation && !options.fromAccumulation && this.accumulationSystem) {
      // 蓄積量を計算（オプションで指定されていない場合はデフォルト）
      const accumulationAmount = options.accumulationAmount ?? 0.3;
      const result = this.accumulationSystem.addAccumulation(
        entity,
        elementId,
        accumulationAmount,
        options
      );
      // 蓄積システムがtrueを返した場合は発動済み（このメソッドが再度呼ばれる）
      return result.triggered;
    }

    const now = this.scene.time.now;

    // 既存の属性状態を取得
    const elements = this.getEntityElements(entity);

    // 持続時間の計算
    const duration = options.duration ?? def.defaultDuration;
    const intensity = options.intensity ?? def.defaultIntensity;
    const endTime = duration > 0 ? now + duration : 0; // 0は永続

    // 既存の同一属性がある場合は更新
    if (elements[elementId]) {
      const existing = elements[elementId];
      // 終了時間は長い方を採用
      elements[elementId] = {
        ...existing,
        endTime: Math.max(existing.endTime, endTime),
        intensity: Math.max(existing.intensity, intensity),
        appliedAt: existing.appliedAt
      };
    } else {
      // 新規適用
      elements[elementId] = {
        endTime,
        intensity,
        appliedAt: now,
        source: options.source || null,
        ...options.extra
      };
    }

    // エンティティにデータを保存
    entity.setData("elements", elements);
    this.activeEntities.add(entity);

    // 相互作用をチェック
    this.checkInteractions(entity, elementId, options);

    // イベント発火
    this.emit("elementApplied", { entity, elementId, options });

    return true;
  }

  /**
   * エンティティから属性を削除
   */
  removeElement(entity, elementId) {
    if (!entity || !entity.active) return false;

    const elements = this.getEntityElements(entity);
    if (elements[elementId]) {
      delete elements[elementId];
      entity.setData("elements", elements);

      // イベント発火
      this.emit("elementRemoved", { entity, elementId });

      // 属性がなくなったらアクティブリストから削除し、色をリセット
      if (Object.keys(elements).length === 0) {
        this.activeEntities.delete(entity);
        this.resetEntityColor(entity);
      }

      return true;
    }
    return false;
  }

  /**
   * エンティティの全属性を取得
   */
  getEntityElements(entity) {
    if (!entity) return {};
    return entity.getData("elements") || {};
  }

  /**
   * エンティティが特定の属性を持つかチェック
   */
  hasElement(entity, elementId) {
    const elements = this.getEntityElements(entity);
    if (!elements[elementId]) return false;

    // 期限切れチェック
    const now = this.scene.time.now;
    const element = elements[elementId];
    return element.endTime === 0 || element.endTime > now;
  }

  /**
   * エンティティの属性強度を取得
   */
  getElementIntensity(entity, elementId) {
    const elements = this.getEntityElements(entity);
    if (!elements[elementId]) return 0;
    return elements[elementId].intensity || 1.0;
  }

  // ============================================
  // ステータス効果
  // ============================================

  applyStatus(entity, statusType, statusData) {
    if (!entity || !entity.active) return false;

    const statuses = entity.getData("statuses") || {};
    const now = this.scene.time.now;

    statuses[statusType] = {
      ...statusData,
      appliedAt: now,
      endTime: now + (statusData.duration || 5000)
    };

    entity.setData("statuses", statuses);
    this.emit("statusApplied", { entity, statusType, statusData });

    return true;
  }

  removeStatus(entity, statusType) {
    if (!entity || !entity.active) return false;

    const statuses = entity.getData("statuses") || {};
    if (statuses[statusType]) {
      delete statuses[statusType];
      entity.setData("statuses", statuses);
      this.emit("statusRemoved", { entity, statusType });
      return true;
    }
    return false;
  }

  hasStatus(entity, statusType) {
    const statuses = entity.getData("statuses") || {};
    if (!statuses[statusType]) return false;

    const now = this.scene.time.now;
    return statuses[statusType].endTime > now;
  }

  getStatus(entity, statusType) {
    const statuses = entity.getData("statuses") || {};
    return statuses[statusType] || null;
  }

  // ============================================
  // 相互作用の検出と処理
  // ============================================

  checkInteractions(entity, newElementId, options = {}) {
    const elements = this.getEntityElements(entity);
    const existingElements = Object.keys(elements).filter(id => id !== newElementId);

    // 新しい属性と既存の属性の相互作用をチェック
    existingElements.forEach(existingId => {
      const interactions = getInteractions(newElementId, existingId);

      interactions.forEach(interaction => {
        // フェーズチェック
        if (!this.enabledPhases.includes(interaction.phase)) return;

        // トリガー条件チェック
        if (this.checkTriggerConditions(entity, interaction, options)) {
          this.executeInteraction(entity, interaction, {
            elementA: newElementId,
            elementB: existingId,
            ...options
          });
        }
      });
    });
  }

  checkTriggerConditions(entity, interaction, options) {
    const trigger = interaction.trigger;

    // タイプ別チェック
    switch (trigger.type) {
      case "contact":
        // 接触は常にtrue（属性が両方あれば発動）
        return true;

      case "proximity":
        // 近接：他のエンティティとの距離チェックは別途行う
        return true;

      case "attack":
        // 攻撃時のみ発動
        return options.isAttack === true;

      default:
        return true;
    }
  }

  executeInteraction(entity, interaction, context) {
    const handler = this.reactionHandlers[interaction.reaction.type];
    if (!handler) {
      console.warn(`No handler for reaction type: ${interaction.reaction.type}`);
      return;
    }

    // イベント発火
    this.emit("interactionTriggered", { entity, interaction, context });

    // ハンドラー実行
    handler(entity, interaction, context);
  }

  // ============================================
  // リアクションハンドラー
  // ============================================

  handleExplosion(entity, interaction, context) {
    const reaction = interaction.reaction;
    const x = entity.x;
    const y = entity.y;

    // 属性を削除
    if (reaction.removeElements) {
      reaction.removeElements.forEach(elemId => {
        this.removeElement(entity, elemId);
      });
    }

    // 爆発ダメージ
    if (reaction.damage && this.combatSystem) {
      this.combatSystem.applyRadialPush(
        { x, y },
        reaction.createElements?.[0]?.radius || 200,
        reaction.damage
      );
    }

    // 新しい属性を生成
    if (reaction.createElements) {
      this.spawnElements(x, y, reaction.createElements);
    }

    // 画面振動
    if (reaction.screenShake && this.scene.cameras?.main) {
      this.scene.cameras.main.shake(
        reaction.screenShake.duration || 200,
        reaction.screenShake.intensity / 1000 || 0.01
      );
    }

    // パーティクル（EffectManagerがあれば）
    if (reaction.particle && this.effectManager) {
      this.effectManager.playEffect(reaction.particle, x, y);
    }
  }

  handleTransform(entity, interaction, context) {
    const reaction = interaction.reaction;

    // 属性を削除
    if (reaction.removeElements) {
      reaction.removeElements.forEach(elemId => {
        // 確率チェック
        const chance = reaction.removeChance?.[elemId] ?? 1.0;
        if (Math.random() < chance) {
          this.removeElement(entity, elemId);
        }
      });
    }

    // 強度を減少
    if (reaction.reduceIntensity) {
      Object.entries(reaction.reduceIntensity).forEach(([elemId, factor]) => {
        const elements = this.getEntityElements(entity);
        if (elements[elemId]) {
          elements[elemId].intensity *= factor;
          entity.setData("elements", elements);
        }
      });
    }

    // 新しい属性を生成
    if (reaction.createElements) {
      this.spawnElements(entity.x, entity.y, reaction.createElements);
    }

    // 地形効果
    if (reaction.terrainEffect) {
      this.applyTerrainEffect(entity.x, entity.y, reaction.terrainEffect);
    }
  }

  handleDamage(entity, interaction, context) {
    const reaction = interaction.reaction;

    let damage = context.baseDamage || 1;
    if (reaction.damageMultiplier) {
      damage *= reaction.damageMultiplier;
    }

    // 即死チェック
    if (reaction.instantKillChance && Math.random() < reaction.instantKillChance) {
      damage = 9999;
    }

    // 即破壊
    if (reaction.instantDestroy) {
      damage = 9999;
    }

    // ダメージ適用
    this.applyDamageToEntity(entity, damage, context);

    // ステータス削除
    if (reaction.removeStatus) {
      reaction.removeStatus.forEach(status => {
        this.removeStatus(entity, status);
      });
    }
  }

  handleStatusEffect(entity, interaction, context) {
    const reaction = interaction.reaction;

    // ステータス適用
    if (reaction.applyStatus) {
      this.applyStatus(entity, reaction.applyStatus.type, reaction.applyStatus);
    }

    // 強度減少
    if (reaction.reduceIntensity) {
      Object.entries(reaction.reduceIntensity).forEach(([elemId, factor]) => {
        const elements = this.getEntityElements(entity);
        if (elements[elemId]) {
          elements[elemId].intensity *= factor;
          entity.setData("elements", elements);
        }
      });
    }

    // 持続時間変更
    if (reaction.reduceDuration) {
      Object.entries(reaction.reduceDuration).forEach(([elemId, factor]) => {
        const elements = this.getEntityElements(entity);
        if (elements[elemId]) {
          const now = this.scene.time.now;
          const remaining = elements[elemId].endTime - now;
          elements[elemId].endTime = now + remaining * factor;
          entity.setData("elements", elements);
        }
      });
    }

    // 時間制御（特殊）
    if (reaction.timeControl) {
      this.applyTimeControl(entity, reaction.timeControl, reaction.areaEffect);
    }

    // 力効果（磁力など）
    if (reaction.forceEffect) {
      this.applyForceEffect(entity, reaction.forceEffect, context);
    }
  }

  handleSpawn(entity, interaction, context) {
    const reaction = interaction.reaction;

    // 新しい属性を生成
    if (reaction.createElements) {
      this.spawnElements(entity.x, entity.y, reaction.createElements);
    }
  }

  handleChain(entity, interaction, context) {
    const reaction = interaction.reaction;
    const chainRadius = reaction.chainRadius || 200;
    const maxChain = reaction.maxChain || 5;
    const decay = reaction.chainDecay || 0.7;

    // 連鎖対象を収集
    const visited = new Set([entity]);
    let currentTargets = [entity];
    let chainCount = 0;
    let currentDamage = (context.baseDamage || 1) * (reaction.damageMultiplier || 1);

    while (currentTargets.length > 0 && chainCount < maxChain) {
      const nextTargets = [];

      currentTargets.forEach(target => {
        // 近くのエンティティを検索
        const nearbyEntities = this.findNearbyEntities(target, chainRadius);

        nearbyEntities.forEach(nearby => {
          if (visited.has(nearby)) return;

          // 連鎖条件チェック
          if (reaction.chainCondition) {
            if (reaction.chainCondition.hasElement) {
              if (!this.hasElement(nearby, reaction.chainCondition.hasElement)) return;
            }
          }

          visited.add(nearby);
          nextTargets.push(nearby);

          // ダメージ適用
          this.applyDamageToEntity(nearby, currentDamage, context);

          // ステータス効果
          if (reaction.statusEffect) {
            this.applyStatus(nearby, reaction.statusEffect.type, reaction.statusEffect);
          }
        });
      });

      currentTargets = nextTargets;
      currentDamage *= decay;
      chainCount++;
    }
  }

  handleNeutralize(entity, interaction, context) {
    const reaction = interaction.reaction;

    // 属性を削除
    if (reaction.removeElements) {
      reaction.removeElements.forEach(elemId => {
        this.removeElement(entity, elemId);
      });
    }

    // ノックバック無効化
    if (reaction.knockbackNullify && entity.body) {
      entity.setVelocity(0, 0);
    }

    // 視界回復
    if (reaction.restoreVision) {
      this.removeStatus(entity, "blinded");
      this.removeStatus(entity, "obscured");
    }
  }

  handleMultiply(entity, interaction, context) {
    const reaction = interaction.reaction;

    // 強度増加
    if (reaction.intensifyElement) {
      Object.entries(reaction.intensifyElement).forEach(([elemId, factor]) => {
        if (typeof factor === "object") {
          // { fire: { multiplier: 2.0, duration: 1.0 } }
          const elements = this.getEntityElements(entity);
          if (elements[elemId]) {
            elements[elemId].intensity *= factor.multiplier || factor;
            entity.setData("elements", elements);
          }
        } else {
          const elements = this.getEntityElements(entity);
          if (elements[elemId]) {
            elements[elemId].intensity *= factor;
            entity.setData("elements", elements);
          }
        }
      });
    }

    // 消費（燃え尽きる等）
    if (reaction.consumeElement) {
      const consumeTime = reaction.consumeTime || 5000;
      this.scene.time.delayedCall(consumeTime, () => {
        if (entity && entity.active) {
          this.removeElement(entity, reaction.consumeElement);
        }
      });
    }

    // 新しい属性を生成
    if (reaction.createElements) {
      this.spawnElements(entity.x, entity.y, reaction.createElements);
    }
  }

  handleSpread(entity, interaction, context) {
    const reaction = interaction.reaction;

    // 拡散倍率
    if (reaction.spreadMultiplier) {
      Object.entries(reaction.spreadMultiplier).forEach(([elemId, factor]) => {
        const def = getElementDefinition(elemId);
        if (def && def.spreadRadius) {
          // 一時的に拡散範囲を拡大
          entity.setData(`${elemId}_spreadBonus`, factor);
        }
      });
    }

    // 持続時間延長
    if (reaction.extendDuration) {
      Object.entries(reaction.extendDuration).forEach(([elemId, extension]) => {
        const elements = this.getEntityElements(entity);
        if (elements[elemId]) {
          elements[elemId].endTime += extension;
          entity.setData("elements", elements);
        }
      });
    }

    // 強度減少
    if (reaction.reduceIntensity) {
      Object.entries(reaction.reduceIntensity).forEach(([elemId, factor]) => {
        const elements = this.getEntityElements(entity);
        if (elements[elemId]) {
          elements[elemId].intensity *= factor;
          entity.setData("elements", elements);
        }
      });
    }
  }

  handlePhysical(entity, interaction, context) {
    const reaction = interaction.reaction;

    // 基本ダメージ計算
    let damage = context.baseDamage || 1;
    if (reaction.damageMultiplier) {
      damage *= reaction.damageMultiplier;
    }

    // クリティカル
    if (reaction.critBonus && context.canCrit !== false) {
      if (Math.random() < reaction.critBonus) {
        damage *= 2;
      }
    }

    // ダメージ適用
    this.applyDamageToEntity(entity, damage, context);

    // ノックバック
    if (reaction.knockbackMultiplier && this.combatSystem) {
      const kb = this.combatSystem.knockbackSpeed * reaction.knockbackMultiplier;
      if (context.direction && entity.body) {
        entity.setVelocity(
          context.direction.x * kb,
          context.direction.y * kb
        );
        entity.setData("knockbackUntil", this.scene.time.now + this.combatSystem.knockbackDuration);
      }
    }

    // スタン
    if (reaction.stunChance && Math.random() < reaction.stunChance) {
      this.applyStatus(entity, "stunned", {
        duration: reaction.stunDuration || 500
      });
    }

    // ステータス効果
    if (reaction.statusEffect) {
      this.applyStatus(entity, reaction.statusEffect.type, reaction.statusEffect);
    }

    // 貫通
    if (reaction.piercing) {
      context.pierced = true;
    }

    // 破壊
    if (reaction.destroyTarget) {
      this.applyDamageToEntity(entity, 9999, context);
    }
  }

  // ============================================
  // ヘルパーメソッド
  // ============================================

  spawnElements(x, y, elementConfigs) {
    elementConfigs.forEach(config => {
      // 確率チェック
      if (config.chance !== undefined && Math.random() > config.chance) {
        return;
      }

      // 範囲内のエンティティに適用
      if (config.radius) {
        const entities = this.findEntitiesInRadius(x, y, config.radius);
        entities.forEach(entity => {
          this.applyElement(entity, config.element, {
            duration: config.duration,
            intensity: config.intensity || 1.0
          });
        });
      }

      // 地面に属性エリアを生成（将来の実装用）
      if (config.onGround) {
        // TODO: 地形属性システムの実装
      }
    });
  }

  findNearbyEntities(entity, radius) {
    const result = [];
    const x = entity.x;
    const y = entity.y;

    // 敵をチェック
    this.getEnemies().forEach(enemy => {
      if (!enemy || !enemy.sprite || !enemy.sprite.active) return;
      if (enemy.sprite === entity) return;

      const dx = enemy.sprite.x - x;
      const dy = enemy.sprite.y - y;
      if (Math.hypot(dx, dy) <= radius) {
        result.push(enemy.sprite);
      }
    });

    // クレートをチェック
    this.getCrates().forEach(crate => {
      if (!crate || !crate.active) return;
      if (crate === entity) return;

      const dx = crate.x - x;
      const dy = crate.y - y;
      if (Math.hypot(dx, dy) <= radius) {
        result.push(crate);
      }
    });

    // プレイヤーをチェック
    const player = this.getPlayer();
    if (player && player.sprite && player.sprite.active && player.sprite !== entity) {
      const dx = player.sprite.x - x;
      const dy = player.sprite.y - y;
      if (Math.hypot(dx, dy) <= radius) {
        result.push(player.sprite);
      }
    }

    // 地形オブジェクトをチェック（木、草など可燃物）
    this.getTerrainObjects().forEach(obj => {
      if (!obj || !obj.active) return;
      if (obj === entity) return;

      // 可燃性マテリアルのみ延焼対象
      const material = obj.getData?.('material');
      if (!material) return;

      // 可燃性チェック（木、植生、油は燃える）
      const flammable = ['wood', 'vegetation', 'oil'].includes(material);
      if (!flammable) return;

      const dx = obj.x - x;
      const dy = obj.y - y;
      if (Math.hypot(dx, dy) <= radius) {
        result.push(obj);
      }
    });

    return result;
  }

  findEntitiesInRadius(x, y, radius) {
    const result = [];

    this.getEnemies().forEach(enemy => {
      if (!enemy || !enemy.sprite || !enemy.sprite.active) return;
      const dx = enemy.sprite.x - x;
      const dy = enemy.sprite.y - y;
      if (Math.hypot(dx, dy) <= radius) {
        result.push(enemy.sprite);
      }
    });

    this.getCrates().forEach(crate => {
      if (!crate || !crate.active) return;
      const dx = crate.x - x;
      const dy = crate.y - y;
      if (Math.hypot(dx, dy) <= radius) {
        result.push(crate);
      }
    });

    const player = this.getPlayer();
    if (player && player.sprite && player.sprite.active) {
      const dx = player.sprite.x - x;
      const dy = player.sprite.y - y;
      if (Math.hypot(dx, dy) <= radius) {
        result.push(player.sprite);
      }
    }

    // 地形オブジェクトを含める
    this.getTerrainObjects().forEach(obj => {
      if (!obj || !obj.active) return;
      const dx = obj.x - x;
      const dy = obj.y - y;
      if (Math.hypot(dx, dy) <= radius) {
        result.push(obj);
      }
    });

    return result;
  }

  applyDamageToEntity(entity, damage, context) {
    if (!entity || !entity.active) return;

    // コントローラーがあればそれを使用
    const controller = entity.getData("controller");
    if (controller && controller.takeDamage) {
      controller.takeDamage(damage);
      return;
    }

    // 直接HPを減少
    const currentHp = entity.getData("hp") ?? 1;
    entity.setData("hp", currentHp - damage);

    if (currentHp - damage <= 0) {
      entity.destroy();
    }
  }

  applyTerrainEffect(x, y, effect) {
    // 地形効果の適用（将来の実装用）
    // EnvironmentSystemとの連携が必要
  }

  applyTimeControl(entity, timeControl, areaEffect) {
    // 時間制御（特殊な処理が必要）
    // TODO: 実装
  }

  applyForceEffect(entity, forceEffect, context) {
    // 力効果（磁力など）
    if (!entity || !entity.body) return;

    if (forceEffect.type === "magnetic") {
      const source = context.sourceEntity;
      if (!source) return;

      const dx = source.x - entity.x;
      const dy = source.y - entity.y;
      const dist = Math.hypot(dx, dy);
      if (dist === 0) return;

      const nx = dx / dist;
      const ny = dy / dist;
      const force = forceEffect.pullForce || 10;

      entity.setVelocity(nx * force, ny * force);
    }
  }

  // ============================================
  // メインアップデートループ
  // ============================================

  update(delta) {
    const now = this.scene.time.now;

    // 蓄積システムの更新（減衰処理）
    if (this.accumulationSystem) {
      this.accumulationSystem.update(delta);
    }

    // 全アクティブエンティティの属性を更新
    this.activeEntities.forEach(entity => {
      if (!entity || !entity.active) {
        this.activeEntities.delete(entity);
        return;
      }

      this.updateEntityElements(entity, now);
      this.updateEntityStatuses(entity, now);
      this.updateEntityVisuals(entity, now);
    });

    // 継続ダメージなどのtick処理
    if (now - this.lastTickTime >= this.tickInterval) {
      this.lastTickTime = now;
      this.processTick(now);
    }

    // 延焼処理
    this.processSpread(now);
  }

  updateEntityElements(entity, now) {
    const elements = this.getEntityElements(entity);
    let changed = false;

    Object.keys(elements).forEach(elemId => {
      const elem = elements[elemId];
      // 期限切れチェック
      if (elem.endTime > 0 && elem.endTime <= now) {
        delete elements[elemId];
        changed = true;
        this.emit("elementRemoved", { entity, elementId: elemId });
      }
    });

    if (changed) {
      entity.setData("elements", elements);
      if (Object.keys(elements).length === 0) {
        this.activeEntities.delete(entity);
      }
    }
  }

  updateEntityStatuses(entity, now) {
    const statuses = entity.getData("statuses") || {};
    let changed = false;

    Object.keys(statuses).forEach(statusType => {
      const status = statuses[statusType];
      if (status.endTime <= now) {
        delete statuses[statusType];
        changed = true;
        this.emit("statusRemoved", { entity, statusType });
      }
    });

    if (changed) {
      entity.setData("statuses", statuses);
    }
  }

  updateEntityVisuals(entity, now) {
    const elements = this.getEntityElements(entity);
    const baseColor = entity.getData("baseColor");

    // 優先度の高い属性の視覚効果を適用
    let visualElement = null;
    let highestPriority = -1;

    Object.keys(elements).forEach(elemId => {
      const def = getElementDefinition(elemId);
      if (def && def.visualEffect) {
        // 属性の優先度（ダメージ属性を優先）
        const priority = def.properties?.damaging ? 10 : 5;
        if (priority > highestPriority) {
          highestPriority = priority;
          visualElement = def;
        }
      }
    });

    if (visualElement && visualElement.visualEffect) {
      const ve = visualElement.visualEffect;
      if (ve.pulseColors && ve.pulseInterval) {
        const pulse = Math.floor(now / ve.pulseInterval) % ve.pulseColors.length;
        this.setEntityColor(entity, ve.pulseColors[pulse]);
      } else if (ve.color !== undefined) {
        this.setEntityColor(entity, ve.color);
      }
    } else if (baseColor !== undefined && baseColor !== null) {
      this.setEntityColor(entity, baseColor);
    }
  }

  /**
   * エンティティの色を設定（図形/画像両対応）
   */
  setEntityColor(entity, color) {
    if (!entity) return;

    // 図形オブジェクト（Rectangle, Circle）の場合
    if (typeof entity.setFillStyle === 'function') {
      entity.setFillStyle(color);
    }
    // 画像オブジェクト（Image, Sprite）の場合
    else if (typeof entity.setTint === 'function') {
      entity.setTint(color);
    }
  }

  /**
   * エンティティの色をリセット
   */
  resetEntityColor(entity) {
    if (!entity) return;

    const baseColor = entity.getData?.('baseColor');

    if (typeof entity.setFillStyle === 'function') {
      if (baseColor !== undefined && baseColor !== null) {
        entity.setFillStyle(baseColor);
      }
    } else if (typeof entity.clearTint === 'function') {
      entity.clearTint();
    }
  }

  processTick(now) {
    this.activeEntities.forEach(entity => {
      if (!entity || !entity.active) return;

      const elements = this.getEntityElements(entity);

      // 各属性のtickダメージを処理
      Object.keys(elements).forEach(elemId => {
        const def = getElementDefinition(elemId);
        if (!def) return;

        // tickダメージ
        if (def.tickDamage && def.tickDamage > 0) {
          const intensity = elements[elemId].intensity || 1.0;
          const damage = def.tickDamage * intensity;
          this.applyDamageToEntity(entity, damage, { source: elemId });
        }
      });

      // ステータス効果のtickダメージ
      const statuses = entity.getData("statuses") || {};
      Object.keys(statuses).forEach(statusType => {
        const status = statuses[statusType];
        if (status.tickDamage && status.tickInterval) {
          // tickIntervalごとにダメージ
          const lastTick = status.lastTick || status.appliedAt;
          if (now - lastTick >= status.tickInterval) {
            this.applyDamageToEntity(entity, status.tickDamage, { source: statusType });
            status.lastTick = now;
            entity.setData("statuses", statuses);
          }
        }
      });
    });
  }

  processSpread(now) {
    const spreadingSources = [];

    // 延焼元を収集
    this.activeEntities.forEach(entity => {
      if (!entity || !entity.active) return;

      const elements = this.getEntityElements(entity);
      Object.keys(elements).forEach(elemId => {
        const def = getElementDefinition(elemId);
        if (def && def.properties?.spreading) {
          spreadingSources.push({
            entity,
            elementId: elemId,
            def,
            intensity: elements[elemId].intensity || 1.0
          });
        }
      });
    });

    // 延焼処理
    spreadingSources.forEach(source => {
      const { entity, elementId, def, intensity } = source;
      let spreadRadius = def.spreadRadius || 100;

      // 風の影響
      const spreadBonus = entity.getData(`${elementId}_spreadBonus`) || 1.0;
      spreadRadius *= spreadBonus;

      // 近くのエンティティに延焼
      const nearby = this.findNearbyEntities(entity, spreadRadius);
      nearby.forEach(target => {
        // 既に同じ属性を持っている場合は更新のみ
        const targetElements = this.getEntityElements(target);
        if (targetElements[elementId]) {
          // 残り時間が50%以上ある場合はスキップ
          const remaining = targetElements[elementId].endTime - now;
          if (remaining > def.defaultDuration * 0.5) return;
        }

        // 風の方向による延焼確率の調整
        const dx = target.x - entity.x;
        const dy = target.y - entity.y;
        const dist = Math.hypot(dx, dy);
        if (dist === 0) return;

        let spreadChance = 0.5;
        if (this.windDirX !== 0 || this.windDirY !== 0) {
          const windLen = Math.hypot(this.windDirX, this.windDirY);
          const nwx = this.windDirX / windLen;
          const nwy = this.windDirY / windLen;
          const dirX = dx / dist;
          const dirY = dy / dist;
          const dot = nwx * dirX + nwy * dirY;

          if (dot > 0.35) {
            spreadChance *= 1.8; // 風下
          } else if (dot < -0.35) {
            spreadChance *= 0.6; // 風上
          }
        }

        if (Math.random() < spreadChance) {
          this.applyElement(target, elementId, {
            duration: def.defaultDuration,
            intensity: intensity * 0.9,
            source: entity
          });
        }
      });
    });
  }

  // ============================================
  // 攻撃時の属性処理
  // ============================================

  /**
   * 攻撃属性を処理（CombatSystemから呼び出し）
   * @param {Object} attacker - 攻撃者エンティティ
   * @param {Object} target - ターゲットエンティティ
   * @param {Object} attackData - 攻撃データ
   */
  processAttack(attacker, target, attackData) {
    if (!attacker || !target || !target.active) return attackData;

    const attackerElements = attackData.elements || [];
    const targetElements = this.getEntityElements(target);
    const targetElementIds = Object.keys(targetElements);

    // ターゲットの素材属性（肉など）
    const targetMaterial = target.getData("material") || "flesh";

    let modifiedDamage = attackData.damage || 1;
    const statusEffects = [];
    const context = {
      baseDamage: attackData.damage || 1,
      direction: attackData.direction,
      isAttack: true,
      attacker,
      target
    };

    // 攻撃属性 × ターゲット素材の相互作用
    attackerElements.forEach(elemId => {
      const interactions = getInteractions(elemId, targetMaterial);

      interactions.forEach(interaction => {
        if (!this.enabledPhases.includes(interaction.phase)) return;
        if (interaction.trigger.type !== "attack") return;

        const reaction = interaction.reaction;

        // ダメージ倍率
        if (reaction.damageMultiplier) {
          modifiedDamage *= reaction.damageMultiplier;
        }

        // ステータス効果を収集
        if (reaction.statusEffect) {
          statusEffects.push(reaction.statusEffect);
        }

        // その他の効果を処理
        this.executeInteraction(target, interaction, context);
      });
    });

    // 攻撃属性 × ターゲットの持つ属性
    attackerElements.forEach(atkElem => {
      targetElementIds.forEach(tgtElem => {
        const interactions = getInteractions(atkElem, tgtElem);

        interactions.forEach(interaction => {
          if (!this.enabledPhases.includes(interaction.phase)) return;

          // 凍結×物理など特殊な相互作用
          if (interaction.trigger.requiresStatus) {
            if (!this.hasStatus(target, interaction.trigger.requiresStatus)) return;
          }

          const reaction = interaction.reaction;
          if (reaction.damageMultiplier) {
            modifiedDamage *= reaction.damageMultiplier;
          }

          this.executeInteraction(target, interaction, context);
        });
      });
    });

    // ステータス効果を適用
    statusEffects.forEach(effect => {
      this.applyStatus(target, effect.type, effect);
    });

    // 攻撃属性をターゲットに付与（火など）
    attackerElements.forEach(elemId => {
      const def = getElementDefinition(elemId);
      if (def && def.properties?.damaging) {
        this.applyElement(target, elemId, {
          duration: def.defaultDuration,
          intensity: attackData.intensity || 1.0
        });
      }
    });

    return {
      ...attackData,
      damage: modifiedDamage,
      statusEffects
    };
  }

  // ============================================
  // 火属性ヘルパーメソッド
  // ============================================

  /**
   * エンティティに火属性を付与
   */
  ignite(entity) {
    return this.applyElement(entity, "fire");
  }

  /**
   * エンティティが燃えているかチェック
   */
  isOnFire(entity) {
    return this.hasElement(entity, "fire");
  }

  // ============================================
  // デバッグ用
  // ============================================

  getDebugInfo(entity) {
    return {
      elements: this.getEntityElements(entity),
      statuses: entity.getData("statuses") || {},
      activeCount: this.activeEntities.size
    };
  }
}

window.ElementSystem = ElementSystem;
