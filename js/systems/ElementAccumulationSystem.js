/**
 * ElementAccumulationSystem.js
 * 属性蓄積システム
 *
 * 属性を即座に適用するのではなく、蓄積値が閾値に達してから効果が発動する
 */

class ElementAccumulationSystem {
  constructor(scene, options = {}) {
    this.scene = scene;
    this.elementSystem = options.elementSystem || null;

    // エンティティごとの蓄積データ
    // Map<entity, Map<elementId, AccumulationState>>
    this.accumulationData = new Map();

    // 設定
    this.config = {
      updateInterval: options.updateInterval || 100, // 減衰更新間隔(ms)
      visualFeedback: options.visualFeedback !== false,
      ...options
    };

    this.lastUpdateTime = 0;
  }

  /**
   * ElementSystemを設定（循環参照解決用）
   */
  setElementSystem(elementSystem) {
    this.elementSystem = elementSystem;
  }

  /**
   * エンティティの蓄積状態を取得
   * @param {*} entity - 対象エンティティ
   * @param {string} elementId - 属性ID
   * @returns {Object|null} - 蓄積状態 { current, lastUpdate }
   */
  getAccumulation(entity, elementId) {
    const entityData = this.accumulationData.get(entity);
    if (!entityData) return null;
    return entityData.get(elementId) || null;
  }

  /**
   * エンティティの全蓄積状態を取得
   * @param {*} entity - 対象エンティティ
   * @returns {Object} - { elementId: { current, lastUpdate } }
   */
  getAllAccumulations(entity) {
    const entityData = this.accumulationData.get(entity);
    if (!entityData) return {};

    const result = {};
    for (const [elementId, state] of entityData) {
      result[elementId] = { ...state };
    }
    return result;
  }

  /**
   * 蓄積を追加（攻撃時に呼ばれる）
   * @param {*} entity - 対象エンティティ
   * @param {string} elementId - 属性ID
   * @param {number} amount - 蓄積量（0-1の範囲で正規化）
   * @param {Object} options - オプション
   * @returns {Object} - { triggered: boolean, currentValue: number }
   */
  addAccumulation(entity, elementId, amount, options = {}) {
    if (!entity || !entity.active) {
      return { triggered: false, currentValue: 0 };
    }

    // 蓄積対象でない属性は即座に適用
    if (!isAccumulationElement(elementId)) {
      if (this.elementSystem) {
        this.elementSystem.applyElement(entity, elementId, options);
      }
      return { triggered: true, currentValue: 1 };
    }

    // 素材を取得
    const material = this.getEntityMaterial(entity);
    if (!material) {
      // ghostなど特殊なエンティティ
      return { triggered: false, currentValue: 0 };
    }

    // 基本閾値を取得
    const baseThreshold = getMaterialThreshold(material, elementId);
    if (baseThreshold === 0) {
      // 免疫
      return { triggered: false, currentValue: 0 };
    }

    // 付与されている属性を取得して複合耐性を計算
    const appliedElements = this.getAppliedElementIntensities(entity);
    const effectiveThreshold = calculateEffectiveThreshold(material, elementId, appliedElements);

    if (effectiveThreshold === 0) {
      // 複合耐性により免疫
      return { triggered: false, currentValue: 0 };
    }

    // サイズ調整
    const size = this.getEntitySize(entity);
    const sizeAdjustment = getSizeAdjustmentFactor(size);

    // 蓄積データを取得または作成
    let entityData = this.accumulationData.get(entity);
    if (!entityData) {
      entityData = new Map();
      this.accumulationData.set(entity, entityData);
    }

    let state = entityData.get(elementId);
    const now = this.scene.time.now;

    if (!state) {
      state = {
        current: 0,
        lastUpdate: now
      };
      entityData.set(elementId, state);
    }

    // 減衰を適用
    this.applyDecay(entity, elementId, state, now);

    // 対立属性の打ち消し
    const opposing = getOpposingElements(elementId);
    for (const oppId of opposing) {
      const oppState = entityData.get(oppId);
      if (oppState && oppState.current > 0) {
        // 打ち消し
        const reduction = Math.min(amount, oppState.current);
        oppState.current -= reduction;
        amount -= reduction;
        if (amount <= 0) {
          return { triggered: false, currentValue: state.current };
        }
      }
    }

    // 蓄積を追加（サイズ調整適用）
    const adjustedAmount = amount / sizeAdjustment;
    state.current += adjustedAmount;
    state.lastUpdate = now;

    // 閾値チェック
    if (state.current >= effectiveThreshold) {
      // 発動！
      state.current = 0; // リセット
      this.triggerElement(entity, elementId, options);
      return { triggered: true, currentValue: 0 };
    }

    // 視覚フィードバック
    if (this.config.visualFeedback) {
      this.updateVisualFeedback(entity, elementId, state.current / effectiveThreshold);
    }

    return { triggered: false, currentValue: state.current };
  }

