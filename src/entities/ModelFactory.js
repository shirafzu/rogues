/**
 * ModelFactory - Procedural 3D model generation
 * Creates character and enemy models programmatically
 */

import * as THREE from 'three';

export class ModelFactory {
    constructor() {
        // Cached materials
        this.materials = new Map();

        // Default colors
        this.colorPalette = {
            player: 0xe94560,
            enemy: 0x4a90d9,
            elite: 0x9b59b6,
            boss: 0xc0392b,
            npc: 0x27ae60,
            neutral: 0xf39c12
        };
    }

    /**
     * Get or create cached material
     */
    getMaterial(color, options = {}) {
        const key = `${color}_${options.metalness || 0}_${options.roughness || 0.5}`;

        if (!this.materials.has(key)) {
            this.materials.set(key, new THREE.MeshStandardMaterial({
                color: color,
                metalness: options.metalness || 0.2,
                roughness: options.roughness || 0.5,
                ...options
            }));
        }

        return this.materials.get(key);
    }

    /**
     * Create humanoid character model
     */
    createHumanoid(options = {}) {
        const {
            color = this.colorPalette.player,
            scale = 1,
            hasWeapon = false,
            weaponType = 'sword'
        } = options;

        const group = new THREE.Group();

        // Body (capsule-like cylinder)
        const bodyGeometry = new THREE.CylinderGeometry(0.8 * scale, 1 * scale, 2.5 * scale, 16);
        const bodyMaterial = this.getMaterial(color);
        const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
        body.position.y = 1.25 * scale;
        body.castShadow = true;
        group.add(body);

        // Head
        const headGeometry = new THREE.SphereGeometry(0.6 * scale, 16, 16);
        const head = new THREE.Mesh(headGeometry, bodyMaterial);
        head.position.y = 3 * scale;
        head.castShadow = true;
        group.add(head);

        // Arms
        const armGeometry = new THREE.CylinderGeometry(0.2 * scale, 0.25 * scale, 1.5 * scale, 8);
        [-1, 1].forEach(side => {
            const arm = new THREE.Mesh(armGeometry, bodyMaterial);
            arm.position.set(side * 1.2 * scale, 2 * scale, 0);
            arm.rotation.z = side * 0.3;
            arm.castShadow = true;
            group.add(arm);
        });

        // Legs
        const legGeometry = new THREE.CylinderGeometry(0.25 * scale, 0.3 * scale, 1.2 * scale, 8);
        [-1, 1].forEach(side => {
            const leg = new THREE.Mesh(legGeometry, bodyMaterial);
            leg.position.set(side * 0.4 * scale, 0.6 * scale, 0);
            leg.castShadow = true;
            group.add(leg);
        });

        // Weapon (optional)
        if (hasWeapon) {
            const weapon = this.createWeapon(weaponType, scale);
            weapon.position.set(1.5 * scale, 1.5 * scale, 0.5 * scale);
            weapon.rotation.z = -Math.PI / 4;
            group.add(weapon);
        }

        return group;
    }

    /**
     * Create enemy model based on type
     */
    createEnemy(type = 'basic', options = {}) {
        const scale = options.scale || 1;

        switch (type) {
            case 'goblin':
                return this.createGoblin(options);
            case 'orc':
                return this.createOrc(options);
            case 'skeleton':
                return this.createSkeleton(options);
            case 'slime':
                return this.createSlime(options);
            case 'golem':
                return this.createGolem(options);
            case 'boss':
                return this.createBoss(options);
            default:
                return this.createBasicEnemy(options);
        }
    }

    /**
     * Basic enemy (simple humanoid)
     */
    createBasicEnemy(options = {}) {
        return this.createHumanoid({
            color: options.color || this.colorPalette.enemy,
            scale: options.scale || 0.9,
            hasWeapon: options.hasWeapon !== false
        });
    }

