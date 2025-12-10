/**
 * HitDetector3D - 3D collision detection logic
 * Provides functions to test if entities intersect with collision shapes
 */

import * as THREE from 'three';
import { ShapeType } from './CollisionShapes.js';

/**
 * Test if a point is inside a sphere
 */
export function testPointInSphere(point, sphere) {
    const distance = point.distanceTo(sphere.center);
    return distance <= sphere.radius;
}

/**
 * Test if a point is inside a capsule
 */
export function testPointInCapsule(point, capsule) {
    // Find closest point on line segment
    const line = new THREE.Vector3().subVectors(capsule.end, capsule.start);
    const lineLength = line.length();

    if (lineLength === 0) {
        // Degenerate case: capsule is a sphere
        return point.distanceTo(capsule.start) <= capsule.radius;
    }

    const toPoint = new THREE.Vector3().subVectors(point, capsule.start);
    const t = THREE.MathUtils.clamp(toPoint.dot(line) / (lineLength * lineLength), 0, 1);

    const closestPoint = new THREE.Vector3()
        .copy(capsule.start)
        .add(line.multiplyScalar(t));

    const distance = point.distanceTo(closestPoint);
    return distance <= capsule.radius;
}

/**
 * Test if a point is inside a box
 */
export function testPointInBox(point, box) {
    // Transform point to box's local space
    const localPoint = point.clone().sub(box.center);

    // Apply inverse rotation
    const quaternion = new THREE.Quaternion().setFromEuler(box.rotation);
    quaternion.invert();
    localPoint.applyQuaternion(quaternion);

    // Check if within box bounds
    const halfSize = box.size.clone().multiplyScalar(0.5);
    return Math.abs(localPoint.x) <= halfSize.x &&
           Math.abs(localPoint.y) <= halfSize.y &&
           Math.abs(localPoint.z) <= halfSize.z;
}

/**
 * Test if a point is inside a cylinder
 */
export function testPointInCylinder(point, cylinder) {
    // Transform point to cylinder's local space
    const localPoint = point.clone().sub(cylinder.center);

    // Apply inverse rotation
    const quaternion = new THREE.Quaternion().setFromEuler(cylinder.rotation);
    quaternion.invert();
    localPoint.applyQuaternion(quaternion);

    // Check if within cylinder (Y-axis aligned)
    const halfHeight = cylinder.height / 2;
    const radialDistance = Math.sqrt(localPoint.x * localPoint.x + localPoint.z * localPoint.z);

    return Math.abs(localPoint.y) <= halfHeight && radialDistance <= cylinder.radius;
}

/**
 * Test if a point is inside a cone
 */
export function testPointInCone(point, cone) {
    // Vector from apex to point
    const toPoint = new THREE.Vector3().subVectors(point, cone.apex);
    const distance = toPoint.length();

    if (distance === 0) {
        return true; // Point is at apex
    }

    // Check if within length
    const projectedDistance = toPoint.dot(cone.direction);
    if (projectedDistance < 0 || projectedDistance > cone.length) {
        return false;
    }

    // Check if within cone angle
    toPoint.normalize();
    const cosAngle = toPoint.dot(cone.direction);
    const angleToPoint = Math.acos(THREE.MathUtils.clamp(cosAngle, -1, 1));

    return angleToPoint <= cone.angle;
}

/**
 * Test if a point is near a line (within thickness)
 */
export function testPointNearLine(point, line) {
    // Find closest point on line segment
    const lineVec = new THREE.Vector3().subVectors(line.end, line.start);
    const lineLength = lineVec.length();

    if (lineLength === 0) {
        return point.distanceTo(line.start) <= line.thickness;
    }

    const toPoint = new THREE.Vector3().subVectors(point, line.start);
    const t = THREE.MathUtils.clamp(toPoint.dot(lineVec) / (lineLength * lineLength), 0, 1);

    const closestPoint = new THREE.Vector3()
        .copy(line.start)
        .add(lineVec.multiplyScalar(t));

    const distance = point.distanceTo(closestPoint);
    return distance <= line.thickness;
}

/**
 * Test if a point is inside an arc (circular sector)
 */
export function testPointInArc(point, arc) {
    // Vector from center to point (on XZ plane)
    const toPoint = new THREE.Vector3(
        point.x - arc.center.x,
        0,
        point.z - arc.center.z
    );

    const distance = toPoint.length();

    // Check if within radius
    if (distance > arc.radius) {
        return false;
    }

    if (distance === 0) {
        return true; // Point is at center
    }

    // Check if within arc angle
    toPoint.normalize();
    const arcDir2D = new THREE.Vector3(arc.direction.x, 0, arc.direction.z).normalize();

    if (arcDir2D.lengthSq() === 0) {
        return true; // No specific direction, full circle
    }

    const cosAngle = toPoint.dot(arcDir2D);
    const angleToPoint = Math.acos(THREE.MathUtils.clamp(cosAngle, -1, 1));

    return angleToPoint <= arc.angle;
}

