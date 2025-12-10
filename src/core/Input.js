/**
 * InputManager - Handles keyboard, mouse, and touch input
 * Provides unified input for both desktop and mobile
 */

import * as THREE from 'three';

export class InputManager {
    constructor(options = {}) {
        this.canvas = options.canvas;
        this.camera = options.camera;

        // Keyboard state
        this.keys = new Map();
        this.keysJustPressed = new Set();
        this.keysJustReleased = new Set();

        // Pointer state (unified mouse/touch)
        this.pointerDown = false;
        this.pointerPosition = new THREE.Vector2();
        this.pointerDelta = new THREE.Vector2();
        this.previousPointerPosition = new THREE.Vector2();

        // Touch-specific
        this.touches = new Map();
        this.touchStartPosition = new THREE.Vector2();
        this.touchStartTime = 0;

        // Gesture detection
        this.tapThreshold = 200; // ms
        this.swipeThreshold = 50; // pixels
        this.longPressThreshold = 500; // ms

        // Movement direction (normalized)
        this.moveDirection = null;
        this.moveStartPosition = new THREE.Vector2();

        // Pinch zoom
        this.pinchDistance = 0;
        this.lastPinchDistance = 0;
        this.pinchDelta = 0;

        // World position (where pointer intersects ground plane)
        this.worldPosition = new THREE.Vector3();

        // Callbacks
        this.onTap = null;
        this.onLongPress = null;
        this.onSwipe = null;

        this.init();
    }

    init() {
        // Keyboard events
        window.addEventListener('keydown', this.onKeyDown.bind(this));
        window.addEventListener('keyup', this.onKeyUp.bind(this));

        // Mouse events
        this.canvas.addEventListener('mousedown', this.onMouseDown.bind(this));
        this.canvas.addEventListener('mousemove', this.onMouseMove.bind(this));
        this.canvas.addEventListener('mouseup', this.onMouseUp.bind(this));
        this.canvas.addEventListener('wheel', this.onWheel.bind(this));
        this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());

        // Touch events
        this.canvas.addEventListener('touchstart', this.onTouchStart.bind(this), { passive: false });
        this.canvas.addEventListener('touchmove', this.onTouchMove.bind(this), { passive: false });
        this.canvas.addEventListener('touchend', this.onTouchEnd.bind(this), { passive: false });
        this.canvas.addEventListener('touchcancel', this.onTouchEnd.bind(this), { passive: false });