    /**
     * Goblin enemy (small, hunched)
     */
    createGoblin(options = {}) {
        const scale = options.scale || 0.7;
        const color = options.color || 0x2ecc71;
        const group = new THREE.Group();

        const material = this.getMaterial(color);

        // Hunched body
        const bodyGeometry = new THREE.SphereGeometry(0.8 * scale, 12, 12);
        const body = new THREE.Mesh(bodyGeometry, material);
        body.position.y = 0.8 * scale;
        body.scale.y = 0.8;
        body.castShadow = true;
        group.add(body);

        // Large head
        const headGeometry = new THREE.SphereGeometry(0.5 * scale, 12, 12);
        const head = new THREE.Mesh(headGeometry, material);
        head.position.y = 1.5 * scale;
        head.castShadow = true;
        group.add(head);

        // Pointed ears
        const earGeometry = new THREE.ConeGeometry(0.15 * scale, 0.4 * scale, 6);
        [-1, 1].forEach(side => {
            const ear = new THREE.Mesh(earGeometry, material);
            ear.position.set(side * 0.4 * scale, 1.7 * scale, 0);
            ear.rotation.z = side * 0.5;
            group.add(ear);
        });

        // Small weapon
        const weapon = this.createWeapon('dagger', scale);
        weapon.position.set(0.6 * scale, 0.8 * scale, 0.3 * scale);
        group.add(weapon);

        return group;
    }

    /**
     * Orc enemy (large, muscular)
     */
    createOrc(options = {}) {
        const scale = options.scale || 1.3;
        const color = options.color || 0x1e8449;
        const group = new THREE.Group();

        const material = this.getMaterial(color);

        // Bulky body
        const bodyGeometry = new THREE.BoxGeometry(1.5 * scale, 2.5 * scale, 1 * scale);
        const body = new THREE.Mesh(bodyGeometry, material);
        body.position.y = 1.5 * scale;
        body.castShadow = true;
        group.add(body);

        // Head
        const headGeometry = new THREE.BoxGeometry(0.8 * scale, 0.8 * scale, 0.8 * scale);
        const head = new THREE.Mesh(headGeometry, material);
        head.position.y = 3.2 * scale;
        head.castShadow = true;
        group.add(head);

        // Tusks
        const tuskMaterial = this.getMaterial(0xfffff0);
        const tuskGeometry = new THREE.ConeGeometry(0.08 * scale, 0.3 * scale, 6);
        [-1, 1].forEach(side => {
            const tusk = new THREE.Mesh(tuskGeometry, tuskMaterial);
            tusk.position.set(side * 0.25 * scale, 3 * scale, 0.4 * scale);
            tusk.rotation.x = -0.3;
            group.add(tusk);
        });

        // Big arms
        const armGeometry = new THREE.CylinderGeometry(0.3 * scale, 0.4 * scale, 2 * scale, 8);
        [-1, 1].forEach(side => {
            const arm = new THREE.Mesh(armGeometry, material);
            arm.position.set(side * 1.2 * scale, 2 * scale, 0);
            arm.rotation.z = side * 0.2;
            arm.castShadow = true;
            group.add(arm);
        });

        // Axe
        const weapon = this.createWeapon('axe', scale);
        weapon.position.set(1.8 * scale, 2.5 * scale, 0);
        group.add(weapon);

        return group;
    }

