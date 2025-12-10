/**
 * ActionRegistry - Factory for creating actions
 * Provides registration and instantiation of action types
 */

/**
 * Action registry singleton
 */
class ActionRegistryClass {
    constructor() {
        // Map of action type name -> action class
        this.actionTypes = new Map();

        // Debug mode
        this.debugMode = false;
    }

    /**
     * Register an action type
     * @param {string} typeName - Unique type identifier (e.g., 'meleeSwipe', 'thrust')
     * @param {class} ActionClass - Action class (must extend BaseAction)
     */
    register(typeName, ActionClass) {
        if (this.actionTypes.has(typeName)) {
            console.warn(`[ActionRegistry] Action type '${typeName}' is already registered. Overwriting.`);
        }

        this.actionTypes.set(typeName, ActionClass);

        if (this.debugMode) {
            console.log(`[ActionRegistry] Registered action type: ${typeName}`);
        }
    }

    /**
     * Unregister an action type
     * @param {string} typeName - Type identifier to remove
     * @returns {boolean} - True if type was removed
     */
    unregister(typeName) {
        return this.actionTypes.delete(typeName);
    }

    /**
     * Create an action instance by type name
     * @param {string} typeName - Action type identifier
     * @param {object} config - Configuration object passed to action constructor
     * @returns {BaseAction|null} - Action instance or null if type not found
     */
    create(typeName, config = {}) {
        const ActionClass = this.actionTypes.get(typeName);

        if (!ActionClass) {
            console.error(`[ActionRegistry] Action type '${typeName}' not found. Available types: ${this.getActionTypes().join(', ')}`);
            return null;
        }

        try {
            const action = new ActionClass(config);

            if (this.debugMode) {
                console.log(`[ActionRegistry] Created action: ${typeName}`, config);
            }

            return action;
        } catch (error) {
            console.error(`[ActionRegistry] Failed to create action '${typeName}':`, error);
            return null;
        }
    }

    /**
     * Create an action from a definition object
     * @param {object} definition - Action definition { type: string, config: object }
     * @returns {BaseAction|null} - Action instance or null if creation failed
     */
    createFromDefinition(definition) {
        if (!definition || !definition.type) {
            console.error('[ActionRegistry] Invalid action definition:', definition);
            return null;
        }

        return this.create(definition.type, definition.config || {});
    }

    /**
     * Check if action type is registered
     * @param {string} typeName - Type identifier
     * @returns {boolean}
     */
    has(typeName) {
        return this.actionTypes.has(typeName);
    }

    /**
     * Get all registered action type names
     * @returns {string[]}
     */
    getActionTypes() {
        return Array.from(this.actionTypes.keys());
    }

    /**
     * Get action class by type name
     * @param {string} typeName - Type identifier
     * @returns {class|null} - Action class or null if not found
     */
    getActionClass(typeName) {
        return this.actionTypes.get(typeName) || null;
    }

    /**
     * Clear all registered action types
     */
    clear() {
        this.actionTypes.clear();
        if (this.debugMode) {
            console.log('[ActionRegistry] Cleared all action types');
        }
    }

    /**
     * Get registry statistics
     * @returns {object}
     */
    getStats() {
        return {
            totalTypes: this.actionTypes.size,
            types: this.getActionTypes()
        };
    }

    /**
     * Enable/disable debug mode
     * @param {boolean} enabled
     */
    setDebugMode(enabled) {
        this.debugMode = enabled;
    }

    /**
     * Bulk register multiple action types
     * @param {object} actionMap - Object mapping type names to action classes
     * @example
     * ActionRegistry.registerBulk({
     *   'meleeSwipe': MeleeSwipeAction,
     *   'thrust': ThrustAction,
     *   'projectile': ProjectileAction
     * });
     */
    registerBulk(actionMap) {
        for (const [typeName, ActionClass] of Object.entries(actionMap)) {
            this.register(typeName, ActionClass);
        }
    }
}

// Export singleton instance
export const ActionRegistry = new ActionRegistryClass();
