/**
 * TerrainManager - Manages the entire terrain system
 * Coordinates heightmap loading, mesh generation, and materials
 */

import * as THREE from 'three';
import { TerrainMesh } from './TerrainMesh.js';
import { HeightmapLoader } from './HeightmapLoader.js';
import { TerrainMaterial } from './TerrainMaterial.js';

export class TerrainManager {
    constructor(scene, options = {}) {
        this.scene = scene;

        // Terrain configuration
        this.config = {
            width: options.width || 5000,
            height: options.height || 5000,
            segments: options.segments || 256,      // Resolution of terrain mesh
            heightScale: options.heightScale || 100, // Max height
            ...options
        };

        // Components
        this.heightmapLoader = new HeightmapLoader();
        this.terrainMesh = null;
        this.terrainMaterial = null;

        // Heightmap data
        this.heightData = null;
        this.heightDataWidth = 0;
        this.heightDataHeight = 0;

        // Debug
        this.debugMode = options.debugMode || false;
    }

    /**
     * Initialize terrain with procedural heightmap
     */
    async initProcedural() {
        console.log('Initializing procedural terrain...');

        // Generate procedural heightmap
        this.heightData = this.heightmapLoader.generateProcedural(
            this.config.segments + 1,
            this.config.segments + 1,
            {
                octaves: 6,
                persistence: 0.5,
                lacunarity: 2.0,
                scale: 0.005,
                // Add features for fantasy landscape
                features: {
                    // Central valley (village area)
                    valley: { x: 0.1, z: 0.1, radius: 0.15, depth: 0.3 },
                    // Volcano in the corner
                    volcano: { x: 0.8, z: 0.3, radius: 0.15, height: 0.8, craterRadius: 0.05 },
                    // Mountain range
                    mountains: { x: 0.9, z: 0.9, radius: 0.2, height: 0.9 }
                }
            }
        );

        this.heightDataWidth = this.config.segments + 1;
        this.heightDataHeight = this.config.segments + 1;

        await this.buildTerrain();
    }

    /**
     * Initialize terrain from heightmap image
     */
    async initFromHeightmap(url) {
        console.log('Loading heightmap from:', url);

        try {
            const { data, width, height } = await this.heightmapLoader.loadFromImage(url);
            this.heightData = data;
            this.heightDataWidth = width;
            this.heightDataHeight = height;

            await this.buildTerrain();
        } catch (error) {
            console.warn('Failed to load heightmap, using procedural:', error);
            await this.initProcedural();
        }
    }

    /**
     * Build the terrain mesh and add to scene
     */
    async buildTerrain() {
        // Create material
        this.terrainMaterial = new TerrainMaterial({
            heightScale: this.config.heightScale,
            debugMode: this.debugMode
        });

        // Create mesh
        this.terrainMesh = new TerrainMesh({
            width: this.config.width,
            height: this.config.height,
            segments: this.config.segments,
            heightScale: this.config.heightScale,
            heightData: this.heightData,
            heightDataWidth: this.heightDataWidth,
            heightDataHeight: this.heightDataHeight,
            material: this.terrainMaterial.getMaterial()
        });

        // Add to scene
        const mesh = this.terrainMesh.getMesh();
        this.scene.add(mesh);

        console.log('Terrain built:', {
            width: this.config.width,
            height: this.config.height,
            segments: this.config.segments,
            vertices: (this.config.segments + 1) * (this.config.segments + 1)
        });

        return this;
    }

