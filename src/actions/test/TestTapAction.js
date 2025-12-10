/**
 * TestTapAction - Simple circular attack for testing tap gesture
 * Triggered by: TAP gesture (quick tap, ≤20px, ≤200ms)
 * Effect: Small circular attack around player (radius 50)
 */

import * as THREE from 'three';
import { BaseAction } from '../core/BaseAction.js';

export class TestTapAction extends BaseAction {
    constructor(config = {}) {
        super({
            cooldown: 300,
            blocksMovement: false,
            canExecuteWhileMoving: true,
            damage: 10,
            radius: 20, // Reduced from 50
            duration: 200, // ms
            color: 0x00ff00,
            ...config
        });

        // Visual elements
        this.attackMesh = null;
        this.fadeStartTime = 0;
    }

    /**
     * Execute the attack
     */
    onExecute(context) {
        if (!this.owner || !this.owner.game) {
            console.error('[TestTapAction] No owner or game reference');
            return false;
        }

        const position = context.getWorldPosition();

        // Create visual indicator
        this.createVisual(position);

        // Perform hit detection
        this.detectHits(position);

        // Start fade timer
        this.fadeStartTime = performance.now();

        return true;
    }

    /**
     * Create visual effect
     */
    createVisual(position) {
        // Create circular attack indicator
        const geometry = new THREE.CircleGeometry(this.config.radius, 32);
        const material = new THREE.MeshBasicMaterial({
            color: this.config.color,
            transparent: true,
            opacity: 0.6,
            side: THREE.DoubleSide
        });

        this.attackMesh = new THREE.Mesh(geometry, material);
        this.attackMesh.position.copy(position);
        this.attackMesh.position.y += 0.5; // Slightly above ground
        this.attackMesh.rotation.x = -Math.PI / 2; // Face up

        // Add to scene
        if (this.owner.game.scene) {
            this.owner.game.scene.add(this.attackMesh);
        }

        console.log(`[TestTapAction] Executed at position (${position.x.toFixed(1)}, ${position.z.toFixed(1)})`);
    }

    /**
     * Detect hits on enemies
     */
    detectHits(position) {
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

            // Check distance
            const distance = position.distanceTo(enemy.position);
            if (distance <= this.config.radius) {
                // Apply damage
                if (enemy.takeDamage) {
                    enemy.takeDamage(this.config.damage, this.owner);
                    this.recordHit(enemy);
                    hitCount++;
                }
            }
        }

        if (hitCount > 0) {
            console.log(`[TestTapAction] Hit ${hitCount} enemies`);
        }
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
            // Scale up slightly
            const scale = 1 + progress * 0.2;
            this.attackMesh.scale.set(scale, scale, 1);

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

            // Dispose geometry and material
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
