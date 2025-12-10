/**
 * Game - Main game controller
 * Manages game loop, systems, and state
 */

import * as THREE from 'three';
import { Renderer } from './Renderer.js';
import { CameraController } from './Camera.js';
import { InputManager } from './Input.js';
import { TerrainManager } from '../terrain/TerrainManager.js';
import { MapLoader } from '../map/MapLoader.js';
import { EntityManager } from '../entities/EntityManager.js';
import { CharacterController } from '../character/CharacterController.js';
import { ModelFactory } from '../entities/ModelFactory.js';
import { CombatSystem } from '../combat/CombatSystem.js';
import { ElementSystem } from '../elements/ElementSystem.js';
import { NavigationManager } from '../navigation/NavigationManager.js';
import { AttackIndicatorManager } from '../effects/AttackIndicator.js';
import { TrailManager } from '../effects/TrailRenderer.js';
import { EquipmentManager } from '../equipment/EquipmentManager.js';
import { UIManager } from '../ui/UIManager.js';
import { ParticleSystem } from '../effects/ParticleSystem.js';
import { InputVisualizer } from '../input/InputVisualizer.js';
import { registerAllActions } from '../actions/registerActions.js';

export class Game {
    constructor(options = {}) {
        this.canvas = options.canvas;
        this.width = options.width || window.innerWidth;
        this.height = options.height || window.innerHeight;
        this.onProgress = options.onProgress || (() => {});

        // Core systems
        this.renderer = null;
        this.scene = null;
        this.cameraController = null;
        this.inputManager = null;
        this.terrainManager = null;
        this.mapLoader = null;
        this.entityManager = null;
        this.modelFactory = null;
        this.combatSystem = null;
        this.elementSystem = null;
        this.navigationManager = null;
        this.uiManager = null;
        this.particleSystem = null;
        this.attackIndicatorManager = null;
        this.trailManager = null;
        this.inputVisualizer = null;

        // Player
        this.playerController = null;
        this.equipmentManager = null;

        // Game state
        this.isRunning = false;
        this.isPaused = false;
        this.lastTime = 0;
        this.deltaTime = 0;
        this.elapsedTime = 0;

        // Performance monitoring
        this.frameCount = 0;
        this.fpsUpdateInterval = 500; // ms
        this.lastFpsUpdate = 0;
        this.currentFps = 0;

        // Debug elements
        this.debugElements = {
            fps: document.getElementById('fps'),
            position: document.getElementById('position'),
            entityCount: document.getElementById('entity-count')
        };

        // Systems (to be added)
        this.systems = new Map();

        // Entities
        this.entities = [];

        // Bind methods
        this.update = this.update.bind(this);
        this.onResize = this.onResize.bind(this);
    }

    async init() {
        this.onProgress(40, 'Creating scene...');

        // Create Three.js scene
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0x87CEEB); // Sky blue

        // Add fog for atmosphere
        this.scene.fog = new THREE.Fog(0x87CEEB, 100, 500);

        // Register all action types
        registerAllActions();

        this.onProgress(50, 'Setting up renderer...');

        // Initialize renderer
        this.renderer = new Renderer({
            canvas: this.canvas,
            width: this.width,
            height: this.height
        });

        this.onProgress(60, 'Setting up camera...');

        // Initialize camera controller
        this.cameraController = new CameraController({
            aspect: this.width / this.height,
            target: new THREE.Vector3(0, 0, 0)
        });

        this.onProgress(70, 'Setting up input...');

        // Initialize input manager
        this.inputManager = new InputManager({
            canvas: this.canvas,
            camera: this.cameraController.camera
        });

        this.onProgress(75, 'Setting up lighting...');

        // Setup basic lighting
        this.setupLighting();

        this.onProgress(80, 'Generating terrain...');

        // Initialize terrain
        this.terrainManager = new TerrainManager(this.scene, {
            width: 5000,
            height: 5000,
            segments: 256,
            heightScale: 100,
            debugMode: false
        });
        await this.terrainManager.initProcedural();

        this.onProgress(85, 'Loading map...');

        // Initialize map system
        this.mapLoader = new MapLoader(this.scene, this.terrainManager);
        await this.mapLoader.loadDefaultMap(); // Load default fantasy_realm map

        this.onProgress(88, 'Setting up entity system...');

        // Initialize model factory
        this.modelFactory = new ModelFactory();

        // Initialize entity manager
        this.entityManager = new EntityManager(this);

        // Initialize combat system
        this.combatSystem = new CombatSystem(this);

        // Initialize element system
        this.elementSystem = new ElementSystem(this);

