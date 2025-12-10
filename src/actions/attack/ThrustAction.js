/**
 * ThrustAction - Parameterizable thrust/stab attack
 * 刺突 - Forward stabbing attack
 *
 * Features:
 * - Configurable length and width
 * - Multiple shape types (line, capsule)
 * - Fast, focused forward attack
 * - Beam-like visual effect
 */

import * as THREE from 'three';
import { BaseAction } from '../core/BaseAction.js';
import { CapsuleShape, LineShape } from '../../combat/CollisionShapes.js';

export class ThrustAction extends BaseAction {
    constructor(config = {}) {
        super(config);

        // Attack parameters (all configurable)
        this.length = config.length || 40; // Forward reach distance
        this.width = config.width || 5; // Thickness of thrust
        this.shapeType = config.shapeType || 'capsule'; // 'capsule' or 'line'

        // Combat parameters
        this.damage = config.damage !== undefined ? config.damage : 1;
        this.knockback = config.knockback !== undefined ? config.knockback : 0.5;
        this.element = config.element || null;
        this.piercing = config.piercing !== undefined ? config.piercing : false; // Can hit multiple enemies

        // Animation timing
        this.windupTime = config.windupTime || 80; // ms before attack starts
        this.activeTime = config.activeTime || 120; // ms of active hitbox
        this.recoveryTime = config.recoveryTime || 150; // ms after attack

        // Visual effects
        this.showIndicator = config.showIndicator !== undefined ? config.showIndicator : true;
        this.thrustColor = config.thrustColor || 0xff6600;

        // State
        this.phase = 'windup'; // 'windup' -> 'active' -> 'recovery'
        this.phaseStartTime = 0;
        this.hitEntities = new Set(); // Track hits to prevent multi-hit (unless piercing)
        this.shape = null;
        this.indicator = null;
    }

    execute(character, context, game) {
        super.execute(character, context, game);

        this.phaseStartTime = performance.now();
        this.phase = 'windup';
        this.hitEntities.clear();

        // Get thrust direction
        const thrustDir = this.calculateThrustDirection(character, context);
        this.currentDirection = thrustDir;

        // Create collision shape
        const startPos = character.position.clone();
        startPos.y += 1; // Center height

        const endPos = startPos.clone().add(thrustDir.clone().multiplyScalar(this.length));

        // Create shape based on type
        if (this.shapeType === 'capsule') {
            this.shape = new CapsuleShape(startPos, endPos, this.width);
        } else {
            this.shape = new LineShape(startPos, endPos, this.width);
        }

        // Show attack indicator during windup
        if (this.showIndicator && game.attackIndicatorManager) {
            this.indicator = game.attackIndicatorManager.create(`thrust_${this.id}`, {
                color: this.thrustColor,
                opacity: 0.3,
                pulseSpeed: 4
            });
            this.indicator.showShape(this.shape, { color: this.thrustColor });
        }

        console.log(`[ThrustAction] Thrust started - length: ${this.length}, width: ${this.width}, shape: ${this.shapeType}`);
    }

    /**
     * Calculate thrust direction based on character facing and context
     */
    calculateThrustDirection(character, context) {
        let direction;

        // Get direction from context (prioritizes gesture direction)
        if (context.hasGestureDirection) {
            direction = context.gestureDirection.clone();
        } else if (context.hasMovementDirection) {
            direction = context.movementDirection.clone();
        } else if (character.lastMoveDirection && character.lastMoveDirection.lengthSq() > 0) {
            direction = character.lastMoveDirection.clone().normalize();
        } else {
            // Default forward
            direction = new THREE.Vector3(0, 0, 1);
        }

        // Ensure on XZ plane
        direction.y = 0;
        direction.normalize();

        return direction;
    }

