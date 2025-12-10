/**
 * EquipmentManager - Manages equipped weapons and action execution
 * Maps gestures to actions based on current equipment
 * Integrates with ComboSequencer for combo tracking
 */

import { getWeaponDefinition, getActionForGesture } from './WeaponData.js';
import { ComboSequencer } from './ComboSequencer.js';
import { ActionContext } from '../actions/core/ActionContext.js';

export class EquipmentManager {
    constructor(character, game) {
        this.character = character;
        this.game = game;

        // Weapon rotation system (NEW)
        this.equippedWeapons = []; // Array of weapon IDs
        this.weaponDefinitions = new Map(); // Map<weaponId, definition>
        this.rotationIndices = new Map(); // Map<gestureType, number>
        this.lastRotationTime = new Map(); // Map<gestureType, timestamp>
        this.rotationResetMs = 1200; // Rotation reset timeout (same as 2D system)
        this.rotationCooldownMs = 100; // Optional global rotation cooldown

        // Action management
        this.activeActions = new Set(); // Currently executing actions
        this.actionCooldowns = new Map(); // actionKey -> endTime

        // Combo system
        this.comboSequencer = new ComboSequencer({
            comboWindow: 1200,
            maxHistorySize: 10
        });

        // Setup combo events
        this.setupComboEvents();

        // Statistics
        this.stats = {
            actionsExecuted: 0,
            maxCombo: 0,
            totalDamage: 0,
            // Rotation statistics (NEW)
            totalRotations: 0,
            rotationsByGesture: new Map(),
            weaponUsageCounts: new Map(),
            mostUsedWeapon: null
        };
    }

    /**
     * Backward compatibility getter for currentWeapon
     * Returns the first weapon in the equipped weapons array
     */
    get currentWeapon() {
        return this.equippedWeapons[0] || null;
    }

    /**
     * Backward compatibility getter for weaponDefinition
     * Returns the definition of the first weapon
     */
    get weaponDefinition() {
        const weaponId = this.currentWeapon;
        return weaponId ? this.weaponDefinitions.get(weaponId) : null;
    }

    /**
     * Setup combo event listeners
     */
    setupComboEvents() {
        this.comboSequencer.on('comboProgress', (data) => {
            console.log(`[EquipmentManager] Combo: ${data.count}x`);
            if (data.count > this.stats.maxCombo) {
                this.stats.maxCombo = data.count;
            }
        });

        this.comboSequencer.on('comboMatched', (data) => {
            console.log(`[EquipmentManager] Combo sequence matched: ${data.sequence.name}`);
        });

        this.comboSequencer.on('comboReset', (data) => {
            console.log(`[EquipmentManager] Combo reset - final count: ${data.finalCount}`);
        });
    }

    /**
     * Equip multiple weapons for rotation
     * @param {string|string[]} weaponIds - Single weapon ID or array of weapon IDs
     * @param {Object} options - Options for equipment
     * @param {boolean} options.resetRotation - Reset rotation indices (default: true)
     * @param {boolean} options.clearCooldowns - Clear all cooldowns (default: false)
     * @returns {boolean} Success or failure
     */
    equipWeapons(weaponIds, options = {}) {
        const {
            resetRotation = true,
            clearCooldowns = false
        } = options;

        // Convert single weapon to array
        const weaponArray = Array.isArray(weaponIds) ? weaponIds : [weaponIds];

        // Validate all weapon IDs
        const validWeapons = [];
        for (const weaponId of weaponArray) {
            const weaponDef = getWeaponDefinition(weaponId);
            if (!weaponDef) {
                console.error(`[EquipmentManager] Unknown weapon: ${weaponId}`);
                continue;
            }
            validWeapons.push(weaponId);
            this.weaponDefinitions.set(weaponId, weaponDef);
        }

        if (validWeapons.length === 0) {
            console.error('[EquipmentManager] No valid weapons to equip');
            return false;
        }

        // Update equipped weapons
        this.equippedWeapons = validWeapons;

        // Reset rotation indices if requested
        if (resetRotation) {
            this.rotationIndices.clear();
            this.lastRotationTime.clear();
        }

        // Clear cooldowns if requested
        if (clearCooldowns) {
            this.actionCooldowns.clear();
        }

        const weaponNames = validWeapons.map(id => this.weaponDefinitions.get(id).name).join(', ');
        console.log(`[EquipmentManager] Equipped weapons: ${weaponNames} (${validWeapons.length} total)`);

        return true;
    }

    /**
     * Equip a weapon (backward compatibility wrapper)
     * @param {string} weaponId - Weapon ID from WeaponData
     */
    equipWeapon(weaponId) {
        return this.equipWeapons([weaponId]);
    }

