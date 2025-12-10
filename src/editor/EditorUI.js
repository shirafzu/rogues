/**
 * EditorUI - Manages editor UI interactions and updates
 */

export class EditorUI {
    constructor(editor) {
        this.editor = editor;

        // DOM elements
        this.toolButtons = document.querySelectorAll('.tool-button');
        this.menuButtons = {
            save: document.getElementById('btn-save'),
            export: document.getElementById('btn-export')
        };

        this.propertiesContent = document.getElementById('properties-content');
        this.statusMessage = document.getElementById('status-message');
        this.currentToolDisplay = document.getElementById('current-tool');

        // Setup event listeners
        this.setupEventListeners();
    }

    setupEventListeners() {
        // Tool buttons
        this.toolButtons.forEach(button => {
            button.addEventListener('click', () => {
                const toolName = button.getAttribute('data-tool');
                this.editor.setTool(toolName);
            });
        });

        // Menu buttons
        if (this.menuButtons.save) {
            this.menuButtons.save.addEventListener('click', () => {
                this.editor.saveMap();
            });
        }

        if (this.menuButtons.export) {
            this.menuButtons.export.addEventListener('click', () => {
                this.editor.exportMap();
            });
        }

        // Menu items (dropdowns - to be implemented)
        const menuItems = document.querySelectorAll('.menu-item');
        menuItems.forEach(item => {
            item.addEventListener('click', () => {
                const menuName = item.getAttribute('data-menu');
                this.handleMenuClick(menuName);
            });
        });
    }

    /**
     * Handle menu click (File, Edit, View, Tools)
     */
    handleMenuClick(menuName) {
        // TODO: Implement dropdown menus
        console.log(`Menu clicked: ${menuName}`);
        this.showNotification(`Menu: ${menuName} (not implemented yet)`, 'info');
    }

    /**
     * Set active tool in UI
     */
    setActiveTool(toolName) {
        // Update tool button states
        this.toolButtons.forEach(button => {
            if (button.getAttribute('data-tool') === toolName) {
                button.classList.add('active');
            } else {
                button.classList.remove('active');
            }
        });

        // Update current tool display
        if (this.currentToolDisplay) {
            const toolNames = {
                'select': 'Select',
                'landmark': 'Landmark',
                'terrain-brush': 'Terrain Brush',
                'terrain-smooth': 'Smooth',
                'terrain-flatten': 'Flatten',
                'river': 'River',
                'water-body': 'Lake/Sea',
                'biome-paint': 'Biome Paint'
            };
            this.currentToolDisplay.textContent = toolNames[toolName] || toolName;
        }

        // Show tool instructions in properties panel
        this.showToolInstructions(toolName);
    }

