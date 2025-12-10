/**
 * AttackIndicator - Visual indicators for attack areas
 * Shows attack ranges, targeting, and area effects
 */

import * as THREE from 'three';
import { ShapeType } from '../combat/CollisionShapes.js';

/**
 * Attack indicator class
 */
export class AttackIndicator {
    constructor(scene, options = {}) {
        this.scene = scene;
        this.mesh = null;
        this.isActive = false;

        // Configuration
        this.color = options.color || 0xff0000;
        this.opacity = options.opacity || 0.3;
        this.pulseSpeed = options.pulseSpeed || 2; // Pulse animation speed
        this.showOutline = options.showOutline !== false;

        // Animation
        this.time = 0;
    }

    /**
     * Show indicator for a collision shape
     */
    showShape(shape, options = {}) {
        this.hide(); // Clear existing

        const color = options.color || this.color;
        const opacity = options.opacity || this.opacity;

        // Create mesh based on shape type
        this.mesh = this.createShapeMesh(shape, color, opacity);

        if (this.mesh) {
            this.scene.add(this.mesh);
            this.isActive = true;
        }
    }

    /**
     * Create mesh for a shape
     */
    createShapeMesh(shape, color, opacity) {
        let geometry, material, mesh;

        material = new THREE.MeshBasicMaterial({
            color: color,
            transparent: true,
            opacity: opacity,
            side: THREE.DoubleSide
        });

        switch (shape.type) {
            case ShapeType.SPHERE:
                geometry = new THREE.SphereGeometry(shape.radius, 16, 16);
                mesh = new THREE.Mesh(geometry, material);
                mesh.position.copy(shape.center);
                break;

            case ShapeType.CAPSULE:
                // Create cylinder between start and end
                const direction = new THREE.Vector3().subVectors(shape.end, shape.start);
                const length = direction.length();
                const center = new THREE.Vector3().addVectors(shape.start, shape.end).multiplyScalar(0.5);

                geometry = new THREE.CylinderGeometry(shape.radius, shape.radius, length, 8);
                mesh = new THREE.Mesh(geometry, material);
                mesh.position.copy(center);

                // Rotate to align with direction
                const axis = new THREE.Vector3(0, 1, 0);
                direction.normalize();
                const quaternion = new THREE.Quaternion().setFromUnitVectors(axis, direction);
                mesh.setRotationFromQuaternion(quaternion);
                break;

            case ShapeType.BOX:
                geometry = new THREE.BoxGeometry(shape.size.x, shape.size.y, shape.size.z);
                mesh = new THREE.Mesh(geometry, material);
                mesh.position.copy(shape.center);
                mesh.rotation.copy(shape.rotation);
                break;

            case ShapeType.CYLINDER:
                geometry = new THREE.CylinderGeometry(shape.radius, shape.radius, shape.height, 16);
                mesh = new THREE.Mesh(geometry, material);
                mesh.position.copy(shape.center);
                mesh.rotation.copy(shape.rotation);
                break;

            case ShapeType.CONE:
                const radius = shape.length * Math.tan(shape.angle);
                geometry = new THREE.ConeGeometry(radius, shape.length, 16);
                mesh = new THREE.Mesh(geometry, material);

                // Position at center of cone
                const coneCenter = shape.apex.clone().add(
                    shape.direction.clone().multiplyScalar(shape.length / 2)
                );
                mesh.position.copy(coneCenter);

                // Rotate to face direction
                const coneAxis = new THREE.Vector3(0, -1, 0);
                const coneQuat = new THREE.Quaternion().setFromUnitVectors(coneAxis, shape.direction);
                mesh.setRotationFromQuaternion(coneQuat);
                break;

            case ShapeType.LINE:
                // Create thin cylinder for line
                const lineDir = new THREE.Vector3().subVectors(shape.end, shape.start);
                const lineLength = lineDir.length();
                const lineCenter = new THREE.Vector3().addVectors(shape.start, shape.end).multiplyScalar(0.5);

                geometry = new THREE.CylinderGeometry(shape.thickness, shape.thickness, lineLength, 8);
                mesh = new THREE.Mesh(geometry, material);
                mesh.position.copy(lineCenter);

                // Rotate to align with direction
                const lineAxis = new THREE.Vector3(0, 1, 0);
                lineDir.normalize();
                const lineQuat = new THREE.Quaternion().setFromUnitVectors(lineAxis, lineDir);
                mesh.setRotationFromQuaternion(lineQuat);
                break;

            case ShapeType.ARC:
                // Create circular sector on ground
                geometry = this.createArcGeometry(shape.radius, shape.angle);
                mesh = new THREE.Mesh(geometry, material);
                mesh.position.copy(shape.center);
                mesh.position.y += 0.1; // Slightly above ground

                // Rotate to face direction
                const arcAngle = Math.atan2(shape.direction.x, shape.direction.z);
                mesh.rotation.y = arcAngle;
                break;

            default:
                return null;
        }

        // Add wireframe outline if enabled
        if (this.showOutline && mesh) {
            const outlineMaterial = new THREE.LineBasicMaterial({
                color: color,
                linewidth: 2
            });
            const wireframe = new THREE.LineSegments(
                new THREE.EdgesGeometry(geometry),
                outlineMaterial
            );
            mesh.add(wireframe);
        }

        return mesh;
    }

