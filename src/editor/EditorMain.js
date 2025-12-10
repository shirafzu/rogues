/**
 * EditorMain - Main controller for the map editor
 * Manages scene, tools, UI, and editor state
 */

import * as THREE from 'three';
import { TerrainManager } from '../terrain/TerrainManager.js';
import { MapLoader } from '../map/MapLoader.js';
import { EditorUI } from './EditorUI.js';
import { EditorCamera } from './EditorCamera.js';
import { GridHelper } from './helpers/GridHelper.js';
import { TransformGizmo } from './gizmos/TransformGizmo.js';
import { UndoManager } from './utils/UndoManager.js';
import { SelectTool } from './tools/SelectTool.js';
import { LandmarkTool } from './tools/LandmarkTool.js';
import { TerrainBrushTool } from './tools/TerrainBrushTool.js';
import { TerrainSmoothTool } from './tools/TerrainSmoothTool.js';
import { TerrainFlattenTool } from './tools/TerrainFlattenTool.js';
import { RiverTool } from './tools/RiverTool.js';
import { WaterBodyTool } from './tools/WaterBodyTool.js';

export class EditorMain {
    constructor() {
        console.log('Initializing Map Editor...');

        // DOM elements
        this.canvas = document.getElementById('editor-canvas');
        this.loadingScreen = document.getElementById('loading-screen');

        // Three.js core
        this.scene = null;
        this.camera = null;
        this.renderer = null;

        // Editor systems
        this.terrainManager = null;
        this.mapLoader = null;
        this.editorUI = null;
        this.editorCamera = null;
        this.gridHelper = null;
        this.transformGizmo = null;
        this.undoManager = null;

        // Tool system
        this.tools = new Map();
        this.activeTool = null;

        // Editor state
        this.selectedObject = null;
        this.hoveredObject = null;

        // Raycasting
        this.raycaster = new THREE.Raycaster();
        this.mouse = new THREE.Vector2();

        // Performance
        this.clock = new THREE.Clock();
        this.deltaTime = 0;
        this.fps = 0;
        this.fpsCounter = 0;
        this.fpsTime = 0;

        // Initialize
        this.init();
    }

    async init() {
        try {
            // Setup Three.js scene
            this.setupScene();
            this.setupRenderer();
            this.setupCamera();
            this.setupLighting();

            // Initialize editor systems
            this.editorUI = new EditorUI(this);
            this.editorCamera = new EditorCamera(this.camera, this.canvas);
            this.gridHelper = new GridHelper(this.scene, 5000, 50);
            this.undoManager = new UndoManager(50);
            this.transformGizmo = new TransformGizmo(this.scene, this.camera, this.canvas, this.undoManager);

            // Initialize terrain and map
            this.terrainManager = new TerrainManager(this.scene, {
                width: 5000,
                height: 5000,
                segments: 256,
                heightScale: 100
            });

            await this.terrainManager.initProcedural();

            this.mapLoader = new MapLoader(this.scene, this.terrainManager);
            await this.mapLoader.loadDefaultMap();

            // Setup event listeners
            this.setupEventListeners();

            // Initialize tools
            this.initializeTools();

            // Hide loading screen
            this.hideLoadingScreen();

            // Start render loop
            this.animate();

            console.log('Map Editor initialized successfully');
        } catch (error) {
            console.error('Failed to initialize editor:', error);
            this.showError('Failed to initialize editor: ' + error.message);
        }
    }