    /**
     * Show tool instructions in properties panel
     */
    showToolInstructions(toolName) {
        if (!this.propertiesContent) return;

        this.propertiesContent.classList.remove('empty');
        this.propertiesContent.innerHTML = '';

        const toolInstructions = {
            'select': {
                name: '選択ツール',
                shortcuts: [
                    { key: 'V', desc: '選択ツールに切り替え' },
                    { key: '左クリック', desc: 'オブジェクトを選択' },
                    { key: 'ドラッグ', desc: 'オブジェクトを移動' },
                    { key: 'Delete', desc: '選択したオブジェクトを削除' }
                ]
            },
            'landmark': {
                name: 'ランドマーク配置',
                shortcuts: [
                    { key: 'L', desc: 'ランドマークツールに切り替え' },
                    { key: '左クリック', desc: 'ランドマークを配置' },
                    { key: 'Tab', desc: 'ランドマークタイプを切り替え' }
                ]
            },
            'terrain-brush': {
                name: '地形ブラシ',
                shortcuts: [
                    { key: 'B', desc: '地形ブラシに切り替え' },
                    { key: '左クリック', desc: '地形を盛り上げる' },
                    { key: 'Shift+左クリック', desc: '地形を掘り下げる' },
                    { key: '[ / ]', desc: 'ブラシサイズ調整' },
                    { key: '- / +', desc: 'ブラシ強度調整' }
                ]
            },
            'terrain-smooth': {
                name: '地形平滑化',
                shortcuts: [
                    { key: 'S', desc: '平滑化ツールに切り替え' },
                    { key: '左クリック', desc: '地形を平滑化' },
                    { key: '[ / ]', desc: 'ブラシサイズ調整' },
                    { key: '- / +', desc: 'ブラシ強度調整' }
                ]
            },
            'terrain-flatten': {
                name: '地形平坦化',
                shortcuts: [
                    { key: 'F', desc: '平坦化ツールに切り替え' },
                    { key: '左クリック', desc: '地形を平らにする' },
                    { key: '[ / ]', desc: 'ブラシサイズ調整' },
                    { key: '- / +', desc: 'ブラシ強度調整' }
                ]
            },
            'river': {
                name: '川作成ツール',
                shortcuts: [
                    { key: 'R', desc: '川ツールに切り替え' },
                    { key: '左クリック', desc: '制御点を配置' },
                    { key: 'Enter', desc: '川を確定（2点以上必要）' },
                    { key: 'Backspace', desc: '最後の制御点を削除' },
                    { key: 'Esc', desc: '作成をキャンセル' },
                    { key: '[ / ]', desc: '川の幅を調整' },
                    { key: '- / +', desc: '掘削深度を調整' }
                ]
            },
            'water-body': {
                name: '湖・海作成ツール',
                shortcuts: [
                    { key: 'W', desc: '湖ツールに切り替え' },
                    { key: '左クリック', desc: '湖・池を配置' },
                    { key: '[ / ]', desc: '半径を調整' },
                    { key: '- / +', desc: '掘削深度を調整' }
                ]
            }
        };

        const instructions = toolInstructions[toolName];
        if (!instructions) {
            this.clearProperties();
            return;
        }

        // Tool name section
        const titleSection = this.createPropertySection(instructions.name);
        this.propertiesContent.appendChild(titleSection);

        // Shortcuts section
        const shortcutsSection = this.createPropertySection('操作方法');

        instructions.shortcuts.forEach(shortcut => {
            const row = document.createElement('div');
            row.className = 'property-row';
            row.style.cssText = 'margin-bottom: 8px; display: flex; justify-content: space-between; align-items: center;';

            const keySpan = document.createElement('span');
            keySpan.style.cssText = 'background: #3a3a4e; padding: 2px 8px; border-radius: 3px; font-family: monospace; font-size: 11px;';
            keySpan.textContent = shortcut.key;

            const descSpan = document.createElement('span');
            descSpan.style.cssText = 'color: #aaa; font-size: 12px; flex: 1; margin-left: 10px;';
            descSpan.textContent = shortcut.desc;

            row.appendChild(keySpan);
            row.appendChild(descSpan);
            shortcutsSection.appendChild(row);
        });

        this.propertiesContent.appendChild(shortcutsSection);

        // Add landmark type selector for landmark tool
        if (toolName === 'landmark') {
            this.addLandmarkTypeSelector();
        }

        // Add brush controls for terrain tools
        if (toolName.startsWith('terrain-')) {
            this.addBrushControls(toolName);
        }

        // Add river/water body controls
        if (toolName === 'river') {
            this.addRiverControls();
        } else if (toolName === 'water-body') {
            this.addWaterBodyControls();
        }
    }

