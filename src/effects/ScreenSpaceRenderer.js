/**
 * ScreenSpaceRenderer - Screen-space 2D rendering system for Three.js
 * Provides Phaser.Graphics-like API for drawing 2D shapes in screen coordinates
 *
 * Ported from js/systems/UIManager.js input visualization methods
 */

import * as THREE from 'three';

export class ScreenSpaceRenderer {
    constructor(game) {
        this.game = game;

        // Create separate scene for UI overlay
        this.scene = new THREE.Scene();

        // OrthographicCamera for screen-space 2D rendering
        this.setupCamera();

        // UI layer group
        this.uiLayer = new THREE.Group();
        this.scene.add(this.uiLayer);

        // Object pools for performance
        this.pools = {
            circles: [],
            lines: [],
            arrows: []
        };

        // Track meshes to clean up each frame
        this.activeMeshes = [];

        // Bind resize handler
        this.handleResize = this.handleResize.bind(this);
        window.addEventListener('resize', this.handleResize);

        console.log('[ScreenSpaceRenderer] Initialized');
    }

    /**
     * Setup orthographic camera for screen-space rendering
     */
    setupCamera() {
        const width = window.innerWidth;
        const height = window.innerHeight;

        this.camera = new THREE.OrthographicCamera(
            -width / 2,     // left
            width / 2,      // right
            height / 2,     // top
            -height / 2,    // bottom
            0.1,
            10
        );
        this.camera.position.z = 1;
    }

    /**
     * Handle window resize
     */
    handleResize() {
        const width = window.innerWidth;
        const height = window.innerHeight;

        this.camera.left = -width / 2;
        this.camera.right = width / 2;
        this.camera.top = height / 2;
        this.camera.bottom = -height / 2;
        this.camera.updateProjectionMatrix();

        console.log(`[ScreenSpaceRenderer] Resized to ${width}x${height}`);
    }

    /**
     * Draw filled circle
     * Equivalent to Phaser's fillCircle()
     *
     * @param {number} x - Screen X coordinate (center is 0,0)
     * @param {number} y - Screen Y coordinate (center is 0,0)
     * @param {number} radius - Circle radius in pixels
     * @param {number} color - Hex color (e.g., 0xffffff)
     * @param {number} opacity - Opacity (0-1)
     */
    drawCircle(x, y, radius, color, opacity) {
        const geometry = new THREE.CircleGeometry(radius, 32);
        const material = new THREE.MeshBasicMaterial({
            color: color,
            opacity: opacity,
            transparent: true,
            depthTest: false,
            depthWrite: false
        });

        const mesh = new THREE.Mesh(geometry, material);
        mesh.position.set(x, y, 0);
        mesh.renderOrder = 1000; // Render on top

        this.uiLayer.add(mesh);
        this.activeMeshes.push(mesh);

        return mesh;
    }

    /**
     * Draw circle outline (stroke)
     * Equivalent to Phaser's strokeCircle()
     *
     * @param {number} x - Screen X coordinate
     * @param {number} y - Screen Y coordinate
     * @param {number} radius - Circle radius in pixels
     * @param {number} color - Hex color
     * @param {number} lineWidth - Line width in pixels
     * @param {number} opacity - Opacity (0-1)
     */
    drawCircleOutline(x, y, radius, color, lineWidth, opacity) {
        const segments = 64;
        const points = [];

        for (let i = 0; i <= segments; i++) {
            const angle = (i / segments) * Math.PI * 2;
            points.push(new THREE.Vector3(
                Math.cos(angle) * radius,
                Math.sin(angle) * radius,
                0
            ));
        }

        const geometry = new THREE.BufferGeometry().setFromPoints(points);
        const material = new THREE.LineBasicMaterial({
            color: color,
            linewidth: lineWidth, // Note: linewidth may not work on all platforms
            opacity: opacity,
            transparent: true,
            depthTest: false,
            depthWrite: false
        });

        const line = new THREE.Line(geometry, material);
        line.position.set(x, y, 0);
        line.renderOrder = 1001; // Render on top of fills

        this.uiLayer.add(line);
        this.activeMeshes.push(line);

        return line;
    }

