// === BLOC: DÉPENSES ===
// Dépenses mensuelles récurrentes

const BlockExpenses = {
    name: 'Dépenses',
    icon: '💸',
    color: '#EF4444',
    
    defaultParams: {
        amount: 2000,
        increase: 2
    },
    
    inputs: ['in'],
    outputs: [],
    
    compute: (inputs, state, params, context) => {
        const years = Math.floor(context.period / 12);
        const targetAmount = params.amount * Math.pow(1 + params.increase / 100, years);
        
        let spent = 0;
        const input = inputs.in;
        
        if (typeof input === 'function') {
            // Source d'argent (ex: Compte) -> On prélève le montant calculé
            spent = input(targetAmount);
        } else if (typeof input === 'number') {
            // Flux d'argent (ex: Salaire) -> On consomme tout ce qui arrive
            spent = input;
        }
        
        return {
            outputs: {},
            state,
            display: {
                primary: `-${Math.round(spent)} €`,
                secondary: typeof input === 'function' 
                    ? `Cible: ${Math.round(targetAmount).toLocaleString('fr-FR')} €` 
                    : 'Flux absorbé'
            }
        };
    }
};

// Enregistrement global
if (!window.blockDefinitions) window.blockDefinitions = {};
window.blockDefinitions.expenses = BlockExpenses;
