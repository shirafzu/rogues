/**
 * TestLongPressAction - Charging explosion for testing long press gesture
 * Triggered by: LONG_PRESS gesture (≤20px, >500ms)
 * Effect: Surrounding explosion that charges up (radius 100, continuous)
 */

import * as THREE from 'three';
import { BaseAction } from '../core/BaseAction.js';

export class TestLongPressAction extends BaseAction {
    constructor(config = {}) {
        super({
            cooldown: 500,
            blocksMovement: true,
            canExecuteWhileMoving: false,
            damage: 5, // Damage per tick
            tickRate: 100, // Damage every 100ms
            minRadius: 15, // Reduced from 30
            maxRadius: 40, // Reduced from 100
            chargeTime: 2000, // 2 seconds to full charge
            color: 0xff0000,
            ...config
        });

        // Visual elements
        this.attackMesh = null;
        this.lastTickTime = 0;
        this.chargeProgress = 0;
        this.position = null;
    }

    /**
     * Execute the attack
     */
    onExecute(context) {
        if (!this.owner || !this.owner.game) {
            console.error('[TestLongPressAction] No owner or game reference');
            return false;
        }

        this.position = context.getWorldPosition();
        this.lastTickTime = performance.now();
        this.chargeProgress = 0;

        // Create visual indicator
        this.createVisual(this.position);

        console.log('[TestLongPressAction] Started charging');

        return true;
    }

    /**
     * Create visual effect
     */
    createVisual(position) {
        // Create circular charging indicator
        const geometry = new THREE.RingGeometry(
            this.config.minRadius * 0.8,
            this.config.minRadius,
            32
        );
        const material = new THREE.MeshBasicMaterial({
            color: this.config.color,
            transparent: true,
            opacity: 0.7,
            side: THREE.DoubleSide
        });

        this.attackMesh = new THREE.Mesh(geometry, material);
        this.attackMesh.position.copy(position);
        this.attackMesh.position.y += 0.5;
        this.attackMesh.rotation.x = -Math.PI / 2;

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
        const elapsed = this.getDuration();

        // Update charge progress
        this.chargeProgress = Math.min(1, elapsed / this.config.chargeTime);

        // Update visual
        if (this.attackMesh) {
            const currentRadius = THREE.MathUtils.lerp(
                this.config.minRadius,
                this.config.maxRadius,
                this.chargeProgress
            );

            // Update ring geometry
            const geometry = new THREE.RingGeometry(
                currentRadius * 0.8,
                currentRadius,
                32
            );

            // Dispose old geometry
            if (this.attackMesh.geometry) {
                this.attackMesh.geometry.dispose();
            }

            this.attackMesh.geometry = geometry;

            // Pulse effect
            const pulse = Math.sin(elapsed * 0.01) * 0.1 + 0.9;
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
        if (!this.owner.game.entityManager || !this.position) {
            return;
        }

        const entities = this.owner.game.entityManager.getEntitiesByType('enemy');
        const currentRadius = THREE.MathUtils.lerp(
            this.config.minRadius,
            this.config.maxRadius,
            this.chargeProgress
        );

        let hitCount = 0;

        for (const enemy of entities) {
            // Check distance
            const distance = this.position.distanceTo(enemy.position);
            if (distance <= currentRadius) {
                // Apply damage (charged damage increases with charge)
                const chargeDamage = this.config.damage * (1 + this.chargeProgress);
                if (enemy.takeDamage) {
                    enemy.takeDamage(chargeDamage, this.owner);
                    hitCount++;
                }
            }
        }

        if (hitCount > 0) {
            console.log(`[TestLongPressAction] Tick damage to ${hitCount} enemies (charge: ${(this.chargeProgress * 100).toFixed(0)}%)`);
        }
    }

    /**
     * Check if action is complete
     * Long press continues until gesture ends
     */
    checkComplete() {
        // This action should be manually completed by gesture end
        return false;
    }

    /**
     * Cleanup
     */
    onComplete() {
        console.log(`[TestLongPressAction] Completed (charge: ${(this.chargeProgress * 100).toFixed(0)}%)`);
        this.removeVisual();
    }

    /**
     * Cancel action
     */
    onCancel() {
        console.log('[TestLongPressAction] Cancelled');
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
