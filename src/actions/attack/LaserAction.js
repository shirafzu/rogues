/**
 * LaserAction - Parameterizable laser beam attack
 * レーザー - Continuous laser beam attack
 *
 * Features:
 * - Configurable length, width, duration
 * - Tick-based continuous damage
 * - Persistent beam visual effect
 * - Can follow character rotation
 */

import * as THREE from 'three';
import { BaseAction } from '../core/BaseAction.js';
import { CapsuleShape } from '../../combat/CollisionShapes.js';

export class LaserAction extends BaseAction {
    constructor(config = {}) {
        super(config);

        // Laser parameters (all configurable)
        this.length = config.length || 100; // Beam length
        this.width = config.width || 3; // Beam width
        this.duration = config.duration || 800; // Total beam duration in ms
        this.tickRate = config.tickRate || 100; // Damage tick interval in ms

        // Combat parameters
        this.damagePerTick = config.damagePerTick !== undefined ? config.damagePerTick : 0.3;
        this.knockback = config.knockback !== undefined ? config.knockback : 0.1;
        this.element = config.element || null;
        this.followRotation = config.followRotation !== undefined ? config.followRotation : true;

        // Animation timing
        this.chargeTime = config.chargeTime || 150; // ms before beam starts

        // Visual effects
        this.laserColor = config.laserColor || 0xff00ff;
        this.showChargeIndicator = config.showChargeIndicator !== undefined ? config.showChargeIndicator : true;
        this.beamIntensity = config.beamIntensity || 1.0;

        // State
        this.phase = 'charging'; // 'charging' -> 'firing'
        this.phaseStartTime = 0;
        this.lastTickTime = 0;
        this.hitEntitiesThisTick = new Set(); // Reset each tick
        this.direction = null;
        this.shape = null;
        this.chargeIndicator = null;
        this.beamMesh = null;
        this.beamGlow = null;
    }

    execute(character, context, game) {
        super.execute(character, context, game);

        this.phaseStartTime = performance.now();
        this.lastTickTime = this.phaseStartTime;
        this.phase = 'charging';
        this.hitEntitiesThisTick.clear();

        // Get laser direction
        const laserDir = this.calculateLaserDirection(character, context);
        this.direction = laserDir;

        // Show charge indicator
        if (this.showChargeIndicator && game.attackIndicatorManager) {
            const startPos = character.position.clone();
            startPos.y += 1.5;
            const endPos = startPos.clone().add(laserDir.clone().multiplyScalar(this.length));

            this.shape = new CapsuleShape(startPos, endPos, this.width);

            this.chargeIndicator = game.attackIndicatorManager.create(`laser_charge_${this.id}`, {
                color: this.laserColor,
                opacity: 0.2,
                pulseSpeed: 5
            });
            this.chargeIndicator.showShape(this.shape, { color: this.laserColor });
        }

        // Create charge effect
        if (game.particleSystem) {
            game.particleSystem.createChargeEffect(
                character.position.clone().add(new THREE.Vector3(0, 1.5, 0)),
                5,
                this.laserColor
            );
        }

        console.log(`[LaserAction] Laser charging - length: ${this.length}, duration: ${this.duration}ms`);
    }

