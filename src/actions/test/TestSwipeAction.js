/**
 * TestSwipeAction - Linear attack for testing swipe gesture
 * Triggered by: SWIPE gesture (≥80px, ≤250ms)
 * Effect: Linear attack in swipe direction (length 150, width 30)
 */

import * as THREE from 'three';
import { BaseAction } from '../core/BaseAction.js';

export class TestSwipeAction extends BaseAction {
    constructor(config = {}) {
        super({
            cooldown: 400,
            blocksMovement: false,
            canExecuteWhileMoving: true,
            damage: 15,
            length: 60, // Reduced from 150
            width: 15, // Reduced from 30
            duration: 300, // ms
            speed: 500, // units per second
            color: 0x00ffff,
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
            console.error('[TestSwipeAction] No owner or game reference');
            return false;
        }

        this.startPosition = this.owner.position.clone();
        this.direction = context.getDirection();
        this.fadeStartTime = performance.now();

        // Create visual indicator
        this.createVisual();

        // Perform hit detection
        this.detectHits();

        console.log(`[TestSwipeAction] Swipe in direction (${this.direction.x.toFixed(2)}, ${this.direction.z.toFixed(2)})`);

        return true;
    }

    /**
     * Create visual effect
     */
    createVisual() {
        // Create rectangular attack indicator
        const geometry = new THREE.BoxGeometry(this.config.width, 1, this.config.length);
        const material = new THREE.MeshBasicMaterial({
            color: this.config.color,
            transparent: true,
            opacity: 0.6,
            side: THREE.DoubleSide
        });

        this.attackMesh = new THREE.Mesh(geometry, material);

        // Position at start position
        this.attackMesh.position.copy(this.startPosition);
        this.attackMesh.position.y += 1;

        // Rotate to face swipe direction
        const angle = Math.atan2(this.direction.x, this.direction.z);
        this.attackMesh.rotation.y = angle;

        // Offset forward by half length
        const offset = this.direction.clone().multiplyScalar(this.config.length / 2);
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

            // Check if enemy is in swipe area
            if (this.isPointInSwipeArea(enemy.position)) {
                // Apply damage
                if (enemy.takeDamage) {
                    enemy.takeDamage(this.config.damage, this.owner);
                    this.recordHit(enemy);
                    hitCount++;

                    // Apply knockback
                    if (enemy.applyKnockback) {
                        enemy.applyKnockback(this.direction, 10);
                    }
                }
            }
        }

        if (hitCount > 0) {
            console.log(`[TestSwipeAction] Hit ${hitCount} enemies`);
        }
    }

    /**
     * Check if point is in swipe area (rectangular area)
     */
    isPointInSwipeArea(point) {
        // Transform point to local space
        const localPoint = point.clone().sub(this.startPosition);

        // Project onto swipe direction
        const forwardDist = localPoint.dot(this.direction);

        // Check if within length
        if (forwardDist < 0 || forwardDist > this.config.length) {
            return false;
        }

        // Get perpendicular distance
        const perpVector = localPoint.clone().sub(
            this.direction.clone().multiplyScalar(forwardDist)
        );
        const perpDist = perpVector.length();

        // Check if within width
        return perpDist <= this.config.width / 2;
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
            // Stretch effect
            const stretch = 1 + progress * 0.3;
            this.attackMesh.scale.set(1, 1, stretch);

            // Fade out
            this.attackMesh.material.opacity = 0.6 * (1 - progress);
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
