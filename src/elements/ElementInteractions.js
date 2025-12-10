/**
 * ElementInteractions - Handles element reaction rules
 */

import { getElement } from './ElementTypes.js';

/**
 * Reaction types
 */
export const ReactionType = {
    EXPLOSION: 'explosion',
    TRANSFORM: 'transform',
    DAMAGE: 'damage',
    STATUS: 'statusEffect',
    SPAWN: 'spawn',
    CHAIN: 'chain',
    NEUTRALIZE: 'neutralize',
    MULTIPLY: 'multiply',
    SPREAD: 'spread',
    PHYSICAL: 'physical'
};

/**
 * Interaction definitions
 */
const INTERACTIONS = [
    // Fire + Oil = Explosion
    {
        elements: ['fire', 'oil'],
        type: ReactionType.EXPLOSION,
        priority: 100,
        params: {
            damage: 5,
            radius: 250,
            knockback: 20,
            removeElements: ['fire', 'oil']
        }
    },

    // Fire + Water = Steam + Wind
    {
        elements: ['fire', 'water'],
        type: ReactionType.TRANSFORM,
        priority: 95,
        params: {
            createElements: ['steam', 'wind'],
            removeElements: ['fire'],
            reduceElement: { id: 'water', amount: 0.8 }
        }
    },

    // Electric + Water = Chain Lightning
    {
        elements: ['electric', 'water'],
        type: ReactionType.CHAIN,
        priority: 90,
        params: {
            chainElement: 'electric',
            maxChains: 5,
            chainRadius: 100,
            damageDecay: 0.7,
            removeElements: ['water']
        }
    },

    // Cold + Water = Freeze
    {
        elements: ['cold', 'water'],
        type: ReactionType.TRANSFORM,
        priority: 85,
        params: {
            createElements: ['ice_solid'],
            removeElements: ['cold', 'water'],
            applyStatus: {
                type: 'frozen',
                duration: 3000
            }
        }
    },

    // Fire + Wood = Intense Burn
    {
        elements: ['fire', 'wood'],
        type: ReactionType.MULTIPLY,
        priority: 80,
        params: {
            multiplyElement: 'fire',
            multiplier: 2.0,
            createElements: ['steam'],
            removeElements: ['wood']
        }
    },

    // Fire + Wind = Spread Fire
    {
        elements: ['fire', 'wind'],
        type: ReactionType.SPREAD,
        priority: 75,
        params: {
            spreadElement: 'fire',
            spreadMultiplier: 2.0,
            removeElements: ['wind']
        }
    },

    // Cold + Steam = Fog/Water
    {
        elements: ['cold', 'steam'],
        type: ReactionType.TRANSFORM,
        priority: 70,
        params: {
            createElements: ['water'],
            removeElements: ['cold', 'steam']
        }
    },

    // Fire + Electric = Plasma
    {
        elements: ['fire', 'electric'],
        type: ReactionType.TRANSFORM,
        priority: 65,
        params: {
            createElements: ['plasma'],
            removeElements: ['fire', 'electric']
        }
    },

    // Poison + Flesh = Intoxication
    {
        elements: ['poison'],
        requiresMaterial: 'flesh',
        type: ReactionType.STATUS,
        priority: 60,
        params: {
            applyStatus: {
                type: 'poisoned',
                duration: 5000,
                tickDamage: 0.5,
                tickInterval: 500
            }
        }
    },

    // Plasma + Metal = Melt
    {
        elements: ['plasma', 'metal'],
        type: ReactionType.DAMAGE,
        priority: 55,
        params: {
            damage: 10,
            removeElements: ['metal'],
            applyStatus: {
                type: 'melted',
                duration: 2000
            }
        }
    },

    // Cold on entity = Slow
    {
        elements: ['cold'],
        type: ReactionType.STATUS,
        priority: 50,
        params: {
            applyStatus: {
                type: 'slowed',
                duration: 2000,
                slowAmount: 0.5
            }
        }
    },

    // Electric = Stun chance
    {
        elements: ['electric'],
        type: ReactionType.STATUS,
        priority: 45,
        triggerChance: 0.3,
        params: {
            applyStatus: {
                type: 'stunned',
                duration: 1000
            }
        }
    },

    // Metal + Electric = Conduct
    {
        elements: ['metal', 'electric'],
        type: ReactionType.MULTIPLY,
        priority: 40,
        params: {
            multiplyElement: 'electric',
            multiplier: 1.5
        }
    },

    // Water + Oil = Spread Oil
    {
        elements: ['water', 'oil'],
        type: ReactionType.SPREAD,
        priority: 35,
        params: {
            spreadElement: 'oil',
            spreadMultiplier: 1.5,
            reduceElement: { id: 'water', amount: 0.5 }
        }
    },

    // Acid + Metal = Corrode
    {
        elements: ['acid', 'metal'],
        type: ReactionType.DAMAGE,
        priority: 30,
        params: {
            damage: 3,
            applyStatus: {
                type: 'corroded',
                duration: 4000,
                defenseReduction: 0.3
            }
        }
    }
];

