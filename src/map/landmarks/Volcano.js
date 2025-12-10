/**
 * Volcano - Volcanic landmark with lava and fire effects
 */

import * as THREE from 'three';

export class Volcano {
    constructor(scene, terrainManager, data) {
        this.scene = scene;
        this.terrainManager = terrainManager;
        this.data = data;

        this.group = new THREE.Group();
        this.lavaParticles = [];
        this.smokeParticles = [];
        this.lights = [];

        // Animation state
        this.time = 0;
    }

    async build() {
        const { position, radius } = this.data;

        // Create volcanic rock formations
        this.createRockFormations();

        // Create crater rim
        this.createCraterRim();

        // Create lava pool in crater
        this.createLavaPool();

        // Create smoke/particle effect
        this.createSmokeEffect();

        // Create scattered burnt trees
        this.createBurntTrees();

        // Add dynamic lighting
        this.createLighting();

        // Position the group
        this.group.position.set(position.x, 0, position.z);

        this.scene.add(this.group);

        return this;
    }

    createRockFormations() {
        const radius = this.data.radius || 300;
        const rockMaterial = new THREE.MeshStandardMaterial({
            color: 0x2a2a2a,
            roughness: 0.95
        });

        // Large volcanic rocks around the base
        for (let i = 0; i < 30; i++) {
            const angle = Math.random() * Math.PI * 2;
            const distance = radius * (0.3 + Math.random() * 0.7);
            const x = Math.cos(angle) * distance;
            const z = Math.sin(angle) * distance;
            const groundY = this.getLocalHeight(x, z);

            const size = 3 + Math.random() * 8;
            const rockGeometry = new THREE.DodecahedronGeometry(size, 1);

            // Deform vertices for more natural look
            const positions = rockGeometry.getAttribute('position');
            for (let j = 0; j < positions.count; j++) {
                const vertex = new THREE.Vector3(
                    positions.getX(j),
                    positions.getY(j),
                    positions.getZ(j)
                );
                vertex.multiplyScalar(0.8 + Math.random() * 0.4);
                positions.setXYZ(j, vertex.x, vertex.y, vertex.z);
            }
            rockGeometry.computeVertexNormals();

            const rock = new THREE.Mesh(rockGeometry, rockMaterial);
            rock.position.set(x, groundY + size * 0.3, z);
            rock.rotation.set(
                Math.random() * Math.PI,
                Math.random() * Math.PI,
                Math.random() * Math.PI
            );
            rock.castShadow = true;
            rock.receiveShadow = true;
            this.group.add(rock);
        }
    }

    createCraterRim() {
        const radius = this.data.radius * 0.3;
        const segments = 24;

        // Create rim from connected rocks
        const rimMaterial = new THREE.MeshStandardMaterial({
            color: 0x1a1a1a,
            roughness: 1.0
        });

        for (let i = 0; i < segments; i++) {
            const angle = (i / segments) * Math.PI * 2;
            const x = Math.cos(angle) * radius;
            const z = Math.sin(angle) * radius;
            const groundY = this.getLocalHeight(x, z);

            // Rim rock
            const height = 8 + Math.random() * 6;
            const rimGeometry = new THREE.BoxGeometry(
                15 + Math.random() * 10,
                height,
                10 + Math.random() * 5
            );
            const rim = new THREE.Mesh(rimGeometry, rimMaterial);
            rim.position.set(x, groundY + height / 2, z);
            rim.rotation.y = angle + Math.PI / 2;
            rim.castShadow = true;
            this.group.add(rim);
        }
    }

    createLavaPool() {
        const radius = this.data.radius * 0.25;

        // Lava surface with emissive material
        const lavaGeometry = new THREE.CircleGeometry(radius, 32);
        const lavaMaterial = new THREE.MeshStandardMaterial({
            color: 0xff4400,
            emissive: 0xff2200,
            emissiveIntensity: 2,
            roughness: 0.3
        });

        const lava = new THREE.Mesh(lavaGeometry, lavaMaterial);
        lava.rotation.x = -Math.PI / 2;
        lava.position.y = this.getLocalHeight(0, 0) + 2;
        this.group.add(lava);

        this.lavaMesh = lava;

        // Lava glow (larger, transparent)
        const glowGeometry = new THREE.CircleGeometry(radius * 1.5, 32);
        const glowMaterial = new THREE.MeshBasicMaterial({
            color: 0xff6600,
            transparent: true,
            opacity: 0.3,
            side: THREE.DoubleSide
        });

        const glow = new THREE.Mesh(glowGeometry, glowMaterial);
        glow.rotation.x = -Math.PI / 2;
        glow.position.y = this.getLocalHeight(0, 0) + 2.5;
        this.group.add(glow);

        this.lavaGlow = glow;
    }

    createSmokeEffect() {
        // Create simple smoke particles using sprites
        const smokeTexture = this.createSmokeTexture();

        const smokeMaterial = new THREE.SpriteMaterial({
            map: smokeTexture,
            transparent: true,
            opacity: 0.4,
            depthWrite: false
        });

        // Create multiple smoke particles
        for (let i = 0; i < 20; i++) {
            const smoke = new THREE.Sprite(smokeMaterial.clone());
            smoke.scale.set(20 + Math.random() * 30, 20 + Math.random() * 30, 1);
            smoke.position.set(
                (Math.random() - 0.5) * 50,
                this.getLocalHeight(0, 0) + 10 + Math.random() * 50,
                (Math.random() - 0.5) * 50
            );

            this.smokeParticles.push({
                sprite: smoke,
                baseY: smoke.position.y,
                speed: 5 + Math.random() * 10,
                offset: Math.random() * Math.PI * 2
            });

            this.group.add(smoke);
        }
    }

