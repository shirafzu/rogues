/**
 * TestMovingTapAction - Forward cone attack for testing moving tap gesture
 * Triggered by: MOVING_TAP gesture (tap while character is moving)
 * Effect: Forward cone attack (angle 45°, distance 100)
 */

import * as THREE from 'three';
import { BaseAction } from '../core/BaseAction.js';

export class TestMovingTapAction extends BaseAction {
    constructor(config = {}) {
        super({
            cooldown: 350,
            blocksMovement: false,
            canExecuteWhileMoving: true,
            damage: 12,
            distance: 40, // Reduced from 100
            angle: Math.PI / 4, // 45 degrees
            duration: 250, // ms
            color: 0xffff00,
            ...config
        });

        // Visual elements
        this.attackMesh = null;
        this.fadeStartTime = 0;
        this.direction = null;
        this.startPosition = null;
    }

    /**
     * Execute the attack
     */
    onExecute(context) {
        if (!this.owner || !this.owner.game) {
            console.error('[TestMovingTapAction] No owner or game reference');
            return false;
        }

        this.startPosition = this.owner.position.clone();
        this.direction = context.getDirection();
        this.fadeStartTime = performance.now();

        // Create visual indicator
        this.createVisual();

        // Perform hit detection
        this.detectHits();

        console.log(`[TestMovingTapAction] Cone attack in direction (${this.direction.x.toFixed(2)}, ${this.direction.z.toFixed(2)})`);

        return true;
    }

    /**
     * Create visual effect (cone shape)
     */
    createVisual() {
        // Create cone geometry
        const geometry = new THREE.ConeGeometry(
            this.config.distance * Math.tan(this.config.angle / 2),
            this.config.distance,
            16,
            1,
            true
        );
        const material = new THREE.MeshBasicMaterial({
            color: this.config.color,
            transparent: true,
            opacity: 0.5,
            side: THREE.DoubleSide
        });

        this.attackMesh = new THREE.Mesh(geometry, material);

        // Position at start position
        this.attackMesh.position.copy(this.startPosition);
        this.attackMesh.position.y += 1;

        // Rotate cone to face direction (cone points along -Y by default)
        const angle = Math.atan2(this.direction.x, this.direction.z);
        this.attackMesh.rotation.y = angle;
        this.attackMesh.rotation.x = Math.PI / 2; // Rotate to horizontal

        // Offset forward by half distance
        const offset = this.direction.clone().multiplyScalar(this.config.distance / 2);
        this.attackMesh.position.add(offset);

        // Add to scene
        if (this.owner.game.scene) {
            this.owner.game.scene.add(this.attackMesh);
        }
    }

    /**
     * Detect hits on enemies
     */
    detectHits() {
        if (!this.owner.game.entityManager) {
            return;
        }

        const entities = this.owner.game.entityManager.getEntitiesByType('enemy');
        let hitCount = 0;

        for (const enemy of entities) {
            // Skip if already hit
            if (this.hasHitEntity(enemy)) {
                continue;
            }

            // Check if enemy is in cone
            if (this.isPointInCone(enemy.position)) {
                // Apply damage
                if (enemy.takeDamage) {
                    enemy.takeDamage(this.config.damage, this.owner);
                    this.recordHit(enemy);
                    hitCount++;

                    // Apply knockback
                    if (enemy.applyKnockback) {
                        enemy.applyKnockback(this.direction, 8);
                    }
                }
            }
        }

        if (hitCount > 0) {
            console.log(`[TestMovingTapAction] Hit ${hitCount} enemies`);
        }
    }

    /**
     * Check if point is in cone area
     */
    isPointInCone(point) {
        // Vector from start to point
        const toPoint = point.clone().sub(this.startPosition);
        toPoint.y = 0; // Ignore height

        const distance = toPoint.length();

        // Check if within distance
        if (distance > this.config.distance) {
            return false;
        }

        // Check angle
        toPoint.normalize();
        const dot = toPoint.dot(this.direction);
        const angleToPoint = Math.acos(THREE.MathUtils.clamp(dot, -1, 1));

        return angleToPoint <= this.config.angle / 2;
    }

    /**
     * Update the action
     */
    onUpdate(deltaTime) {
        if (!this.attackMesh) return;

        // Fade out effect
        const elapsed = performance.now() - this.fadeStartTime;
        const progress = elapsed / this.config.duration;

        if (progress < 1) {
            // Expand effect
            const scale = 1 + progress * 0.2;
            this.attackMesh.scale.set(scale, scale, scale);

            // Fade out
            this.attackMesh.material.opacity = 0.5 * (1 - progress);
        }
    }

    /**
     * Check if action is complete
     */
    checkComplete() {
        const elapsed = performance.now() - this.fadeStartTime;
        return elapsed >= this.config.duration;
    }

    /**
     * Cleanup
     */
    onComplete() {
        this.removeVisual();
    }

    /**
     * Cancel action
     */
    onCancel() {
        this.removeVisual();
    }

    /**
     * Remove visual effect
     */
    removeVisual() {
        if (this.attackMesh) {
            if (this.attackMesh.parent) {
                this.attackMesh.parent.remove(this.attackMesh);
            }

            if (this.attackMesh.geometry) {
                this.attackMesh.geometry.dispose();
            }
            if (this.attackMesh.material) {
                this.attackMesh.material.dispose();
            }

            this.attackMesh = null;
        }
    }

    /**
     * Cleanup
     */
    destroy() {
        this.removeVisual();
        super.destroy();
    }
}
