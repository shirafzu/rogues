/**
 * MapLoader - Loads and manages fixed map data
 */

import * as THREE from 'three';
import { LandmarkFactory } from './LandmarkFactory.js';
import { PathRenderer } from './PathRenderer.js';

export class MapLoader {
    constructor(scene, terrainManager, options = {}) {
        this.scene = scene;
        this.terrainManager = terrainManager;

        // Map data
        this.mapData = null;
        this.landmarks = new Map();
        this.paths = [];
        this.extractions = [];
        this.spawnPoints = [];

        // Sub-systems
        this.landmarkFactory = new LandmarkFactory(scene, terrainManager);
        this.pathRenderer = new PathRenderer(scene, terrainManager);

        // Options
        this.options = options;
    }

    /**
     * Load map from JSON file
     */
    async loadFromFile(url) {
        try {
            const response = await fetch(url);
            if (!response.ok) {
                throw new Error(`Failed to load map: ${response.status}`);
            }
            const data = await response.json();
            return this.loadFromData(data);
        } catch (error) {
            console.error('Error loading map:', error);
            // Load default map if file fails
            return this.loadDefaultMap();
        }
    }

    /**
     * Load map from data object
     */
    async loadFromData(data) {
        console.log('Loading map:', data.meta?.name || 'Unknown');

        this.mapData = data;

        // Clear existing content
        this.clear();

        // Create landmarks
        if (data.landmarks) {
            for (const landmarkData of data.landmarks) {
                await this.createLandmark(landmarkData);
            }
        }

        // Create paths between landmarks
        if (data.paths) {
            for (const pathData of data.paths) {
                this.createPath(pathData);
            }
        }

        // Setup extraction points
        if (data.extractions) {
            this.setupExtractions(data.extractions);
        }

        // Setup spawn points
        if (data.spawnPoints) {
            this.spawnPoints = data.spawnPoints;
        }

        // Create rivers
        if (data.rivers) {
            for (const riverData of data.rivers) {
                this.createRiver(riverData);
            }
        }

        // Create water bodies
        if (data.waterBodies) {
            for (const waterBodyData of data.waterBodies) {
                this.createWaterBody(waterBodyData);
            }
        }

        console.log('Map loaded:', {
            landmarks: this.landmarks.size,
            paths: this.paths.length,
            extractions: this.extractions.length,
            rivers: data.rivers?.length || 0,
            waterBodies: data.waterBodies?.length || 0
        });

        return this;
    }

    /**
     * Load default procedural map
     */
    loadDefaultMap() {
        const defaultMap = {
            meta: {
                id: 'fantasy_realm',
                name: '幻想の地',
                size: { width: 5000, height: 5000 }
            },
            landmarks: [
                {
                    id: 'starting_village',
                    type: 'village',
                    position: { x: -2000, y: 0, z: -2000 },
                    radius: 300,
                    name: '始まりの村',
                    buildings: ['inn', 'shop', 'houses'],
                    spawnPoint: true
                },
                {
                    id: 'ember_volcano',
                    type: 'volcano',
                    position: { x: 1500, y: 0, z: 500 },
                    radius: 400,
                    name: '炎の火山',
                    danger: 'high',
                    element: 'fire'
                },
                {
                    id: 'forgotten_ruins',
                    type: 'ruins',
                    position: { x: -500, y: 0, z: 1500 },
                    radius: 350,
                    name: '忘れられた廃墟',
                    lootTier: 'medium'
                },
                {
                    id: 'ancient_temple',
                    type: 'boss_area',
                    position: { x: 2000, y: 0, z: 2000 },
                    radius: 300,
                    name: '古代神殿',
                    boss: 'ancient_guardian',
                    extraction: true
                }
            ],
            paths: [
                {
                    from: 'starting_village',
                    to: 'forgotten_ruins',
                    type: 'road',
                    width: 15
                },
                {
                    from: 'forgotten_ruins',
                    to: 'ember_volcano',
                    type: 'trail',
                    width: 8
                },
                {
                    from: 'ember_volcano',
                    to: 'ancient_temple',
                    type: 'trail',
                    width: 8
                },
                {
                    from: 'starting_village',
                    to: 'ancient_temple',
                    type: 'road',
                    width: 12
                }
            ],
            extractions: [
                {
                    id: 'village_exit',
                    name: '村の出口',
                    position: { x: -2300, y: 0, z: -2300 },
                    radius: 50
                },
                {
                    id: 'temple_portal',
                    name: '神殿のポータル',
                    position: { x: 2200, y: 0, z: 2200 },
                    radius: 40,
                    requires: 'boss_defeated'
                }
            ],
            spawnPoints: [
                {
                    id: 'spawn_village',
                    type: 'player',
                    position: { x: -2000, y: 0, z: -2000 }
                }
            ]
        };

        return this.loadFromData(defaultMap);
    }

