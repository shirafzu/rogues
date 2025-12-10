/**
 * WaterBodyTool - Tool for creating lakes, ponds, and seas
 */

import * as THREE from 'three';
import { BaseTool } from './BaseTool.js';

export class WaterBodyTool extends BaseTool {
    constructor(editor) {
        super(editor);
        this.name = 'Water Body Tool';

        // Water body settings
        this.radius = 50;
        this.depth = 10; // How much to carve terrain
        this.waterColor = 0x2e7d9a;
        this.waterOpacity = 0.8;

        // Preview
        this.previewIndicator = null;
        this.isPreviewing = false;
        this.previewPosition = new THREE.Vector3();
    }

    onActivate() {
        super.onActivate();
        this.editor.canvas.style.cursor = 'crosshair';
        this.createPreviewIndicator();
        console.log('Water Body Tool activated - Click to place lake/pond');
    }

    onDeactivate() {
        super.onDeactivate();
        this.editor.canvas.style.cursor = 'default';
        this.removePreviewIndicator();
    }

    createPreviewIndicator() {
        // Create ring to show placement area
        const geometry = new THREE.RingGeometry(this.radius - 2, this.radius, 64);
        const material = new THREE.MeshBasicMaterial({
            color: this.waterColor,
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0.5,
            depthTest: false
        });

        this.previewIndicator = new THREE.Mesh(geometry, material);
        this.previewIndicator.rotation.x = -Math.PI / 2;
        this.previewIndicator.visible = false;
        this.previewIndicator.renderOrder = 999;

        this.getScene().add(this.previewIndicator);
    }

    removePreviewIndicator() {
        if (this.previewIndicator) {
            this.getScene().remove(this.previewIndicator);
            this.previewIndicator.geometry.dispose();
            this.previewIndicator.material.dispose();
            this.previewIndicator = null;
        }
    }

    onMouseMove(event, intersect) {
        if (intersect && this.previewIndicator) {
            this.previewPosition.copy(intersect.point);
            this.updatePreviewPosition();
            this.previewIndicator.visible = true;
            this.isPreviewing = true;
        } else if (this.previewIndicator) {
            this.previewIndicator.visible = false;
            this.isPreviewing = false;
        }
    }

    onMouseDown(event, intersect) {
        // Left click to place water body
        if (event.button === 0 && intersect) {
            this.placeWaterBody(intersect.point);
            event.preventDefault();
            event.stopPropagation();
        }
    }

    onKeyDown(event) {
        // [ and ] - Adjust radius
        if (event.key === '[') {
            this.setRadius(Math.max(10, this.radius - 10));
            event.preventDefault();
        } else if (event.key === ']') {
            this.setRadius(Math.min(200, this.radius + 10));
            event.preventDefault();
        }

        // - and + - Adjust depth
        if (event.key === '-' || event.key === '_') {
            this.setDepth(Math.max(1, this.depth - 1));
            event.preventDefault();
        } else if (event.key === '+' || event.key === '=') {
            this.setDepth(Math.min(30, this.depth + 1));
            event.preventDefault();
        }
    }

    setRadius(radius) {
        this.radius = radius;

        // Update preview indicator
        if (this.previewIndicator) {
            this.removePreviewIndicator();
            this.createPreviewIndicator();
            if (this.isPreviewing) {
                this.updatePreviewPosition();
                this.previewIndicator.visible = true;
            }
        }

        this.showNotification(`Radius: ${radius}`, 'info');
    }

    setDepth(depth) {
        this.depth = depth;
        this.showNotification(`Depth: ${depth}`, 'info');
    }

    updatePreviewPosition() {
        if (!this.previewIndicator) return;

        const terrainHeight = this.getTerrainManager().getHeightAt(
            this.previewPosition.x,
            this.previewPosition.z
        );

        this.previewIndicator.position.set(
            this.previewPosition.x,
            terrainHeight + 0.5,
            this.previewPosition.z
        );
    }

