/**
 * InputIndicators - Visual indicators for user input
 * 5 types: Joystick, Tap, Flick, Trail, Threshold
 *
 * Ported from js/systems/UIManager.js (lines 1043-1347)
 */

/**
 * JoystickIndicator - Virtual joystick display during drag
 * Shows base circle and stick circle
 * js: showVirtualJoystick() (1043-1074)
 */
export class JoystickIndicator {
    constructor() {
        this.isVisible = false;
        this.baseX = 0;
        this.baseY = 0;
        this.stickX = 0;
        this.stickY = 0;

        // Constants from js implementation
        this.BASE_RADIUS = 60;
        this.STICK_RADIUS = 25;
    }

    /**
     * Show joystick at specified positions
     */
    show(renderer, baseX, baseY, stickX, stickY) {
        this.isVisible = true;
        this.baseX = baseX;
        this.baseY = baseY;
        this.stickX = stickX;
        this.stickY = stickY;

        // Draw base circle
        renderer.drawCircle(baseX, baseY, this.BASE_RADIUS, 0xffffff, 0.2);
        renderer.drawCircleOutline(baseX, baseY, this.BASE_RADIUS, 0xffffff, 2, 0.4);

        // Draw stick circle
        renderer.drawCircle(stickX, stickY, this.STICK_RADIUS, 0xffffff, 0.6);
        renderer.drawCircleOutline(stickX, stickY, this.STICK_RADIUS, 0xffffff, 2, 1.0);
    }

    hide() {
        this.isVisible = false;
    }
}

/**
 * TapIndicator - Expanding ring animation on tap
 * js: showTapIndicator() (1137-1177)
 */
export class TapIndicator {
    constructor() {
        this.isAnimating = false;
        this.x = 0;
        this.y = 0;
        this.startTime = 0;
        this.duration = 350; // ms
        this.startRadius = 10;
        this.endRadius = 40;
        this.color = 0x00ff00; // Green
    }

    /**
     * Start tap indicator animation
     */
    show(renderer, x, y, onComplete) {
        this.isAnimating = true;
        this.x = x;
        this.y = y;
        this.startTime = performance.now();
        this.onComplete = onComplete;
    }

    /**
     * Update animation (call every frame)
     */
    update(renderer) {
        if (!this.isAnimating) return;

        const elapsed = performance.now() - this.startTime;
        const progress = Math.min(elapsed / this.duration, 1);

        // Calculate current radius and opacity
        const radius = this.startRadius + progress * (this.endRadius - this.startRadius);
        const opacity = 1 - progress;

        // Draw expanding ring
        renderer.drawCircleOutline(this.x, this.y, radius, this.color, 4, opacity);

        // Complete animation
        if (progress >= 1) {
            this.isAnimating = false;
            if (this.onComplete) {
                this.onComplete();
            }
        }
    }
}

/**
 * FlickIndicator - Directional arrow animation on swipe
 * js: showFlickIndicator() (1093-1132)
 */
export class FlickIndicator {
    constructor() {
        this.isAnimating = false;
        this.x = 0;
        this.y = 0;
        this.dirX = 0;
        this.dirY = 0;
        this.startTime = 0;
        this.duration = 400; // ms
        this.startLength = 40;
        this.endLength = 100;
        this.color = 0xff9800; // Orange
    }

    /**
     * Start flick indicator animation
     */
    show(renderer, x, y, dirX, dirY, onComplete) {
        this.isAnimating = true;
        this.x = x;
        this.y = y;
        this.dirX = dirX;
        this.dirY = dirY;
        this.startTime = performance.now();
        this.onComplete = onComplete;
    }

    /**
     * Update animation (call every frame)
     */
    update(renderer) {
        if (!this.isAnimating) return;

        const elapsed = performance.now() - this.startTime;
        const progress = Math.min(elapsed / this.duration, 1);

        // Calculate current length and opacity
        const length = this.startLength + progress * (this.endLength - this.startLength);
        const opacity = 1 - progress;

        // Draw arrow
        renderer.drawArrow(this.x, this.y, this.dirX, this.dirY, length, this.color, 4, opacity);

        // Complete animation
        if (progress >= 1) {
            this.isAnimating = false;
            if (this.onComplete) {
                this.onComplete();
            }
        }
    }
}

/**
 * TrailIndicator - Dashed line trail for long-distance drag
 * js: showLongDistanceIndicator() (1182-1225)
 */
export class TrailIndicator {
    constructor() {
        this.isVisible = false;
        this.startX = 0;
        this.startY = 0;
        this.endX = 0;
        this.endY = 0;
        this.color = 0xffff00; // Yellow
        this.dashLength = 10;
    }

    /**
     * Show trail from start to end position
     */
    show(renderer, startX, startY, endX, endY) {
        this.isVisible = true;
        this.startX = startX;
        this.startY = startY;
        this.endX = endX;
        this.endY = endY;

        // Draw dashed line trail
        renderer.drawDashedLine(startX, startY, endX, endY, this.color, 3, 0.6, this.dashLength);

        // Draw circle at end point
        renderer.drawCircle(endX, endY, 8, this.color, 0.8);
    }

    hide() {
        this.isVisible = false;
    }
}

/**
 * ThresholdIndicator - Circular threshold boundary with distance line
 * js: showLongDistanceThreshold() (1301-1347)
 */
export class ThresholdIndicator {
    constructor() {
        this.isVisible = false;
        this.centerX = 0;
        this.centerY = 0;
        this.threshold = 0;
        this.currentX = 0;
        this.currentY = 0;
        this.color = 0xffff00; // Yellow
    }

    /**
     * Show threshold circle and distance line
     */
    show(renderer, centerX, centerY, currentX, currentY, threshold) {
        this.isVisible = true;
        this.centerX = centerX;
        this.centerY = centerY;
        this.currentX = currentX;
        this.currentY = currentY;
        this.threshold = threshold;

        // Draw threshold circle
        renderer.drawCircleOutline(centerX, centerY, threshold, this.color, 2, 0.4);

        // Calculate current distance
        const dx = currentX - centerX;
        const dy = currentY - centerY;
        const distance = Math.sqrt(dx * dx + dy * dy);

        // Draw distance line from center to current position
        if (distance > 0) {
            const angle = Math.atan2(dy, dx);
            const lineEndX = centerX + Math.cos(angle) * Math.min(distance, threshold);
            const lineEndY = centerY + Math.sin(angle) * Math.min(distance, threshold);

            renderer.drawLine(centerX, centerY, lineEndX, lineEndY, this.color, 2, 0.6);
        }

        // Draw marker at current position if within threshold
        if (distance <= threshold) {
            renderer.drawCircle(currentX, currentY, 6, this.color, 0.8);
        }
    }

    hide() {
        this.isVisible = false;
    }
}

/**
 * AnimationManager - Manages multiple animated indicators
 */
export class AnimationManager {
    constructor() {
        this.animations = [];
    }

    /**
     * Add animation to manager
     */
    add(indicator) {
        this.animations.push(indicator);
    }

    /**
     * Update all animations
     */
    update(renderer) {
        // Update all animations and remove completed ones
        this.animations = this.animations.filter(indicator => {
            if (indicator.isAnimating) {
                indicator.update(renderer);
                return true;
            }
            return false;
        });
    }

    /**
     * Clear all animations
     */
    clear() {
        this.animations = [];
    }

    /**
     * Get animation count
     */
    count() {
        return this.animations.length;
    }
}
