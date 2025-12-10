/**
 * PointerTracker - Tracks individual pointer state and history
 * Manages position history for detecting final swipes and calculating velocity
 * Based on js/character/CharacterController.js recentPositions logic
 */

import * as THREE from 'three';

/**
 * Pointer state and history tracker
 */
export class PointerTracker {
    constructor(pointerId, options = {}) {
        this.pointerId = pointerId;

        // Current state
        this.startPosition = new THREE.Vector2();
        this.currentPosition = new THREE.Vector2();
        this.startTime = 0;
        this.lastMoveTime = 0;

        // Position history (for final swipe detection)
        this.positionHistory = [];
        this.maxHistoryTime = options.maxHistoryTime || 200; // ms
        this.maxHistoryLength = options.maxHistoryLength || 50;

        // 3D world positions
        this.startWorldPosition = null;
        this.currentWorldPosition = null;

        // Velocity tracking
        this.velocityHistory = [];
        this.velocityWindowTime = options.velocityWindowTime || 100; // ms

        // State flags
        this.isActive = false;
    }

    /**
     * Start tracking this pointer
     */
    start(position, worldPosition = null, timestamp = performance.now()) {
        this.startPosition.copy(position);
        this.currentPosition.copy(position);
        this.startTime = timestamp;
        this.lastMoveTime = timestamp;
        this.isActive = true;

        // Store world position if provided
        if (worldPosition) {
            this.startWorldPosition = worldPosition.clone();
            this.currentWorldPosition = worldPosition.clone();
        }

        // Clear history
        this.positionHistory = [{
            position: position.clone(),
            worldPosition: worldPosition ? worldPosition.clone() : null,
            timestamp: timestamp
        }];
        this.velocityHistory = [];
    }

    /**
     * Update pointer position
     */
    move(position, worldPosition = null, timestamp = performance.now()) {
        if (!this.isActive) return;

        // Calculate velocity before updating position
        const deltaTime = (timestamp - this.lastMoveTime) / 1000; // Convert to seconds
        if (deltaTime > 0) {
            const velocity = new THREE.Vector2()
                .subVectors(position, this.currentPosition)
                .divideScalar(deltaTime);

            this.velocityHistory.push({
                velocity: velocity,
                timestamp: timestamp
            });

            // Clean old velocity history
            this.cleanVelocityHistory(timestamp);
        }

        // Update current position
        this.currentPosition.copy(position);
        if (worldPosition) {
            this.currentWorldPosition = worldPosition.clone();
        }
        this.lastMoveTime = timestamp;

        // Add to position history
        this.addPositionToHistory(position, worldPosition, timestamp);
    }

    /**
     * End tracking this pointer
     */
    end(timestamp = performance.now()) {
        this.isActive = false;
        this.lastMoveTime = timestamp;
    }

    /**
     * Add position to history
     */
    addPositionToHistory(position, worldPosition, timestamp) {
        this.positionHistory.push({
            position: position.clone(),
            worldPosition: worldPosition ? worldPosition.clone() : null,
            timestamp: timestamp
        });

        // Limit history length
        if (this.positionHistory.length > this.maxHistoryLength) {
            this.positionHistory.shift();
        }

        // Clean old positions
        this.cleanPositionHistory(timestamp);
    }

    /**
     * Clean old positions from history
     */
    cleanPositionHistory(currentTime) {
        const maxAge = currentTime - this.maxHistoryTime;
        this.positionHistory = this.positionHistory.filter(
            entry => entry.timestamp >= maxAge
        );
    }

    /**
     * Clean old velocity from history
     */
    cleanVelocityHistory(currentTime) {
        const maxAge = currentTime - this.velocityWindowTime;
        this.velocityHistory = this.velocityHistory.filter(
            entry => entry.timestamp >= maxAge
        );
    }

    /**
     * Get recent positions within time window
     */
    getRecentPositions(timeWindowMs = this.maxHistoryTime) {
        const currentTime = performance.now();
        const minTime = currentTime - timeWindowMs;
        return this.positionHistory.filter(
            entry => entry.timestamp >= minTime
        );
    }

    /**
     * Get total distance traveled
     */
    getTotalDistance() {
        return this.currentPosition.distanceTo(this.startPosition);
    }

    /**
     * Get duration since start
     */
    getDuration(timestamp = performance.now()) {
        return timestamp - this.startTime;
    }

    /**
     * Get current velocity (average over velocity window)
     */
    getVelocity() {
        if (this.velocityHistory.length === 0) {
            return new THREE.Vector2(0, 0);
        }

        // Calculate average velocity
        const sum = this.velocityHistory.reduce(
            (acc, entry) => acc.add(entry.velocity),
            new THREE.Vector2(0, 0)
        );

        return sum.divideScalar(this.velocityHistory.length);
    }

    /**
     * Get speed (magnitude of velocity)
     */
    getSpeed() {
        return this.getVelocity().length();
    }

    /**
     * Get direction vector (normalized)
     */
    getDirection2D() {
        const direction = new THREE.Vector2()
            .subVectors(this.currentPosition, this.startPosition);

        const length = direction.length();
        if (length > 0) {
            return direction.divideScalar(length);
        }

        return new THREE.Vector2(0, 0);
    }

    /**
     * Get 3D direction vector (if world positions are available)
     */
    getDirection3D() {
        if (!this.startWorldPosition || !this.currentWorldPosition) {
            return null;
        }

        const direction = new THREE.Vector3()
            .subVectors(this.currentWorldPosition, this.startWorldPosition);

        const length = direction.length();
        if (length > 0) {
            return direction.divideScalar(length);
        }

        return new THREE.Vector3(0, 0, 0);
    }

    /**
     * Detect final swipe from recent history
     * Based on js/character/CharacterController.js finalSwipe detection
     */
    detectFinalSwipe(timeWindowMs = 150, minDistance = 60) {
        const recentPositions = this.getRecentPositions(timeWindowMs);

        if (recentPositions.length < 2) {
            return null;
        }

        // Get first and last position in the time window
        const firstPos = recentPositions[0].position;
        const lastPos = recentPositions[recentPositions.length - 1].position;

        // Calculate distance
        const distance = lastPos.distanceTo(firstPos);

        if (distance >= minDistance) {
            // Calculate direction
            const direction = new THREE.Vector2()
                .subVectors(lastPos, firstPos);
            direction.normalize();

            return {
                distance: distance,
                direction: direction,
                duration: recentPositions[recentPositions.length - 1].timestamp - recentPositions[0].timestamp
            };
        }

        return null;
    }

    /**
     * Get data summary for debugging
     */
    getDebugInfo() {
        return {
            pointerId: this.pointerId,
            isActive: this.isActive,
            distance: this.getTotalDistance().toFixed(1),
            duration: this.getDuration().toFixed(0),
            speed: this.getSpeed().toFixed(1),
            historyLength: this.positionHistory.length
        };
    }

    /**
     * Reset the tracker
     */
    reset() {
        this.isActive = false;
        this.positionHistory = [];
        this.velocityHistory = [];
        this.startWorldPosition = null;
        this.currentWorldPosition = null;
    }
}