    /**
     * Add brush size and strength controls for terrain tools
     */
    addBrushControls(toolName) {
        const activeTool = this.editor.activeTool;
        if (!activeTool) return;

        const controlsSection = this.createPropertySection('ブラシ設定');

        // Brush Size
        if (activeTool.radius !== undefined) {
            const sizeRow = document.createElement('div');
            sizeRow.className = 'property-row';
            sizeRow.style.marginBottom = '15px';

            const sizeLabel = document.createElement('label');
            sizeLabel.className = 'property-label';
            sizeLabel.textContent = 'ブラシサイズ';

            const sizeControls = document.createElement('div');
            sizeControls.style.display = 'flex';
            sizeControls.style.gap = '5px';
            sizeControls.style.alignItems = 'center';

            const sizeDecrease = document.createElement('button');
            sizeDecrease.className = 'property-button';
            sizeDecrease.textContent = '-';
            sizeDecrease.style.width = '30px';
            sizeDecrease.style.padding = '4px';
            sizeDecrease.style.marginTop = '0';
            sizeDecrease.addEventListener('click', () => {
                activeTool.setRadius(Math.max(10, activeTool.radius - 10));
                this.updateBrushDisplay();
            });

            const sizeValue = document.createElement('span');
            sizeValue.id = 'brush-size-value';
            sizeValue.style.cssText = 'min-width: 40px; text-align: center; font-weight: bold;';
            sizeValue.textContent = activeTool.radius;

            const sizeIncrease = document.createElement('button');
            sizeIncrease.className = 'property-button';
            sizeIncrease.textContent = '+';
            sizeIncrease.style.width = '30px';
            sizeIncrease.style.padding = '4px';
            sizeIncrease.style.marginTop = '0';
            sizeIncrease.addEventListener('click', () => {
                activeTool.setRadius(Math.min(200, activeTool.radius + 10));
                this.updateBrushDisplay();
            });

            sizeControls.appendChild(sizeDecrease);
            sizeControls.appendChild(sizeValue);
            sizeControls.appendChild(sizeIncrease);

            sizeRow.appendChild(sizeLabel);
            sizeRow.appendChild(sizeControls);
            controlsSection.appendChild(sizeRow);
        }

        // Brush Strength
        if (activeTool.strength !== undefined) {
            const strengthRow = document.createElement('div');
            strengthRow.className = 'property-row';

            const strengthLabel = document.createElement('label');
            strengthLabel.className = 'property-label';
            strengthLabel.textContent = 'ブラシ強度';

            const strengthControls = document.createElement('div');
            strengthControls.style.display = 'flex';
            strengthControls.style.gap = '5px';
            strengthControls.style.alignItems = 'center';

            const strengthDecrease = document.createElement('button');
            strengthDecrease.className = 'property-button';
            strengthDecrease.textContent = '-';
            strengthDecrease.style.width = '30px';
            strengthDecrease.style.padding = '4px';
            strengthDecrease.style.marginTop = '0';
            strengthDecrease.addEventListener('click', () => {
                activeTool.setStrength(Math.max(0.1, activeTool.strength - 0.1));
                this.updateBrushDisplay();
            });

            const strengthValue = document.createElement('span');
            strengthValue.id = 'brush-strength-value';
            strengthValue.style.cssText = 'min-width: 40px; text-align: center; font-weight: bold;';
            strengthValue.textContent = activeTool.strength.toFixed(1);

            const strengthIncrease = document.createElement('button');
            strengthIncrease.className = 'property-button';
            strengthIncrease.textContent = '+';
            strengthIncrease.style.width = '30px';
            strengthIncrease.style.padding = '4px';
            strengthIncrease.style.marginTop = '0';
            strengthIncrease.addEventListener('click', () => {
                activeTool.setStrength(Math.min(1.0, activeTool.strength + 0.1));
                this.updateBrushDisplay();
            });

            strengthControls.appendChild(strengthDecrease);
            strengthControls.appendChild(strengthValue);
            strengthControls.appendChild(strengthIncrease);

            strengthRow.appendChild(strengthLabel);
            strengthRow.appendChild(strengthControls);
            controlsSection.appendChild(strengthRow);
        }

        this.propertiesContent.appendChild(controlsSection);
    }

    /**
     * Update brush display values
     */
    updateBrushDisplay() {
        const activeTool = this.editor.activeTool;
        if (!activeTool) return;

        const sizeValue = document.getElementById('brush-size-value');
        if (sizeValue && activeTool.radius !== undefined) {
            sizeValue.textContent = activeTool.radius;
        }

        const strengthValue = document.getElementById('brush-strength-value');
        if (strengthValue && activeTool.strength !== undefined) {
            strengthValue.textContent = activeTool.strength.toFixed(1);
        }
    }

