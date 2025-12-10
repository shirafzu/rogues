/**
 * RadialAction - Parameterizable radial/shotgun attack
 * 放射 - Multiple rays in radial pattern
 *
 * Features:
 * - Configurable ray count, length, angle spread
 * - Can be directional (arc) or omnidirectional (360°)
 * - Each ray can hit independently
 * - Shotgun-like or nova-like patterns
 */

import * as THREE from 'three';
import { BaseAction } from '../core/BaseAction.js';
import { LineShape } from '../../combat/CollisionShapes.js';

export class RadialAction extends BaseAction {
    constructor(config = {}) {
        super(config);

        // Radial parameters (all configurable)
        this.angle = config.angle !== undefined ? config.angle : Math.PI * 2; // Total spread angle (2π = 360°)
        this.rayCount = config.rayCount || 8; // Number of rays
        this.rayLength = config.rayLength || 50; // Length of each ray
        this.rayWidth = config.rayWidth || 2; // Thickness of each ray
        this.spread = config.spread || 1.0; // Spread multiplier (0.5 = tighter, 2.0 = wider)

        // Combat parameters
        this.damage = config.damage !== undefined ? config.damage : 0.8;
        this.knockback = config.knockback !== undefined ? config.knockback : 0.5;
        this.element = config.element || null;
        this.piercing = config.piercing !== undefined ? config.piercing : false;

        // Animation timing
        this.chargeTime = config.chargeTime || 120; // ms before firing
        this.activeTime = config.activeTime || 100; // ms of active hitbox (all rays at once)
        this.recoveryTime = config.recoveryTime || 150; // ms after attack

        // Visual effects
        this.radialColor = config.radialColor || 0x00ffff;
        this.showChargeIndicator = config.showChargeIndicator !== undefined ? config.showChargeIndicator : true;

        // State
        this.phase = 'charging'; // 'charging' -> 'active' -> 'recovery'
        this.phaseStartTime = 0;
        this.hitEntities = new Set(); // Track hits across all rays
        this.rays = []; // Array of ray shapes
        this.chargeIndicator = null;
    }

    execute(character, context, game) {
        super.execute(character, context, game);

        this.phaseStartTime = performance.now();
        this.phase = 'charging';
        this.hitEntities.clear();
        this.rays = [];

        // Calculate base direction
        const baseDirection = this.calculateBaseDirection(character, context);

        // Generate rays
        this.generateRays(character.position, baseDirection);

        // Show charge indicator
        if (this.showChargeIndicator && game.attackIndicatorManager) {
            // Show all rays as indicators
            for (let i = 0; i < this.rays.length; i++) {
                const indicator = game.attackIndicatorManager.create(`radial_${this.id}_${i}`, {
                    color: this.radialColor,
                    opacity: 0.2,
                    pulseSpeed: 5
                });
                indicator.showShape(this.rays[i], { color: this.radialColor });
            }
        }

        // Create charge effect
        if (game.particleSystem) {
            const chargePos = character.position.clone();
            chargePos.y += 1;
            game.particleSystem.createChargeEffect(chargePos, this.rayLength * 0.3, this.radialColor);
        }

        console.log(`[RadialAction] Radial charging - ${this.rayCount} rays, angle: ${(this.angle * 180 / Math.PI).toFixed(0)}°`);
    }

    /**
     * Calculate base direction
     */
    calculateBaseDirection(character, context) {
        let direction;

        // Get direction from context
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

    /**
     * Generate ray shapes
     */
    generateRays(centerPos, baseDirection) {
        this.rays = [];

        const startPos = centerPos.clone();
        startPos.y += 1; // Chest height

        // Calculate angle step
        const effectiveAngle = this.angle * this.spread;
        const angleStep = this.rayCount > 1 ? effectiveAngle / (this.rayCount - 1) : 0;
        const startAngle = -effectiveAngle / 2;

        for (let i = 0; i < this.rayCount; i++) {
            // Calculate ray direction
            const angle = startAngle + angleStep * i;
            const rayDir = baseDirection.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), angle);

            // Create ray shape
            const endPos = startPos.clone().add(rayDir.multiplyScalar(this.rayLength));
            const ray = new LineShape(startPos.clone(), endPos, this.rayWidth);

            this.rays.push(ray);
        }

