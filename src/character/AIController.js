/**
 * AIController - AI behavior for enemies
 * Implements state machine and steering behaviors
 */

import * as THREE from 'three';
import { Entity } from '../entities/Entity.js';
import { SeekMovementController } from './MovementController.js';

/**
 * AI States
 */
export const AIState = {
    IDLE: 'idle',
    PATROL: 'patrol',
    CHASE: 'chase',
    ATTACK: 'attack',
    FLEE: 'flee',
    SEARCH: 'search',
    DEAD: 'dead'
};

/**
 * Enemy Controller - AI-controlled enemy
 */
export class EnemyController extends Entity {
    constructor(options = {}) {
        super({
            type: 'enemy',
            name: options.name || 'Enemy',
            hp: options.hp || 50,
            maxHp: options.maxHp || 50,
            maxSpeed: options.maxSpeed || 30,
            collisionRadius: options.collisionRadius || 1.5,
            ...options
        });

        // Enemy type
        this.enemyType = options.enemyType || 'basic';

        // AI state
        this.state = AIState.IDLE;
        this.previousState = AIState.IDLE;
        this.stateTimer = 0;

        // Target
        this.target = null;
        this.lastKnownTargetPosition = new THREE.Vector3();

        // Detection
        this.detectionRange = options.detectionRange || 100;
        this.attackRange = options.attackRange || 15;
        this.loseTargetRange = options.loseTargetRange || 150;
        this.fieldOfView = options.fieldOfView || Math.PI * 0.6; // 108 degrees

        // Movement
        this.moveSpeed = options.moveSpeed || 30;
        this.patrolSpeed = options.patrolSpeed || 15;
        this.chaseSpeed = options.chaseSpeed || 40;
        this.movementController = null;

        // Patrol
        this.patrolPoints = options.patrolPoints || [];
        this.currentPatrolIndex = 0;
        this.patrolWaitTime = options.patrolWaitTime || 2;
        this.patrolTimer = 0;
        this.homePosition = new THREE.Vector3();

        // Attack
        this.attackCooldown = options.attackCooldown || 1000;
        this.lastAttackTime = 0;
        this.attackDamage = options.attackDamage || 10;

        // Search behavior
        this.searchDuration = options.searchDuration || 5;
        this.searchTimer = 0;

        // Facing direction
        this.facingDirection = new THREE.Vector3(0, 0, 1);

        // References
        this.entityManager = null;
        this.navigationManager = null;

        // Pathfinding
        this.usePathfinding = options.usePathfinding !== false;

        // Callbacks
        this.callbacks = {
            onStateChange: null,
            onAttack: null,
            onDeath: null,
            onDamage: null,
            ...options.callbacks
        };
    }

    /**
     * Initialize with game reference
     */
    init(game) {
        super.init(game);

        this.entityManager = game.entityManager;
        this.navigationManager = game.navigationManager;
        this.homePosition.copy(this.position);

        // Initialize movement controller
        this.movementController = new SeekMovementController(this, {
            speed: this.moveSpeed,
            arriveRadius: 3,
            slowingRadius: 15
        });
        this.movementController.terrainManager = game.terrainManager;
    }

    /**
     * Set mesh for enemy
     */
    setMesh(mesh) {
        if (this.mesh) {
            this.group.remove(this.mesh);
        }
        this.mesh = mesh;
        this.group.add(this.mesh);
    }

    /**
     * Main update loop
     */
    update(deltaTime) {
        if (!this.isActive || this.isDestroyed) return;

        this.stateTimer += deltaTime;

        // Update AI state machine
        this.updateAI(deltaTime);

        // Update movement
        if (this.movementController) {
            this.movementController.update(deltaTime);
        }

        // Update facing direction
        if (this.velocity.lengthSq() > 0.1) {
            this.facingDirection.copy(this.velocity).normalize();
            this.lookAt(this.position.clone().add(this.facingDirection));
        }

        // Update terrain height
        if (this.game?.terrainManager) {
            const groundHeight = this.game.terrainManager.getHeightAt(
                this.position.x,
                this.position.z
            );
            this.position.y = groundHeight + 1.5;
        }

        // Update mesh position
        this.group.position.copy(this.position);
    }

