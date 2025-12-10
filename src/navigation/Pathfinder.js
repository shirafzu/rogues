/**
 * Pathfinder - A* pathfinding implementation
 * Grid-based pathfinding that respects terrain walkability
 */

import * as THREE from 'three';

/**
 * Priority Queue for A* algorithm
 */
class PriorityQueue {
    constructor() {
        this.elements = [];
    }

    enqueue(element, priority) {
        this.elements.push({ element, priority });
        this.elements.sort((a, b) => a.priority - b.priority);
    }

    dequeue() {
        return this.elements.shift()?.element;
    }

    isEmpty() {
        return this.elements.length === 0;
    }

    clear() {
        this.elements = [];
    }
}

/**
 * Pathfinder class
 */
export class Pathfinder {
    constructor(terrainManager, options = {}) {
        this.terrainManager = terrainManager;

        // Grid settings
        this.cellSize = options.cellSize || 10;
        this.maxSlope = options.maxSlope || 0.8;
        this.maxIterations = options.maxIterations || 5000;

        // Cache for walkability
        this.walkabilityCache = new Map();
        this.cacheExpiry = 10000; // 10 seconds

        // Neighbor offsets (8-directional)
        this.neighbors = [
            { x: 1, z: 0, cost: 1 },
            { x: -1, z: 0, cost: 1 },
            { x: 0, z: 1, cost: 1 },
            { x: 0, z: -1, cost: 1 },
            { x: 1, z: 1, cost: 1.414 },
            { x: -1, z: 1, cost: 1.414 },
            { x: 1, z: -1, cost: 1.414 },
            { x: -1, z: -1, cost: 1.414 }
        ];
    }

    /**
     * Find path between two points
     * @returns {Array<THREE.Vector3>} Path points or empty array if no path
     */
    findPath(start, end, options = {}) {
        const startCell = this.worldToCell(start);
        const endCell = this.worldToCell(end);

        // Quick check if start or end is not walkable
        if (!this.isCellWalkable(startCell.x, startCell.z)) {
            // Find nearest walkable cell
            const nearestStart = this.findNearestWalkable(startCell);
            if (!nearestStart) return [];
            startCell.x = nearestStart.x;
            startCell.z = nearestStart.z;
        }

        if (!this.isCellWalkable(endCell.x, endCell.z)) {
            const nearestEnd = this.findNearestWalkable(endCell);
            if (!nearestEnd) return [];
            endCell.x = nearestEnd.x;
            endCell.z = nearestEnd.z;
        }

        // A* algorithm
        const openSet = new PriorityQueue();
        const cameFrom = new Map();
        const gScore = new Map();
        const fScore = new Map();

        const startKey = this.cellKey(startCell.x, startCell.z);
        const endKey = this.cellKey(endCell.x, endCell.z);

        gScore.set(startKey, 0);
        fScore.set(startKey, this.heuristic(startCell, endCell));
        openSet.enqueue(startCell, fScore.get(startKey));

        const closedSet = new Set();
        let iterations = 0;

        while (!openSet.isEmpty() && iterations < this.maxIterations) {
            iterations++;

            const current = openSet.dequeue();
            const currentKey = this.cellKey(current.x, current.z);

            // Found path
            if (currentKey === endKey) {
                return this.reconstructPath(cameFrom, current, start, end);
            }

            closedSet.add(currentKey);

            // Check neighbors
            for (const neighbor of this.neighbors) {
                const nx = current.x + neighbor.x;
                const nz = current.z + neighbor.z;
                const neighborKey = this.cellKey(nx, nz);

                if (closedSet.has(neighborKey)) continue;
                if (!this.isCellWalkable(nx, nz)) continue;

                // Check if diagonal movement is blocked
                if (neighbor.x !== 0 && neighbor.z !== 0) {
                    if (!this.isCellWalkable(current.x + neighbor.x, current.z) ||
                        !this.isCellWalkable(current.x, current.z + neighbor.z)) {
                        continue;
                    }
                }

                const tentativeG = gScore.get(currentKey) + neighbor.cost;

                if (!gScore.has(neighborKey) || tentativeG < gScore.get(neighborKey)) {
                    cameFrom.set(neighborKey, current);
                    gScore.set(neighborKey, tentativeG);

                    const h = this.heuristic({ x: nx, z: nz }, endCell);
                    fScore.set(neighborKey, tentativeG + h);

                    openSet.enqueue({ x: nx, z: nz }, fScore.get(neighborKey));
                }
            }
        }

        // No path found
        return [];
    }