    /**
     * Create a landmark
     */
    async createLandmark(data) {
        // Get terrain height at position
        const height = this.terrainManager.getHeightAt(data.position.x, data.position.z);
        data.position.y = height;

        const landmark = await this.landmarkFactory.create(data);

        if (landmark) {
            // Store landmark ID in the group's userData for editor selection
            if (landmark.group) {
                landmark.group.userData.landmarkId = data.id;
                landmark.group.userData.landmarkData = data;
                landmark.group.name = data.name || data.id;
            }

            this.landmarks.set(data.id, {
                data: data,
                object: landmark
            });
        }

        return landmark;
    }

    /**
     * Create a path between landmarks
     */
    createPath(data) {
        const fromLandmark = this.landmarks.get(data.from);
        const toLandmark = this.landmarks.get(data.to);

        if (!fromLandmark || !toLandmark) {
            console.warn(`Path endpoints not found: ${data.from} -> ${data.to}`);
            return null;
        }

        const path = this.pathRenderer.createPath(
            fromLandmark.data.position,
            toLandmark.data.position,
            {
                type: data.type,
                width: data.width || 10
            }
        );

        this.paths.push({
            data: data,
            object: path
        });

        return path;
    }

    /**
     * Create a river from data
     */
    createRiver(data) {
        if (!data.controlPoints || data.controlPoints.length < 2) {
            console.warn('River requires at least 2 control points');
            return null;
        }

        // Create 3D points for the curve
        const points3D = data.controlPoints.map(cp => {
            const y = cp.height === 'auto'
                ? this.terrainManager.getHeightAt(cp.x, cp.z)
                : cp.height;
            return new THREE.Vector3(cp.x, y, cp.z);
        });

        // Create CatmullRom curve
        const curve = new THREE.CatmullRomCurve3(points3D);

        // Generate river mesh
        const geometry = this.createRiverGeometry(curve, data.controlPoints);

        // Parse color
        const color = parseInt(data.waterMaterial?.color?.replace('#', ''), 16) || 0x4a90e2;

        const material = new THREE.MeshBasicMaterial({
            color: color,
            transparent: true,
            opacity: data.waterMaterial?.opacity || 0.7,
            side: THREE.DoubleSide,
            depthWrite: false
        });

        const riverMesh = new THREE.Mesh(geometry, material);
        riverMesh.renderOrder = 997;
        riverMesh.userData.type = 'river';
        riverMesh.userData.id = data.id;

        this.scene.add(riverMesh);

        console.log(`River created: ${data.name}`);
        return riverMesh;
    }

