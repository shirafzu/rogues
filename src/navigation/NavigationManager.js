/**
 * NavigationManager - Manages pathfinding for entities
 * Handles path requests, caching, and path following
 */

import * as THREE from 'three';
import { Pathfinder } from './Pathfinder.js';

export class NavigationManager {
    constructor(game, options = {}) {
        this.game = game;
        this.terrainManager = game.terrainManager;

        // Pathfinder
        this.pathfinder = new Pathfinder(this.terrainManager, {
            cellSize: options.cellSize || 10,
            maxSlope: options.maxSlope || 0.8
        });

        // Active paths (entityId -> PathState)
        this.activePaths = new Map();

        // Path cache (startKey_endKey -> path)
        this.pathCache = new Map();
        this.cacheMaxSize = options.cacheMaxSize || 100;
        this.cacheExpiry = options.cacheExpiry || 30000; // 30 seconds

        // Navigation settings
        this.waypointRadius = options.waypointRadius || 5;
        this.repathInterval = options.repathInterval || 2000; // 2 seconds
        this.maxPathAge = options.maxPathAge || 5000; // 5 seconds
    }

    /**
     * Request path for entity
     */
    requestPath(entity, targetPosition, options = {}) {
        if (!entity || !targetPosition) return null;

        const start = entity.position.clone();
        const end = targetPosition instanceof THREE.Vector3
            ? targetPosition.clone()
            : new THREE.Vector3(targetPosition.x, targetPosition.y || 0, targetPosition.z);

        // Check cache first
        const cachedPath = this.getCachedPath(start, end);
        if (cachedPath && !options.forceRepath) {
            return this.setEntityPath(entity, cachedPath, end);
        }

        // Find new path
        const path = this.pathfinder.findPath(start, end, options);

        if (path.length > 0) {
            // Cache path
            this.cachePath(start, end, path);

            // Set entity path
            return this.setEntityPath(entity, path, end);
        }

        return null;
    }

    /**
     * Set path for entity
     */
    setEntityPath(entity, path, targetPosition) {
        const pathState = {
            path: path,
            currentIndex: 0,
            targetPosition: targetPosition,
            startTime: performance.now(),
            lastRepathTime: performance.now()
        };

        this.activePaths.set(entity.id, pathState);

        return pathState;
    }

    /**
     * Get current path for entity
     */
    getEntityPath(entity) {
        return this.activePaths.get(entity?.id);
    }

    /**
     * Clear path for entity
     */
    clearPath(entity) {
        if (!entity) return;
        this.activePaths.delete(entity.id);
    }

    /**
     * Update entity navigation
     * Returns next waypoint position or null if path complete
     */
    updateEntityNavigation(entity, deltaTime) {
        const pathState = this.activePaths.get(entity?.id);
        if (!pathState) return null;

        const { path, currentIndex, targetPosition } = pathState;

        // Path complete
        if (currentIndex >= path.length) {
            this.clearPath(entity);
            return null;
        }

        const currentWaypoint = path[currentIndex];
        const distanceToWaypoint = this.getHorizontalDistance(
            entity.position,
            currentWaypoint
        );

        // Check if reached current waypoint
        if (distanceToWaypoint < this.waypointRadius) {
            pathState.currentIndex++;

            // Check if path complete
            if (pathState.currentIndex >= path.length) {
                this.clearPath(entity);
                return null;
            }

            return path[pathState.currentIndex];
        }

        // Check if path is stale and needs repath
        const now = performance.now();
        if (now - pathState.lastRepathTime > this.repathInterval) {
            // Check if target has moved significantly
            if (targetPosition instanceof THREE.Vector3) {
                const originalTarget = path[path.length - 1];
                const targetMoved = this.getHorizontalDistance(
                    originalTarget,
                    targetPosition
                ) > this.waypointRadius * 3;

                if (targetMoved) {
                    // Request new path
                    this.requestPath(entity, targetPosition, { forceRepath: true });
                    return this.getNextWaypoint(entity);
                }
            }

            pathState.lastRepathTime = now;
        }

        return currentWaypoint;
    }

    /**
     * Get next waypoint for entity
     */
    getNextWaypoint(entity) {
        const pathState = this.activePaths.get(entity?.id);
        if (!pathState || pathState.currentIndex >= pathState.path.length) {
            return null;
        }
        return pathState.path[pathState.currentIndex];
    }

    /**
     * Get remaining path length for entity
     */
    getRemainingPathLength(entity) {
        const pathState = this.activePaths.get(entity?.id);
        if (!pathState) return 0;

        let length = 0;
        const { path, currentIndex } = pathState;

        // Distance to current waypoint
        if (currentIndex < path.length) {
            length += this.getHorizontalDistance(entity.position, path[currentIndex]);
        }

        // Sum remaining waypoints
        for (let i = currentIndex + 1; i < path.length; i++) {
            length += path[i - 1].distanceTo(path[i]);
        }

        return length;
    }

