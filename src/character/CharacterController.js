/**
 * CharacterController - Main character controller
 * Manages player input, movement, stats, and abilities
 */

import * as THREE from 'three';
import { Entity } from '../entities/Entity.js';
import { MovementController } from './MovementController.js';
import { GestureDetector } from '../input/GestureDetector.js';
import { GestureType } from '../input/GestureTypes.js';

export class CharacterController extends Entity {
    constructor(options = {}) {
        super({
            type: 'character',
            name: options.name || 'Player',
            hp: options.hp || 100,
            maxHp: options.maxHp || 100,
            maxSpeed: options.maxSpeed || 50,
            collisionRadius: options.collisionRadius || 1,
            ...options
        });

        // Movement
        this.moveSpeed = options.moveSpeed || 50;
        this.baseMoveSpeed = this.moveSpeed;
        this.movementSpeedMultiplier = 1;
        this.movementController = null;

        // Facing direction
        this.facingDirection = new THREE.Vector3(0, 0, 1);

        // Input state
        this.inputState = {
            moveDirection: new THREE.Vector3(),
            isMoving: false,
            pointerDown: false,
            pointerPosition: new THREE.Vector2(),
            pointerStartPosition: new THREE.Vector2(),
            pointerStartTime: 0
        };

        // Combat state
        this.isInvincible = false;
        this.invincibleUntil = 0;
        this.damageCooldown = 500; // ms

        // Action state
        this.gestureDetector = null;
        this.equipmentManager = null; // Managed by Game, set via init

        // Status effects
        this.statusEffects = new Map();

        // Animation state
        this.animationState = 'idle';

        // References
        this.terrainManager = null;
        this.combatSystem = null;

        // Callbacks
        this.callbacks = {
            onHpChanged: null,
            onDeath: null,
            onDamage: null,
            onMove: null,
            onAbilityUse: null,
            ...options.callbacks
        };
    }

    /**
     * Initialize with game reference
     */
    init(game) {
        super.init(game);

        this.terrainManager = game.terrainManager;

        // Initialize movement controller
        this.movementController = new MovementController(this, {
            type: 'basic',
            speed: this.moveSpeed
        });

        // Initialize gesture detector
        if (game.inputManager && game.cameraController) {
            this.gestureDetector = new GestureDetector(game.inputManager, {
                character: this,
                enableDebugLog: false
            });

            // Initialize with camera and terrain
            this.gestureDetector.init(game.cameraController.camera, game.terrainManager);

            // Listen to gesture events
            this.gestureDetector.addEventListener('gesture', this.onGesture.bind(this));

            console.log('[CharacterController] Gesture detector initialized');
        }

        // Equipment manager will be set by Game after initialization
        // Access via this.game.equipmentManager
    }

    /**
     * Set equipment manager (called by Game)
     */
    setEquipmentManager(equipmentManager) {
        this.equipmentManager = equipmentManager;
    }

    /**
     * Handle gesture event
     */
    onGesture(event) {
        const gestureData = event.detail;

        console.log(`[CharacterController] Gesture detected: ${gestureData.type}`);

        // Convert FINAL_SWIPE to SWIPE for now (until dodge is implemented)
        // This allows swipe actions to work with the weapon rotation system
        let gestureType = gestureData.type;
        if (gestureData.type === GestureType.FINAL_SWIPE) {
            console.log('[CharacterController] Final swipe detected, treating as SWIPE');
            gestureType = GestureType.SWIPE;
        }

        // Use equipment manager to execute action for gesture
        if (this.game && this.game.equipmentManager) {
            const action = this.game.equipmentManager.executeActionForGesture(
                gestureType,
                gestureData
            );

            if (action) {
                console.log(`[CharacterController] Action executed via EquipmentManager`);
            }
        } else {
            console.warn('[CharacterController] EquipmentManager not available');
        }
    }

    /**
     * Set mesh for character
     */
    setMesh(mesh) {
        if (this.mesh) {
            this.group.remove(this.mesh);
        }
        this.mesh = mesh;
        this.group.add(this.mesh);
    }