    /**
     * Get current weapon for a specific gesture type (rotation logic)
     * @param {string} gestureType - Gesture type from GestureTypes
     * @returns {string|null} Current weapon ID or null
     * @private
     */
    _getCurrentWeaponForGesture(gestureType) {
        if (!this.equippedWeapons || this.equippedWeapons.length === 0) {
            return null;
        }

        // Get rotation index for this gesture (default to 0)
        const index = this.rotationIndices.get(gestureType) || 0;

        // Get weapon at rotated position (with modulo for wraparound)
        const weaponId = this.equippedWeapons[index % this.equippedWeapons.length];

        return weaponId;
    }

    /**
     * Advance rotation index for a specific gesture type
     * @param {string} gestureType - Gesture type from GestureTypes
     * @private
     */
    _advanceRotation(gestureType) {
        const now = performance.now();

        // Get current index (default to 0)
        const currentIndex = this.rotationIndices.get(gestureType) || 0;

        // Advance to next weapon
        const nextIndex = (currentIndex + 1) % Math.max(1, this.equippedWeapons.length);

        // Store new index and timestamp
        this.rotationIndices.set(gestureType, nextIndex);
        this.lastRotationTime.set(gestureType, now);

        console.log(
            `[EquipmentManager] Rotated ${gestureType}: ` +
            `${currentIndex} -> ${nextIndex} ` +
            `(${this.equippedWeapons[nextIndex]})`
        );
    }

    /**
     * Check if rotation timeout expired and reset if needed
     * @param {string} gestureType - Gesture type from GestureTypes
     * @private
     */
    _maybeResetRotation(gestureType) {
        const now = performance.now();
        const lastTime = this.lastRotationTime.get(gestureType) || 0;

        if (lastTime > 0 && now - lastTime > this.rotationResetMs) {
            console.log(
                `[EquipmentManager] Rotation timeout for ${gestureType}, resetting to 0`
            );
            this.rotationIndices.set(gestureType, 0);
            this.lastRotationTime.set(gestureType, 0);
        }
    }

    /**
     * Manually reset rotation for one or all gesture types
     * @param {string|null} gestureType - Gesture type to reset, or null for all
     */
    resetRotation(gestureType = null) {
        if (gestureType) {
            // Reset specific gesture
            this.rotationIndices.set(gestureType, 0);
            this.lastRotationTime.set(gestureType, 0);
            console.log(`[EquipmentManager] Reset rotation for ${gestureType}`);
        } else {
            // Reset all gestures
            this.rotationIndices.clear();
            this.lastRotationTime.clear();
            console.log('[EquipmentManager] Reset all rotations');
        }
    }

    /**
     * Execute action for a gesture (WITH ROTATION)
     * @param {string} gestureType - Gesture type from GestureTypes
     * @param {Object} gestureData - Gesture data from GestureDetector
     * @returns {BaseAction|null} Created action or null if failed
     */
    executeActionForGesture(gestureType, gestureData) {
        // 1. Check if any weapons equipped
        if (!this.equippedWeapons || this.equippedWeapons.length === 0) {
            console.warn('[EquipmentManager] No weapons equipped');
            return null;
        }

        // 2. Check rotation timeout (maybe reset this gesture's rotation)
        this._maybeResetRotation(gestureType);

        // 3. Get current weapon via rotation index
        const currentWeapon = this._getCurrentWeaponForGesture(gestureType);
        if (!currentWeapon) {
            console.warn('[EquipmentManager] No weapon available for gesture');
            return null;
        }

        // 4. Get action configuration
        const actionConfig = getActionForGesture(currentWeapon, gestureType);
        if (!actionConfig) {
            console.warn(`[EquipmentManager] No action mapped: ${currentWeapon} + ${gestureType}`);
            // Auto-advance rotation even on unmapped gesture (user intent to rotate)
            this._advanceRotation(gestureType);
            return null;
        }

        const { actionClass, config, cooldown } = actionConfig;

        // 5. Check cooldowns
        const weaponCooldownKey = `${currentWeapon}_${gestureType}`;
        const rotationCooldownKey = `rotation_${gestureType}`;

        if (this.isOnCooldown(weaponCooldownKey)) {
            const remaining = this.getCooldownRemaining(weaponCooldownKey);
            console.log(`[EquipmentManager] Weapon cooldown: ${remaining}ms remaining`);
            return null;
        }

        if (this.rotationCooldownMs > 0 && this.isOnCooldown(rotationCooldownKey)) {
            const remaining = this.getCooldownRemaining(rotationCooldownKey);
            console.log(`[EquipmentManager] Rotation cooldown: ${remaining}ms remaining`);
            return null;
        }

        // 6. Create action context
        const context = new ActionContext({
            gesture: gestureData,
            owner: this.character
        });

        // 7. Create action instance
        let action;
        try {
            action = new actionClass(config);
        } catch (error) {
            console.error(`[EquipmentManager] Failed to create action:`, error);
            return null;
        }

        // 8. Execute action
        action.execute(this.character, context, this.game);

        // 9. Track active action
        this.activeActions.add(action);

        // 10. Set cooldowns
        if (cooldown > 0) {
            this.setCooldown(weaponCooldownKey, cooldown);
        }
        if (this.rotationCooldownMs > 0) {
            this.setCooldown(rotationCooldownKey, this.rotationCooldownMs);
        }

        // 11. Advance rotation
        this._advanceRotation(gestureType);

        // 12. Record in combo sequencer
        this.comboSequencer.recordAction(gestureType, actionClass);

        // 13. Update stats
        this.stats.actionsExecuted++;

        // Update rotation statistics
        this.stats.totalRotations++;
        const gestureRotations = this.stats.rotationsByGesture.get(gestureType) || 0;
        this.stats.rotationsByGesture.set(gestureType, gestureRotations + 1);

        const weaponCount = this.stats.weaponUsageCounts.get(currentWeapon) || 0;
        this.stats.weaponUsageCounts.set(currentWeapon, weaponCount + 1);

        // Update most used weapon
        let maxCount = 0;
        let mostUsed = null;
        for (const [weaponId, count] of this.stats.weaponUsageCounts.entries()) {
            if (count > maxCount) {
                maxCount = count;
                mostUsed = weaponId;
            }
        }
        this.stats.mostUsedWeapon = mostUsed;

        const rotationIndex = this.rotationIndices.get(gestureType) || 0;
        console.log(
            `[EquipmentManager] Executed ${actionClass.name} ` +
            `(${currentWeapon}) for ${gestureType} ` +
            `[rotation: ${rotationIndex}/${this.equippedWeapons.length}]`
        );

        return action;
    }