    /**
     * Show object properties in the properties panel
     */
    showObjectProperties(object) {
        if (!this.propertiesContent) return;

        this.propertiesContent.classList.remove('empty');

        // Clear current content
        this.propertiesContent.innerHTML = '';

        // TODO: Build property UI based on object type
        // For now, show basic info
        const section = this.createPropertySection('Object Properties');

        // Object name
        const nameRow = this.createPropertyRow('Name', 'text', object.name || 'Unnamed');
        section.appendChild(nameRow);

        // Position
        if (object.position) {
            const posSection = this.createPropertySection('Position');

            ['x', 'y', 'z'].forEach(axis => {
                const row = this.createPropertyRow(
                    axis.toUpperCase(),
                    'number',
                    object.position[axis].toFixed(2)
                );
                posSection.appendChild(row);
            });

            this.propertiesContent.appendChild(posSection);
        }

        this.propertiesContent.appendChild(section);

        // Delete button
        const deleteBtn = document.createElement('button');
        deleteBtn.className = 'property-button danger';
        deleteBtn.textContent = 'Delete Object';
        deleteBtn.addEventListener('click', () => {
            this.editor.deleteSelectedObject();
        });

        this.propertiesContent.appendChild(deleteBtn);
    }

    /**
     * Clear properties panel
     */
    clearProperties() {
        if (!this.propertiesContent) return;

        this.propertiesContent.innerHTML = '';
        this.propertiesContent.classList.add('empty');
    }

    /**
     * Create a property section
     */
    createPropertySection(title) {
        const section = document.createElement('div');
        section.className = 'property-section';

        const titleElement = document.createElement('div');
        titleElement.className = 'property-section-title';
        titleElement.textContent = title;

        section.appendChild(titleElement);

        return section;
    }

    /**
     * Create a property row (label + input)
     */
    createPropertyRow(label, type, value) {
        const row = document.createElement('div');
        row.className = 'property-row';

        const labelElement = document.createElement('label');
        labelElement.className = 'property-label';
        labelElement.textContent = label;

        const input = document.createElement('input');
        input.className = 'property-input';
        input.type = type;
        input.value = value;

        row.appendChild(labelElement);
        row.appendChild(input);

        return row;
    }

    /**
     * Update status message
     */
    setStatus(message) {
        if (this.statusMessage) {
            this.statusMessage.textContent = message;
        }
    }

    /**
     * Show notification (toast-like message)
     */
    showNotification(message, type = 'info') {
        // Create notification element
        const notification = document.createElement('div');
        notification.style.cssText = `
            position: fixed;
            top: 60px;
            right: 20px;
            padding: 12px 20px;
            background: ${type === 'success' ? '#2d6a30' : type === 'error' ? '#8b3a3a' : '#0f3460'};
            color: white;
            border-radius: 5px;
            box-shadow: 0 4px 6px rgba(0, 0, 0, 0.3);
            z-index: 2000;
            animation: slideIn 0.3s ease;
            font-size: 14px;
        `;

        notification.textContent = message;
        document.body.appendChild(notification);

        // Remove after 3 seconds
        setTimeout(() => {
            notification.style.animation = 'slideOut 0.3s ease';
            setTimeout(() => {
                document.body.removeChild(notification);
            }, 300);
        }, 3000);

        // Add CSS animations if not already present
        if (!document.getElementById('notification-styles')) {
            const style = document.createElement('style');
            style.id = 'notification-styles';
            style.textContent = `
                @keyframes slideIn {
                    from {
                        transform: translateX(400px);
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
                        transform: translateX(400px);
                        opacity: 0;
                    }
                }
            `;
            document.head.appendChild(style);
        }
    }

    /**
     * Update object count in status bar
     */
    updateObjectCount(count) {
        const objectCountElement = document.getElementById('object-count');
        if (objectCountElement) {
            objectCountElement.textContent = count;
        }
    }

    /**
     * Update vertex count in status bar
     */
    updateVertexCount(count) {
        const vertexCountElement = document.getElementById('vertex-count');
        if (vertexCountElement) {
            vertexCountElement.textContent = count.toLocaleString();
        }
    }

