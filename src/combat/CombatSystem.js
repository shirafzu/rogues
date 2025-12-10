/**
 * CombatSystem - Handles combat interactions
 * Damage calculation, attack areas, knockback
 * Extended with 3D collision shape support
 */

import * as THREE from 'three';
import { findCollisions, findClosestCollision, raycast } from './HitDetector3D.js';
import { ShapeType } from './CollisionShapes.js';

export class CombatSystem {
    constructor(game) {
        this.game = game;

        // Configuration
        this.knockbackSpeed = 8;
        this.knockbackDuration = 180;

        // Attack element buff (set by items/skills)
        this.attackElementBuff = null;

        // Combat stats
        this.stats = {
            damageDealt: 0,
            damageTaken: 0,
            enemiesKilled: 0
        };

        // Event listeners
        this.listeners = new Map();
    }

    /**
     * Handle player attack area
     * @param {Object} area - Attack area definition
     */
    handlePlayerAttackArea(area) {
        if (!this.game.entityManager) return [];

        const {
            type = 'circle',
            centerX, centerY, centerZ,
            radius = 50,
            damage = 1,
            knockback = 1,
            element = null,
            source = null
        } = area;

        const center = new THREE.Vector3(centerX, centerY || 0, centerZ);
        const hitEntities = [];

        // Get nearby enemies
        const enemies = this.game.entityManager.getEntitiesByType('enemy');

        for (const enemy of enemies) {
            if (!enemy.isActive) continue;

            const distance = this.getDistanceToEntity(center, enemy, type, area);

            if (distance <= radius) {
                // Apply damage
                this.damageEntity(enemy, damage, {
                    source,
                    type: 'attack',
                    knockback,
                    knockbackCenter: center
                });

                // Apply element if set
                const attackElement = element || this.attackElementBuff?.elementId;
                if (attackElement && this.game.elementSystem) {
                    this.game.elementSystem.applyElement(enemy, attackElement, {
                        source
                    });
                }

                hitEntities.push(enemy);
            }
        }

        // Create hit effects
        if (hitEntities.length > 0 && this.game.particleSystem) {
            const center = new THREE.Vector3(centerX, centerY || 0, centerZ);
            this.game.particleSystem.createHitEffect(center, 0xffff00);
        }

        // Emit event
        this.emit('attackExecuted', {
            area,
            hitEntities,
            source
        });

        return hitEntities;
    }

    /**
     * Handle enemy attack area
     * @param {Object} area - Attack area definition
     */
    handleEnemyAttackArea(area) {
        const player = this.game.entityManager?.player;
        if (!player || !player.isActive) return false;

        const {
            centerX, centerY, centerZ,
            radius = 50,
            damage = 1,
            knockback = 1,
            source = null
        } = area;

        const center = new THREE.Vector3(centerX, centerY || 0, centerZ);
        const distance = player.position.distanceTo(center);

        if (distance <= radius) {
            this.damageEntity(player, damage, {
                source,
                type: 'enemy_attack',
                knockback,
                knockbackCenter: center
            });

            return true;
        }

        return false;
    }

    /**
     * Handle shape-based attack (new 3D collision system)
     * @param {CollisionShape} shape - Collision shape to test
     * @param {Object} options - Attack options
     * @returns {Array} Array of hit entities
     */
    handleShapeAttack(shape, options = {}) {
        if (!this.game.entityManager) return [];

        const {
            damage = 1,
            knockback = 1,
            element = null,
            source = null,
            excludeEntities = new Set(),
            targetType = 'enemy',
            onHit = null
        } = options;

        // Get entities to test
        const entities = this.game.entityManager.getEntitiesByType(targetType);

        // Find collisions
        const hitEntities = findCollisions(shape, entities, excludeEntities);

        // Apply damage to each hit entity
        for (const entity of hitEntities) {
            // Apply damage
            this.damageEntity(entity, damage, {
                source,
                type: 'shape_attack',
                knockback,
                knockbackCenter: this.getShapeCenter(shape)
            });

            // Apply element if set
            const attackElement = element || this.attackElementBuff?.elementId;
            if (attackElement && this.game.elementSystem) {
                this.game.elementSystem.applyElement(entity, attackElement, {
                    source
                });
            }

            // Custom hit callback
            if (onHit) {
                onHit(entity);
            }
        }

        // Create hit effects
        if (hitEntities.length > 0 && this.game.particleSystem) {
            const center = this.getShapeCenter(shape);
            this.game.particleSystem.createHitEffect(center, 0xffff00);
        }

        // Emit event
        this.emit('shapeAttackExecuted', {
            shape,
            hitEntities,
            source
        });

        return hitEntities;
    }

