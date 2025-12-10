/**
 * EntityManager - Manages all game entities
 * Handles spawning, updates, collision, and cleanup
 */

import * as THREE from 'three';
import { Entity } from './Entity.js';
import { ModelFactory } from './ModelFactory.js';
import { EnemyController } from '../character/AIController.js';

export class EntityManager {
    constructor(game) {
        this.game = game;
        this.scene = game.scene;
        this.terrainManager = game.terrainManager;

        // Entity collections
        this.entities = new Map();
        this.entitiesByType = new Map();

        // Player reference
        this.player = null;

        // Model factory
        this.modelFactory = new ModelFactory();

        // Spatial partitioning (simple grid)
        this.spatialGrid = new Map();
        this.gridSize = 100;

        // Update optimization
        this.activeRadius = 500; // Only update entities within this radius of player
    }

    /**
     * Add entity to manager
     */
    addEntity(entity) {
        // Initialize entity
        entity.init(this.game);

        // Store in collections
        this.entities.set(entity.id, entity);

        // Store by type
        if (!this.entitiesByType.has(entity.type)) {
            this.entitiesByType.set(entity.type, new Set());
        }
        this.entitiesByType.get(entity.type).add(entity);

        // Update spatial grid
        this.updateSpatialGrid(entity);

        return entity;
    }

    /**
     * Remove entity from manager
     */
    removeEntity(entity) {
        if (!entity) return;

        const id = typeof entity === 'string' ? entity : entity.id;
        const ent = this.entities.get(id);

        if (ent) {
            // Remove from type collection
            const typeSet = this.entitiesByType.get(ent.type);
            if (typeSet) {
                typeSet.delete(ent);
            }

            // Remove from spatial grid
            this.removeFromSpatialGrid(ent);

            // Destroy entity
            ent.destroy();

            // Remove from main collection
            this.entities.delete(id);
        }
    }

    /**
     * Get entity by ID
     */
    getEntity(id) {
        return this.entities.get(id);
    }

    /**
     * Get all entities of type
     */
    getEntitiesByType(type) {
        return Array.from(this.entitiesByType.get(type) || []);
    }

    /**
     * Get entities near position
     */
    getEntitiesNear(position, radius) {
        const results = [];

        // Get grid cells to check
        const minX = Math.floor((position.x - radius) / this.gridSize);
        const maxX = Math.floor((position.x + radius) / this.gridSize);
        const minZ = Math.floor((position.z - radius) / this.gridSize);
        const maxZ = Math.floor((position.z + radius) / this.gridSize);

        for (let x = minX; x <= maxX; x++) {
            for (let z = minZ; z <= maxZ; z++) {
                const key = `${x},${z}`;
                const cell = this.spatialGrid.get(key);
                if (cell) {
                    for (const entity of cell) {
                        const dist = entity.position.distanceTo(position);
                        if (dist <= radius) {
                            results.push({ entity, distance: dist });
                        }
                    }
                }
            }
        }

        // Sort by distance
        results.sort((a, b) => a.distance - b.distance);

        return results.map(r => r.entity);
    }

    /**
     * Get nearest entity to position
     */
    getNearestEntity(position, options = {}) {
        const {
            type = null,
            excludeEntity = null,
            maxDistance = Infinity
        } = options;

        let nearest = null;
        let nearestDistance = maxDistance;

        const entities = type
            ? this.getEntitiesByType(type)
            : Array.from(this.entities.values());

        for (const entity of entities) {
            if (entity === excludeEntity) continue;
            if (!entity.isActive) continue;

            const dist = entity.position.distanceTo(position);
            if (dist < nearestDistance) {
                nearestDistance = dist;
                nearest = entity;
            }
        }

        return nearest;
    }

