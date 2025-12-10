/**
 * ComboAction - Base class for combo/compound actions
 * 複合アクション - Multiple actions executed in sequence or pattern
 *
 * Features:
 * - Execute multiple actions in sequence
 * - Timing control between actions
 * - Can combine any base actions
 * - Inherits from BaseAction
 */

import { BaseAction } from '../core/BaseAction.js';

export class ComboAction extends BaseAction {
    constructor(config = {}) {
        super(config);

        // Combo configuration
        this.actionSequence = config.actionSequence || []; // Array of action definitions
        this.sequenceDelays = config.sequenceDelays || []; // Delays between actions (ms)
        this.allowCancel = config.allowCancel !== undefined ? config.allowCancel : false;
        this.cancelWindows = config.cancelWindows || []; // Windows when action can be cancelled

        // State
        this.currentActionIndex = 0;
        this.currentAction = null;
        this.waitingForNext = false;
        this.nextActionTime = 0;
        this.totalActionsCompleted = 0;
    }

    execute(character, context, game) {
        super.execute(character, context, game);

        this.currentActionIndex = 0;
        this.currentAction = null;
        this.waitingForNext = false;
        this.totalActionsCompleted = 0;

        // Start first action
        this.executeNextAction();

        console.log(`[ComboAction] Combo started - ${this.actionSequence.length} actions in sequence`);
    }

    update(deltaTime) {
        if (!this.isActive) return;

        // If waiting for next action
        if (this.waitingForNext) {
            const now = performance.now();
            if (now >= this.nextActionTime) {
                this.waitingForNext = false;
                this.executeNextAction();
            }
            return;
        }

        // Update current action
        if (this.currentAction) {
            this.currentAction.update(deltaTime);

            // Check if current action is complete
            if (this.currentAction.checkComplete()) {
                this.onActionComplete();
            }
        }
    }

    /**
     * Execute next action in sequence
     */
    executeNextAction() {
        // Check if sequence is complete
        if (this.currentActionIndex >= this.actionSequence.length) {
            console.log(`[ComboAction] Combo sequence completed`);
            this.complete();
            return;
        }

        // Get next action definition
        const actionDef = this.actionSequence[this.currentActionIndex];

        // Create action instance
        if (typeof actionDef === 'function') {
            // Factory function
            this.currentAction = actionDef(this.character, this.context, this.game);
        } else if (actionDef.execute) {
            // Already an instance
            this.currentAction = actionDef;
        } else {
            console.error(`[ComboAction] Invalid action definition at index ${this.currentActionIndex}`);
            this.complete();
            return;
        }

        // Execute action
        this.currentAction.execute(this.character, this.context, this.game);

        console.log(`[ComboAction] Executing action ${this.currentActionIndex + 1}/${this.actionSequence.length}`);
    }

    /**
     * Called when current action completes
     */
    onActionComplete() {
        this.totalActionsCompleted++;
        this.currentActionIndex++;

        // Clean up current action
        if (this.currentAction) {
            this.currentAction.complete();
            this.currentAction = null;
        }

        // Check if there are more actions
        if (this.currentActionIndex >= this.actionSequence.length) {
            this.complete();
            return;
        }

        // Get delay before next action
        const delay = this.sequenceDelays[this.currentActionIndex - 1] || 0;

        if (delay > 0) {
            // Wait before next action
            this.waitingForNext = true;
            this.nextActionTime = performance.now() + delay;
            console.log(`[ComboAction] Waiting ${delay}ms before next action`);
        } else {
            // Execute immediately
            this.executeNextAction();
        }
    }

    /**
     * Cancel combo (if allowed)
     */
    cancel() {
        if (!this.allowCancel) return false;

        // Check if in cancel window
        if (this.cancelWindows.length > 0) {
            const inWindow = this.cancelWindows[this.currentActionIndex] || false;
            if (!inWindow) return false;
        }

        console.log(`[ComboAction] Combo cancelled at action ${this.currentActionIndex + 1}`);
        this.complete();
        return true;
    }

    complete() {
        // Clean up current action
        if (this.currentAction) {
            this.currentAction.complete();
            this.currentAction = null;
        }

        super.complete();
    }

    checkComplete() {
        return !this.isActive;
    }

    /**
     * Get current progress (0 to 1)
     */
    getProgress() {
        if (this.actionSequence.length === 0) return 1;
        return this.totalActionsCompleted / this.actionSequence.length;
    }

    /**
     * Check if combo can be cancelled
     */
    canCancel() {
        if (!this.allowCancel) return false;
        if (this.cancelWindows.length > 0) {
            return this.cancelWindows[this.currentActionIndex] || false;
        }
        return true;
    }
}
