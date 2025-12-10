/**
 * InputVisualizer - Core input visualization system
 * Manages all input indicators and integrates with GestureDetector
 *
 * Ported from js/systems/UIManager.js (lines 999-1357)
 */

import { ScreenSpaceRenderer } from '../effects/ScreenSpaceRenderer.js';
import {
    JoystickIndicator,
    TapIndicator,
    FlickIndicator,
    TrailIndicator,
    ThresholdIndicator,
    AnimationManager
} from '../effects/InputIndicators.js';

export class InputVisualizer {
    constructor(game) {
        this.game = game;

        // Create screen-space renderer
        this.renderer = new ScreenSpaceRenderer(game);

        // Create indicator instances
        this.indicators = {
            joystick: new JoystickIndicator(),
            tap: new TapIndicator(),
            flick: new FlickIndicator(),
            trail: new TrailIndicator(),
            threshold: new ThresholdIndicator()
        };

        // Animation manager for animated indicators
        this.animationManager = new AnimationManager();

        // Input state tracking
        this.currentInputState = null;

        // Gesture detection thresholds (from js implementation)
        this.LONG_SCROLL_THRESHOLD = 250;  // px
        this.THRESHOLD_INDICATOR_MIN_DISTANCE = 150; // px
        this.LONG_PRESS_TIME = 500; // ms

        console.log('[InputVisualizer] Initialized');
    }

    /**
     * Main update method - called every frame
     * js: updateInputVisualization() (1230-1277)
     *
     * @param {Object} inputState - Current input state from InputManager
     */
    update(inputState) {
        if (!inputState) return;

        this.currentInputState = inputState;

        // Clear previous frame's drawings
        this.renderer.clear();

        // Update animated indicators
        this.animationManager.update(this.renderer);

        // Handle pointer down state (dragging)
        if (inputState.isPointerDown) {
            this.updateDragVisuals(inputState);
        }
    }

    /**
     * Update visuals during drag
     */
    updateDragVisuals(inputState) {
        const { pointerStartScreen, pointerCurrentScreen, dragDistance, dragDuration } = inputState;

        if (!pointerStartScreen || !pointerCurrentScreen) return;

        // Always show joystick during drag
        this.showJoystick(
            pointerStartScreen.x,
            pointerStartScreen.y,
            pointerCurrentScreen.x,
            pointerCurrentScreen.y
        );

        // Show long-distance indicators
        if (dragDistance > this.LONG_SCROLL_THRESHOLD || dragDuration > this.LONG_PRESS_TIME) {
            // Show trail
            this.showTrail(
                pointerStartScreen.x,
                pointerStartScreen.y,
                pointerCurrentScreen.x,
                pointerCurrentScreen.y
            );

            // Show threshold circle if distance is significant
            if (dragDistance > this.THRESHOLD_INDICATOR_MIN_DISTANCE) {
                this.showThreshold(
                    pointerStartScreen.x,
                    pointerStartScreen.y,
                    pointerCurrentScreen.x,
                    pointerCurrentScreen.y,
                    this.LONG_SCROLL_THRESHOLD
                );
            }
        }
    }

    /**
     * Show virtual joystick
     */
    showJoystick(baseX, baseY, stickX, stickY) {
        this.indicators.joystick.show(this.renderer, baseX, baseY, stickX, stickY);
    }

    /**
     * Hide joystick
     */
    hideJoystick() {
        this.indicators.joystick.hide();
    }

    /**
     * Show tap indicator animation
     * Called when a tap gesture is detected
     */
    showTap(screenX, screenY) {
        const indicator = new TapIndicator();
        indicator.show(this.renderer, screenX, screenY, () => {
            // Animation complete callback
        });
        this.animationManager.add(indicator);
    }

    /**
     * Show flick indicator animation
     * Called when a swipe/flick gesture is detected
     */
    showFlick(screenX, screenY, dirX, dirY) {
        const indicator = new FlickIndicator();
        indicator.show(this.renderer, screenX, screenY, dirX, dirY, () => {
            // Animation complete callback
        });
        this.animationManager.add(indicator);
    }

    /**
     * Show trail indicator
     */
    showTrail(startX, startY, endX, endY) {
        this.indicators.trail.show(this.renderer, startX, startY, endX, endY);
    }

    /**
     * Hide trail indicator
     */
    hideTrail() {
        this.indicators.trail.hide();
    }

    /**
     * Show threshold indicator
     */
    showThreshold(centerX, centerY, currentX, currentY, threshold) {
        this.indicators.threshold.show(this.renderer, centerX, centerY, currentX, currentY, threshold);
    }

    /**
     * Hide threshold indicator
     */
    hideThreshold() {
        this.indicators.threshold.hide();
    }

    /**
     * Handle gesture detected event
     * Called by GestureDetector when a gesture is recognized
     */
    onGestureDetected(gestureData) {
        const { type, endScreenPosition, direction } = gestureData;

        // Show appropriate indicator based on gesture type
        switch (type) {
            case 'tap':
            case 'moving_tap':
                if (endScreenPosition) {
                    this.showTap(endScreenPosition.x, endScreenPosition.y);
                }
                break;

            case 'swipe':
                if (endScreenPosition && direction) {
                    // Normalize direction
                    const length = Math.sqrt(direction.x * direction.x + direction.y * direction.y);
                    if (length > 0) {
                        const dirX = direction.x / length;
                        const dirY = direction.y / length;
                        this.showFlick(endScreenPosition.x, endScreenPosition.y, dirX, dirY);
                    }
                }
                break;

            case 'long_scroll':
                // Trail is already shown during drag, just trigger animation on release
                if (endScreenPosition) {
                    this.showFlick(endScreenPosition.x, endScreenPosition.y, 0, 1);
                }
                break;
        }
    }

    /**
     * Hide all indicators
     */
    hideAll() {
        this.hideJoystick();
        this.hideTrail();
        this.hideThreshold();
        this.animationManager.clear();
    }

    /**
     * Render UI overlay
     * Call this in the game's render loop after rendering the main scene
     */
    render(mainRenderer) {
        this.renderer.render(mainRenderer);
    }

    /**
     * Dispose resources
     */
    dispose() {
        this.renderer.dispose();
        this.hideAll();
        console.log('[InputVisualizer] Disposed');
    }
}
