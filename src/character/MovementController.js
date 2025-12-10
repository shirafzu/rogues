/**
 * MovementController - Handles character movement
 * Multiple movement types: basic, accelerating, hopping
 */

import * as THREE from 'three';

/**
 * Base movement controller
 */
export class MovementController {
    constructor(character, options = {}) {
        this.character = character;
        this.speed = options.speed || 50;
        this.acceleration = options.acceleration || 200;
        this.friction = options.friction || 0.9;

        // Movement state
        this.isMoving = false;
        this.targetVelocity = new THREE.Vector3();

        // Terrain reference
        this.terrainManager = null;
    }

    /**
     * Set movement speed
     */
    setSpeed(speed) {
        this.speed = speed;
    }

    /**
     * Update movement
     */
    update(deltaTime) {
        const input = this.character.inputState;

        if (input.isMoving && input.moveDirection.lengthSq() > 0) {
            this.isMoving = true;

            // Calculate target velocity
            this.targetVelocity.copy(input.moveDirection).multiplyScalar(this.speed);

            // Apply terrain slope modifier
            this.applyTerrainModifier();

            // Apply movement
            this.character.velocity.lerp(this.targetVelocity, deltaTime * 10);
        } else {
            this.isMoving = false;

            // Decelerate
            this.character.velocity.multiplyScalar(this.friction);

            // Stop if very slow
            if (this.character.velocity.lengthSq() < 0.1) {
                this.character.velocity.set(0, 0, 0);
            }
        }

        // Update position
        const movement = this.character.velocity.clone().multiplyScalar(deltaTime);
        this.character.position.add(movement);
    }

    /**
     * Apply terrain slope modifier
     */
    applyTerrainModifier() {
        if (!this.character.terrainManager) return;

        const pos = this.character.position;
        const slope = this.character.terrainManager.getSlopeAt(pos.x, pos.z);

        // Slow down on steep slopes
        const slopeMultiplier = Math.max(0.3, 1 - slope * 0.5);
        this.targetVelocity.multiplyScalar(slopeMultiplier);

        // Check walkability
        if (!this.character.terrainManager.isWalkable(pos.x, pos.z)) {
            this.targetVelocity.multiplyScalar(0.1);
        }
    }

    /**
     * Cleanup
     */
    destroy() {
        this.character = null;
    }
}

/**
 * Accelerating movement controller
 * Gradual speed increase/decrease
 */
export class AcceleratingMovementController extends MovementController {
    constructor(character, options = {}) {
        super(character, options);

        this.currentSpeed = 0;
        this.maxSpeed = options.speed || 50;
        this.accelerationRate = options.accelerationRate || 100;
        this.decelerationRate = options.decelerationRate || 150;
    }

    update(deltaTime) {
        const input = this.character.inputState;

        if (input.isMoving && input.moveDirection.lengthSq() > 0) {
            // Accelerate
            this.currentSpeed = Math.min(
                this.maxSpeed,
                this.currentSpeed + this.accelerationRate * deltaTime
            );

            // Calculate velocity
            this.targetVelocity.copy(input.moveDirection).multiplyScalar(this.currentSpeed);
            this.applyTerrainModifier();

            this.character.velocity.copy(this.targetVelocity);
        } else {
            // Decelerate
            this.currentSpeed = Math.max(
                0,
                this.currentSpeed - this.decelerationRate * deltaTime
            );

            if (this.currentSpeed > 0 && this.character.velocity.lengthSq() > 0) {
                this.character.velocity.normalize().multiplyScalar(this.currentSpeed);
            } else {
                this.character.velocity.set(0, 0, 0);
            }
        }

        // Update position
        const movement = this.character.velocity.clone().multiplyScalar(deltaTime);
        this.character.position.add(movement);
    }

    setSpeed(speed) {
        this.maxSpeed = speed;
    }
}

/**
 * Hopping movement controller
 * Jump-based movement with pause cycles
 */
export class HoppingMovementController extends MovementController {
    constructor(character, options = {}) {
        super(character, options);

        this.hopDuration = options.hopDuration || 0.3;
        this.pauseDuration = options.pauseDuration || 0.2;
        this.hopHeight = options.hopHeight || 2;

        // State
        this.hopTimer = 0;
        this.pauseTimer = 0;
        this.isHopping = false;
        this.hopDirection = new THREE.Vector3();
        this.baseY = 0;
    }

