/**
 * PathRenderer - Renders paths/roads between landmarks
 */

import * as THREE from 'three';

export class PathRenderer {
    constructor(scene, terrainManager) {
        this.scene = scene;
        this.terrainManager = terrainManager;

        // Path materials
        this.materials = {
            road: new THREE.MeshStandardMaterial({
                color: 0x8B7355,
                roughness: 0.9
            }),
            trail: new THREE.MeshStandardMaterial({
                color: 0x6B5344,
                roughness: 1.0
            }),
            bridge: new THREE.MeshStandardMaterial({
                color: 0x8B4513,
                roughness: 0.7
            })
        };
    }

    /**
     * Create path between two points
     */
    createPath(from, to, options = {}) {
        const {
            type = 'road',
            width = 10,
            segments = 20
        } = options;

        const group = new THREE.Group();

        // Generate path points with terrain following
        const points = this.generatePathPoints(from, to, segments);

        // Create path mesh
        const pathMesh = this.createPathMesh(points, width, type);
        group.add(pathMesh);

        // Add decorations based on path type
        if (type === 'road') {
            this.addRoadDecorations(group, points);
        }

        this.scene.add(group);

        return group;
    }

    /**
     * Generate points along path, following terrain
     */
    generatePathPoints(from, to, segments) {
        const points = [];

        for (let i = 0; i <= segments; i++) {
            const t = i / segments;

            // Linear interpolation
            const x = from.x + (to.x - from.x) * t;
            const z = from.z + (to.z - from.z) * t;

            // Add slight curve for more natural look
            const perpX = -(to.z - from.z);
            const perpZ = to.x - from.x;
            const perpLength = Math.sqrt(perpX * perpX + perpZ * perpZ);
            const curveAmount = Math.sin(t * Math.PI) * 50; // Max 50 units curve

            const curvedX = x + (perpX / perpLength) * curveAmount * (Math.random() - 0.5);
            const curvedZ = z + (perpZ / perpLength) * curveAmount * (Math.random() - 0.5);

            // Get terrain height
            const y = this.terrainManager.getHeightAt(curvedX, curvedZ) + 0.3;

            points.push(new THREE.Vector3(curvedX, y, curvedZ));
        }

        return points;
    }

    /**
     * Create mesh for path
     */
    createPathMesh(points, width, type) {
        // Create path using extrusion along spline
        const curve = new THREE.CatmullRomCurve3(points);

        // Generate path geometry
        const geometry = this.createRibbonGeometry(curve, width, points.length * 2);

        const material = this.materials[type] || this.materials.road;
        const mesh = new THREE.Mesh(geometry, material);
        mesh.receiveShadow = true;

        return mesh;
    }

    /**
     * Create ribbon-like geometry following a curve
     */
    createRibbonGeometry(curve, width, segments) {
        const geometry = new THREE.BufferGeometry();

        const positions = [];
        const normals = [];
        const uvs = [];
        const indices = [];

        const halfWidth = width / 2;

        for (let i = 0; i <= segments; i++) {
            const t = i / segments;
            const point = curve.getPoint(t);
            const tangent = curve.getTangent(t);

            // Calculate perpendicular direction (on XZ plane)
            const perpendicular = new THREE.Vector3(-tangent.z, 0, tangent.x).normalize();

            // Left and right points
            const left = point.clone().add(perpendicular.clone().multiplyScalar(halfWidth));
            const right = point.clone().add(perpendicular.clone().multiplyScalar(-halfWidth));

            // Adjust height to terrain
            left.y = this.terrainManager.getHeightAt(left.x, left.z) + 0.2;
            right.y = this.terrainManager.getHeightAt(right.x, right.z) + 0.2;

            // Add vertices
            positions.push(left.x, left.y, left.z);
            positions.push(right.x, right.y, right.z);

            // Normals (up)
            normals.push(0, 1, 0);
            normals.push(0, 1, 0);

            // UVs
            uvs.push(0, t);
            uvs.push(1, t);

            // Indices for triangles
            if (i < segments) {
                const base = i * 2;
                indices.push(base, base + 1, base + 2);
                indices.push(base + 1, base + 3, base + 2);
            }
        }

        geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
        geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
        geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
        geometry.setIndex(indices);

        geometry.computeVertexNormals();

        return geometry;
    }

    /**
     * Add decorations along road
     */
    addRoadDecorations(group, points) {
        // Add occasional posts/markers along the road
        const postMaterial = new THREE.MeshStandardMaterial({ color: 0x4a3728 });

        for (let i = 0; i < points.length; i += 5) {
            if (Math.random() > 0.5) continue;

            const point = points[i];

            // Simple post
            const postGeometry = new THREE.CylinderGeometry(0.2, 0.3, 2, 6);
            const post = new THREE.Mesh(postGeometry, postMaterial);
            post.position.copy(point);
            post.position.y += 1;

            // Offset from center
            const offset = (Math.random() > 0.5 ? 1 : -1) * 8;
            const tangent = i < points.length - 1 ?
                points[i + 1].clone().sub(point).normalize() :
                point.clone().sub(points[i - 1]).normalize();
            const perpendicular = new THREE.Vector3(-tangent.z, 0, tangent.x);

            post.position.add(perpendicular.multiplyScalar(offset));
            post.position.y = this.terrainManager.getHeightAt(post.position.x, post.position.z) + 1;

            post.castShadow = true;
            group.add(post);
        }
    }

    /**
     * Dispose
     */
    dispose() {
        for (const material of Object.values(this.materials)) {
            material.dispose();
        }
    }
}