  /**
   * 属性効果を発動
   */
  triggerElement(entity, elementId, options = {}) {
    console.log(`[Accumulation] Triggered ${elementId} on entity`);

    if (this.elementSystem) {
      // 実際の属性効果を適用
      this.elementSystem.applyElement(entity, elementId, {
        ...options,
        fromAccumulation: true
      });
    }

    // 発動エフェクト
    this.showTriggerEffect(entity, elementId);
  }

  /**
   * 減衰を適用
   */
  applyDecay(entity, elementId, state, now) {
    const elapsed = (now - state.lastUpdate) / 1000; // 秒に変換
    if (elapsed <= 0) return;

    const material = this.getEntityMaterial(entity);
    const decayRate = getMaterialDecayRate(material, elementId);

    state.current = Math.max(0, state.current - decayRate * elapsed);
    state.lastUpdate = now;
  }

  /**
   * 定期更新（減衰処理）
   */
  update(delta) {
    const now = this.scene.time.now;

    // 更新間隔チェック
    if (now - this.lastUpdateTime < this.config.updateInterval) {
      return;
    }
    this.lastUpdateTime = now;

    // 全エンティティの減衰を処理
    for (const [entity, entityData] of this.accumulationData) {
      if (!entity || !entity.active) {
        this.accumulationData.delete(entity);
        continue;
      }

      for (const [elementId, state] of entityData) {
        this.applyDecay(entity, elementId, state, now);

        // 0になったら削除
        if (state.current <= 0) {
          entityData.delete(elementId);
          this.clearVisualFeedback(entity, elementId);
        }
      }

      // 空になったら削除
      if (entityData.size === 0) {
        this.accumulationData.delete(entity);
      }
    }
  }

  /**
   * エンティティの素材を取得
   */
  getEntityMaterial(entity) {
    // spriteのデータから取得
    const material = entity.getData?.("material");
    if (material) return material;

    // コントローラーから種族を取得
    const controller = entity.getData?.("controller");
    if (controller?.race) {
      return getMaterialForRace(controller.race);
    }

    // kindからデフォルト素材を推測
    const kind = entity.getData?.("kind");
    if (kind === "player" || kind === "enemy") {
      return "flesh";
    }

    // ObjectDefinitionsから素材を取得
    const objectType = entity.getData?.("objectType");
    if (objectType && window.objectDefinitions) {
      const def = window.objectDefinitions.getDefinition(objectType);
      if (def?.material) return def.material;
    }

    return "flesh"; // デフォルト
  }

  /**
   * エンティティのサイズを取得
   */
  getEntitySize(entity) {
    // 円形の場合は半径
    if (entity.radius) return entity.radius;

    // 矩形の場合は幅と高さの平均
    if (entity.width && entity.height) {
      return (entity.width + entity.height) / 4;
    }

    // body bounds から取得
    if (entity.body?.bounds) {
      const bounds = entity.body.bounds;
      const width = bounds.max.x - bounds.min.x;
      const height = bounds.max.y - bounds.min.y;
      return (width + height) / 4;
    }

    return 30; // デフォルト
  }

