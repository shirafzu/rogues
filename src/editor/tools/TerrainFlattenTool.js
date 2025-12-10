/**
 * TerrainFlattenTool - Tool for flattening terrain to average height
 */

import { BaseTool } from './BaseTool.js';
import { BrushIndicator } from '../gizmos/BrushIndicator.js';

export class TerrainFlattenTool extends BaseTool {
    constructor(editor) {
        super(editor);
        this.name = 'Terrain Flatten Tool';

        // Brush settings
        this.radius = 50;
        this.strength = 0.5;

        // Brush indicator
        this.brushIndicator = null;

        // Painting state
        this.isPainting = false;
        this.lastPaintTime = 0;
        this.paintInterval = 16; // ms
    }

    onActivate() {
        super.onActivate();
        this.editor.canvas.style.cursor = 'crosshair';

        // Create brush indicator (yellow for flatten)
        this.brushIndicator = new BrushIndicator(this.radius, 0xffff00);
        this.getScene().add(this.brushIndicator.mesh);
    }

    onDeactivate() {
        super.onDeactivate();
        this.editor.canvas.style.cursor = 'default';

        // Remove brush indicator
        if (this.brushIndicator) {
            this.getScene().remove(this.brushIndicator.mesh);
            this.brushIndicator.dispose();
            this.brushIndicator = null;
        }

        this.isPainting = false;
    }

    onMouseMove(event, intersect) {
        if (intersect && this.brushIndicator) {
            // Update brush indicator position
            this.brushIndicator.setPosition(intersect.point);
            this.brushIndicator.show();

            // Continue painting if mouse is down
            if (this.isPainting) {
                this.flattenTerrain(intersect.point);
            }
        } else if (this.brushIndicator) {
            this.brushIndicator.hide();
        }
    }

    onMouseDown(event, intersect) {
        // Left click to flatten
        if (event.button === 0 && intersect) {
            this.isPainting = true;
            this.lastPaintTime = 0;
            this.flattenTerrain(intersect.point);
        }
    }

    onMouseUp(event) {
        if (this.isPainting) {
            this.isPainting = false;
            console.log('Flattening completed');
        }
    }

    onKeyDown(event) {
        // Adjust brush size with [ and ]
        if (event.key === '[') {
            this.setRadius(Math.max(10, this.radius - 10));
            event.preventDefault();
        } else if (event.key === ']') {
            this.setRadius(Math.min(200, this.radius + 10));
            event.preventDefault();
        }

        // Adjust strength with - and +
        if (event.key === '-' || event.key === '_') {
            this.setStrength(Math.max(0.1, this.strength - 0.1));
            event.preventDefault();
        } else if (event.key === '+' || event.key === '=') {
            this.setStrength(Math.min(1.0, this.strength + 0.1));
            event.preventDefault();
        }
    }

    update(deltaTime) {
        if (this.isPainting) {
            this.lastPaintTime += deltaTime * 1000;
        }
    }

    /**
     * Flatten terrain at the given position
     */
    flattenTerrain(point) {
        // Throttle
        if (this.lastPaintTime < this.paintInterval) {
            return;
        }

        this.lastPaintTime = 0;

        const terrainManager = this.getTerrainManager();
        terrainManager.flattenTerrainAt(
            point.x,
            point.z,
            this.radius,
            this.strength
        );
    }

    /**
     * Set brush radius
     */
    setRadius(radius) {
        this.radius = radius;
        if (this.brushIndicator) {
            this.brushIndicator.setRadius(radius);
        }
        this.showNotification(`Brush radius: ${radius}`, 'info');
    }

    /**
     * Set brush strength
     */
    setStrength(strength) {
        this.strength = strength;
        this.showNotification(`Brush strength: ${strength.toFixed(1)}`, 'info');
    }
}