export class ElementInteractions {
    constructor(elementSystem) {
        this.elementSystem = elementSystem;
        this.game = elementSystem.game;
    }

    /**
     * Check for interactions when element is applied
     */
    checkInteractions(entity, newElementId, options = {}) {
        const currentElements = this.elementSystem.getEntityElements(entity);
        const triggeredInteractions = [];

        for (const interaction of INTERACTIONS) {
            // Check if new element is part of this interaction
            if (!interaction.elements.includes(newElementId)) continue;

            // Check if all required elements are present
            const hasAllElements = interaction.elements.every(
                elemId => elemId === newElementId || currentElements.has(elemId)
            );

            if (!hasAllElements) continue;

            // Check material requirement
            if (interaction.requiresMaterial) {
                const material = entity.material || 'flesh';
                if (material !== interaction.requiresMaterial) continue;
            }

            // Check trigger chance
            if (interaction.triggerChance && Math.random() > interaction.triggerChance) {
                continue;
            }

            triggeredInteractions.push(interaction);
        }

        // Sort by priority (higher first)
        triggeredInteractions.sort((a, b) => b.priority - a.priority);

        // Execute interactions
        for (const interaction of triggeredInteractions) {
            this.executeInteraction(entity, interaction, options);
        }

        return triggeredInteractions;
    }

    /**
     * Execute an interaction
     */
    executeInteraction(entity, interaction, context = {}) {
        const { type, params } = interaction;

        switch (type) {
            case ReactionType.EXPLOSION:
                this.handleExplosion(entity, params, context);
                break;
            case ReactionType.TRANSFORM:
                this.handleTransform(entity, params, context);
                break;
            case ReactionType.DAMAGE:
                this.handleDamage(entity, params, context);
                break;
            case ReactionType.STATUS:
                this.handleStatus(entity, params, context);
                break;
            case ReactionType.CHAIN:
                this.handleChain(entity, params, context);
                break;
            case ReactionType.MULTIPLY:
                this.handleMultiply(entity, params, context);
                break;
            case ReactionType.SPREAD:
                this.handleSpread(entity, params, context);
                break;
            case ReactionType.NEUTRALIZE:
                this.handleNeutralize(entity, params, context);
                break;
        }

        // Emit event
        this.elementSystem.emit('interactionTriggered', {
            entity,
            interaction,
            context
        });
    }

    /**
     * Handle explosion reaction
     */
    handleExplosion(entity, params, context) {
        const { damage, radius, knockback, removeElements } = params;

        // Apply damage to source entity
        if (entity.takeDamage) {
            entity.takeDamage(damage, { type: 'explosion' });
        }

        // Find nearby entities
        if (this.game.entityManager) {
            const nearby = this.game.entityManager.getEntitiesNear(
                entity.position,
                radius
            );

            for (const target of nearby) {
                if (target === entity) continue;

                const distance = entity.position.distanceTo(target.position);
                const falloff = 1 - (distance / radius);

                // Apply damage
                if (target.takeDamage) {
                    target.takeDamage(damage * falloff, { type: 'explosion' });
                }

                // Apply knockback
                if (target.applyKnockback && knockback) {
                    const direction = target.position.clone()
                        .sub(entity.position)
                        .normalize();
                    target.applyKnockback(direction, knockback * falloff);
                }
            }
        }

        // Remove elements
        if (removeElements) {
            for (const elemId of removeElements) {
                this.elementSystem.removeElement(entity, elemId);
            }
        }

        // Visual effect would go here
        this.createExplosionEffect(entity.position, radius);
    }

    /**
     * Handle transform reaction
     */
    handleTransform(entity, params, context) {
        const { createElements, removeElements, reduceElement, applyStatus } = params;

        // Remove elements
        if (removeElements) {
            for (const elemId of removeElements) {
                this.elementSystem.removeElement(entity, elemId);
            }
        }

        // Reduce element
        if (reduceElement) {
            this.elementSystem.reduceElement(entity, reduceElement.id, reduceElement.amount);
        }

        // Create new elements
        if (createElements) {
            for (const elemId of createElements) {
                this.elementSystem.applyElement(entity, elemId, {
                    source: context.source
                });
            }
        }

        // Apply status
        if (applyStatus) {
            this.elementSystem.applyStatus(entity, applyStatus.type, applyStatus);
        }
    }

