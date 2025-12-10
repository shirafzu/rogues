/**
 * MeleeSwipeAction - Parameterizable melee swing attack
 * 縦横振り - Vertical or horizontal swipes
 *
 * Features:
 * - Configurable swing angle, length, and width
 * - Horizontal or vertical swing direction
 * - Can reverse direction (left-to-right or right-to-left)
 * - Uses ArcShape for collision detection
 * - Slash effect visualization
 */

import * as THREE from 'three';
import { BaseAction } from '../core/BaseAction.js';
import { ArcShape } from '../../combat/CollisionShapes.js';

export class MeleeSwipeAction extends BaseAction {
    constructor(config = {}) {
        super(config);

        // Attack parameters (all configurable)
        this.angle = config.angle || Math.PI / 3; // Swing arc angle (default: 60 degrees)
        this.length = config.length || 30; // Reach distance
        this.width = config.width || 10; // Thickness (not used for arc, but kept for consistency)
        this.swingDirection = config.swingDirection || 'horizontal'; // 'horizontal' or 'vertical'
        this.reverse = config.reverse || false; // Reverse swing direction

        // Combat parameters
        this.damage = config.damage !== undefined ? config.damage : 1;
        this.knockback = config.knockback !== undefined ? config.knockback : 1;
        this.element = config.element || null;

        // Animation timing
        this.windupTime = config.windupTime || 100; // ms before attack starts
        this.activeTime = config.activeTime || 150; // ms of active hitbox
        this.recoveryTime = config.recoveryTime || 200; // ms after attack

        // Visual effects
        this.showIndicator = config.showIndicator !== undefined ? config.showIndicator : true;
        this.slashColor = config.slashColor || 0x00ffff;

        // State
        this.phase = 'windup'; // 'windup' -> 'active' -> 'recovery'
        this.phaseStartTime = 0;
        this.hitEntities = new Set(); // Track hits to prevent multi-hit
        this.shape = null;
        this.indicator = null;
    }

    execute(character, context, game) {
        super.execute(character, context, game);

        this.phaseStartTime = performance.now();
        this.phase = 'windup';
        this.hitEntities.clear();

        // Get swing direction
        const swingDir = this.calculateSwingDirection(character, context);
        this.currentDirection = swingDir;

        // Create collision shape
        const startPos = character.position.clone();
        startPos.y += 1; // Slightly above ground for better visualization

        this.shape = new ArcShape(
            startPos,
            swingDir,
            this.length,
            this.angle
        );

        // Show attack indicator during windup
        if (this.showIndicator && game.attackIndicatorManager) {
            this.indicator = game.attackIndicatorManager.create(`melee_${this.id}`, {
                color: this.slashColor,
                opacity: 0.3,
                pulseSpeed: 3
            });
            this.indicator.showShape(this.shape, { color: this.slashColor });
        }

        console.log(`[MeleeSwipeAction] Swing started - direction: ${this.swingDirection}, angle: ${(this.angle * 180 / Math.PI).toFixed(0)}°, length: ${this.length}`);
    }

    /**
     * Calculate swing direction based on character facing and parameters
     */
    calculateSwingDirection(character, context) {
        let baseDirection;

        // Get base direction from context (prioritizes gesture direction)
        if (context.hasGestureDirection) {
            baseDirection = context.gestureDirection.clone();
        } else if (context.hasMovementDirection) {
            baseDirection = context.movementDirection.clone();
        } else if (character.lastMoveDirection && character.lastMoveDirection.lengthSq() > 0) {
            baseDirection = character.lastMoveDirection.clone().normalize();
        } else {
            // Default forward
            baseDirection = new THREE.Vector3(0, 0, 1);
        }

        // Ensure on XZ plane
        baseDirection.y = 0;
        baseDirection.normalize();

        // Apply reverse if needed
        if (this.reverse) {
            // For horizontal swings, reverse means swing from left instead of right
            // Rotate 180 degrees around Y axis
            baseDirection.applyAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI);
        }

        return baseDirection;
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

        // Hide indicator, show slash effect
        if (this.indicator) {
            this.indicator.hide();
            this.indicator = null;
        }

        // Create slash visual effect
        if (this.game && this.game.particleSystem) {
            // Calculate start and end points for slash effect
            const center = this.shape.center.clone();
            const dir = this.shape.direction.clone();

            // Rotate direction by angle to get arc endpoints
            const leftDir = dir.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), -this.angle);
            const rightDir = dir.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), this.angle);

            const start = center.clone().add(leftDir.multiplyScalar(this.length));
            const end = center.clone().add(rightDir.multiplyScalar(this.length));

            this.game.particleSystem.createSlashEffect(start, end, this.slashColor);
        }

        console.log(`[MeleeSwipeAction] Active phase started`);
    }

    /**
     * Start recovery phase (attack finished, but character still locked)
     */
    startRecoveryPhase() {
        this.phase = 'recovery';
        this.phaseStartTime = performance.now();

        console.log(`[MeleeSwipeAction] Recovery phase - hit ${this.hitEntities.size} enemies`);
    }

    /**
     * Detect and process hits
     */
    detectHits() {
        if (!this.game || !this.game.combatSystem || !this.shape) return;

        // Update shape position to current character position
        this.shape.center.copy(this.character.position);
        this.shape.center.y += 1;

        // Perform collision detection
        const hits = this.game.combatSystem.handleShapeAttack(this.shape, {
            damage: this.damage,
            knockback: this.knockback,
            element: this.element,
            source: this.character,
            excludeEntities: this.hitEntities,
            targetType: 'enemy'
        });

        // Add hits to tracking set
        for (const hit of hits) {
            this.hitEntities.add(hit);
        }
    }

    complete() {
        // Clean up indicator if still exists
        if (this.indicator && this.game && this.game.attackIndicatorManager) {
            this.game.attackIndicatorManager.remove(`melee_${this.id}`);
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
     * Create horizontal slash (default)
     */
    static createHorizontalSlash(config = {}) {
        return new MeleeSwipeAction({
            swingDirection: 'horizontal',
            angle: Math.PI / 3, // 60 degrees
            length: 30,
            ...config
        });
    }

    /**
     * Create wide sweep
     */
    static createWideSweep(config = {}) {
        return new MeleeSwipeAction({
            swingDirection: 'horizontal',
            angle: Math.PI / 2, // 90 degrees
            length: 35,
            activeTime: 200,
            ...config
        });
    }

    /**
     * Create quick slash (faster, shorter range)
     */
    static createQuickSlash(config = {}) {
        return new MeleeSwipeAction({
            swingDirection: 'horizontal',
            angle: Math.PI / 4, // 45 degrees
            length: 25,
            windupTime: 50,
            activeTime: 100,
            recoveryTime: 150,
            ...config
        });
    }

    /**
     * Create reverse slash (left to right instead of right to left)
     */
    static createReverseSlash(config = {}) {
        return new MeleeSwipeAction({
            swingDirection: 'horizontal',
            reverse: true,
            ...config
        });
    }
}
