/**
 * ChargeAction - Parameterizable charge/power-up action
 * 溜め - Charge up power before releasing
 *
 * Features:
 * - Configurable min/max charge time
 * - Power multiplier scales with charge time
 * - Can wrap/modify another action
 * - Visual charge indicator
 * - Release to execute powered-up action
 */

import * as THREE from 'three';
import { BaseAction } from '../core/BaseAction.js';

export class ChargeAction extends BaseAction {
    constructor(config = {}) {
        super(config);

        // Charge parameters (all configurable)
        this.minChargeTime = config.minChargeTime || 300; // Min time to release (ms)
        this.maxChargeTime = config.maxChargeTime || 2000; // Max charge time (ms)
        this.powerMultiplier = config.powerMultiplier || 3.0; // Max power multiplier at full charge
        this.minPowerMultiplier = config.minPowerMultiplier || 1.0; // Power at min charge

        // Wrapped action (the action to execute when released)
        this.wrappedActionType = config.wrappedActionType || null; // Action class
        this.wrappedActionConfig = config.wrappedActionConfig || {}; // Config for wrapped action

        // Charge behavior
        this.autoRelease = config.autoRelease !== undefined ? config.autoRelease : true; // Auto-release at max charge
        this.cancelable = config.cancelable !== undefined ? config.cancelable : true; // Can be cancelled
        this.chargeSpeed = config.chargeSpeed || 1.0; // Charge accumulation speed multiplier

        // Visual effects
        this.chargeColor = config.chargeColor || 0xff00ff;
        this.showChargeIndicator = config.showChargeIndicator !== undefined ? config.showChargeIndicator : true;
        this.chargeParticleInterval = config.chargeParticleInterval || 100; // ms between charge particles

        // State
        this.phase = 'charging'; // 'charging' -> 'releasing' -> 'executing'
        this.phaseStartTime = 0;
        this.chargeStartTime = 0;
        this.currentChargeDuration = 0;
        this.lastParticleTime = 0;
        this.chargeLevel = 0; // 0 to 1
        this.wrappedAction = null;
        this.chargeIndicatorMesh = null;
    }

    execute(character, context, game) {
        super.execute(character, context, game);

        this.phaseStartTime = performance.now();
        this.chargeStartTime = this.phaseStartTime;
        this.lastParticleTime = this.phaseStartTime;
        this.phase = 'charging';
        this.currentChargeDuration = 0;
        this.chargeLevel = 0;

        // Create charge indicator
        if (this.showChargeIndicator) {
            this.createChargeIndicator();
        }

        console.log(`[ChargeAction] Charging started - min: ${this.minChargeTime}ms, max: ${this.maxChargeTime}ms`);
    }

    /**
     * Create visual charge indicator
     */
    createChargeIndicator() {
        if (!this.game || !this.game.scene) return;

        // Create expanding sphere indicator
        const geometry = new THREE.SphereGeometry(5, 16, 16);
        const material = new THREE.MeshBasicMaterial({
            color: this.chargeColor,
            transparent: true,
            opacity: 0.3,
            wireframe: true
        });

        this.chargeIndicatorMesh = new THREE.Mesh(geometry, material);
        this.chargeIndicatorMesh.position.copy(this.character.position);
        this.chargeIndicatorMesh.position.y += 1;

        if (this.game && this.game.scene) {
            this.game.scene.add(this.chargeIndicatorMesh);
        }
    }

    update(deltaTime) {
        if (!this.isActive) return;

        const now = performance.now();

        if (this.phase === 'charging') {
            this.updateCharging(now, deltaTime);
        } else if (this.phase === 'releasing') {
            this.updateReleasing(deltaTime);
        } else if (this.phase === 'executing') {
            this.updateExecuting(deltaTime);
        }
    }

