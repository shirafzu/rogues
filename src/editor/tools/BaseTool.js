/**
 * BaseTool - Base class for all editor tools
 * All tools should extend this class and implement the event handlers
 */

export class BaseTool {
    constructor(editor) {
        this.editor = editor;
        this.name = 'Base Tool';
        this.isActive = false;
    }

    /**
     * Called when tool is activated
     */
    onActivate() {
        this.isActive = true;
        console.log(`${this.name} activated`);
    }

    /**
     * Called when tool is deactivated
     */
    onDeactivate() {
        this.isActive = false;
        console.log(`${this.name} deactivated`);
    }

    /**
     * Called on mouse down
     * @param {MouseEvent} event
     * @param {Object} intersect - Raycast intersection result
     */
    onMouseDown(event, intersect) {
        // Override in subclass
    }

    /**
     * Called on mouse move
     * @param {MouseEvent} event
     * @param {Object} intersect - Raycast intersection result
     */
    onMouseMove(event, intersect) {
        // Override in subclass
    }

    /**
     * Called on mouse up
     * @param {MouseEvent} event
     * @param {Object} intersect - Raycast intersection result
     */
    onMouseUp(event, intersect) {
        // Override in subclass
    }

    /**
     * Called on key down
     * @param {KeyboardEvent} event
     */
    onKeyDown(event) {
        // Override in subclass
    }

    /**
     * Called on key up
     * @param {KeyboardEvent} event
     */
    onKeyUp(event) {
        // Override in subclass
    }

    /**
     * Called every frame when tool is active
     * @param {number} deltaTime
     */
    update(deltaTime) {
        // Override in subclass
    }

    /**
     * Helper: Get editor scene
     */
    getScene() {
        return this.editor.scene;
    }

    /**
     * Helper: Get terrain manager
     */
    getTerrainManager() {
        return this.editor.terrainManager;
    }

    /**
     * Helper: Get map loader
     */
    getMapLoader() {
        return this.editor.mapLoader;
    }

    /**
     * Helper: Show notification
     */
    showNotification(message, type = 'info') {
        this.editor.editorUI.showNotification(message, type);
    }
}
