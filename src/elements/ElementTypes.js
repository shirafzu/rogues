/**
 * ElementTypes - Element definitions and properties
 */

export const ElementCategory = {
    ENERGY: 'energy',
    SOLID: 'solid',
    FLUID: 'fluid',
    SPECIAL: 'special'
};

export const ElementPhase = {
    CORE: 1,      // Basic elements
    DERIVED: 2,   // Combinations
    COMPLEX: 3    // Advanced/rare
};

/**
 * Element definitions
 */
export const Elements = {
    // Energy elements
    fire: {
        id: 'fire',
        name: '火',
        category: ElementCategory.ENERGY,
        phase: ElementPhase.CORE,
        accumulation: true,
        properties: {
            damaging: true,
            spreading: true,
            heatsource: true
        },
        defaultDuration: 2000,
        defaultIntensity: 1.0,
        tickInterval: 400,
        tickDamage: 1,
        spreadRadius: 150,
        visualEffect: {
            color: 0xff5722,
            pulseColors: [0xff5722, 0xff9800],
            pulseInterval: 120
        }
    },

    electric: {
        id: 'electric',
        name: '雷',
        category: ElementCategory.ENERGY,
        phase: ElementPhase.CORE,
        accumulation: true,
        properties: {
            damaging: true,
            chaining: true,
            stunning: true
        },
        defaultDuration: 1500,
        defaultIntensity: 1.0,
        tickInterval: 300,
        tickDamage: 0.5,
        chainRadius: 100,
        maxChains: 5,
        visualEffect: {
            color: 0xffeb3b,
            pulseColors: [0xffeb3b, 0xffffff],
            pulseInterval: 50
        }
    },

    cold: {
        id: 'cold',
        name: '氷',
        category: ElementCategory.ENERGY,
        phase: ElementPhase.CORE,
        accumulation: true,
        properties: {
            slowing: true,
            freezing: true
        },
        defaultDuration: 3000,
        defaultIntensity: 1.0,
        slowAmount: 0.5,
        freezeThreshold: 2.0,
        visualEffect: {
            color: 0x00bcd4,
            pulseColors: [0x00bcd4, 0xb3e5fc],
            pulseInterval: 200
        }
    },

    water: {
        id: 'water',
        name: '水',
        category: ElementCategory.FLUID,
        phase: ElementPhase.CORE,
        accumulation: false,
        properties: {
            conducting: true,
            extinguishing: true
        },
        defaultDuration: 5000,
        defaultIntensity: 1.0,
        visualEffect: {
            color: 0x2196f3,
            pulseColors: [0x2196f3, 0x64b5f6],
            pulseInterval: 300
        }
    },

    wind: {
        id: 'wind',
        name: '風',
        category: ElementCategory.ENERGY,
        phase: ElementPhase.CORE,
        accumulation: false,
        properties: {
            spreading: true,
            pushing: true
        },
        defaultDuration: 2000,
        defaultIntensity: 1.0,
        pushForce: 5,
        visualEffect: {
            color: 0x81c784,
            pulseColors: [0x81c784, 0xc8e6c9],
            pulseInterval: 100
        }
    },

    // Solid elements
    metal: {
        id: 'metal',
        name: '金属',
        category: ElementCategory.SOLID,
        phase: ElementPhase.CORE,
        accumulation: false,
        properties: {
            conducting: true,
            magnetic: true
        },
        defaultDuration: 0, // Permanent
        defaultIntensity: 1.0,
        visualEffect: {
            color: 0x9e9e9e,
            pulseColors: [0x9e9e9e, 0xbdbdbd],
            pulseInterval: 500
        }
    },

    wood: {
        id: 'wood',
        name: '木',
        category: ElementCategory.SOLID,
        phase: ElementPhase.CORE,
        accumulation: false,
        properties: {
            flammable: true
        },
        defaultDuration: 0,
        defaultIntensity: 1.0,
        visualEffect: {
            color: 0x795548,
            pulseColors: [0x795548, 0xa1887f],
            pulseInterval: 500
        }
    },

    // Fluid elements
    oil: {
        id: 'oil',
        name: '油',
        category: ElementCategory.FLUID,
        phase: ElementPhase.DERIVED,
        accumulation: false,
        properties: {
            flammable: true,
            slippery: true
        },
        defaultDuration: 8000,
        defaultIntensity: 1.0,
        visualEffect: {
            color: 0x424242,
            pulseColors: [0x424242, 0x616161],
            pulseInterval: 400
        }
    },

    steam: {
        id: 'steam',
        name: '蒸気',
        category: ElementCategory.FLUID,
        phase: ElementPhase.DERIVED,
        accumulation: false,
        properties: {
            obscuring: true,
            hot: true
        },
        defaultDuration: 3000,
        defaultIntensity: 1.0,
        visualEffect: {
            color: 0xeceff1,
            pulseColors: [0xeceff1, 0xffffff],
            pulseInterval: 150
        }
    },

    // Special elements
    poison: {
        id: 'poison',
        name: '毒',
        category: ElementCategory.SPECIAL,
        phase: ElementPhase.DERIVED,
        accumulation: true,
        properties: {
            damaging: true,
            debuffing: true
        },
        defaultDuration: 5000,
        defaultIntensity: 1.0,
        tickInterval: 500,
        tickDamage: 0.5,
        visualEffect: {
            color: 0x9c27b0,
            pulseColors: [0x9c27b0, 0xce93d8],
            pulseInterval: 250
        }
    },

    acid: {
        id: 'acid',
        name: '酸',
        category: ElementCategory.SPECIAL,
        phase: ElementPhase.DERIVED,
        accumulation: true,
        properties: {
            damaging: true,
            corroding: true
        },
        defaultDuration: 4000,
        defaultIntensity: 1.0,
        tickInterval: 400,
        tickDamage: 1,
        visualEffect: {
            color: 0xcddc39,
            pulseColors: [0xcddc39, 0xe6ee9c],
            pulseInterval: 200
        }
    },

    plasma: {
        id: 'plasma',
        name: 'プラズマ',
        category: ElementCategory.ENERGY,
        phase: ElementPhase.COMPLEX,
        accumulation: false,
        properties: {
            damaging: true,
            penetrating: true
        },
        defaultDuration: 1000,
        defaultIntensity: 2.0,
        tickInterval: 200,
        tickDamage: 2,
        visualEffect: {
            color: 0xe040fb,
            pulseColors: [0xe040fb, 0xea80fc],
            pulseInterval: 50
        }
    },

    ice_solid: {
        id: 'ice_solid',
        name: '氷塊',
        category: ElementCategory.SOLID,
        phase: ElementPhase.DERIVED,
        accumulation: false,
        properties: {
            freezing: true,
            blocking: true
        },
        defaultDuration: 4000,
        defaultIntensity: 1.5,
        visualEffect: {
            color: 0x80deea,
            pulseColors: [0x80deea, 0xe0f7fa],
            pulseInterval: 400
        }
    }
};

