/**
 * AncientTemple - Boss area landmark with mystical atmosphere
 */

import * as THREE from 'three';

export class AncientTemple {
    constructor(scene, terrainManager, data) {
        this.scene = scene;
        this.terrainManager = terrainManager;
        this.data = data;

        this.group = new THREE.Group();
        this.floatingRunes = [];
        this.lights = [];
        this.time = 0;
    }

    async build() {
        const { position, radius } = this.data;

        // Create main temple structure
        this.createMainTemple();

        // Create entrance stairs
        this.createStairs();

        // Create mystical pillars with runes
        this.createRunePillars();

        // Create altar area
        this.createAltar();

        // Create floating magical runes
        this.createFloatingRunes();

        // Create mystical lighting
        this.createLighting();

        // Create guardian statues
        this.createGuardianStatues();

        // Position the group
        this.group.position.set(position.x, 0, position.z);

        this.scene.add(this.group);

        return this;
    }

    createMainTemple() {
        const groundY = this.getLocalHeight(0, 0);

        const templeMaterial = new THREE.MeshStandardMaterial({
            color: 0x4a4a5a,
            roughness: 0.7
        });

        const goldMaterial = new THREE.MeshStandardMaterial({
            color: 0xd4af37,
            roughness: 0.3,
            metalness: 0.8
        });

        // Temple base platform
        const baseGeometry = new THREE.BoxGeometry(60, 5, 60);
        const base = new THREE.Mesh(baseGeometry, templeMaterial);
        base.position.y = groundY + 2.5;
        base.castShadow = true;
        base.receiveShadow = true;
        this.group.add(base);

        // Second tier
        const tier2Geometry = new THREE.BoxGeometry(45, 4, 45);
        const tier2 = new THREE.Mesh(tier2Geometry, templeMaterial);
        tier2.position.y = groundY + 7;
        tier2.castShadow = true;
        this.group.add(tier2);

        // Temple walls
        const wallHeight = 20;
        const wallThickness = 3;
        const wallWidth = 35;

        // Back wall
        const backWallGeom = new THREE.BoxGeometry(wallWidth, wallHeight, wallThickness);
        const backWall = new THREE.Mesh(backWallGeom, templeMaterial);
        backWall.position.set(0, groundY + 9 + wallHeight / 2, -16);
        backWall.castShadow = true;
        this.group.add(backWall);

        // Side walls
        [-1, 1].forEach(side => {
            const sideWallGeom = new THREE.BoxGeometry(wallThickness, wallHeight, 30);
            const sideWall = new THREE.Mesh(sideWallGeom, templeMaterial);
            sideWall.position.set(side * 17, groundY + 9 + wallHeight / 2, 0);
            sideWall.castShadow = true;
            this.group.add(sideWall);
        });

        // Roof
        const roofGeometry = new THREE.ConeGeometry(30, 15, 4);
        const roof = new THREE.Mesh(roofGeometry, templeMaterial);
        roof.position.y = groundY + 9 + wallHeight + 7.5;
        roof.rotation.y = Math.PI / 4;
        roof.castShadow = true;
        this.group.add(roof);

        // Golden spire
        const spireGeom = new THREE.ConeGeometry(2, 10, 8);
        const spire = new THREE.Mesh(spireGeom, goldMaterial);
        spire.position.y = groundY + 9 + wallHeight + 15 + 5;
        this.group.add(spire);

        // Decorative pillars at entrance
        [-1, 1].forEach(side => {
            const pillarGeom = new THREE.CylinderGeometry(2, 2.5, 25, 8);
            const pillar = new THREE.Mesh(pillarGeom, templeMaterial);
            pillar.position.set(side * 12, groundY + 9 + 12.5, 20);
            pillar.castShadow = true;
            this.group.add(pillar);

            // Pillar capital
            const capitalGeom = new THREE.BoxGeometry(6, 2, 6);
            const capital = new THREE.Mesh(capitalGeom, goldMaterial);
            capital.position.set(side * 12, groundY + 9 + 26, 20);
            this.group.add(capital);
        });
    }

    createStairs() {
        const groundY = this.getLocalHeight(0, 30);

        const stairMaterial = new THREE.MeshStandardMaterial({
            color: 0x5a5a6a,
            roughness: 0.8
        });

        // Create steps leading up to temple
        const stepCount = 10;
        const stepHeight = 0.9;
        const stepDepth = 3;
        const stepWidth = 25;

        for (let i = 0; i < stepCount; i++) {
            const stepGeom = new THREE.BoxGeometry(stepWidth, stepHeight, stepDepth);
            const step = new THREE.Mesh(stepGeom, stairMaterial);
            step.position.set(
                0,
                groundY + stepHeight / 2 + i * stepHeight,
                30 - i * stepDepth
            );
            step.castShadow = true;
            step.receiveShadow = true;
            this.group.add(step);
        }
    }

