/**
 * Entity - Base class for all game entities
 * Characters, enemies, NPCs, interactables
 */

import * as THREE from 'three';

export class Entity {
    constructor(options = {}) {
        // Identity
        this.id = options.id || `entity_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        this.type = options.type || 'entity';
        this.name = options.name || 'Unknown';

        // Transform
        this.position = new THREE.Vector3();
        this.rotation = new THREE.Euler();
        this.scale = new THREE.Vector3(1, 1, 1);

        // 3D representation
        this.mesh = null;
        this.group = new THREE.Group();
        this.group.userData.entity = this;

        // Physics
        this.velocity = new THREE.Vector3();
        this.acceleration = new THREE.Vector3();
        this.mass = options.mass || 1;
        this.friction = options.friction || 0.9;
        this.maxSpeed = options.maxSpeed || 50;

        // State
        this.isActive = true;
        this.isDestroyed = false;

        // Stats
        this.hp = options.hp || 100;
        this.maxHp = options.maxHp || this.hp;

        // Collision
        this.collisionRadius = options.collisionRadius || 1;
        this.collisionHeight = options.collisionHeight || 2;

        // References
        this.scene = null;
        this.game = null;

        // Callbacks
        this.callbacks = {
            onDamage: null,
            onDeath: null,
            onDestroy: null,
            ...options.callbacks
        };

        // Initialize position if provided
        if (options.position) {
            this.setPosition(options.position.x, options.position.y, options.position.z);
        }
    }

    /**
     * Initialize entity with game reference
     */
    init(game) {
        this.game = game;
        this.scene = game.scene;

        if (this.mesh) {
            this.group.add(this.mesh);
        }

        this.scene.add(this.group);
    }

    /**
     * Set position
     */
    setPosition(x, y, z) {
        this.position.set(x, y, z);
        this.group.position.copy(this.position);
    }

    /**
     * Get position (returns copy)
     */
    getPosition() {
        return this.position.clone();
    }

    /**
     * Set rotation (y-axis for facing direction)
     */
    setRotation(y) {
        this.rotation.y = y;
        this.group.rotation.y = y;
    }

    /**
     * Get facing direction as Vector3
     */
    getFacingDirection() {
        return new THREE.Vector3(
            Math.sin(this.rotation.y),
            0,
            Math.cos(this.rotation.y)
        );
    }

    /**
     * Look at position
     */
    lookAt(targetPosition) {
        const direction = new THREE.Vector3()
            .subVectors(targetPosition, this.position)
            .normalize();

        if (direction.lengthSq() > 0.001) {
            this.rotation.y = Math.atan2(direction.x, direction.z);
            this.group.rotation.y = this.rotation.y;
        }
    }

    /**
     * Apply force to entity
     */
    applyForce(force) {
        this.acceleration.add(force.clone().divideScalar(this.mass));
    }

    /**
     * Set velocity directly
     */
    setVelocity(x, y, z) {
        this.velocity.set(x, y, z);
    }

    /**
     * Main update loop
     */
    update(deltaTime) {
        if (!this.isActive || this.isDestroyed) return;

        // Apply acceleration to velocity
        this.velocity.add(this.acceleration.clone().multiplyScalar(deltaTime));

        // Apply friction
        this.velocity.multiplyScalar(this.friction);

        // Clamp to max speed
        if (this.velocity.length() > this.maxSpeed) {
            this.velocity.normalize().multiplyScalar(this.maxSpeed);
        }

        // Update position
        this.position.add(this.velocity.clone().multiplyScalar(deltaTime));

        // Update mesh position
        this.group.position.copy(this.position);

        // Reset acceleration
        this.acceleration.set(0, 0, 0);
    }

    /**
     * Take damage
     */
    takeDamage(amount, source = null) {
        if (this.isDestroyed) return false;

        this.hp = Math.max(0, this.hp - amount);

        if (this.callbacks.onDamage) {
            this.callbacks.onDamage(amount, source, this);
        }

        if (this.hp <= 0) {
            this.die();
        }

        return true;
    }

    /**
     * Heal entity
     */
    heal(amount) {
        this.hp = Math.min(this.maxHp, this.hp + amount);
    }

    /**
     * Die (called when HP reaches 0)
     */
    die() {
        if (this.isDestroyed) return;

        this.isActive = false;

        if (this.callbacks.onDeath) {
            this.callbacks.onDeath(this);
        }
    }

    /**
     * Revive entity
     */
    revive(hpPercent = 1) {
        this.hp = this.maxHp * hpPercent;
        this.isActive = true;
        this.isDestroyed = false;
    }

    /**
     * Check collision with another entity
     */
    checkCollision(other) {
        if (!other || other === this) return false;

        const dx = this.position.x - other.position.x;
        const dz = this.position.z - other.position.z;
        const distance = Math.sqrt(dx * dx + dz * dz);

        return distance < (this.collisionRadius + other.collisionRadius);
    }

    /**
     * Get distance to another entity or position
     */
    distanceTo(target) {
        if (target instanceof Entity) {
            return this.position.distanceTo(target.position);
        } else if (target instanceof THREE.Vector3) {
            return this.position.distanceTo(target);
        }
        return Infinity;
    }

    /**
     * Check if entity is within range
     */
    isInRange(target, range) {
        return this.distanceTo(target) <= range;
    }

    /**
     * Set visibility
     */
    setVisible(visible) {
        this.group.visible = visible;
    }

    /**
     * Destroy entity
     */
    destroy() {
        if (this.isDestroyed) return;

        this.isDestroyed = true;
        this.isActive = false;

        if (this.callbacks.onDestroy) {
            this.callbacks.onDestroy(this);
        }

        // Remove from scene
        if (this.scene) {
            this.scene.remove(this.group);
        }

        // Dispose geometry and materials
        this.group.traverse((child) => {
            if (child.geometry) {
                child.geometry.dispose();
            }
            if (child.material) {
                if (Array.isArray(child.material)) {
                    child.material.forEach(m => m.dispose());
                } else {
                    child.material.dispose();
                }
            }
        });
    }
}