    /**
     * Update spatial grid for entity
     */
    updateSpatialGrid(entity) {
        // Remove from old cell
        this.removeFromSpatialGrid(entity);

        // Add to new cell
        const x = Math.floor(entity.position.x / this.gridSize);
        const z = Math.floor(entity.position.z / this.gridSize);
        const key = `${x},${z}`;

        if (!this.spatialGrid.has(key)) {
            this.spatialGrid.set(key, new Set());
        }
        this.spatialGrid.get(key).add(entity);

        entity._gridKey = key;
    }

    /**
     * Remove entity from spatial grid
     */
    removeFromSpatialGrid(entity) {
        if (entity._gridKey) {
            const cell = this.spatialGrid.get(entity._gridKey);
            if (cell) {
                cell.delete(entity);
            }
        }
    }

    /**
     * Set player entity
     */
    setPlayer(player) {
        this.player = player;
        this.addEntity(player);
    }

    /**
     * Spawn enemy at position
     */
    spawnEnemy(type, position, options = {}) {
        const enemy = new EnemyController({
            type: 'enemy',
            enemyType: type,
            position: position,
            ...options
        });

        // Create model
        const model = this.modelFactory.createEnemy(type, options);
        enemy.setMesh(model);

        this.addEntity(enemy);

        return enemy;
    }

    /**
     * Main update loop
     */
    update(deltaTime) {
        const playerPos = this.player?.position || new THREE.Vector3();

        for (const [id, entity] of this.entities) {
            // Skip inactive entities
            if (!entity.isActive) continue;

            // Distance-based update optimization
            const distance = entity.position.distanceTo(playerPos);

            if (distance < this.activeRadius) {
                // Full update
                entity.update(deltaTime);

                // Update spatial grid
                this.updateSpatialGrid(entity);
            } else if (distance < this.activeRadius * 2) {
                // Reduced update (e.g., only AI decisions, not animations)
                if (entity.reducedUpdate) {
                    entity.reducedUpdate(deltaTime);
                }
            }
            // Entities outside 2x radius are dormant
        }

        // Handle collisions
        this.handleCollisions();

        // Cleanup destroyed entities
        this.cleanupDestroyedEntities();
    }

    /**
     * Handle entity-entity collisions
     */
    handleCollisions() {
        if (!this.player || !this.player.isActive) return;

        // Check player against enemies
        const nearbyEntities = this.getEntitiesNear(this.player.position, 20);

        for (const entity of nearbyEntities) {
            if (entity === this.player) continue;
            if (!entity.isActive) continue;

            if (this.player.checkCollision(entity)) {
                // Trigger collision callbacks
                if (entity.onCollideWithPlayer) {
                    entity.onCollideWithPlayer(this.player);
                }
            }
        }
    }

    /**
     * Remove destroyed entities
     */
    cleanupDestroyedEntities() {
        const toRemove = [];

        for (const [id, entity] of this.entities) {
            if (entity.isDestroyed) {
                toRemove.push(id);
            }
        }

        for (const id of toRemove) {
            this.removeEntity(id);
        }
    }

    /**
     * Count active entities
     */
    getActiveCount() {
        let count = 0;
        for (const entity of this.entities.values()) {
            if (entity.isActive) count++;
        }
        return count;
    }

    /**
     * Count entities by type
     */
    getCountByType(type) {
        const typeSet = this.entitiesByType.get(type);
        return typeSet ? typeSet.size : 0;
    }

    /**
     * Clear all entities except player
     */
    clearAllExceptPlayer() {
        const toRemove = [];

        for (const [id, entity] of this.entities) {
            if (entity !== this.player) {
                toRemove.push(id);
            }
        }

        for (const id of toRemove) {
            this.removeEntity(id);
        }
    }

    /**
     * Dispose all entities
     */
    dispose() {
        for (const entity of this.entities.values()) {
            entity.destroy();
        }

        this.entities.clear();
        this.entitiesByType.clear();
        this.spatialGrid.clear();
        this.player = null;

        this.modelFactory.dispose();
    }
}