    /**
     * Skeleton enemy
     */
    createSkeleton(options = {}) {
        const scale = options.scale || 1;
        const color = options.color || 0xfdfefe;
        const group = new THREE.Group();

        const material = this.getMaterial(color, { roughness: 0.9 });

        // Ribcage (thin body)
        const bodyGeometry = new THREE.CylinderGeometry(0.4 * scale, 0.5 * scale, 1.8 * scale, 8);
        const body = new THREE.Mesh(bodyGeometry, material);
        body.position.y = 1.5 * scale;
        body.castShadow = true;
        group.add(body);

        // Skull
        const skullGeometry = new THREE.SphereGeometry(0.45 * scale, 12, 12);
        const skull = new THREE.Mesh(skullGeometry, material);
        skull.position.y = 2.8 * scale;
        skull.castShadow = true;
        group.add(skull);

        // Eye sockets (dark)
        const eyeMaterial = this.getMaterial(0x000000);
        const eyeGeometry = new THREE.SphereGeometry(0.1 * scale, 8, 8);
        [-1, 1].forEach(side => {
            const eye = new THREE.Mesh(eyeGeometry, eyeMaterial);
            eye.position.set(side * 0.15 * scale, 2.85 * scale, 0.35 * scale);
            group.add(eye);
        });

        // Thin arms
        const armGeometry = new THREE.CylinderGeometry(0.1 * scale, 0.12 * scale, 1.5 * scale, 6);
        [-1, 1].forEach(side => {
            const arm = new THREE.Mesh(armGeometry, material);
            arm.position.set(side * 0.8 * scale, 2 * scale, 0);
            arm.rotation.z = side * 0.3;
            arm.castShadow = true;
            group.add(arm);
        });

        // Sword
        const weapon = this.createWeapon('sword', scale * 0.8);
        weapon.position.set(1.2 * scale, 1.5 * scale, 0.3 * scale);
        weapon.rotation.z = -Math.PI / 6;
        group.add(weapon);

        return group;
    }

    /**
     * Slime enemy (blob)
     */
    createSlime(options = {}) {
        const scale = options.scale || 1;
        const color = options.color || 0x3498db;
        const group = new THREE.Group();

        const material = this.getMaterial(color, {
            transparent: true,
            opacity: 0.8,
            roughness: 0.1
        });

        // Body (squished sphere)
        const bodyGeometry = new THREE.SphereGeometry(1 * scale, 16, 16);
        const body = new THREE.Mesh(bodyGeometry, material);
        body.position.y = 0.7 * scale;
        body.scale.y = 0.7;
        body.castShadow = true;
        group.add(body);

        // Eyes
        const eyeMaterial = this.getMaterial(0xffffff);
        const eyeGeometry = new THREE.SphereGeometry(0.15 * scale, 8, 8);
        [-1, 1].forEach(side => {
            const eye = new THREE.Mesh(eyeGeometry, eyeMaterial);
            eye.position.set(side * 0.3 * scale, 0.9 * scale, 0.7 * scale);
            group.add(eye);

            // Pupil
            const pupilMaterial = this.getMaterial(0x000000);
            const pupilGeometry = new THREE.SphereGeometry(0.08 * scale, 8, 8);
            const pupil = new THREE.Mesh(pupilGeometry, pupilMaterial);
            pupil.position.set(side * 0.3 * scale, 0.9 * scale, 0.8 * scale);
            group.add(pupil);
        });

        return group;
    }

    /**
     * Golem enemy (stone construct)
     */
    createGolem(options = {}) {
        const scale = options.scale || 1.5;
        const color = options.color || 0x7f8c8d;
        const group = new THREE.Group();

        const material = this.getMaterial(color, { roughness: 1 });

        // Massive body
        const bodyGeometry = new THREE.BoxGeometry(2 * scale, 2.5 * scale, 1.5 * scale);
        const body = new THREE.Mesh(bodyGeometry, material);
        body.position.y = 1.8 * scale;
        body.castShadow = true;
        group.add(body);

        // Small head
        const headGeometry = new THREE.BoxGeometry(0.8 * scale, 0.6 * scale, 0.8 * scale);
        const head = new THREE.Mesh(headGeometry, material);
        head.position.y = 3.5 * scale;
        head.castShadow = true;
        group.add(head);

        // Glowing eyes
        const eyeMaterial = this.getMaterial(0xf1c40f, {
            emissive: 0xf1c40f,
            emissiveIntensity: 0.5
        });
        const eyeGeometry = new THREE.BoxGeometry(0.2 * scale, 0.1 * scale, 0.1 * scale);
        [-1, 1].forEach(side => {
            const eye = new THREE.Mesh(eyeGeometry, eyeMaterial);
            eye.position.set(side * 0.2 * scale, 3.55 * scale, 0.4 * scale);
            group.add(eye);
        });

        // Massive arms
        const armGeometry = new THREE.BoxGeometry(0.8 * scale, 2 * scale, 0.8 * scale);
        [-1, 1].forEach(side => {
            const arm = new THREE.Mesh(armGeometry, material);
            arm.position.set(side * 1.5 * scale, 1.5 * scale, 0);
            arm.castShadow = true;
            group.add(arm);
        });

        // Thick legs
        const legGeometry = new THREE.BoxGeometry(0.7 * scale, 1.2 * scale, 0.7 * scale);
        [-1, 1].forEach(side => {
            const leg = new THREE.Mesh(legGeometry, material);
            leg.position.set(side * 0.6 * scale, 0.6 * scale, 0);
            leg.castShadow = true;
            group.add(leg);
        });

        return group;
    }

