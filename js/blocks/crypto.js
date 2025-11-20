// === BLOC: CRYPTO ===
// Investissement en cryptomonnaies avec haute volatilité

const BlockCrypto = {
    name: 'Crypto',
    icon: '₿',
    color: '#F97316',
    
    defaultParams: {
        expectedReturn: 15,  // Rendement moyen annuel (%)
        volatility: 40       // Volatilité annuelle (%)
    },
    
    inputs: ['in'],
    outputs: ['value'],
    
    compute: (inputs, state, params, context) => {
        // Initialize portfolio value
        if (!state.value) state.value = 0;
        if (!state.seed) state.seed = context.period * 7919; // Prime number for pseudo-random
        
        // Add new investment
        const investment = inputs.in || 0;
        state.value += investment;
        
        // Apply monthly returns with volatility
        const monthlyReturn = params.expectedReturn / 100 / 12;
        const monthlyVolatility = params.volatility / 100 / Math.sqrt(12);
        
        // Simple pseudo-random based on period
        const random = Math.sin(state.seed) * 10000;
        const randomFactor = (random - Math.floor(random)) * 2 - 1; // Between -1 and 1
        state.seed += 1;
        
        const actualReturn = monthlyReturn + (randomFactor * monthlyVolatility);
        state.value *= (1 + actualReturn);
        
        // Can't go negative
        state.value = Math.max(0, state.value);
        
        return {
            outputs: { value: Math.round(state.value) },
            state,
            display: {
                primary: `${Math.round(state.value).toLocaleString('fr-FR')} €`,
                secondary: `${params.expectedReturn}% ±${params.volatility}%`
            }
        };
    }
};

// Enregistrement global
if (!window.blockDefinitions) window.blockDefinitions = {};
window.blockDefinitions.crypto = BlockCrypto;
