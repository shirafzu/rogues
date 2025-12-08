// ItemActionController - BaseActionControllerを継承
// Effectシステムを使用してロジックを分離

class ItemActionController extends BaseActionController {
    constructor(character, config = {}) {
        super(character, {
            cooldown: 500,
            itemId: null,
            consumeAmount: 1,
            ...config,
        });
    }

    // canExecute()をオーバーライドしてインベントリチェックを追加
    canExecute() {
        // 基本チェック（スプライト有効性とクールダウン）
        if (!super.canExecute()) {
            console.log("[ItemActionController] canExecute: base check failed");
            return false;
        }

        // インベントリチェック
        const inventory = this.character.scene.inventory;
        if (!inventory) {
            console.log("[ItemActionController] canExecute: no inventory");
            return false;
        }

        if (this.config.itemId) {
            const amount = inventory.getResourceAmount(this.config.itemId);
            console.log(`[ItemActionController] canExecute: itemId=${this.config.itemId}, amount=${amount}, need=${this.config.consumeAmount}`);
            if (amount < this.config.consumeAmount) {
                console.log("[ItemActionController] canExecute: not enough items");
                return false;
            }
        } else {
            console.log("[ItemActionController] canExecute: no itemId in config");
        }

        return true;
    }

    requestUse(pointer) {
        console.log("[ItemActionController] requestUse called, config:", this.config);
        if (!this.canExecute()) return false;

        if (this.performAction(pointer)) {
            this.recordExecution();

            // アイテムを消費
            const inventory = this.character.scene.inventory;
            if (this.config.itemId && inventory) {
                inventory.removeResource(this.config.itemId, this.config.consumeAmount);
            }
            return true;
        }
        return false;
    }

    performAction(_pointer) {
        return false;
    }

    // update()とrecordExecution()はBaseActionControllerから継承
}

window.ItemActionController = ItemActionController;
