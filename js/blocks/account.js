// === BLOC: COMPTE BANCAIRE ===
// Accumule de l'argent avec intérêts

const BlockAccount = {
    name: 'Compte',
    icon: '🏦',
    color: '#3B82F6',
    
    defaultParams: {
        interest: 2
    },
    
    inputs: ['in'],
    outputs: ['balance', 'withdraw'],
    
    compute: (inputs, state, params, context) => {
        // Initialize balance
        if (!state.balance) state.balance = 0;
        if (!state.withdrawn) state.withdrawn = 0;
        
        state.withdrawn = 0; // Reset chaque période
        
        // Add deposits
        const deposit = inputs.in || 0;
        state.balance += deposit;
        
        // Apply monthly interest
        const monthlyRate = params.interest / 100 / 12;
        state.balance *= (1 + monthlyRate);
        
        state.balance = Math.max(0, state.balance); // Never negative
        
        // Fonction de retrait
        const withdrawFunction = (amount) => {
            const actualAmount = Math.min(amount, state.balance);
            state.balance -= actualAmount;
            state.withdrawn += actualAmount;
            return actualAmount;
        };
        
        return {
            outputs: { 
                balance: Math.round(state.balance),
                withdraw: withdrawFunction  // Fonction
            },
            state,
            display: {
                primary: `${Math.round(state.balance).toLocaleString('fr-FR')} €`,
                secondary: `+${deposit} €${state.withdrawn > 0 ? ` / -${Math.round(state.withdrawn).toLocaleString('fr-FR')} €` : ''}`
            }
        };
    }
};

// Enregistrement global
if (!window.blockDefinitions) window.blockDefinitions = {};
window.blockDefinitions.account = BlockAccount;
