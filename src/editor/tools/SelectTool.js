/**
 * SelectTool - Tool for selecting and moving objects
 */

import { BaseTool } from './BaseTool.js';

export class SelectTool extends BaseTool {
    constructor(editor) {
        super(editor);
        this.name = 'Select Tool';

        // Selection state
        this.isDragging = false;
        this.dragStartPoint = null;
        this.dragOffset = null;
    }

    onActivate() {
        super.onActivate();
        this.editor.canvas.style.cursor = 'default';
    }

    onDeactivate() {
        super.onDeactivate();
        this.isDragging = false;
        this.editor.canvas.style.cursor = 'default';
    }

    onMouseDown(event, intersect) {
        // Left click only
        if (event.button !== 0) return;

        // Try to select an object
        const objectIntersect = this.editor.raycastObjects();

        if (objectIntersect) {
            // Found an object
            const selectedObject = this.findSelectableObject(objectIntersect.object);

            if (selectedObject) {
                this.editor.selectObject(selectedObject);

                // Start dragging
                if (intersect) {
                    this.isDragging = true;
                    this.dragStartPoint = intersect.point.clone();

                    // Calculate offset from object center to click point
                    this.dragOffset = selectedObject.position.clone().sub(intersect.point);
                }

                this.showNotification(`Selected: ${selectedObject.name || 'Object'}`, 'info');
            }
        } else {
            // Clicked on empty space - deselect
            this.editor.deselectObject();
        }
    }

    onMouseMove(event, intersect) {
        if (this.isDragging && this.editor.selectedObject && intersect) {
            // Move the selected object
            const newPosition = intersect.point.clone().add(this.dragOffset);

            // Update object position
            this.editor.selectedObject.position.x = newPosition.x;
            this.editor.selectedObject.position.z = newPosition.z;

            // Snap to terrain height
            const terrainHeight = this.getTerrainManager().getHeightAt(
                newPosition.x,
                newPosition.z
            );

            this.editor.selectedObject.position.y = terrainHeight;

            // Update UI to show new position
            if (this.editor.editorUI) {
                this.editor.editorUI.showObjectProperties(this.editor.selectedObject);
            }
        } else {
            // Update cursor based on hover
            const objectIntersect = this.editor.raycastObjects();
            if (objectIntersect) {
                this.editor.canvas.style.cursor = 'pointer';
                this.editor.hoveredObject = objectIntersect.object;
            } else {
                this.editor.canvas.style.cursor = 'default';
                this.editor.hoveredObject = null;
            }
        }
    }

    onMouseUp(event, intersect) {
        if (this.isDragging) {
            this.isDragging = false;
            this.dragStartPoint = null;
            this.dragOffset = null;

            // TODO: Record undo action
            console.log('Object moved');
        }
    }

    /**
     * Find the selectable object from a raycast hit
     * Traverses up the hierarchy to find the root landmark object
     */
    findSelectableObject(object) {
        // Traverse up to find a landmark or other selectable object
        let current = object;

        while (current) {
            // Check if this is a landmark
            if (current.userData && current.userData.landmarkId) {
                return current;
            }

            // Check if this is the root of a landmark group
            if (current.parent && current.parent === this.editor.scene) {
                return current;
            }

            current = current.parent;
        }

        return object; // Fallback to the hit object
    }
}
