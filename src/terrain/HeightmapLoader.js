/**
 * HeightmapLoader - Loads and generates heightmap data
 */

export class HeightmapLoader {
    constructor() {
        // Simplex noise permutation table
        this.perm = this.buildPermutationTable();
    }

    /**
     * Load heightmap from image URL
     */
    async loadFromImage(url) {
        return new Promise((resolve, reject) => {
            const img = new Image();
            img.crossOrigin = 'anonymous';

            img.onload = () => {
                const canvas = document.createElement('canvas');
                canvas.width = img.width;
                canvas.height = img.height;

                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0);

                const imageData = ctx.getImageData(0, 0, img.width, img.height);
                const data = new Float32Array(img.width * img.height);

                // Convert RGBA to grayscale height values (0-1)
                for (let i = 0; i < data.length; i++) {
                    const r = imageData.data[i * 4];
                    const g = imageData.data[i * 4 + 1];
                    const b = imageData.data[i * 4 + 2];
                    // Use luminance formula for grayscale
                    data[i] = (r * 0.299 + g * 0.587 + b * 0.114) / 255;
                }

                resolve({
                    data,
                    width: img.width,
                    height: img.height
                });
            };

            img.onerror = () => {
                reject(new Error(`Failed to load heightmap: ${url}`));
            };

            img.src = url;
        });
    }

    /**
     * Generate procedural heightmap using fractal noise
     */
    generateProcedural(width, height, options = {}) {
        const {
            octaves = 6,
            persistence = 0.5,
            lacunarity = 2.0,
            scale = 0.01,
            seed = Math.random() * 10000,
            features = {}
        } = options;

        const data = new Float32Array(width * height);

        // Generate base terrain with fractal noise
        for (let z = 0; z < height; z++) {
            for (let x = 0; x < width; x++) {
                let amplitude = 1;
                let frequency = scale;
                let noiseValue = 0;
                let maxValue = 0;

                // Fractal Brownian Motion
                for (let i = 0; i < octaves; i++) {
                    const sampleX = (x + seed) * frequency;
                    const sampleZ = (z + seed) * frequency;

                    noiseValue += this.simplex2D(sampleX, sampleZ) * amplitude;
                    maxValue += amplitude;

                    amplitude *= persistence;
                    frequency *= lacunarity;
                }

                // Normalize to 0-1 range
                let value = (noiseValue / maxValue + 1) / 2;

                // Apply features
                const normalizedX = x / (width - 1);
                const normalizedZ = z / (height - 1);

                // Valley (flat area for village)
                if (features.valley) {
                    const v = features.valley;
                    const dist = Math.sqrt(
                        Math.pow(normalizedX - v.x, 2) +
                        Math.pow(normalizedZ - v.z, 2)
                    );
                    if (dist < v.radius) {
                        const falloff = 1 - (dist / v.radius);
                        value = value * (1 - falloff * v.depth) + 0.1 * falloff;
                    }
                }

                // Volcano
                if (features.volcano) {
                    const v = features.volcano;
                    const dist = Math.sqrt(
                        Math.pow(normalizedX - v.x, 2) +
                        Math.pow(normalizedZ - v.z, 2)
                    );
                    if (dist < v.radius) {
                        // Volcano cone
                        const coneHeight = (1 - dist / v.radius) * v.height;

                        // Crater
                        if (dist < v.craterRadius) {
                            const craterDepth = (1 - dist / v.craterRadius) * 0.3;
                            value = Math.max(value, coneHeight - craterDepth);
                        } else {
                            value = Math.max(value, coneHeight);
                        }
                    }
                }

                // Mountains
                if (features.mountains) {
                    const m = features.mountains;
                    const dist = Math.sqrt(
                        Math.pow(normalizedX - m.x, 2) +
                        Math.pow(normalizedZ - m.z, 2)
                    );
                    if (dist < m.radius) {
                        // Ridge noise for mountains
                        const ridgeNoise = Math.abs(this.simplex2D(
                            normalizedX * 20 + seed,
                            normalizedZ * 20 + seed
                        ));
                        const mountainHeight = (1 - dist / m.radius) * m.height * (0.5 + ridgeNoise * 0.5);
                        value = Math.max(value, mountainHeight);
                    }
                }

                data[z * width + x] = Math.max(0, Math.min(1, value));
            }
        }

        // Apply erosion simulation (simple version)
        this.applyThermalErosion(data, width, height, 3);

        return data;
    }

    /**
     * Simple thermal erosion simulation
     */
    applyThermalErosion(data, width, height, iterations) {
        const talus = 0.02; // Maximum slope before material slides

        for (let iter = 0; iter < iterations; iter++) {
            for (let z = 1; z < height - 1; z++) {
                for (let x = 1; x < width - 1; x++) {
                    const i = z * width + x;
                    const h = data[i];

                    // Check 4 neighbors
                    const neighbors = [
                        { idx: i - 1, dx: -1, dz: 0 },
                        { idx: i + 1, dx: 1, dz: 0 },
                        { idx: i - width, dx: 0, dz: -1 },
                        { idx: i + width, dx: 0, dz: 1 }
                    ];

                    let maxDiff = 0;
                    let lowestNeighbor = null;

                    for (const neighbor of neighbors) {
                        const diff = h - data[neighbor.idx];
                        if (diff > maxDiff && diff > talus) {
                            maxDiff = diff;
                            lowestNeighbor = neighbor;
                        }
                    }

                    // Move material to lowest neighbor
                    if (lowestNeighbor) {
                        const transfer = (maxDiff - talus) * 0.5;
                        data[i] -= transfer;
                        data[lowestNeighbor.idx] += transfer;
                    }
                }
            }
        }
    }

    /**
     * 2D Simplex noise implementation
     */
    simplex2D(x, y) {
        const F2 = 0.5 * (Math.sqrt(3) - 1);
        const G2 = (3 - Math.sqrt(3)) / 6;

        // Skew input space
        const s = (x + y) * F2;
        const i = Math.floor(x + s);
        const j = Math.floor(y + s);

        const t = (i + j) * G2;
        const X0 = i - t;
        const Y0 = j - t;
        const x0 = x - X0;
        const y0 = y - Y0;

        // Determine simplex
        let i1, j1;
        if (x0 > y0) {
            i1 = 1;
            j1 = 0;
        } else {
            i1 = 0;
            j1 = 1;
        }

        const x1 = x0 - i1 + G2;
        const y1 = y0 - j1 + G2;
        const x2 = x0 - 1 + 2 * G2;
        const y2 = y0 - 1 + 2 * G2;

        // Get gradients
        const ii = i & 255;
        const jj = j & 255;

        const gi0 = this.perm[(ii + this.perm[jj & 255]) & 255] % 12;
        const gi1 = this.perm[(ii + i1 + this.perm[(jj + j1) & 255]) & 255] % 12;
        const gi2 = this.perm[(ii + 1 + this.perm[(jj + 1) & 255]) & 255] % 12;

        // Calculate contributions
        let n0 = 0, n1 = 0, n2 = 0;

        let t0 = 0.5 - x0 * x0 - y0 * y0;
        if (t0 >= 0) {
            t0 *= t0;
            n0 = t0 * t0 * this.dot2D(gi0, x0, y0);
        }

        let t1 = 0.5 - x1 * x1 - y1 * y1;
        if (t1 >= 0) {
            t1 *= t1;
            n1 = t1 * t1 * this.dot2D(gi1, x1, y1);
        }

        let t2 = 0.5 - x2 * x2 - y2 * y2;
        if (t2 >= 0) {
            t2 *= t2;
            n2 = t2 * t2 * this.dot2D(gi2, x2, y2);
        }

        return 70 * (n0 + n1 + n2);
    }

    /**
     * Gradient vectors for simplex noise
     */
    dot2D(gi, x, y) {
        const grad3 = [
            [1, 1], [-1, 1], [1, -1], [-1, -1],
            [1, 0], [-1, 0], [0, 1], [0, -1],
            [1, 1], [-1, 1], [1, -1], [-1, -1]
        ];
        return grad3[gi][0] * x + grad3[gi][1] * y;
    }

    /**
     * Build permutation table for noise
     */
    buildPermutationTable() {
        const perm = new Uint8Array(512);
        const p = new Uint8Array(256);

        for (let i = 0; i < 256; i++) {
            p[i] = i;
        }

        // Shuffle
        for (let i = 255; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [p[i], p[j]] = [p[j], p[i]];
        }

        for (let i = 0; i < 512; i++) {
            perm[i] = p[i & 255];
        }

        return perm;
    }
}