    /**
     * Reduced update (for distant enemies)
     */
    reducedUpdate(deltaTime) {
        this.stateTimer += deltaTime;

        // Only update state decisions, not movement
        this.decideNextState();
    }

    /**
     * Update AI behavior
     */
    updateAI(deltaTime) {
        // Find target if none
        if (!this.target || !this.target.isActive) {
            this.findTarget();
        }

        // Update based on current state
        switch (this.state) {
            case AIState.IDLE:
                this.updateIdle(deltaTime);
                break;
            case AIState.PATROL:
                this.updatePatrol(deltaTime);
                break;
            case AIState.CHASE:
                this.updateChase(deltaTime);
                break;
            case AIState.ATTACK:
                this.updateAttack(deltaTime);
                break;
            case AIState.SEARCH:
                this.updateSearch(deltaTime);
                break;
            case AIState.FLEE:
                this.updateFlee(deltaTime);
                break;
        }
    }

    /**
     * Find target (usually player)
     */
    findTarget() {
        if (!this.entityManager) return;

        // Look for player
        const player = this.entityManager.player;
        if (player && player.isActive) {
            const distance = this.position.distanceTo(player.position);

            if (distance < this.detectionRange) {
                // Check line of sight
                if (this.canSeeTarget(player)) {
                    this.setTarget(player);
                }
            }
        }
    }

    /**
     * Set target
     */
    setTarget(target) {
        this.target = target;
        if (target) {
            this.lastKnownTargetPosition.copy(target.position);
        }
    }

    /**
     * Check if can see target
     */
    canSeeTarget(target) {
        if (!target) return false;

        const toTarget = new THREE.Vector3()
            .subVectors(target.position, this.position);
        toTarget.y = 0;

        const distance = toTarget.length();
        if (distance > this.detectionRange) return false;

        // Check field of view
        toTarget.normalize();
        const dot = this.facingDirection.dot(toTarget);
        const angle = Math.acos(Math.max(-1, Math.min(1, dot)));

        if (angle > this.fieldOfView / 2) {
            return false;
        }

        // TODO: Add raycast for obstacles
        return true;
    }

    /**
     * Change state
     */
    changeState(newState) {
        if (this.state === newState) return;

        this.previousState = this.state;
        this.state = newState;
        this.stateTimer = 0;

        if (this.callbacks.onStateChange) {
            this.callbacks.onStateChange(newState, this.previousState);
        }
    }

    /**
     * Decide next state based on conditions
     */
    decideNextState() {
        if (!this.target || !this.target.isActive) {
            // No target - go to patrol or idle
            if (this.patrolPoints.length > 0) {
                this.changeState(AIState.PATROL);
            } else {
                this.changeState(AIState.IDLE);
            }
            return;
        }

        const distance = this.position.distanceTo(this.target.position);

        // Lost target
        if (distance > this.loseTargetRange) {
            this.changeState(AIState.SEARCH);
            return;
        }

        // In attack range
        if (distance <= this.attackRange) {
            this.changeState(AIState.ATTACK);
            return;
        }

        // Chase
        if (distance <= this.detectionRange) {
            this.changeState(AIState.CHASE);
            return;
        }
    }

    /**
     * Idle state
     */
    updateIdle(deltaTime) {
        // Look for target
        this.findTarget();

        if (this.target) {
            this.changeState(AIState.CHASE);
            return;
        }

        // Occasionally patrol
        if (this.stateTimer > 3 && this.patrolPoints.length > 0) {
            this.changeState(AIState.PATROL);
        }
    }

