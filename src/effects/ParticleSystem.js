/**
 * ParticleSystem - Particle effects for combat and elements
 */

import * as THREE from 'three';

export class ParticleSystem {
    constructor(game) {
        this.game = game;
        this.scene = game.scene;

        // Active particle emitters
        this.emitters = [];

        // Particle pools for performance
        this.particlePools = new Map();

        // Max particles
        this.maxParticles = 1000;
    }

    /**
     * Create hit effect
     */
    createHitEffect(position, color = 0xffff00) {
        const particleCount = 10;
        const geometry = new THREE.BufferGeometry();
        const positions = [];
        const velocities = [];

        for (let i = 0; i < particleCount; i++) {
            // Random position in small sphere
            const theta = Math.random() * Math.PI * 2;
            const phi = Math.random() * Math.PI;
            const r = Math.random() * 2;

            positions.push(
                position.x + Math.sin(phi) * Math.cos(theta) * r,
                position.y + Math.cos(phi) * r,
                position.z + Math.sin(phi) * Math.sin(theta) * r
            );

            // Random velocity
            velocities.push(
                (Math.random() - 0.5) * 10,
                (Math.random() - 0.5) * 10 + 5,
                (Math.random() - 0.5) * 10
            );
        }

        geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));

        const material = new THREE.PointsMaterial({
            color: color,
            size: 0.5,
            transparent: true,
            opacity: 1,
            blending: THREE.AdditiveBlending
        });

        const particles = new THREE.Points(geometry, material);
        this.scene.add(particles);

        // Animate
        const startTime = performance.now();
        const duration = 500;

        const emitter = {
            object: particles,
            velocities: velocities,
            startTime: startTime,
            duration: duration,
            update: (deltaTime) => {
                const elapsed = performance.now() - startTime;
                const t = elapsed / duration;

                if (t >= 1) {
                    this.scene.remove(particles);
                    geometry.dispose();
                    material.dispose();
                    return false;
                }

                // Update positions
                const posArray = particles.geometry.attributes.position.array;
                for (let i = 0; i < particleCount; i++) {
                    posArray[i * 3] += velocities[i * 3] * deltaTime;
                    posArray[i * 3 + 1] += velocities[i * 3 + 1] * deltaTime;
                    posArray[i * 3 + 2] += velocities[i * 3 + 2] * deltaTime;

                    // Apply gravity
                    velocities[i * 3 + 1] -= 20 * deltaTime;
                }
                particles.geometry.attributes.position.needsUpdate = true;

                // Fade out
                material.opacity = 1 - t;

                return true;
            }
        };

        this.emitters.push(emitter);
    }

    /**
     * Create explosion effect
     */
    createExplosion(position, radius, color = 0xff6600) {
        const particleCount = 30;
        const geometry = new THREE.BufferGeometry();
        const positions = [];
        const velocities = [];

        for (let i = 0; i < particleCount; i++) {
            positions.push(position.x, position.y, position.z);

            // Random outward velocity
            const theta = Math.random() * Math.PI * 2;
            const phi = Math.random() * Math.PI;
            const speed = 20 + Math.random() * 30;

            velocities.push(
                Math.sin(phi) * Math.cos(theta) * speed,
                Math.cos(phi) * speed,
                Math.sin(phi) * Math.sin(theta) * speed
            );
        }

        geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));

        const material = new THREE.PointsMaterial({
            color: color,
            size: 1.5,
            transparent: true,
            opacity: 1,
            blending: THREE.AdditiveBlending
        });

        const particles = new THREE.Points(geometry, material);
        this.scene.add(particles);

        // Shockwave ring
        const ringGeometry = new THREE.RingGeometry(0.1, radius * 0.1, 32);
        const ringMaterial = new THREE.MeshBasicMaterial({
            color: color,
            transparent: true,
            opacity: 0.8,
            side: THREE.DoubleSide
        });
        const ring = new THREE.Mesh(ringGeometry, ringMaterial);
        ring.position.copy(position);
        ring.rotation.x = -Math.PI / 2;
        this.scene.add(ring);

        // Animate
        const startTime = performance.now();
        const duration = 800;

        const emitter = {
            object: particles,
            ring: ring,
            velocities: velocities,
            startTime: startTime,
            duration: duration,
            maxRadius: radius,
            update: (deltaTime) => {
                const elapsed = performance.now() - startTime;
                const t = elapsed / duration;

                if (t >= 1) {
                    this.scene.remove(particles);
                    this.scene.remove(ring);
                    geometry.dispose();
                    material.dispose();
                    ringGeometry.dispose();
                    ringMaterial.dispose();
                    return false;
                }

                // Update particle positions
                const posArray = particles.geometry.attributes.position.array;
                for (let i = 0; i < particleCount; i++) {
                    posArray[i * 3] += velocities[i * 3] * deltaTime;
                    posArray[i * 3 + 1] += velocities[i * 3 + 1] * deltaTime;
                    posArray[i * 3 + 2] += velocities[i * 3 + 2] * deltaTime;
                }
                particles.geometry.attributes.position.needsUpdate = true;

                // Update ring
                const ringScale = 1 + t * 3;
                ring.scale.set(ringScale, ringScale, 1);
                ringMaterial.opacity = 0.8 * (1 - t);

                // Fade out particles
                material.opacity = 1 - t;

                return true;
            }
        };

        this.emitters.push(emitter);
    }

    /**
     * Create element effect (fire, ice, etc.)
     */
    createElementEffect(position, elementId, duration = 2000) {
        const colors = {
            fire: 0xff5722,
            cold: 0x00bcd4,
            electric: 0xffeb3b,
            poison: 0x9c27b0,
            water: 0x2196f3
        };

        const color = colors[elementId] || 0xffffff;
        const particleCount = 20;
        const geometry = new THREE.BufferGeometry();
        const positions = [];

        for (let i = 0; i < particleCount; i++) {
            positions.push(position.x, position.y, position.z);
        }

        geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));

        const material = new THREE.PointsMaterial({
            color: color,
            size: 0.8,
            transparent: true,
            opacity: 0.8,
            blending: THREE.AdditiveBlending
        });

        const particles = new THREE.Points(geometry, material);
        this.scene.add(particles);

        const startTime = performance.now();

        const emitter = {
            object: particles,
            startTime: startTime,
            duration: duration,
            elementId: elementId,
            basePosition: position.clone(),
            update: (deltaTime) => {
                const elapsed = performance.now() - startTime;
                const t = elapsed / duration;

                if (t >= 1) {
                    this.scene.remove(particles);
                    geometry.dispose();
                    material.dispose();
                    return false;
                }

                // Animate based on element type
                const posArray = particles.geometry.attributes.position.array;
                const time = elapsed * 0.001;

                for (let i = 0; i < particleCount; i++) {
                    const angle = (i / particleCount) * Math.PI * 2 + time * 2;
                    const radius = 2;

                    if (elementId === 'fire') {
                        // Rise up
                        posArray[i * 3] = position.x + Math.cos(angle) * radius;
                        posArray[i * 3 + 1] = position.y + (time * 5) % 5;
                        posArray[i * 3 + 2] = position.z + Math.sin(angle) * radius;
                    } else if (elementId === 'cold') {
                        // Swirl down
                        posArray[i * 3] = position.x + Math.cos(angle) * radius;
                        posArray[i * 3 + 1] = position.y + 2 - (time * 3) % 3;
                        posArray[i * 3 + 2] = position.z + Math.sin(angle) * radius;
                    } else if (elementId === 'electric') {
                        // Erratic movement
                        posArray[i * 3] = position.x + (Math.random() - 0.5) * 4;
                        posArray[i * 3 + 1] = position.y + (Math.random() - 0.5) * 4;
                        posArray[i * 3 + 2] = position.z + (Math.random() - 0.5) * 4;
                    } else {
                        // Orbit
                        posArray[i * 3] = position.x + Math.cos(angle) * radius;
                        posArray[i * 3 + 1] = position.y + 1;
                        posArray[i * 3 + 2] = position.z + Math.sin(angle) * radius;
                    }
                }
                particles.geometry.attributes.position.needsUpdate = true;

                return true;
            }
        };

        this.emitters.push(emitter);
    }

    /**
     * Create heal effect
     */
    createHealEffect(position) {
        this.createElementEffect(position, 'heal', 1500);

        // Also create upward particles
        const particleCount = 15;
        const geometry = new THREE.BufferGeometry();
        const positions = [];
        const velocities = [];

        for (let i = 0; i < particleCount; i++) {
            const angle = (i / particleCount) * Math.PI * 2;
            const r = Math.random() * 2;

            positions.push(
                position.x + Math.cos(angle) * r,
                position.y,
                position.z + Math.sin(angle) * r
            );

            velocities.push(0, 5 + Math.random() * 3, 0);
        }

        geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));

        const material = new THREE.PointsMaterial({
            color: 0x2ecc71,
            size: 1,
            transparent: true,
            opacity: 1,
            blending: THREE.AdditiveBlending
        });

        const particles = new THREE.Points(geometry, material);
        this.scene.add(particles);

        const startTime = performance.now();
        const duration = 1000;

        const emitter = {
            object: particles,
            velocities: velocities,
            startTime: startTime,
            duration: duration,
            update: (deltaTime) => {
                const elapsed = performance.now() - startTime;
                const t = elapsed / duration;

                if (t >= 1) {
                    this.scene.remove(particles);
                    geometry.dispose();
                    material.dispose();
                    return false;
                }

                const posArray = particles.geometry.attributes.position.array;
                for (let i = 0; i < particleCount; i++) {
                    posArray[i * 3 + 1] += velocities[i * 3 + 1] * deltaTime;
                }
                particles.geometry.attributes.position.needsUpdate = true;

                material.opacity = 1 - t;

                return true;
            }
        };

        this.emitters.push(emitter);
    }

    /**
     * Update all emitters
     */
    update(deltaTime) {
        for (let i = this.emitters.length - 1; i >= 0; i--) {
            const active = this.emitters[i].update(deltaTime);
            if (!active) {
                this.emitters.splice(i, 1);
            }
        }
    }

    /**
     * Create slash effect (for melee attacks)
     */
    createSlashEffect(start, end, color = 0x00ffff) {
        const direction = new THREE.Vector3().subVectors(end, start);
        const length = direction.length();
        const particleCount = Math.floor(length / 2);

        const geometry = new THREE.BufferGeometry();
        const positions = [];
        const velocities = [];

        for (let i = 0; i < particleCount; i++) {
            const t = i / particleCount;
            const pos = new THREE.Vector3().lerpVectors(start, end, t);

            positions.push(pos.x, pos.y, pos.z);

            // Perpendicular velocity
            const perpDir = new THREE.Vector3(-direction.z, 0, direction.x).normalize();
            const speed = 5 + Math.random() * 10;

            velocities.push(
                perpDir.x * speed * (Math.random() - 0.5),
                (Math.random() - 0.5) * 5,
                perpDir.z * speed * (Math.random() - 0.5)
            );
        }

        geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));

        const material = new THREE.PointsMaterial({
            color: color,
            size: 0.8,
            transparent: true,
            opacity: 1,
            blending: THREE.AdditiveBlending
        });

        const particles = new THREE.Points(geometry, material);
        this.scene.add(particles);

        const startTime = performance.now();
        const duration = 300;

        const emitter = {
            object: particles,
            velocities: velocities,
            startTime: startTime,
            duration: duration,
            update: (deltaTime) => {
                const elapsed = performance.now() - startTime;
                const t = elapsed / duration;

                if (t >= 1) {
                    this.scene.remove(particles);
                    geometry.dispose();
                    material.dispose();
                    return false;
                }

                // Update positions
                const posArray = particles.geometry.attributes.position.array;
                for (let i = 0; i < particleCount; i++) {
                    posArray[i * 3] += velocities[i * 3] * deltaTime;
                    posArray[i * 3 + 1] += velocities[i * 3 + 1] * deltaTime;
                    posArray[i * 3 + 2] += velocities[i * 3 + 2] * deltaTime;
                }
                particles.geometry.attributes.position.needsUpdate = true;

                // Fade out
                material.opacity = 1 - t * t;

                return true;
            }
        };

        this.emitters.push(emitter);
    }

    /**
     * Create charge effect (accumulating energy)
     */
    createChargeEffect(position, radius, color = 0xff00ff) {
        const particleCount = 20;
        const geometry = new THREE.BufferGeometry();
        const positions = [];
        const initialPositions = [];

        for (let i = 0; i < particleCount; i++) {
            // Random position in sphere
            const theta = Math.random() * Math.PI * 2;
            const phi = Math.random() * Math.PI;
            const r = radius + Math.random() * radius;

            const x = position.x + Math.sin(phi) * Math.cos(theta) * r;
            const y = position.y + Math.cos(phi) * r;
            const z = position.z + Math.sin(phi) * Math.sin(theta) * r;

            positions.push(x, y, z);
            initialPositions.push(x, y, z);
        }

        geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));

        const material = new THREE.PointsMaterial({
            color: color,
            size: 1.2,
            transparent: true,
            opacity: 0.8,
            blending: THREE.AdditiveBlending
        });

        const particles = new THREE.Points(geometry, material);
        this.scene.add(particles);

        const startTime = performance.now();
        const duration = 1000;

        const emitter = {
            object: particles,
            center: position.clone(),
            initialPositions: initialPositions,
            startTime: startTime,
            duration: duration,
            update: (deltaTime) => {
                const elapsed = performance.now() - startTime;
                const t = elapsed / duration;

                if (t >= 1) {
                    this.scene.remove(particles);
                    geometry.dispose();
                    material.dispose();
                    return false;
                }

                // Pull particles toward center
                const posArray = particles.geometry.attributes.position.array;
                for (let i = 0; i < particleCount; i++) {
                    const initX = initialPositions[i * 3];
                    const initY = initialPositions[i * 3 + 1];
                    const initZ = initialPositions[i * 3 + 2];

                    // Lerp from initial position to center
                    posArray[i * 3] = THREE.MathUtils.lerp(initX, position.x, t);
                    posArray[i * 3 + 1] = THREE.MathUtils.lerp(initY, position.y, t);
                    posArray[i * 3 + 2] = THREE.MathUtils.lerp(initZ, position.z, t);
                }
                particles.geometry.attributes.position.needsUpdate = true;

                // Pulse size
                material.size = 1.2 + Math.sin(t * Math.PI * 4) * 0.3;

                return true;
            }
        };

        this.emitters.push(emitter);
    }

    /**
     * Create beam effect (continuous laser)
     */
    createBeamEffect(start, end, color = 0xff00ff, duration = 200) {
        const geometry = new THREE.BufferGeometry();
        const positions = [start.x, start.y, start.z, end.x, end.y, end.z];
        geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));

        const material = new THREE.LineBasicMaterial({
            color: color,
            transparent: true,
            opacity: 0.8,
            linewidth: 3
        });

        const beam = new THREE.Line(geometry, material);
        this.scene.add(beam);

        // Add glow particles along beam
        const particleCount = 10;
        const particleGeometry = new THREE.BufferGeometry();
        const particlePositions = [];

        for (let i = 0; i < particleCount; i++) {
            const t = i / particleCount;
            const pos = new THREE.Vector3().lerpVectors(start, end, t);
            particlePositions.push(pos.x, pos.y, pos.z);
        }

        particleGeometry.setAttribute('position', new THREE.Float32BufferAttribute(particlePositions, 3));

        const particleMaterial = new THREE.PointsMaterial({
            color: color,
            size: 1.5,
            transparent: true,
            opacity: 1,
            blending: THREE.AdditiveBlending
        });

        const particles = new THREE.Points(particleGeometry, particleMaterial);
        this.scene.add(particles);

        const startTime = performance.now();

        const emitter = {
            object: beam,
            particles: particles,
            startTime: startTime,
            duration: duration,
            update: (deltaTime) => {
                const elapsed = performance.now() - startTime;
                const t = elapsed / duration;

                if (t >= 1) {
                    this.scene.remove(beam);
                    this.scene.remove(particles);
                    geometry.dispose();
                    material.dispose();
                    particleGeometry.dispose();
                    particleMaterial.dispose();
                    return false;
                }

                // Fade out
                material.opacity = 0.8 * (1 - t);
                particleMaterial.opacity = 1 - t;

                // Pulse particles
                particleMaterial.size = 1.5 + Math.sin(elapsed * 0.01) * 0.5;

                return true;
            }
        };

        this.emitters.push(emitter);
    }

    /**
     * Create impact spark effect
     */
    createImpactSpark(position, direction, color = 0xffff00) {
        const particleCount = 15;
        const geometry = new THREE.BufferGeometry();
        const positions = [];
        const velocities = [];

        // Sparks fly in direction of impact
        for (let i = 0; i < particleCount; i++) {
            positions.push(position.x, position.y, position.z);

            // Cone of sparks in direction
            const spread = 0.5;
            const speed = 20 + Math.random() * 20;

            velocities.push(
                direction.x * speed + (Math.random() - 0.5) * spread * speed,
                direction.y * speed + (Math.random() - 0.5) * spread * speed + 5,
                direction.z * speed + (Math.random() - 0.5) * spread * speed
            );
        }

        geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));

        const material = new THREE.PointsMaterial({
            color: color,
            size: 0.8,
            transparent: true,
            opacity: 1,
            blending: THREE.AdditiveBlending
        });

        const particles = new THREE.Points(geometry, material);
        this.scene.add(particles);

        const startTime = performance.now();
        const duration = 400;

        const emitter = {
            object: particles,
            velocities: velocities,
            startTime: startTime,
            duration: duration,
            update: (deltaTime) => {
                const elapsed = performance.now() - startTime;
                const t = elapsed / duration;

                if (t >= 1) {
                    this.scene.remove(particles);
                    geometry.dispose();
                    material.dispose();
                    return false;
                }

                // Update positions
                const posArray = particles.geometry.attributes.position.array;
                for (let i = 0; i < particleCount; i++) {
                    posArray[i * 3] += velocities[i * 3] * deltaTime;
                    posArray[i * 3 + 1] += velocities[i * 3 + 1] * deltaTime;
                    posArray[i * 3 + 2] += velocities[i * 3 + 2] * deltaTime;

                    // Apply gravity
                    velocities[i * 3 + 1] -= 30 * deltaTime;
                }
                particles.geometry.attributes.position.needsUpdate = true;

                // Fade out
                material.opacity = 1 - t * t;

                return true;
            }
        };

        this.emitters.push(emitter);
    }

    /**
     * Dispose all effects
     */
    dispose() {
        for (const emitter of this.emitters) {
            if (emitter.object) {
                this.scene.remove(emitter.object);
                if (emitter.object.geometry) emitter.object.geometry.dispose();
                if (emitter.object.material) emitter.object.material.dispose();
            }
            if (emitter.particles) {
                this.scene.remove(emitter.particles);
                if (emitter.particles.geometry) emitter.particles.geometry.dispose();
                if (emitter.particles.material) emitter.particles.material.dispose();
            }
            if (emitter.ring) {
                this.scene.remove(emitter.ring);
            }
        }
        this.emitters = [];
    }
}