    createRunePillars() {
        const groundY = this.getLocalHeight(0, 0);

        const stoneMaterial = new THREE.MeshStandardMaterial({
            color: 0x3a3a4a,
            roughness: 0.9
        });

        const runeMaterial = new THREE.MeshBasicMaterial({
            color: 0x00ffff,
            transparent: true,
            opacity: 0.8
        });

        // Circle of rune pillars around altar
        const pillarCount = 6;
        const radius = 25;

        for (let i = 0; i < pillarCount; i++) {
            const angle = (i / pillarCount) * Math.PI * 2;
            const x = Math.cos(angle) * radius;
            const z = Math.sin(angle) * radius;
            const pillarY = this.getLocalHeight(x, z);

            // Pillar
            const pillarGeom = new THREE.CylinderGeometry(1.5, 2, 15, 6);
            const pillar = new THREE.Mesh(pillarGeom, stoneMaterial);
            pillar.position.set(x, pillarY + 7.5, z);
            pillar.castShadow = true;
            this.group.add(pillar);

            // Glowing rune on pillar
            const runeGeom = new THREE.PlaneGeometry(2, 3);
            const rune = new THREE.Mesh(runeGeom, runeMaterial.clone());
            rune.position.set(x, pillarY + 10, z);
            rune.lookAt(0, pillarY + 10, 0);
            this.group.add(rune);

            // Crystal on top
            const crystalGeom = new THREE.OctahedronGeometry(1, 0);
            const crystalMaterial = new THREE.MeshStandardMaterial({
                color: 0x00ffff,
                emissive: 0x004444,
                emissiveIntensity: 0.5,
                transparent: true,
                opacity: 0.8
            });
            const crystal = new THREE.Mesh(crystalGeom, crystalMaterial);
            crystal.position.set(x, pillarY + 16, z);
            this.floatingRunes.push({ mesh: crystal, baseY: pillarY + 16, angle: angle });
            this.group.add(crystal);

            // Light from crystal
            const light = new THREE.PointLight(0x00ffff, 0.5, 20);
            light.position.set(x, pillarY + 16, z);
            this.lights.push(light);
            this.group.add(light);
        }
    }

    createAltar() {
        const groundY = this.getLocalHeight(0, -10);

        const altarMaterial = new THREE.MeshStandardMaterial({
            color: 0x2a2a3a,
            roughness: 0.6
        });

        const glowMaterial = new THREE.MeshStandardMaterial({
            color: 0x8800ff,
            emissive: 0x4400aa,
            emissiveIntensity: 0.8
        });

        // Altar base
        const baseGeom = new THREE.CylinderGeometry(5, 6, 2, 8);
        const base = new THREE.Mesh(baseGeom, altarMaterial);
        base.position.set(0, groundY + 10, -10);
        base.castShadow = true;
        this.group.add(base);

        // Altar top
        const topGeom = new THREE.CylinderGeometry(4, 4.5, 1, 8);
        const top = new THREE.Mesh(topGeom, altarMaterial);
        top.position.set(0, groundY + 11.5, -10);
        this.group.add(top);

        // Mystical orb on altar
        const orbGeom = new THREE.SphereGeometry(1.5, 32, 32);
        const orb = new THREE.Mesh(orbGeom, glowMaterial);
        orb.position.set(0, groundY + 13.5, -10);
        this.floatingRunes.push({ mesh: orb, baseY: groundY + 13.5, angle: 0, isOrb: true });
        this.group.add(orb);

        // Orb light
        const orbLight = new THREE.PointLight(0x8800ff, 1, 50);
        orbLight.position.set(0, groundY + 13.5, -10);
        this.lights.push(orbLight);
        this.group.add(orbLight);
    }

    createFloatingRunes() {
        const groundY = this.getLocalHeight(0, 0);

        // Create floating magical runes around the temple
        const runeTexture = this.createRuneTexture();

        for (let i = 0; i < 10; i++) {
            const runeMaterial = new THREE.SpriteMaterial({
                map: runeTexture,
                transparent: true,
                opacity: 0.6,
                color: new THREE.Color().setHSL(0.5 + Math.random() * 0.2, 1, 0.5)
            });

            const rune = new THREE.Sprite(runeMaterial);
            rune.scale.set(3, 3, 1);

            const angle = Math.random() * Math.PI * 2;
            const distance = 10 + Math.random() * 30;
            const x = Math.cos(angle) * distance;
            const z = Math.sin(angle) * distance;
            const y = groundY + 15 + Math.random() * 20;

            rune.position.set(x, y, z);

            this.floatingRunes.push({
                mesh: rune,
                baseY: y,
                angle: angle,
                speed: 0.5 + Math.random(),
                orbitRadius: distance
            });

            this.group.add(rune);
        }
    }

