/**
 * WeaponData - Weapon definitions and configurations
 * Maps gestures to actions for each weapon type
 */

import { GestureType } from '../input/GestureTypes.js';

// Import all actions
import { MeleeSwipeAction } from '../actions/attack/MeleeSwipeAction.js';
import { ThrustAction } from '../actions/attack/ThrustAction.js';
import { ProjectileAction } from '../actions/attack/ProjectileAction.js';
import { LaserAction } from '../actions/attack/LaserAction.js';
import { ExplosionAction } from '../actions/attack/ExplosionAction.js';
import { RadialAction } from '../actions/attack/RadialAction.js';
import { ChargeAction } from '../actions/attack/ChargeAction.js';

import { DiagonalSlashAction } from '../actions/combo/DiagonalSlashAction.js';
import { TripleAttackAction } from '../actions/combo/TripleAttackAction.js';
import { ChargedSlashAction } from '../actions/combo/ChargedSlashAction.js';
import { SpinAttackAction } from '../actions/combo/SpinAttackAction.js';

/**
 * Weapon definition structure:
 * {
 *   id: string,
 *   name: string,
 *   description: string,
 *   gestureMappings: {
 *     [GestureType]: { actionClass, config, cooldown }
 *   }
 * }
 */

export const WeaponDefinitions = {
    /**
     * SWORD - Balanced melee weapon
     * Focus: Quick slashes and combos
     */
    sword: {
        id: 'sword',
        name: '剣',
        description: 'バランスの取れた近接武器',
        gestureMappings: {
            [GestureType.TAP]: {
                actionClass: MeleeSwipeAction,
                config: {
                    angle: Math.PI / 3,
                    length: 30,
                    damage: 1.0,
                    knockback: 1.0,
                    slashColor: 0x00ffff
                },
                cooldown: 400
            },
            [GestureType.LONG_PRESS]: {
                actionClass: ChargedSlashAction,
                config: {
                    minChargeTime: 400,
                    maxChargeTime: 2500,
                    powerMultiplier: 4.0,
                    slashAngle: Math.PI * 1.5,
                    slashLength: 40
                },
                cooldown: 1000
            },
            [GestureType.SWIPE]: {
                actionClass: DiagonalSlashAction,
                config: {
                    angle: Math.PI / 3,
                    length: 35,
                    damage: 1.2,
                    knockback: 1.2
                },
                cooldown: 500
            },
            [GestureType.MOVING_TAP]: {
                actionClass: ThrustAction,
                config: {
                    length: 40,
                    width: 5,
                    damage: 1.2,
                    knockback: 0.8,
                    piercing: false
                },
                cooldown: 450
            },
            [GestureType.MOVING_LONG]: {
                actionClass: TripleAttackAction,
                config: {
                    angle: Math.PI / 3,
                    length: 30,
                    damage1: 0.8,
                    damage2: 0.9,
                    damage3: 1.2
                },
                cooldown: 800
            },
            [GestureType.LONG_SCROLL]: {
                actionClass: SpinAttackAction,
                config: {
                    radius: 35,
                    spinDuration: 600,
                    rotationsPerSpin: 1.5,
                    damagePerTick: 0.4
                },
                cooldown: 1200
            }
        }
    },

    /**
     * HOOK - Chain/whip weapon
     * Focus: Long range pulls and area control
     */
    hook: {
        id: 'hook',
        name: 'フック',
        description: '長距離引き寄せ武器',
        gestureMappings: {
            [GestureType.TAP]: {
                actionClass: ThrustAction,
                config: {
                    length: 50,
                    width: 3,
                    damage: 0.8,
                    knockback: -1.0, // Negative = pull towards player
                    piercing: true,
                    shapeType: 'line',
                    thrustColor: 0xff6600
                },
                cooldown: 500
            },
            [GestureType.LONG_PRESS]: {
                actionClass: LaserAction,
                config: {
                    length: 80,
                    width: 3,
                    duration: 1000,
                    tickRate: 100,
                    damagePerTick: 0.3,
                    laserColor: 0xff6600
                },
                cooldown: 1500
            },
            [GestureType.SWIPE]: {
                actionClass: MeleeSwipeAction,
                config: {
                    angle: Math.PI / 2,
                    length: 45,
                    damage: 1.0,
                    knockback: 1.5,
                    slashColor: 0xff6600
                },
                cooldown: 600
            },
            [GestureType.MOVING_TAP]: {
                actionClass: ProjectileAction,
                config: {
                    speed: 150,
                    size: 3,
                    range: 200,
                    damage: 1.0,
                    homing: true,
                    projectileColor: 0xff6600
                },
                cooldown: 550
            },
            [GestureType.MOVING_LONG]: {
                actionClass: RadialAction,
                config: {
                    angle: Math.PI / 2,
                    rayCount: 5,
                    rayLength: 50,
                    damage: 0.8,
                    radialColor: 0xff6600
                },
                cooldown: 900
            },
            [GestureType.LONG_SCROLL]: {
                actionClass: ExplosionAction,
                config: {
                    radius: 40,
                    damage: 2.0,
                    knockback: 2.0,
                    chargeTime: 200,
                    explosionColor: 0xff6600
                },
                cooldown: 1300
            }
        }
    },

    /**
     * SPEAR - Long-range piercing weapon
     * Focus: Thrusts and penetrating attacks
     */
    spear: {
        id: 'spear',
        name: '槍',
        description: '長距離貫通武器',
        gestureMappings: {
            [GestureType.TAP]: {
                actionClass: ThrustAction,
                config: {
                    length: 45,
                    width: 4,
                    damage: 1.1,
                    knockback: 0.6,
                    piercing: true,
                    thrustColor: 0xffff00
                },
                cooldown: 400
            },
            [GestureType.LONG_PRESS]: {
                actionClass: ChargeAction,
                config: {
                    minChargeTime: 300,
                    maxChargeTime: 2000,
                    powerMultiplier: 3.5,
                    wrappedActionType: ThrustAction,
                    wrappedActionConfig: {
                        length: 60,
                        width: 6,
                        piercing: true,
                        thrustColor: 0xffff00
                    },
                    chargeColor: 0xffff00
                },
                cooldown: 1100
            },
            [GestureType.SWIPE]: {
                actionClass: ThrustAction,
                config: {
                    length: 50,
                    width: 5,
                    damage: 1.3,
                    knockback: 1.0,
                    piercing: true,
                    windupTime: 120,
                    thrustColor: 0xffff00
                },
                cooldown: 550
            },
            [GestureType.MOVING_TAP]: {
                actionClass: RadialAction,
                config: {
                    angle: Math.PI / 6, // Narrow cone
                    rayCount: 3,
                    rayLength: 55,
                    damage: 1.0,
                    piercing: true,
                    radialColor: 0xffff00
                },
                cooldown: 500
            },
            [GestureType.MOVING_LONG]: {
                actionClass: LaserAction,
                config: {
                    length: 100,
                    width: 4,
                    duration: 800,
                    tickRate: 100,
                    damagePerTick: 0.4,
                    laserColor: 0xffff00
                },
                cooldown: 1400
            },
            [GestureType.LONG_SCROLL]: {
                actionClass: SpinAttackAction,
                config: {
                    radius: 40,
                    arcAngle: Math.PI / 4, // Narrower arc for spear
                    spinDuration: 700,
                    rotationsPerSpin: 2,
                    damagePerTick: 0.5,
                    spinColor: 0xffff00
                },
                cooldown: 1200
            }
        }
    },

    /**
     * MAGIC - Ranged magical weapon
     * Focus: Projectiles and area effects
     */
    magic: {
        id: 'magic',
        name: '魔法',
        description: '遠距離魔法武器',
        gestureMappings: {
            [GestureType.TAP]: {
                actionClass: ProjectileAction,
                config: {
                    speed: 150,
                    size: 3,
                    range: 180,
                    damage: 1.0,
                    projectileColor: 0x9900ff
                },
                cooldown: 350
            },
            [GestureType.LONG_PRESS]: {
                actionClass: ExplosionAction,
                config: {
                    radius: 45,
                    damage: 2.5,
                    knockback: 2.0,
                    chargeTime: 400,
                    useGesturePosition: true,
                    explosionColor: 0x9900ff
                },
                cooldown: 1200
            },
            [GestureType.SWIPE]: {
                actionClass: LaserAction,
                config: {
                    length: 120,
                    width: 4,
                    duration: 600,
                    tickRate: 80,
                    damagePerTick: 0.4,
                    laserColor: 0x9900ff
                },
                cooldown: 900
            },
            [GestureType.MOVING_TAP]: {
                actionClass: ProjectileAction,
                config: {
                    speed: 120,
                    size: 4,
                    range: 200,
                    damage: 1.2,
                    homing: true,
                    projectileColor: 0x9900ff
                },
                cooldown: 500
            },
            [GestureType.MOVING_LONG]: {
                actionClass: RadialAction,
                config: {
                    angle: Math.PI * 2, // 360°
                    rayCount: 8,
                    rayLength: 50,
                    damage: 0.7,
                    radialColor: 0x9900ff
                },
                cooldown: 1000
            },
            [GestureType.LONG_SCROLL]: {
                actionClass: ChargeAction,
                config: {
                    minChargeTime: 500,
                    maxChargeTime: 3000,
                    powerMultiplier: 5.0,
                    wrappedActionType: ExplosionAction,
                    wrappedActionConfig: {
                        radius: 50,
                        damage: 3.0,
                        explosionColor: 0x9900ff
                    },
                    chargeColor: 0x9900ff
                },
                cooldown: 2000
            }
        }
    }
};

/**
 * Get weapon definition by ID
 */
export function getWeaponDefinition(weaponId) {
    return WeaponDefinitions[weaponId] || null;
}

/**
 * Get all available weapon IDs
 */
export function getAllWeaponIds() {
    return Object.keys(WeaponDefinitions);
}

/**
 * Get action config for weapon and gesture
 */
export function getActionForGesture(weaponId, gestureType) {
    const weapon = getWeaponDefinition(weaponId);
    if (!weapon) return null;

    return weapon.gestureMappings[gestureType] || null;
}
