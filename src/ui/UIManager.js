/**
 * UIManager - Manages game UI elements
 * HUD, health bars, minimap, notifications
 */

export class UIManager {
    constructor(game) {
        this.game = game;

        // UI elements
        this.elements = {
            hud: null,
            healthBar: null,
            enemyHealthBars: new Map(),
            minimap: null,
            notifications: []
        };

        // Settings
        this.showEnemyHealthBars = true;
        this.healthBarDistance = 200;

        this.init();
    }

    /**
     * Initialize UI
     */
    init() {
        this.createHUD();
        this.createNotificationContainer();
    }

    /**
     * Create HUD overlay
     */
    createHUD() {
        // HUD container
        const hud = document.createElement('div');
        hud.id = 'game-hud';
        hud.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            pointer-events: none;
            z-index: 100;
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
        `;

        // Health bar
        const healthContainer = document.createElement('div');
        healthContainer.style.cssText = `
            position: absolute;
            bottom: 40px;
            left: 50%;
            transform: translateX(-50%);
            width: 400px;
            pointer-events: none;
        `;

        const healthLabel = document.createElement('div');
        healthLabel.textContent = 'HP';
        healthLabel.style.cssText = `
            color: white;
            font-size: 14px;
            font-weight: bold;
            margin-bottom: 5px;
            text-shadow: 2px 2px 4px rgba(0,0,0,0.8);
        `;

        const healthBarBg = document.createElement('div');
        healthBarBg.style.cssText = `
            width: 100%;
            height: 30px;
            background: rgba(0, 0, 0, 0.5);
            border: 2px solid rgba(255, 255, 255, 0.3);
            border-radius: 15px;
            overflow: hidden;
        `;

        const healthBarFill = document.createElement('div');
        healthBarFill.id = 'player-health-fill';
        healthBarFill.style.cssText = `
            width: 100%;
            height: 100%;
            background: linear-gradient(90deg, #e74c3c 0%, #c0392b 100%);
            transition: width 0.3s ease;
        `;

        const healthText = document.createElement('div');
        healthText.id = 'player-health-text';
        healthText.style.cssText = `
            position: absolute;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            color: white;
            font-size: 16px;
            font-weight: bold;
            text-shadow: 2px 2px 4px rgba(0,0,0,0.8);
        `;
        healthText.textContent = '100 / 100';

        healthBarBg.appendChild(healthBarFill);
        healthContainer.appendChild(healthLabel);
        healthContainer.appendChild(healthBarBg);
        healthBarBg.appendChild(healthText);

        // Controls info
        const controlsInfo = document.createElement('div');
        controlsInfo.style.cssText = `
            position: absolute;
            bottom: 100px;
            left: 20px;
            color: white;
            font-size: 14px;
            text-shadow: 2px 2px 4px rgba(0,0,0,0.8);
            line-height: 1.6;
        `;
        controlsInfo.innerHTML = `
            <div style="font-weight: bold; margin-bottom: 5px;">基本操作:</div>
            <div>WASD/矢印 - 移動</div>
            <div>マウス - タップ/スワイプ/長押し</div>
            <div>ホイール - ズーム</div>
            <div style="margin-top: 8px; font-size: 12px; opacity: 0.7;">詳細は右上のガイドを参照</div>
        `;

        // Combat stats
        const statsInfo = document.createElement('div');
        statsInfo.id = 'combat-stats';
        statsInfo.style.cssText = `
            position: absolute;
            top: 20px;
            right: 20px;
            color: white;
            font-size: 14px;
            text-shadow: 2px 2px 4px rgba(0,0,0,0.8);
            line-height: 1.6;
            text-align: right;
        `;

        hud.appendChild(healthContainer);
        hud.appendChild(controlsInfo);
        hud.appendChild(statsInfo);

        document.body.appendChild(hud);

        this.elements.hud = hud;
        this.elements.healthBar = {
            fill: healthBarFill,
            text: healthText
        };
    }

    /**
     * Create notification container
     */
    createNotificationContainer() {
        const container = document.createElement('div');
        container.id = 'notifications';
        container.style.cssText = `
            position: fixed;
            top: 20px;
            left: 50%;
            transform: translateX(-50%);
            width: 400px;
            pointer-events: none;
            z-index: 200;
        `;
        document.body.appendChild(container);

        this.elements.notificationContainer = container;
    }

    /**
     * Update player health display
     */
    updatePlayerHealth(hp, maxHp) {
        if (!this.elements.healthBar) return;

        const percentage = (hp / maxHp) * 100;
        this.elements.healthBar.fill.style.width = `${percentage}%`;
        this.elements.healthBar.text.textContent = `${Math.ceil(hp)} / ${maxHp}`;

        // Change color based on health
        if (percentage > 50) {
            this.elements.healthBar.fill.style.background =
                'linear-gradient(90deg, #e74c3c 0%, #c0392b 100%)';
        } else if (percentage > 25) {
            this.elements.healthBar.fill.style.background =
                'linear-gradient(90deg, #f39c12 0%, #e67e22 100%)';
        } else {
            this.elements.healthBar.fill.style.background =
                'linear-gradient(90deg, #95a5a6 0%, #7f8c8d 100%)';
        }
    }

    /**
     * Update combat stats
     */
    updateCombatStats(stats) {
        const statsDiv = document.getElementById('combat-stats');
        if (!statsDiv) return;

        statsDiv.innerHTML = `
            <div style="font-weight: bold; margin-bottom: 5px;">戦闘統計:</div>
            <div>与ダメージ: ${Math.floor(stats.damageDealt)}</div>
            <div>被ダメージ: ${Math.floor(stats.damageTaken)}</div>
            <div>撃破数: ${stats.enemiesKilled}</div>
        `;
    }

    /**
     * Show notification
     */
    showNotification(message, type = 'info', duration = 3000) {
        const notification = document.createElement('div');
        notification.className = 'notification';
        notification.style.cssText = `
            background: rgba(0, 0, 0, 0.8);
            color: white;
            padding: 15px 20px;
            margin-bottom: 10px;
            border-radius: 5px;
            border-left: 4px solid ${this.getNotificationColor(type)};
            box-shadow: 0 4px 6px rgba(0,0,0,0.3);
            animation: slideIn 0.3s ease;
            font-size: 14px;
        `;
        notification.textContent = message;

        this.elements.notificationContainer.appendChild(notification);
        this.elements.notifications.push(notification);

        // Auto remove
        setTimeout(() => {
            notification.style.animation = 'slideOut 0.3s ease';
            setTimeout(() => {
                notification.remove();
                const index = this.elements.notifications.indexOf(notification);
                if (index !== -1) {
                    this.elements.notifications.splice(index, 1);
                }
            }, 300);
        }, duration);
    }

    /**
     * Get notification color by type
     */
    getNotificationColor(type) {
        switch (type) {
            case 'success': return '#27ae60';
            case 'warning': return '#f39c12';
            case 'error': return '#e74c3c';
            case 'info':
            default: return '#3498db';
        }
    }

    /**
     * Show damage number
     */
    showDamageNumber(position, amount, type = 'damage') {
        // Convert 3D position to screen position
        const camera = this.game.cameraController.camera;
        const canvas = this.game.canvas;

        const vector = position.clone();
        vector.project(camera);

        const x = (vector.x * 0.5 + 0.5) * canvas.clientWidth;
        const y = (-(vector.y * 0.5) + 0.5) * canvas.clientHeight;

        // Create damage number element
        const damageEl = document.createElement('div');
        damageEl.style.cssText = `
            position: fixed;
            left: ${x}px;
            top: ${y}px;
            color: ${type === 'heal' ? '#2ecc71' : '#e74c3c'};
            font-size: 24px;
            font-weight: bold;
            text-shadow: 2px 2px 4px rgba(0,0,0,0.8);
            pointer-events: none;
            z-index: 150;
            animation: floatUp 1s ease forwards;
        `;
        damageEl.textContent = type === 'heal' ? `+${Math.ceil(amount)}` : `-${Math.ceil(amount)}`;

        document.body.appendChild(damageEl);

        // Remove after animation
        setTimeout(() => {
            damageEl.remove();
        }, 1000);
    }





    /**
     * Update (called each frame)
     */
    update(deltaTime) {
        // Update enemy health bars would go here
        // For now, we'll skip this to keep it simple
    }

    /**
     * Add CSS animations
     */
    addStyles() {
        if (document.getElementById('ui-styles')) return;

        const style = document.createElement('style');
        style.id = 'ui-styles';
        style.textContent = `
            @keyframes slideIn {
                from {
                    transform: translateX(-20px);
                    opacity: 0;
                }
                to {
                    transform: translateX(0);
                    opacity: 1;
                }
            }

            @keyframes slideOut {
                from {
                    transform: translateX(0);
                    opacity: 1;
                }
                to {
                    transform: translateX(20px);
                    opacity: 0;
                }
            }

            @keyframes floatUp {
                from {
                    transform: translateY(0);
                    opacity: 1;
                }
                to {
                    transform: translateY(-50px);
                    opacity: 0;
                }
            }
        `;
        document.head.appendChild(style);
    }

    /**
     * Dispose
     */
    dispose() {
        if (this.elements.hud) {
            this.elements.hud.remove();
        }
        if (this.elements.notificationContainer) {
            this.elements.notificationContainer.remove();
        }
    }
}