    update(deltaTime) {
        if (!this.isActive) return;

        const now = performance.now();
        const phaseElapsed = now - this.phaseStartTime;

        // Phase transitions
        if (this.phase === 'windup' && phaseElapsed >= this.windupTime) {
            this.startActivePhase();
        } else if (this.phase === 'active' && phaseElapsed >= this.activeTime) {
            this.startRecoveryPhase();
        } else if (this.phase === 'recovery' && phaseElapsed >= this.recoveryTime) {
            this.complete();
            return;
        }

        // Perform hit detection during active phase
        if (this.phase === 'active') {
            this.detectHits();
        }
    }

    /**
     * Start active phase (hitbox becomes active)
     */
    startActivePhase() {
        this.phase = 'active';
        this.phaseStartTime = performance.now();

        // Hide indicator, show thrust effect
        if (this.indicator) {
            this.indicator.hide();
            this.indicator = null;
        }

        // Create beam visual effect
        if (this.game && this.game.particleSystem) {
            const start = this.shape.start.clone();
            const end = this.shape.end.clone();

            this.game.particleSystem.createBeamEffect(start, end, this.thrustColor, this.activeTime);
        }

        console.log(`[ThrustAction] Active phase started`);
    }

    /**
     * Start recovery phase (attack finished, but character still locked)
     */
    startRecoveryPhase() {
        this.phase = 'recovery';
        this.phaseStartTime = performance.now();

        console.log(`[ThrustAction] Recovery phase - hit ${this.hitEntities.size} enemies`);
    }

    /**
     * Detect and process hits
     */
    detectHits() {
        if (!this.game || !this.game.combatSystem || !this.shape) return;

        // Update shape position to current character position
        const newStart = this.character.position.clone();
        newStart.y += 1;
        const newEnd = newStart.clone().add(this.currentDirection.clone().multiplyScalar(this.length));

        this.shape.start.copy(newStart);
        this.shape.end.copy(newEnd);

        // Perform collision detection
        const excludeSet = this.piercing ? new Set() : this.hitEntities;

        const hits = this.game.combatSystem.handleShapeAttack(this.shape, {
            damage: this.damage,
            knockback: this.knockback,
            element: this.element,
            source: this.character,
            excludeEntities: excludeSet,
            targetType: 'enemy'
        });

        // Add hits to tracking set (even if piercing, to prevent same-frame multi-hit)
        for (const hit of hits) {
            this.hitEntities.add(hit);

            // Create impact spark at hit location
            if (this.game && this.game.particleSystem) {
                this.game.particleSystem.createImpactSpark(
                    hit.position.clone(),
                    this.currentDirection,
                    0xffff00
                );
            }
        }
    }

    complete() {
        // Clean up indicator if still exists
        if (this.indicator && this.game && this.game.attackIndicatorManager) {
            this.game.attackIndicatorManager.remove(`thrust_${this.id}`);
            this.indicator = null;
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
     * Create quick stab (fast, short range)
     */
    static createQuickStab(config = {}) {
        return new ThrustAction({
            length: 30,
            width: 5,
            windupTime: 60,
            activeTime: 100,
            recoveryTime: 120,
            ...config
        });
    }

    /**
     * Create long thrust (slower, long range)
     */
    static createLongThrust(config = {}) {
        return new ThrustAction({
            length: 50,
            width: 6,
            windupTime: 120,
            activeTime: 150,
            recoveryTime: 180,
            ...config
        });
    }

    /**
     * Create piercing thrust (can hit multiple enemies)
     */
    static createPiercingThrust(config = {}) {
        return new ThrustAction({
            length: 45,
            width: 5,
            piercing: true,
            shapeType: 'line',
            ...config
        });
    }

    /**
     * Create power thrust (high damage, high knockback)
     */
    static createPowerThrust(config = {}) {
        return new ThrustAction({
            length: 40,
            width: 8,
            damage: 2,
            knockback: 1.5,
            windupTime: 150,
            activeTime: 150,
            recoveryTime: 200,
            ...config
        });
    }
}
