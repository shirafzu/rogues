/**
 * CameraController - Isometric-style camera controller
 * Provides a fixed-angle view looking down at the game world
 */

import * as THREE from 'three';

export class CameraController {
    constructor(options = {}) {
        this.aspect = options.aspect || window.innerWidth / window.innerHeight;
        this.target = options.target || new THREE.Vector3(0, 0, 0);

        // Camera settings
        this.fov = options.fov || 45;
        this.near = options.near || 0.1;
        this.far = options.far || 1000;

        // Top-down view settings (camera directly above)
        this.distance = options.distance || 0;       // No horizontal distance (directly above)
        this.height = options.height || 50;          // Height above target
        this.angle = options.angle || 0;             // No rotation (top-down view)

        // Smooth follow settings
        this.followSpeed = options.followSpeed || 5; // How fast camera follows
        this.currentPosition = new THREE.Vector3();
        this.targetPosition = new THREE.Vector3();

        // Zoom settings
        this.minDistance = 20;
        this.maxDistance = 100;
        this.zoomSpeed = 10;

        // Create camera
        this.camera = new THREE.PerspectiveCamera(
            this.fov,
            this.aspect,
            this.near,
            this.far
        );

        this.init();
    }

    init() {
        // Calculate initial camera position
        this.updateCameraPosition();
        this.currentPosition.copy(this.targetPosition);
        this.camera.position.copy(this.currentPosition);
        this.camera.lookAt(this.target);
    }

    updateCameraPosition() {
        // Calculate position based on angle and distance
        const x = this.target.x + Math.sin(this.angle) * this.distance;
        const y = this.target.y + this.height;
        const z = this.target.z + Math.cos(this.angle) * this.distance;

        this.targetPosition.set(x, y, z);
    }

    setTarget(position) {
        if (position instanceof THREE.Vector3) {
            this.target.copy(position);
        } else {
            this.target.set(position.x, position.y, position.z);
        }
    }

    setDistance(distance) {
        this.distance = THREE.MathUtils.clamp(distance, this.minDistance, this.maxDistance);
    }

    setAngle(angle) {
        this.angle = angle;
    }

    setHeight(height) {
        this.height = Math.max(10, height);
    }

    zoom(delta) {
        this.setDistance(this.distance - delta * this.zoomSpeed);
    }

    rotate(delta) {
        this.angle += delta;
    }

    setAspect(aspect) {
        this.aspect = aspect;
        this.camera.aspect = aspect;
        this.camera.updateProjectionMatrix();
    }

    update(deltaTime) {
        // Update target position based on current settings
        this.updateCameraPosition();

        // Smooth interpolation
        const t = 1 - Math.exp(-this.followSpeed * deltaTime);
        this.currentPosition.lerp(this.targetPosition, t);

        // Apply position and look at target
        this.camera.position.copy(this.currentPosition);
        this.camera.lookAt(this.target);
    }

    // Get the camera's forward direction on the XZ plane (for movement relative to camera)
    getForwardDirection() {
        const forward = new THREE.Vector3();
        this.camera.getWorldDirection(forward);
        forward.y = 0;
        forward.normalize();
        return forward;
    }

    // Get the camera's right direction on the XZ plane
    getRightDirection() {
        const forward = this.getForwardDirection();
        return new THREE.Vector3(-forward.z, 0, forward.x);
    }

    // Convert screen coordinates to world ray
    screenToWorldRay(screenX, screenY, width, height) {
        const mouse = new THREE.Vector2(
            (screenX / width) * 2 - 1,
            -(screenY / height) * 2 + 1
        );

        const raycaster = new THREE.Raycaster();
        raycaster.setFromCamera(mouse, this.camera);

        return raycaster;
    }

    // Get world position on a plane at given Y
    screenToGroundPosition(screenX, screenY, width, height, groundY = 0) {
        const raycaster = this.screenToWorldRay(screenX, screenY, width, height);

        // Create a horizontal plane at groundY
        const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -groundY);
        const intersection = new THREE.Vector3();

        raycaster.ray.intersectPlane(plane, intersection);

        return intersection;
    }
}
