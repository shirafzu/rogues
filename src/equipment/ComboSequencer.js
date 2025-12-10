/**
 * ComboSequencer - Manages combo chains and sequences
 * Tracks action history and determines combo progression
 */

export class ComboSequencer {
    constructor(config = {}) {
        // Configuration
        this.comboWindow = config.comboWindow || 1200; // Time window for combo (ms)
        this.maxHistorySize = config.maxHistorySize || 10; // Max action history

        // State
        this.actionHistory = []; // Array of {gestureType, timestamp, actionClass}
        this.currentComboCount = 0;
        this.lastActionTime = 0;
        this.comboActive = false;

        // Combo definitions (can be extended)
        this.comboSequences = config.comboSequences || [];

        // Events
        this.listeners = new Map();
    }

    /**
     * Record an action execution
     * @param {string} gestureType - Type of gesture
     * @param {class} actionClass - Action class executed
     */
    recordAction(gestureType, actionClass) {
        const now = performance.now();

        // Check if combo window expired
        if (this.lastActionTime > 0 && now - this.lastActionTime > this.comboWindow) {
            this.resetCombo();
        }

        // Add to history
        this.actionHistory.push({
            gestureType,
            actionClass,
            timestamp: now
        });

        // Trim history
        if (this.actionHistory.length > this.maxHistorySize) {
            this.actionHistory.shift();
        }

        // Update state
        this.lastActionTime = now;
        this.currentComboCount++;
        this.comboActive = true;

        // Emit combo event
        this.emit('comboProgress', {
            count: this.currentComboCount,
            history: this.actionHistory
        });

        // Check for combo sequences
        this.checkComboSequences();
    }

    /**
     * Check if action history matches any combo sequences
     */
    checkComboSequences() {
        for (const sequence of this.comboSequences) {
            if (this.matchesSequence(sequence)) {
                this.emit('comboMatched', {
                    sequence,
                    count: this.currentComboCount
                });
            }
        }
    }

    /**
     * Check if current history matches a sequence
     * @param {Object} sequence - Combo sequence definition
     */
    matchesSequence(sequence) {
        const { pattern, minCount } = sequence;

        // Check minimum combo count
        if (minCount && this.currentComboCount < minCount) {
            return false;
        }

        // Check pattern matching
        if (pattern && pattern.length > 0) {
            // Get last N actions
            const recentActions = this.actionHistory.slice(-pattern.length);

            if (recentActions.length < pattern.length) {
                return false;
            }

            // Match pattern
            for (let i = 0; i < pattern.length; i++) {
                const expected = pattern[i];
                const actual = recentActions[i];

                if (expected.gestureType && expected.gestureType !== actual.gestureType) {
                    return false;
                }

                if (expected.actionClass && expected.actionClass !== actual.actionClass) {
                    return false;
                }
            }

            return true;
        }

        return false;
    }

    /**
     * Reset combo state
     */
    resetCombo() {
        if (this.comboActive && this.currentComboCount > 0) {
            this.emit('comboReset', {
                finalCount: this.currentComboCount,
                duration: performance.now() - this.actionHistory[0].timestamp
            });
        }

        this.actionHistory = [];
        this.currentComboCount = 0;
        this.comboActive = false;
        this.lastActionTime = 0;
    }

    /**
     * Get current combo count
     */
    getComboCount() {
        return this.currentComboCount;
    }

    /**
     * Check if combo is active
     */
    isComboActive() {
        if (!this.comboActive) return false;

        const now = performance.now();
        if (now - this.lastActionTime > this.comboWindow) {
            this.resetCombo();
            return false;
        }

        return true;
    }

    /**
     * Get time remaining in combo window (ms)
     */
    getComboTimeRemaining() {
        if (!this.comboActive) return 0;

        const now = performance.now();
        const elapsed = now - this.lastActionTime;
        return Math.max(0, this.comboWindow - elapsed);
    }

    /**
     * Get combo multiplier (for damage/effects)
     */
    getComboMultiplier(baseMultiplier = 1.0, perComboBonus = 0.1, maxMultiplier = 3.0) {
        if (!this.comboActive) return baseMultiplier;

        const multiplier = baseMultiplier + (this.currentComboCount * perComboBonus);
        return Math.min(multiplier, maxMultiplier);
    }

    /**
     * Add combo sequence definition
     * @param {Object} sequence - {id, name, pattern, minCount, reward}
     */
    addComboSequence(sequence) {
        this.comboSequences.push(sequence);
    }

    /**
     * Remove combo sequence definition
     */
    removeComboSequence(sequenceId) {
        this.comboSequences = this.comboSequences.filter(s => s.id !== sequenceId);
    }

    /**
     * Update (call each frame to check combo expiration)
     */
    update(deltaTime) {
        if (this.comboActive) {
            const now = performance.now();
            if (now - this.lastActionTime > this.comboWindow) {
                this.resetCombo();
            }
        }
    }

    /**
     * Event system
     */
    on(event, callback) {
        if (!this.listeners.has(event)) {
            this.listeners.set(event, []);
        }
        this.listeners.get(event).push(callback);
    }

    off(event, callback) {
        const callbacks = this.listeners.get(event);
        if (callbacks) {
            const index = callbacks.indexOf(callback);
            if (index !== -1) {
                callbacks.splice(index, 1);
            }
        }
    }

    emit(event, data) {
        const callbacks = this.listeners.get(event);
        if (callbacks) {
            for (const callback of callbacks) {
                callback(data);
            }
        }
    }

    /**
     * Dispose
     */
    dispose() {
        this.resetCombo();
        this.listeners.clear();
        this.comboSequences = [];
    }
}