    /**
     * Add landmark type selector
     */
    addLandmarkTypeSelector() {
        const activeTool = this.editor.activeTool;
        if (!activeTool || !activeTool.landmarkTypes) return;

        const section = this.createPropertySection('ランドマークタイプ');

        const selectRow = document.createElement('div');
        selectRow.className = 'property-row';
        selectRow.style.cssText = 'margin-top: 8px;';

        const select = document.createElement('select');
        select.style.cssText = 'width: 100%; padding: 6px; background: #2a2a3e; color: #e8e8f0; border: 1px solid #444; border-radius: 3px; font-size: 12px; cursor: pointer;';

        const typeNames = {
            'village': '村 (Village)',
            'volcano': '火山 (Volcano)',
            'ruins': '廃墟 (Ruins)',
            'boss_area': 'ボスエリア (Boss Area)'
        };

        activeTool.landmarkTypes.forEach(type => {
            const option = document.createElement('option');
            option.value = type;
            option.textContent = typeNames[type] || type;
            if (type === activeTool.currentType) {
                option.selected = true;
            }
            select.appendChild(option);
        });

        select.addEventListener('change', (e) => {
            activeTool.setLandmarkType(e.target.value);
        });

        selectRow.appendChild(select);
        section.appendChild(selectRow);
        this.propertiesContent.appendChild(section);
    }

    /**
     * Add river controls
     */
    addRiverControls() {
        const activeTool = this.editor.activeTool;
        if (!activeTool) return;

        const section = this.createPropertySection('川設定');

        // Width control
        if (activeTool.currentWidth !== undefined) {
            const widthRow = this.createSliderControl('幅', activeTool.currentWidth, 5, 100, (value) => {
                activeTool.currentWidth = value;
            });
            section.appendChild(widthRow);
        }

        // Depth control
        if (activeTool.depth !== undefined) {
            const depthRow = this.createSliderControl('深度', activeTool.depth, 1, 20, (value) => {
                activeTool.depth = value;
            });
            section.appendChild(depthRow);
        }

        this.propertiesContent.appendChild(section);
    }

    /**
     * Add water body controls
     */
    addWaterBodyControls() {
        const activeTool = this.editor.activeTool;
        if (!activeTool) return;

        const section = this.createPropertySection('湖設定');

        // Radius control
        if (activeTool.radius !== undefined) {
            const radiusRow = this.createSliderControl('半径', activeTool.radius, 10, 200, (value) => {
                activeTool.setRadius(value);
            });
            section.appendChild(radiusRow);
        }

        // Depth control
        if (activeTool.depth !== undefined) {
            const depthRow = this.createSliderControl('深度', activeTool.depth, 1, 30, (value) => {
                activeTool.setDepth(value);
            });
            section.appendChild(depthRow);
        }

        this.propertiesContent.appendChild(section);
    }

    /**
     * Create slider control
     */
    createSliderControl(label, value, min, max, onChange) {
        const row = document.createElement('div');
        row.className = 'property-row';
        row.style.cssText = 'margin-bottom: 12px;';

        const labelDiv = document.createElement('div');
        labelDiv.style.cssText = 'display: flex; justify-content: space-between; margin-bottom: 4px; font-size: 12px; color: #aaa;';

        const labelSpan = document.createElement('span');
        labelSpan.textContent = label;

        const valueSpan = document.createElement('span');
        valueSpan.style.cssText = 'color: #e8e8f0; font-weight: bold;';
        valueSpan.textContent = Math.round(value);

        labelDiv.appendChild(labelSpan);
        labelDiv.appendChild(valueSpan);

        const slider = document.createElement('input');
        slider.type = 'range';
        slider.min = min;
        slider.max = max;
        slider.value = value;
        slider.style.cssText = 'width: 100%; cursor: pointer;';

        slider.addEventListener('input', (e) => {
            const newValue = parseFloat(e.target.value);
            valueSpan.textContent = Math.round(newValue);
            onChange(newValue);
        });

        row.appendChild(labelDiv);
        row.appendChild(slider);

        return row;
    }
}
