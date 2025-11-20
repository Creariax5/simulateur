// === BLOC: ÉPARGNE ===
// Compte d'épargne avec taux d'intérêt plus élevé

const BlockSavings = {
    name: 'Épargne',
    icon: '🐷',
    color: '#10B981',
    
    defaultParams: {
        interest: 4,      // Taux d'intérêt annuel (%)
        cap: 0            // Plafond (0 = illimité)
    },
    
    inputs: ['in'],
    outputs: ['balance', 'withdraw', 'overflow'],
    
    compute: (inputs, state, params, context) => {
        // Initialize balance
        if (!state.balance) state.balance = 0;
        if (!state.withdrawn) state.withdrawn = 0;
        
        state.withdrawn = 0;

        // Add deposits
        const deposit = inputs.in || 0;
        let actualDeposit = deposit;
        let overflow = 0;
        
        // Check cap
        if (params.cap > 0) {
            const newBalance = state.balance + deposit;
            if (newBalance > params.cap) {
                actualDeposit = params.cap - state.balance;
                overflow = deposit - actualDeposit;
                actualDeposit = Math.max(0, actualDeposit);
            }
        }
        
        state.balance += actualDeposit;
        
        // Apply monthly interest
        const monthlyRate = params.interest / 100 / 12;
        state.balance *= (1 + monthlyRate);
        
        // Apply cap after interest too
        if (params.cap > 0 && state.balance > params.cap) {
            overflow += state.balance - params.cap;
            state.balance = params.cap;
        }

        // Fonction de retrait (similaire au compte)
        const withdrawFunction = (amount) => {
            const actualAmount = Math.min(amount, state.balance);
            state.balance -= actualAmount;
            state.withdrawn += actualAmount;
            return actualAmount;
        };
        
        return {
            outputs: { 
                balance: Math.round(state.balance),
                withdraw: withdrawFunction,
                overflow: Math.round(overflow)
            },
            state,
            display: {
                primary: `${Math.round(state.balance).toLocaleString('fr-FR')} €`,
                secondary: params.cap > 0 ? `Plafond: ${params.cap.toLocaleString('fr-FR')} €` : `${params.interest}% annuel`
            }
        };
    }
};

// Enregistrement global
if (!window.blockDefinitions) window.blockDefinitions = {};
window.blockDefinitions.savings = BlockSavings;