        // Special case: if angle is 360°, ensure even distribution
        if (this.angle >= Math.PI * 2 - 0.1) {
            this.rays = [];
            const fullAngleStep = (Math.PI * 2) / this.rayCount;

            for (let i = 0; i < this.rayCount; i++) {
                const angle = fullAngleStep * i;
                const rayDir = new THREE.Vector3(Math.sin(angle), 0, Math.cos(angle));
                const endPos = startPos.clone().add(rayDir.multiplyScalar(this.rayLength));
                const ray = new LineShape(startPos.clone(), endPos, this.rayWidth);
                this.rays.push(ray);
            }
        }
    }

    update(deltaTime) {
        if (!this.isActive) return;

        const now = performance.now();
        const phaseElapsed = now - this.phaseStartTime;

        // Phase transitions
        if (this.phase === 'charging' && phaseElapsed >= this.chargeTime) {
            this.startActivePhase();
        } else if (this.phase === 'active' && phaseElapsed >= this.activeTime) {
            this.startRecoveryPhase();
        } else if (this.phase === 'recovery' && phaseElapsed >= this.recoveryTime) {
            this.complete();
        }

        // Perform hit detection during active phase
        if (this.phase === 'active') {
            this.detectHits();
        }
    }

    /**
     * Start active phase
     */
    startActivePhase() {
        this.phase = 'active';
        this.phaseStartTime = performance.now();

        // Hide all charge indicators
        if (this.game && this.game.attackIndicatorManager) {
            for (let i = 0; i < this.rays.length; i++) {
                this.game.attackIndicatorManager.remove(`radial_${this.id}_${i}`);
            }
        }

        // Create visual effects for all rays
        if (this.game && this.game.particleSystem) {
            for (const ray of this.rays) {
                this.game.particleSystem.createBeamEffect(
                    ray.start.clone(),
                    ray.end.clone(),
                    this.radialColor,
                    this.activeTime
                );
            }
        }

        console.log(`[RadialAction] Active phase started - firing ${this.rayCount} rays`);
    }

    /**
     * Start recovery phase
     */
    startRecoveryPhase() {
        this.phase = 'recovery';
        this.phaseStartTime = performance.now();

        console.log(`[RadialAction] Recovery phase - hit ${this.hitEntities.size} enemies`);
    }

    /**
     * Detect hits for all rays
     */
    detectHits() {
        if (!this.game || !this.game.combatSystem) return;

        // Update ray positions to current character position
        const currentPos = this.character.position.clone();
        currentPos.y += 1;

        // Test each ray independently
        for (const ray of this.rays) {
            // Recalculate ray based on current position
            const rayDirection = new THREE.Vector3().subVectors(ray.end, ray.start).normalize();
            ray.start.copy(currentPos);
            ray.end.copy(currentPos.clone().add(rayDirection.multiplyScalar(this.rayLength)));

            // Determine exclude set (piercing affects this)
            const excludeSet = this.piercing ? new Set() : this.hitEntities;

            // Perform collision detection for this ray
            const hits = this.game.combatSystem.handleShapeAttack(ray, {
                damage: this.damage,
                knockback: this.knockback,
                element: this.element,
                source: this.character,
                excludeEntities: excludeSet,
                targetType: 'enemy'
            });

            // Add hits to global tracking set
            for (const hit of hits) {
                this.hitEntities.add(hit);

                // Create impact effect
                if (this.game && this.game.particleSystem) {
                    this.game.particleSystem.createImpactSpark(
                        hit.position.clone(),
                        rayDirection,
                        0xffff00
                    );
                }
            }
        }
    }

    complete() {
        // Clean up any remaining indicators
        if (this.game && this.game.attackIndicatorManager) {
            for (let i = 0; i < this.rays.length; i++) {
                this.game.attackIndicatorManager.remove(`radial_${this.id}_${i}`);
            }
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
     * Create shotgun blast (wide spread, multiple rays)
     */
    static createShotgunBlast(config = {}) {
        return new RadialAction({
            angle: Math.PI / 3, // 60 degrees
            rayCount: 5,
            rayLength: 40,
            rayWidth: 2,
            damage: 0.6,
            chargeTime: 80,
            ...config
        });
    }

    /**
     * Create nova burst (360° all directions)
     */
    static createNovaBurst(config = {}) {
        return new RadialAction({
            angle: Math.PI * 2, // 360 degrees
            rayCount: 12,
            rayLength: 50,
            rayWidth: 2,
            damage: 0.8,
            knockback: 1.0,
            chargeTime: 200,
            ...config
        });
    }

    /**
     * Create cone spray (tight spread, many rays)
     */
    static createConeSpray(config = {}) {
        return new RadialAction({
            angle: Math.PI / 4, // 45 degrees
            rayCount: 7,
            rayLength: 45,
            rayWidth: 1.5,
            damage: 0.5,
            chargeTime: 100,
            piercing: true,
            ...config
        });
    }

    /**
     * Create cross attack (4 directions)
     */
    static createCrossAttack(config = {}) {
        return new RadialAction({
            angle: Math.PI * 2, // 360 degrees
            rayCount: 4,
            rayLength: 60,
            rayWidth: 3,
            damage: 1.0,
            knockback: 0.8,
            chargeTime: 150,
            ...config
        });
    }

    /**
     * Create focused burst (tight angle, high damage)
     */
    static createFocusedBurst(config = {}) {
        return new RadialAction({
            angle: Math.PI / 6, // 30 degrees
            rayCount: 3,
            rayLength: 55,
            rayWidth: 2.5,
            damage: 1.2,
            knockback: 0.6,
            chargeTime: 180,
            ...config
        });
    }
}
