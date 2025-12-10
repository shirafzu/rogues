/**
 * TrailRenderer - 3D trail effect renderer
 * Creates trailing effects for moving objects (attacks, movement, etc.)
 * Migrated from js/systems/EffectManager.js
 */

import * as THREE from 'three';

/**
 * Trail segment (single point in trail)
 */
class TrailSegment {
    constructor(position, options = {}) {
        this.position = position.clone();
        this.timestamp = performance.now();
        this.alpha = 1.0;
        this.size = options.size || 1.0;
        this.color = options.color || 0xffffff;
        this.mesh = null;
    }

    update(currentTime, fadeTime) {
        const elapsed = currentTime - this.timestamp;
        this.alpha = Math.max(0, 1 - elapsed / fadeTime);
        return this.alpha > 0;
    }

    dispose() {
        if (this.mesh) {
            if (this.mesh.parent) {
                this.mesh.parent.remove(this.mesh);
            }
            if (this.mesh.geometry) this.mesh.geometry.dispose();
            if (this.mesh.material) this.mesh.material.dispose();
            this.mesh = null;
        }
    }
}

/**
 * Trail renderer class
 */
export class TrailRenderer {
    constructor(scene, options = {}) {
        this.scene = scene;

        // Configuration
        this.enabled = false;
        this.fadeTime = options.fadeTime || 500; // ms
        this.segmentInterval = options.segmentInterval || 50; // ms between segments
        this.maxSegments = options.maxSegments || 20;
        this.trailWidth = options.trailWidth || 2;
        this.color = options.color || 0x4caf50;
        this.style = options.style || 'ribbon'; // 'ribbon', 'particles', 'glow'

        // Trail segments
        this.segments = [];
        this.lastSegmentTime = 0;

        // Target to follow
        this.target = null;
        this.targetOffset = new THREE.Vector3(0, 0, 0);
    }

    /**
     * Start trail for a target
     */
    start(target, options = {}) {
        this.enabled = true;
        this.target = target;
        this.segments = [];
        this.lastSegmentTime = 0;

        // Override options if provided
        if (options.color !== undefined) this.color = options.color;
        if (options.fadeTime !== undefined) this.fadeTime = options.fadeTime;
        if (options.trailWidth !== undefined) this.trailWidth = options.trailWidth;
        if (options.style !== undefined) this.style = options.style;
        if (options.targetOffset !== undefined) this.targetOffset.copy(options.targetOffset);
    }

    /**
     * Stop trail
     */
    stop() {
        this.enabled = false;
        this.target = null;
    }

    /**
     * Update trail (call each frame)
     */
    update(deltaTime) {
        const now = performance.now();

        // Add new segment if needed
        if (this.enabled && this.target) {
            if (now - this.lastSegmentTime >= this.segmentInterval) {
                this.addSegment(this.target.position);
                this.lastSegmentTime = now;
            }
        }

        // Update existing segments
        this.segments = this.segments.filter(segment => {
            const alive = segment.update(now, this.fadeTime);

            if (alive && segment.mesh) {
                // Update alpha
                segment.mesh.material.opacity = segment.alpha * 0.6;
            } else if (!alive) {
                segment.dispose();
            }

            return alive;
        });

        // Limit segments
        while (this.segments.length > this.maxSegments) {
            const oldSegment = this.segments.shift();
            oldSegment.dispose();
        }
    }

    /**
     * Add a trail segment
     */
    addSegment(position) {
        const adjustedPos = position.clone().add(this.targetOffset);

        const segment = new TrailSegment(adjustedPos, {
            size: this.trailWidth,
            color: this.color
        });

        // Create visual mesh based on style
        switch (this.style) {
            case 'particles':
                segment.mesh = this.createParticleMesh(segment);
                break;
            case 'glow':
                segment.mesh = this.createGlowMesh(segment);
                break;
            case 'ribbon':
            default:
                segment.mesh = this.createRibbonMesh(segment);
                break;
        }

        if (segment.mesh) {
            this.scene.add(segment.mesh);
        }

        this.segments.push(segment);
    }