    /**
     * Create river geometry from curve and control points
     */
    createRiverGeometry(curve, controlPoints) {
        const segments = 100;
        const geometry = new THREE.BufferGeometry();

        const positions = [];
        const indices = [];
        const uvs = [];

        for (let i = 0; i <= segments; i++) {
            const t = i / segments;
            const point = curve.getPoint(t);
            const tangent = curve.getTangent(t);

            // Calculate perpendicular vector for width
            const perpendicular = new THREE.Vector3(-tangent.z, 0, tangent.x).normalize();

            // Interpolate width
            const cpIndex = Math.min(Math.floor(t * (controlPoints.length - 1)), controlPoints.length - 2);
            const cpT = (t * (controlPoints.length - 1)) - cpIndex;
            const width1 = controlPoints[cpIndex].width;
            const width2 = controlPoints[cpIndex + 1].width;
            const width = width1 + (width2 - width1) * cpT;

            const halfWidth = width / 2;
            const leftPoint = point.clone().add(perpendicular.clone().multiplyScalar(halfWidth));
            const rightPoint = point.clone().add(perpendicular.clone().multiplyScalar(-halfWidth));

            // Slightly above terrain
            leftPoint.y += 0.2;
            rightPoint.y += 0.2;

            positions.push(leftPoint.x, leftPoint.y, leftPoint.z);
            positions.push(rightPoint.x, rightPoint.y, rightPoint.z);

            uvs.push(0, t);
            uvs.push(1, t);

            if (i < segments) {
                const baseIndex = i * 2;
                indices.push(baseIndex, baseIndex + 1, baseIndex + 2);
                indices.push(baseIndex + 1, baseIndex + 3, baseIndex + 2);
            }
        }

        geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
        geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
        geometry.setIndex(indices);
        geometry.computeVertexNormals();

        return geometry;
    }

    /**
     * Create a water body (lake/pond/sea) from data
     */
    createWaterBody(data) {
        if (data.type === 'circular' && data.center && data.radius) {
            return this.createCircularWaterBody(data);
        } else if (data.type === 'polygon' && data.points) {
            // Polygon water bodies can be implemented later
            console.warn('Polygon water bodies not yet implemented');
            return null;
        }

        console.warn('Invalid water body data:', data);
        return null;
    }

    /**
     * Create a circular water body
     */
    createCircularWaterBody(data) {
        const { x, z } = data.center;
        const waterHeight = data.waterHeight || this.terrainManager.getHeightAt(x, z);

        // Create circular water mesh
        const geometry = new THREE.CircleGeometry(data.radius, 64);

        // Parse color
        const color = parseInt(data.waterMaterial?.color?.replace('#', ''), 16) || 0x2e7d9a;

        const material = new THREE.MeshBasicMaterial({
            color: color,
            transparent: true,
            opacity: data.waterMaterial?.opacity || 0.8,
            side: THREE.DoubleSide,
            depthWrite: false
        });

        const waterMesh = new THREE.Mesh(geometry, material);
        waterMesh.rotation.x = -Math.PI / 2;
        waterMesh.position.set(x, waterHeight, z);
        waterMesh.renderOrder = 996;
        waterMesh.userData.type = 'waterBody';
        waterMesh.userData.id = data.id;

        this.scene.add(waterMesh);

        console.log(`Water body created: ${data.name}`);
        return waterMesh;
    }

    /**
     * Setup extraction points
     */
    setupExtractions(extractionsData) {
        for (const extractionData of extractionsData) {
            // Get terrain height
            const height = this.terrainManager.getHeightAt(
                extractionData.position.x,
                extractionData.position.z
            );

            // Create visual marker
            const marker = this.createExtractionMarker(extractionData, height);

            this.extractions.push({
                data: extractionData,
                object: marker,
                active: !extractionData.requires // Active if no requirements
            });
        }
    }

    /**
     * Create visual marker for extraction point
     */
    createExtractionMarker(data, height) {
        const group = new THREE.Group();

        // Glowing ring on ground
        const ringGeometry = new THREE.RingGeometry(data.radius - 2, data.radius, 32);
        const ringMaterial = new THREE.MeshBasicMaterial({
            color: 0x00ff00,
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0.5
        });
        const ring = new THREE.Mesh(ringGeometry, ringMaterial);
        ring.rotation.x = -Math.PI / 2;
        ring.position.y = height + 0.5;
        group.add(ring);

        // Vertical beam
        const beamGeometry = new THREE.CylinderGeometry(0.5, 2, 30, 8, 1, true);
        const beamMaterial = new THREE.MeshBasicMaterial({
            color: 0x00ff00,
            transparent: true,
            opacity: 0.2,
            side: THREE.DoubleSide
        });
        const beam = new THREE.Mesh(beamGeometry, beamMaterial);
        beam.position.y = height + 15;
        group.add(beam);

        group.position.set(data.position.x, 0, data.position.z);
        group.userData = { type: 'extraction', id: data.id };

        this.scene.add(group);

        return group;
    }

