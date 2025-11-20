// ===== APPLICATION PRINCIPALE =====
// Point d'entrée et orchestration

const app = {
    // État global
    blocks: [],
    connections: [],
    states: [],
    displayPeriod: 0,
    isPlaying: false,
    nextId: 1,
    timeUnit: 'month', // 'month' ou 'year'
    
    config: {
        totalPeriods: 360,
        startDate: new Date(2025, 0, 1)
    },
    
    draggedBlock: null,
    connectingFrom: null,
    isDeleteMode: false,
    
    // === INITIALIZATION ===
    
    init: function() {
        console.log('🚀 Initializing app...');
        
        // Setup UI
        UIManager.setupSidebarDragDrop();
        ViewportManager.init();
        
        // Setup timeline slider
        document.getElementById('timeline-slider').addEventListener('input', (e) => {
            let value = parseInt(e.target.value);
            if (this.timeUnit === 'year') {
                value = value * 12;
            }
            this.setDisplayPeriod(value);
        });
        
        // Start auto-save
        StorageManager.startAutoSave(30);
        
        // Try to load from localStorage
        const loaded = StorageManager.loadFromLocalStorage();
        if (loaded) {
            console.log('✅ Auto-loaded previous session');
        }
        
        console.log('✅ App initialized');
    },
    
    toggleDeleteMode: function() {
        this.isDeleteMode = !this.isDeleteMode;
        const btn = document.getElementById('btn-delete-mode');
        const canvas = document.getElementById('canvas');
        
        if (this.isDeleteMode) {
            btn.classList.add('active');
            btn.style.background = '#EF4444';
            btn.style.color = 'white';
            canvas.classList.add('delete-mode');
        } else {
            btn.classList.remove('active');
            btn.style.background = '';
            btn.style.color = '';
            canvas.classList.remove('delete-mode');
        }
    },

    // === BLOCK MANAGEMENT ===
    
    addBlock: function(type, x, y) {
        const definition = blockDefinitions[type];
        if (!definition) {
            console.error('Unknown block type:', type);
            return;
        }
        
        const block = {
            id: this.nextId++,
            type,
            x,
            y,
            params: { ...definition.defaultParams },
            state: {},
            display: {}
        };
        
        this.blocks.push(block);
        UIManager.renderBlock(block);
        
        console.log('✅ Block added:', block);
    },
    
    deleteBlock: function(blockId) {
        // Remove block
        this.blocks = this.blocks.filter(b => b.id !== blockId);
        
        // Remove connections
        ConnectionManager.removeAllForBlock(blockId);
        
        // Remove from DOM
        const blockEl = document.querySelector(`[data-block-id="${blockId}"]`);
        if (blockEl) blockEl.remove();
        
        // Re-render connections
        ConnectionManager.render();
        
        console.log('✅ Block deleted:', blockId);
    },
    
    updateBlockParam: function(blockId, paramKey, value) {
        const block = this.blocks.find(b => b.id === blockId);
        if (!block) return;
        
        block.params[paramKey] = value;
        console.log('✅ Block param updated:', blockId, paramKey, value);
    },
    
    editBlock: function(blockId) {
        const block = this.blocks.find(b => b.id === blockId);
        if (!block) return;
        
        const definition = blockDefinitions[block.type];
        
        // Mettre à jour le titre du modal
        document.getElementById('modal-title').textContent = `Configuration - ${definition.name}`;
        
        // Générer le contenu du modal
        const modalBody = document.getElementById('modal-body');
        modalBody.innerHTML = Object.keys(block.params).map(key => {
            const value = block.params[key];
            const isBool = typeof value === 'boolean';
            
            if (isBool) {
                return `
                    <div class="form-group">
                        <label>
                            <input type="checkbox" ${value ? 'checked' : ''} 
                                onchange="app.updateBlockParam(${block.id}, '${key}', this.checked)" />
                            ${key}
                        </label>
                    </div>
                `;
            } else {
                return `
                    <div class="form-group">
                        <label>${key}</label>
                        <input type="number" value="${value}" 
                            onchange="app.updateBlockParam(${block.id}, '${key}', parseFloat(this.value))" />
                    </div>
                `;
            }
        }).join('');
        
        // Afficher le modal
        document.getElementById('config-modal').classList.add('show');
    },
    
    closeModal: function() {
        document.getElementById('config-modal').classList.remove('show');
    },
    
    // === SIMULATION ===
    
    runSimulation: function() {
        console.log('🔄 Running simulation...');
        
        if (this.blocks.length === 0) {
            alert('Ajoutez des blocs sur le canvas !');
            return;
        }
        
        // Run simulation
        this.states = SimulationEngine.run(this.blocks, this.connections, this.config);
        
        // Update display
        this.setDisplayPeriod(this.displayPeriod);
        
        console.log('✅ Simulation complete. States:', this.states.length);
    },
    
    // === TIMELINE ===
    
    setDisplayPeriod: function(period) {
        period = Math.max(0, Math.min(period, this.config.totalPeriods - 1));
        this.displayPeriod = period;
        UIManager.updateDisplay();
    },
    
    stepForward: function() {
        const step = this.timeUnit === 'year' ? 12 : 1;
        this.setDisplayPeriod(this.displayPeriod + step);
    },
    
    stepBackward: function() {
        const step = this.timeUnit === 'year' ? 12 : 1;
        this.setDisplayPeriod(this.displayPeriod - step);
    },
    
    togglePlay: function() {
        this.isPlaying = !this.isPlaying;
        
        if (this.isPlaying) {
            const step = this.timeUnit === 'year' ? 12 : 1;
            this.playInterval = setInterval(() => {
                if (this.displayPeriod >= this.config.totalPeriods - 1) {
                    this.togglePlay();
                    return;
                }
                this.setDisplayPeriod(this.displayPeriod + step);
            }, 100);
        } else {
            clearInterval(this.playInterval);
        }
    },
    
    // === TIME UNIT TOGGLE ===
    
    toggleTimeUnit: function() {
        const slider = document.getElementById('timeline-slider');
        const timeunitDisplay = document.getElementById('timeunit-display');
        const periodMax = document.getElementById('period-max');
        
        if (this.timeUnit === 'month') {
            // Switch to year mode
            this.timeUnit = 'year';
            timeunitDisplay.textContent = 'Année';
            
            // Adjust slider
            slider.max = 29; // 30 years (0-29)
            slider.step = 1;
            
            // Convert current period to year
            const currentYear = Math.floor(this.displayPeriod / 12);
            slider.value = currentYear;
            this.displayPeriod = currentYear * 12; // Snap to start of year
            
            periodMax.textContent = '29';
            
        } else {
            // Switch to month mode
            this.timeUnit = 'month';
            timeunitDisplay.textContent = 'Mois';
            
            // Adjust slider
            slider.max = 359; // 360 months (0-359)
            slider.step = 1;
            slider.value = this.displayPeriod;
            
            periodMax.textContent = '359';
        }
        
        UIManager.updateDisplay();
    },
    
    // === RESET ===
    
    reset: function() {
        if (!confirm('Réinitialiser tout ?')) return;
        
        // Clear blocks from DOM
        document.querySelectorAll('.block').forEach(el => el.remove());
        
        // Clear SVG
        document.getElementById('connections').innerHTML = '';
        
        // Reset state
        this.blocks = [];
        this.connections = [];
        this.states = [];
        this.displayPeriod = 0;
        this.nextId = 1;
        
        // Reset time unit to month
        if (this.timeUnit === 'year') {
            this.toggleTimeUnit();
        }
        
        // Reset display
        UIManager.updateDisplay();
        
        // Reset Viewport
        ViewportManager.scale = 1;
        ViewportManager.offsetX = 0;
        ViewportManager.offsetY = 0;
        ViewportManager.update();
        
        console.log('✅ App reset');
    }
};

// === STARTUP ===
document.addEventListener('DOMContentLoaded', () => {
    app.init();
});