    setupScene() {
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0x87CEEB); // Sky blue
        this.scene.fog = new THREE.Fog(0x87CEEB, 2000, 4000);
    }

    setupRenderer() {
        this.renderer = new THREE.WebGLRenderer({
            canvas: this.canvas,
            antialias: true
        });

        this.renderer.setPixelRatio(window.devicePixelRatio);
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    }

    setupCamera() {
        this.camera = new THREE.PerspectiveCamera(
            60,
            window.innerWidth / window.innerHeight,
            1,
            10000
        );

        // Start at a good overview position
        this.camera.position.set(-500, 300, -500);
        this.camera.lookAt(0, 0, 0);
    }

    setupLighting() {
        // Ambient light
        const ambient = new THREE.AmbientLight(0xffffff, 0.5);
        this.scene.add(ambient);

        // Directional light (sun)
        const sun = new THREE.DirectionalLight(0xffffff, 0.8);
        sun.position.set(1000, 2000, 500);
        sun.castShadow = true;

        // Shadow camera settings
        sun.shadow.mapSize.width = 2048;
        sun.shadow.mapSize.height = 2048;
        sun.shadow.camera.left = -1500;
        sun.shadow.camera.right = 1500;
        sun.shadow.camera.top = 1500;
        sun.shadow.camera.bottom = -1500;
        sun.shadow.camera.near = 500;
        sun.shadow.camera.far = 4000;

        this.scene.add(sun);

        // Hemisphere light for better ambient
        const hemiLight = new THREE.HemisphereLight(0x87CEEB, 0x8B7355, 0.3);
        this.scene.add(hemiLight);

        // Store sun for editor manipulation
        this.sun = sun;
    }

    setupEventListeners() {
        // Window resize
        window.addEventListener('resize', () => this.onWindowResize());

        // Mouse events
        this.canvas.addEventListener('mousemove', (e) => this.onMouseMove(e));
        this.canvas.addEventListener('mousedown', (e) => this.onMouseDown(e));
        this.canvas.addEventListener('mouseup', (e) => this.onMouseUp(e));

        // Keyboard events
        window.addEventListener('keydown', (e) => this.onKeyDown(e));
        window.addEventListener('keyup', (e) => this.onKeyUp(e));

        // Prevent context menu
        this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    }

    initializeTools() {
        // Register tools
        this.registerTool('select', new SelectTool(this));
        this.registerTool('landmark', new LandmarkTool(this));

        // Terrain editing tools
        this.registerTool('terrain-brush', new TerrainBrushTool(this));
        this.registerTool('terrain-smooth', new TerrainSmoothTool(this));
        this.registerTool('terrain-flatten', new TerrainFlattenTool(this));

        // Water tools
        this.registerTool('river', new RiverTool(this));
        this.registerTool('water-body', new WaterBodyTool(this));

        // TODO: Register other tools as they are implemented
        // this.registerTool('biome-paint', new BiomePaintTool(this));

        // Set default tool
        this.setTool('select');
    }

    onWindowResize() {
        const width = window.innerWidth;
        const height = window.innerHeight;

        this.camera.aspect = width / height;
        this.camera.updateProjectionMatrix();

        this.renderer.setSize(width, height);
    }

    onMouseMove(event) {
        // Update mouse coordinates for raycasting
        const rect = this.canvas.getBoundingClientRect();
        this.mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
        this.mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

        // Update camera controller
        if (this.editorCamera) {
            this.editorCamera.onMouseMove(event);
        }

        // Forward to active tool
        if (this.activeTool) {
            const intersect = this.raycastTerrain();
            this.activeTool.onMouseMove(event, intersect);
        }
    }

    onMouseDown(event) {
        // Forward to camera controller first
        if (this.editorCamera && this.editorCamera.onMouseDown(event)) {
            return; // Camera consumed the event
        }

        // Forward to active tool
        if (this.activeTool) {
            const intersect = this.raycastTerrain();
            this.activeTool.onMouseDown(event, intersect);
        }
    }

    onMouseUp(event) {
        // Forward to camera controller
        if (this.editorCamera) {
            this.editorCamera.onMouseUp(event);
        }

        // Forward to active tool
        if (this.activeTool) {
            const intersect = this.raycastTerrain();
            this.activeTool.onMouseUp(event, intersect);
        }
    }

    onKeyDown(event) {
        // Forward arrow keys to camera
        if (event.key.startsWith('Arrow')) {
            if (this.editorCamera) {
                this.editorCamera.onKeyDown(event);
            }
            return;
        }

        // Tool shortcuts
        if (!event.ctrlKey && !event.altKey) {
            switch (event.key.toLowerCase()) {
                case 'v':
                    this.setTool('select');
                    break;
                case 'l':
                    this.setTool('landmark');
                    break;
                case 'b':
                    this.setTool('terrain-brush');
                    break;
                case 's':
                    this.setTool('terrain-smooth');
                    break;
                case 'f':
                    this.setTool('terrain-flatten');
                    break;
                case 'r':
                    this.setTool('river');
                    break;
                case 'w':
                    this.setTool('water-body');
                    break;
                case 'p':
                    this.setTool('biome-paint');
                    break;
            }
        }

        // View commands
        if (!event.ctrlKey && !event.metaKey && !event.shiftKey) {
            switch (event.key.toLowerCase()) {
                case 'g':
                    this.toggleGrid();
                    event.preventDefault();
                    break;
            }
        }

        // Camera preset commands (numbers 1-3)
        if (!event.ctrlKey && !event.metaKey && !event.shiftKey) {
            switch (event.key) {
                case '1':
                    this.setCameraPreset('top');
                    event.preventDefault();
                    break;
                case '2':
                    this.setCameraPreset('side');
                    event.preventDefault();
                    break;
                case '3':
                    this.setCameraPreset('isometric');
                    event.preventDefault();
                    break;
            }
        }

        // Editor commands
        if (event.ctrlKey || event.metaKey) {
            switch (event.key.toLowerCase()) {
                case 's':
                    event.preventDefault();
                    this.saveMap();
                    break;
                case 'z':
                    event.preventDefault();
                    this.undo();
                    break;
                case 'y':
                    event.preventDefault();
                    this.redo();
                    break;
            }
        }

        // Delete selected object
        if (event.key === 'Delete' && this.selectedObject) {
            this.deleteSelectedObject();
        }

        // Forward to active tool for tool-specific key handling
        if (this.activeTool && this.activeTool.onKeyDown) {
            this.activeTool.onKeyDown(event);
        }
    }

    onKeyUp(event) {
        // Forward arrow keys to camera
        if (event.key.startsWith('Arrow')) {
            if (this.editorCamera) {
                this.editorCamera.onKeyUp(event);
            }
            return;
        }

        // Forward to active tool if needed
        if (this.activeTool && this.activeTool.onKeyUp) {
            this.activeTool.onKeyUp(event);
        }
    }

    /**
     * Raycast against terrain and objects
     */
    raycastTerrain() {
        this.raycaster.setFromCamera(this.mouse, this.camera);

        // Raycast against terrain first
        const terrainIntersect = this.terrainManager.raycast(this.raycaster);

        return terrainIntersect;
    }

    /**
     * Raycast against all selectable objects
     */
    raycastObjects() {
        this.raycaster.setFromCamera(this.mouse, this.camera);

        // Get all landmark objects
        const selectableObjects = [];
        for (const [id, landmark] of this.mapLoader.landmarks) {
            // landmark.object is the landmark class instance (Village, Volcano, etc.)
            // which has a .group property that is the Three.js Group
            if (landmark.object && landmark.object.group) {
                selectableObjects.push(landmark.object.group);
            }
        }

        const intersects = this.raycaster.intersectObjects(selectableObjects, true);
        return intersects.length > 0 ? intersects[0] : null;
    }

    /**
     * Register a tool
     */
    registerTool(name, tool) {
        this.tools.set(name, tool);
        console.log(`Tool registered: ${name}`);
    }

    /**
     * Set active tool
     */
    setTool(name) {
        if (this.activeTool) {
            this.activeTool.onDeactivate();
        }

        const tool = this.tools.get(name);
        if (tool) {
            this.activeTool = tool;
            this.activeTool.onActivate();
            this.editorUI.setActiveTool(name);
            console.log(`Active tool: ${name}`);
        } else {
            console.warn(`Tool not found: ${name}`);
        }
    }

    /**
     * Select an object
     */
    selectObject(object) {
        // Deselect previous
        if (this.selectedObject) {
            this.deselectObject();
        }

        this.selectedObject = object;

        // Show transform gizmo
        if (this.transformGizmo) {
            this.transformGizmo.setTarget(object);
        }

        // Update UI to show properties
        if (this.editorUI) {
            this.editorUI.showObjectProperties(object);
        }

        console.log('Selected:', object);
    }

    /**
     * Deselect current object
     */
    deselectObject() {
        if (this.selectedObject) {
            this.selectedObject = null;

            // Hide transform gizmo
            if (this.transformGizmo) {
                this.transformGizmo.setTarget(null);
            }

            // Clear properties panel
            if (this.editorUI) {
                this.editorUI.clearProperties();
            }
        }
    }

    /**
     * Delete selected object
     */
    deleteSelectedObject() {
        if (!this.selectedObject) return;

        // TODO: Implement deletion logic
        console.log('Delete object:', this.selectedObject);

        this.deselectObject();
    }

    /**
     * Save map to JSON
     */
    saveMap() {
        try {
            // TODO: Implement MapSerializer
            console.log('Saving map...');

            const mapData = {
                meta: this.mapLoader.mapData?.meta || {},
                terrain: {
                    // TODO: Export terrain heightmap
                },
                landmarks: Array.from(this.mapLoader.landmarks.values()).map(lm => lm.data),
                paths: this.mapLoader.paths.map(p => p.data),
                extractions: this.mapLoader.extractions.map(e => e.data),
                spawnPoints: this.mapLoader.spawnPoints
            };

            // Download as JSON file
            const json = JSON.stringify(mapData, null, 2);
            const blob = new Blob([json], { type: 'application/json' });
            const url = URL.createObjectURL(blob);

            const a = document.createElement('a');
            a.href = url;
            a.download = 'map.json';
            a.click();

            URL.revokeObjectURL(url);

            this.editorUI.showNotification('Map saved successfully', 'success');
        } catch (error) {
            console.error('Failed to save map:', error);
            this.editorUI.showNotification('Failed to save map', 'error');
        }
    }

    /**
     * Export map for game use
     */
    exportMap() {
        // TODO: Implement optimized export
        this.saveMap(); // For now, same as save
    }

    /**
     * Update loop
     */
    update() {
        this.deltaTime = this.clock.getDelta();

        // Update FPS counter
        this.fpsCounter++;
        this.fpsTime += this.deltaTime;
        if (this.fpsTime >= 1) {
            this.fps = this.fpsCounter;
            this.fpsCounter = 0;
            this.fpsTime = 0;

            // Update UI
            const fpsElement = document.getElementById('fps');
            if (fpsElement) {
                fpsElement.textContent = this.fps;
            }
        }

        // Update camera
        if (this.editorCamera) {
            this.editorCamera.update(this.deltaTime);
        }

        // Update camera position display
        const cameraPosElement = document.getElementById('camera-pos');
        if (cameraPosElement) {
            const pos = this.camera.position;
            cameraPosElement.textContent = `${Math.round(pos.x)}, ${Math.round(pos.y)}, ${Math.round(pos.z)}`;
        }

        // Update map loader (for animations)
        if (this.mapLoader) {
            this.mapLoader.update(this.deltaTime);
        }

        // Update active tool
        if (this.activeTool && this.activeTool.update) {
            this.activeTool.update(this.deltaTime);
        }
    }

    /**
     * Render loop
     */
    animate() {
        requestAnimationFrame(() => this.animate());

        this.update();
        this.renderer.render(this.scene, this.camera);
    }

    /**
     * Hide loading screen
     */
    hideLoadingScreen() {
        if (this.loadingScreen) {
            this.loadingScreen.style.opacity = '0';
            setTimeout(() => {
                this.loadingScreen.style.display = 'none';
            }, 300);
        }
    }

    /**
     * Show error message
     */
    showError(message) {
        const loadingText = document.getElementById('loading-text');
        if (loadingText) {
            loadingText.textContent = message;
            loadingText.style.color = '#e94560';
        }
    }

    /**
     * Toggle grid visibility
     */
    toggleGrid() {
        if (this.gridHelper) {
            this.gridHelper.toggle();
            const message = this.gridHelper.visible ? 'Grid: ON' : 'Grid: OFF';
            this.editorUI.showNotification(message, 'info');
        }
    }

    /**
     * Set camera preset
     */
    setCameraPreset(preset) {
        if (this.editorCamera) {
            this.editorCamera.setPreset(preset);
            const presetNames = {
                'top': 'Top View',
                'side': 'Side View',
                'isometric': 'Isometric View'
            };
            this.editorUI.showNotification(`Camera: ${presetNames[preset]}`, 'info');
        }
    }

    /**
     * Undo last operation
     */
    undo() {
        if (this.undoManager && this.undoManager.undo()) {
            const commandName = this.undoManager.getCurrentCommandName();
            this.editorUI.showNotification(`Undo: ${commandName || 'Action'}`, 'info');
        } else {
            this.editorUI.showNotification('Nothing to undo', 'info');
        }
    }

    /**
     * Redo last undone operation
     */
    redo() {
        if (this.undoManager && this.undoManager.redo()) {
            const commandName = this.undoManager.getCurrentCommandName();
            this.editorUI.showNotification(`Redo: ${commandName || 'Action'}`, 'info');
        } else {
            this.editorUI.showNotification('Nothing to redo', 'info');
        }
    }
}
