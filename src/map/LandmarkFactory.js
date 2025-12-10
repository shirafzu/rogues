/**
 * LandmarkFactory - Creates landmark objects based on type
 */

import * as THREE from 'three';
import { Village } from './landmarks/Village.js';
import { Volcano } from './landmarks/Volcano.js';
import { Ruins } from './landmarks/Ruins.js';
import { AncientTemple } from './landmarks/AncientTemple.js';

export class LandmarkFactory {
    constructor(scene, terrainManager) {
        this.scene = scene;
        this.terrainManager = terrainManager;

        // Landmark class registry
        this.landmarkTypes = {
            'village': Village,
            'volcano': Volcano,
            'ruins': Ruins,
            'boss_area': AncientTemple,
            'ancient_temple': AncientTemple
        };
    }

    /**
     * Create landmark based on type
     */
    async create(data) {
        const LandmarkClass = this.landmarkTypes[data.type];

        if (!LandmarkClass) {
            console.warn(`Unknown landmark type: ${data.type}, using default`);
            return this.createDefaultLandmark(data);
        }

        const landmark = new LandmarkClass(this.scene, this.terrainManager, data);
        await landmark.build();

        return landmark;
    }

    /**
     * Create default landmark (simple marker)
     */
    createDefaultLandmark(data) {
        const group = new THREE.Group();

        // Simple pole marker
        const poleGeometry = new THREE.CylinderGeometry(0.5, 0.5, 10, 8);
        const poleMaterial = new THREE.MeshStandardMaterial({ color: 0xffffff });
        const pole = new THREE.Mesh(poleGeometry, poleMaterial);
        pole.position.y = 5;
        group.add(pole);

        // Sign
        const signGeometry = new THREE.BoxGeometry(5, 3, 0.2);
        const signMaterial = new THREE.MeshStandardMaterial({ color: 0x8B4513 });
        const sign = new THREE.Mesh(signGeometry, signMaterial);
        sign.position.y = 8;
        group.add(sign);

        group.position.set(data.position.x, data.position.y, data.position.z);
        this.scene.add(group);

        return {
            group,
            update: () => {},
            dispose: () => {
                this.scene.remove(group);
            }
        };
    }

    /**
     * Register new landmark type
     */
    registerType(typeName, landmarkClass) {
        this.landmarkTypes[typeName] = landmarkClass;
    }
}