    /**
     * Update charging phase
     */
    updateCharging(now, deltaTime) {
        // Update charge duration
        this.currentChargeDuration = now - this.chargeStartTime;

        // Calculate charge level (0 to 1)
        const chargeProgress = Math.min(
            (this.currentChargeDuration - this.minChargeTime) / (this.maxChargeTime - this.minChargeTime),
            1.0
        );
        this.chargeLevel = Math.max(0, chargeProgress);

        // Update visual indicator
        if (this.chargeIndicatorMesh) {
            // Scale based on charge level
            const scale = 1.0 + this.chargeLevel * 2.0;
            this.chargeIndicatorMesh.scale.set(scale, scale, scale);

            // Pulse opacity
            const pulse = Math.sin(now * 0.01) * 0.2 + 0.5;
            this.chargeIndicatorMesh.material.opacity = 0.3 + this.chargeLevel * pulse;

            // Update position to follow character
            this.chargeIndicatorMesh.position.copy(this.character.position);
            this.chargeIndicatorMesh.position.y += 1;

            // Rotate for visual effect
            this.chargeIndicatorMesh.rotation.y += deltaTime * 0.002;
        }

        // Create charge particles periodically
        const particleElapsed = now - this.lastParticleTime;
        if (particleElapsed >= this.chargeParticleInterval && this.game && this.game.particleSystem) {
            const chargePos = this.character.position.clone();
            chargePos.y += 1;
            const radius = 5 + this.chargeLevel * 10;
            this.game.particleSystem.createChargeEffect(chargePos, radius, this.chargeColor);
            this.lastParticleTime = now;
        }

        // Auto-release at max charge
        if (this.autoRelease && this.currentChargeDuration >= this.maxChargeTime) {
            console.log(`[ChargeAction] Auto-releasing at max charge`);
            this.releaseCharge();
        }
    }

    /**
     * Update releasing phase (brief moment between charging and executing)
     */
    updateReleasing(deltaTime) {
        // Transition immediately to executing
        this.startExecuting();
    }

    /**
     * Update executing phase (wrapped action is running)
     */
    updateExecuting(deltaTime) {
        if (!this.wrappedAction) {
            // No wrapped action, complete immediately
            this.complete();
            return;
        }

        // Update wrapped action
        this.wrappedAction.update(deltaTime);

        // Check if wrapped action is complete
        if (this.wrappedAction.checkComplete()) {
            console.log(`[ChargeAction] Wrapped action completed`);
            this.complete();
        }
    }

    /**
     * Release the charge (called externally or by auto-release)
     */
    releaseCharge() {
        if (this.phase !== 'charging') return;

        // Check if minimum charge time reached
        if (this.currentChargeDuration < this.minChargeTime) {
            console.log(`[ChargeAction] Release too early (${this.currentChargeDuration}ms < ${this.minChargeTime}ms)`);
            return;
        }

        this.phase = 'releasing';
        this.phaseStartTime = performance.now();

        // Calculate final power multiplier
        const powerMultiplier = this.minPowerMultiplier +
            (this.powerMultiplier - this.minPowerMultiplier) * this.chargeLevel;

        console.log(`[ChargeAction] Releasing charge - level: ${(this.chargeLevel * 100).toFixed(0)}%, power: ${powerMultiplier.toFixed(2)}x`);

        // Hide charge indicator
        if (this.chargeIndicatorMesh && this.game && this.game.scene) {
            this.game.scene.remove(this.chargeIndicatorMesh);
            if (this.chargeIndicatorMesh.geometry) this.chargeIndicatorMesh.geometry.dispose();
            if (this.chargeIndicatorMesh.material) this.chargeIndicatorMesh.material.dispose();
            this.chargeIndicatorMesh = null;
        }

        // Create release burst effect
        if (this.game && this.game.particleSystem) {
            const burstPos = this.character.position.clone();
            burstPos.y += 1;
            this.game.particleSystem.createExplosion(burstPos, 15 + this.chargeLevel * 10, this.chargeColor);
        }
    }