    /**
     * Handle movement input
     */
    setMoveInput(direction) {
        if (direction.lengthSq() > 0) {
            this.inputState.moveDirection.copy(direction).normalize();
            this.inputState.isMoving = true;
        } else {
            this.inputState.moveDirection.set(0, 0, 0);
            this.inputState.isMoving = false;
        }
    }

    /**
     * Main update loop
     */
    update(deltaTime) {
        if (!this.isActive || this.isDestroyed) return;

        const now = performance.now();

        // Update invincibility
        if (this.isInvincible && now > this.invincibleUntil) {
            this.isInvincible = false;
        }

        // Update movement
        if (this.movementController && !this.isMovementBlocked()) {
            this.movementController.update(deltaTime);
        }

        // Update facing direction based on velocity
        if (this.velocity.lengthSq() > 0.1) {
            this.facingDirection.copy(this.velocity).normalize();
            this.lookAt(this.position.clone().add(this.facingDirection));
        }

        // Update position with terrain height
        if (this.terrainManager) {
            const groundHeight = this.terrainManager.getHeightAt(
                this.position.x,
                this.position.z
            );
            this.position.y = groundHeight + 1.5;
        }

        // Update group position
        this.group.position.copy(this.position);

        // Update status effects
        this.updateStatusEffects(deltaTime);

        // Update animation state
        this.updateAnimationState();

        // Trigger move callback
        if (this.inputState.isMoving && this.callbacks.onMove) {
            this.callbacks.onMove(this.position, this.velocity);
        }
    }

    /**
     * Check if movement is blocked by active actions
     */
    isMovementBlocked() {
        // Check if equipment manager has active actions that block movement
        if (this.game && this.game.equipmentManager) {
            for (const action of this.game.equipmentManager.activeActions) {
                if (action.blocksMovement && action.blocksMovement()) {
                    return true;
                }
            }
        }

        return false;
    }

    /**
     * Update animation state based on current action
     */
    updateAnimationState() {
        // Check if any actions are active
        if (this.game && this.game.equipmentManager && this.game.equipmentManager.isPerformingAction()) {
            this.animationState = 'action';
        } else if (this.inputState.isMoving && this.velocity.lengthSq() > 1) {
            this.animationState = 'walk';
        } else {
            this.animationState = 'idle';
        }
    }

    /**
     * Update status effects
     */
    updateStatusEffects(deltaTime) {
        const now = performance.now();

        for (const [effectId, effect] of this.statusEffects) {
            // Check expiration
            if (effect.expiresAt && now >= effect.expiresAt) {
                this.removeStatusEffect(effectId);
                continue;
            }

            // Apply periodic effect
            if (effect.onTick) {
                effect.tickTimer = (effect.tickTimer || 0) + deltaTime * 1000;
                if (effect.tickTimer >= effect.tickInterval) {
                    effect.onTick(this, effect);
                    effect.tickTimer = 0;
                }
            }
        }
    }

    /**
     * Apply status effect
     */
    applyStatusEffect(effect) {
        const { id, duration, ...rest } = effect;

        const effectData = {
            ...rest,
            appliedAt: performance.now(),
            expiresAt: duration ? performance.now() + duration : null
        };

        // Apply effect
        if (effect.onApply) {
            effect.onApply(this, effectData);
        }

        this.statusEffects.set(id, effectData);
    }

    /**
     * Remove status effect
     */
    removeStatusEffect(effectId) {
        const effect = this.statusEffects.get(effectId);
        if (effect) {
            if (effect.onRemove) {
                effect.onRemove(this, effect);
            }
            this.statusEffects.delete(effectId);
        }
    }

    /**
     * Take damage (override Entity method)
     */
    takeDamage(amount, source = null) {
        const now = performance.now();

        // Check invincibility
        if (this.isInvincible) {
            return false;
        }

        // Apply damage
        const actualDamage = this.calculateDamage(amount, source);
        this.hp = Math.max(0, this.hp - actualDamage);

        // Set invincibility frame
        this.isInvincible = true;
        this.invincibleUntil = now + this.damageCooldown;

        // Flash effect
        this.flashDamage();

        // Callbacks
        if (this.callbacks.onDamage) {
            this.callbacks.onDamage(actualDamage, source, this);
        }

        if (this.callbacks.onHpChanged) {
            this.callbacks.onHpChanged(this.hp, this.maxHp);
        }

        // Death check
        if (this.hp <= 0) {
            this.die();
        }

        return true;
    }

