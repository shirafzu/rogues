/**
 * CollisionShapes - 3D collision shape definitions
 * Defines 7 shape types for attack collision detection:
 * Sphere, Capsule, Box, Cylinder, Cone, Line, Arc
 */

import * as THREE from 'three';

/**
 * Shape type enum
 */
export const ShapeType = {
    SPHERE: 'sphere',           // Spherical area
    CAPSULE: 'capsule',         // Line segment with radius
    BOX: 'box',                 // Rectangular box
    CYLINDER: 'cylinder',       // Circular cylinder
    CONE: 'cone',               // Cone shape (for forward attacks)
    LINE: 'line',               // Ray or line segment
    ARC: 'arc'                  // Circular arc/sector (for swing attacks)
};

/**
 * Base collision shape class
 */
export class CollisionShape {
    constructor(type, config = {}) {
        this.type = type;
        this.config = config;
    }

    /**
     * Create a debug mesh for visualization
     * @param {THREE.Scene} scene - Scene to add debug mesh to
     * @returns {THREE.Mesh} Debug visualization mesh
     */
    createDebugMesh(color = 0xff0000) {
        // Override in subclasses
        return null;
    }

    /**
     * Clone this shape
     */
    clone() {
        return new CollisionShape(this.type, { ...this.config });
    }
}

/**
 * Sphere collision shape
 */
export class SphereShape extends CollisionShape {
    constructor(center, radius) {
        super(ShapeType.SPHERE, { center, radius });
        this.center = center; // THREE.Vector3
        this.radius = radius;
    }

    createDebugMesh(color = 0xff0000) {
        const geometry = new THREE.SphereGeometry(this.radius, 16, 16);
        const material = new THREE.MeshBasicMaterial({
            color: color,
            transparent: true,
            opacity: 0.3,
            wireframe: true
        });
        const mesh = new THREE.Mesh(geometry, material);
        mesh.position.copy(this.center);
        return mesh;
    }

    clone() {
        return new SphereShape(this.center.clone(), this.radius);
    }
}

/**
 * Capsule collision shape (line segment with radius)
 */
export class CapsuleShape extends CollisionShape {
    constructor(start, end, radius) {
        super(ShapeType.CAPSULE, { start, end, radius });
        this.start = start; // THREE.Vector3
        this.end = end;     // THREE.Vector3
        this.radius = radius;
    }

    createDebugMesh(color = 0xff0000) {
        // Create cylinder for the main body
        const direction = new THREE.Vector3().subVectors(this.end, this.start);
        const length = direction.length();
        const center = new THREE.Vector3().addVectors(this.start, this.end).multiplyScalar(0.5);

        const geometry = new THREE.CylinderGeometry(this.radius, this.radius, length, 8);
        const material = new THREE.MeshBasicMaterial({
            color: color,
            transparent: true,
            opacity: 0.3,
            wireframe: true
        });
        const mesh = new THREE.Mesh(geometry, material);
        mesh.position.copy(center);

        // Rotate to align with direction
        const axis = new THREE.Vector3(0, 1, 0);
        direction.normalize();
        const quaternion = new THREE.Quaternion().setFromUnitVectors(axis, direction);
        mesh.setRotationFromQuaternion(quaternion);

        return mesh;
    }

    clone() {
        return new CapsuleShape(this.start.clone(), this.end.clone(), this.radius);
    }
}

/**
 * Box collision shape
 */
export class BoxShape extends CollisionShape {
    constructor(center, size, rotation = new THREE.Euler()) {
        super(ShapeType.BOX, { center, size, rotation });
        this.center = center;     // THREE.Vector3
        this.size = size;         // THREE.Vector3 (width, height, depth)
        this.rotation = rotation; // THREE.Euler
    }

    createDebugMesh(color = 0xff0000) {
        const geometry = new THREE.BoxGeometry(this.size.x, this.size.y, this.size.z);
        const material = new THREE.MeshBasicMaterial({
            color: color,
            transparent: true,
            opacity: 0.3,
            wireframe: true
        });
        const mesh = new THREE.Mesh(geometry, material);
        mesh.position.copy(this.center);
        mesh.rotation.copy(this.rotation);
        return mesh;
    }

    clone() {
        return new BoxShape(this.center.clone(), this.size.clone(), this.rotation.clone());
    }
}

/**
 * Cylinder collision shape
 */
export class CylinderShape extends CollisionShape {
    constructor(center, radius, height, rotation = new THREE.Euler()) {
        super(ShapeType.CYLINDER, { center, radius, height, rotation });
        this.center = center;
        this.radius = radius;
        this.height = height;
        this.rotation = rotation;
    }

