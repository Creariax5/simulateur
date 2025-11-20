// === BLOC: SALAIRE ===
// Revenus mensuels du travail avec augmentation annuelle

const BlockSalary = {
    name: 'Salaire',
    icon: '💰',
    color: '#10B981',
    
    defaultParams: {
        amount: 2500,
        increase: 3
    },
    
    inputs: [],
    outputs: ['out'],
    
    compute: (inputs, state, params, context) => {
        const years = Math.floor(context.period / 12);
        const amount = params.amount * Math.pow(1 + params.increase / 100, years);
        
        return {
            outputs: { out: Math.round(amount) },
            state,
            display: {
                primary: `${Math.round(amount)} €`,
                secondary: `+${params.increase}%/an`
            }
        };
    }
};

// Enregistrement global
if (!window.blockDefinitions) window.blockDefinitions = {};
window.blockDefinitions.salary = BlockSalary;