    /**
     * Get center position of a shape (for knockback and effects)
     */
    getShapeCenter(shape) {
        switch (shape.type) {
            case ShapeType.SPHERE:
                return shape.center.clone();
            case ShapeType.CAPSULE:
                return new THREE.Vector3().addVectors(shape.start, shape.end).multiplyScalar(0.5);
            case ShapeType.BOX:
            case ShapeType.CYLINDER:
            case ShapeType.ARC:
                return shape.center.clone();
            case ShapeType.CONE:
                return shape.apex.clone().add(shape.direction.clone().multiplyScalar(shape.length / 2));
            case ShapeType.LINE:
                return new THREE.Vector3().addVectors(shape.start, shape.end).multiplyScalar(0.5);
            default:
                return new THREE.Vector3();
        }
    }

    /**
     * Find closest enemy hit by shape
     * @param {CollisionShape} shape - Collision shape to test
     * @param {THREE.Vector3} fromPosition - Position to measure distance from
     * @param {Set} excludeEntities - Optional set to exclude
     * @returns {Object|null} Closest enemy and distance, or null
     */
    findClosestEnemyInShape(shape, fromPosition, excludeEntities = new Set()) {
        if (!this.game.entityManager) return null;

        const enemies = this.game.entityManager.getEntitiesByType('enemy');
        return findClosestCollision(shape, enemies, fromPosition, excludeEntities);
    }

    /**
     * Perform raycast to find first enemy hit
     * @param {THREE.Vector3} origin - Ray origin
     * @param {THREE.Vector3} direction - Ray direction (normalized)
     * @param {number} maxDistance - Maximum ray distance
     * @param {Set} excludeEntities - Optional set to exclude
     * @returns {Object|null} First hit enemy, distance, and hit point, or null
     */
    raycastEnemies(origin, direction, maxDistance, excludeEntities = new Set()) {
        if (!this.game.entityManager) return null;

        const enemies = this.game.entityManager.getEntitiesByType('enemy');
        return raycast(origin, direction, maxDistance, enemies, excludeEntities);
    }

    /**
     * Apply damage to entity
     */
    damageEntity(entity, amount, options = {}) {
        if (!entity || !entity.isActive) return false;

        const { source, type, knockback, knockbackCenter } = options;

        // Apply damage
        const damageDealt = entity.takeDamage(amount, source);

        if (damageDealt) {
            // Apply knockback
            if (knockback && knockbackCenter) {
                this.applyKnockback(entity, knockbackCenter, knockback);
            }

            // Update stats
            if (entity.type === 'enemy') {
                this.stats.damageDealt += amount;
            } else if (entity.type === 'character') {
                this.stats.damageTaken += amount;
            }

            // Emit event
            this.emit('damageDealt', {
                target: entity,
                amount,
                source,
                type
            });

            // Check for kill
            if (!entity.isActive && entity.type === 'enemy') {
                this.stats.enemiesKilled++;
                this.emit('enemyKilled', { enemy: entity, source });
            }
        }

        return damageDealt;
    }

    /**
     * Apply knockback to entity
     */
    applyKnockback(entity, fromPosition, multiplier = 1) {
        if (!entity.applyKnockback) return;

        const direction = entity.position.clone()
            .sub(fromPosition)
            .normalize();

        // Set Y to 0 for ground-based knockback
        direction.y = 0;

        const force = this.knockbackSpeed * multiplier;
        entity.applyKnockback(direction, force);
    }

