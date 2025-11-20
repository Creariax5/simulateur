// === BLOC: INTERRUPTEUR ===
// Émet un signal 0 ou 1

const BlockSwitch = {
    name: 'Interrupteur',
    icon: '🔘',
    color: '#6B7280',
    
    defaultParams: {
        active: false
    },
    
    inputs: [],
    outputs: ['out'],
    
    compute: (inputs, state, params, context) => {
        const output = params.active ? 1 : 0;
        
        return {
            outputs: { out: output },
            state,
            display: {
                primary: params.active ? 'ON' : 'OFF',
                secondary: params.active ? 'Signal: 1' : 'Signal: 0'
            }
        };
    }
};

// Enregistrement global
if (!window.blockDefinitions) window.blockDefinitions = {};
window.blockDefinitions.switch = BlockSwitch;
