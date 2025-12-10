/**
 * UndoManager - Manages undo/redo operations
 */

export class UndoManager {
    constructor(maxHistory = 50) {
        this.maxHistory = maxHistory;
        this.history = [];
        this.currentIndex = -1;
    }

    /**
     * Execute and record a command
     */
    execute(command) {
        // Execute the command
        command.execute();

        // Remove any redo history
        this.history = this.history.slice(0, this.currentIndex + 1);

        // Add to history
        this.history.push(command);
        this.currentIndex++;

        // Limit history size
        if (this.history.length > this.maxHistory) {
            this.history.shift();
            this.currentIndex--;
        }
    }

    /**
     * Undo last command
     */
    undo() {
        if (!this.canUndo()) {
            console.log('Nothing to undo');
            return false;
        }

        const command = this.history[this.currentIndex];
        command.undo();
        this.currentIndex--;

        return true;
    }

    /**
     * Redo last undone command
     */
    redo() {
        if (!this.canRedo()) {
            console.log('Nothing to redo');
            return false;
        }

        this.currentIndex++;
        const command = this.history[this.currentIndex];
        command.execute();

        return true;
    }

    /**
     * Check if undo is possible
     */
    canUndo() {
        return this.currentIndex >= 0;
    }

    /**
     * Check if redo is possible
     */
    canRedo() {
        return this.currentIndex < this.history.length - 1;
    }

    /**
     * Clear all history
     */
    clear() {
        this.history = [];
        this.currentIndex = -1;
    }

    /**
     * Get current command name (for UI display)
     */
    getCurrentCommandName() {
        if (this.currentIndex >= 0) {
            return this.history[this.currentIndex].name;
        }
        return null;
    }

    /**
     * Get next redo command name
     */
    getRedoCommandName() {
        if (this.canRedo()) {
            return this.history[this.currentIndex + 1].name;
        }
        return null;
    }
}

/**
 * Base Command class
 */
export class Command {
    constructor(name) {
        this.name = name;
    }

    execute() {
        throw new Error('Command.execute() must be implemented');
    }

    undo() {
        throw new Error('Command.undo() must be implemented');
    }
}

/**
 * MoveCommand - Move an object
 */
export class MoveCommand extends Command {
    constructor(object, oldPosition, newPosition) {
        super('Move Object');
        this.object = object;
        this.oldPosition = oldPosition.clone();
        this.newPosition = newPosition.clone();
    }

    execute() {
        this.object.position.copy(this.newPosition);
    }

    undo() {
        this.object.position.copy(this.oldPosition);
    }
}

/**
 * TerrainModifyCommand - Modify terrain heights
 */
export class TerrainModifyCommand extends Command {
    constructor(terrainManager, affectedIndices, oldHeights, newHeights) {
        super('Modify Terrain');
        this.terrainManager = terrainManager;
        this.affectedIndices = affectedIndices;
        this.oldHeights = oldHeights;
        this.newHeights = newHeights;
    }

    execute() {
        for (let i = 0; i < this.affectedIndices.length; i++) {
            const idx = this.affectedIndices[i];
            this.terrainManager.heightData[idx] = this.newHeights[i];
        }
        this.terrainManager.updateMesh();
    }

    undo() {
        for (let i = 0; i < this.affectedIndices.length; i++) {
            const idx = this.affectedIndices[i];
            this.terrainManager.heightData[idx] = this.oldHeights[i];
        }
        this.terrainManager.updateMesh();
    }
}

/**
 * AddObjectCommand - Add an object to scene
 */
export class AddObjectCommand extends Command {
    constructor(scene, object, data) {
        super('Add Object');
        this.scene = scene;
        this.object = object;
        this.data = data;
    }

    execute() {
        this.scene.add(this.object);
    }

    undo() {
        this.scene.remove(this.object);
    }
}

/**
 * DeleteObjectCommand - Remove an object from scene
 */