    /**
     * Get height at world position
     */
    getHeightAt(worldX, worldZ) {
        if (!this.heightData) return 0;

        // Convert world position to heightmap coordinates
        const halfWidth = this.config.width / 2;
        const halfHeight = this.config.height / 2;

        // Normalize to 0-1 range
        const normalizedX = (worldX + halfWidth) / this.config.width;
        const normalizedZ = (worldZ + halfHeight) / this.config.height;

        // Clamp to valid range
        const clampedX = Math.max(0, Math.min(1, normalizedX));
        const clampedZ = Math.max(0, Math.min(1, normalizedZ));

        // Convert to heightmap pixel coordinates
        const pixelX = clampedX * (this.heightDataWidth - 1);
        const pixelZ = clampedZ * (this.heightDataHeight - 1);

        // Bilinear interpolation for smooth height sampling
        const x0 = Math.floor(pixelX);
        const z0 = Math.floor(pixelZ);
        const x1 = Math.min(x0 + 1, this.heightDataWidth - 1);
        const z1 = Math.min(z0 + 1, this.heightDataHeight - 1);

        const tx = pixelX - x0;
        const tz = pixelZ - z0;

        const h00 = this.heightData[z0 * this.heightDataWidth + x0];
        const h10 = this.heightData[z0 * this.heightDataWidth + x1];
        const h01 = this.heightData[z1 * this.heightDataWidth + x0];
        const h11 = this.heightData[z1 * this.heightDataWidth + x1];

        // Bilinear interpolation
        const h0 = h00 * (1 - tx) + h10 * tx;
        const h1 = h01 * (1 - tx) + h11 * tx;
        const height = h0 * (1 - tz) + h1 * tz;

        return height * this.config.heightScale;
    }

    /**
     * Get terrain normal at world position
     */
    getNormalAt(worldX, worldZ) {
        const epsilon = 1; // Sample distance

        const hL = this.getHeightAt(worldX - epsilon, worldZ);
        const hR = this.getHeightAt(worldX + epsilon, worldZ);
        const hD = this.getHeightAt(worldX, worldZ - epsilon);
        const hU = this.getHeightAt(worldX, worldZ + epsilon);

        const normal = new THREE.Vector3(
            hL - hR,
            2 * epsilon,
            hD - hU
        );

        return normal.normalize();
    }

    /**
     * Get slope angle at world position (in radians)
     */
    getSlopeAt(worldX, worldZ) {
        const normal = this.getNormalAt(worldX, worldZ);
        return Math.acos(normal.y);
    }

    /**
     * Check if position is walkable (slope not too steep)
     */
    isWalkable(worldX, worldZ, maxSlopeAngle = Math.PI / 4) {
        const slope = this.getSlopeAt(worldX, worldZ);
        return slope < maxSlopeAngle;
    }

    /**
     * Raycast against terrain
     */
    raycast(raycaster) {
        if (!this.terrainMesh) return null;

        const intersects = raycaster.intersectObject(this.terrainMesh.getMesh());
        return intersects.length > 0 ? intersects[0] : null;
    }

    /**
     * Get world position from screen coordinates
     */
    screenToTerrain(screenX, screenY, camera, width, height) {
        const mouse = new THREE.Vector2(
            (screenX / width) * 2 - 1,
            -(screenY / height) * 2 + 1
        );

        const raycaster = new THREE.Raycaster();
        raycaster.setFromCamera(mouse, camera);

        return this.raycast(raycaster);
    }

    /**
     * Update terrain (for LOD, streaming, etc.)
     */
    update(playerPosition, deltaTime) {
        // Future: LOD updates based on player position
        // Future: Terrain streaming for large worlds
    }

    /**
     * Get terrain bounds
     */
    getBounds() {
        return {
            minX: -this.config.width / 2,
            maxX: this.config.width / 2,
            minZ: -this.config.height / 2,
            maxZ: this.config.height / 2,
            minY: 0,
            maxY: this.config.heightScale
        };
    }

    /**
     * Convert world X coordinate to heightmap coordinate
     */
    worldToHeightmapX(worldX) {
        const halfWidth = this.config.width / 2;
        const normalizedX = (worldX + halfWidth) / this.config.width;
        const clampedX = Math.max(0, Math.min(1, normalizedX));
        return clampedX * (this.heightDataWidth - 1);
    }

    /**
     * Convert world Z coordinate to heightmap coordinate
     */
    worldToHeightmapZ(worldZ) {
        const halfHeight = this.config.height / 2;
        const normalizedZ = (worldZ + halfHeight) / this.config.height;
        const clampedZ = Math.max(0, Math.min(1, normalizedZ));
        return clampedZ * (this.heightDataHeight - 1);
    }