    /**
     * Create particle-style trail mesh
     */
    createParticleMesh(segment) {
        const geometry = new THREE.SphereGeometry(segment.size, 8, 8);
        const material = new THREE.MeshBasicMaterial({
            color: segment.color,
            transparent: true,
            opacity: 0.6
        });

        const mesh = new THREE.Mesh(geometry, material);
        mesh.position.copy(segment.position);

        return mesh;
    }

    /**
     * Create glow-style trail mesh
     */
    createGlowMesh(segment) {
        const geometry = new THREE.CircleGeometry(segment.size * 1.5, 16);
        const material = new THREE.MeshBasicMaterial({
            color: segment.color,
            transparent: true,
            opacity: 0.4,
            side: THREE.DoubleSide
        });

        const mesh = new THREE.Mesh(geometry, material);
        mesh.position.copy(segment.position);
        mesh.rotation.x = -Math.PI / 2; // Face up

        return mesh;
    }

    /**
     * Create ribbon-style trail mesh (connects to previous segment)
     */
    createRibbonMesh(segment) {
        // For now, use circular mesh
        // TODO: Create actual ribbon geometry connecting segments
        const geometry = new THREE.CircleGeometry(segment.size, 16);
        const material = new THREE.MeshBasicMaterial({
            color: segment.color,
            transparent: true,
            opacity: 0.6,
            side: THREE.DoubleSide
        });

        const mesh = new THREE.Mesh(geometry, material);
        mesh.position.copy(segment.position);
        mesh.position.y += 0.1; // Slightly above ground
        mesh.rotation.x = -Math.PI / 2; // Face up

        return mesh;
    }

    /**
     * Create trail from path (for instant trails)
     * @param {Array<THREE.Vector3>} positions - Array of positions
     */
    createInstantTrail(positions, options = {}) {
        const color = options.color || this.color;
        const width = options.width || this.trailWidth;
        const fadeTime = options.fadeTime || this.fadeTime;

        for (let i = 0; i < positions.length; i++) {
            const segment = new TrailSegment(positions[i], {
                size: width,
                color: color
            });

            // Stagger the timestamp for fade effect
            segment.timestamp = performance.now() - (i * fadeTime / positions.length);

            segment.mesh = this.createRibbonMesh(segment);
            if (segment.mesh) {
                this.scene.add(segment.mesh);
            }

            this.segments.push(segment);
        }
    }

    /**
     * Clear all segments
     */
    clear() {
        for (const segment of this.segments) {
            segment.dispose();
        }
        this.segments = [];
    }

    /**
     * Set trail color
     */
    setColor(color) {
        this.color = color;
    }

    /**
     * Set trail style
     */
    setStyle(style) {
        this.style = style;
    }

    /**
     * Check if trail is active
     */
    isActive() {
        return this.enabled || this.segments.length > 0;
    }

    /**
     * Get segment count
     */
    getSegmentCount() {
        return this.segments.length;
    }

    /**
     * Dispose all resources
     */
    dispose() {
        this.clear();
        this.enabled = false;
        this.target = null;
    }
}

/**
 * Trail manager for managing multiple trail renderers
 */
export class TrailManager {
    constructor(scene) {
        this.scene = scene;
        this.trails = new Map(); // id -> TrailRenderer
    }

    /**
     * Create a new trail
     */
    create(id, options = {}) {
        const trail = new TrailRenderer(this.scene, options);
        this.trails.set(id, trail);
        return trail;
    }

    /**
     * Get trail by id
     */
    get(id) {
        return this.trails.get(id);
    }

    /**
     * Remove trail
     */
    remove(id) {
        const trail = this.trails.get(id);
        if (trail) {
            trail.dispose();
            this.trails.delete(id);
        }
    }

    /**
     * Update all trails
     */
    update(deltaTime) {
        for (const trail of this.trails.values()) {
            trail.update(deltaTime);
        }
    }

    /**
     * Clear all trails
     */
    clear() {
        for (const trail of this.trails.values()) {
            trail.dispose();
        }
        this.trails.clear();
    }

    /**
     * Dispose
     */
    dispose() {
        this.clear();
    }
}