    /**
     * Draw straight line
     * Equivalent to Phaser's lineBetween()
     *
     * @param {number} x1 - Start X
     * @param {number} y1 - Start Y
     * @param {number} x2 - End X
     * @param {number} y2 - End Y
     * @param {number} color - Hex color
     * @param {number} lineWidth - Line width
     * @param {number} opacity - Opacity (0-1)
     */
    drawLine(x1, y1, x2, y2, color, lineWidth, opacity) {
        const points = [
            new THREE.Vector3(x1, y1, 0),
            new THREE.Vector3(x2, y2, 0)
        ];

        const geometry = new THREE.BufferGeometry().setFromPoints(points);
        const material = new THREE.LineBasicMaterial({
            color: color,
            linewidth: lineWidth,
            opacity: opacity,
            transparent: true,
            depthTest: false,
            depthWrite: false
        });

        const line = new THREE.Line(geometry, material);
        line.renderOrder = 1001;

        this.uiLayer.add(line);
        this.activeMeshes.push(line);

        return line;
    }

    /**
     * Draw dashed line
     *
     * @param {number} x1 - Start X
     * @param {number} y1 - Start Y
     * @param {number} x2 - End X
     * @param {number} y2 - End Y
     * @param {number} color - Hex color
     * @param {number} lineWidth - Line width
     * @param {number} opacity - Opacity (0-1)
     * @param {number} dashLength - Length of each dash in pixels
     */
    drawDashedLine(x1, y1, x2, y2, color, lineWidth, opacity, dashLength = 10) {
        const dx = x2 - x1;
        const dy = y2 - y1;
        const distance = Math.sqrt(dx * dx + dy * dy);
        const dashCount = Math.floor(distance / (dashLength * 2));

        for (let i = 0; i < dashCount; i++) {
            const t1 = (i * 2 * dashLength) / distance;
            const t2 = ((i * 2 + 1) * dashLength) / distance;

            if (t2 > 1) break;

            const startX = x1 + dx * t1;
            const startY = y1 + dy * t1;
            const endX = x1 + dx * t2;
            const endY = y1 + dy * t2;

            this.drawLine(startX, startY, endX, endY, color, lineWidth, opacity);
        }
    }

    /**
     * Draw arrow
     *
     * @param {number} x - Start X
     * @param {number} y - Start Y
     * @param {number} dirX - Direction X (normalized)
     * @param {number} dirY - Direction Y (normalized)
     * @param {number} length - Arrow length in pixels
     * @param {number} color - Hex color
     * @param {number} lineWidth - Line width
     * @param {number} opacity - Opacity (0-1)
     */
    drawArrow(x, y, dirX, dirY, length, color, lineWidth, opacity) {
        // Main arrow line
        const endX = x + dirX * length;
        const endY = y + dirY * length;
        this.drawLine(x, y, endX, endY, color, lineWidth, opacity);

        // Arrow head
        const headLength = length * 0.3;
        const headAngle = Math.PI / 6; // 30 degrees

        // Calculate arrow head points
        const angle = Math.atan2(dirY, dirX);

        // Left side of arrow head
        const leftX = endX - Math.cos(angle - headAngle) * headLength;
        const leftY = endY - Math.sin(angle - headAngle) * headLength;
        this.drawLine(endX, endY, leftX, leftY, color, lineWidth, opacity);

        // Right side of arrow head
        const rightX = endX - Math.cos(angle + headAngle) * headLength;
        const rightY = endY - Math.sin(angle + headAngle) * headLength;
        this.drawLine(endX, endY, rightX, rightY, color, lineWidth, opacity);
    }

    /**
     * Clear all drawn shapes
     */
    clear() {
        // Remove all active meshes
        for (const mesh of this.activeMeshes) {
            this.uiLayer.remove(mesh);

            // Dispose geometry and material
            if (mesh.geometry) mesh.geometry.dispose();
            if (mesh.material) mesh.material.dispose();
        }

        this.activeMeshes = [];
    }

    /**
     * Render UI overlay on top of main scene
     * Call this after rendering the main scene
     *
     * @param {THREE.WebGLRenderer} mainRenderer - The main renderer
     */
    render(mainRenderer) {
        // Disable auto-clear to overlay on top of main scene
        mainRenderer.autoClear = false;
        mainRenderer.render(this.scene, this.camera);
        mainRenderer.autoClear = true;
    }

    /**
     * Dispose resources
     */
    dispose() {
        window.removeEventListener('resize', this.handleResize);
        this.clear();
        console.log('[ScreenSpaceRenderer] Disposed');
    }
}
