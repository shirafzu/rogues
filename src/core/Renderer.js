/**
 * Renderer - Three.js WebGL Renderer wrapper
 */

import * as THREE from 'three';

export class Renderer {
    constructor(options = {}) {
        this.canvas = options.canvas;
        this.width = options.width || window.innerWidth;
        this.height = options.height || window.innerHeight;

        // Create WebGL renderer
        this.renderer = new THREE.WebGLRenderer({
            canvas: this.canvas,
            antialias: true,
            alpha: false,
            powerPreference: 'high-performance'
        });

        this.init();
    }

    init() {
        // Basic settings
        this.renderer.setSize(this.width, this.height);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

        // Shadow settings
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

        // Tone mapping for better colors
        this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
        this.renderer.toneMappingExposure = 1.0;

        // Output encoding
        this.renderer.outputColorSpace = THREE.SRGBColorSpace;

        console.log('Renderer initialized:', {
            maxTextures: this.renderer.capabilities.maxTextures,
            maxTextureSize: this.renderer.capabilities.maxTextureSize,
            precision: this.renderer.capabilities.precision
        });
    }

    render(scene, camera) {
        this.renderer.render(scene, camera);
    }

    setSize(width, height) {
        this.width = width;
        this.height = height;
        this.renderer.setSize(width, height);
    }

    setPixelRatio(ratio) {
        this.renderer.setPixelRatio(Math.min(ratio, 2));
    }

    getInfo() {
        return this.renderer.info;
    }

    dispose() {
        this.renderer.dispose();
    }
}
