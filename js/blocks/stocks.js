// === BLOC: ACTIONS ===
// Investissement en actions avec rendement annuel

const BlockStocks = {
    name: 'Actions',
    icon: '📈',
    color: '#8B5CF6',
    
    defaultParams: {
        return: 7
    },
    
    inputs: ['in'],
    outputs: ['value'],
    
    compute: (inputs, state, params, context) => {
        // Initialize portfolio value
        if (!state.value) state.value = 0;
        
        // Add new investment
        const investment = inputs.in || 0;
        state.value += investment;
        
        // Apply monthly returns
        const monthlyReturn = params.return / 100 / 12;
        state.value *= (1 + monthlyReturn);
        
        return {
            outputs: { value: Math.round(state.value) },
            state,
            display: {
                primary: `${Math.round(state.value).toLocaleString('fr-FR')} €`,
                secondary: `${params.return}% annuel`
            }
        };
    }
};

// Enregistrement global
if (!window.blockDefinitions) window.blockDefinitions = {};
window.blockDefinitions.stocks = BlockStocks;