    createDebugMesh(color = 0xff0000) {
        const geometry = new THREE.CylinderGeometry(this.radius, this.radius, this.height, 16);
        const material = new THREE.MeshBasicMaterial({
            color: color,
            transparent: true,
            opacity: 0.3,
            wireframe: true
        });
        const mesh = new THREE.Mesh(geometry, material);
        mesh.position.copy(this.center);
        mesh.rotation.copy(this.rotation);
        return mesh;
    }

    clone() {
        return new CylinderShape(this.center.clone(), this.radius, this.height, this.rotation.clone());
    }
}

/**
 * Cone collision shape (for forward attacks)
 */
export class ConeShape extends CollisionShape {
    constructor(apex, direction, length, angle) {
        super(ShapeType.CONE, { apex, direction, length, angle });
        this.apex = apex;           // THREE.Vector3 (tip of cone)
        this.direction = direction; // THREE.Vector3 (normalized direction)
        this.length = length;       // Distance from apex to base
        this.angle = angle;         // Half-angle in radians
    }

    createDebugMesh(color = 0xff0000) {
        const radius = this.length * Math.tan(this.angle);
        const geometry = new THREE.ConeGeometry(radius, this.length, 16);
        const material = new THREE.MeshBasicMaterial({
            color: color,
            transparent: true,
            opacity: 0.3,
            wireframe: true
        });
        const mesh = new THREE.Mesh(geometry, material);

        // Position at center of cone
        const center = this.apex.clone().add(
            this.direction.clone().multiplyScalar(this.length / 2)
        );
        mesh.position.copy(center);

        // Rotate to face direction (cone points along -Y by default)
        const axis = new THREE.Vector3(0, -1, 0);
        const quaternion = new THREE.Quaternion().setFromUnitVectors(axis, this.direction);
        mesh.setRotationFromQuaternion(quaternion);

        return mesh;
    }

    clone() {
        return new ConeShape(this.apex.clone(), this.direction.clone(), this.length, this.angle);
    }
}

/**
 * Line collision shape (ray or line segment)
 */
export class LineShape extends CollisionShape {
    constructor(start, end, thickness = 1) {
        super(ShapeType.LINE, { start, end, thickness });
        this.start = start;
        this.end = end;
        this.thickness = thickness; // Hit detection radius
    }

    createDebugMesh(color = 0xff0000) {
        const points = [this.start, this.end];
        const geometry = new THREE.BufferGeometry().setFromPoints(points);
        const material = new THREE.LineBasicMaterial({ color: color });
        return new THREE.Line(geometry, material);
    }

    clone() {
        return new LineShape(this.start.clone(), this.end.clone(), this.thickness);
    }
}

/**
 * Arc collision shape (circular arc/sector for swing attacks)
 */
export class ArcShape extends CollisionShape {
    constructor(center, direction, radius, angle) {
        super(ShapeType.ARC, { center, direction, radius, angle });
        this.center = center;       // THREE.Vector3
        this.direction = direction; // THREE.Vector3 (normalized, center direction)
        this.radius = radius;       // Arc radius
        this.angle = angle;         // Half-angle in radians (total arc = 2 * angle)
    }

    createDebugMesh(color = 0xff0000) {
        // Create circular sector geometry
        const curve = new THREE.EllipseCurve(
            0, 0,
            this.radius, this.radius,
            -this.angle, this.angle,
            false,
            0
        );

        const points = curve.getPoints(32);
        points.push(new THREE.Vector3(0, 0, 0)); // Add center point

        const geometry = new THREE.BufferGeometry().setFromPoints(
            points.map(p => new THREE.Vector3(p.x, 0, p.y))
        );

        const material = new THREE.MeshBasicMaterial({
            color: color,
            transparent: true,
            opacity: 0.3,
            side: THREE.DoubleSide,
            wireframe: true
        });

        const mesh = new THREE.Mesh(geometry, material);
        mesh.position.copy(this.center);

        // Rotate to face direction
        const angle = Math.atan2(this.direction.x, this.direction.z);
        mesh.rotation.y = angle;

        return mesh;
    }

    clone() {
        return new ArcShape(this.center.clone(), this.direction.clone(), this.radius, this.angle);
    }
}

/**
 * Factory function to create shapes
 */
export function createShape(type, ...args) {
    switch (type) {
        case ShapeType.SPHERE:
            return new SphereShape(...args);
        case ShapeType.CAPSULE:
            return new CapsuleShape(...args);
        case ShapeType.BOX:
            return new BoxShape(...args);
        case ShapeType.CYLINDER:
            return new CylinderShape(...args);
        case ShapeType.CONE:
            return new ConeShape(...args);
        case ShapeType.LINE:
            return new LineShape(...args);
        case ShapeType.ARC:
            return new ArcShape(...args);
        default:
            console.error(`Unknown shape type: ${type}`);
            return null;
    }
}
