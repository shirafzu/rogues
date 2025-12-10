/**
 * SkillDefinition - Serializable skill data structure
 * Represents a complete skill (sequence of actions with multipliers)
 */
export class SkillDefinition {
    constructor(data = {}) {
        // Metadata
        this.id = data.id || this.generateId();
        this.name = data.name || 'New Skill';
        this.description = data.description || '';
        this.version = data.version || '1.0';
        this.created = data.created || Date.now();
        this.modified = data.modified || Date.now();

        // Base multipliers (applied to equipment stats)
        this.multipliers = {
            damage: data.multipliers?.damage ?? 1.0,
            speed: data.multipliers?.speed ?? 1.0,      // Affects timing
            range: data.multipliers?.range ?? 1.0,      // Affects length/radius
            size: data.multipliers?.size ?? 1.0,        // Affects width/angle
            cooldown: data.multipliers?.cooldown ?? 1.0 // Affects skill cooldown
        };

        // Action sequence
        this.actionSequence = (data.actionSequence || []).map(item => {
            if (item.type === 'action') {
                return new ActionDefinition(item);
            } else if (item.type === 'delay') {
                return new DelayDefinition(item);
            }
            return null;
        }).filter(item => item !== null);

        // Gesture/input configuration
        this.inputConfig = {
            gestureType: data.inputConfig?.gestureType || 'TAP',
            multiInput: data.inputConfig?.multiInput || false,
            multiInputCount: data.inputConfig?.multiInputCount || 1,
            multiInputWindow: data.inputConfig?.multiInputWindow || 500,
            continuous: data.inputConfig?.continuous || false,
            releaseToEnd: data.inputConfig?.releaseToEnd || true,
            charge: data.inputConfig?.charge || false,
            minChargeTime: data.inputConfig?.minChargeTime || 500,
            maxChargeTime: data.inputConfig?.maxChargeTime || 2500,
            chargePowerMultiplier: data.inputConfig?.chargePowerMultiplier || 3.0,
            cooldown: data.inputConfig?.cooldown || 500 // ms
        };

        // Visual configuration
        this.visual = {
            primaryColor: data.visual?.primaryColor || 0x00ffff,
            secondaryColor: data.visual?.secondaryColor || 0xffffff,
            effectIntensity: data.visual?.effectIntensity ?? 1.0
        };

        // Tags for organization
        this.tags = data.tags || [];
    }

    // Computed properties
    get totalDuration() {
        return this.actionSequence.reduce((total, item) => {
            if (item.type === 'action') {
                return total + item.getTotalDuration();
            } else if (item.type === 'delay') {
                return total + item.duration;
            }
            return total;
        }, 0);
    }

    get actionCount() {
        return this.actionSequence.filter(item => item.type === 'action').length;
    }

    get delayCount() {
        return this.actionSequence.filter(item => item.type === 'delay').length;
    }

    // Serialization
    toJSON() {
        return {
            id: this.id,
            name: this.name,
            description: this.description,
            version: this.version,
            created: this.created,
            modified: this.modified,
            multipliers: { ...this.multipliers },
            actionSequence: this.actionSequence.map(item => item.toJSON()),
            inputConfig: { ...this.inputConfig },
            visual: { ...this.visual },
            tags: [...this.tags]
        };
    }

    // Clone
    clone() {
        const cloned = new SkillDefinition(this.toJSON());
        cloned.id = this.generateId(); // New ID for clone
        cloned.name = this.name + ' (Copy)';
        cloned.created = Date.now();
        cloned.modified = Date.now();
        return cloned;
    }

    // ID generation
    generateId() {
        return `skill_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    }

    // Validation
    validate() {
        const errors = [];

        if (!this.name || this.name.trim() === '') {
            errors.push('Skill name is required');
        }

        if (this.actionCount === 0) {
            errors.push('Skill must have at least one action');
        }

        // Validate multipliers
        const multiplierKeys = ['damage', 'speed', 'range', 'size', 'cooldown'];
        for (const key of multiplierKeys) {
            if (typeof this.multipliers[key] !== 'number' || this.multipliers[key] <= 0) {
                errors.push(`Invalid multiplier: ${key}`);
            }
        }

        // Validate input config
        if (this.inputConfig.cooldown < 0) {
            errors.push('Cooldown cannot be negative');
        }

        return {
            valid: errors.length === 0,
            errors
        };
    }
}

/**
 * ActionDefinition - Single action in sequence
 */
export class ActionDefinition {
    constructor(data = {}) {
        this.type = 'action';
        this.actionType = data.actionType || 'MeleeSwipeAction'; // Class name
        this.config = data.config || {};
        this.localMultipliers = data.localMultipliers || {}; // Override skill multipliers
        this.id = data.id || this.generateId();
    }

    getTotalDuration() {
        const windupTime = this.config.windupTime || 100;
        const activeTime = this.config.activeTime || 150;
        const recoveryTime = this.config.recoveryTime || 200;
        return windupTime + activeTime + recoveryTime;
    }

    toJSON() {
        return {
            type: 'action',
            id: this.id,
            actionType: this.actionType,
            config: { ...this.config },
            localMultipliers: { ...this.localMultipliers }
        };
    }

    clone() {
        const cloned = new ActionDefinition(this.toJSON());
        cloned.id = this.generateId();
        return cloned;
    }

    generateId() {
        return `action_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    }
}

/**
 * DelayDefinition - Delay between actions
 */
export class DelayDefinition {
    constructor(data = {}) {
        this.type = 'delay';
        this.duration = data.duration || 50; // ms
        this.allowCancel = data.allowCancel || false;
        this.id = data.id || this.generateId();
    }

    toJSON() {
        return {
            type: 'delay',
            id: this.id,
            duration: this.duration,
            allowCancel: this.allowCancel
        };
    }

    clone() {
        const cloned = new DelayDefinition(this.toJSON());
        cloned.id = this.generateId();
        return cloned;
    }

    generateId() {
        return `delay_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    }
}
