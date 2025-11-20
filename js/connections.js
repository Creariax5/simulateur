// ===== CONNECTION MANAGER =====
// Gestion des connexions visuelles entre blocs

const ConnectionManager = {
    
    // Ajoute une connexion
    add: function(sourceId, sourcePort, targetId, targetPort) {
        // Vérifie qu'il n'y a pas déjà une connexion sur cet input
        const existing = app.connections.find(
            c => c.to === targetId && c.toPort === targetPort
        );
        
        if (existing) {
            alert('Cet input est déjà connecté !');
            return false;
        }
        
        // Ajoute la connexion
        app.connections.push({
            id: app.nextId++,
            from: sourceId,
            fromPort: sourcePort,
            to: targetId,
            toPort: targetPort
        });
        
        return true;
    },
    
    // Supprime une connexion par ID
    removeById: function(id) {
        app.connections = app.connections.filter(c => c.id !== id);
    },

    // Supprime une connexion
    remove: function(sourceId, targetId) {
        app.connections = app.connections.filter(
            c => !(c.from === sourceId && c.to === targetId)
        );
    },
    
    // Supprime toutes les connexions d'un bloc
    removeAllForBlock: function(blockId) {
        app.connections = app.connections.filter(
            c => c.from !== blockId && c.to !== blockId
        );
    },
    
    // Render toutes les connexions sur le SVG
    render: function() {
        const svg = document.getElementById('connections');
        
        if (!svg) {
            console.error('❌ SVG not found!');
            return;
        }
        
        // Clear existing paths
        svg.innerHTML = '';
        
        if (app.connections.length === 0) {
            return;
        }
        
        app.connections.forEach(conn => {
            const sourceBlock = app.blocks.find(b => b.id === conn.from);
            const targetBlock = app.blocks.find(b => b.id === conn.to);
            
            if (!sourceBlock || !targetBlock) return;
            
            // Get actual DOM elements and specific ports by name
            const sourceEl = document.querySelector(`[data-block-id="${conn.from}"]`);
            const targetEl = document.querySelector(`[data-block-id="${conn.to}"]`);
            
            if (!sourceEl || !targetEl) return;
            
            const sourcePort = sourceEl.querySelector(`.port.output[data-port-name="${conn.fromPort}"]`);
            const targetPort = targetEl.querySelector(`.port.input[data-port-name="${conn.toPort}"]`);
            
            if (!sourcePort || !targetPort) return;
            
            // Get exact port positions relative to viewport
            const sourcePortRect = sourcePort.getBoundingClientRect();
            const targetPortRect = targetPort.getBoundingClientRect();
            
            // Calculate center of ports in screen coordinates
            const sourceScreenX = sourcePortRect.left + sourcePortRect.width / 2;
            const sourceScreenY = sourcePortRect.top + sourcePortRect.height / 2;
            const targetScreenX = targetPortRect.left + targetPortRect.width / 2;
            const targetScreenY = targetPortRect.top + targetPortRect.height / 2;
            
            // Convert to world coordinates
            const sourceWorld = ViewportManager.toWorld(sourceScreenX, sourceScreenY);
            const targetWorld = ViewportManager.toWorld(targetScreenX, targetScreenY);
            
            const x1 = sourceWorld.x;
            const y1 = sourceWorld.y;
            const x2 = targetWorld.x;
            const y2 = targetWorld.y;
            
            // Create smooth curved path
            const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
            const controlPointOffset = Math.abs(y2 - y1) * 0.4;
            const d = `M ${x1} ${y1} C ${x1} ${y1 + controlPointOffset}, ${x2} ${y2 - controlPointOffset}, ${x2} ${y2}`;
            
            path.setAttribute('d', d);
            path.setAttribute('stroke', '#3B82F6');
            path.setAttribute('stroke-width', '3');
            path.setAttribute('fill', 'none');
            path.setAttribute('stroke-linecap', 'round');
            path.setAttribute('class', 'connection-path');
            path.setAttribute('data-connection-id', conn.id);
            
            // Ajout d'un écouteur de clic pour la suppression
            path.addEventListener('click', (e) => {
                if (app.isDeleteMode) {
                    e.stopPropagation();
                    this.removeById(conn.id);
                    this.render();
                }
            });
            
            // Zone de clic élargie (invisible) pour faciliter la sélection
            const hitPath = path.cloneNode();
            hitPath.setAttribute('stroke', 'transparent');
            hitPath.setAttribute('stroke-width', '15');
            hitPath.setAttribute('class', 'connection-hit-area');
            hitPath.addEventListener('click', (e) => {
                if (app.isDeleteMode) {
                    e.stopPropagation();
                    this.removeById(conn.id);
                    this.render();
                }
            });
            
            svg.appendChild(path);
            svg.appendChild(hitPath);
        });
        
        // Update port indicators
        this.updatePortIndicators();
    },
    
    // Met à jour les indicateurs visuels des ports
    updatePortIndicators: function() {
        // Reset all ports
        document.querySelectorAll('.port').forEach(port => {
            port.classList.remove('connected');
        });
        
        // Mark connected ports
        app.connections.forEach(conn => {
            const sourceEl = document.querySelector(
                `[data-block-id="${conn.from}"] .port.output[data-port-name="${conn.fromPort}"]`
            );
            const targetEl = document.querySelector(
                `[data-block-id="${conn.to}"] .port.input[data-port-name="${conn.toPort}"]`
            );
            
            if (sourceEl) sourceEl.classList.add('connected');
            if (targetEl) targetEl.classList.add('connected');
        });
    }
};