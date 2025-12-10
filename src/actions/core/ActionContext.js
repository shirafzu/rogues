/**
 * ActionContext - Context information for action execution
 * Contains all necessary information for executing an action
 */

import * as THREE from 'three';

/**
 * Action context class
 * Provides context information when an action is executed
 */
export class ActionContext {
    constructor({
        gesture = null,
        owner = null,
        target = null,
        worldPosition = null,
        direction = null,
        forceRanged = false,
        twoFingerRanged = false,
        combo = null,
        customData = {}
    }) {
        this.gesture = gesture;               // GestureData
        this.owner = owner;                   // CharacterController
        this.target = target;                 // Entity (optional)
        this.worldPosition = worldPosition;   // THREE.Vector3
        this.direction = direction;           // THREE.Vector3
        this.forceRanged = forceRanged;      // boolean (force ranged mode)
        this.twoFingerRanged = twoFingerRanged; // boolean (two-finger ranged)
        this.combo = combo;                   // ComboState (optional)
        this.customData = customData;         // any additional data
    }

    /**
     * Check if gesture has a valid direction
     */
    get hasGestureDirection() {
        return this.gesture &&
               this.gesture.direction &&
               this.gesture.direction.lengthSq() > 0;
    }

    /**
     * Get gesture direction (normalized)
     */
    get gestureDirection() {
        if (this.hasGestureDirection) {
            return this.gesture.direction.clone().normalize();
        }
        return null;
    }

    /**
     * Check if character has a valid movement direction
     */
    get hasMovementDirection() {
        return this.owner &&
               this.owner.lastMoveDirection &&
               this.owner.lastMoveDirection.lengthSq() > 0;
    }

    /**
     * Get movement direction (normalized)
     */
    get movementDirection() {
        if (this.hasMovementDirection) {
            return this.owner.lastMoveDirection.clone().normalize();
        }
        return null;
    }

    /**
     * Get direction for the action with priority:
     * 1. Explicitly provided direction
     * 2. Direction from gesture
     * 3. Direction to target
     * 4. Character's facing direction
     */
    getDirection() {
        // Priority 1: Explicitly provided direction
        if (this.direction && this.direction.lengthSq() > 0) {
            return this.direction.clone().normalize();
        }

        // Priority 2: Gesture direction
        if (this.hasGestureDirection) {
            return this.gestureDirection;
        }

        // Priority 3: Direction to target
        if (this.target && this.owner) {
            const toTarget = new THREE.Vector3()
                .subVectors(this.target.position, this.owner.position);
            toTarget.y = 0; // Keep on horizontal plane
            if (toTarget.lengthSq() > 0) {
                return toTarget.normalize();
            }
        }

        // Priority 4: Character's facing direction
        if (this.owner && this.owner.getFacingDirection) {
            const facing = this.owner.getFacingDirection();
            if (facing && facing.lengthSq() > 0) {
                return facing.clone().normalize();
            }
        }

        // Default: forward direction
        return new THREE.Vector3(0, 0, 1);
    }

    /**
     * Get world position for the action
     * Priority: worldPosition > gesture.position > owner.position
     */
    getWorldPosition() {
        if (this.worldPosition) {
            return this.worldPosition.clone();
        }

        if (this.gesture && this.gesture.position) {
            return this.gesture.position.clone();
        }

        if (this.owner && this.owner.position) {
            return this.owner.position.clone();
        }

        return new THREE.Vector3();
    }

    /**
     * Get target position
     */
    getTargetPosition() {
        if (this.target && this.target.position) {
            return this.target.position.clone();
        }

        return null;
    }

    /**
     * Check if this is a ranged action
     */
    isRanged() {
        return this.forceRanged || this.twoFingerRanged;
    }

    /**
     * Check if character is moving
     */
    isMoving() {
        if (this.gesture && this.gesture.isMoving !== undefined) {
            return this.gesture.isMoving;
        }

        if (this.owner && this.owner.inputState && this.owner.inputState.isMoving) {
            return this.owner.inputState.isMoving;
        }

        return false;
    }

    /**
     * Get gesture type
     */
    getGestureType() {
        return this.gesture ? this.gesture.type : null;
    }

    /**
     * Get distance from owner to target
     */
    getDistanceToTarget() {
        if (!this.target || !this.owner) {
            return Infinity;
        }

        return this.owner.position.distanceTo(this.target.position);
    }

    /**
     * Clone this context
     */
    clone() {
        return new ActionContext({
            gesture: this.gesture ? this.gesture.clone() : null,
            owner: this.owner,
            target: this.target,
            worldPosition: this.worldPosition ? this.worldPosition.clone() : null,
            direction: this.direction ? this.direction.clone() : null,
            forceRanged: this.forceRanged,
            twoFingerRanged: this.twoFingerRanged,
            combo: this.combo ? { ...this.combo } : null,
            customData: { ...this.customData }
        });
    }

    /**
     * Get debug string
     */
    toString() {
        const gestureType = this.getGestureType();
        const direction = this.getDirection();
        const position = this.getWorldPosition();

        return `ActionContext(gesture=${gestureType}, ` +
               `position=(${position.x.toFixed(1)}, ${position.y.toFixed(1)}, ${position.z.toFixed(1)}), ` +
               `direction=(${direction.x.toFixed(2)}, ${direction.y.toFixed(2)}, ${direction.z.toFixed(2)}), ` +
               `isRanged=${this.isRanged()}, isMoving=${this.isMoving()})`;
    }
}
