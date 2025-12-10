/**
 * ElementSystem - Manages element states on entities
 * Handles application, removal, interactions, and tick damage
 */

import { Elements, getElement, areOpposing, getMaterialThreshold } from './ElementTypes.js';
import { ElementInteractions } from './ElementInteractions.js';

export class ElementSystem {
    constructor(game) {
        this.game = game;

        // Element states per entity (Map<entityId, Map<elementId, state>>)
        this.entityElements = new Map();

        // Status effects per entity
        this.entityStatuses = new Map();

        // Tick timing
        this.tickInterval = 400; // ms
        this.lastTickTime = 0;

        // Spread timing
        this.spreadInterval = 1000;
        this.lastSpreadTime = 0;

        // Wind direction (affects spread)
        this.windDirection = { x: 0, z: 0 };

        // Event listeners
        this.listeners = new Map();

        // Interactions handler
        this.interactions = new ElementInteractions(this);
    }

    /**
     * Apply element to entity
     */
    applyElement(entity, elementId, options = {}) {
        if (!entity || !elementId) return false;

        const element = getElement(elementId);
        if (!element) {
            console.warn(`Unknown element: ${elementId}`);
            return false;
        }

        const entityId = entity.id;
        const now = performance.now();

        // Get or create entity element map
        if (!this.entityElements.has(entityId)) {
            this.entityElements.set(entityId, new Map());
        }
        const elements = this.entityElements.get(entityId);

        // Check for opposing elements
        for (const [existingId, existingState] of elements) {
            if (areOpposing(elementId, existingId)) {
                // Reduce or remove opposing element
                this.reduceElement(entity, existingId, options.intensity || 1.0);
            }
        }

        // Calculate duration and intensity
        const duration = options.duration ?? element.defaultDuration;
        const intensity = Math.min(2.0, options.intensity ?? element.defaultIntensity);

        // Create element state
        const state = {
            elementId,
            intensity,
            appliedAt: now,
            endTime: duration > 0 ? now + duration : 0, // 0 = permanent
            source: options.source || null,
            stacks: (elements.get(elementId)?.stacks || 0) + 1
        };

        // Apply state
        elements.set(elementId, state);

        // Check interactions with existing elements
        this.interactions.checkInteractions(entity, elementId, options);

        // Update visuals
        this.updateEntityVisuals(entity);

        // Emit event
        this.emit('elementApplied', {
            entity,
            elementId,
            state,
            source: options.source
        });

        return true;
    }

    /**
     * Remove element from entity
     */
    removeElement(entity, elementId) {
        if (!entity) return false;

        const elements = this.entityElements.get(entity.id);
        if (!elements || !elements.has(elementId)) return false;

        const state = elements.get(elementId);
        elements.delete(elementId);

        // Update visuals
        this.updateEntityVisuals(entity);

        // Emit event
        this.emit('elementRemoved', {
            entity,
            elementId,
            state
        });

        return true;
    }

    /**
     * Reduce element intensity
     */
    reduceElement(entity, elementId, amount) {
        const elements = this.entityElements.get(entity.id);
        if (!elements) return;

        const state = elements.get(elementId);
        if (!state) return;

        state.intensity -= amount;

        if (state.intensity <= 0) {
            this.removeElement(entity, elementId);
        }
    }

    /**
     * Check if entity has element
     */
    hasElement(entity, elementId) {
        const elements = this.entityElements.get(entity?.id);
        return elements?.has(elementId) || false;
    }

    /**
     * Get all elements on entity
     */
    getEntityElements(entity) {
        return this.entityElements.get(entity?.id) || new Map();
    }

    /**
     * Get element intensity on entity
     */
    getElementIntensity(entity, elementId) {
        const elements = this.entityElements.get(entity?.id);
        return elements?.get(elementId)?.intensity || 0;
    }

