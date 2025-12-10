/**
 * EditorCamera - Free camera controller for the editor
 * Supports pan, rotate, and zoom operations
 */

import * as THREE from 'three';

export class EditorCamera {
    constructor(camera, domElement) {
        this.camera = camera;
        this.domElement = domElement;

        // Camera state
        this.target = new THREE.Vector3(0, 0, 0); // Look-at target
        this.distance = 800; // Distance from target

        // Mouse state
        this.isRightDragging = false;
        this.isMiddleDragging = false;
        this.lastMouseX = 0;
        this.lastMouseY = 0;

        // Camera rotation
        this.azimuth = Math.PI / 4; // Horizontal angle
        this.elevation = Math.PI / 6; // Vertical angle

        // Constraints
        this.minDistance = 50;
        this.maxDistance = 3000;
        this.minElevation = 0.1;
        this.maxElevation = Math.PI / 2 - 0.1;

        // Pan speed
        this.panSpeed = 1.0;
        this.rotateSpeed = 0.005;
        this.zoomSpeed = 1.0;
        this.keyPanSpeed = 5.0; // Speed for arrow key panning

        // Arrow key states
        this.arrowKeys = {
            up: false,
            down: false,
            left: false,
            right: false
        };

        // Setup event listeners
        this.setupEventListeners();

        // Initial update
        this.updateCameraPosition();
    }

    setupEventListeners() {
        // Wheel for zooming
        this.domElement.addEventListener('wheel', (e) => this.onWheel(e));
    }

    onMouseDown(event) {
        if (event.button === 1) {
            // Middle mouse button - pan
            this.isMiddleDragging = true;
            this.lastMouseX = event.clientX;
            this.lastMouseY = event.clientY;
            event.preventDefault();
            return true; // Consumed
        } else if (event.button === 2) {
            // Right mouse button - rotate
            this.isRightDragging = true;
            this.lastMouseX = event.clientX;
            this.lastMouseY = event.clientY;
            event.preventDefault();
            return true; // Consumed
        }

        return false;
    }

    onMouseMove(event) {
        const deltaX = event.clientX - this.lastMouseX;
        const deltaY = event.clientY - this.lastMouseY;

        if (this.isMiddleDragging) {
            // Pan camera
            this.pan(deltaX, deltaY);
            event.preventDefault();
        } else if (this.isRightDragging) {
            // Rotate camera
            this.rotate(deltaX, deltaY);
            event.preventDefault();
        }

        this.lastMouseX = event.clientX;
        this.lastMouseY = event.clientY;
    }

    onMouseUp(event) {
        if (event.button === 1) {
            this.isMiddleDragging = false;
        } else if (event.button === 2) {
            this.isRightDragging = false;
        }
    }

    onWheel(event) {
        event.preventDefault();

        // Zoom in/out
        const delta = event.deltaY;
        this.zoom(delta);
    }

    /**
     * Pan camera (move target in screen space)
     */
    pan(deltaX, deltaY) {
        // Calculate pan vector in camera space
        const panVector = new THREE.Vector3();

        // Right vector
        const right = new THREE.Vector3();
        right.setFromMatrixColumn(this.camera.matrix, 0); // Get X axis

        // Up vector
        const up = new THREE.Vector3();
        up.setFromMatrixColumn(this.camera.matrix, 1); // Get Y axis

        // Scale pan by distance for consistent feel
        const scale = this.distance * 0.001 * this.panSpeed;

        right.multiplyScalar(-deltaX * scale);
        up.multiplyScalar(deltaY * scale);

        panVector.add(right);
        panVector.add(up);

        // Move target
        this.target.add(panVector);

        this.updateCameraPosition();
    }

    /**
     * Rotate camera around target
     */
    rotate(deltaX, deltaY) {
        this.azimuth -= deltaX * this.rotateSpeed;
        this.elevation -= deltaY * this.rotateSpeed;

        // Clamp elevation
        this.elevation = Math.max(
            this.minElevation,
            Math.min(this.maxElevation, this.elevation)
        );

        this.updateCameraPosition();
    }

