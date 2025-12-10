/**
 * TestLongScrollAction - Dash attack for testing long scroll gesture
 * Triggered by: LONG_SCROLL gesture (≥250px drag)
 * Effect: Dash attack in scroll direction with trail
 */

import * as THREE from 'three';
import { BaseAction } from '../core/BaseAction.js';

export class TestLongScrollAction extends BaseAction {
    constructor(config = {}) {
        super({
            cooldown: 600,
            blocksMovement: true,
            canExecuteWhileMoving: true,
            damage: 0, // No damage - this is a movement action
            dashDistance: 60, // Reduced from 150
            dashDuration: 300, // Reduced from 400ms
            trailWidth: 15, // Reduced from 40
            color: 0xff8800,
            ...config
        });

        // Visual elements
        this.trailMeshes = [];
        this.dashStartTime = 0;
        this.direction = null;
        this.startPosition = null;
        this.endPosition = null;
        this.dashProgress = 0;
    }

    /**
     * Execute the attack
     */
    onExecute(context) {
        if (!this.owner || !this.owner.game) {
            console.error('[TestLongScrollAction] No owner or game reference');
            return false;
        }

        this.startPosition = this.owner.position.clone();
        this.direction = context.getDirection();
        this.dashStartTime = performance.now();
        this.dashProgress = 0;

        // Calculate end position
        this.endPosition = this.startPosition.clone().add(
            this.direction.clone().multiplyScalar(this.config.dashDistance)
        );

        console.log(`[TestLongScrollAction] Dash started in direction (${this.direction.x.toFixed(2)}, ${this.direction.z.toFixed(2)})`);

        return true;
    }

    /**
     * Update the action
     */
    onUpdate(deltaTime) {
        const elapsed = performance.now() - this.dashStartTime;
        this.dashProgress = Math.min(1, elapsed / this.config.dashDuration);

        if (this.owner && this.startPosition && this.endPosition) {
            // Interpolate position (ease-out curve)
            const easeProgress = 1 - Math.pow(1 - this.dashProgress, 3);
            const currentPos = new THREE.Vector3().lerpVectors(
                this.startPosition,
                this.endPosition,
                easeProgress
            );

            // Update character position
            this.owner.position.copy(currentPos);

            // Create trail effect
            if (this.dashProgress < 1) {
                this.createTrailSegment(currentPos);
                this.detectHits(currentPos);
            }

            // Clean up old trail segments
            this.updateTrail();
        }
    }

    /**
     * Create trail segment
     */
    createTrailSegment(position) {
        // Create trail segment (circular marker)
        const geometry = new THREE.CircleGeometry(this.config.trailWidth / 2, 16);
        const material = new THREE.MeshBasicMaterial({
            color: this.config.color,
            transparent: true,
            opacity: 0.6,
            side: THREE.DoubleSide
        });

        const trailMesh = new THREE.Mesh(geometry, material);
        trailMesh.position.copy(position);
        trailMesh.position.y += 0.3;
        trailMesh.rotation.x = -Math.PI / 2;
        trailMesh.userData.createdAt = performance.now();

        // Add to scene
        if (this.owner.game.scene) {
            this.owner.game.scene.add(trailMesh);
            this.trailMeshes.push(trailMesh);
        }
    }

    /**
     * Update trail (fade out old segments)
     */
    updateTrail() {
        const now = performance.now();
        const trailLifetime = 500; // ms

        // Remove old trail segments
        this.trailMeshes = this.trailMeshes.filter(mesh => {
            const age = now - mesh.userData.createdAt;

            if (age > trailLifetime) {
                // Remove from scene
                if (mesh.parent) {
                    mesh.parent.remove(mesh);
                }
                mesh.geometry.dispose();
                mesh.material.dispose();
                return false;
            }

            // Fade out
            const fadeProgress = age / trailLifetime;
            mesh.material.opacity = 0.6 * (1 - fadeProgress);

            return true;
        });
    }

    /**
     * Detect hits on enemies (disabled - this is a movement action)
     */
    detectHits(currentPosition) {
        // This is a movement action, not an attack
        // No damage or collision detection with enemies
    }

    /**
     * Check if action is complete
     */
    checkComplete() {
        return this.dashProgress >= 1;
    }

    /**
     * Cleanup
     */
    onComplete() {
        console.log('[TestLongScrollAction] Dash completed');
        // Trail will fade out naturally
        setTimeout(() => this.removeTrail(), 500);
    }

    /**
     * Cancel action
     */
    onCancel() {
        console.log('[TestLongScrollAction] Dash cancelled');
        this.removeTrail();
    }

    /**
     * Remove trail effect
     */
    removeTrail() {
        for (const mesh of this.trailMeshes) {
            if (mesh.parent) {
                mesh.parent.remove(mesh);
            }
            mesh.geometry.dispose();
            mesh.material.dispose();
        }
        this.trailMeshes = [];
    }

    /**
     * Cleanup
     */
    destroy() {
        this.removeTrail();
        super.destroy();
    }
}
