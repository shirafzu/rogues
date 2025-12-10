/**
 * SpinAttackAction - Spinning attack
 * 振り回し - Continuous 360° spin with rotating hitbox
 *
 * Features:
 * - Continuously rotating hitbox
 * - Can move while spinning
 * - Multiple damage ticks as player spins
 */

import * as THREE from 'three';
import { BaseAction } from '../core/BaseAction.js';
import { ArcShape } from '../../combat/CollisionShapes.js';

export class SpinAttackAction extends BaseAction {
    constructor(config = {}) {
        super(config);

        // Spin parameters
        this.radius = config.radius || 35; // Attack radius
        this.arcAngle = config.arcAngle || Math.PI / 2; // 90° arc that rotates
        this.spinDuration = config.spinDuration || 600; // Total spin time (ms)
        this.rotationsPerSpin = config.rotationsPerSpin || 1.5; // Number of full rotations
        this.damageTickRate = config.damageTickRate || 100; // Damage tick interval (ms)

        // Combat parameters
        this.damagePerTick = config.damagePerTick !== undefined ? config.damagePerTick : 0.4;
        this.knockback = config.knockback !== undefined ? config.knockback : 0.3;
        this.element = config.element || null;

        // Movement during spin
        this.allowMovement = config.allowMovement !== undefined ? config.allowMovement : true;
        this.movementSpeed = config.movementSpeed || 0.5; // Multiplier for movement speed

        // Visual effects
        this.spinColor = config.spinColor || 0x00ffff;
        this.showTrail = config.showTrail !== undefined ? config.showTrail : true;

        // State
        this.phase = 'windup'; // 'windup' -> 'spinning' -> 'recovery'
        this.phaseStartTime = 0;
        this.spinStartTime = 0;
        this.currentRotation = 0; // Current rotation angle (radians)
        this.lastTickTime = 0;
        this.hitEntitiesThisTick = new Set();
        this.shape = null;
        this.trail = null;
        this.spinMeshes = []; // Visual effect meshes

        // Timing
        this.windupTime = config.windupTime || 150;
        this.recoveryTime = config.recoveryTime || 200;
    }

    execute(character, context, game) {
        super.execute(character, context, game);

        this.phaseStartTime = performance.now();
        this.phase = 'windup';
        this.currentRotation = 0;
        this.hitEntitiesThisTick.clear();

        // Get initial direction
        let baseDirection;
        if (context.hasGestureDirection) {
            baseDirection = context.gestureDirection.clone();
        } else if (context.hasMovementDirection) {
            baseDirection = context.movementDirection.clone();
        } else if (character.lastMoveDirection && character.lastMoveDirection.lengthSq() > 0) {
            baseDirection = character.lastMoveDirection.clone().normalize();
        } else {
            baseDirection = new THREE.Vector3(0, 0, 1);
        }
        baseDirection.y = 0;
        baseDirection.normalize();
        this.initialDirection = baseDirection;

        // Create trail if enabled
        if (this.showTrail && game.trailManager) {
            this.trail = game.trailManager.create(`spin_${this.id}`, {
                fadeTime: 400,
                segmentInterval: 40,
                maxSegments: 20,
                trailWidth: this.radius * 0.15,
                color: this.spinColor,
                style: 'ribbon'
            });
        }

        console.log(`[SpinAttackAction] Spin attack started - ${this.rotationsPerSpin} rotations over ${this.spinDuration}ms`);
    }

    update(deltaTime) {
        if (!this.isActive) return;

        const now = performance.now();
        const phaseElapsed = now - this.phaseStartTime;

        // Phase transitions
        if (this.phase === 'windup' && phaseElapsed >= this.windupTime) {
            this.startSpinning();
        } else if (this.phase === 'spinning') {
            const spinElapsed = now - this.spinStartTime;
            if (spinElapsed >= this.spinDuration) {
                this.startRecovery();
            } else {
                this.updateSpinning(deltaTime, spinElapsed);
            }
        } else if (this.phase === 'recovery' && phaseElapsed >= this.recoveryTime) {
            this.complete();
        }
    }

