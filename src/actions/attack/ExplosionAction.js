/**
 * ExplosionAction - Parameterizable explosion attack
 * 爆発 - Area explosion attack
 *
 * Features:
 * - Configurable radius and knockback
 * - Damage falloff (center = full damage, edge = reduced)
 * - Instant area damage
 * - Explosion particle effects
 */

import * as THREE from 'three';
import { BaseAction } from '../core/BaseAction.js';
import { SphereShape } from '../../combat/CollisionShapes.js';

export class ExplosionAction extends BaseAction {
    constructor(config = {}) {
        super(config);

        // Explosion parameters (all configurable)
        this.radius = config.radius || 40; // Explosion radius
        this.knockback = config.knockback !== undefined ? config.knockback : 2; // Base knockback multiplier
        this.falloff = config.falloff !== undefined ? config.falloff : true; // Apply damage/knockback falloff

        // Combat parameters
        this.damage = config.damage !== undefined ? config.damage : 2;
        this.element = config.element || null;

        // Positioning
        this.offsetX = config.offsetX || 0; // Offset from character position
        this.offsetZ = config.offsetZ || 0;
        this.useGesturePosition = config.useGesturePosition !== undefined ? config.useGesturePosition : false;

        // Animation timing
        this.chargeTime = config.chargeTime || 200; // ms before explosion
        this.recoveryTime = config.recoveryTime || 150; // ms after explosion

        // Visual effects
        this.explosionColor = config.explosionColor || 0xff6600;
        this.showChargeIndicator = config.showChargeIndicator !== undefined ? config.showChargeIndicator : true;
        this.shakeIntensity = config.shakeIntensity || 0.5; // Camera shake intensity

        // State
        this.phase = 'charging'; // 'charging' -> 'exploded' -> 'recovery'
        this.phaseStartTime = 0;
        this.center = null;
        this.chargeIndicator = null;
    }

    execute(character, context, game) {
        super.execute(character, context, game);

        this.phaseStartTime = performance.now();
        this.phase = 'charging';

        // Calculate explosion center
        this.center = this.calculateExplosionCenter(character, context);

        // Show charge indicator
        if (this.showChargeIndicator && game.attackIndicatorManager) {
            const shape = new SphereShape(this.center.clone(), this.radius);

            this.chargeIndicator = game.attackIndicatorManager.create(`explosion_${this.id}`, {
                color: this.explosionColor,
                opacity: 0.3,
                pulseSpeed: 6
            });
            this.chargeIndicator.showShape(shape, { color: this.explosionColor });
        }

        // Create charge particles
        if (game.particleSystem) {
            game.particleSystem.createChargeEffect(
                this.center.clone(),
                this.radius * 0.5,
                this.explosionColor
            );
        }

        console.log(`[ExplosionAction] Explosion charging - radius: ${this.radius}, center: (${this.center.x.toFixed(1)}, ${this.center.z.toFixed(1)})`);
    }

    /**
     * Calculate explosion center position
     */
    calculateExplosionCenter(character, context) {
        let center;

        // Use gesture end position if enabled and available
        if (this.useGesturePosition && context.hasGestureEndPosition) {
            center = context.gestureEndPosition.clone();
        } else {
            // Use character position with offset
            center = character.position.clone();

            // Apply offset based on character facing
            if (this.offsetX !== 0 || this.offsetZ !== 0) {
                let direction;
                if (context.hasGestureDirection) {
                    direction = context.gestureDirection.clone();
                } else if (context.hasMovementDirection) {
                    direction = context.movementDirection.clone();
                } else if (character.lastMoveDirection && character.lastMoveDirection.lengthSq() > 0) {
                    direction = character.lastMoveDirection.clone().normalize();
                } else {
                    direction = new THREE.Vector3(0, 0, 1);
                }

                direction.y = 0;
                direction.normalize();

                // Apply offset in direction's coordinate system
                const offset = direction.clone().multiplyScalar(this.offsetZ);
                const perpendicular = new THREE.Vector3(-direction.z, 0, direction.x).multiplyScalar(this.offsetX);
                center.add(offset).add(perpendicular);
            }
        }

        // Ensure reasonable Y position
        center.y = Math.max(0.5, center.y);

        return center;
    }

    update(deltaTime) {
        if (!this.isActive) return;

        const now = performance.now();
        const phaseElapsed = now - this.phaseStartTime;

        // Phase transitions
        if (this.phase === 'charging' && phaseElapsed >= this.chargeTime) {
            this.explode();
        } else if (this.phase === 'exploded' && phaseElapsed >= 50) {
            // Short delay after explosion before recovery
            this.startRecovery();
        } else if (this.phase === 'recovery' && phaseElapsed >= this.recoveryTime) {
            this.complete();
        }
    }

