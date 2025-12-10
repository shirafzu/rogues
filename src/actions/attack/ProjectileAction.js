/**
 * ProjectileAction - Parameterizable projectile attack
 * 弾丸 - Projectile/bullet attack
 *
 * Features:
 * - Configurable speed, size, range
 * - Piercing option (hit multiple enemies)
 * - Homing option (track nearest enemy)
 * - Trail effect visualization
 */

import * as THREE from 'three';
import { BaseAction } from '../core/BaseAction.js';
import { SphereShape } from '../../combat/CollisionShapes.js';

export class ProjectileAction extends BaseAction {
    constructor(config = {}) {
        super(config);

        // Projectile parameters (all configurable)
        this.speed = config.speed || 150; // Units per second
        this.size = config.size || 3; // Radius
        this.range = config.range || 200; // Max travel distance
        this.piercing = config.piercing !== undefined ? config.piercing : false;
        this.homing = config.homing !== undefined ? config.homing : false;
        this.homingStrength = config.homingStrength || 2; // Turning speed for homing

        // Combat parameters
        this.damage = config.damage !== undefined ? config.damage : 1;
        this.knockback = config.knockback !== undefined ? config.knockback : 0.3;
        this.element = config.element || null;

        // Animation timing
        this.castTime = config.castTime || 100; // ms before projectile launches

        // Visual effects
        this.projectileColor = config.projectileColor || 0x00ff00;
        this.trailStyle = config.trailStyle || 'glow'; // 'glow', 'particles', 'ribbon'
        this.showCastIndicator = config.showCastIndicator !== undefined ? config.showCastIndicator : false;

        // State
        this.phase = 'casting'; // 'casting' -> 'flying'
        this.phaseStartTime = 0;
        this.position = null; // Current projectile position
        this.direction = null; // Current direction
        this.distanceTraveled = 0;
        this.hitEntities = new Set(); // Track hits
        this.target = null; // For homing
        this.trail = null; // Trail renderer
        this.projectileMesh = null; // Visual mesh
    }

    execute(character, context, game) {
        super.execute(character, context, game);

        this.phaseStartTime = performance.now();
        this.phase = 'casting';
        this.hitEntities.clear();
        this.distanceTraveled = 0;

        // Get projectile direction
        const projectileDir = this.calculateProjectileDirection(character, context);
        this.direction = projectileDir;

        // Set starting position
        this.position = character.position.clone();
        this.position.y += 1.5; // Shoot from chest height

        // Find initial homing target if enabled
        if (this.homing && this.game && this.game.combatSystem) {
            this.target = this.game.combatSystem.getNearestEnemy(this.position, {
                maxDistance: this.range
            });
        }

        // Show cast indicator if enabled
        if (this.showCastIndicator && game.attackIndicatorManager) {
            const endPos = this.position.clone().add(projectileDir.clone().multiplyScalar(this.range));
            const shape = new SphereShape(this.position.clone(), this.size);

            this.castIndicator = game.attackIndicatorManager.create(`proj_cast_${this.id}`, {
                color: this.projectileColor,
                opacity: 0.2
            });
            this.castIndicator.showShape(shape, { color: this.projectileColor });
        }

        console.log(`[ProjectileAction] Projectile cast - speed: ${this.speed}, range: ${this.range}, homing: ${this.homing}`);
    }

    /**
     * Calculate projectile direction
     */
    calculateProjectileDirection(character, context) {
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
        if (this.phase === 'casting' && phaseElapsed >= this.castTime) {
            this.launchProjectile();
        } else if (this.phase === 'flying') {
            this.updateProjectile(deltaTime);
        }
    }

    /**
     * Launch the projectile
     */
    launchProjectile() {
        this.phase = 'flying';
        this.phaseStartTime = performance.now();

        // Hide cast indicator
        if (this.castIndicator && this.game && this.game.attackIndicatorManager) {
            this.game.attackIndicatorManager.remove(`proj_cast_${this.id}`);
            this.castIndicator = null;
        }

        // Create projectile visual mesh
        if (this.game && this.game.scene) {
            const geometry = new THREE.SphereGeometry(this.size, 8, 8);
            const material = new THREE.MeshBasicMaterial({
                color: this.projectileColor,
                transparent: true,
                opacity: 0.8
            });
            this.projectileMesh = new THREE.Mesh(geometry, material);
            this.projectileMesh.position.copy(this.position);
            this.game.scene.add(this.projectileMesh);
        }

        // Create trail effect
        if (this.game && this.game.trailManager) {
            this.trail = this.game.trailManager.create(`proj_${this.id}`, {
                fadeTime: 300,
                segmentInterval: 30,
                maxSegments: 15,
                trailWidth: this.size * 0.5,
                color: this.projectileColor,
                style: this.trailStyle
            });
            this.trail.start({ position: this.position });
        }

        console.log(`[ProjectileAction] Projectile launched`);
    }

