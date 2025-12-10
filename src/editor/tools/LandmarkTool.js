/**
 * LandmarkTool - Tool for placing landmarks on the map
 */

import { BaseTool } from './BaseTool.js';
import * as THREE from 'three';

export class LandmarkTool extends BaseTool {
    constructor(editor) {
        super(editor);
        this.name = 'Landmark Tool';

        // Placement preview
        this.previewMesh = null;
        this.previewPosition = new THREE.Vector3();

        // Current landmark type to place
        this.currentType = 'village';
        this.landmarkTypes = ['village', 'volcano', 'ruins', 'boss_area'];
    }

    onActivate() {
        super.onActivate();
        this.editor.canvas.style.cursor = 'crosshair';

        // Create preview mesh
        this.createPreviewMesh();
    }

    onDeactivate() {
        super.onDeactivate();
        this.editor.canvas.style.cursor = 'default';

        // Remove preview mesh
        if (this.previewMesh) {
            this.getScene().remove(this.previewMesh);
            this.previewMesh = null;
        }
    }

    onMouseMove(event, intersect) {
        if (intersect && this.previewMesh) {
            // Update preview position
            this.previewPosition.copy(intersect.point);
            this.previewMesh.position.copy(this.previewPosition);
            this.previewMesh.visible = true;
        } else if (this.previewMesh) {
            this.previewMesh.visible = false;
        }
    }

    onMouseDown(event, intersect) {
        // Left click to place landmark
        if (event.button === 0 && intersect) {
            this.placeLandmark(intersect.point);
        }
    }

    /**
     * Create preview mesh to show where landmark will be placed
     */
    createPreviewMesh() {
        const geometry = new THREE.CylinderGeometry(100, 100, 5, 16);
        const material = new THREE.MeshBasicMaterial({
            color: 0x00ff00,
            transparent: true,
            opacity: 0.5,
            wireframe: true
        });

        this.previewMesh = new THREE.Mesh(geometry, material);
        this.previewMesh.visible = false;
        this.getScene().add(this.previewMesh);
    }

    /**
     * Place a landmark at the given position
     */
    async placeLandmark(position) {
        try {
            const mapLoader = this.getMapLoader();
            const terrainManager = this.getTerrainManager();

            // Generate unique ID
            const id = `landmark_${Date.now()}`;

            // Get terrain height
            const height = terrainManager.getHeightAt(position.x, position.z);

            // Create landmark data
            const landmarkData = {
                id: id,
                type: this.currentType,
                position: {
                    x: position.x,
                    y: height,
                    z: position.z
                },
                radius: this.getDefaultRadius(this.currentType),
                name: this.getDefaultName(this.currentType)
            };

            // Add type-specific properties
            switch (this.currentType) {
                case 'village':
                    landmarkData.buildings = ['inn', 'shop', 'houses'];
                    landmarkData.spawnPoint = false;
                    break;
                case 'volcano':
                    landmarkData.danger = 'high';
                    landmarkData.element = 'fire';
                    break;
                case 'ruins':
                    landmarkData.lootTier = 'medium';
                    break;
                case 'boss_area':
                    landmarkData.boss = 'boss_name';
                    landmarkData.extraction = false;
                    break;
            }

            // Create the landmark
            await mapLoader.createLandmark(landmarkData);

            this.showNotification(`Placed ${this.currentType} at (${Math.round(position.x)}, ${Math.round(position.z)})`, 'success');

            console.log('Landmark placed:', landmarkData);

            // TODO: Add to undo stack
        } catch (error) {
            console.error('Failed to place landmark:', error);
            this.showNotification('Failed to place landmark', 'error');
        }
    }

    /**
     * Get default radius for landmark type
     */
    getDefaultRadius(type) {
        switch (type) {
            case 'village':
                return 300;
            case 'volcano':
                return 400;
            case 'ruins':
                return 350;
            case 'boss_area':
                return 300;
            default:
                return 200;
        }
    }

    /**
     * Get default name for landmark type
     */
    getDefaultName(type) {
        switch (type) {
            case 'village':
                return '新しい村';
            case 'volcano':
                return '火山';
            case 'ruins':
                return '廃墟';
            case 'boss_area':
                return 'ボスエリア';
            default:
                return 'ランドマーク';
        }
    }

    /**
     * Set the landmark type to place
     */
    setLandmarkType(type) {
        if (this.landmarkTypes.includes(type)) {
            this.currentType = type;
            this.showNotification(`Landmark type: ${type}`, 'info');
        }
    }

    /**
     * Cycle through landmark types
     */
    cycleType() {
        const currentIndex = this.landmarkTypes.indexOf(this.currentType);
        const nextIndex = (currentIndex + 1) % this.landmarkTypes.length;
        this.setLandmarkType(this.landmarkTypes[nextIndex]);
    }

    onKeyDown(event) {
        // Tab to cycle through landmark types
        if (event.key === 'Tab') {
            event.preventDefault();
            this.cycleType();
        }
    }
}
