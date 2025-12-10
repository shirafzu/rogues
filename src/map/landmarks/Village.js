/**
 * Village - Fantasy village landmark
 */

import * as THREE from 'three';

export class Village {
    constructor(scene, terrainManager, data) {
        this.scene = scene;
        this.terrainManager = terrainManager;
        this.data = data;

        this.group = new THREE.Group();
        this.buildings = [];
        this.decorations = [];
    }

    async build() {
        const { position, radius, name } = this.data;

        // Create village center (well/plaza)
        this.createPlaza();

        // Create buildings
        this.createBuildings();

        // Create decorations (fences, carts, etc.)
        this.createDecorations();

        // Create trees around village
        this.createTrees();

        // Position the group
        this.group.position.set(position.x, 0, position.z);

        this.scene.add(this.group);

        return this;
    }

    createPlaza() {
        // Central well
        const wellGroup = new THREE.Group();

        // Well base
        const baseGeometry = new THREE.CylinderGeometry(3, 3.5, 1.5, 12);
        const stoneMaterial = new THREE.MeshStandardMaterial({
            color: 0x808080,
            roughness: 0.9
        });
        const base = new THREE.Mesh(baseGeometry, stoneMaterial);
        base.position.y = this.getLocalHeight(0, 0) + 0.75;
        wellGroup.add(base);

        // Well roof supports
        const supportMaterial = new THREE.MeshStandardMaterial({
            color: 0x4a3728,
            roughness: 0.8
        });

        for (let i = 0; i < 4; i++) {
            const angle = (i / 4) * Math.PI * 2;
            const supportGeometry = new THREE.CylinderGeometry(0.15, 0.15, 4, 6);
            const support = new THREE.Mesh(supportGeometry, supportMaterial);
            support.position.set(
                Math.cos(angle) * 2,
                this.getLocalHeight(0, 0) + 3.5,
                Math.sin(angle) * 2
            );
            support.castShadow = true;
            wellGroup.add(support);
        }

        // Well roof
        const roofGeometry = new THREE.ConeGeometry(4, 2, 4);
        const roofMaterial = new THREE.MeshStandardMaterial({
            color: 0x8B4513,
            roughness: 0.9
        });
        const roof = new THREE.Mesh(roofGeometry, roofMaterial);
        roof.position.y = this.getLocalHeight(0, 0) + 6;
        roof.rotation.y = Math.PI / 4;
        roof.castShadow = true;
        wellGroup.add(roof);

        this.group.add(wellGroup);
    }

    createBuildings() {
        const buildingTypes = this.data.buildings || ['inn', 'shop', 'houses'];
        const radius = this.data.radius || 200;

        // Inn (larger building)
        if (buildingTypes.includes('inn')) {
            this.createBuilding(
                { x: -50, z: -40 },
                { width: 25, height: 12, depth: 20 },
                0x8B4513, // Brown
                'inn'
            );
        }

        // Shop
        if (buildingTypes.includes('shop')) {
            this.createBuilding(
                { x: 60, z: -30 },
                { width: 15, height: 8, depth: 12 },
                0x6B4423,
                'shop'
            );
        }

        // Houses
        if (buildingTypes.includes('houses')) {
            const housePositions = [
                { x: -60, z: 50 },
                { x: 40, z: 60 },
                { x: -30, z: -80 },
                { x: 80, z: 20 },
                { x: -80, z: -20 }
            ];

            housePositions.forEach((pos, i) => {
                const size = {
                    width: 10 + Math.random() * 5,
                    height: 6 + Math.random() * 3,
                    depth: 10 + Math.random() * 5
                };
                this.createBuilding(pos, size, 0x8B7355, `house_${i}`);
            });
        }
    }

