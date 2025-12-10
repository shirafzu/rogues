/**
 * BaseAction - Base class for all actions
 * Migrated from js/core/BaseActionController.js
 * Provides cooldown management, lifecycle control, and common action functionality
 */

import * as THREE from 'three';

/**
 * Base action class - all actions should inherit from this
 */
export class BaseAction extends EventTarget {
    constructor(config = {}) {
        super();

        this.config = {
            cooldown: 500,              // Cooldown time in ms
            blocksMovement: false,       // Does this action block movement?
            canExecuteWhileMoving: true, // Can execute while character is moving?
            ...config
        };

        // State
        this.owner = null;              // CharacterController (set by EquipmentManager)
        this.isActive = false;          // Is action currently executing?
        this.lastExecutionTime = 0;     // Last execution timestamp (ms)
        this.startTime = 0;             // Current execution start time (ms)

        // Action result
        this.hitEntities = new Set();   // Entities hit by this action (for multi-hit prevention)
    }

    /**
     * Check if this action can be executed
     * Override this method to add custom conditions
     */
    canExecute(context) {
        // Check if owner is valid
        if (!this.owner || !this.owner.isActive || this.owner.isDestroyed) {
            return false;
        }

        // Check cooldown
        const now = performance.now();
        if (now - this.lastExecutionTime < this.config.cooldown) {
            return false;
        }

        // Check if already active
        if (this.isActive) {
            return false;
        }

        // Check if can execute while moving
        if (!this.config.canExecuteWhileMoving && context.isMoving()) {
            return false;
        }

        return true;
    }

    /**
     * Execute the action
     * Supports both old (1-arg) and new (3-arg) calling conventions
     * @param {CharacterController|ActionContext} characterOrContext - Character (3-arg) or Context (1-arg)
     * @param {ActionContext} [context] - Action context (only for 3-arg)
     * @param {Game} [game] - Game instance (only for 3-arg)
     * @returns {boolean} - True if action started successfully
     */
    execute(characterOrContext, context, game) {
        // Support both calling conventions:
        // Old: execute(context)
        // New: execute(character, context, game)
        let actualContext;
        if (context === undefined) {
            // Old 1-arg pattern: execute(context)
            actualContext = characterOrContext;
            // owner should already be set
        } else {
            // New 3-arg pattern: execute(character, context, game)
            this.owner = characterOrContext;
            this.character = characterOrContext;
            this.context = context; // Store context for subclasses (e.g., ComboAction)
            this.game = game;
            actualContext = context;
        }

        if (!this.canExecute(actualContext)) {
            return false;
        }

        // Record execution time
        const now = performance.now();
        this.lastExecutionTime = now;
        this.startTime = now;
        this.isActive = true;

        // Clear hit entities
        this.hitEntities.clear();

        // Emit start event
        this.dispatchEvent(new CustomEvent('actionstart', {
            detail: { action: this, context: actualContext }
        }));

        // Call implementation-specific start logic
        const result = this.onExecute(actualContext);

        // If action failed to start, reset state
        if (!result) {
            this.isActive = false;
        }

        return result;
    }

    /**
     * Implementation-specific execution logic
     * Override this method in subclasses
     * @param {ActionContext} context - Action context
     * @returns {boolean} - True if action started successfully
     */
    onExecute(context) {
        // Override in subclass
        return true;
    }

    /**
     * Update the action (called each frame while active)
     * @param {number} deltaTime - Time since last frame (seconds)
     */
    update(deltaTime) {
        if (!this.isActive) return;

        // Call implementation-specific update logic
        this.onUpdate(deltaTime);

        // Check if action is complete
        if (this.checkComplete()) {
            this.complete();
        }
    }

    /**
     * Implementation-specific update logic
     * Override this method in subclasses
     * @param {number} deltaTime - Time since last frame (seconds)
     */
    onUpdate(deltaTime) {
        // Override in subclass
    }

    /**
     * Check if action is complete
     * Override this method in subclasses
     * @returns {boolean} - True if action is complete
     */
    checkComplete() {
        // Override in subclass
        return !this.isActive;
    }

    /**
     * Complete the action
     */
    complete() {
        if (!this.isActive) return;

        this.isActive = false;

        // Call implementation-specific cleanup
        this.onComplete();

        // Emit complete event
        this.dispatchEvent(new CustomEvent('actioncomplete', {
            detail: { action: this }
        }));
    }

    /**
     * Implementation-specific completion logic
     * Override this method in subclasses
     */
    onComplete() {
        // Override in subclass
    }

    /**
     * Cancel the action (forced stop)
     */
    cancel() {
        if (!this.isActive) return;

        this.isActive = false;

        // Call implementation-specific cancel logic
        this.onCancel();

        // Emit cancel event
        this.dispatchEvent(new CustomEvent('actioncancel', {
            detail: { action: this }
        }));
    }

    /**
     * Implementation-specific cancel logic
     * Override this method in subclasses
     */
    onCancel() {
        // Override in subclass
    }

    /**
     * Check if this action blocks movement
     * @returns {boolean}
     */
    blocksMovement() {
        return this.isActive && this.config.blocksMovement;
    }

    /**
     * Get remaining cooldown time (ms)
     * @returns {number}
     */
    getRemainingCooldown() {
        const now = performance.now();
        const elapsed = now - this.lastExecutionTime;
        const remaining = this.config.cooldown - elapsed;
        return Math.max(0, remaining);
    }

    /**
     * Check if cooldown is ready
     * @returns {boolean}
     */
    isCooldownReady() {
        return this.getRemainingCooldown() === 0;
    }

    /**
     * Get action duration (ms)
     * @returns {number}
     */
    getDuration() {
        if (!this.isActive) return 0;
        return performance.now() - this.startTime;
    }

    /**
     * Check if entity has been hit by this action
     * @param {Entity} entity
     * @returns {boolean}
     */
    hasHitEntity(entity) {
        return this.hitEntities.has(entity);
    }

    /**
     * Record entity hit
     * @param {Entity} entity
     */
    recordHit(entity) {
        this.hitEntities.add(entity);
    }

    /**
     * Get debug information
     * @returns {object}
     */
    getDebugInfo() {
        return {
            type: this.constructor.name,
            isActive: this.isActive,
            cooldownReady: this.isCooldownReady(),
            remainingCooldown: this.getRemainingCooldown(),
            duration: this.getDuration(),
            hitCount: this.hitEntities.size
        };
    }

    /**
     * Cleanup (called when action is removed)
     */
    destroy() {
        this.cancel();
        this.hitEntities.clear();
        this.owner = null;
    }
}