    /**
     * Create arc/sector geometry
     */
    createArcGeometry(radius, angle) {
        const segments = 32;
        const vertices = [];
        const indices = [];

        // Center point
        vertices.push(0, 0, 0);

        // Arc points
        for (let i = 0; i <= segments; i++) {
            const t = (i / segments) * 2 - 1; // -1 to 1
            const theta = t * angle;
            const x = Math.sin(theta) * radius;
            const z = Math.cos(theta) * radius;
            vertices.push(x, 0, z);
        }

        // Create triangles
        for (let i = 0; i < segments; i++) {
            indices.push(0, i + 1, i + 2);
        }

        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
        geometry.setIndex(indices);
        geometry.computeVertexNormals();

        return geometry;
    }

    /**
     * Show circle indicator (simple helper)
     */
    showCircle(center, radius, options = {}) {
        this.hide();

        const color = options.color || this.color;
        const opacity = options.opacity || this.opacity;

        const geometry = new THREE.CircleGeometry(radius, 32);
        const material = new THREE.MeshBasicMaterial({
            color: color,
            transparent: true,
            opacity: opacity,
            side: THREE.DoubleSide
        });

        this.mesh = new THREE.Mesh(geometry, material);
        this.mesh.position.copy(center);
        this.mesh.position.y += 0.1;
        this.mesh.rotation.x = -Math.PI / 2;

        // Add outline
        if (this.showOutline) {
            const outlineGeometry = new THREE.RingGeometry(radius * 0.95, radius * 1.05, 32);
            const outlineMaterial = new THREE.MeshBasicMaterial({
                color: color,
                transparent: true,
                opacity: opacity * 1.5,
                side: THREE.DoubleSide
            });
            const outline = new THREE.Mesh(outlineGeometry, outlineMaterial);
            outline.rotation.x = -Math.PI / 2;
            this.mesh.add(outline);
        }

        this.scene.add(this.mesh);
        this.isActive = true;
    }

    /**
     * Show cone indicator (simple helper)
     */
    showCone(apex, direction, length, angle, options = {}) {
        const shape = {
            type: ShapeType.CONE,
            apex,
            direction,
            length,
            angle
        };
        this.showShape(shape, options);
    }

    /**
     * Show arc indicator (simple helper)
     */
    showArc(center, direction, radius, angle, options = {}) {
        const shape = {
            type: ShapeType.ARC,
            center,
            direction,
            radius,
            angle
        };
        this.showShape(shape, options);
    }

    /**
     * Update animation
     */
    update(deltaTime) {
        if (!this.isActive || !this.mesh) return;

        this.time += deltaTime;

        // Pulse animation
        const pulse = Math.sin(this.time * this.pulseSpeed) * 0.1 + 0.9;
        this.mesh.material.opacity = this.opacity * pulse;

        // Rotate slightly for visibility
        this.mesh.rotation.y += deltaTime * 0.5;
    }

    /**
     * Hide indicator
     */
    hide() {
        if (this.mesh) {
            if (this.mesh.parent) {
                this.mesh.parent.remove(this.mesh);
            }

            // Dispose geometry and material
            if (this.mesh.geometry) {
                this.mesh.geometry.dispose();
            }
            if (this.mesh.material) {
                if (Array.isArray(this.mesh.material)) {
                    this.mesh.material.forEach(m => m.dispose());
                } else {
                    this.mesh.material.dispose();
                }
            }

            // Dispose children
            this.mesh.traverse(child => {
                if (child.geometry) child.geometry.dispose();
                if (child.material) {
                    if (Array.isArray(child.material)) {
                        child.material.forEach(m => m.dispose());
                    } else {
                        child.material.dispose();
                    }
                }
            });

            this.mesh = null;
        }

        this.isActive = false;
    }

    /**
     * Set indicator color
     */
    setColor(color) {
        this.color = color;
        if (this.mesh && this.mesh.material) {
            this.mesh.material.color.setHex(color);
        }
    }

    /**
     * Set opacity
     */
    setOpacity(opacity) {
        this.opacity = opacity;
        if (this.mesh && this.mesh.material) {
            this.mesh.material.opacity = opacity;
        }
    }

    /**
     * Dispose
     */
    dispose() {
        this.hide();
    }
}

/**
 * Attack indicator manager
 */
export class AttackIndicatorManager {
    constructor(scene) {
        this.scene = scene;
        this.indicators = new Map(); // id -> AttackIndicator
    }

    /**
     * Create indicator
     */
    create(id, options = {}) {
        const indicator = new AttackIndicator(this.scene, options);
        this.indicators.set(id, indicator);
        return indicator;
    }

    /**
     * Get indicator
     */
    get(id) {
        return this.indicators.get(id);
    }

    /**
     * Remove indicator
     */
    remove(id) {
        const indicator = this.indicators.get(id);
        if (indicator) {
            indicator.dispose();
            this.indicators.delete(id);
        }
    }

    /**
     * Update all indicators
     */
    update(deltaTime) {
        for (const indicator of this.indicators.values()) {
            indicator.update(deltaTime);
        }
    }

    /**
     * Clear all indicators
     */
    clear() {
        for (const indicator of this.indicators.values()) {
            indicator.dispose();
        }
        this.indicators.clear();
    }

    /**
     * Dispose
     */
    dispose() {
        this.clear();
    }
}
