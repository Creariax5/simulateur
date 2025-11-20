// ===== UI MANAGER =====
// Gestion de l'interface utilisateur, drag & drop, rendering

const UIManager = {
    
    // === GESTION DES BLOCS ===
    
    renderBlock: function(block) {
        const definition = blockDefinitions[block.type];
        const div = document.createElement('div');
        div.className = 'block';
        div.setAttribute('data-block-id', block.id);
        div.style.left = block.x + 'px';
        div.style.top = block.y + 'px';
        div.style.borderColor = definition.color;

        div.innerHTML = `
            <div class="block-header">
                <span class="icon">${definition.icon}</span>
                <span class="name">${definition.name}</span>
                <span class="delete" onclick="app.deleteBlock(${block.id})">✕</span>
            </div>
            <div class="block-body" ondblclick="app.editBlock(${block.id})">
                <div class="block-value">—</div>
                <div class="block-subtitle">Double-clic pour configurer</div>
            </div>
        `;

        // Add input ports
        if (definition.inputs.length > 0) {
            const inputsContainer = document.createElement('div');
            inputsContainer.className = 'ports-container inputs';
            
            definition.inputs.forEach((portName, index) => {
                const port = document.createElement('div');
                port.className = 'port input';
                port.setAttribute('data-port-type', 'input');
                port.setAttribute('data-port-name', portName);
                port.setAttribute('data-block-id', block.id);
                
                // Add label
                const label = document.createElement('div');
                label.className = 'port-label';
                label.textContent = this.formatPortName(portName);
                port.appendChild(label);
                
                inputsContainer.appendChild(port);
            });
            
            div.appendChild(inputsContainer);
        }

        // Add output ports
        if (definition.outputs.length > 0) {
            const outputsContainer = document.createElement('div');
            outputsContainer.className = 'ports-container outputs';
            
            definition.outputs.forEach((portName, index) => {
                const port = document.createElement('div');
                port.className = 'port output';
                port.setAttribute('data-port-type', 'output');
                port.setAttribute('data-port-name', portName);
                port.setAttribute('data-block-id', block.id);
                
                // Add label
                const label = document.createElement('div');
                label.className = 'port-label';
                label.textContent = this.formatPortName(portName);
                port.appendChild(label);
                
                outputsContainer.appendChild(port);
            });
            
            div.appendChild(outputsContainer);
        }

        document.getElementById('canvas-content').appendChild(div);
        this.makeBlockDraggable(div, block);
        
        // Setup port click handlers
        const ports = div.querySelectorAll('.port');
        ports.forEach(port => {
            port.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                e.stopImmediatePropagation();
                this.handlePortClick(port, block, e);
            }, true);
        });
        
        ConnectionManager.render();
    },
    
    formatPortName: function(name) {
        // Convertit les noms de ports en labels lisibles
        const labels = {
            'input': 'In',
            'input1': 'In1',
            'input2': 'In2',
            'input3': 'In3',
            'output': 'Out',
            'output1': '1',
            'output2': '2',
            'output3': '3',
            'deposit': 'Dépôt',
            'balance': 'Solde',
            'withdrawal': 'Retrait',
            'amount': 'Montant',
            'spent': 'Dépensé',
            'payment': 'Paiement',
            'monthlyPayment': 'Mensualité',
            'remaining': 'Restant',
            'totalPaid': 'Total payé',
            'condition': 'Condition',
            'flow': 'Flux'
        };
        return labels[name] || name;
    },
    
    makeBlockDraggable: function(element, block) {
        let isDragging = false;
        let startX, startY;
        let initialBlockX, initialBlockY;

        element.addEventListener('mousedown', (e) => {
            if (e.target.classList.contains('port') || 
                e.target.classList.contains('delete') ||
                e.target.tagName === 'INPUT' ||
                e.target.tagName === 'BUTTON') {
                return;
            }
            
            // Only left click
            if (e.button !== 0 || e.altKey) return;
            
            isDragging = true;
            startX = e.clientX;
            startY = e.clientY;
            initialBlockX = block.x;
            initialBlockY = block.y;
            
            element.style.zIndex = 100;
            e.stopPropagation(); // Prevent canvas pan
        });

        document.addEventListener('mousemove', (e) => {
            if (!isDragging) return;
            
            const scale = ViewportManager.scale;
            const deltaX = (e.clientX - startX) / scale;
            const deltaY = (e.clientY - startY) / scale;
            
            block.x = initialBlockX + deltaX;
            block.y = initialBlockY + deltaY;
            
            element.style.left = block.x + 'px';
            element.style.top = block.y + 'px';
            ConnectionManager.render();
        });

        document.addEventListener('mouseup', () => {
            if (isDragging) {
                isDragging = false;
                element.style.zIndex = '';
            }
        });
    },
    
    handlePortClick: function(portEl, block, e) {
        e.preventDefault();
        
        const canvas = document.getElementById('canvas');
        const portType = portEl.dataset.portType;
        const portName = portEl.dataset.portName;
        
        if (!app.connectingFrom) {
            // Start new connection
            if (portType === 'output') {
                app.connectingFrom = { blockId: block.id, port: portName };
                portEl.style.background = '#3B82F6';
                portEl.style.boxShadow = '0 0 0 4px rgba(59, 130, 246, 0.3)';
                canvas.classList.add('connecting');
            }
        } else {
            // Complete connection
            if (portType === 'input' && app.connectingFrom.blockId !== block.id) {
                this.createConnection(app.connectingFrom.blockId, app.connectingFrom.port, block.id, portName);
            }
            
            // Reset connection state
            document.querySelectorAll('.port').forEach(p => {
                p.style.background = '';
                p.style.boxShadow = '';
            });
            canvas.classList.remove('connecting');
            app.connectingFrom = null;
        }
    },
    
    createConnection: function(sourceId, sourcePort, targetId, targetPort) {
        // Check if connection already exists on this specific target port
        if (app.connections.some(c => c.to === targetId && c.toPort === targetPort)) {
            alert('Ce port d\'entrée est déjà connecté !');
            return;
        }

        const sourceBlock = app.blocks.find(b => b.id === sourceId);
        const targetBlock = app.blocks.find(b => b.id === targetId);
        
        if (!sourceBlock || !targetBlock) return;
        
        ConnectionManager.add(sourceId, sourcePort, targetId, targetPort);
        ConnectionManager.render();
    },
    
    // === DRAG & DROP FROM SIDEBAR ===
    
    setupSidebarDragDrop: function() {
        const blockItems = document.querySelectorAll('.block-item');
        const canvas = document.getElementById('canvas');
        
        blockItems.forEach(item => {
            item.addEventListener('dragstart', (e) => {
                app.draggedBlock = e.target.dataset.type;
            });
        });
        
        canvas.addEventListener('dragover', (e) => {
            e.preventDefault();
        });
        
        canvas.addEventListener('drop', (e) => {
            e.preventDefault();
            if (!app.draggedBlock) return;
            
            const worldPos = ViewportManager.toWorld(e.clientX, e.clientY);
            
            app.addBlock(app.draggedBlock, worldPos.x, worldPos.y);
            app.draggedBlock = null;
        });
    },
    
    // === UPDATE DISPLAY ===
    
    updateDisplay: function() {
        const state = app.states[app.displayPeriod];
        if (!state) return;

        const date = new Date(app.config.startDate);
        date.setMonth(date.getMonth() + app.displayPeriod);
        
        // Update period display based on time unit
        if (app.timeUnit === 'year') {
            const year = Math.floor(app.displayPeriod / 12);
            document.getElementById('stat-period').textContent = `Année ${year}`;
            document.getElementById('period-display').textContent = year;
            document.getElementById('timeline-slider').value = year;
        } else {
            document.getElementById('stat-period').textContent = `Mois ${app.displayPeriod}`;
            document.getElementById('period-display').textContent = app.displayPeriod;
            document.getElementById('timeline-slider').value = app.displayPeriod;
        }
        
        document.getElementById('stat-date').textContent = date.toLocaleDateString('fr-FR', { year: 'numeric', month: 'long' });

        let totalIncome = 0;
        let totalExpenses = 0;
        let totalWealth = 0;

        app.blocks.forEach(block => {
            const outputs = state.blockOutputs[block.id] || {};

            if (block.type === 'salary') {
                totalIncome += outputs.amount || 0;
            }
            if (block.type === 'expenses') {
                totalExpenses += outputs.spent || 0;
            }
            if (block.type === 'account' || block.type === 'stocks' || block.type === 'crypto' || block.type === 'savings' || block.type === 'real-estate') {
                totalWealth += outputs.balance || outputs.value || 0;
            }
            if (block.type === 'loan') {
                totalWealth -= outputs.debt || 0;
            }

            // ✨ CORRECTION: Utiliser blockDisplays du state au lieu de block.display
            const blockEl = document.querySelector(`[data-block-id="${block.id}"]`);
            if (blockEl) {
                const display = state.blockDisplays[block.id] || {
                    primary: '—',
                    secondary: ''
                };
                blockEl.querySelector('.block-value').textContent = display.primary;
                blockEl.querySelector('.block-subtitle').textContent = display.secondary;
            }
        });

        const balance = totalIncome - totalExpenses;

        document.getElementById('stat-income').textContent = `${totalIncome.toLocaleString('fr-FR')} €`;
        document.getElementById('stat-expenses').textContent = `${totalExpenses.toLocaleString('fr-FR')} €`;
        document.getElementById('stat-balance').textContent = `${balance.toLocaleString('fr-FR')} €`;
        document.getElementById('stat-balance').className = `stat-value ${balance >= 0 ? 'positive' : 'negative'}`;
        document.getElementById('stat-wealth').textContent = `${totalWealth.toLocaleString('fr-FR')} €`;
    }
};