    placeWaterBody(position) {
        // Carve basin in terrain
        this.carveBasin(position.x, position.z);

        // Create water surface mesh
        this.createWaterSurface(position.x, position.z);

        // Save to map data
        this.saveWaterBodyToMap(position.x, position.z);

        this.showNotification('Water body created!', 'success');
    }

    carveBasin(x, z) {
        const terrainManager = this.getTerrainManager();

        // Get the center height before carving
        const centerHeight = terrainManager.getHeightAt(x, z);

        // Create circular depression with smooth falloff
        const steps = 20;
        const stepSize = this.radius / steps;

        for (let r = 0; r <= this.radius * 1.5; r += stepSize) {
            const normalizedDist = r / (this.radius * 1.5);

            // Parabolic depth profile (deeper in center, shallower at edges)
            let depthAtRadius;
            if (normalizedDist <= 1.0) {
                depthAtRadius = this.depth * (1 - normalizedDist * normalizedDist);
            } else {
                depthAtRadius = 0;
            }

            // Sample points around the circle
            const angleSteps = Math.max(8, Math.floor(r / 5));
            for (let i = 0; i < angleSteps; i++) {
                const angle = (i / angleSteps) * Math.PI * 2;
                const px = x + Math.cos(angle) * r;
                const pz = z + Math.sin(angle) * r;

                // Apply height modification
                const currentHeight = terrainManager.getHeightAt(px, pz);
                const targetHeight = centerHeight - depthAtRadius;
                const deltaHeight = targetHeight - currentHeight;

                // Use small radius for each sample point to create smooth basin
                terrainManager.modifyHeightAt(px, pz, deltaHeight, 5, 0.3, 'smooth');
            }
        }

        // Final smoothing pass
        terrainManager.smoothTerrainAt(x, z, this.radius * 1.2, 0.5);

        console.log('Basin carved at', x, z);
    }

    createWaterSurface(x, z) {
        const terrainManager = this.getTerrainManager();

        // Get terrain height at center (after carving)
        const waterHeight = terrainManager.getHeightAt(x, z) + 0.5;

        // Create circular water mesh
        const geometry = new THREE.CircleGeometry(this.radius, 64);
        const material = new THREE.MeshBasicMaterial({
            color: this.waterColor,
            transparent: true,
            opacity: this.waterOpacity,
            side: THREE.DoubleSide,
            depthWrite: false
        });

        const waterMesh = new THREE.Mesh(geometry, material);
        waterMesh.rotation.x = -Math.PI / 2;
        waterMesh.position.set(x, waterHeight, z);
        waterMesh.renderOrder = 996;

        // Store reference for potential undo/redo
        waterMesh.userData.type = 'waterBody';
        waterMesh.userData.radius = this.radius;
        waterMesh.userData.centerX = x;
        waterMesh.userData.centerZ = z;

        this.getScene().add(waterMesh);

        console.log('Water surface created at', x, z);
    }

    saveWaterBodyToMap(x, z) {
        const mapLoader = this.getMapLoader();
        if (!mapLoader.mapData.waterBodies) {
            mapLoader.mapData.waterBodies = [];
        }

        const terrainManager = this.getTerrainManager();
        const waterHeight = terrainManager.getHeightAt(x, z) + 0.5;

        const waterBodyData = {
            id: `waterbody_${Date.now()}`,
            name: `Lake ${mapLoader.mapData.waterBodies.length + 1}`,
            type: 'circular',
            center: { x, z },
            radius: this.radius,
            depth: this.depth,
            waterHeight: waterHeight,
            waterMaterial: {
                color: `#${this.waterColor.toString(16).padStart(6, '0')}`,
                opacity: this.waterOpacity
            }
        };

        mapLoader.mapData.waterBodies.push(waterBodyData);
        console.log('Water body saved to map data:', waterBodyData);
    }

    update(deltaTime) {
        // Animation updates can go here (e.g., water ripples)
    }
}