  /**
   * 付与されている属性の強度を取得
   */
  getAppliedElementIntensities(entity) {
    const elements = entity.getData?.("elements") || {};
    const result = {};

    for (const [elementId, data] of Object.entries(elements)) {
      // intensity を正規化（0-1）
      result[elementId] = Math.min(1, data.intensity || 1);
    }

    // 蓄積中の属性も考慮（50%以上で影響）
    const entityData = this.accumulationData.get(entity);
    if (entityData) {
      const material = this.getEntityMaterial(entity);
      for (const [elementId, state] of entityData) {
        const threshold = getMaterialThreshold(material, elementId);
        if (threshold > 0 && state.current / threshold >= 0.5) {
          // 蓄積が50%以上なら影響を与える
          const intensity = state.current / threshold;
          result[elementId] = Math.max(result[elementId] || 0, intensity * 0.5);
        }
      }
    }

    return result;
  }

  /**
   * 視覚フィードバック更新
   */
  updateVisualFeedback(entity, elementId, progress) {
    if (!entity || !entity.active) return;

    // 蓄積率に応じて色を変化
    const elementDef = window.getElementDefinition?.(elementId);
    if (!elementDef?.visualEffect?.color) return;

    const elementColor = elementDef.visualEffect.color;
    const baseColor = entity.getData?.("baseColor") || 0xffffff;

    // 蓄積率に応じてブレンド
    const blendedColor = this.blendColors(baseColor, elementColor, progress * 0.5);

    // 色を適用
    if (typeof entity.setFillStyle === "function") {
      entity.setFillStyle(blendedColor);
    } else if (typeof entity.setTint === "function") {
      entity.setTint(blendedColor);
    }
  }

  /**
   * 視覚フィードバックをクリア
   */
  clearVisualFeedback(entity, elementId) {
    if (!entity || !entity.active) return;

    const baseColor = entity.getData?.("baseColor");
    if (!baseColor) return;

    if (typeof entity.setFillStyle === "function") {
      entity.setFillStyle(baseColor);
    } else if (typeof entity.clearTint === "function") {
      entity.clearTint();
    }
  }

  /**
   * 発動エフェクト表示
   */
  showTriggerEffect(entity, elementId) {
    if (!entity || !entity.active) return;

    const elementDef = window.getElementDefinition?.(elementId);
    const color = elementDef?.visualEffect?.color || 0xffffff;

    // フラッシュエフェクト
    const flash = this.scene.add.circle(entity.x, entity.y, 40, color, 0.8);
    flash.setDepth(entity.depth + 1);

    this.scene.tweens.add({
      targets: flash,
      scale: 2,
      alpha: 0,
      duration: 300,
      onComplete: () => flash.destroy()
    });
  }

  /**
   * 色のブレンド
   */
  blendColors(color1, color2, ratio) {
    const r1 = (color1 >> 16) & 0xff;
    const g1 = (color1 >> 8) & 0xff;
    const b1 = color1 & 0xff;

    const r2 = (color2 >> 16) & 0xff;
    const g2 = (color2 >> 8) & 0xff;
    const b2 = color2 & 0xff;

    const r = Math.round(r1 + (r2 - r1) * ratio);
    const g = Math.round(g1 + (g2 - g1) * ratio);
    const b = Math.round(b1 + (b2 - b1) * ratio);

    return (r << 16) | (g << 8) | b;
  }

  /**
   * エンティティの蓄積データをクリア
   */
  clearEntity(entity) {
    this.accumulationData.delete(entity);
  }

  /**
   * システム全体をクリア
   */
  clear() {
    this.accumulationData.clear();
  }
}

window.ElementAccumulationSystem = ElementAccumulationSystem;
