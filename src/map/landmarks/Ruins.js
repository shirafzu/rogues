/**
 * Ruins - Forgotten ruins landmark
 */

import * as THREE from 'three';

export class Ruins {
    constructor(scene, terrainManager, data) {
        this.scene = scene;
        this.terrainManager = terrainManager;
        this.data = data;

        this.group = new THREE.Group();
    }

    async build() {
        const { position, radius } = this.data;

        // Create ruined structures
        this.createRuinedBuildings();

        // Create broken pillars
        this.createPillars();

        // Create scattered debris
        this.createDebris();

        // Create overgrown vegetation
        this.createVegetation();

        // Create treasure chests
        this.createTreasureChests();

        // Position the group
        this.group.position.set(position.x, 0, position.z);

        this.scene.add(this.group);

        return this;
    }

    createRuinedBuildings() {
        const stoneMaterial = new THREE.MeshStandardMaterial({
            color: 0x7a7a6a,
            roughness: 0.95
        });

        const mossyMaterial = new THREE.MeshStandardMaterial({
            color: 0x5a6a5a,
            roughness: 0.9
        });

        // Main ruined structure
        this.createRuinedWall({ x: 0, z: 0 }, { width: 40, height: 15, depth: 3 }, stoneMaterial);
        this.createRuinedWall({ x: -20, z: -20 }, { width: 3, height: 12, depth: 40 }, mossyMaterial);
        this.createRuinedWall({ x: 20, z: -20 }, { width: 3, height: 10, depth: 40 }, stoneMaterial);

        // Collapsed tower
        this.createCollapsedTower({ x: -30, z: 30 });

        // Ruined archway
        this.createArchway({ x: 0, z: -50 });
    }

    createRuinedWall(pos, size, material) {
        const groundY = this.getLocalHeight(pos.x, pos.z);

        // Create wall with chunks missing
        const segments = Math.floor(size.width / 5);

        for (let i = 0; i < segments; i++) {
            // Skip some segments for ruined effect
            if (Math.random() < 0.3) continue;

            const segmentWidth = size.width / segments;
            const segmentHeight = size.height * (0.4 + Math.random() * 0.6);
            const offsetX = (i - segments / 2) * segmentWidth;

            const segGeometry = new THREE.BoxGeometry(
                segmentWidth * 0.9,
                segmentHeight,
                size.depth
            );

            const segment = new THREE.Mesh(segGeometry, material);
            segment.position.set(
                pos.x + offsetX,
                groundY + segmentHeight / 2,
                pos.z
            );
            segment.castShadow = true;
            segment.receiveShadow = true;
            this.group.add(segment);
        }
    }

    createCollapsedTower(pos) {
        const groundY = this.getLocalHeight(pos.x, pos.z);

        const stoneMaterial = new THREE.MeshStandardMaterial({
            color: 0x6a6a5a,
            roughness: 0.95
        });

        // Standing part of tower
        const standingGeometry = new THREE.CylinderGeometry(8, 10, 20, 8, 1, true,
            0, Math.PI * 1.5); // Partial cylinder
        const standing = new THREE.Mesh(standingGeometry, stoneMaterial);
        standing.position.set(pos.x, groundY + 10, pos.z);
        standing.castShadow = true;
        this.group.add(standing);

        // Collapsed rubble
        for (let i = 0; i < 15; i++) {
            const rubbleSize = 2 + Math.random() * 4;
            const rubbleGeom = new THREE.BoxGeometry(rubbleSize, rubbleSize * 0.5, rubbleSize);
            const rubble = new THREE.Mesh(rubbleGeom, stoneMaterial);

            const angle = Math.random() * Math.PI * 2;
            const distance = 5 + Math.random() * 15;
            const rx = pos.x + Math.cos(angle) * distance;
            const rz = pos.z + Math.sin(angle) * distance;
            const ry = this.getLocalHeight(rx, rz);

            rubble.position.set(rx, ry + rubbleSize * 0.25, rz);
            rubble.rotation.set(
                Math.random() * 0.5,
                Math.random() * Math.PI,
                Math.random() * 0.5
            );
            rubble.castShadow = true;
            this.group.add(rubble);
        }
    }

    createArchway(pos) {
        const groundY = this.getLocalHeight(pos.x, pos.z);

        const stoneMaterial = new THREE.MeshStandardMaterial({
            color: 0x7a7a6a,
            roughness: 0.9
        });

        // Left pillar
        const pillarGeom = new THREE.BoxGeometry(4, 15, 4);
        const leftPillar = new THREE.Mesh(pillarGeom, stoneMaterial);
        leftPillar.position.set(pos.x - 8, groundY + 7.5, pos.z);
        leftPillar.castShadow = true;
        this.group.add(leftPillar);

        // Right pillar
        const rightPillar = new THREE.Mesh(pillarGeom, stoneMaterial);
        rightPillar.position.set(pos.x + 8, groundY + 7.5, pos.z);
        rightPillar.castShadow = true;
        this.group.add(rightPillar);

        // Arch top (partially collapsed)
        const archGeom = new THREE.BoxGeometry(20, 3, 4);
        const arch = new THREE.Mesh(archGeom, stoneMaterial);
        arch.position.set(pos.x - 2, groundY + 14, pos.z);
        arch.rotation.z = 0.1; // Slightly tilted
        arch.castShadow = true;
        this.group.add(arch);
    }