    /**
     * Get landmark by ID
     */
    getLandmark(id) {
        return this.landmarks.get(id);
    }

    /**
     * Get all landmarks of a specific type
     */
    getLandmarksByType(type) {
        const results = [];
        for (const [id, landmark] of this.landmarks) {
            if (landmark.data.type === type) {
                results.push(landmark);
            }
        }
        return results;
    }

    /**
     * Get spawn point for player
     */
    getPlayerSpawnPoint() {
        // First, check spawn points
        const playerSpawn = this.spawnPoints.find(sp => sp.type === 'player');
        if (playerSpawn) {
            return playerSpawn.position;
        }

        // Fallback: find landmark with spawnPoint flag
        for (const [id, landmark] of this.landmarks) {
            if (landmark.data.spawnPoint) {
                return landmark.data.position;
            }
        }

        // Default: origin
        return { x: 0, y: 0, z: 0 };
    }

    /**
     * Check if player is in extraction zone
     */
    checkExtraction(playerPosition) {
        for (const extraction of this.extractions) {
            if (!extraction.active) continue;

            const dx = playerPosition.x - extraction.data.position.x;
            const dz = playerPosition.z - extraction.data.position.z;
            const distance = Math.sqrt(dx * dx + dz * dz);

            if (distance <= extraction.data.radius) {
                return extraction;
            }
        }
        return null;
    }

    /**
     * Activate extraction point (e.g., after boss defeat)
     */
    activateExtraction(id) {
        const extraction = this.extractions.find(e => e.data.id === id);
        if (extraction) {
            extraction.active = true;
            // Update visual
            if (extraction.object) {
                extraction.object.visible = true;
            }
        }
    }

    /**
     * Get nearest landmark to position
     */
    getNearestLandmark(position) {
        let nearest = null;
        let nearestDistance = Infinity;

        for (const [id, landmark] of this.landmarks) {
            const dx = position.x - landmark.data.position.x;
            const dz = position.z - landmark.data.position.z;
            const distance = Math.sqrt(dx * dx + dz * dz);

            if (distance < nearestDistance) {
                nearestDistance = distance;
                nearest = landmark;
            }
        }

        return { landmark: nearest, distance: nearestDistance };
    }

    /**
     * Update (for animated elements)
     */
    update(deltaTime) {
        // Update landmark animations
        for (const [id, landmark] of this.landmarks) {
            if (landmark.object && landmark.object.update) {
                landmark.object.update(deltaTime);
            }
        }

        // Animate extraction beams
        const time = performance.now() * 0.001;
        for (const extraction of this.extractions) {
            if (extraction.object && extraction.active) {
                // Pulse effect
                const scale = 1 + Math.sin(time * 2) * 0.1;
                extraction.object.scale.set(scale, 1, scale);
            }
        }
    }

    /**
     * Clear all map content
     */
    clear() {
        // Remove landmarks
        for (const [id, landmark] of this.landmarks) {
            if (landmark.object) {
                this.scene.remove(landmark.object);
            }
        }
        this.landmarks.clear();

        // Remove paths
        for (const path of this.paths) {
            if (path.object) {
                this.scene.remove(path.object);
            }
        }
        this.paths = [];

        // Remove extractions
        for (const extraction of this.extractions) {
            if (extraction.object) {
                this.scene.remove(extraction.object);
            }
        }
        this.extractions = [];
    }

    /**
     * Dispose
     */
    dispose() {
        this.clear();
    }
}