    /**
     * Update flying projectile
     */
    updateProjectile(deltaTime) {
        const deltaSeconds = deltaTime / 1000;

        // Apply homing if enabled and target exists
        if (this.homing && this.target && this.target.isActive) {
            const toTarget = new THREE.Vector3()
                .subVectors(this.target.position, this.position)
                .normalize();

            // Blend current direction with target direction
            this.direction.lerp(toTarget, this.homingStrength * deltaSeconds);
            this.direction.normalize();
        }

        // Move projectile
        const movement = this.direction.clone().multiplyScalar(this.speed * deltaSeconds);
        this.position.add(movement);
        this.distanceTraveled += movement.length();

        // Update visual mesh
        if (this.projectileMesh) {
            this.projectileMesh.position.copy(this.position);
        }

        // Update trail
        if (this.trail) {
            this.trail.addSegment(this.position);
        }

        // Check hits
        this.detectHits();

        // Check if projectile should expire
        if (this.distanceTraveled >= this.range) {
            console.log(`[ProjectileAction] Projectile expired - range limit`);
            this.complete();
        }
    }

    /**
     * Detect and process hits
     */
    detectHits() {
        if (!this.game || !this.game.combatSystem) return;

        // Create sphere shape at current position
        const shape = new SphereShape(this.position.clone(), this.size);

        // Perform collision detection
        const excludeSet = this.piercing ? new Set() : this.hitEntities;

        const hits = this.game.combatSystem.handleShapeAttack(shape, {
            damage: this.damage,
            knockback: this.knockback,
            element: this.element,
            source: this.character,
            excludeEntities: excludeSet,
            targetType: 'enemy'
        });

        // Process hits
        for (const hit of hits) {
            this.hitEntities.add(hit);

            // Create impact effect
            if (this.game && this.game.particleSystem) {
                this.game.particleSystem.createImpactSpark(
                    hit.position.clone(),
                    this.direction,
                    0xffff00
                );
            }

            // If not piercing, destroy projectile on first hit
            if (!this.piercing) {
                console.log(`[ProjectileAction] Projectile hit enemy - destroyed`);
                this.complete();
                return;
            }
        }
    }

    complete() {
        // Clean up visual mesh
        if (this.projectileMesh && this.game && this.game.scene) {
            this.game.scene.remove(this.projectileMesh);
            if (this.projectileMesh.geometry) this.projectileMesh.geometry.dispose();
            if (this.projectileMesh.material) this.projectileMesh.material.dispose();
            this.projectileMesh = null;
        }

        // Clean up trail
        if (this.trail && this.game && this.game.trailManager) {
            this.trail.stop();
            // Trail will fade out naturally
        }

        // Clean up cast indicator
        if (this.castIndicator && this.game && this.game.attackIndicatorManager) {
            this.game.attackIndicatorManager.remove(`proj_cast_${this.id}`);
            this.castIndicator = null;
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
     * Create fast projectile (quick, short range)
     */
    static createFastShot(config = {}) {
        return new ProjectileAction({
            speed: 200,
            size: 2,
            range: 120,
            castTime: 50,
            ...config
        });
    }

    /**
     * Create heavy projectile (slow, high damage)
     */
    static createHeavyShot(config = {}) {
        return new ProjectileAction({
            speed: 100,
            size: 5,
            range: 150,
            damage: 2,
            knockback: 1,
            castTime: 200,
            ...config
        });
    }

    /**
     * Create homing projectile
     */
    static createHomingShot(config = {}) {
        return new ProjectileAction({
            speed: 120,
            size: 3,
            range: 200,
            homing: true,
            homingStrength: 3,
            projectileColor: 0xff00ff,
            ...config
        });
    }

    /**
     * Create piercing projectile (hits multiple enemies)
     */
    static createPiercingShot(config = {}) {
        return new ProjectileAction({
            speed: 180,
            size: 2.5,
            range: 180,
            piercing: true,
            trailStyle: 'ribbon',
            ...config
        });
    }

    /**
     * Create shotgun blast (multiple projectiles)
     * Note: This creates a single projectile - use multiple actions for shotgun effect
     */
    static createShotgunPellet(config = {}) {
        return new ProjectileAction({
            speed: 220,
            size: 1.5,
            range: 80,
            castTime: 30,
            damage: 0.5,
            ...config
        });
    }
}
