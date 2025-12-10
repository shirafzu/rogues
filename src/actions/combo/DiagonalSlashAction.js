/**
 * DiagonalSlashAction - Diagonal slash combo
 * 袈裟斬り - Single diagonal slash (upper-right to lower-left)
 *
 * Composition: One horizontal swipe at an angle
 */

import { ComboAction } from './ComboAction.js';
import { MeleeSwipeAction } from '../attack/MeleeSwipeAction.js';

export class DiagonalSlashAction extends ComboAction {
    constructor(config = {}) {
        // Configure the diagonal slash
        const slashConfig = {
            angle: config.angle || Math.PI / 3, // 60 degrees
            length: config.length || 35,
            width: config.width || 10,
            damage: config.damage !== undefined ? config.damage : 1.2,
            knockback: config.knockback !== undefined ? config.knockback : 1.2,
            swingDirection: 'horizontal',
            reverse: false, // Right to left
            windupTime: config.windupTime || 120,
            activeTime: config.activeTime || 150,
            recoveryTime: config.recoveryTime || 180,
            slashColor: config.slashColor || 0x00ffff,
            element: config.element || null
        };

        // Create action sequence (just one slash)
        const actionSequence = [
            () => new MeleeSwipeAction(slashConfig)
        ];

        super({
            actionSequence,
            sequenceDelays: [],
            allowCancel: config.allowCancel !== undefined ? config.allowCancel : false,
            ...config
        });

        this.slashConfig = slashConfig;
    }

    /**
     * Factory methods
     */

    /**
     * Create standard diagonal slash
     */
    static createStandard(config = {}) {
        return new DiagonalSlashAction({
            angle: Math.PI / 3,
            length: 35,
            damage: 1.2,
            knockback: 1.2,
            ...config
        });
    }

    /**
     * Create wide diagonal slash
     */
    static createWide(config = {}) {
        return new DiagonalSlashAction({
            angle: Math.PI / 2,
            length: 40,
            damage: 1.5,
            knockback: 1.5,
            windupTime: 150,
            activeTime: 180,
            ...config
        });
    }

    /**
     * Create quick diagonal slash
     */
    static createQuick(config = {}) {
        return new DiagonalSlashAction({
            angle: Math.PI / 4,
            length: 30,
            damage: 1.0,
            knockback: 1.0,
            windupTime: 80,
            activeTime: 120,
            recoveryTime: 150,
            ...config
        });
    }
}