/**
 * Material types and their element resistances
 */
export const MaterialTypes = {
    flesh: {
        id: 'flesh',
        name: '肉体',
        thresholds: {
            fire: 0.6,
            cold: 0.5,
            water: 0.6,
            electric: 0.5,
            poison: 0.6,
            acid: 0.6
        }
    },
    metal: {
        id: 'metal',
        name: '金属',
        thresholds: {
            fire: 0,
            cold: 0.6,
            water: 0.3,
            electric: 1.0,
            poison: 0,
            acid: 0.6
        }
    },
    wood: {
        id: 'wood',
        name: '木材',
        thresholds: {
            fire: 0.6,
            cold: 0.3,
            water: 0.7,
            electric: 0.3,
            poison: 0.3,
            acid: 0.5
        }
    },
    rock: {
        id: 'rock',
        name: '岩石',
        thresholds: {
            fire: 0,
            cold: 0.2,
            water: 0.1,
            electric: 0,
            poison: 0,
            acid: 0.3
        }
    },
    vegetation: {
        id: 'vegetation',
        name: '植物',
        thresholds: {
            fire: 0.9,
            cold: 0.5,
            water: 0.9,
            electric: 0.3,
            poison: 0.5,
            acid: 0.5
        }
    }
};

/**
 * Opposing element pairs
 */
export const OpposingElements = {
    fire: ['cold', 'water'],
    cold: ['fire'],
    water: ['fire'],
    electric: ['magnetism']
};

/**
 * Get element definition by ID
 */
export function getElement(elementId) {
    return Elements[elementId] || null;
}

/**
 * Check if element is damaging
 */
export function isDamaging(elementId) {
    const element = Elements[elementId];
    return element?.properties?.damaging || false;
}

/**
 * Check if elements are opposing
 */
export function areOpposing(element1, element2) {
    const opposing = OpposingElements[element1];
    return opposing?.includes(element2) || false;
}

/**
 * Get material threshold for element
 */
export function getMaterialThreshold(materialId, elementId) {
    const material = MaterialTypes[materialId];
    if (!material) return 0.5; // Default
    return material.thresholds[elementId] ?? 0.5;
}