    createSmokeTexture() {
        const canvas = document.createElement('canvas');
        canvas.width = 64;
        canvas.height = 64;
        const ctx = canvas.getContext('2d');

        // Create gradient circle
        const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
        gradient.addColorStop(0, 'rgba(100, 100, 100, 1)');
        gradient.addColorStop(0.5, 'rgba(80, 80, 80, 0.5)');
        gradient.addColorStop(1, 'rgba(60, 60, 60, 0)');

        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, 64, 64);

        const texture = new THREE.CanvasTexture(canvas);
        return texture;
    }

    createBurntTrees() {
        const radius = this.data.radius;

        for (let i = 0; i < 15; i++) {
            const angle = Math.random() * Math.PI * 2;
            const distance = radius * (0.5 + Math.random() * 0.5);
            const x = Math.cos(angle) * distance;
            const z = Math.sin(angle) * distance;

            this.createBurntTree(x, z);
        }
    }

    createBurntTree(x, z) {
        const tree = new THREE.Group();
        const groundY = this.getLocalHeight(x, z);
        const scale = 0.5 + Math.random() * 0.5;

        const burntMaterial = new THREE.MeshStandardMaterial({
            color: 0x1a1008,
            roughness: 1.0
        });

        // Trunk (tilted)
        const trunkGeometry = new THREE.CylinderGeometry(0.2 * scale, 0.4 * scale, 5 * scale, 6);
        const trunk = new THREE.Mesh(trunkGeometry, burntMaterial);
        trunk.position.y = groundY + 2.5 * scale;
        trunk.rotation.x = (Math.random() - 0.5) * 0.3;
        trunk.rotation.z = (Math.random() - 0.5) * 0.3;
        trunk.castShadow = true;
        tree.add(trunk);

        // Broken branches
        for (let i = 0; i < 3; i++) {
            const branchGeometry = new THREE.CylinderGeometry(0.05 * scale, 0.1 * scale, 2 * scale, 4);
            const branch = new THREE.Mesh(branchGeometry, burntMaterial);
            branch.position.set(
                (Math.random() - 0.5) * scale,
                groundY + (2 + i * 1.5) * scale,
                (Math.random() - 0.5) * scale
            );
            branch.rotation.set(
                Math.random() * Math.PI / 3,
                Math.random() * Math.PI * 2,
                Math.random() * Math.PI / 3
            );
            tree.add(branch);
        }

        tree.position.set(x, 0, z);
        this.group.add(tree);
    }

    createLighting() {
        const groundY = this.getLocalHeight(0, 0);

        // Main lava light
        const lavaLight = new THREE.PointLight(0xff4400, 2, 200);
        lavaLight.position.set(0, groundY + 10, 0);
        this.lights.push(lavaLight);
        this.group.add(lavaLight);

        // Secondary glow lights
        for (let i = 0; i < 4; i++) {
            const angle = (i / 4) * Math.PI * 2;
            const x = Math.cos(angle) * 30;
            const z = Math.sin(angle) * 30;

            const light = new THREE.PointLight(0xff6600, 0.5, 100);
            light.position.set(x, groundY + 5, z);
            this.lights.push(light);
            this.group.add(light);
        }
    }

    getLocalHeight(localX, localZ) {
        const worldX = this.data.position.x + localX;
        const worldZ = this.data.position.z + localZ;
        return this.terrainManager.getHeightAt(worldX, worldZ);
    }

    update(deltaTime) {
        this.time += deltaTime;

        // Animate lava
        if (this.lavaMesh) {
            // Pulsing emissive
            const pulse = Math.sin(this.time * 2) * 0.3 + 0.7;
            this.lavaMesh.material.emissiveIntensity = 1.5 + pulse;
        }

        // Animate lava glow
        if (this.lavaGlow) {
            const glowPulse = Math.sin(this.time * 1.5) * 0.1 + 0.3;
            this.lavaGlow.material.opacity = glowPulse;
        }

        // Animate smoke particles
        for (const particle of this.smokeParticles) {
            particle.sprite.position.y = particle.baseY +
                Math.sin(this.time * particle.speed + particle.offset) * 10;
            particle.sprite.material.opacity = 0.3 + Math.sin(this.time + particle.offset) * 0.1;
            particle.sprite.material.rotation += deltaTime * 0.5;
        }

        // Animate lights
        for (let i = 0; i < this.lights.length; i++) {
            const light = this.lights[i];
            const flicker = 0.8 + Math.sin(this.time * 10 + i) * 0.2;
            light.intensity = light.userData?.baseIntensity || light.intensity;
            if (!light.userData?.baseIntensity) {
                light.userData = { baseIntensity: light.intensity };
            }
            light.intensity = light.userData.baseIntensity * flicker;
        }
    }

    dispose() {
        this.scene.remove(this.group);
    }
}