    /**
     * Reconstruct path from A* result
     */
    reconstructPath(cameFrom, current, worldStart, worldEnd) {
        const path = [];
        const visited = new Set();

        // Add end point first
        path.unshift(this.cellToWorld(current.x, current.z));

        let key = this.cellKey(current.x, current.z);

        while (cameFrom.has(key)) {
            if (visited.has(key)) break; // Prevent infinite loop
            visited.add(key);

            current = cameFrom.get(key);
            key = this.cellKey(current.x, current.z);

            const worldPos = this.cellToWorld(current.x, current.z);
            path.unshift(worldPos);
        }

        // Smooth path
        const smoothedPath = this.smoothPath(path);

        // Replace first and last with exact positions
        if (smoothedPath.length > 0) {
            smoothedPath[0].x = worldStart.x;
            smoothedPath[0].z = worldStart.z;
            smoothedPath[smoothedPath.length - 1].x = worldEnd.x;
            smoothedPath[smoothedPath.length - 1].z = worldEnd.z;
        }

        return smoothedPath;
    }

    /**
     * Smooth path by removing unnecessary waypoints
     */
    smoothPath(path) {
        if (path.length <= 2) return path;

        const smoothed = [path[0]];

        for (let i = 1; i < path.length - 1; i++) {
            const prev = smoothed[smoothed.length - 1];
            const current = path[i];
            const next = path[i + 1];

            // Check if we can skip this point (direct line of sight)
            if (!this.hasLineOfSight(prev, next)) {
                smoothed.push(current);
            }
        }

        smoothed.push(path[path.length - 1]);

        return smoothed;
    }

    /**
     * Check line of sight between two points
     */
    hasLineOfSight(start, end) {
        const dx = end.x - start.x;
        const dz = end.z - start.z;
        const distance = Math.sqrt(dx * dx + dz * dz);
        const steps = Math.ceil(distance / (this.cellSize * 0.5));

        for (let i = 1; i < steps; i++) {
            const t = i / steps;
            const x = start.x + dx * t;
            const z = start.z + dz * t;

            const cell = this.worldToCell({ x, z });
            if (!this.isCellWalkable(cell.x, cell.z)) {
                return false;
            }
        }

        return true;
    }

    /**
     * Calculate heuristic (Manhattan distance with terrain consideration)
     */
    heuristic(a, b) {
        const dx = Math.abs(a.x - b.x);
        const dz = Math.abs(a.z - b.z);
        return dx + dz; // Manhattan distance
    }

    /**
     * Convert world position to cell coordinates
     */
    worldToCell(pos) {
        return {
            x: Math.floor(pos.x / this.cellSize),
            z: Math.floor(pos.z / this.cellSize)
        };
    }

    /**
     * Convert cell coordinates to world position (center of cell)
     */
    cellToWorld(cellX, cellZ) {
        const x = cellX * this.cellSize + this.cellSize / 2;
        const z = cellZ * this.cellSize + this.cellSize / 2;
        const y = this.terrainManager?.getHeightAt(x, z) || 0;

        return new THREE.Vector3(x, y, z);
    }

    /**
     * Get cell key for map storage
     */
    cellKey(x, z) {
        return `${x},${z}`;
    }

    /**
     * Check if cell is walkable
     */
    isCellWalkable(cellX, cellZ) {
        const key = this.cellKey(cellX, cellZ);

        // Check cache
        const cached = this.walkabilityCache.get(key);
        if (cached && Date.now() - cached.time < this.cacheExpiry) {
            return cached.walkable;
        }

        // Calculate walkability
        const worldX = cellX * this.cellSize + this.cellSize / 2;
        const worldZ = cellZ * this.cellSize + this.cellSize / 2;

        let walkable = true;

        if (this.terrainManager) {
            // Check terrain walkability
            walkable = this.terrainManager.isWalkable(worldX, worldZ);

            // Check slope
            if (walkable) {
                const slope = this.terrainManager.getSlopeAt(worldX, worldZ);
                walkable = slope < this.maxSlope;
            }
        }

        // Cache result
        this.walkabilityCache.set(key, {
            walkable,
            time: Date.now()
        });

        return walkable;
    }

    /**
     * Find nearest walkable cell
     */
    findNearestWalkable(cell, maxRadius = 10) {
        for (let r = 1; r <= maxRadius; r++) {
            for (let dx = -r; dx <= r; dx++) {
                for (let dz = -r; dz <= r; dz++) {
                    if (Math.abs(dx) === r || Math.abs(dz) === r) {
                        const nx = cell.x + dx;
                        const nz = cell.z + dz;
                        if (this.isCellWalkable(nx, nz)) {
                            return { x: nx, z: nz };
                        }
                    }
                }
            }
        }
        return null;
    }

    /**
     * Clear walkability cache
     */
    clearCache() {
        this.walkabilityCache.clear();
    }

    /**
     * Get path length
     */
    getPathLength(path) {
        let length = 0;
        for (let i = 1; i < path.length; i++) {
            length += path[i - 1].distanceTo(path[i]);
        }
        return length;
    }

    /**
     * Check if a direct path exists (no obstacles)
     */
    hasDirectPath(start, end) {
        return this.hasLineOfSight(start, end);
    }
}