        // Prevent default touch behavior
        this.canvas.addEventListener('gesturestart', (e) => e.preventDefault());
        this.canvas.addEventListener('gesturechange', (e) => e.preventDefault());
    }

    // Keyboard handlers
    onKeyDown(event) {
        if (!this.keys.get(event.code)) {
            this.keysJustPressed.add(event.code);
        }
        this.keys.set(event.code, true);
    }

    onKeyUp(event) {
        this.keys.set(event.code, false);
        this.keysJustReleased.add(event.code);
    }

    // Mouse handlers
    onMouseDown(event) {
        this.pointerDown = true;
        this.pointerPosition.set(event.clientX, event.clientY);
        this.moveStartPosition.copy(this.pointerPosition);
        this.touchStartTime = performance.now();
    }

    onMouseMove(event) {
        this.previousPointerPosition.copy(this.pointerPosition);
        this.pointerPosition.set(event.clientX, event.clientY);
        this.pointerDelta.set(
            event.clientX - this.previousPointerPosition.x,
            event.clientY - this.previousPointerPosition.y
        );

        if (this.pointerDown) {
            this.updateMoveDirection();
        }
    }

    onMouseUp(event) {
        const duration = performance.now() - this.touchStartTime;
        const distance = this.pointerPosition.distanceTo(this.moveStartPosition);

        // Detect tap
        if (duration < this.tapThreshold && distance < this.swipeThreshold) {
            if (this.onTap) {
                this.onTap(this.pointerPosition.x, this.pointerPosition.y);
            }
        }

        this.pointerDown = false;
        this.moveDirection = null;
    }

    onWheel(event) {
        event.preventDefault();
        this.pinchDelta = event.deltaY * 0.01;
    }

    // Touch handlers
    onTouchStart(event) {
        event.preventDefault();

        for (const touch of event.changedTouches) {
            this.touches.set(touch.identifier, {
                x: touch.clientX,
                y: touch.clientY,
                startX: touch.clientX,
                startY: touch.clientY,
                startTime: performance.now()
            });
        }

        if (event.touches.length === 1) {
            // Single touch - movement
            const touch = event.touches[0];
            this.pointerDown = true;
            this.pointerPosition.set(touch.clientX, touch.clientY);
            this.moveStartPosition.copy(this.pointerPosition);
            this.touchStartTime = performance.now();

            // Start long press detection
            this.longPressTimer = setTimeout(() => {
                if (this.pointerDown && this.onLongPress) {
                    const distance = this.pointerPosition.distanceTo(this.moveStartPosition);
                    if (distance < this.swipeThreshold) {
                        this.onLongPress(this.pointerPosition.x, this.pointerPosition.y);
                    }
                }
            }, this.longPressThreshold);

        } else if (event.touches.length === 2) {
            // Two touches - pinch zoom
            this.lastPinchDistance = this.getPinchDistance(event.touches);
        }
    }

    onTouchMove(event) {
        event.preventDefault();

        for (const touch of event.changedTouches) {
            if (this.touches.has(touch.identifier)) {
                const touchData = this.touches.get(touch.identifier);
                touchData.x = touch.clientX;
                touchData.y = touch.clientY;
            }
        }

        if (event.touches.length === 1) {
            // Single touch - movement
            const touch = event.touches[0];
            this.previousPointerPosition.copy(this.pointerPosition);
            this.pointerPosition.set(touch.clientX, touch.clientY);
            this.pointerDelta.set(
                touch.clientX - this.previousPointerPosition.x,
                touch.clientY - this.previousPointerPosition.y
            );

            this.updateMoveDirection();

            // Cancel long press if moved too much
            const distance = this.pointerPosition.distanceTo(this.moveStartPosition);
            if (distance > this.swipeThreshold && this.longPressTimer) {
                clearTimeout(this.longPressTimer);
                this.longPressTimer = null;
            }

        } else if (event.touches.length === 2) {
            // Two touches - pinch zoom
            const distance = this.getPinchDistance(event.touches);
            this.pinchDelta = (this.lastPinchDistance - distance) * 0.1;
            this.lastPinchDistance = distance;
        }
    }

    onTouchEnd(event) {
        event.preventDefault();

        // Clear long press timer
        if (this.longPressTimer) {
            clearTimeout(this.longPressTimer);
            this.longPressTimer = null;
        }

        for (const touch of event.changedTouches) {
            const touchData = this.touches.get(touch.identifier);

            if (touchData) {
                const duration = performance.now() - touchData.startTime;
                const dx = touchData.x - touchData.startX;
                const dy = touchData.y - touchData.startY;
                const distance = Math.sqrt(dx * dx + dy * dy);

                // Detect tap
                if (duration < this.tapThreshold && distance < this.swipeThreshold) {
                    if (this.onTap) {
                        this.onTap(touchData.x, touchData.y);
                    }
                }

                // Detect swipe
                if (distance >= this.swipeThreshold && this.onSwipe) {
                    const angle = Math.atan2(dy, dx);
                    this.onSwipe(angle, distance, duration);
                }

                this.touches.delete(touch.identifier);
            }
        }

        if (event.touches.length === 0) {
            this.pointerDown = false;
            this.moveDirection = null;
        }
    }

    getPinchDistance(touches) {
        const dx = touches[0].clientX - touches[1].clientX;
        const dy = touches[0].clientY - touches[1].clientY;
        return Math.sqrt(dx * dx + dy * dy);
    }

    updateMoveDirection() {
        const dx = this.pointerPosition.x - this.moveStartPosition.x;
        const dy = this.pointerPosition.y - this.moveStartPosition.y;
        const distance = Math.sqrt(dx * dx + dy * dy);

        if (distance > 10) { // Dead zone
            this.moveDirection = new THREE.Vector2(dx / distance, dy / distance);
        } else {
            this.moveDirection = null;
        }
    }

    // Query methods
    isKeyDown(code) {
        return this.keys.get(code) || false;
    }

    wasKeyJustPressed(code) {
        return this.keysJustPressed.has(code);
    }

    wasKeyJustReleased(code) {
        return this.keysJustReleased.has(code);
    }

    getPointerPosition() {
        return this.pointerPosition.clone();
    }

    getPointerDelta() {
        return this.pointerDelta.clone();
    }

    getMoveDirection() {
        return this.moveDirection ? this.moveDirection.clone() : null;
    }

    getZoomDelta() {
        const delta = this.pinchDelta;
        this.pinchDelta = 0;
        return delta;
    }

    // Update - call once per frame
    update() {
        // Clear just pressed/released states
        this.keysJustPressed.clear();
        this.keysJustReleased.clear();
        this.pointerDelta.set(0, 0);
    }

    // 3D position conversion (for gesture system)
    /**
     * Convert screen position to world position using raycasting
     * @param {THREE.Vector2} screenPos - Screen position
     * @param {THREE.Camera} camera - Camera reference
     * @param {Object} terrainManager - Terrain manager (optional)
     * @param {number} groundY - Ground plane Y coordinate (default: 0)
     * @returns {THREE.Vector3} World position
     */
    getWorldPositionFromPointer(screenPos, camera, terrainManager = null, groundY = 0) {
        if (!camera) {
            console.warn('[InputManager] Camera not provided for world position conversion');
            return new THREE.Vector3();
        }

        const width = this.canvas.clientWidth;
        const height = this.canvas.clientHeight;

        // Normalize screen coordinates to [-1, 1]
        const mouse = new THREE.Vector2(
            (screenPos.x / width) * 2 - 1,
            -(screenPos.y / height) * 2 + 1
        );

        // Create raycaster
        const raycaster = new THREE.Raycaster();
        raycaster.setFromCamera(mouse, camera);

        // Create ground plane
        const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -groundY);
        const intersection = new THREE.Vector3();

        // Intersect with plane
        if (!raycaster.ray.intersectPlane(groundPlane, intersection)) {
            // If no intersection, return camera position projected onto ground
            intersection.copy(camera.position);
            intersection.y = groundY;
        }

        // If terrain manager is available, adjust Y to terrain height
        if (terrainManager && terrainManager.getHeightAt) {
            try {
                const terrainHeight = terrainManager.getHeightAt(intersection.x, intersection.z);
                if (terrainHeight !== undefined && !isNaN(terrainHeight)) {
                    intersection.y = terrainHeight;
                }
            } catch (error) {
                console.warn('[InputManager] Failed to get terrain height:', error);
            }
        }

        return intersection;
    }

    /**
     * Get current pointer world position (convenience method)
     */
    getCurrentWorldPosition(camera, terrainManager = null) {
        return this.getWorldPositionFromPointer(
            this.pointerPosition,
            camera,
            terrainManager
        );
    }

    // Cleanup
    destroy() {
        window.removeEventListener('keydown', this.onKeyDown);
        window.removeEventListener('keyup', this.onKeyUp);

        this.canvas.removeEventListener('mousedown', this.onMouseDown);
        this.canvas.removeEventListener('mousemove', this.onMouseMove);
        this.canvas.removeEventListener('mouseup', this.onMouseUp);
        this.canvas.removeEventListener('wheel', this.onWheel);

        this.canvas.removeEventListener('touchstart', this.onTouchStart);
        this.canvas.removeEventListener('touchmove', this.onTouchMove);
        this.canvas.removeEventListener('touchend', this.onTouchEnd);
        this.canvas.removeEventListener('touchcancel', this.onTouchEnd);
    }
}