    update(deltaTime) {
        const input = this.character.inputState;

        if (this.isHopping) {
            // During hop
            this.hopTimer += deltaTime;

            // Parabolic hop height
            const t = this.hopTimer / this.hopDuration;
            const heightOffset = Math.sin(t * Math.PI) * this.hopHeight;
            this.character.position.y = this.baseY + heightOffset;

            // Move in hop direction
            const movement = this.hopDirection.clone().multiplyScalar(this.speed * deltaTime);
            this.character.position.add(movement);

            // End hop
            if (this.hopTimer >= this.hopDuration) {
                this.isHopping = false;
                this.pauseTimer = 0;
                this.character.position.y = this.baseY;
            }
        } else {
            // Pause between hops
            this.pauseTimer += deltaTime;

            if (this.pauseTimer >= this.pauseDuration && input.isMoving) {
                // Start new hop
                this.startHop(input.moveDirection);
            }
        }

        // Update base Y from terrain
        if (this.character.terrainManager) {
            this.baseY = this.character.terrainManager.getHeightAt(
                this.character.position.x,
                this.character.position.z
            ) + 1.5;

            if (!this.isHopping) {
                this.character.position.y = this.baseY;
            }
        }
    }

    startHop(direction) {
        this.isHopping = true;
        this.hopTimer = 0;
        this.hopDirection.copy(direction).normalize();
        this.baseY = this.character.position.y;
    }
}

/**
 * Seek movement controller
 * Target-following movement for AI
 */
export class SeekMovementController extends MovementController {
    constructor(character, options = {}) {
        super(character, options);

        this.target = null;
        this.targetPosition = new THREE.Vector3();
        this.arriveRadius = options.arriveRadius || 5;
        this.slowingRadius = options.slowingRadius || 20;
    }

    /**
     * Set target entity
     */
    setTarget(target) {
        this.target = target;
    }

    /**
     * Set target position directly
     */
    setTargetPosition(position) {
        this.targetPosition.copy(position);
        this.target = null;
    }

    update(deltaTime) {
        // Update target position from entity
        if (this.target && this.target.position) {
            this.targetPosition.copy(this.target.position);
        }

        // Calculate direction to target
        const toTarget = new THREE.Vector3()
            .subVectors(this.targetPosition, this.character.position);
        toTarget.y = 0; // Keep on ground plane

        const distance = toTarget.length();

        if (distance < this.arriveRadius) {
            // Arrived at target
            this.character.velocity.multiplyScalar(0.9);
            if (this.character.velocity.lengthSq() < 0.1) {
                this.character.velocity.set(0, 0, 0);
            }
        } else {
            // Move toward target
            toTarget.normalize();

            // Slow down when approaching
            let speed = this.speed;
            if (distance < this.slowingRadius) {
                speed = this.speed * (distance / this.slowingRadius);
            }

            this.targetVelocity.copy(toTarget).multiplyScalar(speed);
            this.applyTerrainModifier();

            this.character.velocity.lerp(this.targetVelocity, deltaTime * 5);
        }

        // Update position
        const movement = this.character.velocity.clone().multiplyScalar(deltaTime);
        this.character.position.add(movement);

        // Update terrain height
        if (this.character.terrainManager) {
            const groundHeight = this.character.terrainManager.getHeightAt(
                this.character.position.x,
                this.character.position.z
            );
            this.character.position.y = groundHeight + 1.5;
        }
    }

    /**
     * Check if arrived at target
     */
    hasArrived() {
        const distance = this.character.position.distanceTo(this.targetPosition);
        return distance < this.arriveRadius;
    }
}

/**
 * Factory function to create movement controller by type
 */
export function createMovementController(character, options = {}) {
    const type = options.type || 'basic';

    switch (type) {
        case 'accelerating':
            return new AcceleratingMovementController(character, options);
        case 'hopping':
            return new HoppingMovementController(character, options);
        case 'seek':
            return new SeekMovementController(character, options);
        default:
            return new MovementController(character, options);
    }
}