    /**
     * Patrol state
     */
    updatePatrol(deltaTime) {
        // Check for target
        this.findTarget();
        if (this.target) {
            this.changeState(AIState.CHASE);
            return;
        }

        // Move to patrol point
        if (this.patrolPoints.length === 0) {
            // No patrol points, return home
            this.movementController.setTargetPosition(this.homePosition);
            this.movementController.setSpeed(this.patrolSpeed);

            if (this.movementController.hasArrived()) {
                this.changeState(AIState.IDLE);
            }
            return;
        }

        const targetPoint = this.patrolPoints[this.currentPatrolIndex];
        this.movementController.setTargetPosition(
            new THREE.Vector3(targetPoint.x, 0, targetPoint.z)
        );
        this.movementController.setSpeed(this.patrolSpeed);

        // Check arrival
        if (this.movementController.hasArrived()) {
            this.patrolTimer += deltaTime;

            if (this.patrolTimer >= this.patrolWaitTime) {
                this.patrolTimer = 0;
                this.currentPatrolIndex = (this.currentPatrolIndex + 1) % this.patrolPoints.length;
            }
        }
    }

    /**
     * Chase state
     */
    updateChase(deltaTime) {
        if (!this.target || !this.target.isActive) {
            this.changeState(AIState.SEARCH);
            return;
        }

        const distance = this.position.distanceTo(this.target.position);

        // Lost target
        if (distance > this.loseTargetRange) {
            this.lastKnownTargetPosition.copy(this.target.position);
            this.changeState(AIState.SEARCH);
            return;
        }

        // In attack range
        if (distance <= this.attackRange && this.canSeeTarget(this.target)) {
            this.changeState(AIState.ATTACK);
            return;
        }

        // Chase target
        this.lastKnownTargetPosition.copy(this.target.position);

        // Use pathfinding if available and distance is significant
        if (this.usePathfinding && this.navigationManager && distance > 50) {
            // Check if we need a new path
            if (!this.navigationManager.hasPath(this)) {
                this.navigationManager.requestPath(this, this.target.position);
            }

            // Follow path
            const nextWaypoint = this.navigationManager.updateEntityNavigation(this, deltaTime);
            if (nextWaypoint) {
                this.movementController.setTargetPosition(nextWaypoint);
                this.movementController.setSpeed(this.chaseSpeed);
            } else {
                // No path, direct movement
                this.movementController.setTarget(this.target);
                this.movementController.setSpeed(this.chaseSpeed);
            }
        } else {
            // Direct movement for close targets
            this.movementController.setTarget(this.target);
            this.movementController.setSpeed(this.chaseSpeed);
        }
    }

    /**
     * Attack state
     */
    updateAttack(deltaTime) {
        if (!this.target || !this.target.isActive) {
            this.changeState(AIState.IDLE);
            return;
        }

        const distance = this.position.distanceTo(this.target.position);

        // Target moved out of range
        if (distance > this.attackRange * 1.5) {
            this.changeState(AIState.CHASE);
            return;
        }

        // Face target
        this.lookAt(this.target.position);

        // Stop moving while attacking
        this.velocity.set(0, 0, 0);

        // Try to attack
        this.tryAttack();
    }

    /**
     * Search state
     */
    updateSearch(deltaTime) {
        this.searchTimer += deltaTime;

        // Found target again
        if (this.target && this.target.isActive && this.canSeeTarget(this.target)) {
            this.searchTimer = 0;
            this.changeState(AIState.CHASE);
            return;
        }

        // Search timeout
        if (this.searchTimer > this.searchDuration) {
            this.searchTimer = 0;
            this.target = null;
            this.changeState(AIState.PATROL);
            return;
        }

        // Move to last known position
        this.movementController.setTargetPosition(this.lastKnownTargetPosition);
        this.movementController.setSpeed(this.patrolSpeed);
    }

    /**
     * Flee state
     */
    updateFlee(deltaTime) {
        if (!this.target) {
            this.changeState(AIState.IDLE);
            return;
        }

        // Run away from target
        const fleeDirection = new THREE.Vector3()
            .subVectors(this.position, this.target.position)
            .normalize();

        const fleeTarget = this.position.clone().add(fleeDirection.multiplyScalar(50));
        this.movementController.setTargetPosition(fleeTarget);
        this.movementController.setSpeed(this.chaseSpeed * 1.2);

        // Stop fleeing if far enough
        const distance = this.position.distanceTo(this.target.position);
        if (distance > this.loseTargetRange) {
            this.target = null;
            this.changeState(AIState.IDLE);
        }
    }

