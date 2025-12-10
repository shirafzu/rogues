/**
 * TestMovingLongAction - Continuous beam for testing moving long press gesture
 * Triggered by: MOVING_LONG gesture (long press while character is moving)
 * Effect: Continuous beam in facing direction (length 200, width 20)
 */

import * as THREE from 'three';
import { BaseAction } from '../core/BaseAction.js';

export class TestMovingLongAction extends BaseAction {
    constructor(config = {}) {
        super({
            cooldown: 500,
            blocksMovement: false,
            canExecuteWhileMoving: true,
            damage: 3, // Damage per tick
            tickRate: 50, // Damage every 50ms
            length: 80, // Reduced from 200
            width: 10, // Reduced from 20
            color: 0xff00ff,
            ...config
        });

        // Visual elements
        this.attackMesh = null;
        this.lastTickTime = 0;
        this.direction = null;
    }

    /**
     * Execute the attack
     */
    onExecute(context) {
        if (!this.owner || !this.owner.game) {
            console.error('[TestMovingLongAction] No owner or game reference');
            return false;
        }

        this.direction = context.getDirection();
        this.lastTickTime = performance.now();

        // Create visual indicator
        this.createVisual();

        console.log('[TestMovingLongAction] Beam started');

        return true;
    }

    /**
     * Create visual effect
     */
    createVisual() {
        // Create beam geometry
        const geometry = new THREE.BoxGeometry(this.config.width, 2, this.config.length);
        const material = new THREE.MeshBasicMaterial({
            color: this.config.color,
            transparent: true,
            opacity: 0.7,
            side: THREE.DoubleSide
        });

        this.attackMesh = new THREE.Mesh(geometry, material);

        // Add to scene
        if (this.owner.game.scene) {
            this.owner.game.scene.add(this.attackMesh);
        }
    }

    /**
     * Update the action
     */
    onUpdate(deltaTime) {
        const now = performance.now();

        // Update beam position and rotation to follow character
        if (this.attackMesh && this.owner) {
            // Update direction (character's facing direction)
            this.direction = this.owner.getFacingDirection();

            // Position beam at character position
            this.attackMesh.position.copy(this.owner.position);
            this.attackMesh.position.y += 1.5;

            // Rotate to face direction
            const angle = Math.atan2(this.direction.x, this.direction.z);
            this.attackMesh.rotation.y = angle;

            // Offset forward by half length
            const offset = this.direction.clone().multiplyScalar(this.config.length / 2);
            this.attackMesh.position.add(offset);

            // Pulse effect
            const pulse = Math.sin(now * 0.02) * 0.1 + 0.9;
            this.attackMesh.material.opacity = 0.7 * pulse;
        }

        // Tick damage
        if (now - this.lastTickTime >= this.config.tickRate) {
            this.detectHits();
            this.lastTickTime = now;
        }
    }

    /**
     * Detect hits on enemies
     */
    detectHits() {
        if (!this.owner || !this.owner.game.entityManager) {
            return;
        }

        const entities = this.owner.game.entityManager.getEntitiesByType('enemy');
        const startPosition = this.owner.position.clone();
        let hitCount = 0;

        for (const enemy of entities) {
            // Check if enemy is in beam area
            if (this.isPointInBeamArea(enemy.position, startPosition)) {
                // Apply damage
                if (enemy.takeDamage) {
                    enemy.takeDamage(this.config.damage, this.owner);
                    hitCount++;

                    // Apply light knockback
                    if (enemy.applyKnockback) {
                        enemy.applyKnockback(this.direction, 2);
                    }
                }
            }
        }

        if (hitCount > 0) {
            console.log(`[TestMovingLongAction] Beam damage to ${hitCount} enemies`);
        }
    }

    /**
     * Check if point is in beam area (rectangular area)
     */
    isPointInBeamArea(point, startPosition) {
        // Transform point to local space
        const localPoint = point.clone().sub(startPosition);

        // Project onto beam direction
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
     * Check if action is complete
     * Beam continues until gesture ends
     */
    checkComplete() {
        // This action should be manually completed by gesture end
        return false;
    }

    /**
     * Cleanup
     */
    onComplete() {
        console.log('[TestMovingLongAction] Beam ended');
        this.removeVisual();
    }

    /**
     * Cancel action
     */
    onCancel() {
        console.log('[TestMovingLongAction] Beam cancelled');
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