    /**
     * Start executing wrapped action
     */
    startExecuting() {
        this.phase = 'executing';
        this.phaseStartTime = performance.now();

        if (!this.wrappedActionType) {
            console.warn(`[ChargeAction] No wrapped action type specified`);
            this.complete();
            return;
        }

        // Calculate power multiplier
        const powerMultiplier = this.minPowerMultiplier +
            (this.powerMultiplier - this.minPowerMultiplier) * this.chargeLevel;

        // Create and configure wrapped action with power boost
        const boostedConfig = { ...this.wrappedActionConfig };

        // Apply power multiplier to damage
        if (boostedConfig.damage !== undefined) {
            boostedConfig.damage *= powerMultiplier;
        } else {
            boostedConfig.damage = 1 * powerMultiplier;
        }

        // Scale other properties based on charge level
        if (boostedConfig.radius !== undefined) {
            boostedConfig.radius *= (1 + this.chargeLevel * 0.5); // Up to 50% larger
        }
        if (boostedConfig.length !== undefined) {
            boostedConfig.length *= (1 + this.chargeLevel * 0.3); // Up to 30% longer
        }
        if (boostedConfig.knockback !== undefined) {
            boostedConfig.knockback *= (1 + this.chargeLevel * 0.5);
        }

        // Create wrapped action instance
        this.wrappedAction = new this.wrappedActionType(boostedConfig);

        // Execute wrapped action
        this.wrappedAction.execute(this.character, this.context, this.game);

        console.log(`[ChargeAction] Executing wrapped action with ${powerMultiplier.toFixed(2)}x power`);
    }

    /**
     * Cancel charging
     */
    cancel() {
        if (!this.cancelable || this.phase !== 'charging') return;

        console.log(`[ChargeAction] Charge cancelled`);
        this.complete();
    }

    complete() {
        // Clean up charge indicator
        if (this.chargeIndicatorMesh && this.game && this.game.scene) {
            this.game.scene.remove(this.chargeIndicatorMesh);
            if (this.chargeIndicatorMesh.geometry) this.chargeIndicatorMesh.geometry.dispose();
            if (this.chargeIndicatorMesh.material) this.chargeIndicatorMesh.material.dispose();
            this.chargeIndicatorMesh = null;
        }

        // Clean up wrapped action
        if (this.wrappedAction) {
            this.wrappedAction.complete();
            this.wrappedAction = null;
        }

        super.complete();
    }

    checkComplete() {
        return !this.isActive;
    }

    /**
     * Get current charge level (0 to 1)
     */
    getChargeLevel() {
        return this.chargeLevel;
    }

    /**
     * Check if charge can be released
     */
    canRelease() {
        return this.phase === 'charging' && this.currentChargeDuration >= this.minChargeTime;
    }

    /**
     * Factory methods for common configurations
     */

    /**
     * Create quick charge (short charge time)
     */
    static createQuickCharge(wrappedActionType, config = {}) {
        return new ChargeAction({
            minChargeTime: 200,
            maxChargeTime: 800,
            powerMultiplier: 2.0,
            wrappedActionType,
            wrappedActionConfig: config,
            chargeParticleInterval: 80
        });
    }

    /**
     * Create power charge (long charge time, high multiplier)
     */
    static createPowerCharge(wrappedActionType, config = {}) {
        return new ChargeAction({
            minChargeTime: 500,
            maxChargeTime: 3000,
            powerMultiplier: 5.0,
            wrappedActionType,
            wrappedActionConfig: config,
            chargeParticleInterval: 120
        });
    }

    /**
     * Create manual charge (no auto-release)
     */
    static createManualCharge(wrappedActionType, config = {}) {
        return new ChargeAction({
            minChargeTime: 300,
            maxChargeTime: 2000,
            powerMultiplier: 3.0,
            autoRelease: false,
            wrappedActionType,
            wrappedActionConfig: config
        });
    }

    /**
     * Create instant charge (no minimum time)
     */
    static createInstantCharge(wrappedActionType, config = {}) {
        return new ChargeAction({
            minChargeTime: 0,
            maxChargeTime: 1500,
            powerMultiplier: 2.5,
            wrappedActionType,
            wrappedActionConfig: config,
            chargeParticleInterval: 60
        });
    }
}