    /**
     * Start spinning phase
     */
    startSpinning() {
        this.phase = 'spinning';
        this.phaseStartTime = performance.now();
        this.spinStartTime = this.phaseStartTime;
        this.lastTickTime = this.spinStartTime;
        this.currentRotation = 0;

        // Start trail
        if (this.trail) {
            const trailPos = this.character.position.clone();
            trailPos.y += 1;
            trailPos.add(this.initialDirection.clone().multiplyScalar(this.radius * 0.7));
            this.trail.start({ position: trailPos });
        }

        console.log(`[SpinAttackAction] Spinning started`);
    }

    /**
     * Update spinning
     */
    updateSpinning(deltaTime, spinElapsed) {
        // Calculate current rotation
        const rotationProgress = spinElapsed / this.spinDuration;
        this.currentRotation = rotationProgress * this.rotationsPerSpin * Math.PI * 2;

        // Update hitbox direction
        const currentDirection = this.initialDirection.clone()
            .applyAxisAngle(new THREE.Vector3(0, 1, 0), this.currentRotation);

        // Create/update shape
        const center = this.character.position.clone();
        center.y += 1;

        this.shape = new ArcShape(
            center,
            currentDirection,
            this.radius,
            this.arcAngle
        );

        // Update trail position
        if (this.trail) {
            const trailPos = center.clone();
            trailPos.add(currentDirection.clone().multiplyScalar(this.radius * 0.7));
            this.trail.addSegment(trailPos);
        }

        // Tick-based damage
        const now = performance.now();
        const tickElapsed = now - this.lastTickTime;
        if (tickElapsed >= this.damageTickRate) {
            this.performDamageTick();
            this.lastTickTime = now;
            this.hitEntitiesThisTick.clear();
        }

        // Create spin particles
        if (this.game && this.game.particleSystem && Math.random() < 0.3) {
            const particlePos = center.clone().add(
                currentDirection.clone().multiplyScalar(this.radius * (0.5 + Math.random() * 0.5))
            );
            this.game.particleSystem.createHitEffect(particlePos, this.spinColor);
        }
    }

    /**
     * Perform damage tick
     */
    performDamageTick() {
        if (!this.game || !this.game.combatSystem || !this.shape) return;

        // Perform collision detection
        const hits = this.game.combatSystem.handleShapeAttack(this.shape, {
            damage: this.damagePerTick,
            knockback: this.knockback,
            element: this.element,
            source: this.character,
            excludeEntities: this.hitEntitiesThisTick,
            targetType: 'enemy'
        });

        // Track hits this tick
        for (const hit of hits) {
            this.hitEntitiesThisTick.add(hit);
        }
    }

    /**
     * Start recovery phase
     */
    startRecovery() {
        this.phase = 'recovery';
        this.phaseStartTime = performance.now();

        // Stop trail
        if (this.trail) {
            this.trail.stop();
        }

        console.log(`[SpinAttackAction] Recovery phase`);
    }

    complete() {
        // Clean up trail
        if (this.trail && this.game && this.game.trailManager) {
            this.trail.stop();
            // Trail manager will clean up faded trail automatically
        }

        super.complete();
    }

    checkComplete() {
        return !this.isActive;
    }

    /**
     * Factory methods
     */

    /**
     * Create standard spin attack
     */
    static createStandard(config = {}) {
        return new SpinAttackAction({
            radius: 35,
            spinDuration: 600,
            rotationsPerSpin: 1.5,
            damagePerTick: 0.4,
            damageTickRate: 100,
            ...config
        });
    }

    /**
     * Create fast spin (quick rotation, less damage)
     */
    static createFast(config = {}) {
        return new SpinAttackAction({
            radius: 30,
            spinDuration: 400,
            rotationsPerSpin: 2,
            damagePerTick: 0.3,
            damageTickRate: 80,
            windupTime: 100,
            ...config
        });
    }

    /**
     * Create heavy spin (slow rotation, more damage)
     */
    static createHeavy(config = {}) {
        return new SpinAttackAction({
            radius: 40,
            spinDuration: 900,
            rotationsPerSpin: 1,
            damagePerTick: 0.7,
            knockback: 0.6,
            damageTickRate: 120,
            windupTime: 200,
            ...config
        });
    }

    /**
     * Create whirlwind (many rotations, mobile)
     */
    static createWhirlwind(config = {}) {
        return new SpinAttackAction({
            radius: 32,
            spinDuration: 1000,
            rotationsPerSpin: 3,
            damagePerTick: 0.3,
            damageTickRate: 90,
            allowMovement: true,
            movementSpeed: 0.7,
            ...config
        });
    }
}