    /**
     * Calculate actual damage after modifiers
     */
    calculateDamage(baseDamage, source) {
        let damage = baseDamage;

        // Apply defense from status effects
        for (const [id, effect] of this.statusEffects) {
            if (effect.damageReduction) {
                damage *= (1 - effect.damageReduction);
            }
        }

        return Math.max(1, Math.floor(damage));
    }

    /**
     * Visual damage flash effect
     */
    flashDamage() {
        if (!this.mesh) return;

        // Store original colors
        const originalColors = [];
        this.mesh.traverse(child => {
            if (child.material && child.material.color) {
                originalColors.push({
                    mesh: child,
                    color: child.material.color.clone()
                });
                child.material.color.setHex(0xff0000);
            }
        });

        // Restore after delay
        setTimeout(() => {
            originalColors.forEach(({ mesh, color }) => {
                if (mesh.material) {
                    mesh.material.color.copy(color);
                }
            });
        }, 100);
    }

    /**
     * Heal (override Entity method)
     */
    heal(amount) {
        const oldHp = this.hp;
        this.hp = Math.min(this.maxHp, this.hp + amount);

        if (this.callbacks.onHpChanged && this.hp !== oldHp) {
            this.callbacks.onHpChanged(this.hp, this.maxHp);
        }
    }

    /**
     * Die (override Entity method)
     */
    die() {
        if (this.isDestroyed) return;

        this.isActive = false;

        // Clear status effects
        for (const [id, effect] of this.statusEffects) {
            this.removeStatusEffect(id);
        }

        if (this.callbacks.onDeath) {
            this.callbacks.onDeath(this);
        }
    }

    /**
     * Revive (override Entity method)
     */
    revive(hpPercent = 1) {
        this.hp = Math.floor(this.maxHp * hpPercent);
        this.isActive = true;
        this.isDestroyed = false;
        this.isInvincible = false;

        if (this.callbacks.onHpChanged) {
            this.callbacks.onHpChanged(this.hp, this.maxHp);
        }
    }

    /**
     * Set movement speed multiplier
     */
    setMovementSpeedMultiplier(multiplier) {
        this.movementSpeedMultiplier = Math.max(0.2, Math.min(2, multiplier));
        this.moveSpeed = this.baseMoveSpeed * this.movementSpeedMultiplier;

        if (this.movementController) {
            this.movementController.setSpeed(this.moveSpeed);
        }
    }

    /**
     * Get effective movement speed
     */
    getEffectiveSpeed() {
        return this.moveSpeed;
    }

    /**
     * Teleport to position
     */
    teleportTo(x, y, z) {
        if (y === undefined && this.terrainManager) {
            y = this.terrainManager.getHeightAt(x, z) + 1.5;
        }

        this.position.set(x, y, z);
        this.group.position.copy(this.position);
        this.velocity.set(0, 0, 0);
    }

    /**
     * Apply knockback
     */
    applyKnockback(direction, force) {
        const knockback = direction.clone().normalize().multiplyScalar(force);
        this.velocity.add(knockback);
    }

    /**
     * Get stats summary
     */
    getStats() {
        return {
            hp: this.hp,
            maxHp: this.maxHp,
            moveSpeed: this.moveSpeed,
            position: this.position.clone(),
            isInvincible: this.isInvincible,
            statusEffects: Array.from(this.statusEffects.keys())
        };
    }

    /**
     * Cleanup
     */
    destroy() {
        // Dispose gesture detector
        if (this.gestureDetector) {
            this.gestureDetector.dispose();
            this.gestureDetector = null;
        }

        // Clear status effects
        this.statusEffects.clear();

        // Destroy movement controller
        if (this.movementController) {
            this.movementController.destroy();
        }

        // Note: EquipmentManager is owned by Game and will be disposed there

        super.destroy();
    }
}
