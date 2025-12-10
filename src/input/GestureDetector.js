/**
 * GestureDetector - Core gesture detection system
 * Analyzes pointer input from InputManager and classifies gestures
 * Based on js/character/CharacterController.js handlePointerUp (lines 375-527)
 */

import * as THREE from 'three';
import { GestureType, GestureData, GestureThresholds } from './GestureTypes.js';
import { PointerTracker } from './PointerTracker.js';

/**
 * Main gesture detector class
 */
export class GestureDetector extends EventTarget {
    constructor(inputManager, options = {}) {
        super();

        this.inputManager = inputManager;
        this.character = options.character || null;

        // Pointer trackers (supports multiple pointers)
        this.pointers = new Map(); // pointerId -> PointerTracker

        // Active gesture tracking
        this.primaryPointerId = null;      // Primary pointer (for movement)
        this.secondaryPointerId = null;    // Secondary pointer (for actions)

        // Gesture detection state
        this.isDetecting = false;
        this.lastGestureTime = 0;

        // Options
        this.thresholds = { ...GestureThresholds, ...options.thresholds };
        this.enableDebugLog = options.enableDebugLog || false;

        // Camera reference (for 3D position conversion)
        this.camera = null;
        this.terrainManager = null;

        // Bind methods
        this.onPointerDown = this.onPointerDown.bind(this);
        this.onPointerMove = this.onPointerMove.bind(this);
        this.onPointerUp = this.onPointerUp.bind(this);
    }

    /**
     * Initialize the gesture detector
     */
    init(camera, terrainManager) {
        this.camera = camera;
        this.terrainManager = terrainManager;

        // Listen to InputManager events
        // Note: InputManager needs to emit these events
        this.inputManager.canvas.addEventListener('pointerdown', this.onPointerDown);
        this.inputManager.canvas.addEventListener('pointermove', this.onPointerMove);
        this.inputManager.canvas.addEventListener('pointerup', this.onPointerUp);
        this.inputManager.canvas.addEventListener('pointercancel', this.onPointerUp);

        this.isDetecting = true;
    }

    /**
     * Pointer down handler
     */
    onPointerDown(event) {
        if (!this.isDetecting) return;

        // Don't prevent default - allow normal movement controls to work

        const pointerId = event.pointerId;
        const screenPos = new THREE.Vector2(event.clientX, event.clientY);
        const worldPos = this.getWorldPosition(screenPos);
        const timestamp = performance.now();

        // Create or reuse pointer tracker
        if (!this.pointers.has(pointerId)) {
            this.pointers.set(pointerId, new PointerTracker(pointerId));
        }

        const tracker = this.pointers.get(pointerId);
        tracker.start(screenPos, worldPos, timestamp);

        // Assign primary/secondary pointer
        if (this.primaryPointerId === null) {
            this.primaryPointerId = pointerId;
        } else if (this.secondaryPointerId === null && pointerId !== this.primaryPointerId) {
            this.secondaryPointerId = pointerId;
            this.log('Secondary pointer detected');
        }

        this.log(`Pointer down: ${pointerId} at (${screenPos.x.toFixed(0)}, ${screenPos.y.toFixed(0)})`);
    }

    /**
     * Pointer move handler
     */
    onPointerMove(event) {
        if (!this.isDetecting) return;

        const pointerId = event.pointerId;
        const tracker = this.pointers.get(pointerId);

        if (!tracker || !tracker.isActive) return;

        const screenPos = new THREE.Vector2(event.clientX, event.clientY);
        const worldPos = this.getWorldPosition(screenPos);
        const timestamp = performance.now();

        tracker.move(screenPos, worldPos, timestamp);
    }

