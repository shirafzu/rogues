/**
 * TransformGizmo - Visual manipulator for selected objects
 * Shows XYZ axis arrows for moving objects
 */

import * as THREE from 'three';
import { MoveCommand } from '../utils/UndoManager.js';

export class TransformGizmo {
    constructor(scene, camera, domElement, undoManager = null) {
        this.scene = scene;
        this.camera = camera;
        this.domElement = domElement;
        this.undoManager = undoManager;

        // Target object
        this.target = null;
        this.startPosition = new THREE.Vector3();

        // Gizmo meshes
        this.gizmoGroup = new THREE.Group();
        this.gizmoGroup.visible = false;

        // Axis helpers
        this.axisX = null;
        this.axisY = null;
        this.axisZ = null;

        // Interaction state
        this.isDragging = false;
        this.activeAxis = null;
        this.dragPlane = new THREE.Plane();
        this.dragOffset = new THREE.Vector3();
        this.intersectionPoint = new THREE.Vector3();

        // Raycaster for picking
        this.raycaster = new THREE.Raycaster();
        this.mouse = new THREE.Vector2();

        // Create gizmo
        this.createGizmo();
        this.scene.add(this.gizmoGroup);

        // Setup event listeners
        this.setupEventListeners();
    }

    createGizmo() {
        const arrowLength = 50;
        const arrowRadius = 2;
        const arrowHeadLength = 10;
        const arrowHeadRadius = 4;

        // X axis (Red)
        this.axisX = this.createArrow(
            new THREE.Vector3(1, 0, 0),
            0xff0000,
            arrowLength,
            arrowRadius,
            arrowHeadLength,
            arrowHeadRadius
        );
        this.axisX.userData.axis = 'x';

        // Y axis (Green)
        this.axisY = this.createArrow(
            new THREE.Vector3(0, 1, 0),
            0x00ff00,
            arrowLength,
            arrowRadius,
            arrowHeadLength,
            arrowHeadRadius
        );
        this.axisY.userData.axis = 'y';

        // Z axis (Blue)
        this.axisZ = this.createArrow(
            new THREE.Vector3(0, 0, 1),
            0x0000ff,
            arrowLength,
            arrowRadius,
            arrowHeadLength,
            arrowHeadRadius
        );
        this.axisZ.userData.axis = 'z';

        this.gizmoGroup.add(this.axisX);
        this.gizmoGroup.add(this.axisY);
        this.gizmoGroup.add(this.axisZ);
    }

    createArrow(direction, color, length, shaftRadius, headLength, headRadius) {
        const group = new THREE.Group();

        // Shaft
        const shaftGeometry = new THREE.CylinderGeometry(shaftRadius, shaftRadius, length - headLength, 8);
        const shaftMaterial = new THREE.MeshBasicMaterial({ color, depthTest: false });
        const shaft = new THREE.Mesh(shaftGeometry, shaftMaterial);
        shaft.renderOrder = 999;

        // Head (cone)
        const headGeometry = new THREE.ConeGeometry(headRadius, headLength, 8);
        const headMaterial = new THREE.MeshBasicMaterial({ color, depthTest: false });
        const head = new THREE.Mesh(headGeometry, headMaterial);
        head.renderOrder = 999;

        // Position shaft and head
        if (direction.y === 1) {
            // Y axis
            shaft.position.y = (length - headLength) / 2;
            head.position.y = length - headLength / 2;
        } else if (direction.x === 1) {
            // X axis
            shaft.rotation.z = -Math.PI / 2;
            shaft.position.x = (length - headLength) / 2;
            head.rotation.z = -Math.PI / 2;
            head.position.x = length - headLength / 2;
        } else if (direction.z === 1) {
            // Z axis
            shaft.rotation.x = Math.PI / 2;
            shaft.position.z = (length - headLength) / 2;
            head.rotation.x = Math.PI / 2;
            head.position.z = length - headLength / 2;
        }

        group.add(shaft);
        group.add(head);

        return group;
    }

    setupEventListeners() {
        this.onMouseDownBound = (e) => this.onMouseDown(e);
        this.onMouseMoveBound = (e) => this.onMouseMove(e);
        this.onMouseUpBound = (e) => this.onMouseUp(e);

        this.domElement.addEventListener('mousedown', this.onMouseDownBound);
        this.domElement.addEventListener('mousemove', this.onMouseMoveBound);
        this.domElement.addEventListener('mouseup', this.onMouseUpBound);
    }