/**
 * Main collision detection function
 * Tests if a point/entity intersects with a collision shape
 */
export function testCollision(shape, point) {
    switch (shape.type) {
        case ShapeType.SPHERE:
            return testPointInSphere(point, shape);

        case ShapeType.CAPSULE:
            return testPointInCapsule(point, shape);

        case ShapeType.BOX:
            return testPointInBox(point, shape);

        case ShapeType.CYLINDER:
            return testPointInCylinder(point, shape);

        case ShapeType.CONE:
            return testPointInCone(point, shape);

        case ShapeType.LINE:
            return testPointNearLine(point, shape);

        case ShapeType.ARC:
            return testPointInArc(point, shape);

        default:
            console.error(`Unknown shape type: ${shape.type}`);
            return false;
    }
}

/**
 * Find all entities that collide with a shape
 * @param {CollisionShape} shape - Collision shape to test
 * @param {Array} entities - Array of entities to test against
 * @param {Set} excludeSet - Optional set of entities to exclude
 * @returns {Array} Array of entities that collide with the shape
 */
export function findCollisions(shape, entities, excludeSet = new Set()) {
    const hits = [];

    for (const entity of entities) {
        // Skip excluded entities
        if (excludeSet.has(entity)) {
            continue;
        }

        // Skip inactive or destroyed entities
        if (!entity.isActive || entity.isDestroyed) {
            continue;
        }

        // Test collision
        if (testCollision(shape, entity.position)) {
            hits.push(entity);
        }
    }

    return hits;
}

/**
 * Find closest entity that collides with a shape
 * @param {CollisionShape} shape - Collision shape to test
 * @param {Array} entities - Array of entities to test against
 * @param {THREE.Vector3} fromPosition - Position to measure distance from
 * @param {Set} excludeSet - Optional set of entities to exclude
 * @returns {Object|null} Closest entity and distance, or null
 */
export function findClosestCollision(shape, entities, fromPosition, excludeSet = new Set()) {
    let closestEntity = null;
    let closestDistance = Infinity;

    for (const entity of entities) {
        // Skip excluded entities
        if (excludeSet.has(entity)) {
            continue;
        }

        // Skip inactive or destroyed entities
        if (!entity.isActive || entity.isDestroyed) {
            continue;
        }

        // Test collision
        if (testCollision(shape, entity.position)) {
            const distance = fromPosition.distanceTo(entity.position);
            if (distance < closestDistance) {
                closestDistance = distance;
                closestEntity = entity;
            }
        }
    }

    return closestEntity ? { entity: closestEntity, distance: closestDistance } : null;
}

/**
 * Perform a raycast to find first entity hit
 * @param {THREE.Vector3} origin - Ray origin
 * @param {THREE.Vector3} direction - Ray direction (normalized)
 * @param {number} maxDistance - Maximum ray distance
 * @param {Array} entities - Array of entities to test against
 * @param {Set} excludeSet - Optional set of entities to exclude
 * @returns {Object|null} First hit entity, distance, and hit point, or null
 */
export function raycast(origin, direction, maxDistance, entities, excludeSet = new Set()) {
    let closestHit = null;
    let closestDistance = maxDistance;

    for (const entity of entities) {
        // Skip excluded entities
        if (excludeSet.has(entity)) {
            continue;
        }

        // Skip inactive or destroyed entities
        if (!entity.isActive || entity.isDestroyed) {
            continue;
        }

        // Simple sphere raycast (assuming entity has collision radius)
        const entityRadius = entity.collisionRadius || 1;
        const toEntity = new THREE.Vector3().subVectors(entity.position, origin);
        const projectedDistance = toEntity.dot(direction);

        // Skip if behind ray origin
        if (projectedDistance < 0) {
            continue;
        }

        // Skip if beyond max distance
        if (projectedDistance > closestDistance) {
            continue;
        }

        // Check if ray passes close enough to entity
        const closestPoint = origin.clone().add(direction.clone().multiplyScalar(projectedDistance));
        const distance = closestPoint.distanceTo(entity.position);

        if (distance <= entityRadius) {
            // Hit! Calculate hit distance
            const hitDistance = Math.max(0, projectedDistance - entityRadius);

            if (hitDistance < closestDistance) {
                closestDistance = hitDistance;
                closestHit = {
                    entity: entity,
                    distance: hitDistance,
                    point: origin.clone().add(direction.clone().multiplyScalar(hitDistance))
                };
            }
        }
    }

    return closestHit;
}
