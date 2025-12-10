/**
 * RiverTool - Tool for creating rivers using control points
 */

import * as THREE from 'three';
import { BaseTool } from './BaseTool.js';

export class RiverTool extends BaseTool {
    constructor(editor) {
        super(editor);
        this.name = 'River Tool';

        // Tool state
        this.state = 'IDLE'; // IDLE, PLACING, EDITING
        this.controlPoints = []; // {x, z, width}
        this.currentRiver = null;

        // River settings
        this.defaultWidth = 20;
        this.currentWidth = this.defaultWidth;
        this.depth = 5; // How much to carve terrain
        this.waterColor = 0x4a90e2;
        this.waterOpacity = 0.7;

        // Visual elements
        this.controlPointMarkers = [];
        this.previewLine = null;
        this.previewCurve = null;
        this.previewMesh = null;

        // Selection
        this.selectedPointIndex = -1;
        this.isDraggingPoint = false;
    }

    onActivate() {
        super.onActivate();
        this.editor.canvas.style.cursor = 'crosshair';
        this.setState('PLACING');
        console.log('River Tool activated - Click to place control points, Enter to confirm');
    }

    onDeactivate() {
        super.onDeactivate();
        this.editor.canvas.style.cursor = 'default';
        this.clearPreview();
        this.setState('IDLE');
    }

    setState(newState) {
        this.state = newState;
        console.log(`River Tool state: ${newState}`);
    }

    onMouseDown(event, intersect) {
        if (event.button !== 0 || !intersect) return;

        if (this.state === 'PLACING') {
            // Add new control point
            this.addControlPoint(intersect.point.x, intersect.point.z);
            event.preventDefault();
            event.stopPropagation();
        } else if (this.state === 'EDITING') {
            // Check if clicking on a control point to drag it
            this.selectControlPoint(intersect.point);
            if (this.selectedPointIndex >= 0) {
                this.isDraggingPoint = true;
                event.preventDefault();
                event.stopPropagation();
            }
        }
    }

    onMouseMove(event, intersect) {
        if (this.isDraggingPoint && intersect && this.selectedPointIndex >= 0) {
            // Update control point position
            this.controlPoints[this.selectedPointIndex].x = intersect.point.x;
            this.controlPoints[this.selectedPointIndex].z = intersect.point.z;
            this.updatePreview();
            event.preventDefault();
            event.stopPropagation();
        }
    }

    onMouseUp(event) {
        if (this.isDraggingPoint) {
            this.isDraggingPoint = false;
            this.selectedPointIndex = -1;
            event.preventDefault();
            event.stopPropagation();
        }
    }

    onKeyDown(event) {
        // Enter - Confirm river creation
        if (event.key === 'Enter') {
            if (this.controlPoints.length >= 2) {
                this.confirmRiver();
            } else {
                this.showNotification('Need at least 2 control points', 'warning');
            }
            event.preventDefault();
        }

        // Escape - Cancel
        if (event.key === 'Escape') {
            this.clearPreview();
            this.setState('PLACING');
            event.preventDefault();
        }

        // Backspace - Remove last point
        if (event.key === 'Backspace') {
            if (this.controlPoints.length > 0) {
                this.controlPoints.pop();
                this.updatePreview();
                this.showNotification(`${this.controlPoints.length} points remaining`, 'info');
            }
            event.preventDefault();
        }

        // [ and ] - Adjust width
        if (event.key === '[') {
            this.currentWidth = Math.max(5, this.currentWidth - 5);
            this.showNotification(`Width: ${this.currentWidth}`, 'info');
            event.preventDefault();
        } else if (event.key === ']') {
            this.currentWidth = Math.min(100, this.currentWidth + 5);
            this.showNotification(`Width: ${this.currentWidth}`, 'info');
            event.preventDefault();
        }

        // - and + - Adjust depth
        if (event.key === '-' || event.key === '_') {
            this.depth = Math.max(1, this.depth - 1);
            this.showNotification(`Depth: ${this.depth}`, 'info');
            event.preventDefault();
        } else if (event.key === '+' || event.key === '=') {
            this.depth = Math.min(20, this.depth + 1);
            this.showNotification(`Depth: ${this.depth}`, 'info');
            event.preventDefault();
        }
    }