export class DeleteObjectCommand extends Command {
    constructor(scene, object, data) {
        super('Delete Object');
        this.scene = scene;
        this.object = object;
        this.data = data;
    }

    execute() {
        this.scene.remove(this.object);
    }

    undo() {
        this.scene.add(this.object);
    }
}

/**
 * CreateRiverCommand - Create a river
 */
export class CreateRiverCommand extends Command {
    constructor(scene, mapLoader, terrainManager, riverMesh, riverData, heightDataBefore) {
        super('Create River');
        this.scene = scene;
        this.mapLoader = mapLoader;
        this.terrainManager = terrainManager;
        this.riverMesh = riverMesh;
        this.riverData = riverData;
        this.heightDataBefore = heightDataBefore;
        this.heightDataAfter = null;
    }

    execute() {
        // Restore terrain to after-carving state if this is a redo
        if (this.heightDataAfter) {
            this.terrainManager.heightData.set(this.heightDataAfter);
            this.terrainManager.updateMesh();
        }

        // Add river mesh to scene
        if (this.riverMesh) {
            this.scene.add(this.riverMesh);
        }

        // Add river data to map
        if (!this.mapLoader.mapData.rivers) {
            this.mapLoader.mapData.rivers = [];
        }
        if (!this.mapLoader.mapData.rivers.includes(this.riverData)) {
            this.mapLoader.mapData.rivers.push(this.riverData);
        }
    }

    undo() {
        // Capture current state before undoing (for redo)
        if (!this.heightDataAfter) {
            this.heightDataAfter = new Float32Array(this.terrainManager.heightData);
        }

        // Restore terrain to before-carving state
        this.terrainManager.heightData.set(this.heightDataBefore);
        this.terrainManager.updateMesh();

        // Remove river mesh from scene
        if (this.riverMesh) {
            this.scene.remove(this.riverMesh);
        }

        // Remove river data from map
        const index = this.mapLoader.mapData.rivers?.indexOf(this.riverData);
        if (index !== undefined && index >= 0) {
            this.mapLoader.mapData.rivers.splice(index, 1);
        }
    }
}

/**
 * CreateWaterBodyCommand - Create a lake/pond/sea
 */
export class CreateWaterBodyCommand extends Command {
    constructor(scene, mapLoader, terrainManager, waterMesh, waterBodyData, heightDataBefore) {
        super('Create Water Body');
        this.scene = scene;
        this.mapLoader = mapLoader;
        this.terrainManager = terrainManager;
        this.waterMesh = waterMesh;
        this.waterBodyData = waterBodyData;
        this.heightDataBefore = heightDataBefore;
        this.heightDataAfter = null;
    }

    execute() {
        // Restore terrain to after-carving state if this is a redo
        if (this.heightDataAfter) {
            this.terrainManager.heightData.set(this.heightDataAfter);
            this.terrainManager.updateMesh();
        }

        // Add water mesh to scene
        if (this.waterMesh) {
            this.scene.add(this.waterMesh);
        }

        // Add water body data to map
        if (!this.mapLoader.mapData.waterBodies) {
            this.mapLoader.mapData.waterBodies = [];
        }
        if (!this.mapLoader.mapData.waterBodies.includes(this.waterBodyData)) {
            this.mapLoader.mapData.waterBodies.push(this.waterBodyData);
        }
    }

    undo() {
        // Capture current state before undoing (for redo)
        if (!this.heightDataAfter) {
            this.heightDataAfter = new Float32Array(this.terrainManager.heightData);
        }

        // Restore terrain to before-carving state
        this.terrainManager.heightData.set(this.heightDataBefore);
        this.terrainManager.updateMesh();

        // Remove water mesh from scene
        if (this.waterMesh) {
            this.scene.remove(this.waterMesh);
        }

        // Remove water body data from map
        const index = this.mapLoader.mapData.waterBodies?.indexOf(this.waterBodyData);
        if (index !== undefined && index >= 0) {
            this.mapLoader.mapData.waterBodies.splice(index, 1);
        }
    }
}