    /**
     * Boss enemy (large, intimidating)
     */
    createBoss(options = {}) {
        const scale = options.scale || 2;
        const color = options.color || this.colorPalette.boss;
        const group = new THREE.Group();

        // Use humanoid as base but larger
        const baseModel = this.createHumanoid({
            color: color,
            scale: scale,
            hasWeapon: true,
            weaponType: 'greatsword'
        });

        // Add crown/horns
        const hornMaterial = this.getMaterial(0x1a1a1a);
        const hornGeometry = new THREE.ConeGeometry(0.15 * scale, 0.8 * scale, 6);
        [-1, 1].forEach(side => {
            const horn = new THREE.Mesh(hornGeometry, hornMaterial);
            horn.position.set(side * 0.4 * scale, 3.6 * scale, 0);
            horn.rotation.z = side * 0.3;
            baseModel.add(horn);
        });

        // Glowing aura (sphere)
        const auraMaterial = this.getMaterial(color, {
            transparent: true,
            opacity: 0.15,
            emissive: color,
            emissiveIntensity: 0.3
        });
        const auraGeometry = new THREE.SphereGeometry(2.5 * scale, 16, 16);
        const aura = new THREE.Mesh(auraGeometry, auraMaterial);
        aura.position.y = 2 * scale;
        baseModel.add(aura);

        group.add(baseModel);

        return group;
    }