    /**
     * Trigger explosion
     */
    explode() {
        this.phase = 'exploded';
        this.phaseStartTime = performance.now();

        // Hide charge indicator
        if (this.chargeIndicator && this.game && this.game.attackIndicatorManager) {
            this.game.attackIndicatorManager.remove(`explosion_${this.id}`);
            this.chargeIndicator = null;
        }

        // Perform damage
        this.performExplosionDamage();

        // Create explosion visual effects
        this.createExplosionEffects();

        // Camera shake
        if (this.game && this.game.cameraController && this.shakeIntensity > 0) {
            // TODO: Implement camera shake
            // this.game.cameraController.shake(this.shakeIntensity, 200);
        }

        console.log(`[ExplosionAction] BOOM! Exploded at (${this.center.x.toFixed(1)}, ${this.center.z.toFixed(1)})`);
    }

    /**
     * Perform explosion damage
     */
    performExplosionDamage() {
        if (!this.game || !this.game.combatSystem) return;

        // Create sphere shape
        const shape = new SphereShape(this.center.clone(), this.radius);

        // Get all enemies in range
        const enemies = (this.game && this.game.entityManager) ? this.game.entityManager.getEntitiesByType('enemy') : [];
        const hitEntities = [];

        for (const enemy of enemies) {
            if (!enemy.isActive) continue;

            const distance = enemy.position.distanceTo(this.center);
            if (distance > this.radius) continue;

            // Calculate falloff
            let falloffMultiplier = 1.0;
            if (this.falloff) {
                falloffMultiplier = 1.0 - (distance / this.radius);
                falloffMultiplier = Math.max(0.3, falloffMultiplier); // Min 30% damage at edge
            }

            // Apply damage
            const finalDamage = this.damage * falloffMultiplier;
            const finalKnockback = this.knockback * falloffMultiplier;

            this.game.combatSystem.damageEntity(enemy, finalDamage, {
                source: this.character,
                type: 'explosion',
                knockback: finalKnockback,
                knockbackCenter: this.center
            });

            // Apply element
            if (this.element && this.game && this.game.elementSystem) {
                this.game.elementSystem.applyElement(enemy, this.element, {
                    source: this.character
                });
            }

            hitEntities.push(enemy);
        }

        console.log(`[ExplosionAction] Hit ${hitEntities.length} enemies`);
    }

    /**
     * Create explosion visual effects
     */
    createExplosionEffects() {
        if (!this.game || !this.game.particleSystem) return;

        // Create main explosion burst
        this.game.particleSystem.createExplosion(this.center.clone(), this.radius, this.explosionColor);

        // Create shockwave ring (if particle system supports it)
        // For now, use multiple hit effects in a circle
        const ringCount = 8;
        for (let i = 0; i < ringCount; i++) {
            const angle = (i / ringCount) * Math.PI * 2;
            const offset = new THREE.Vector3(
                Math.cos(angle) * this.radius * 0.7,
                0,
                Math.sin(angle) * this.radius * 0.7
            );
            const ringPos = this.center.clone().add(offset);
            this.game.particleSystem.createHitEffect(ringPos, this.explosionColor);
        }
    }

    /**
     * Start recovery phase
     */
    startRecovery() {
        this.phase = 'recovery';
        this.phaseStartTime = performance.now();
    }

    complete() {
        // Clean up charge indicator
        if (this.chargeIndicator && this.game && this.game.attackIndicatorManager) {
            this.game.attackIndicatorManager.remove(`explosion_${this.id}`);
            this.chargeIndicator = null;
        }

        super.complete();
    }

    checkComplete() {
        return !this.isActive;
    }

    /**
     * Factory methods for common configurations
     */

    /**
     * Create small explosion (quick, close range)
     */
    static createSmallExplosion(config = {}) {
        return new ExplosionAction({
            radius: 25,
            damage: 1.5,
            knockback: 1.5,
            chargeTime: 150,
            ...config
        });
    }

    /**
     * Create large explosion (big area, high damage)
     */
    static createLargeExplosion(config = {}) {
        return new ExplosionAction({
            radius: 60,
            damage: 3,
            knockback: 3,
            chargeTime: 350,
            shakeIntensity: 1.0,
            ...config
        });
    }

    /**
     * Create instant explosion (no charge time)
     */
    static createInstantExplosion(config = {}) {
        return new ExplosionAction({
            radius: 30,
            damage: 1,
            knockback: 1,
            chargeTime: 0,
            showChargeIndicator: false,
            ...config
        });
    }

    /**
     * Create delayed mine (long charge, big explosion)
     */
    static createDelayedMine(config = {}) {
        return new ExplosionAction({
            radius: 45,
            damage: 2.5,
            knockback: 2.5,
            chargeTime: 800,
            useGesturePosition: true,
            ...config
        });
    }

    /**
     * Create cluster bomb (no falloff, consistent damage)
     */
    static createClusterBomb(config = {}) {
        return new ExplosionAction({
            radius: 35,
            damage: 1.5,
            knockback: 1,
            falloff: false,
            chargeTime: 200,
            ...config
        });
    }

    /**
     * Create forward explosion (offset in front of character)
     */
    static createForwardExplosion(config = {}) {
        return new ExplosionAction({
            radius: 35,
            damage: 2,
            knockback: 2,
            offsetZ: 30, // 30 units forward
            chargeTime: 180,
            ...config
        });
    }
}
