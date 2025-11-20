// === BLOC: RETRAIT RÉCURRENT ===
// Retire une somme fixe à chaque période depuis une source

const BlockRecurring = {
    name: 'Récurrent',
    icon: '🔄',
    color: '#8B5CF6',
    
    defaultParams: {
        amount: 1000
    },
    
    inputs: ['withdraw'],
    outputs: ['out'],
    
    compute: (inputs, state, params, context) => {
        const withdrawFunc = inputs.withdraw;
        const amountToWithdraw = params.amount || 0;
        let output = 0;
        
        if (typeof withdrawFunc === 'function' && amountToWithdraw > 0) {
            // Tente de retirer le montant demandé
            // La fonction withdraw du compte/épargne renvoie ce qui a été réellement retiré
            output = withdrawFunc(amountToWithdraw);
        }
        
        return {
            outputs: { out: Math.round(output) },
            state,
            display: {
                primary: `${Math.round(output).toLocaleString('fr-FR')} €`,
                secondary: `Cible: ${amountToWithdraw.toLocaleString('fr-FR')} €`
            }
        };
    }
};

// Enregistrement global
if (!window.blockDefinitions) window.blockDefinitions = {};
window.blockDefinitions.recurring = BlockRecurring;