    updateMousePosition(event) {
        const rect = this.domElement.getBoundingClientRect();
        this.mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
        this.mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    }

    onMouseDown(event) {
        if (event.button !== 0 || !this.gizmoGroup.visible) return;

        this.updateMousePosition(event);
        this.raycaster.setFromCamera(this.mouse, this.camera);

        // Check for axis intersection
        const axes = [this.axisX, this.axisY, this.axisZ];
        const intersects = this.raycaster.intersectObjects(axes, true);

        if (intersects.length > 0) {
            // Find the axis group
            let axisGroup = intersects[0].object;
            while (axisGroup.parent !== this.gizmoGroup) {
                axisGroup = axisGroup.parent;
            }

            this.activeAxis = axisGroup.userData.axis;
            this.isDragging = true;

            // Store start position for undo
            this.startPosition.copy(this.target.position);

            // Setup drag plane
            this.setupDragPlane();

            // Calculate offset
            this.raycaster.ray.intersectPlane(this.dragPlane, this.intersectionPoint);
            this.dragOffset.copy(this.intersectionPoint).sub(this.target.position);

            event.preventDefault();
            event.stopPropagation();
        }
    }

    onMouseMove(event) {
        if (!this.isDragging || !this.target) return;

        this.updateMousePosition(event);
        this.raycaster.setFromCamera(this.mouse, this.camera);

        // Intersect with drag plane
        if (this.raycaster.ray.intersectPlane(this.dragPlane, this.intersectionPoint)) {
            const newPosition = this.intersectionPoint.clone().sub(this.dragOffset);

            // Constrain to active axis
            if (this.activeAxis === 'x') {
                this.target.position.x = newPosition.x;
            } else if (this.activeAxis === 'y') {
                this.target.position.y = newPosition.y;
            } else if (this.activeAxis === 'z') {
                this.target.position.z = newPosition.z;
            }

            this.updatePosition();
        }

        event.preventDefault();
        event.stopPropagation();
    }

    onMouseUp(event) {
        if (this.isDragging) {
            // Add to undo stack if position changed
            if (this.undoManager && !this.startPosition.equals(this.target.position)) {
                const command = new MoveCommand(
                    this.target,
                    this.startPosition,
                    this.target.position
                );
                this.undoManager.execute(command);
            }

            this.isDragging = false;
            this.activeAxis = null;

            event.preventDefault();
            event.stopPropagation();
        }
    }

    setupDragPlane() {
        const cameraDirection = new THREE.Vector3();
        this.camera.getWorldDirection(cameraDirection);

        // Create plane perpendicular to camera, passing through target
        if (this.activeAxis === 'x') {
            // Use YZ plane for X axis
            this.dragPlane.setFromNormalAndCoplanarPoint(
                new THREE.Vector3(0, 0, 1),
                this.target.position
            );
        } else if (this.activeAxis === 'y') {
            // Use XZ plane for Y axis
            this.dragPlane.setFromNormalAndCoplanarPoint(
                new THREE.Vector3(1, 0, 0),
                this.target.position
            );
        } else if (this.activeAxis === 'z') {
            // Use XY plane for Z axis
            this.dragPlane.setFromNormalAndCoplanarPoint(
                new THREE.Vector3(1, 0, 0),
                this.target.position
            );
        }
    }

    /**
     * Set target object to manipulate
     */
    setTarget(object) {
        this.target = object;

        if (object) {
            this.updatePosition();
            this.gizmoGroup.visible = true;
        } else {
            this.gizmoGroup.visible = false;
        }
    }

    /**
     * Update gizmo position to match target
     */
    updatePosition() {
        if (this.target) {
            this.gizmoGroup.position.copy(this.target.position);
        }
    }

    /**
     * Show/hide gizmo
     */
    setVisible(visible) {
        this.gizmoGroup.visible = visible && this.target !== null;
    }

    /**
     * Clean up
     */
    dispose() {
        this.domElement.removeEventListener('mousedown', this.onMouseDownBound);
        this.domElement.removeEventListener('mousemove', this.onMouseMoveBound);
        this.domElement.removeEventListener('mouseup', this.onMouseUpBound);

        this.scene.remove(this.gizmoGroup);

        // Dispose geometries and materials
        this.gizmoGroup.traverse((obj) => {
            if (obj.geometry) obj.geometry.dispose();
            if (obj.material) obj.material.dispose();
        });
    }
}