    /**
     * Zoom camera (change distance from target)
     */
    zoom(delta) {
        const zoomAmount = delta * this.zoomSpeed;
        this.distance += zoomAmount;

        // Clamp distance
        this.distance = Math.max(
            this.minDistance,
            Math.min(this.maxDistance, this.distance)
        );

        this.updateCameraPosition();
    }

    /**
     * Update camera position based on azimuth, elevation, and distance
     */
    updateCameraPosition() {
        // Spherical coordinates to Cartesian
        const x = this.target.x + this.distance * Math.sin(this.elevation) * Math.cos(this.azimuth);
        const y = this.target.y + this.distance * Math.cos(this.elevation);
        const z = this.target.z + this.distance * Math.sin(this.elevation) * Math.sin(this.azimuth);

        this.camera.position.set(x, y, z);
        this.camera.lookAt(this.target);
    }

    /**
     * Focus camera on a point
     */
    focusOn(position, distance = 500) {
        this.target.copy(position);
        this.distance = distance;
        this.updateCameraPosition();
    }

    /**
     * Set camera to a preset view
     */
    setPreset(preset) {
        switch (preset) {
            case 'top':
                this.elevation = 0.1;
                this.azimuth = 0;
                this.distance = 1000;
                break;
            case 'side':
                this.elevation = Math.PI / 2 - 0.1;
                this.azimuth = 0;
                this.distance = 1000;
                break;
            case 'isometric':
                this.elevation = Math.PI / 6;
                this.azimuth = Math.PI / 4;
                this.distance = 800;
                break;
        }

        this.updateCameraPosition();
    }

    /**
     * Handle key down for arrow keys
     */
    onKeyDown(event) {
        switch (event.key) {
            case 'ArrowUp':
                this.arrowKeys.up = true;
                event.preventDefault();
                break;
            case 'ArrowDown':
                this.arrowKeys.down = true;
                event.preventDefault();
                break;
            case 'ArrowLeft':
                this.arrowKeys.left = true;
                event.preventDefault();
                break;
            case 'ArrowRight':
                this.arrowKeys.right = true;
                event.preventDefault();
                break;
        }
    }

    /**
     * Handle key up for arrow keys
     */
    onKeyUp(event) {
        switch (event.key) {
            case 'ArrowUp':
                this.arrowKeys.up = false;
                break;
            case 'ArrowDown':
                this.arrowKeys.down = false;
                break;
            case 'ArrowLeft':
                this.arrowKeys.left = false;
                break;
            case 'ArrowRight':
                this.arrowKeys.right = false;
                break;
        }
    }

    /**
     * Update camera (handle arrow key panning)
     */
    update(deltaTime) {
        // Handle arrow key panning
        let panX = 0;
        let panZ = 0;

        if (this.arrowKeys.left) panX -= this.keyPanSpeed;
        if (this.arrowKeys.right) panX += this.keyPanSpeed;
        if (this.arrowKeys.up) panZ -= this.keyPanSpeed;
        if (this.arrowKeys.down) panZ += this.keyPanSpeed;

        if (panX !== 0 || panZ !== 0) {
            // Calculate pan vector in world space
            const right = new THREE.Vector3();
            right.setFromMatrixColumn(this.camera.matrix, 0); // X axis
            right.y = 0; // Keep horizontal
            right.normalize();

            const forward = new THREE.Vector3();
            forward.setFromMatrixColumn(this.camera.matrix, 2); // Z axis (forward)
            forward.y = 0; // Keep horizontal
            forward.normalize();

            // Apply movement
            this.target.add(right.multiplyScalar(panX));
            this.target.add(forward.multiplyScalar(-panZ)); // Invert Z for natural controls

            this.updateCameraPosition();
        }
    }
}