    createBuilding(localPos, size, color, name) {
        const building = new THREE.Group();
        const groundY = this.getLocalHeight(localPos.x, localPos.z);

        // Main structure
        const wallMaterial = new THREE.MeshStandardMaterial({
            color: color,
            roughness: 0.9
        });

        const wallGeometry = new THREE.BoxGeometry(size.width, size.height, size.depth);
        const walls = new THREE.Mesh(wallGeometry, wallMaterial);
        walls.position.y = groundY + size.height / 2;
        walls.castShadow = true;
        walls.receiveShadow = true;
        building.add(walls);

        // Roof
        const roofMaterial = new THREE.MeshStandardMaterial({
            color: 0x4a3020,
            roughness: 0.9
        });

        const roofGeometry = new THREE.ConeGeometry(
            Math.max(size.width, size.depth) * 0.8,
            size.height * 0.6,
            4
        );
        const roof = new THREE.Mesh(roofGeometry, roofMaterial);
        roof.position.y = groundY + size.height + (size.height * 0.6) / 2;
        roof.rotation.y = Math.PI / 4;
        roof.castShadow = true;
        building.add(roof);

        // Door
        const doorGeometry = new THREE.BoxGeometry(2, 4, 0.3);
        const doorMaterial = new THREE.MeshStandardMaterial({ color: 0x3a2010 });
        const door = new THREE.Mesh(doorGeometry, doorMaterial);
        door.position.set(0, groundY + 2, size.depth / 2 + 0.1);
        building.add(door);

        // Windows
        const windowMaterial = new THREE.MeshStandardMaterial({
            color: 0xffffaa,
            emissive: 0x333300,
            emissiveIntensity: 0.3
        });

        [-1, 1].forEach(side => {
            const windowGeom = new THREE.BoxGeometry(1.5, 2, 0.2);
            const windowMesh = new THREE.Mesh(windowGeom, windowMaterial);
            windowMesh.position.set(
                side * size.width * 0.3,
                groundY + size.height * 0.6,
                size.depth / 2 + 0.1
            );
            building.add(windowMesh);
        });

        building.position.set(localPos.x, 0, localPos.z);
        building.userData = { type: 'building', name: name };

        this.buildings.push(building);
        this.group.add(building);
    }

    createDecorations() {
        // Wooden fences
        this.createFences();

        // Carts
        this.createCart({ x: 30, z: -60 });

        // Barrels
        this.createBarrels({ x: -40, z: 30 });

        // Lamp posts
        this.createLampPosts();
    }

    createFences() {
        const fenceMaterial = new THREE.MeshStandardMaterial({
            color: 0x6B4423,
            roughness: 0.9
        });

        // Create fence sections around village perimeter
        const radius = this.data.radius * 0.8;
        const segments = 12;

        for (let i = 0; i < segments; i++) {
            const angle1 = (i / segments) * Math.PI * 2;
            const angle2 = ((i + 1) / segments) * Math.PI * 2;

            // Skip some sections for entrances
            if (i % 3 === 0) continue;

            const x1 = Math.cos(angle1) * radius;
            const z1 = Math.sin(angle1) * radius;
            const x2 = Math.cos(angle2) * radius;
            const z2 = Math.sin(angle2) * radius;

            const midX = (x1 + x2) / 2;
            const midZ = (z1 + z2) / 2;
            const length = Math.sqrt(Math.pow(x2 - x1, 2) + Math.pow(z2 - z1, 2));
            const angle = Math.atan2(z2 - z1, x2 - x1);

            const fenceGeometry = new THREE.BoxGeometry(length, 2, 0.3);
            const fence = new THREE.Mesh(fenceGeometry, fenceMaterial);
            fence.position.set(midX, this.getLocalHeight(midX, midZ) + 1, midZ);
            fence.rotation.y = -angle;
            fence.castShadow = true;
            this.group.add(fence);
        }
    }

    createCart(pos) {
        const cart = new THREE.Group();
        const groundY = this.getLocalHeight(pos.x, pos.z);

        const woodMaterial = new THREE.MeshStandardMaterial({
            color: 0x8B4513,
            roughness: 0.9
        });

        // Cart body
        const bodyGeometry = new THREE.BoxGeometry(4, 1.5, 2.5);
        const body = new THREE.Mesh(bodyGeometry, woodMaterial);
        body.position.y = groundY + 1.5;
        cart.add(body);

        // Wheels
        const wheelGeometry = new THREE.CylinderGeometry(0.8, 0.8, 0.3, 16);
        const wheelMaterial = new THREE.MeshStandardMaterial({ color: 0x4a3020 });

        [-1.5, 1.5].forEach(xOffset => {
            const wheel = new THREE.Mesh(wheelGeometry, wheelMaterial);
            wheel.rotation.z = Math.PI / 2;
            wheel.position.set(xOffset, groundY + 0.8, 1.5);
            cart.add(wheel);

            const wheel2 = wheel.clone();
            wheel2.position.z = -1.5;
            cart.add(wheel2);
        });

        cart.position.set(pos.x, 0, pos.z);
        cart.rotation.y = Math.random() * Math.PI;
        this.group.add(cart);
    }

