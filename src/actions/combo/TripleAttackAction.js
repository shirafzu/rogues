/**
 * TripleAttackAction - Triple slash combo
 * 三連撃 - Three consecutive slashes (right → left → right)
 *
 * Composition: Three horizontal swipes in alternating directions
 */

import { ComboAction } from './ComboAction.js';
import { MeleeSwipeAction } from '../attack/MeleeSwipeAction.js';

export class TripleAttackAction extends ComboAction {
    constructor(config = {}) {
        // Base configuration for each slash
        const baseSlashConfig = {
            angle: config.angle || Math.PI / 3,
            length: config.length || 30,
            width: config.width || 10,
            windupTime: config.windupTime || 80,
            activeTime: config.activeTime || 120,
            recoveryTime: config.recoveryTime || 100,
            slashColor: config.slashColor || 0x00ffff,
            element: config.element || null
        };

        // First slash: right to left
        const slash1Config = {
            ...baseSlashConfig,
            damage: config.damage1 !== undefined ? config.damage1 : 0.8,
            knockback: config.knockback1 !== undefined ? config.knockback1 : 0.8,
            reverse: false,
            windupTime: 100 // First slash has slightly longer windup
        };

        // Second slash: left to right
        const slash2Config = {
            ...baseSlashConfig,
            damage: config.damage2 !== undefined ? config.damage2 : 0.9,
            knockback: config.knockback2 !== undefined ? config.knockback2 : 0.9,
            reverse: true,
            windupTime: 60 // Faster follow-up
        };

        // Third slash: right to left (finisher)
        const slash3Config = {
            ...baseSlashConfig,
            damage: config.damage3 !== undefined ? config.damage3 : 1.2,
            knockback: config.knockback3 !== undefined ? config.knockback3 : 1.5,
            reverse: false,
            windupTime: 60,
            length: (config.length || 30) * 1.2, // Longer reach
            angle: (config.angle || Math.PI / 3) * 1.1, // Wider arc
            recoveryTime: 150 // Longer recovery on final hit
        };

        // Create action sequence
        const actionSequence = [
            () => new MeleeSwipeAction(slash1Config),
            () => new MeleeSwipeAction(slash2Config),
            () => new MeleeSwipeAction(slash3Config)
        ];

        // Delays between slashes (ms)
        const sequenceDelays = config.sequenceDelays || [50, 50];

        super({
            actionSequence,
            sequenceDelays,
            allowCancel: config.allowCancel !== undefined ? config.allowCancel : false,
            cancelWindows: config.cancelWindows || [false, true, false], // Can cancel after 2nd hit
            ...config
        });
    }

    /**
     * Factory methods
     */

    /**
     * Create standard triple attack
     */
    static createStandard(config = {}) {
        return new TripleAttackAction({
            angle: Math.PI / 3,
            length: 30,
            damage1: 0.8,
            damage2: 0.9,
            damage3: 1.2,
            ...config
        });
    }

    /**
     * Create fast triple attack (less damage, faster)
     */
    static createFast(config = {}) {
        return new TripleAttackAction({
            angle: Math.PI / 4,
            length: 25,
            damage1: 0.6,
            damage2: 0.7,
            damage3: 1.0,
            windupTime: 60,
            activeTime: 100,
            sequenceDelays: [30, 30],
            ...config
        });
    }

    /**
     * Create heavy triple attack (more damage, slower)
     */
    static createHeavy(config = {}) {
        return new TripleAttackAction({
            angle: Math.PI / 2,
            length: 35,
            damage1: 1.0,
            damage2: 1.2,
            damage3: 1.8,
            knockback3: 2.0,
            windupTime: 120,
            activeTime: 150,
            sequenceDelays: [80, 80],
            ...config
        });
    }

    /**
     * Create flowing triple attack (can cancel into next move)
     */
    static createFlowing(config = {}) {
        return new TripleAttackAction({
            angle: Math.PI / 3,
            length: 28,
            damage1: 0.7,
            damage2: 0.8,
            damage3: 1.0,
            allowCancel: true,
            cancelWindows: [false, true, true],
            sequenceDelays: [40, 40],
            ...config
        });
    }
}