    /**
     * Apply radial push (explosion)
     */
    applyRadialPush(center, radius, damage, source = null) {
        if (!this.game.entityManager) return [];

        const affected = [];
        const centerVec = center instanceof THREE.Vector3
            ? center
            : new THREE.Vector3(center.x, center.y || 0, center.z);

        // Get all entities
        const entities = this.game.entityManager.getEntitiesNear(centerVec, radius);

        for (const entity of entities) {
            if (!entity.isActive) continue;
            if (entity === source) continue;

            const distance = entity.position.distanceTo(centerVec);
            const falloff = 1 - (distance / radius);

            // Apply damage with falloff
            if (damage > 0) {
                this.damageEntity(entity, damage * falloff, {
                    source,
                    type: 'explosion',
                    knockback: 2 * falloff,
                    knockbackCenter: centerVec
                });
            }

            affected.push(entity);
        }

        return affected;
    }

    /**
     * Get distance based on attack type
     */
    getDistanceToEntity(center, entity, type, area) {
        switch (type) {
            case 'circle':
                return entity.position.distanceTo(center);

            case 'cone':
                // Cone-shaped attack
                const toEntity = entity.position.clone().sub(center);
                toEntity.y = 0;
                const distance = toEntity.length();

                if (distance > area.radius) return Infinity;

                // Check if within cone angle
                const direction = new THREE.Vector3(area.directionX || 0, 0, area.directionZ || 1);
                const angle = toEntity.normalize().angleTo(direction);

                if (angle > (area.angle || Math.PI / 4)) return Infinity;

                return distance;

            case 'line':
                // Line/rectangle attack
                const lineStart = new THREE.Vector3(area.startX, 0, area.startZ);
                const lineEnd = new THREE.Vector3(area.endX, 0, area.endZ);
                const lineDir = lineEnd.clone().sub(lineStart).normalize();
                const toPoint = entity.position.clone().sub(lineStart);

                // Project onto line
                const projection = toPoint.dot(lineDir);
                const lineLength = lineStart.distanceTo(lineEnd);

                if (projection < 0 || projection > lineLength) return Infinity;

                // Get perpendicular distance
                const closestPoint = lineStart.clone().add(lineDir.multiplyScalar(projection));
                return entity.position.distanceTo(closestPoint);

            default:
                return entity.position.distanceTo(center);
        }
    }

    /**
     * Get nearest enemy to position
     */
    getNearestEnemy(position, options = {}) {
        const {
            maxDistance = Infinity,
            excludeEntity = null
        } = options;

        return this.game.entityManager?.getNearestEntity(position, {
            type: 'enemy',
            excludeEntity,
            maxDistance
        });
    }

    /**
     * Check line of sight between two positions
     */
    checkLineOfSight(from, to) {
        // Simple distance check for now
        // TODO: Add raycast with obstacles
        return true;
    }

    /**
     * Set attack element buff
     */
    setAttackElement(elementId, duration = 0) {
        this.attackElementBuff = {
            elementId,
            appliedAt: performance.now(),
            duration
        };

        this.emit('attackElementChanged', { elementId, duration });
    }

    /**
     * Clear attack element buff
     */
    clearAttackElement() {
        this.attackElementBuff = null;
        this.emit('attackElementChanged', { elementId: null });
    }

    /**
     * Update (check buff expiration)
     */
    update(deltaTime) {
        // Check attack element buff expiration
        if (this.attackElementBuff && this.attackElementBuff.duration > 0) {
            const elapsed = performance.now() - this.attackElementBuff.appliedAt;
            if (elapsed >= this.attackElementBuff.duration) {
                this.clearAttackElement();
            }
        }
    }

    /**
     * Get combat stats
     */
    getStats() {
        return { ...this.stats };
    }

    /**
     * Reset combat stats
     */
    resetStats() {
        this.stats = {
            damageDealt: 0,
            damageTaken: 0,
            enemiesKilled: 0
        };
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
        this.listeners.clear();
        this.attackElementBuff = null;
    }
}
