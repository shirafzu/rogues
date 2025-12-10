/**
 * ChargedSlashAction - Charged slash combo
 * 溜め切り - Charge up and release a powerful wide slash
 *
 * Composition: ChargeAction wrapping a wide 360° slash
 * Note: This is actually just a ChargeAction configured for a slash
 */

import { ChargeAction } from '../attack/ChargeAction.js';
import { MeleeSwipeAction } from '../attack/MeleeSwipeAction.js';

export class ChargedSlashAction extends ChargeAction {
    constructor(config = {}) {
        // Configure the charged slash
        const slashConfig = {
            angle: config.slashAngle || Math.PI * 1.5, // 270 degrees (wide sweep)
            length: config.slashLength || 40,
            width: config.slashWidth || 12,
            damage: config.slashDamage !== undefined ? config.slashDamage : 1, // Will be multiplied by charge
            knockback: config.slashKnockback !== undefined ? config.slashKnockback : 1,
            swingDirection: 'horizontal',
            windupTime: 80,
            activeTime: 200, // Longer active time for wide slash
            recoveryTime: 200,
            slashColor: config.slashColor || 0xff00ff,
            element: config.element || null
        };

        // Configure charge
        super({
            minChargeTime: config.minChargeTime || 400,
            maxChargeTime: config.maxChargeTime || 2500,
            powerMultiplier: config.powerMultiplier || 4.0,
            minPowerMultiplier: config.minPowerMultiplier || 1.5,
            autoRelease: config.autoRelease !== undefined ? config.autoRelease : true,
            cancelable: config.cancelable !== undefined ? config.cancelable : true,
            chargeColor: config.chargeColor || 0xff00ff,
            showChargeIndicator: true,
            chargeParticleInterval: 120,
            wrappedActionType: MeleeSwipeAction,
            wrappedActionConfig: slashConfig,
            ...config
        });

        this.slashConfig = slashConfig;
    }

    /**
     * Factory methods
     */

    /**
     * Create standard charged slash
     */
    static createStandard(config = {}) {
        return new ChargedSlashAction({
            minChargeTime: 400,
            maxChargeTime: 2500,
            powerMultiplier: 4.0,
            slashAngle: Math.PI * 1.5,
            slashLength: 40,
            slashDamage: 1,
            ...config
        });
    }

    /**
     * Create quick charged slash (shorter charge, less power)
     */
    static createQuick(config = {}) {
        return new ChargedSlashAction({
            minChargeTime: 250,
            maxChargeTime: 1500,
            powerMultiplier: 2.5,
            slashAngle: Math.PI,
            slashLength: 35,
            slashDamage: 1,
            ...config
        });
    }

    /**
     * Create ultimate charged slash (long charge, massive power)
     */
    static createUltimate(config = {}) {
        return new ChargedSlashAction({
            minChargeTime: 800,
            maxChargeTime: 4000,
            powerMultiplier: 6.0,
            minPowerMultiplier: 2.0,
            slashAngle: Math.PI * 2, // Full 360°
            slashLength: 50,
            slashDamage: 1.5,
            slashKnockback: 1.5,
            ...config
        });
    }

    /**
     * Create manual release charged slash (no auto-release)
     */
    static createManual(config = {}) {
        return new ChargedSlashAction({
            minChargeTime: 300,
            maxChargeTime: 3000,
            powerMultiplier: 4.0,
            autoRelease: false,
            slashAngle: Math.PI * 1.5,
            slashLength: 40,
            ...config
        });
    }
}
