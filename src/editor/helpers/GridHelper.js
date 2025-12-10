/**
 * GridHelper - Display reference grid on terrain
 */

import * as THREE from 'three';

export class GridHelper {
    constructor(scene, size = 5000, divisions = 50) {
        this.scene = scene;
        this.size = size;
        this.divisions = divisions;
        this.visible = true;

        // Create grid
        this.grid = this.createGrid();
        this.scene.add(this.grid);
    }

    createGrid() {
        // Create grid helper
        const grid = new THREE.GridHelper(
            this.size,
            this.divisions,
            0x444444, // Center line color
            0x2a2a2a  // Grid lines color
        );

        // Position grid at y=0.5 to be slightly above terrain
        grid.position.y = 0.5;

        // Make grid semi-transparent
        grid.material.opacity = 0.5;
        grid.material.transparent = true;

        return grid;
    }

    /**
     * Toggle grid visibility
     */
    toggle() {
        this.visible = !this.visible;
        this.grid.visible = this.visible;
    }

    /**
     * Set grid visibility
     */
    setVisible(visible) {
        this.visible = visible;
        this.grid.visible = visible;
    }

    /**
     * Update grid size
     */
    setSize(size, divisions) {
        this.scene.remove(this.grid);
        this.grid.geometry.dispose();
        this.grid.material.dispose();

        this.size = size;
        this.divisions = divisions || this.divisions;

        this.grid = this.createGrid();
        this.grid.visible = this.visible;
        this.scene.add(this.grid);
    }

    /**
     * Clean up
     */
    dispose() {
        this.scene.remove(this.grid);
        this.grid.geometry.dispose();
        this.grid.material.dispose();
    }
}
