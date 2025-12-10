/**
 * ROGUES - Three.js Edition
 * Main Entry Point
 */

import { Game } from './core/Game.js';

// Loading screen helpers
const loadingBar = document.getElementById('loading-bar');
const loadingText = document.getElementById('loading-text');
const loadingScreen = document.getElementById('loading-screen');

function updateLoadingProgress(progress, text) {
    if (loadingBar) loadingBar.style.width = `${progress}%`;
    if (loadingText) loadingText.textContent = text;
}

function hideLoadingScreen() {
    if (loadingScreen) {
        loadingScreen.style.opacity = '0';
        loadingScreen.style.transition = 'opacity 0.5s ease';
        setTimeout(() => {
            loadingScreen.style.display = 'none';
        }, 500);
    }
}

// Initialize game
async function init() {
    try {
        updateLoadingProgress(10, 'Initializing Three.js...');

        // Create game instance
        const game = new Game({
            canvas: document.getElementById('game-canvas'),
            width: window.innerWidth,
            height: window.innerHeight,
            onProgress: (progress, message) => {
                updateLoadingProgress(progress, message);
            }
        });

        updateLoadingProgress(30, 'Setting up renderer...');
        await game.init();

        updateLoadingProgress(100, 'Ready!');

        // Hide loading screen and start game
        setTimeout(() => {
            hideLoadingScreen();
            game.start();
        }, 500);

        // Expose game instance for debugging
        window.game = game;

    } catch (error) {
        console.error('Failed to initialize game:', error);
        updateLoadingProgress(0, `Error: ${error.message}`);
    }
}

// Start initialization when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}