    /**
     * Update all active actions and cooldowns
     */
    update(deltaTime) {
        // Update combo sequencer
        this.comboSequencer.update(deltaTime);

        // Update active actions
        for (const action of this.activeActions) {
            action.update(deltaTime);

            // Remove completed actions
            if (action.checkComplete()) {
                this.activeActions.delete(action);
            }
        }

        // Clean up expired cooldowns
        const now = performance.now();
        for (const [key, endTime] of this.actionCooldowns.entries()) {
            if (now >= endTime) {
                this.actionCooldowns.delete(key);
            }
        }
    }

    /**
     * Check if action is on cooldown
     */
    isOnCooldown(cooldownKey) {
        const endTime = this.actionCooldowns.get(cooldownKey);
        if (!endTime) return false;

        const now = performance.now();
        return now < endTime;
    }

    /**
     * Get remaining cooldown time (ms)
     */
    getCooldownRemaining(cooldownKey) {
        const endTime = this.actionCooldowns.get(cooldownKey);
        if (!endTime) return 0;

        const now = performance.now();
        return Math.max(0, endTime - now);
    }

    /**
     * Set cooldown for action
     */
    setCooldown(cooldownKey, duration) {
        const now = performance.now();
        this.actionCooldowns.set(cooldownKey, now + duration);
    }

    /**
     * Clear all cooldowns (for debugging or special abilities)
     */
    clearCooldowns() {
        this.actionCooldowns.clear();
    }

    /**
     * Cancel all active actions
     */
    cancelAllActions() {
        for (const action of this.activeActions) {
            action.complete();
        }
        this.activeActions.clear();
    }

    /**
     * Check if character is currently performing any action
     */
    isPerformingAction() {
        return this.activeActions.size > 0;
    }

    /**
     * Get current weapon info
     */
    getCurrentWeapon() {
        return {
            id: this.currentWeapon,
            definition: this.weaponDefinition
        };
    }

    /**
     * Get combo info
     */
    getComboInfo() {
        return {
            count: this.comboSequencer.getComboCount(),
            isActive: this.comboSequencer.isComboActive(),
            timeRemaining: this.comboSequencer.getComboTimeRemaining(),
            multiplier: this.comboSequencer.getComboMultiplier()
        };
    }

    /**
     * Get cooldown info for UI display
     */
    getCooldownInfo(gestureType) {
        if (!this.currentWeapon) return null;

        const cooldownKey = `${this.currentWeapon}_${gestureType}`;
        const actionConfig = getActionForGesture(this.currentWeapon, gestureType);

        if (!actionConfig) return null;

        return {
            gestureType,
            maxCooldown: actionConfig.cooldown,
            remaining: this.getCooldownRemaining(cooldownKey),
            isReady: !this.isOnCooldown(cooldownKey)
        };
    }