    /**
     * Create weapon model
     */
    createWeapon(type = 'sword', scale = 1) {
        const group = new THREE.Group();
        const metalMaterial = this.getMaterial(0x95a5a6, { metalness: 0.8, roughness: 0.2 });
        const handleMaterial = this.getMaterial(0x5d4e37);

        switch (type) {
            case 'sword':
                // Blade
                const bladeGeometry = new THREE.BoxGeometry(0.1 * scale, 1.5 * scale, 0.3 * scale);
                const blade = new THREE.Mesh(bladeGeometry, metalMaterial);
                blade.position.y = 0.75 * scale;
                group.add(blade);

                // Handle
                const handleGeometry = new THREE.CylinderGeometry(0.08 * scale, 0.08 * scale, 0.4 * scale, 8);
                const handle = new THREE.Mesh(handleGeometry, handleMaterial);
                handle.position.y = -0.2 * scale;
                group.add(handle);

                // Guard
                const guardGeometry = new THREE.BoxGeometry(0.4 * scale, 0.08 * scale, 0.1 * scale);
                const guard = new THREE.Mesh(guardGeometry, metalMaterial);
                guard.position.y = 0;
                group.add(guard);
                break;

            case 'axe':
                // Handle
                const axeHandleGeom = new THREE.CylinderGeometry(0.1 * scale, 0.1 * scale, 1.5 * scale, 8);
                const axeHandle = new THREE.Mesh(axeHandleGeom, handleMaterial);
                group.add(axeHandle);

                // Blade (wedge)
                const axeBladeGeom = new THREE.BoxGeometry(0.6 * scale, 0.8 * scale, 0.15 * scale);
                const axeBlade = new THREE.Mesh(axeBladeGeom, metalMaterial);
                axeBlade.position.set(0.35 * scale, 0.5 * scale, 0);
                group.add(axeBlade);
                break;

            case 'dagger':
                // Short blade
                const daggerBladeGeom = new THREE.BoxGeometry(0.08 * scale, 0.6 * scale, 0.2 * scale);
                const daggerBlade = new THREE.Mesh(daggerBladeGeom, metalMaterial);
                daggerBlade.position.y = 0.3 * scale;
                group.add(daggerBlade);

                // Handle
                const daggerHandleGeom = new THREE.CylinderGeometry(0.05 * scale, 0.05 * scale, 0.25 * scale, 6);
                const daggerHandle = new THREE.Mesh(daggerHandleGeom, handleMaterial);
                daggerHandle.position.y = -0.1 * scale;
                group.add(daggerHandle);
                break;

            case 'greatsword':
                // Large blade
                const gsBladeGeom = new THREE.BoxGeometry(0.15 * scale, 2.5 * scale, 0.4 * scale);
                const gsBlade = new THREE.Mesh(gsBladeGeom, metalMaterial);
                gsBlade.position.y = 1.25 * scale;
                group.add(gsBlade);

                // Long handle
                const gsHandleGeom = new THREE.CylinderGeometry(0.12 * scale, 0.12 * scale, 0.8 * scale, 8);
                const gsHandle = new THREE.Mesh(gsHandleGeom, handleMaterial);
                gsHandle.position.y = -0.4 * scale;
                group.add(gsHandle);

                // Large guard
                const gsGuardGeom = new THREE.BoxGeometry(0.7 * scale, 0.1 * scale, 0.15 * scale);
                const gsGuard = new THREE.Mesh(gsGuardGeom, metalMaterial);
                gsGuard.position.y = 0;
                group.add(gsGuard);
                break;

            case 'staff':
                // Long pole
                const staffGeom = new THREE.CylinderGeometry(0.08 * scale, 0.1 * scale, 2 * scale, 8);
                const staff = new THREE.Mesh(staffGeom, handleMaterial);
                group.add(staff);

                // Crystal on top
                const crystalMaterial = this.getMaterial(0x9b59b6, {
                    emissive: 0x9b59b6,
                    emissiveIntensity: 0.3
                });
                const crystalGeom = new THREE.OctahedronGeometry(0.2 * scale, 0);
                const crystal = new THREE.Mesh(crystalGeom, crystalMaterial);
                crystal.position.y = 1.2 * scale;
                group.add(crystal);
                break;
        }

        return group;
    }

    /**
     * Create NPC model
     */
    createNPC(role = 'villager', options = {}) {
        const group = new THREE.Group();
        const scale = options.scale || 1;

        switch (role) {
            case 'merchant':
                const merchant = this.createHumanoid({
                    color: 0xf39c12,
                    scale: scale
                });
                // Add hat
                const hatGeom = new THREE.CylinderGeometry(0.5 * scale, 0.7 * scale, 0.3 * scale, 12);
                const hatMaterial = this.getMaterial(0x8e44ad);
                const hat = new THREE.Mesh(hatGeom, hatMaterial);
                hat.position.y = 3.5 * scale;
                merchant.add(hat);
                group.add(merchant);
                break;

            case 'guard':
                group.add(this.createHumanoid({
                    color: 0x34495e,
                    scale: scale * 1.1,
                    hasWeapon: true,
                    weaponType: 'sword'
                }));
                break;

            default: // villager
                group.add(this.createHumanoid({
                    color: options.color || 0x27ae60,
                    scale: scale
                }));
        }

        return group;
    }

    /**
     * Dispose all cached materials
     */
    dispose() {
        for (const material of this.materials.values()) {
            material.dispose();
        }
        this.materials.clear();
    }
}
