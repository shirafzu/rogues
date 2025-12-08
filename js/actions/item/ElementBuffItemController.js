// ElementBuffItemController - 属性バフアイテム用コントローラー
// 使用すると攻撃に属性を付与する（デバッグ用）

class ElementBuffItemController extends ItemActionController {
    constructor(character, config = {}) {
        super(character, {
            cooldown: 500,
            elementId: null,      // 付与する属性ID (fire, water, electric, etc.)
            duration: 30000,      // バフ持続時間 (30秒)
            ...config,
        });
    }

    performAction(_pointer) {
        console.log("[ElementBuffItemController] performAction called, config:", this.config);
        const elementId = this.config.elementId;
        if (!elementId) {
            console.warn("ElementBuffItemController: No elementId specified");
            return false;
        }

        // プレイヤーの攻撃属性を設定
        const scene = this.character.scene;
        if (!scene) return false;

        // 既存のバフをクリア（タイマーがあれば）
        if (scene.attackElementBuffTimer) {
            scene.attackElementBuffTimer.destroy();
            scene.attackElementBuffTimer = null;
        }

        // 攻撃属性を設定
        scene.attackElementBuff = {
            elementId: elementId,
            endTime: scene.time.now + this.config.duration,
        };

        // 持続時間後に自動解除
        scene.attackElementBuffTimer = scene.time.delayedCall(this.config.duration, () => {
            if (scene.attackElementBuff?.elementId === elementId) {
                scene.attackElementBuff = null;
                console.log(`[ElementBuff] ${elementId} buff expired`);
            }
        });

        // 視覚フィードバック
        this.showBuffEffect(elementId);

        console.log(`[ElementBuff] Applied ${elementId} to attacks for ${this.config.duration / 1000}s`);
        return true;
    }

    showBuffEffect(elementId) {
        const def = window.getElementDefinition?.(elementId);
        if (!def) return;

        const sprite = this.character.sprite;
        if (!sprite || !sprite.active) return;

        // エフェクト色
        const color = def.visualEffect?.color || 0xffffff;

        // 一時的なフラッシュ効果（shape / image両対応）
        const originalColor = sprite.getData("baseColor") || 0x4caf50;

        if (typeof sprite.setFillStyle === "function") {
            // Shape (Rectangle, Circle等)
            sprite.setFillStyle(color);
            this.character.scene.time.delayedCall(200, () => {
                if (sprite && sprite.active) {
                    sprite.setFillStyle(originalColor);
                }
            });
        } else if (typeof sprite.setTint === "function") {
            // Image / Sprite
            sprite.setTint(color);
            this.character.scene.time.delayedCall(200, () => {
                if (sprite && sprite.active) {
                    sprite.clearTint();
                }
            });
        }

        // UI通知（UIManagerがあれば）
        if (this.character.scene.uiManager?.showNotification) {
            this.character.scene.uiManager.showNotification(`${def.name}属性を攻撃に付与`);
        }
    }
}

window.ElementBuffItemController = ElementBuffItemController;
