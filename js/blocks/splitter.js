// === BLOC: RÉPARTITEUR ===
// Divise un flux en plusieurs sorties avec des pourcentages

const BlockSplitter = {
    name: 'Répartiteur',
    icon: '🔀',
    color: '#6B7280',
    
    defaultParams: {
        percent1: 50,
        percent2: 30,
        percent3: 20
    },
    
    inputs: ['in'],
    outputs: ['out1', 'out2', 'out3'],
    
    compute: (inputs, state, params, context) => {
        const total = inputs.in || 0;
        
        // Convert params to numbers (they might be strings from inputs)
        const p1 = parseFloat(params.percent1) || 0;
        const p2 = parseFloat(params.percent2) || 0;
        const p3 = parseFloat(params.percent3) || 0;
        
        // Normalize percentages to 100%
        const sum = p1 + p2 + p3;
        const factor = sum > 0 ? 100 / sum : 0;
        
        const out1 = total * (p1 * factor / 100);
        const out2 = total * (p2 * factor / 100);
        const out3 = total * (p3 * factor / 100);
        
        return {
            outputs: { 
                out1: Math.round(out1),
                out2: Math.round(out2),
                out3: Math.round(out3)
            },
            state,
            display: {
                primary: `${Math.round(total).toLocaleString('fr-FR')} €`,
                secondary: `${Math.round(p1 * factor)}% / ${Math.round(p2 * factor)}% / ${Math.round(p3 * factor)}%`
            }
        };
    }
};

// Enregistrement global
if (!window.blockDefinitions) window.blockDefinitions = {};
window.blockDefinitions.splitter = BlockSplitter;
