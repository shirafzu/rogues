/**
 * BrushIndicator - Visual indicator for terrain brush
 * Shows a circle on the terrain representing the brush size
 */

import * as THREE from 'three';

export class BrushIndicator {
    constructor(radius = 50, color = 0x00ff00) {
        this.radius = radius;
        this.color = color;

        // Create the indicator mesh
        this.mesh = null;
        this.createMesh();
    }

    createMesh() {
        // Create a ring geometry for the brush outline
        const geometry = new THREE.RingGeometry(
            this.radius - 2,
            this.radius,
            64  // Segments for smooth circle
        );

        const material = new THREE.MeshBasicMaterial({
            color: this.color,
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0.7,
            depthTest: false  // Always visible on top
        });

        this.mesh = new THREE.Mesh(geometry, material);
        this.mesh.rotation.x = -Math.PI / 2; // Rotate to lie flat on terrain
        this.mesh.renderOrder = 999; // Render on top
        this.mesh.visible = false; // Hidden by default
    }

    /**
     * Set the position of the indicator
     */
    setPosition(point) {
        if (this.mesh) {
            this.mesh.position.copy(point);
            this.mesh.position.y += 0.5; // Slightly above terrain to avoid z-fighting
        }
    }

    /**
     * Set the radius of the indicator
     */
    setRadius(radius) {
        if (this.radius === radius) return;

        this.radius = radius;

        // Update geometry
        const oldGeometry = this.mesh.geometry;
        this.mesh.geometry = new THREE.RingGeometry(
            this.radius - 2,
            this.radius,
            64
        );
        oldGeometry.dispose();
    }

    /**
     * Set the color of the indicator
     */
    setColor(color) {
        this.color = color;
        if (this.mesh) {
            this.mesh.material.color.setHex(color);
        }
    }

    /**
     * Show the indicator
     */
    show() {
        if (this.mesh) {
            this.mesh.visible = true;
        }
    }

    /**
     * Hide the indicator
     */
    hide() {
        if (this.mesh) {
            this.mesh.visible = false;
        }
    }

    /**
     * Toggle visibility
     */
    toggle() {
        if (this.mesh) {
            this.mesh.visible = !this.mesh.visible;
        }
    }

    /**
     * Clean up
     */
    dispose() {
        if (this.mesh) {
            this.mesh.geometry.dispose();
            this.mesh.material.dispose();
        }
    }
}