    createBarrels(pos) {
        const barrelMaterial = new THREE.MeshStandardMaterial({
            color: 0x8B4513,
            roughness: 0.8
        });

        for (let i = 0; i < 5; i++) {
            const offsetX = (Math.random() - 0.5) * 10;
            const offsetZ = (Math.random() - 0.5) * 10;
            const localX = pos.x + offsetX;
            const localZ = pos.z + offsetZ;
            const groundY = this.getLocalHeight(localX, localZ);

            const barrelGeometry = new THREE.CylinderGeometry(1, 1.2, 2, 12);
            const barrel = new THREE.Mesh(barrelGeometry, barrelMaterial);
            barrel.position.set(localX, groundY + 1, localZ);
            barrel.castShadow = true;
            this.group.add(barrel);
        }
    }

    createLampPosts() {
        const positions = [
            { x: 20, z: 20 },
            { x: -20, z: 20 },
            { x: 20, z: -20 },
            { x: -20, z: -20 }
        ];

        positions.forEach(pos => {
            this.createLampPost(pos);
        });
    }

    createLampPost(pos) {
        const post = new THREE.Group();
        const groundY = this.getLocalHeight(pos.x, pos.z);

        const poleMaterial = new THREE.MeshStandardMaterial({
            color: 0x3a3a3a,
            roughness: 0.7,
            metalness: 0.3
        });

        // Pole
        const poleGeometry = new THREE.CylinderGeometry(0.15, 0.2, 5, 8);
        const pole = new THREE.Mesh(poleGeometry, poleMaterial);
        pole.position.y = groundY + 2.5;
        post.add(pole);

        // Lamp
        const lampGeometry = new THREE.DodecahedronGeometry(0.5, 0);
        const lampMaterial = new THREE.MeshStandardMaterial({
            color: 0xffdd88,
            emissive: 0xffaa44,
            emissiveIntensity: 0.5
        });
        const lamp = new THREE.Mesh(lampGeometry, lampMaterial);
        lamp.position.y = groundY + 5.2;
        post.add(lamp);

        // Point light
        const light = new THREE.PointLight(0xffaa44, 0.5, 30);
        light.position.y = groundY + 5.2;
        post.add(light);

        post.position.set(pos.x, 0, pos.z);
        this.group.add(post);
    }

    createTrees() {
        const radius = this.data.radius;

        // Trees around the perimeter
        for (let i = 0; i < 20; i++) {
            const angle = Math.random() * Math.PI * 2;
            const distance = radius * (0.9 + Math.random() * 0.3);
            const x = Math.cos(angle) * distance;
            const z = Math.sin(angle) * distance;

            this.createTree(x, z);
        }
    }

    createTree(x, z) {
        const tree = new THREE.Group();
        const groundY = this.getLocalHeight(x, z);
        const scale = 0.7 + Math.random() * 0.5;

        // Trunk
        const trunkGeometry = new THREE.CylinderGeometry(0.3 * scale, 0.5 * scale, 4 * scale, 8);
        const trunkMaterial = new THREE.MeshStandardMaterial({ color: 0x4a3020 });
        const trunk = new THREE.Mesh(trunkGeometry, trunkMaterial);
        trunk.position.y = groundY + 2 * scale;
        trunk.castShadow = true;
        tree.add(trunk);

        // Foliage
        const foliageMaterial = new THREE.MeshStandardMaterial({
            color: new THREE.Color().setHSL(0.3, 0.5, 0.35)
        });
        const foliageGeometry = new THREE.SphereGeometry(3 * scale, 8, 8);
        const foliage = new THREE.Mesh(foliageGeometry, foliageMaterial);
        foliage.position.y = groundY + 5 * scale;
        foliage.castShadow = true;
        tree.add(foliage);

        tree.position.set(x, 0, z);
        this.group.add(tree);
    }

    getLocalHeight(localX, localZ) {
        const worldX = this.data.position.x + localX;
        const worldZ = this.data.position.z + localZ;
        return this.terrainManager.getHeightAt(worldX, worldZ);
    }

    update(deltaTime) {
        // Could animate torches, NPCs, etc.
    }

    dispose() {
        this.scene.remove(this.group);
    }
}