    /**
     * Modify height at world position (for terrain editing)
     * @param {number} worldX - World X coordinate
     * @param {number} worldZ - World Z coordinate
     * @param {number} deltaHeight - Amount to add/subtract from height (in world units)
     * @param {number} radius - Brush radius in world units
     * @param {number} strength - Strength multiplier (0-1)
     * @param {string} falloff - Falloff type: 'linear', 'smooth', 'sharp'
     */
    modifyHeightAt(worldX, worldZ, deltaHeight, radius, strength = 1.0, falloff = 'smooth') {
        if (!this.heightData) return;

        const centerPixelX = this.worldToHeightmapX(worldX);
        const centerPixelZ = this.worldToHeightmapZ(worldZ);
        const radiusInPixels = (radius / this.config.width) * this.heightDataWidth;

        // Calculate bounds
        const minX = Math.max(0, Math.floor(centerPixelX - radiusInPixels));
        const maxX = Math.min(this.heightDataWidth - 1, Math.ceil(centerPixelX + radiusInPixels));
        const minZ = Math.max(0, Math.floor(centerPixelZ - radiusInPixels));
        const maxZ = Math.min(this.heightDataHeight - 1, Math.ceil(centerPixelZ + radiusInPixels));

        // Apply to all pixels in radius
        for (let z = minZ; z <= maxZ; z++) {
            for (let x = minX; x <= maxX; x++) {
                const dist = Math.sqrt(
                    Math.pow(x - centerPixelX, 2) + Math.pow(z - centerPixelZ, 2)
                );

                if (dist <= radiusInPixels) {
                    const falloffFactor = this.calculateFalloff(dist / radiusInPixels, falloff);
                    const idx = z * this.heightDataWidth + x;

                    // Modify height (deltaHeight is in world units, convert to normalized)
                    const normalizedDelta = (deltaHeight / this.config.heightScale) * strength * falloffFactor;
                    this.heightData[idx] += normalizedDelta;

                    // Clamp to valid range [0, 1]
                    this.heightData[idx] = Math.max(0, Math.min(1, this.heightData[idx]));
                }
            }
        }

        this.updateMesh();
    }

    /**
     * Smooth terrain at world position
     * @param {number} worldX - World X coordinate
     * @param {number} worldZ - World Z coordinate
     * @param {number} radius - Brush radius in world units
     * @param {number} strength - Strength multiplier (0-1)
     */
    smoothTerrainAt(worldX, worldZ, radius, strength = 0.5) {
        if (!this.heightData) return;

        const centerPixelX = this.worldToHeightmapX(worldX);
        const centerPixelZ = this.worldToHeightmapZ(worldZ);
        const radiusInPixels = (radius / this.config.width) * this.heightDataWidth;

        // Calculate bounds
        const minX = Math.max(0, Math.floor(centerPixelX - radiusInPixels));
        const maxX = Math.min(this.heightDataWidth - 1, Math.ceil(centerPixelX + radiusInPixels));
        const minZ = Math.max(0, Math.floor(centerPixelZ - radiusInPixels));
        const maxZ = Math.min(this.heightDataHeight - 1, Math.ceil(centerPixelZ + radiusInPixels));

        // Create a copy of affected area
        const tempData = new Float32Array(this.heightData);

        // Apply smoothing
        for (let z = minZ; z <= maxZ; z++) {
            for (let x = minX; x <= maxX; x++) {
                const dist = Math.sqrt(
                    Math.pow(x - centerPixelX, 2) + Math.pow(z - centerPixelZ, 2)
                );

                if (dist <= radiusInPixels) {
                    const idx = z * this.heightDataWidth + x;

                    // Calculate average of neighbors
                    let sum = 0;
                    let count = 0;

                    for (let oz = -1; oz <= 1; oz++) {
                        for (let ox = -1; ox <= 1; ox++) {
                            const nx = x + ox;
                            const nz = z + oz;

                            if (nx >= 0 && nx < this.heightDataWidth &&
                                nz >= 0 && nz < this.heightDataHeight) {
                                const nidx = nz * this.heightDataWidth + nx;
                                sum += tempData[nidx];
                                count++;
                            }
                        }
                    }

                    const average = sum / count;
                    const falloffFactor = this.calculateFalloff(dist / radiusInPixels, 'smooth');

                    // Lerp between current and average
                    this.heightData[idx] = THREE.MathUtils.lerp(
                        tempData[idx],
                        average,
                        strength * falloffFactor
                    );
                }
            }
        }

        this.updateMesh();
    }

