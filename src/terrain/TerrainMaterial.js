/**
 * TerrainMaterial - Creates materials for terrain rendering
 */

import * as THREE from 'three';

export class TerrainMaterial {
    constructor(options = {}) {
        this.heightScale = options.heightScale || 100;
        this.debugMode = options.debugMode || false;

        this.material = null;
        this.uniforms = {};

        this.build();
    }

    build() {
        if (this.debugMode) {
            // Simple debug material
            this.material = new THREE.MeshStandardMaterial({
                vertexColors: true,
                roughness: 0.8,
                metalness: 0.1,
                flatShading: false
            });
        } else {
            // Create custom shader material for better terrain rendering
            this.material = this.createShaderMaterial();
        }
    }

    createShaderMaterial() {
        // Custom shader for height-based texturing
        const vertexShader = `
            varying vec2 vUv;
            varying vec3 vNormal;
            varying vec3 vPosition;
            varying float vHeight;

            void main() {
                vUv = uv;
                vNormal = normalize(normalMatrix * normal);
                vPosition = position;
                vHeight = position.y;

                gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            }
        `;

        const fragmentShader = `
            uniform float heightScale;
            uniform vec3 grassColor;
            uniform vec3 rockColor;
            uniform vec3 snowColor;
            uniform vec3 sandColor;
            uniform vec3 forestColor;

            varying vec2 vUv;
            varying vec3 vNormal;
            varying vec3 vPosition;
            varying float vHeight;

            // Simple noise function for variation
            float hash(vec2 p) {
                return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
            }

            float noise(vec2 p) {
                vec2 i = floor(p);
                vec2 f = fract(p);
                f = f * f * (3.0 - 2.0 * f);

                float a = hash(i);
                float b = hash(i + vec2(1.0, 0.0));
                float c = hash(i + vec2(0.0, 1.0));
                float d = hash(i + vec2(1.0, 1.0));

                return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
            }

            void main() {
                float normalizedHeight = vHeight / heightScale;

                // Calculate slope from normal (steeper = more rock)
                float slope = 1.0 - vNormal.y;

                // Add noise for variation
                float noiseVal = noise(vPosition.xz * 0.05) * 0.1;
                normalizedHeight += noiseVal;

                // Base color from height
                vec3 color;

                if (normalizedHeight < 0.1) {
                    // Beach/sand
                    color = sandColor;
                } else if (normalizedHeight < 0.25) {
                    // Grass
                    float t = (normalizedHeight - 0.1) / 0.15;
                    color = mix(sandColor, grassColor, t);
                } else if (normalizedHeight < 0.45) {
                    // Forest
                    float t = (normalizedHeight - 0.25) / 0.2;
                    color = mix(grassColor, forestColor, t);
                } else if (normalizedHeight < 0.7) {
                    // Rock
                    float t = (normalizedHeight - 0.45) / 0.25;
                    color = mix(forestColor, rockColor, t);
                } else if (normalizedHeight < 0.85) {
                    // High rock
                    color = rockColor;
                } else {
                    // Snow
                    float t = (normalizedHeight - 0.85) / 0.15;
                    color = mix(rockColor, snowColor, t);
                }

                // Blend in rock on steep slopes
                color = mix(color, rockColor, smoothstep(0.3, 0.6, slope));

                // Simple lighting
                vec3 lightDir = normalize(vec3(0.5, 1.0, 0.3));
                float diffuse = max(dot(vNormal, lightDir), 0.0);
                float ambient = 0.3;

                vec3 finalColor = color * (ambient + diffuse * 0.7);

                gl_FragColor = vec4(finalColor, 1.0);
            }
        `;

        this.uniforms = {
            heightScale: { value: this.heightScale },
            grassColor: { value: new THREE.Color(0x4a9c4a) },
            rockColor: { value: new THREE.Color(0x6b6b6b) },
            snowColor: { value: new THREE.Color(0xfafafa) },
            sandColor: { value: new THREE.Color(0xc2b280) },
            forestColor: { value: new THREE.Color(0x2d6a30) }
        };

        return new THREE.ShaderMaterial({
            uniforms: this.uniforms,
            vertexShader,
            fragmentShader,
            side: THREE.FrontSide
        });
    }

    getMaterial() {
        return this.material;
    }

    setHeightScale(scale) {
        this.heightScale = scale;
        if (this.uniforms.heightScale) {
            this.uniforms.heightScale.value = scale;
        }
    }

    setColor(name, color) {
        if (this.uniforms[name + 'Color']) {
            this.uniforms[name + 'Color'].value.set(color);
        }
    }

    dispose() {
        if (this.material) {
            this.material.dispose();
        }
    }
}