    /**
     * Apply status effect to entity
     */
    applyStatus(entity, statusType, statusData = {}) {
        if (!entity) return false;

        const entityId = entity.id;
        const now = performance.now();

        if (!this.entityStatuses.has(entityId)) {
            this.entityStatuses.set(entityId, new Map());
        }
        const statuses = this.entityStatuses.get(entityId);

        const state = {
            type: statusType,
            appliedAt: now,
            duration: statusData.duration || 3000,
            tickDamage: statusData.tickDamage || 0,
            tickInterval: statusData.tickInterval || 500,
            lastTickTime: now,
            ...statusData
        };

        statuses.set(statusType, state);

        // Apply immediate effects
        this.applyStatusEffects(entity, statusType, state);

        this.emit('statusApplied', { entity, statusType, state });

        return true;
    }

    /**
     * Remove status from entity
     */
    removeStatus(entity, statusType) {
        const statuses = this.entityStatuses.get(entity?.id);
        if (!statuses) return false;

        const state = statuses.get(statusType);
        if (!state) return false;

        // Remove effects
        this.removeStatusEffects(entity, statusType, state);

        statuses.delete(statusType);

        this.emit('statusRemoved', { entity, statusType, state });

        return true;
    }

    /**
     * Check if entity has status
     */
    hasStatus(entity, statusType) {
        const statuses = this.entityStatuses.get(entity?.id);
        return statuses?.has(statusType) || false;
    }

    /**
     * Apply status effects to entity
     */
    applyStatusEffects(entity, statusType, state) {
        switch (statusType) {
            case 'frozen':
                entity.setMovementSpeedMultiplier?.(0);
                break;
            case 'slowed':
                entity.setMovementSpeedMultiplier?.(state.slowAmount || 0.5);
                break;
            case 'stunned':
                entity.isStunned = true;
                break;
            case 'burning':
                // Handled by tick damage
                break;
            case 'poisoned':
                // Handled by tick damage
                break;
        }
    }

    /**
     * Remove status effects from entity
     */
    removeStatusEffects(entity, statusType, state) {
        switch (statusType) {
            case 'frozen':
            case 'slowed':
                entity.setMovementSpeedMultiplier?.(1);
                break;
            case 'stunned':
                entity.isStunned = false;
                break;
        }
    }

    /**
     * Main update loop
     */
    update(deltaTime) {
        const now = performance.now();

        // Process tick damage
        if (now - this.lastTickTime >= this.tickInterval) {
            this.processTick(now);
            this.lastTickTime = now;
        }

        // Process element spread
        if (now - this.lastSpreadTime >= this.spreadInterval) {
            this.processSpread(now);
            this.lastSpreadTime = now;
        }

        // Update element durations
        this.updateDurations(now);

        // Update status durations
        this.updateStatusDurations(now);
    }

    /**
     * Process tick damage for all entities
     */
    processTick(now) {
        for (const [entityId, elements] of this.entityElements) {
            const entity = this.getEntityById(entityId);
            if (!entity || !entity.isActive) continue;

            for (const [elementId, state] of elements) {
                const element = getElement(elementId);
                if (!element?.tickDamage) continue;

                // Apply tick damage
                const damage = element.tickDamage * state.intensity;
                if (entity.takeDamage) {
                    entity.takeDamage(damage, { type: 'element', elementId });
                }
            }
        }

        // Process status tick damage
        for (const [entityId, statuses] of this.entityStatuses) {
            const entity = this.getEntityById(entityId);
            if (!entity || !entity.isActive) continue;

            for (const [statusType, state] of statuses) {
                if (!state.tickDamage) continue;

                if (now - state.lastTickTime >= state.tickInterval) {
                    if (entity.takeDamage) {
                        entity.takeDamage(state.tickDamage, { type: 'status', statusType });
                    }
                    state.lastTickTime = now;
                }
            }
        }
    }

