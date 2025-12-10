/**
 * GestureTypes - Gesture type definitions and data structures
 * Defines all gesture types and their data structures for the gesture detection system
 */

import * as THREE from 'three';

/**
 * Gesture types enum
 */
export const GestureType = {
    TAP: 'tap',                      // Quick tap (instant execution)
    LONG_PRESS: 'longPress',         // Long press/hold (continuous)
    SWIPE: 'swipe',                  // Quick swipe (instant, for dodge)
    MOVING_TAP: 'movingTap',         // Tap while moving
    MOVING_LONG: 'movingLong',       // Long press while moving
    LONG_SCROLL: 'longScroll',       // Long scroll/drag (continuous)
    FINAL_SWIPE: 'finalSwipe'        // Final swipe (for last-moment dodge)
};

/**
 * Gesture data structure
 * Contains all information about a detected gesture
 */
export class GestureData {
    constructor({
        type = GestureType.TAP,
        position = new THREE.Vector3(),
        direction = new THREE.Vector3(0, 0, 1),
        distance = 0,
        duration = 0,
        velocity = new THREE.Vector3(),
        isMoving = false,
        timestamp = performance.now(),
        screenPosition = new THREE.Vector2(),
        customData = {}
    }) {
        this.type = type;
        this.position = position;           // World position (THREE.Vector3)
        this.direction = direction;         // Normalized direction (THREE.Vector3)
        this.distance = distance;           // Gesture distance in pixels
        this.duration = duration;           // Gesture duration in ms
        this.velocity = velocity;           // Velocity vector (THREE.Vector3)
        this.isMoving = isMoving;          // Is character moving
        this.timestamp = timestamp;         // When the gesture was detected (ms)
        this.screenPosition = screenPosition; // Screen space position (THREE.Vector2)
        this.customData = customData;      // Additional custom data
    }

    /**
     * Clone this gesture data
     */
    clone() {
        return new GestureData({
            type: this.type,
            position: this.position.clone(),
            direction: this.direction.clone(),
            distance: this.distance,
            duration: this.duration,
            velocity: this.velocity.clone(),
            isMoving: this.isMoving,
            timestamp: this.timestamp,
            screenPosition: this.screenPosition.clone(),
            customData: { ...this.customData }
        });
    }

    /**
     * Get a string representation of this gesture
     */
    toString() {
        return `GestureData(type=${this.type}, distance=${this.distance.toFixed(1)}px, duration=${this.duration}ms, isMoving=${this.isMoving})`;
    }
}

/**
 * Gesture thresholds (from js/character/CharacterController.js)
 * These values determine how gestures are classified
 */
export const GestureThresholds = {
    // Tap detection
    TAP_MAX_DISTANCE: 20,           // Maximum distance for tap (px)
    TAP_MAX_DURATION: 200,          // Maximum duration for tap (ms)

    // Long press detection
    LONG_PRESS_MIN_DURATION: 500,   // Minimum duration for long press (ms)
    LONG_PRESS_MAX_DISTANCE: 20,    // Maximum distance for long press (px)

    // Swipe detection
    SWIPE_MIN_DISTANCE: 80,         // Minimum distance for swipe (px)
    SWIPE_MAX_DURATION: 250,        // Maximum duration for swipe (ms)

    // Long scroll detection
    LONG_SCROLL_MIN_DISTANCE: 250,  // Minimum distance for long scroll (px)

    // Final swipe detection (for dodge)
    FINAL_SWIPE_TIME_WINDOW: 150,   // Time window to check for final swipe (ms)
    FINAL_SWIPE_MIN_DISTANCE: 60,   // Minimum distance for final swipe (px)

    // Movement detection
    MOVEMENT_SPEED_THRESHOLD: 50,   // Minimum speed to consider character is moving (units/sec)

    // Dead zone
    DEAD_ZONE_RADIUS: 10            // Dead zone radius for ignoring small movements (px)
};

/**
 * Execution types for actions
 */
export const ExecutionType = {
    INSTANT: 'instant',      // Immediate execution (tap, swipe)
    CONTINUOUS: 'continuous' // Continuous execution (long press, long scroll)
};

/**
 * Helper function to determine execution type from gesture type
 */
export function getExecutionType(gestureType) {
    switch (gestureType) {
        case GestureType.TAP:
        case GestureType.SWIPE:
        case GestureType.FINAL_SWIPE:
            return ExecutionType.INSTANT;

        case GestureType.LONG_PRESS:
        case GestureType.MOVING_LONG:
        case GestureType.LONG_SCROLL:
            return ExecutionType.CONTINUOUS;

        case GestureType.MOVING_TAP:
            // Moving tap can be either, depends on action configuration
            return ExecutionType.INSTANT;

        default:
            return ExecutionType.INSTANT;
    }
}

/**
 * Helper function to check if a gesture type requires movement
 */
export function requiresMovement(gestureType) {
    return gestureType === GestureType.MOVING_TAP ||
           gestureType === GestureType.MOVING_LONG;
}