        // Initialize navigation system
        this.navigationManager = new NavigationManager(this);

        // Initialize UI system
        this.uiManager = new UIManager(this);
        this.uiManager.addStyles();

        // Initialize particle system
        this.particleSystem = new ParticleSystem(this);

        // Initialize attack indicator manager
        this.attackIndicatorManager = new AttackIndicatorManager(this.scene);

        // Initialize trail manager
        this.trailManager = new TrailManager(this.scene);

        // Initialize input visualizer
        this.inputVisualizer = new InputVisualizer(this);

        this.onProgress(90, 'Creating player...');

        // Create player at map spawn point
        this.createPlayer();

        this.onProgress(95, 'Finalizing...');

        // Setup event listeners
        window.addEventListener('resize', this.onResize);

        return this;
    }

    setupLighting() {
        // Ambient light
        const ambient = new THREE.AmbientLight(0xffffff, 0.4);
        this.scene.add(ambient);

        // Directional light (sun)
        const sun = new THREE.DirectionalLight(0xffffff, 0.8);
        sun.position.set(100, 200, 100);
        sun.castShadow = true;

        // Shadow settings
        sun.shadow.mapSize.width = 2048;
        sun.shadow.mapSize.height = 2048;
        sun.shadow.camera.near = 0.5;
        sun.shadow.camera.far = 500;
        sun.shadow.camera.left = -100;
        sun.shadow.camera.right = 100;
        sun.shadow.camera.top = 100;
        sun.shadow.camera.bottom = -100;

        this.scene.add(sun);
        this.sun = sun;

        // Hemisphere light for natural outdoor lighting
        const hemisphere = new THREE.HemisphereLight(0x87CEEB, 0x3d5c3d, 0.3);
        this.scene.add(hemisphere);
    }

    createPlayer() {
        // Get spawn point from map, or use default
        let startX = -2000;
        let startZ = -2000;

        if (this.mapLoader) {
            const spawnPoint = this.mapLoader.getPlayerSpawnPoint();
            if (spawnPoint) {
                startX = spawnPoint.x;
                startZ = spawnPoint.z;
            }
        }

        const startY = this.terrainManager.getHeightAt(startX, startZ);

        // Create player controller
        this.playerController = new CharacterController({
            name: 'Player',
            hp: 100,
            maxHp: 100,
            moveSpeed: 50,
            position: { x: startX, y: startY + 1.5, z: startZ },
            callbacks: {
                onHpChanged: (hp, maxHp) => {
                    if (this.uiManager) {
                        this.uiManager.updatePlayerHealth(hp, maxHp);
                    }
                },
                onDeath: (player) => {
                    if (this.uiManager) {
                        this.uiManager.showNotification('プレイヤーが倒された！', 'error');
                    }
                },
                onDamage: (amount, source) => {
                    if (this.uiManager && this.playerController) {
                        this.uiManager.showDamageNumber(
                            this.playerController.position.clone().add(new THREE.Vector3(0, 2, 0)),
                            amount,
                            'damage'
                        );
                    }
                    if (this.particleSystem && this.playerController) {
                        this.particleSystem.createHitEffect(
                            this.playerController.position.clone().add(new THREE.Vector3(0, 1, 0)),
                            0xff0000
                        );
                    }
                }
            }
        });

        // Create player model
        const playerModel = this.modelFactory.createHumanoid({
            color: 0xe94560,
            scale: 1,
            hasWeapon: true,
            weaponType: 'sword'
        });
        this.playerController.setMesh(playerModel);

        // Initialize player with game reference
        this.playerController.init(this);

        // Initialize equipment manager for player
        this.equipmentManager = new EquipmentManager(this.playerController, this);

        // Configure weapon rotation system (prototype mode)
        this.equipmentManager.setRotationConfig({
            resetMs: 1200,           // 1.2 seconds timeout (same as 2D system)
            rotationCooldownMs: 100  // 100ms rotation cooldown (spam prevention)
        });

        // Equip all weapons for prototype testing (rotation enabled)
        this.equipmentManager.equipWeapons(['sword', 'hook', 'spear', 'magic']);

        // Register with entity manager
        this.entityManager.setPlayer(this.playerController);

        // Keep reference to player mesh for camera (compatibility)
        this.playerMesh = this.playerController.group;

        // Update camera to follow player
        this.cameraController.setTarget(this.playerController.position);
        this.cameraController.setDistance(80);
        this.cameraController.setHeight(60);

        // Spawn test enemies
        this.spawnTestEnemies();
    }

    /**
     * Spawn test enemies around the map
     */
    spawnTestEnemies() {
        // Spawn a few enemies near the village
        const spawnPositions = [
            { x: -1900, z: -1850, type: 'goblin' },
            { x: -2100, z: -1900, type: 'skeleton' },
            { x: -1950, z: -2150, type: 'slime' }
        ];

        for (const spawn of spawnPositions) {
            const y = this.terrainManager.getHeightAt(spawn.x, spawn.z);
            const position = new THREE.Vector3(spawn.x, y, spawn.z);

            const enemy = this.entityManager.spawnEnemy(spawn.type, position, {
                hp: 30,
                maxHp: 30,
                moveSpeed: 25,
                chaseSpeed: 35,
                attackDamage: 5
            });
        }
    }

    createTestObjects() {
        // Create trees around the starting area
        const startX = -2000;
        const startZ = -2000;
        const spread = 500;

        for (let i = 0; i < 50; i++) {
            const x = startX + (Math.random() - 0.5) * spread * 2;
            const z = startZ + (Math.random() - 0.5) * spread * 2;
            // Don't place too close to player start
            const dist = Math.sqrt(Math.pow(x - startX, 2) + Math.pow(z - startZ, 2));
            if (dist > 30) {
                this.createTree(x, z);
            }
        }

        // Create rocks
        for (let i = 0; i < 30; i++) {
            const x = startX + (Math.random() - 0.5) * spread * 2;
            const z = startZ + (Math.random() - 0.5) * spread * 2;
            const dist = Math.sqrt(Math.pow(x - startX, 2) + Math.pow(z - startZ, 2));
            if (dist > 20) {
                this.createRock(x, z);
            }
        }
    }

    createTree(x, z) {
        const group = new THREE.Group();

        // Random tree size variation
        const scale = 0.8 + Math.random() * 0.6;

        // Trunk
        const trunkGeometry = new THREE.CylinderGeometry(0.4 * scale, 0.6 * scale, 5 * scale, 8);
        const trunkMaterial = new THREE.MeshStandardMaterial({
            color: 0x8B4513,
            roughness: 0.9
        });
        const trunk = new THREE.Mesh(trunkGeometry, trunkMaterial);
        trunk.position.y = 2.5 * scale;
        trunk.castShadow = true;
        group.add(trunk);

        // Foliage (layered cones for fuller look)
        const foliageMaterial = new THREE.MeshStandardMaterial({
            color: new THREE.Color().setHSL(0.3, 0.6 + Math.random() * 0.2, 0.3 + Math.random() * 0.1),
            roughness: 0.8
        });

        for (let i = 0; i < 3; i++) {
            const foliageGeometry = new THREE.ConeGeometry(
                (4 - i) * scale,
                (4 - i * 0.5) * scale,
                8
            );
            const foliage = new THREE.Mesh(foliageGeometry, foliageMaterial);
            foliage.position.y = (5 + i * 2) * scale;
            foliage.castShadow = true;
            group.add(foliage);
        }

        // Get ground height from terrain
        const groundHeight = this.terrainManager.getHeightAt(x, z);

        group.position.set(x, groundHeight, z);
        this.scene.add(group);
    }

    createRock(x, z) {
        const geometry = new THREE.DodecahedronGeometry(1.5, 1);
        const material = new THREE.MeshStandardMaterial({
            color: new THREE.Color().setHSL(0, 0, 0.4 + Math.random() * 0.2),
            roughness: 0.9,
            metalness: 0.1
        });
        const rock = new THREE.Mesh(geometry, material);

        // Get ground height from terrain
        const groundHeight = this.terrainManager.getHeightAt(x, z);

        rock.position.set(x, groundHeight + 0.5, z);
        rock.rotation.set(
            Math.random() * Math.PI,
            Math.random() * Math.PI,
            Math.random() * Math.PI
        );

        const scale = 0.8 + Math.random() * 1.5;
        rock.scale.set(
            scale * (0.8 + Math.random() * 0.4),
            scale * (0.5 + Math.random() * 0.3),
            scale * (0.8 + Math.random() * 0.4)
        );
        rock.castShadow = true;
        rock.receiveShadow = true;
        this.scene.add(rock);
    }

    start() {
        if (this.isRunning) return;

        this.isRunning = true;
        this.lastTime = performance.now();
        this.lastFpsUpdate = this.lastTime;

        // Start game loop
        requestAnimationFrame(this.update);

        console.log('Game started');
    }

    stop() {
        this.isRunning = false;
        console.log('Game stopped');
    }

    pause() {
        this.isPaused = true;
        console.log('Game paused');
    }

    resume() {
        this.isPaused = false;
        console.log('Game resumed');
    }

    update(currentTime) {
        if (!this.isRunning) return;

        // Calculate delta time
        this.deltaTime = (currentTime - this.lastTime) / 1000; // Convert to seconds
        this.lastTime = currentTime;
        this.elapsedTime += this.deltaTime;

        // Clamp delta time to prevent huge jumps
        this.deltaTime = Math.min(this.deltaTime, 0.1);

        // Update FPS counter
        this.frameCount++;
        if (currentTime - this.lastFpsUpdate >= this.fpsUpdateInterval) {
            this.currentFps = Math.round((this.frameCount * 1000) / (currentTime - this.lastFpsUpdate));
            this.frameCount = 0;
            this.lastFpsUpdate = currentTime;
            this.updateDebugInfo();
        }

        if (!this.isPaused) {
            // Update input
            this.inputManager.update();

            // Update input visualizer
            if (this.inputVisualizer) {
                this.updateInputVisualization();
            }

            // Update player movement (temporary - will be moved to CharacterController)
            this.updatePlayer();

            // Update camera
            this.cameraController.update(this.deltaTime);

            // Update map (animated landmarks)
            if (this.mapLoader) {
                this.mapLoader.update(this.deltaTime);
            }

            // Update combat system
            if (this.combatSystem) {
                this.combatSystem.update(this.deltaTime);
            }

            // Update element system
            if (this.elementSystem) {
                this.elementSystem.update(this.deltaTime);
            }

            // Update navigation system
            if (this.navigationManager) {
                this.navigationManager.update(this.deltaTime);
            }

            // Update entity manager
            if (this.entityManager) {
                this.entityManager.update(this.deltaTime);
            }

            // Update particle system
            if (this.particleSystem) {
                this.particleSystem.update(this.deltaTime);
            }

            // Update attack indicator manager
            if (this.attackIndicatorManager) {
                this.attackIndicatorManager.update(this.deltaTime);
            }

            // Update trail manager
            if (this.trailManager) {
                this.trailManager.update(this.deltaTime);
            }

            // Update equipment manager
            if (this.equipmentManager) {
                this.equipmentManager.update(this.deltaTime);
            }

            // Update UI
            if (this.uiManager) {
                this.uiManager.update(this.deltaTime);

                // Update combat stats periodically
                if (this.combatSystem && Math.floor(this.elapsedTime) % 1 === 0) {
                    this.uiManager.updateCombatStats(this.combatSystem.getStats());
                }
            }

            // Update all registered systems
            for (const [name, system] of this.systems) {
                if (system.update) {
                    system.update(this.deltaTime);
                }
            }
        }

        // Render
        this.renderer.render(this.scene, this.cameraController.camera);

        // Render input visualization overlay
        if (this.inputVisualizer) {
            this.inputVisualizer.render(this.renderer.renderer);
        }

        // Continue loop
        requestAnimationFrame(this.update);
    }

    updatePlayer() {
        if (!this.playerController) return;

        const input = this.inputManager;

        // Get movement input
        let moveX = (input.isKeyDown('KeyD') || input.isKeyDown('ArrowRight') ? 1 : 0) -
                   (input.isKeyDown('KeyA') || input.isKeyDown('ArrowLeft') ? 1 : 0);
        let moveZ = (input.isKeyDown('KeyS') || input.isKeyDown('ArrowDown') ? 1 : 0) -
                   (input.isKeyDown('KeyW') || input.isKeyDown('ArrowUp') ? 1 : 0);

        // Handle touch/pointer movement
        // For top-down view: screen coordinates match world coordinates
        if (input.pointerDown && input.moveDirection) {
            moveX = input.moveDirection.x;
            moveZ = input.moveDirection.y;  // Direct mapping for top-down view
        }

        // Set movement input on player controller
        const moveDirection = new THREE.Vector3(moveX, 0, moveZ);
        this.playerController.setMoveInput(moveDirection);

        // Note: Attack input is now handled by GestureDetector and EquipmentManager
        // No need for Space key attack trigger anymore

        // Update player controller
        this.playerController.update(this.deltaTime);

        // Update playerMesh reference for compatibility
        this.playerMesh = this.playerController.group;

        // Handle camera zoom with scroll/pinch
        const zoomDelta = input.getZoomDelta();
        if (zoomDelta !== 0) {
            this.cameraController.zoom(zoomDelta);
        }

        // Update camera target
        this.cameraController.setTarget(this.playerController.position);
    }

    /**
     * Update input visualization with current input state
     */
    updateInputVisualization() {
        const input = this.inputManager;

        // Convert screen coordinates to screen-space coordinates
        // (center of screen is 0,0 for ScreenSpaceRenderer)
        const screenCenterX = window.innerWidth / 2;
        const screenCenterY = window.innerHeight / 2;

        const convertToScreenSpace = (screenX, screenY) => ({
            x: screenX - screenCenterX,
            y: -(screenY - screenCenterY) // Invert Y for Three.js coordinate system
        });

        // Build input state object
        const inputState = {
            isPointerDown: input.pointerDown,
            pointerStartScreen: input.moveStartPosition ?
                convertToScreenSpace(input.moveStartPosition.x, input.moveStartPosition.y) : null,
            pointerCurrentScreen: input.pointerPosition ?
                convertToScreenSpace(input.pointerPosition.x, input.pointerPosition.y) : null,
            dragDistance: input.pointerDown && input.moveStartPosition ?
                input.pointerPosition.distanceTo(input.moveStartPosition) : 0,
            dragDuration: input.pointerDown && input.touchStartTime ?
                performance.now() - input.touchStartTime : 0,
            isMoving: this.playerController ? this.playerController.isMoving : false,
            gestureType: null
        };

        // Update visualizer
        this.inputVisualizer.update(inputState);
    }

    updateDebugInfo() {
        if (this.debugElements.fps) {
            this.debugElements.fps.textContent = this.currentFps;
        }
        if (this.debugElements.position && this.playerController) {
            const pos = this.playerController.position;
            this.debugElements.position.textContent =
                `${pos.x.toFixed(1)}, ${pos.y.toFixed(1)}, ${pos.z.toFixed(1)}`;
        }
        if (this.debugElements.entityCount && this.entityManager) {
            this.debugElements.entityCount.textContent = this.entityManager.getActiveCount();
        }
    }

    onResize() {
        this.width = window.innerWidth;
        this.height = window.innerHeight;

        this.renderer.setSize(this.width, this.height);
        this.cameraController.setAspect(this.width / this.height);
    }

    // System management
    addSystem(name, system) {
        this.systems.set(name, system);
        if (system.init) {
            system.init(this);
        }
    }

    getSystem(name) {
        return this.systems.get(name);
    }

    removeSystem(name) {
        const system = this.systems.get(name);
        if (system && system.destroy) {
            system.destroy();
        }
        this.systems.delete(name);
    }

    // Entity management
    addEntity(entity) {
        this.entities.push(entity);
        if (entity.mesh) {
            this.scene.add(entity.mesh);
        }
    }

    removeEntity(entity) {
        const index = this.entities.indexOf(entity);
        if (index !== -1) {
            this.entities.splice(index, 1);
            if (entity.mesh) {
                this.scene.remove(entity.mesh);
            }
        }
    }

    // Cleanup
    destroy() {
        this.stop();
        window.removeEventListener('resize', this.onResize);

        // Destroy combat system
        if (this.combatSystem) {
            this.combatSystem.dispose();
        }

        // Destroy element system
        if (this.elementSystem) {
            this.elementSystem.dispose();
        }

        // Destroy navigation manager
        if (this.navigationManager) {
            this.navigationManager.dispose();
        }

        // Destroy particle system
        if (this.particleSystem) {
            this.particleSystem.dispose();
        }

        // Destroy attack indicator manager
        if (this.attackIndicatorManager) {
            this.attackIndicatorManager.dispose();
        }

        // Destroy trail manager
        if (this.trailManager) {
            this.trailManager.dispose();
        }

        // Destroy equipment manager
        if (this.equipmentManager) {
            this.equipmentManager.dispose();
        }

        // Destroy UI
        if (this.uiManager) {
            this.uiManager.dispose();
        }

        // Destroy entity manager (includes player and all entities)
        if (this.entityManager) {
            this.entityManager.dispose();
        }

        // Destroy model factory
        if (this.modelFactory) {
            this.modelFactory.dispose();
        }

        // Destroy map
        if (this.mapLoader) {
            this.mapLoader.dispose();
        }

        // Destroy terrain
        if (this.terrainManager) {
            this.terrainManager.dispose();
        }

        // Destroy all systems
        for (const [name, system] of this.systems) {
            if (system.destroy) {
                system.destroy();
            }
        }
        this.systems.clear();

        // Cleanup Three.js resources
        this.renderer.dispose();

        // Clear scene
        while (this.scene.children.length > 0) {
            this.scene.remove(this.scene.children[0]);
        }
    }
}