    /**
     * Check if entity has active path
     */
    hasPath(entity) {
        const pathState = this.activePaths.get(entity?.id);
        return pathState && pathState.currentIndex < pathState.path.length;
    }

    /**
     * Check if entity reached destination
     */
    hasReachedDestination(entity, tolerance = null) {
        const pathState = this.activePaths.get(entity?.id);
        if (!pathState) return false;

        const radius = tolerance || this.waypointRadius;
        const distance = this.getHorizontalDistance(
            entity.position,
            pathState.targetPosition
        );

        return distance < radius;
    }

    /**
     * Get cached path
     */
    getCachedPath(start, end) {
        const key = this.getPathCacheKey(start, end);
        const cached = this.pathCache.get(key);

        if (cached && Date.now() - cached.time < this.cacheExpiry) {
            return cached.path.map(p => p.clone());
        }

        return null;
    }

    /**
     * Cache path
     */
    cachePath(start, end, path) {
        // Limit cache size
        if (this.pathCache.size >= this.cacheMaxSize) {
            // Remove oldest entry
            const oldest = this.pathCache.keys().next().value;
            this.pathCache.delete(oldest);
        }

        const key = this.getPathCacheKey(start, end);
        this.pathCache.set(key, {
            path: path.map(p => p.clone()),
            time: Date.now()
        });
    }

    /**
     * Get cache key for path
     */
    getPathCacheKey(start, end) {
        const sx = Math.round(start.x / 10) * 10;
        const sz = Math.round(start.z / 10) * 10;
        const ex = Math.round(end.x / 10) * 10;
        const ez = Math.round(end.z / 10) * 10;
        return `${sx},${sz}_${ex},${ez}`;
    }

    /**
     * Get horizontal distance (ignoring Y)
     */
    getHorizontalDistance(a, b) {
        const dx = a.x - b.x;
        const dz = a.z - b.z;
        return Math.sqrt(dx * dx + dz * dz);
    }

    /**
     * Find random walkable position near point
     */
    findRandomWalkablePosition(center, minRadius, maxRadius) {
        const maxAttempts = 20;

        for (let i = 0; i < maxAttempts; i++) {
            const angle = Math.random() * Math.PI * 2;
            const distance = minRadius + Math.random() * (maxRadius - minRadius);

            const x = center.x + Math.cos(angle) * distance;
            const z = center.z + Math.sin(angle) * distance;

            if (this.terrainManager?.isWalkable(x, z)) {
                const y = this.terrainManager.getHeightAt(x, z);
                return new THREE.Vector3(x, y, z);
            }
        }

        return null;
    }

    /**
     * Find nearest walkable position to target
     */
    findNearestWalkablePosition(target, searchRadius = 50) {
        if (this.terrainManager?.isWalkable(target.x, target.z)) {
            const y = this.terrainManager.getHeightAt(target.x, target.z);
            return new THREE.Vector3(target.x, y, target.z);
        }

        // Spiral search
        const step = 5;
        for (let r = step; r <= searchRadius; r += step) {
            const points = Math.ceil(2 * Math.PI * r / step);
            for (let i = 0; i < points; i++) {
                const angle = (i / points) * Math.PI * 2;
                const x = target.x + Math.cos(angle) * r;
                const z = target.z + Math.sin(angle) * r;

                if (this.terrainManager?.isWalkable(x, z)) {
                    const y = this.terrainManager.getHeightAt(x, z);
                    return new THREE.Vector3(x, y, z);
                }
            }
        }

        return null;
    }

    /**
     * Check if position is walkable
     */
    isWalkable(position) {
        return this.terrainManager?.isWalkable(position.x, position.z) ?? true;
    }

    /**
     * Check if there's a direct path (line of sight)
     */
    hasDirectPath(start, end) {
        return this.pathfinder.hasDirectPath(start, end);
    }

    /**
     * Debug: Get all active paths for visualization
     */
    getActivePathsForDebug() {
        const paths = [];
        for (const [entityId, pathState] of this.activePaths) {
            paths.push({
                entityId,
                path: pathState.path,
                currentIndex: pathState.currentIndex
            });
        }
        return paths;
    }

    /**
     * Clear all cached paths
     */
    clearCache() {
        this.pathCache.clear();
        this.pathfinder.clearCache();
    }

    /**
     * Update (clear expired cache entries)
     */
    update(deltaTime) {
        const now = Date.now();

        // Clean up expired cache entries
        for (const [key, cached] of this.pathCache) {
            if (now - cached.time > this.cacheExpiry) {
                this.pathCache.delete(key);
            }
        }

        // Clean up stale paths
        for (const [entityId, pathState] of this.activePaths) {
            if (now - pathState.startTime > this.maxPathAge * 2) {
                // Path too old, entity might be stuck
                this.activePaths.delete(entityId);
            }
        }
    }

    /**
     * Dispose
     */
    dispose() {
        this.activePaths.clear();
        this.pathCache.clear();
        this.pathfinder.clearCache();
    }
}