    /**
     * Get all cooldown info for current weapon
     */
    getAllCooldownInfo() {
        if (!this.weaponDefinition) return {};

        const info = {};
        for (const gestureType in this.weaponDefinition.gestureMappings) {
            info[gestureType] = this.getCooldownInfo(gestureType);
        }
        return info;
    }

    /**
     * Set rotation order (reorder equipped weapons without re-equipping)
     * @param {string[]} weaponIds - New order of weapon IDs
     * @returns {boolean} Success or failure
     */
    setRotationOrder(weaponIds) {
        // Validate all weapons are currently equipped
        const currentSet = new Set(this.equippedWeapons);
        for (const weaponId of weaponIds) {
            if (!currentSet.has(weaponId)) {
                console.error(
                    `[EquipmentManager] Cannot reorder: ${weaponId} not equipped`
                );
                return false;
            }
        }

        // Update order
        this.equippedWeapons = [...weaponIds];

        // Clamp rotation indices to new array size
        for (const [gestureType, index] of this.rotationIndices.entries()) {
            if (index >= this.equippedWeapons.length) {
                this.rotationIndices.set(gestureType, 0);
            }
        }

        console.log(
            `[EquipmentManager] Reordered weapons: ${weaponIds.join(', ')}`
        );

        return true;
    }

    /**
     * Get rotation info for a specific gesture type or all gestures
     * @param {string|null} gestureType - Gesture type or null for all
     * @returns {Object} Rotation state information
     */
    getRotationInfo(gestureType = null) {
        if (gestureType) {
            // Get info for specific gesture
            const index = this.rotationIndices.get(gestureType) || 0;
            const weaponId = this._getCurrentWeaponForGesture(gestureType);
            const weaponDef = this.weaponDefinitions.get(weaponId);
            const lastTime = this.lastRotationTime.get(gestureType) || 0;
            const now = performance.now();
            const timeSinceRotation = lastTime > 0 ? now - lastTime : 0;
            const timeUntilReset = Math.max(0, this.rotationResetMs - timeSinceRotation);

            return {
                gestureType,
                currentIndex: index,
                totalWeapons: this.equippedWeapons.length,
                currentWeaponId: weaponId,
                currentWeaponName: weaponDef?.name || weaponId,
                nextWeaponId: this.equippedWeapons[(index + 1) % this.equippedWeapons.length],
                timeUntilReset,
                isActive: timeUntilReset > 0
            };
        } else {
            // Get info for all gestures (using GestureType from imports)
            // For now, return empty object - full implementation would need GestureType import
            const info = {};
            for (const [gt, idx] of this.rotationIndices.entries()) {
                info[gt] = this.getRotationInfo(gt);
            }
            return info;
        }
    }

    /**
     * Get all equipped weapons with their definitions
     * @returns {Array<Object>} Array of weapon info objects
     */
    getAllEquippedWeapons() {
        return this.equippedWeapons.map(weaponId => ({
            id: weaponId,
            definition: this.weaponDefinitions.get(weaponId),
            name: this.weaponDefinitions.get(weaponId)?.name || weaponId
        }));
    }

    /**
     * Set rotation configuration
     * @param {Object} config - Configuration object
     * @param {number} config.resetMs - Rotation reset timeout in ms
     * @param {number} config.rotationCooldownMs - Rotation cooldown in ms
     */
    setRotationConfig(config = {}) {
        if (config.resetMs !== undefined) {
            this.rotationResetMs = config.resetMs;
        }
        if (config.rotationCooldownMs !== undefined) {
            this.rotationCooldownMs = config.rotationCooldownMs;
        }

        console.log(
            `[EquipmentManager] Rotation config: ` +
            `resetMs=${this.rotationResetMs}, ` +
            `cooldownMs=${this.rotationCooldownMs}`
        );
    }

    /**
     * Get statistics
     */
    getStats() {
        return {
            ...this.stats,
            activeActions: this.activeActions.size,
            currentCombo: this.comboSequencer.getComboCount()
        };
    }

    /**
     * Reset statistics
     */
    resetStats() {
        this.stats = {
            actionsExecuted: 0,
            maxCombo: 0,
            totalDamage: 0
        };
    }

    /**
     * Dispose
     */
    dispose() {
        this.cancelAllActions();
        this.comboSequencer.dispose();
        this.actionCooldowns.clear();
        // Clean up rotation system (NEW)
        this.equippedWeapons = [];
        this.weaponDefinitions.clear();
        this.rotationIndices.clear();
        this.lastRotationTime.clear();
        this.stats.rotationsByGesture.clear();
        this.stats.weaponUsageCounts.clear();
    }
}
