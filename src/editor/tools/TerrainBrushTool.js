/**
 * TerrainBrushTool - Tool for raising/lowering terrain
 */

import { BaseTool } from './BaseTool.js';
import { BrushIndicator } from '../gizmos/BrushIndicator.js';

export class TerrainBrushTool extends BaseTool {
    constructor(editor) {
        super(editor);
        this.name = 'Terrain Brush Tool';

        // Brush settings
        this.radius = 50;
        this.strength = 0.5;
        this.falloff = 'smooth'; // 'linear', 'smooth', 'sharp'
        this.mode = 'raise'; // 'raise' or 'lower'

        // Brush indicator
        this.brushIndicator = null;

        // Painting state
        this.isPainting = false;
        this.lastPaintTime = 0;
        this.paintInterval = 16; // ms (approx 60fps)
    }

    onActivate() {
        super.onActivate();
        this.editor.canvas.style.cursor = 'crosshair';

        // Create brush indicator
        this.brushIndicator = new BrushIndicator(this.radius, 0x00ff00);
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
                this.paintTerrain(intersect.point);
            }
        } else if (this.brushIndicator) {
            this.brushIndicator.hide();
        }
    }

    onMouseDown(event, intersect) {
        // Left click to paint
        if (event.button === 0 && intersect) {
            this.isPainting = true;
            this.lastPaintTime = 0; // Reset to paint immediately

            // Set mode based on Shift key
            this.mode = event.shiftKey ? 'lower' : 'raise';

            // Update brush color
            if (this.brushIndicator) {
                this.brushIndicator.setColor(this.mode === 'raise' ? 0x00ff00 : 0xff0000);
            }

            this.paintTerrain(intersect.point);
        }
    }

    onMouseUp(event) {
        if (this.isPainting) {
            this.isPainting = false;

            // Reset brush color
            if (this.brushIndicator) {
                this.brushIndicator.setColor(0x00ff00);
            }

            // TODO: Add to undo stack
            console.log('Terrain editing completed');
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
        // Throttle painting to avoid performance issues
        if (this.isPainting) {
            this.lastPaintTime += deltaTime * 1000;
        }
    }

    /**
     * Paint terrain at the given position
     */
    paintTerrain(point) {
        // Throttle painting
        if (this.lastPaintTime < this.paintInterval) {
            return;
        }

        this.lastPaintTime = 0;

        const terrainManager = this.getTerrainManager();

        // Calculate delta height (positive for raise, negative for lower)
        const deltaHeight = this.mode === 'raise' ? 1.0 : -1.0;

        // Modify terrain
        terrainManager.modifyHeightAt(
            point.x,
            point.z,
            deltaHeight,
            this.radius,
            this.strength,
            this.falloff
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

    /**
     * Set falloff type
     */
    setFalloff(falloff) {
        this.falloff = falloff;
        this.showNotification(`Falloff: ${falloff}`, 'info');
    }
}