    /**
     * Pointer up handler - main gesture detection logic
     * Based on js/character/CharacterController.js handlePointerUp
     */
    onPointerUp(event) {
        if (!this.isDetecting) return;

        // Don't prevent default - allow normal controls to work

        const pointerId = event.pointerId;
        const tracker = this.pointers.get(pointerId);

        if (!tracker || !tracker.isActive) return;

        const timestamp = performance.now();
        tracker.end(timestamp);

        // Get gesture metrics
        const distance = tracker.getTotalDistance();
        const duration = tracker.getDuration(timestamp);
        const speed = tracker.getSpeed();
        const direction = tracker.getDirection2D();
        const worldDirection = tracker.getDirection3D();

        this.log(`Pointer up: ${pointerId}, distance=${distance.toFixed(1)}px, duration=${duration}ms`);

        // Detect final swipe (for last-moment dodge)
        const finalSwipe = tracker.detectFinalSwipe(
            this.thresholds.FINAL_SWIPE_TIME_WINDOW,
            this.thresholds.FINAL_SWIPE_MIN_DISTANCE
        );

        const isFinalSwipe = finalSwipe !== null;

        // Check if character is moving
        const isCharacterMoving = this.isCharacterMoving();

        // Classify gesture based on distance, duration, and movement
        let gestureType = null;
        let gestureData = null;

        // Priority 1: Final swipe (dodge)
        if (isFinalSwipe) {
            gestureType = GestureType.FINAL_SWIPE;
            gestureData = this.createGestureData(
                gestureType,
                tracker,
                finalSwipe.direction,
                worldDirection,
                timestamp
            );
            this.log(`Final swipe detected! Distance=${finalSwipe.distance.toFixed(1)}px`);
        }
        // Priority 2: Tap or Long press (minimal movement)
        else if (distance <= this.thresholds.TAP_MAX_DISTANCE) {
            if (duration <= this.thresholds.TAP_MAX_DURATION) {
                // Short tap
                if (isCharacterMoving) {
                    gestureType = GestureType.MOVING_TAP;
                } else {
                    gestureType = GestureType.TAP;
                }
            } else if (duration >= this.thresholds.LONG_PRESS_MIN_DURATION) {
                // Long press
                if (isCharacterMoving) {
                    gestureType = GestureType.MOVING_LONG;
                } else {
                    gestureType = GestureType.LONG_PRESS;
                }
            }

            if (gestureType) {
                gestureData = this.createGestureData(
                    gestureType,
                    tracker,
                    direction,
                    worldDirection,
                    timestamp
                );
                this.log(`${gestureType} detected`);
            }
        }
        // Priority 3: Swipe (quick directional movement)
        else if (distance >= this.thresholds.SWIPE_MIN_DISTANCE &&
                 duration <= this.thresholds.SWIPE_MAX_DURATION) {
            gestureType = GestureType.SWIPE;
            gestureData = this.createGestureData(
                gestureType,
                tracker,
                direction,
                worldDirection,
                timestamp
            );
            this.log(`Swipe detected! Direction=(${direction.x.toFixed(2)}, ${direction.y.toFixed(2)})`);
        }
        // Priority 4: Long scroll (long drag)
        else if (distance >= this.thresholds.LONG_SCROLL_MIN_DISTANCE) {
            gestureType = GestureType.LONG_SCROLL;
            gestureData = this.createGestureData(
                gestureType,
                tracker,
                direction,
                worldDirection,
                timestamp
            );
            this.log(`Long scroll detected! Distance=${distance.toFixed(1)}px`);
        }

        // Emit gesture event if detected
        if (gestureData) {
            this.emitGesture(gestureData);
            this.lastGestureTime = timestamp;
        }

        // Clean up pointer
        if (pointerId === this.primaryPointerId) {
            this.primaryPointerId = null;
        } else if (pointerId === this.secondaryPointerId) {
            this.secondaryPointerId = null;
        }

        // Remove tracker after a delay (in case of multi-touch)
        setTimeout(() => {
            if (!tracker.isActive) {
                this.pointers.delete(pointerId);
            }
        }, 100);
    }

