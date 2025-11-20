// ===== SIMULATION ENGINE =====
// Calcule tous les blocs pour toutes les périodes

const SimulationEngine = {
    
    // Lance la simulation complète
    run: function(blocks, connections, config) {
        const states = [];
        
        // Réinitialise les états de tous les blocs
        blocks.forEach(block => block.state = {});
        
        // Calcule chaque période
        for (let period = 0; period < config.totalPeriods; period++) {
            const previousState = period > 0 ? states[period - 1] : null;
            states[period] = this.computePeriod(blocks, connections, period, config, previousState);
        }
        
        return states;
    },
    
    // Calcule une période donnée
    computePeriod: function(blocks, connections, period, config, previousState) {
        const periodState = {
            period: period,
            blockOutputs: {},
            blockStates: {},
            blockDisplays: {}
        };
        
        // Ordre d'exécution topologique
        const executionOrder = this.getExecutionOrder(blocks, connections);
        
        // Exécute chaque bloc dans l'ordre
        for (const blockId of executionOrder) {
            const block = blocks.find(b => b.id === blockId);
            if (!block) continue;
            
            const definition = blockDefinitions[block.type];
            if (!definition || !definition.compute) continue;
            
            try {
                // Collecte les inputs
                const inputs = this.collectInputs(block, periodState.blockOutputs, connections, previousState);
                
                // Contexte de calcul
                const context = {
                    period: period,
                    granularity: 'month',
                    globalParams: config
                };
                
                // Exécute le compute du bloc
                const result = definition.compute(inputs, block.state, block.params, context);
                
                // Stocke les résultats
                periodState.blockOutputs[blockId] = result.outputs;
                block.state = result.state || block.state;
                
                // Stocke le display pour cette période
                periodState.blockDisplays[blockId] = result.display || {
                    primary: '—',
                    secondary: ''
                };
                
            } catch (error) {
                console.error(`Error in block ${blockId}:`, error);
            }
        }
        
        // Sauvegarde l'état de tous les blocs
        blocks.forEach(block => {
            periodState.blockStates[block.id] = { ...block.state };
        });
        
        return periodState;
    },
    
    // Détermine l'ordre d'exécution des blocs (tri topologique)
    getExecutionOrder: function(blocks, connections) {
        const visited = new Set();
        const order = [];
        
        // Construit le graphe de dépendances
        const graph = new Map();
        blocks.forEach(b => graph.set(b.id, []));
        connections.forEach(conn => {
            if (!graph.has(conn.to)) graph.set(conn.to, []);
            graph.get(conn.to).push(conn.from);
        });
        
        // DFS pour le tri topologique
        function visit(blockId) {
            if (visited.has(blockId)) return;
            visited.add(blockId);
            
            const deps = graph.get(blockId) || [];
            deps.forEach(depId => visit(depId));
            order.push(blockId);
        }
        
        blocks.forEach(block => visit(block.id));
        return order;
    },
    
    // Collecte les inputs d'un bloc depuis les outputs de ses parents
    collectInputs: function(block, currentOutputs, connections, previousState) {
        const inputs = {};
        const incomingConnections = connections.filter(c => c.to === block.id);
        
        for (const conn of incomingConnections) {
            const sourceOutputs = currentOutputs[conn.from];
            
            // 1. Essaie de récupérer l'output de la période courante (si le bloc source a déjà été calculé)
            if (sourceOutputs && sourceOutputs[conn.fromPort] !== undefined) {
                inputs[conn.toPort] = sourceOutputs[conn.fromPort];
            }
            // 2. Sinon, essaie de récupérer l'output de la période précédente (Feedback loop / Cycle)
            else if (previousState && previousState.blockOutputs[conn.from] && previousState.blockOutputs[conn.from][conn.fromPort] !== undefined) {
                inputs[conn.toPort] = previousState.blockOutputs[conn.from][conn.fromPort];
            }
        }
        
        return inputs;
    }
};