    /**
     * Process element spread (fire spreading, etc.)
     */
    processSpread(now) {
        if (!this.game.entityManager) return;

        for (const [entityId, elements] of this.entityElements) {
            const entity = this.getEntityById(entityId);
            if (!entity || !entity.isActive) continue;

            for (const [elementId, state] of elements) {
                const element = getElement(elementId);
                if (!element?.properties?.spreading) continue;

                // Find nearby entities
                const nearby = this.game.entityManager.getEntitiesNear(
                    entity.position,
                    element.spreadRadius || 100
                );

                for (const target of nearby) {
                    if (target === entity) continue;
                    if (this.hasElement(target, elementId)) continue;

                    // Check if target is flammable (for fire)
                    if (elementId === 'fire') {
                        const material = target.material || 'flesh';
                        const threshold = getMaterialThreshold(material, 'fire');
                        if (threshold < 0.3) continue; // Not flammable enough
                    }

                    // Random chance to spread
                    if (Math.random() < 0.3 * state.intensity) {
                        this.applyElement(target, elementId, {
                            intensity: state.intensity * 0.7,
                            source: entity
                        });
                    }
                }
            }
        }
    }

    /**
     * Update element durations
     */
    updateDurations(now) {
        for (const [entityId, elements] of this.entityElements) {
            const toRemove = [];

            for (const [elementId, state] of elements) {
                if (state.endTime > 0 && now >= state.endTime) {
                    toRemove.push(elementId);
                }
            }

            const entity = this.getEntityById(entityId);
            if (entity) {
                for (const elementId of toRemove) {
                    this.removeElement(entity, elementId);
                }
            }
        }
    }

    /**
     * Update status durations
     */
    updateStatusDurations(now) {
        for (const [entityId, statuses] of this.entityStatuses) {
            const toRemove = [];

            for (const [statusType, state] of statuses) {
                if (now >= state.appliedAt + state.duration) {
                    toRemove.push(statusType);
                }
            }

            const entity = this.getEntityById(entityId);
            if (entity) {
                for (const statusType of toRemove) {
                    this.removeStatus(entity, statusType);
                }
            }
        }
    }

    /**
     * Update entity visuals based on elements
     */
    updateEntityVisuals(entity) {
        if (!entity?.mesh) return;

        const elements = this.getEntityElements(entity);

        if (elements.size === 0) {
            // Reset to original color
            this.resetEntityColor(entity);
            return;
        }

        // Blend colors from all active elements
        let r = 0, g = 0, b = 0;
        let totalIntensity = 0;

        for (const [elementId, state] of elements) {
            const element = getElement(elementId);
            if (!element?.visualEffect?.color) continue;

            const color = element.visualEffect.color;
            const intensity = state.intensity;

            r += ((color >> 16) & 0xff) * intensity;
            g += ((color >> 8) & 0xff) * intensity;
            b += (color & 0xff) * intensity;
            totalIntensity += intensity;
        }

        if (totalIntensity > 0) {
            r = Math.min(255, r / totalIntensity);
            g = Math.min(255, g / totalIntensity);
            b = Math.min(255, b / totalIntensity);

            const blendedColor = (Math.floor(r) << 16) | (Math.floor(g) << 8) | Math.floor(b);

            // Apply to mesh
            entity.mesh.traverse(child => {
                if (child.material && child.material.color) {
                    // Store original if not stored
                    if (!child.userData.originalColor) {
                        child.userData.originalColor = child.material.color.getHex();
                    }
                    child.material.color.setHex(blendedColor);
                }
            });
        }
    }

    /**
     * Reset entity to original color
     */
    resetEntityColor(entity) {
        if (!entity?.mesh) return;

        entity.mesh.traverse(child => {
            if (child.material && child.userData.originalColor !== undefined) {
                child.material.color.setHex(child.userData.originalColor);
            }
        });
    }

    /**
     * Get entity by ID
     */
    getEntityById(entityId) {
        return this.game.entityManager?.getEntity(entityId);
    }

    /**
     * Clean up entity data when destroyed
     */
    cleanupEntity(entity) {
        if (!entity) return;

        this.entityElements.delete(entity.id);
        this.entityStatuses.delete(entity.id);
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
     * Set wind direction (affects spread)
     */
    setWindDirection(x, z) {
        this.windDirection = { x, z };
    }

    /**
     * Dispose
     */
    dispose() {
        this.entityElements.clear();
        this.entityStatuses.clear();
        this.listeners.clear();
    }
}