    addControlPoint(x, z) {
        const point = {
            x,
            z,
            width: this.currentWidth
        };
        this.controlPoints.push(point);
        this.updatePreview();
        this.showNotification(`Control point ${this.controlPoints.length} placed`, 'success');
    }

    selectControlPoint(worldPoint) {
        const threshold = 10; // Selection radius
        this.selectedPointIndex = -1;

        for (let i = 0; i < this.controlPoints.length; i++) {
            const cp = this.controlPoints[i];
            const dist = Math.sqrt((cp.x - worldPoint.x) ** 2 + (cp.z - worldPoint.z) ** 2);
            if (dist < threshold) {
                this.selectedPointIndex = i;
                break;
            }
        }
    }

    updatePreview() {
        // Clear existing preview
        this.clearPreview();

        if (this.controlPoints.length === 0) return;

        // Create control point markers
        this.controlPoints.forEach((cp, index) => {
            const markerGeometry = new THREE.SphereGeometry(3, 16, 16);
            const markerMaterial = new THREE.MeshBasicMaterial({
                color: 0xff0000,
                depthTest: false
            });
            const marker = new THREE.Mesh(markerGeometry, markerMaterial);

            const terrainHeight = this.getTerrainManager().getHeightAt(cp.x, cp.z);
            marker.position.set(cp.x, terrainHeight + 2, cp.z);
            marker.renderOrder = 999;

            this.controlPointMarkers.push(marker);
            this.getScene().add(marker);
        });

        // Create curve preview if we have at least 2 points
        if (this.controlPoints.length >= 2) {
            this.createCurvePreview();
        }
    }

    createCurvePreview() {
        const terrainManager = this.getTerrainManager();

        // Create 3D points for the curve
        const points3D = this.controlPoints.map(cp => {
            const y = terrainManager.getHeightAt(cp.x, cp.z);
            return new THREE.Vector3(cp.x, y, cp.z);
        });

        // Create CatmullRom curve
        this.previewCurve = new THREE.CatmullRomCurve3(points3D);

        // Create preview line
        const linePoints = this.previewCurve.getPoints(50);
        const lineGeometry = new THREE.BufferGeometry().setFromPoints(linePoints);
        const lineMaterial = new THREE.LineBasicMaterial({
            color: this.waterColor,
            linewidth: 2,
            depthTest: false
        });
        this.previewLine = new THREE.Line(lineGeometry, lineMaterial);
        this.previewLine.renderOrder = 998;
        this.getScene().add(this.previewLine);

        // Create preview mesh (water surface)
        this.createRiverMesh(true);
    }