    /**
     * Try to attack target
     */
    tryAttack() {
        const now = performance.now();

        if (now - this.lastAttackTime < this.attackCooldown) {
            return false;
        }

        if (!this.target || !this.target.isActive) {
            return false;
        }

        // Execute attack
        this.lastAttackTime = now;

        // Apply damage to target
        if (this.target.takeDamage) {
            this.target.takeDamage(this.attackDamage, this);
        }

        if (this.callbacks.onAttack) {
            this.callbacks.onAttack(this.target, this.attackDamage);
        }

        return true;
    }

    /**
     * Take damage (override)
     */
    takeDamage(amount, source = null) {
        if (this.isDestroyed) return false;

        this.hp = Math.max(0, this.hp - amount);

        // Flash red
        this.flashDamage();

        // Aggro on attacker
        if (source && source !== this.target) {
            this.setTarget(source);
            this.changeState(AIState.CHASE);
        }

        if (this.callbacks.onDamage) {
            this.callbacks.onDamage(amount, source, this);
        }

        if (this.hp <= 0) {
            this.die();
        }

        return true;
    }

    /**
     * Visual damage flash
     */
    flashDamage() {
        if (!this.mesh) return;

        const originalColors = [];
        this.mesh.traverse(child => {
            if (child.material && child.material.color) {
                originalColors.push({
                    mesh: child,
                    color: child.material.color.clone()
                });
                child.material.color.setHex(0xff0000);
            }
        });

        setTimeout(() => {
            originalColors.forEach(({ mesh, color }) => {
                if (mesh.material) {
                    mesh.material.color.copy(color);
                }
            });
        }, 100);
    }

    /**
     * Die
     */
    die() {
        if (this.isDestroyed) return;

        this.isActive = false;
        this.changeState(AIState.DEAD);

        if (this.callbacks.onDeath) {
            this.callbacks.onDeath(this);
        }

        // Fade out and destroy
        setTimeout(() => {
            this.destroy();
        }, 1000);
    }

    /**
     * Collision with player
     */
    onCollideWithPlayer(player) {
        // Deal contact damage
        if (this.state === AIState.ATTACK || this.state === AIState.CHASE) {
            // Contact damage handled in attack
        }
    }

    /**
     * Cleanup
     */
    destroy() {
        if (this.movementController) {
            this.movementController.destroy();
        }

        super.destroy();
    }
}

/**
 * Simple AI Controller (basic chase and attack)
 */
export class SimpleAIController extends EnemyController {
    constructor(options = {}) {
        super(options);

        // Simplified behavior
        this.detectionRange = options.detectionRange || 80;
        this.attackRange = options.attackRange || 10;
    }

    updateAI(deltaTime) {
        // Always look for player
        this.findTarget();

        if (!this.target || !this.target.isActive) {
            // Wander randomly
            this.wander(deltaTime);
            return;
        }

        const distance = this.position.distanceTo(this.target.position);

        if (distance <= this.attackRange) {
            // Attack
            this.velocity.set(0, 0, 0);
            this.lookAt(this.target.position);
            this.tryAttack();
        } else if (distance <= this.detectionRange) {
            // Chase
            this.movementController.setTarget(this.target);
            this.movementController.setSpeed(this.chaseSpeed);
        } else {
            // Wander
            this.wander(deltaTime);
        }
    }

    wander(deltaTime) {
        // Random direction change
        if (Math.random() < 0.02) {
            const angle = Math.random() * Math.PI * 2;
            const wanderTarget = this.position.clone().add(
                new THREE.Vector3(
                    Math.cos(angle) * 30,
                    0,
                    Math.sin(angle) * 30
                )
            );
            this.movementController.setTargetPosition(wanderTarget);
            this.movementController.setSpeed(this.patrolSpeed);
        }
    }
}