    /**
     * Calculate laser direction
     */
    calculateLaserDirection(character, context) {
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

    update(deltaTime) {
        if (!this.isActive) return;

        const now = performance.now();
        const phaseElapsed = now - this.phaseStartTime;

        // Phase transitions
        if (this.phase === 'charging' && phaseElapsed >= this.chargeTime) {
            this.startFiring();
        } else if (this.phase === 'firing') {
            // Check if laser should expire
            if (phaseElapsed >= this.chargeTime + this.duration) {
                console.log(`[LaserAction] Laser expired`);
                this.complete();
                return;
            }

            // Update direction if following rotation
            if (this.followRotation && this.character.lastMoveDirection && this.character.lastMoveDirection.lengthSq() > 0) {
                this.direction = this.character.lastMoveDirection.clone().normalize();
            }

            // Update beam position and visual
            this.updateBeam();

            // Tick-based damage
            const tickElapsed = now - this.lastTickTime;
            if (tickElapsed >= this.tickRate) {
                this.performDamageTick();
                this.lastTickTime = now;
                this.hitEntitiesThisTick.clear();
            }
        }
    }

    /**
     * Start firing the laser
     */
    startFiring() {
        this.phase = 'firing';
        this.phaseStartTime = performance.now();
        this.lastTickTime = this.phaseStartTime;

        // Hide charge indicator
        if (this.chargeIndicator && this.game && this.game.attackIndicatorManager) {
            this.game.attackIndicatorManager.remove(`laser_charge_${this.id}`);
            this.chargeIndicator = null;
        }

        // Create beam visual mesh
        this.createBeamMesh();

        console.log(`[LaserAction] Laser firing`);
    }

    /**
     * Create beam visual mesh
     */
    createBeamMesh() {
        if (!this.game || !this.game.scene) return;

        // Create beam geometry (cylinder)
        const geometry = new THREE.CylinderGeometry(this.width, this.width, this.length, 8);
        const material = new THREE.MeshBasicMaterial({
            color: this.laserColor,
            transparent: true,
            opacity: 0.7 * this.beamIntensity
        });

        this.beamMesh = new THREE.Mesh(geometry, material);
        if (this.game && this.game.scene) {
            this.game.scene.add(this.beamMesh);
        }

        // Create glow effect (larger, more transparent)
        const glowGeometry = new THREE.CylinderGeometry(this.width * 1.5, this.width * 1.5, this.length, 8);
        const glowMaterial = new THREE.MeshBasicMaterial({
            color: this.laserColor,
            transparent: true,
            opacity: 0.3 * this.beamIntensity
        });

        this.beamGlow = new THREE.Mesh(glowGeometry, glowMaterial);
        if (this.game && this.game.scene) {
            this.game.scene.add(this.beamGlow);
        }

        this.updateBeamTransform();
    }

    /**
     * Update beam position and rotation
     */
    updateBeam() {
        if (!this.beamMesh) return;

        this.updateBeamTransform();
    }

    /**
     * Update beam transform (position and rotation)
     */
    updateBeamTransform() {
        if (!this.beamMesh) return;

        // Calculate beam position (center of beam)
        const startPos = this.character.position.clone();
        startPos.y += 1.5;
        const endPos = startPos.clone().add(this.direction.clone().multiplyScalar(this.length));
        const center = new THREE.Vector3().addVectors(startPos, endPos).multiplyScalar(0.5);

        // Position beam
        this.beamMesh.position.copy(center);
        if (this.beamGlow) {
            this.beamGlow.position.copy(center);
        }

        // Rotate beam to face direction
        const axis = new THREE.Vector3(0, 1, 0);
        const quaternion = new THREE.Quaternion().setFromUnitVectors(axis, this.direction);
        this.beamMesh.setRotationFromQuaternion(quaternion);
        if (this.beamGlow) {
            this.beamGlow.setRotationFromQuaternion(quaternion);
        }
    }

    /**
     * Perform damage tick
     */
    performDamageTick() {
        if (!this.game || !this.game.combatSystem) return;

        // Update shape position
        const startPos = this.character.position.clone();
        startPos.y += 1.5;
        const endPos = startPos.clone().add(this.direction.clone().multiplyScalar(this.length));

        this.shape = new CapsuleShape(startPos, endPos, this.width);

        // Perform collision detection
        const hits = this.game.combatSystem.handleShapeAttack(this.shape, {
            damage: this.damagePerTick,
            knockback: this.knockback,
            element: this.element,
            source: this.character,
            excludeEntities: this.hitEntitiesThisTick,
            targetType: 'enemy'
        });

        // Track hits this tick to prevent same-tick multi-hit
        for (const hit of hits) {
            this.hitEntitiesThisTick.add(hit);
        }

        // Create beam particles along the beam
        if (hits.length > 0 && this.game && this.game.particleSystem) {
            for (const hit of hits) {
                this.game.particleSystem.createImpactSpark(
                    hit.position.clone(),
                    this.direction,
                    0xffff00
                );
            }
        }
    }

    complete() {
        // Clean up beam mesh
        if (this.beamMesh && this.game && this.game.scene) {
            this.game.scene.remove(this.beamMesh);
            if (this.beamMesh.geometry) this.beamMesh.geometry.dispose();
            if (this.beamMesh.material) this.beamMesh.material.dispose();
            this.beamMesh = null;
        }

        // Clean up glow mesh
        if (this.beamGlow && this.game && this.game.scene) {
            this.game.scene.remove(this.beamGlow);
            if (this.beamGlow.geometry) this.beamGlow.geometry.dispose();
            if (this.beamGlow.material) this.beamGlow.material.dispose();
            this.beamGlow = null;
        }

        // Clean up charge indicator
        if (this.chargeIndicator && this.game && this.game.attackIndicatorManager) {
            this.game.attackIndicatorManager.remove(`laser_charge_${this.id}`);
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
     * Create short burst laser (quick, short duration)
     */
    static createBurstLaser(config = {}) {
        return new LaserAction({
            length: 60,
            width: 2,
            duration: 300,
            tickRate: 50,
            damagePerTick: 0.2,
            chargeTime: 100,
            ...config
        });
    }

    /**
     * Create sustained beam (long duration, continuous damage)
     */
    static createSustainedBeam(config = {}) {
        return new LaserAction({
            length: 120,
            width: 4,
            duration: 1500,
            tickRate: 100,
            damagePerTick: 0.4,
            chargeTime: 250,
            ...config
        });
    }

    /**
     * Create sweeping laser (follows character rotation)
     */
    static createSweepingLaser(config = {}) {
        return new LaserAction({
            length: 80,
            width: 3,
            duration: 1000,
            tickRate: 80,
            damagePerTick: 0.3,
            followRotation: true,
            chargeTime: 150,
            ...config
        });
    }

    /**
     * Create powerful beam (high damage, long charge)
     */
    static createPowerBeam(config = {}) {
        return new LaserAction({
            length: 150,
            width: 5,
            duration: 800,
            tickRate: 100,
            damagePerTick: 0.8,
            knockback: 0.3,
            chargeTime: 400,
            beamIntensity: 1.5,
            ...config
        });
    }
}