    /**
     * Handle direct damage reaction
     */
    handleDamage(entity, params, context) {
        const { damage, removeElements, applyStatus } = params;

        if (entity.takeDamage) {
            entity.takeDamage(damage, { type: 'element_reaction' });
        }

        if (removeElements) {
            for (const elemId of removeElements) {
                this.elementSystem.removeElement(entity, elemId);
            }
        }

        if (applyStatus) {
            this.elementSystem.applyStatus(entity, applyStatus.type, applyStatus);
        }
    }

    /**
     * Handle status effect application
     */
    handleStatus(entity, params, context) {
        const { applyStatus } = params;

        if (applyStatus) {
            this.elementSystem.applyStatus(entity, applyStatus.type, applyStatus);
        }
    }

    /**
     * Handle chain reaction (e.g., electric through water)
     */
    handleChain(entity, params, context) {
        const { chainElement, maxChains, chainRadius, damageDecay, removeElements } = params;

        if (!this.game.entityManager) return;

        const element = getElement(chainElement);
        if (!element) return;

        // Find chain targets
        const chained = new Set([entity.id]);
        let currentTargets = [entity];
        let currentDamage = element.tickDamage || 1;

        for (let i = 0; i < maxChains && currentTargets.length > 0; i++) {
            const nextTargets = [];

            for (const current of currentTargets) {
                const nearby = this.game.entityManager.getEntitiesNear(
                    current.position,
                    chainRadius
                );

                for (const target of nearby) {
                    if (chained.has(target.id)) continue;

                    // Check if target has water (conducts electricity)
                    if (this.elementSystem.hasElement(target, 'water') ||
                        target.material === 'metal') {

                        chained.add(target.id);
                        nextTargets.push(target);

                        // Apply damage
                        if (target.takeDamage) {
                            target.takeDamage(currentDamage, { type: 'chain', element: chainElement });
                        }

                        // Apply element
                        this.elementSystem.applyElement(target, chainElement, {
                            intensity: 0.5,
                            duration: 500
                        });
                    }
                }
            }

            currentTargets = nextTargets;
            currentDamage *= damageDecay;
        }

        // Remove trigger elements
        if (removeElements) {
            for (const elemId of removeElements) {
                this.elementSystem.removeElement(entity, elemId);
            }
        }
    }

    /**
     * Handle element multiplication
     */
    handleMultiply(entity, params, context) {
        const { multiplyElement, multiplier, createElements, removeElements } = params;

        const elements = this.elementSystem.getEntityElements(entity);
        const state = elements.get(multiplyElement);

        if (state) {
            state.intensity = Math.min(2.0, state.intensity * multiplier);
        }

        if (createElements) {
            for (const elemId of createElements) {
                this.elementSystem.applyElement(entity, elemId);
            }
        }

        if (removeElements) {
            for (const elemId of removeElements) {
                this.elementSystem.removeElement(entity, elemId);
            }
        }
    }

    /**
     * Handle element spread enhancement
     */
    handleSpread(entity, params, context) {
        const { spreadElement, spreadMultiplier, removeElements, reduceElement } = params;

        // Mark entity for enhanced spreading
        const elements = this.elementSystem.getEntityElements(entity);
        const state = elements.get(spreadElement);

        if (state) {
            state.spreadBonus = (state.spreadBonus || 1) * spreadMultiplier;
        }

        if (removeElements) {
            for (const elemId of removeElements) {
                this.elementSystem.removeElement(entity, elemId);
            }
        }

        if (reduceElement) {
            this.elementSystem.reduceElement(entity, reduceElement.id, reduceElement.amount);
        }
    }

    /**
     * Handle element neutralization
     */
    handleNeutralize(entity, params, context) {
        const { removeElements, protectFrom } = params;

        if (removeElements) {
            for (const elemId of removeElements) {
                this.elementSystem.removeElement(entity, elemId);
            }
        }

        // Add protection status
        if (protectFrom) {
            this.elementSystem.applyStatus(entity, 'protected', {
                protectedFrom: protectFrom,
                duration: 2000
            });
        }
    }

    /**
     * Create explosion visual effect
     */
    createExplosionEffect(position, radius) {
        // TODO: Implement particle effect
        console.log(`Explosion at ${position.x}, ${position.y}, ${position.z} radius ${radius}`);
    }
}