    /**
     * Create GestureData from tracker
     */
    createGestureData(type, tracker, direction2D, direction3D, timestamp) {
        // Get world position
        const worldPos = tracker.currentWorldPosition || new THREE.Vector3();

        // Convert 2D direction to 3D if needed
        let direction = direction3D;
        if (!direction || direction.lengthSq() === 0) {
            // Use 2D direction and convert to 3D (XZ plane)
            direction = new THREE.Vector3(direction2D.x, 0, direction2D.y);
            if (direction.lengthSq() > 0) {
                direction.normalize();
            }
        }

        // Get velocity in 3D
        const velocity2D = tracker.getVelocity();
        const velocity = new THREE.Vector3(velocity2D.x, 0, velocity2D.y);

        return new GestureData({
            type: type,
            position: worldPos,
            direction: direction,
            distance: tracker.getTotalDistance(),
            duration: tracker.getDuration(timestamp),
            velocity: velocity,
            isMoving: this.isCharacterMoving(),
            timestamp: timestamp,
            screenPosition: tracker.currentPosition.clone(),
            customData: {
                speed: tracker.getSpeed(),
                startPosition: tracker.startWorldPosition
            }
        });
    }

    /**
     * Emit gesture event
     */
    emitGesture(gestureData) {
        const event = new CustomEvent('gesture', {
            detail: gestureData
        });
        this.dispatchEvent(event);

        if (this.enableDebugLog) {
            console.log(`[GestureDetector] Gesture emitted: ${gestureData.toString()}`);
        }
    }

    /**
     * Check if character is currently moving
     * Based on character velocity
     */
    isCharacterMoving() {
        if (!this.character) return false;

        // Check character velocity
        if (this.character.velocity && this.character.velocity.lengthSq() > 0) {
            const speed = this.character.velocity.length();
            return speed >= this.thresholds.MOVEMENT_SPEED_THRESHOLD;
        }

        // Check input state (fallback)
        if (this.character.inputState && this.character.inputState.isMoving) {
            return true;
        }

        return false;
    }

    /**
     * Convert screen position to world position
     * Uses raycasting to find intersection with ground plane
     */
    getWorldPosition(screenPos) {
        if (!this.camera) {
            console.warn('[GestureDetector] Camera not set');
            return new THREE.Vector3();
        }

        const canvas = this.inputManager.canvas;
        const width = canvas.clientWidth;
        const height = canvas.clientHeight;

        // Normalize screen coordinates to [-1, 1]
        const mouse = new THREE.Vector2(
            (screenPos.x / width) * 2 - 1,
            -(screenPos.y / height) * 2 + 1
        );

        // Create raycaster
        const raycaster = new THREE.Raycaster();
        raycaster.setFromCamera(mouse, this.camera);

        // Create ground plane at y=0
        const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
        const intersection = new THREE.Vector3();

        // Intersect with plane
        raycaster.ray.intersectPlane(groundPlane, intersection);

        // If terrain manager is available, adjust Y to terrain height
        if (this.terrainManager && intersection) {
            const terrainHeight = this.terrainManager.getHeightAt(intersection.x, intersection.z);
            if (terrainHeight !== undefined) {
                intersection.y = terrainHeight;
            }
        }

        return intersection;
    }

    /**
     * Update (called each frame if needed)
     */
    update(deltaTime) {
        // Update active pointers
        // (Currently handled by event listeners, but can add frame-based logic here)
    }

    /**
     * Set character reference
     */
    setCharacter(character) {
        this.character = character;
    }

    /**
     * Enable/disable gesture detection
     */
    setEnabled(enabled) {
        this.isDetecting = enabled;
    }

    /**
     * Get debug information
     */
    getDebugInfo() {
        return {
            isDetecting: this.isDetecting,
            activePointers: this.pointers.size,
            primaryPointer: this.primaryPointerId,
            secondaryPointer: this.secondaryPointerId,
            lastGestureTime: this.lastGestureTime
        };
    }

    /**
     * Log helper
     */
    log(message) {
        if (this.enableDebugLog) {
            console.log(`[GestureDetector] ${message}`);
        }
    }

    /**
     * Cleanup
     */
    dispose() {
        this.isDetecting = false;

        // Remove event listeners
        if (this.inputManager && this.inputManager.canvas) {
            this.inputManager.canvas.removeEventListener('pointerdown', this.onPointerDown);
            this.inputManager.canvas.removeEventListener('pointermove', this.onPointerMove);
            this.inputManager.canvas.removeEventListener('pointerup', this.onPointerUp);
            this.inputManager.canvas.removeEventListener('pointercancel', this.onPointerUp);
        }

        // Clear pointers
        this.pointers.clear();
        this.primaryPointerId = null;
        this.secondaryPointerId = null;
    }
}
