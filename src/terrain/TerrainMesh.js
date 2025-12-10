/**
 * TerrainMesh - Creates and manages the 3D terrain mesh
 */

import * as THREE from 'three';

export class TerrainMesh {
    constructor(options = {}) {
        this.width = options.width || 1000;
        this.height = options.height || 1000;
        this.segments = options.segments || 128;
        this.heightScale = options.heightScale || 100;

        // Height data
        this.heightData = options.heightData;
        this.heightDataWidth = options.heightDataWidth || this.segments + 1;
        this.heightDataHeight = options.heightDataHeight || this.segments + 1;

        // Material
        this.material = options.material;

        // Mesh
        this.mesh = null;
        this.geometry = null;

        this.build();
    }

    build() {
        // Create plane geometry
        this.geometry = new THREE.PlaneGeometry(
            this.width,
            this.height,
            this.segments,
            this.segments
        );

        // Rotate to be horizontal (XZ plane)
        this.geometry.rotateX(-Math.PI / 2);

        // Apply heightmap to vertices
        this.applyHeightmap();

        // Compute normals for proper lighting
        this.geometry.computeVertexNormals();

        // Add vertex colors based on height
        this.applyVertexColors();

        // Create mesh
        this.mesh = new THREE.Mesh(this.geometry, this.material);
        this.mesh.receiveShadow = true;
        this.mesh.castShadow = false; // Terrain typically doesn't cast shadows on itself

        // Set name for debugging
        this.mesh.name = 'Terrain';
    }

    applyHeightmap() {
        const positions = this.geometry.getAttribute('position');
        const vertexCount = positions.count;

        // Vertices are in a grid pattern
        const gridSize = this.segments + 1;

        for (let i = 0; i < vertexCount; i++) {
            // Get grid position
            const gridX = i % gridSize;
            const gridZ = Math.floor(i / gridSize);

            // Sample height from heightmap
            let height = 0;

            if (this.heightData) {
                // Map grid position to heightmap position
                const hmX = Math.floor((gridX / (gridSize - 1)) * (this.heightDataWidth - 1));
                const hmZ = Math.floor((gridZ / (gridSize - 1)) * (this.heightDataHeight - 1));

                const hmIndex = hmZ * this.heightDataWidth + hmX;
                height = this.heightData[hmIndex] || 0;
            }

            // Apply height (Y is up after rotation)
            positions.setY(i, height * this.heightScale);
        }

        positions.needsUpdate = true;
    }

    applyVertexColors() {
        const positions = this.geometry.getAttribute('position');
        const vertexCount = positions.count;

        // Create color attribute
        const colors = new Float32Array(vertexCount * 3);

        for (let i = 0; i < vertexCount; i++) {
            const y = positions.getY(i);
            const normalizedHeight = y / this.heightScale;

            // Color based on height
            let color;

            if (normalizedHeight < 0.1) {
                // Water/beach level - sandy
                color = new THREE.Color(0xc2b280);
            } else if (normalizedHeight < 0.3) {
                // Grass/plains
                color = new THREE.Color(0x3d8c40);
            } else if (normalizedHeight < 0.5) {
                // Forest/hills
                color = new THREE.Color(0x2d6a30);
            } else if (normalizedHeight < 0.7) {
                // Mountain rock
                color = new THREE.Color(0x6b6b6b);
            } else if (normalizedHeight < 0.85) {
                // High mountain
                color = new THREE.Color(0x8b8b8b);
            } else {
                // Snow caps
                color = new THREE.Color(0xffffff);
            }

            // Add some variation based on position
            const x = positions.getX(i);
            const z = positions.getZ(i);
            const variation = (Math.sin(x * 0.1) * Math.cos(z * 0.1) + 1) * 0.05;

            color.r = Math.min(1, color.r + variation);
            color.g = Math.min(1, color.g + variation);
            color.b = Math.min(1, color.b + variation);

            colors[i * 3] = color.r;
            colors[i * 3 + 1] = color.g;
            colors[i * 3 + 2] = color.b;
        }

        this.geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    }

    getMesh() {
        return this.mesh;
    }

    getGeometry() {
        return this.geometry;
    }

    /**
     * Get height at local mesh position
     */
    getHeightAtLocal(localX, localZ) {
        // Convert local position to grid coordinates
        const halfWidth = this.width / 2;
        const halfHeight = this.height / 2;

        const normalizedX = (localX + halfWidth) / this.width;
        const normalizedZ = (localZ + halfHeight) / this.height;

        // Sample from heightmap
        const hmX = normalizedX * (this.heightDataWidth - 1);
        const hmZ = normalizedZ * (this.heightDataHeight - 1);

        // Bilinear interpolation
        const x0 = Math.floor(hmX);
        const z0 = Math.floor(hmZ);
        const x1 = Math.min(x0 + 1, this.heightDataWidth - 1);
        const z1 = Math.min(z0 + 1, this.heightDataHeight - 1);

        const tx = hmX - x0;
        const tz = hmZ - z0;

        const h00 = this.heightData[z0 * this.heightDataWidth + x0] || 0;
        const h10 = this.heightData[z0 * this.heightDataWidth + x1] || 0;
        const h01 = this.heightData[z1 * this.heightDataWidth + x0] || 0;
        const h11 = this.heightData[z1 * this.heightDataWidth + x1] || 0;

        const h0 = h00 * (1 - tx) + h10 * tx;
        const h1 = h01 * (1 - tx) + h11 * tx;

        return (h0 * (1 - tz) + h1 * tz) * this.heightScale;
    }

    dispose() {
        if (this.geometry) {
            this.geometry.dispose();
        }
    }
}
