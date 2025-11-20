// ===== STORAGE =====
// Import/Export JSON et sauvegarde

const StorageManager = {
    // === EXPORT ===
    
    exportToJSON: function() {
        const data = {
            version: '1.0',
            exportedAt: new Date().toISOString(),
            blocks: app.blocks.map(block => ({
                id: block.id,
                type: block.type,
                x: block.x,
                y: block.y,
                params: block.params
            })),
            connections: app.connections.map(conn => ({
                from: conn.from,
                fromPort: conn.fromPort,
                to: conn.to,
                toPort: conn.toPort
            })),
            config: app.config,
            displayPeriod: app.displayPeriod,
            nextId: app.nextId
        };
        
        return JSON.stringify(data, null, 2);
    },
    
    downloadJSON: function() {
        const json = this.exportToJSON();
        const blob = new Blob([json], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        
        const a = document.createElement('a');
        a.href = url;
        a.download = `simulation-${Date.now()}.json`;
        a.click();
        
        URL.revokeObjectURL(url);
        console.log('✅ Exported to JSON');
    },
    
    // === IMPORT ===
    
    importFromJSON: function(jsonString) {
        try {
            const data = JSON.parse(jsonString);
            
            // Validate version
            if (!data.version) {
                throw new Error('Invalid file format: missing version');
            }
            
            // Clear current state
            app.reset();
            
            // Restore config
            if (data.config) {
                app.config = data.config;
            }
            
            // Restore nextId
            if (data.nextId) {
                app.nextId = data.nextId;
            }
            
            // Restore blocks
            if (data.blocks) {
                data.blocks.forEach(blockData => {
                    const definition = blockDefinitions[blockData.type];
                    if (!definition) {
                        console.warn('Unknown block type:', blockData.type);
                        return;
                    }
                    
                    // Merge saved params with defaults (pour rétrocompatibilité)
                    const params = {};
                    Object.keys(definition.defaultParams).forEach(key => {
                        const defaultValue = definition.defaultParams[key];
                        const savedValue = blockData.params[key];
                        
                        // Préserver le type de la valeur par défaut
                        if (typeof defaultValue === 'boolean') {
                            params[key] = savedValue === true || savedValue === 1 || savedValue === 'true';
                        } else if (savedValue !== undefined) {
                            params[key] = savedValue;
                        } else {
                            params[key] = defaultValue;
                        }
                    });
                    
                    const block = {
                        id: blockData.id,
                        type: blockData.type,
                        x: blockData.x,
                        y: blockData.y,
                        params: params,
                        state: {},
                        display: {}
                    };
                    
                    app.blocks.push(block);
                    UIManager.renderBlock(block);
                });
            }
            
            // Restore connections
            if (data.connections) {
                data.connections.forEach(connData => {
                    ConnectionManager.add(
                        connData.from,
                        connData.fromPort,
                        connData.to,
                        connData.toPort
                    );
                });
            }
            
            // Restore display period
            if (data.displayPeriod !== undefined) {
                app.displayPeriod = data.displayPeriod;
                document.getElementById('timeline-slider').value = data.displayPeriod;
            }
            
            // Re-render
            ConnectionManager.render();
            UIManager.updateDisplay();
            
            console.log('✅ Imported from JSON');
            return true;
            
        } catch (error) {
            console.error('❌ Import failed:', error);
            alert('Erreur lors de l\'import: ' + error.message);
            return false;
        }
    },
    
    uploadJSON: function() {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = '.json';
        
        input.onchange = (e) => {
            const file = e.target.files[0];
            if (!file) return;
            
            const reader = new FileReader();
            reader.onload = (event) => {
                this.importFromJSON(event.target.result);
            };
            reader.readAsText(file);
        };
        
        input.click();
    },
    
    // === AUTO-SAVE ===
    
    autoSaveKey: 'financial-sim-autosave',
    autoSaveInterval: null,
    
    startAutoSave: function(intervalSeconds = 30) {
        this.autoSaveInterval = setInterval(() => {
            this.saveToLocalStorage();
        }, intervalSeconds * 1000);
        
        console.log(`✅ Auto-save enabled (every ${intervalSeconds}s)`);
    },
    
    stopAutoSave: function() {
        if (this.autoSaveInterval) {
            clearInterval(this.autoSaveInterval);
            this.autoSaveInterval = null;
        }
    },
    
    saveToLocalStorage: function() {
        try {
            const json = this.exportToJSON();
            localStorage.setItem(this.autoSaveKey, json);
            console.log('💾 Auto-saved');
        } catch (error) {
            console.error('❌ Auto-save failed:', error);
        }
    },
    
    loadFromLocalStorage: function() {
        try {
            const json = localStorage.getItem(this.autoSaveKey);
            if (json) {
                return this.importFromJSON(json);
            }
            return false;
        } catch (error) {
            console.error('❌ Auto-load failed:', error);
            return false;
        }
    },
    
    clearLocalStorage: function() {
        localStorage.removeItem(this.autoSaveKey);
        console.log('✅ Auto-save cleared');
    }
};