    createPillars() {
        const radius = this.data.radius * 0.6;

        const pillarMaterial = new THREE.MeshStandardMaterial({
            color: 0x8a8a7a,
            roughness: 0.85
        });

        // Create circle of pillars (some fallen)
        for (let i = 0; i < 8; i++) {
            const angle = (i / 8) * Math.PI * 2;
            const x = Math.cos(angle) * radius * 0.5;
            const z = Math.sin(angle) * radius * 0.5;
            const groundY = this.getLocalHeight(x, z);

            const height = 8 + Math.random() * 4;
            const pillarGeom = new THREE.CylinderGeometry(1.5, 2, height, 8);

            const pillar = new THREE.Mesh(pillarGeom, pillarMaterial);

            if (Math.random() < 0.4) {
                // Fallen pillar
                pillar.position.set(x, groundY + 1, z);
                pillar.rotation.z = Math.PI / 2;
                pillar.rotation.y = angle;
            } else {
                // Standing pillar
                pillar.position.set(x, groundY + height / 2, z);

                // Add capital
                const capitalGeom = new THREE.BoxGeometry(4, 1.5, 4);
                const capital = new THREE.Mesh(capitalGeom, pillarMaterial);
                capital.position.set(x, groundY + height + 0.75, z);
                this.group.add(capital);
            }

            pillar.castShadow = true;
            this.group.add(pillar);
        }
    }

    createDebris() {
        const radius = this.data.radius;

        const stoneMaterial = new THREE.MeshStandardMaterial({
            color: 0x6a6a5a,
            roughness: 1.0
        });

        // Scattered stone debris
        for (let i = 0; i < 50; i++) {
            const angle = Math.random() * Math.PI * 2;
            const distance = Math.random() * radius * 0.8;
            const x = Math.cos(angle) * distance;
            const z = Math.sin(angle) * distance;
            const groundY = this.getLocalHeight(x, z);

            const size = 0.5 + Math.random() * 2;
            const debrisGeom = new THREE.DodecahedronGeometry(size, 0);
            const debris = new THREE.Mesh(debrisGeom, stoneMaterial);

            debris.position.set(x, groundY + size * 0.3, z);
            debris.rotation.set(
                Math.random() * Math.PI,
                Math.random() * Math.PI,
                Math.random() * Math.PI
            );
            debris.castShadow = true;
            this.group.add(debris);
        }
    }

    createVegetation() {
        const radius = this.data.radius;

        // Vines on walls (simplified as green boxes)
        const vineMaterial = new THREE.MeshStandardMaterial({
            color: 0x2a5a2a,
            roughness: 0.9
        });

        // Moss patches
        for (let i = 0; i < 20; i++) {
            const x = (Math.random() - 0.5) * radius;
            const z = (Math.random() - 0.5) * radius;
            const groundY = this.getLocalHeight(x, z);

            const mossGeom = new THREE.CircleGeometry(2 + Math.random() * 3, 8);
            const moss = new THREE.Mesh(mossGeom, vineMaterial);
            moss.rotation.x = -Math.PI / 2;
            moss.position.set(x, groundY + 0.1, z);
            this.group.add(moss);
        }

        // Overgrown bushes
        for (let i = 0; i < 15; i++) {
            const x = (Math.random() - 0.5) * radius;
            const z = (Math.random() - 0.5) * radius;
            const groundY = this.getLocalHeight(x, z);

            const bushGeom = new THREE.SphereGeometry(1.5 + Math.random(), 8, 6);
            const bushMaterial = new THREE.MeshStandardMaterial({
                color: new THREE.Color().setHSL(0.3, 0.5, 0.25 + Math.random() * 0.1)
            });
            const bush = new THREE.Mesh(bushGeom, bushMaterial);
            bush.position.set(x, groundY + 1, z);
            bush.scale.y = 0.6;
            bush.castShadow = true;
            this.group.add(bush);
        }
    }

    createTreasureChests() {
        // Create a few treasure chest locations
        const chestPositions = [
            { x: -25, z: 25 },
            { x: 30, z: -30 },
            { x: 0, z: 40 }
        ];

        const woodMaterial = new THREE.MeshStandardMaterial({
            color: 0x5a3a1a,
            roughness: 0.8
        });

        const metalMaterial = new THREE.MeshStandardMaterial({
            color: 0x8a7a2a,
            roughness: 0.5,
            metalness: 0.5
        });

        chestPositions.forEach(pos => {
            const chest = new THREE.Group();
            const groundY = this.getLocalHeight(pos.x, pos.z);

            // Chest body
            const bodyGeom = new THREE.BoxGeometry(3, 2, 2);
            const body = new THREE.Mesh(bodyGeom, woodMaterial);
            body.position.y = 1;
            chest.add(body);

            // Chest lid
            const lidGeom = new THREE.BoxGeometry(3.2, 0.5, 2.2);
            const lid = new THREE.Mesh(lidGeom, woodMaterial);
            lid.position.y = 2.25;
            chest.add(lid);

            // Metal bands
            const bandGeom = new THREE.BoxGeometry(3.3, 0.2, 2.3);
            const band1 = new THREE.Mesh(bandGeom, metalMaterial);
            band1.position.y = 1;
            chest.add(band1);

            const band2 = band1.clone();
            band2.position.y = 2.25;
            chest.add(band2);

            chest.position.set(pos.x, groundY, pos.z);
            chest.rotation.y = Math.random() * Math.PI * 2;
            chest.userData = { type: 'treasure', lootTier: this.data.lootTier || 'medium' };

            this.group.add(chest);
        });
    }

    getLocalHeight(localX, localZ) {
        const worldX = this.data.position.x + localX;
        const worldZ = this.data.position.z + localZ;
        return this.terrainManager.getHeightAt(worldX, worldZ);
    }

    update(deltaTime) {
        // Could animate flickering torches, floating particles, etc.
    }

    dispose() {
        this.scene.remove(this.group);
    }
}