    /**
     * Flatten terrain to average height
     * @param {number} worldX - World X coordinate
     * @param {number} worldZ - World Z coordinate
     * @param {number} radius - Brush radius in world units
     * @param {number} strength - Strength multiplier (0-1)
     */
    flattenTerrainAt(worldX, worldZ, radius, strength = 1.0) {
        if (!this.heightData) return;

        const centerPixelX = this.worldToHeightmapX(worldX);
        const centerPixelZ = this.worldToHeightmapZ(worldZ);
        const radiusInPixels = (radius / this.config.width) * this.heightDataWidth;

        // Calculate bounds
        const minX = Math.max(0, Math.floor(centerPixelX - radiusInPixels));
        const maxX = Math.min(this.heightDataWidth - 1, Math.ceil(centerPixelX + radiusInPixels));
        const minZ = Math.max(0, Math.floor(centerPixelZ - radiusInPixels));
        const maxZ = Math.min(this.heightDataHeight - 1, Math.ceil(centerPixelZ + radiusInPixels));

        // Calculate average height in radius
        let sum = 0;
        let count = 0;

        for (let z = minZ; z <= maxZ; z++) {
            for (let x = minX; x <= maxX; x++) {
                const dist = Math.sqrt(
                    Math.pow(x - centerPixelX, 2) + Math.pow(z - centerPixelZ, 2)
                );

                if (dist <= radiusInPixels) {
                    const idx = z * this.heightDataWidth + x;
                    sum += this.heightData[idx];
                    count++;
                }
            }
        }

        const averageHeight = sum / count;

        // Apply flattening
        for (let z = minZ; z <= maxZ; z++) {
            for (let x = minX; x <= maxX; x++) {
                const dist = Math.sqrt(
                    Math.pow(x - centerPixelX, 2) + Math.pow(z - centerPixelZ, 2)
                );

                if (dist <= radiusInPixels) {
                    const falloffFactor = this.calculateFalloff(dist / radiusInPixels, 'smooth');
                    const idx = z * this.heightDataWidth + x;

                    // Lerp towards average height
                    this.heightData[idx] = THREE.MathUtils.lerp(
                        this.heightData[idx],
                        averageHeight,
                        strength * falloffFactor
                    );
                }
            }
        }

        this.updateMesh();
    }

    /**
     * Calculate falloff based on distance
     * @param {number} normalizedDist - Distance from center (0-1)
     * @param {string} falloffType - 'linear', 'smooth', or 'sharp'
     * @returns {number} Falloff factor (0-1)
     */
    calculateFalloff(normalizedDist, falloffType) {
        switch (falloffType) {
            case 'linear':
                return 1 - normalizedDist;
            case 'smooth':
                // Cosine falloff for smooth transition
                return Math.cos(normalizedDist * Math.PI / 2);
            case 'sharp':
                // Quadratic falloff for sharper edges
                return Math.pow(1 - normalizedDist, 2);
            default:
                return 1 - normalizedDist;
        }
    }

    /**
     * Update mesh after height changes
     */
    updateMesh() {
        if (!this.terrainMesh) return;

        // Reapply heightmap to vertices
        this.terrainMesh.applyHeightmap();

        // Recalculate normals for proper lighting
        this.terrainMesh.geometry.computeVertexNormals();

        // Mark geometry for update
        this.terrainMesh.geometry.getAttribute('position').needsUpdate = true;
        this.terrainMesh.geometry.getAttribute('normal').needsUpdate = true;

        // Update vertex colors based on new heights
        this.terrainMesh.applyVertexColors();
    }

    /**
     * Cleanup
     */
    dispose() {
        if (this.terrainMesh) {
            this.scene.remove(this.terrainMesh.getMesh());
            this.terrainMesh.dispose();
        }
        if (this.terrainMaterial) {
            this.terrainMaterial.dispose();
        }
    }
}