    createRuneTexture() {
        const canvas = document.createElement('canvas');
        canvas.width = 64;
        canvas.height = 64;
        const ctx = canvas.getContext('2d');

        // Create glowing rune shape
        ctx.fillStyle = 'rgba(0, 255, 255, 0.8)';
        ctx.beginPath();
        ctx.moveTo(32, 5);
        ctx.lineTo(50, 25);
        ctx.lineTo(45, 55);
        ctx.lineTo(32, 45);
        ctx.lineTo(19, 55);
        ctx.lineTo(14, 25);
        ctx.closePath();
        ctx.fill();

        // Inner glow
        ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
        ctx.beginPath();
        ctx.arc(32, 32, 10, 0, Math.PI * 2);
        ctx.fill();

        const texture = new THREE.CanvasTexture(canvas);
        return texture;
    }

    createGuardianStatues() {
        const groundY = this.getLocalHeight(0, 0);

        const stoneMaterial = new THREE.MeshStandardMaterial({
            color: 0x3a3a4a,
            roughness: 0.9
        });

        // Two guardian statues at entrance
        [-1, 1].forEach(side => {
            const statue = new THREE.Group();

            // Body
            const bodyGeom = new THREE.CylinderGeometry(2, 2.5, 8, 8);
            const body = new THREE.Mesh(bodyGeom, stoneMaterial);
            body.position.y = 4;
            statue.add(body);

            // Head
            const headGeom = new THREE.SphereGeometry(2, 8, 8);
            const head = new THREE.Mesh(headGeom, stoneMaterial);
            head.position.y = 9;
            head.scale.y = 1.2;
            statue.add(head);

            // Arms
            [-1, 1].forEach(armSide => {
                const armGeom = new THREE.CylinderGeometry(0.5, 0.7, 5, 6);
                const arm = new THREE.Mesh(armGeom, stoneMaterial);
                arm.position.set(armSide * 2.5, 5, 0);
                arm.rotation.z = armSide * 0.3;
                statue.add(arm);
            });

            // Glowing eyes
            const eyeMaterial = new THREE.MeshBasicMaterial({
                color: 0xff0000,
                transparent: true,
                opacity: 0.8
            });

            [-0.5, 0.5].forEach(eyeSide => {
                const eyeGeom = new THREE.SphereGeometry(0.3, 8, 8);
                const eye = new THREE.Mesh(eyeGeom, eyeMaterial);
                eye.position.set(eyeSide, 9.5, 1.8);
                statue.add(eye);
            });

            statue.position.set(side * 20, groundY + 9, 25);
            statue.castShadow = true;
            this.group.add(statue);
        });
    }

    createLighting() {
        const groundY = this.getLocalHeight(0, 0);

        // Ambient mystical glow
        const ambientLight = new THREE.PointLight(0x4400ff, 0.3, 100);
        ambientLight.position.set(0, groundY + 20, 0);
        this.lights.push(ambientLight);
        this.group.add(ambientLight);
    }

    getLocalHeight(localX, localZ) {
        const worldX = this.data.position.x + localX;
        const worldZ = this.data.position.z + localZ;
        return this.terrainManager.getHeightAt(worldX, worldZ);
    }

    update(deltaTime) {
        this.time += deltaTime;

        // Animate floating runes and crystals
        for (const item of this.floatingRunes) {
            if (item.isOrb) {
                // Orb pulses
                const scale = 1 + Math.sin(this.time * 2) * 0.1;
                item.mesh.scale.setScalar(scale * 1.5);
            } else if (item.orbitRadius) {
                // Floating runes orbit
                const newAngle = item.angle + this.time * item.speed * 0.1;
                item.mesh.position.x = Math.cos(newAngle) * item.orbitRadius;
                item.mesh.position.z = Math.sin(newAngle) * item.orbitRadius;
                item.mesh.position.y = item.baseY + Math.sin(this.time * item.speed) * 3;
            } else {
                // Crystals bob up and down
                item.mesh.position.y = item.baseY + Math.sin(this.time * 2 + item.angle) * 0.5;
                item.mesh.rotation.y += deltaTime;
            }
        }

        // Animate lights
        for (const light of this.lights) {
            const flicker = 0.8 + Math.sin(this.time * 3 + Math.random()) * 0.2;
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