    createRiverMesh(isPreview = false) {
        if (!this.previewCurve || this.controlPoints.length < 2) return;

        const terrainManager = this.getTerrainManager();
        const segments = 100;
        const geometry = new THREE.BufferGeometry();

        const positions = [];
        const indices = [];
        const uvs = [];

        // Generate vertices along the curve
        for (let i = 0; i <= segments; i++) {
            const t = i / segments;
            const point = this.previewCurve.getPoint(t);
            const tangent = this.previewCurve.getTangent(t);

            // Calculate perpendicular vector for width
            const perpendicular = new THREE.Vector3(-tangent.z, 0, tangent.x).normalize();

            // Interpolate width based on control points
            const cpIndex = Math.min(Math.floor(t * (this.controlPoints.length - 1)), this.controlPoints.length - 2);
            const cpT = (t * (this.controlPoints.length - 1)) - cpIndex;
            const width1 = this.controlPoints[cpIndex].width;
            const width2 = this.controlPoints[cpIndex + 1].width;
            const width = width1 + (width2 - width1) * cpT;

            // Get terrain height at this position
            const terrainHeight = terrainManager.getHeightAt(point.x, point.z);

            // Create two vertices (left and right edges)
            const halfWidth = width / 2;
            const leftPoint = point.clone().add(perpendicular.clone().multiplyScalar(halfWidth));
            const rightPoint = point.clone().add(perpendicular.clone().multiplyScalar(-halfWidth));

            // Slightly above terrain to prevent z-fighting
            leftPoint.y = terrainHeight + 0.2;
            rightPoint.y = terrainHeight + 0.2;

            positions.push(leftPoint.x, leftPoint.y, leftPoint.z);
            positions.push(rightPoint.x, rightPoint.y, rightPoint.z);

            // UVs
            uvs.push(0, t);
            uvs.push(1, t);

            // Indices for triangles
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

        const material = new THREE.MeshBasicMaterial({
            color: this.waterColor,
            transparent: true,
            opacity: isPreview ? 0.5 : this.waterOpacity,
            side: THREE.DoubleSide,
            depthWrite: false
        });

        this.previewMesh = new THREE.Mesh(geometry, material);
        this.previewMesh.renderOrder = 997;
        this.getScene().add(this.previewMesh);
    }

    confirmRiver() {
        if (this.controlPoints.length < 2) {
            this.showNotification('Need at least 2 control points', 'error');
            return;
        }

        // Carve terrain along the river path
        this.carveRiverBed();

        // Create permanent river mesh
        this.clearPreview();
        this.createRiverMesh(false);
        this.currentRiver = this.previewMesh;
        this.previewMesh = null;

        // Add to map data
        this.saveRiverToMap();

        this.showNotification('River created successfully!', 'success');

        // Reset for next river
        this.controlPoints = [];
        this.currentWidth = this.defaultWidth;
        this.setState('PLACING');
    }

    carveRiverBed() {
        if (!this.previewCurve) return;

        const terrainManager = this.getTerrainManager();
        const segments = 100;

        // Sample points along the curve and carve terrain
        for (let i = 0; i <= segments; i++) {
            const t = i / segments;
            const point = this.previewCurve.getPoint(t);

            // Interpolate width
            const cpIndex = Math.min(Math.floor(t * (this.controlPoints.length - 1)), this.controlPoints.length - 2);
            const cpT = (t * (this.controlPoints.length - 1)) - cpIndex;
            const width1 = this.controlPoints[cpIndex].width;
            const width2 = this.controlPoints[cpIndex + 1].width;
            const width = width1 + (width2 - width1) * cpT;

            // Carve terrain in a parabolic profile
            const radius = width * 1.5; // Larger radius for smooth transition
            terrainManager.modifyHeightAt(
                point.x,
                point.z,
                -this.depth,
                radius,
                1.0,
                'smooth' // Use smooth falloff
            );
        }

        console.log('River bed carved');
    }

    saveRiverToMap() {
        const mapLoader = this.getMapLoader();
        if (!mapLoader.mapData.rivers) {
            mapLoader.mapData.rivers = [];
        }

        const riverData = {
            id: `river_${Date.now()}`,
            name: `River ${mapLoader.mapData.rivers.length + 1}`,
            controlPoints: this.controlPoints.map(cp => ({
                x: cp.x,
                z: cp.z,
                width: cp.width,
                height: 'auto'
            })),
            depth: this.depth,
            waterMaterial: {
                color: `#${this.waterColor.toString(16).padStart(6, '0')}`,
                opacity: this.waterOpacity
            }
        };

        mapLoader.mapData.rivers.push(riverData);
        console.log('River saved to map data:', riverData);
    }

    clearPreview() {
        // Remove control point markers
        this.controlPointMarkers.forEach(marker => {
            this.getScene().remove(marker);
            marker.geometry.dispose();
            marker.material.dispose();
        });
        this.controlPointMarkers = [];

        // Remove preview line
        if (this.previewLine) {
            this.getScene().remove(this.previewLine);
            this.previewLine.geometry.dispose();
            this.previewLine.material.dispose();
            this.previewLine = null;
        }

        // Remove preview mesh
        if (this.previewMesh) {
            this.getScene().remove(this.previewMesh);
            this.previewMesh.geometry.dispose();
            this.previewMesh.material.dispose();
            this.previewMesh = null;
        }

        this.previewCurve = null;
    }

    update(deltaTime) {
        // Animation updates can go here
    }
}
