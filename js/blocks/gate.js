// === BLOC: PORTAIL (GATE) ===
// Laisse passer un flux seulement si une condition est remplie

const BlockGate = {
    name: 'Portail',
    icon: '🚪',
    color: '#8B5CF6',
    
    defaultParams: {
        threshold: 50000,      // Seuil à atteindre
        operator: '>=',        // Opérateur de comparaison
        withdrawAmount: 0,     // Montant fixe à retirer
        withdrawPercent: 0,    // Ou pourcentage du solde
        oneTimeOnly: false     // S'ouvre une seule fois puis reste fermé
    },
    
    inputs: ['condition', 'withdraw'],
    outputs: ['out'],
    
    compute: (inputs, state, params, context) => {
        const conditionValue = inputs.condition || 0;
        const withdrawFunc = inputs.withdraw;
        
        // Initialise l'état
        if (!state.hasOpened) state.hasOpened = false;
        
        // Si oneTimeOnly et déjà ouvert, reste fermé
        if (params.oneTimeOnly && state.hasOpened) {
            return {
                outputs: { out: 0 },
                state,
                display: {
                    primary: '🔒 Utilisé',
                    secondary: `${Math.round(conditionValue).toLocaleString('fr-FR')} / ${params.threshold.toLocaleString('fr-FR')} €`
                }
            };
        }
        
        // Évalue la condition
        let isOpen = false;
        switch(params.operator) {
            case '>=':
                isOpen = conditionValue >= params.threshold;
                break;
            case '<=':
                isOpen = conditionValue <= params.threshold;
                break;
            case '==':
                isOpen = Math.abs(conditionValue - params.threshold) < 0.01;
                break;
            case '>':
                isOpen = conditionValue > params.threshold;
                break;
            case '<':
                isOpen = conditionValue < params.threshold;
                break;
            default:
                isOpen = conditionValue >= params.threshold;
        }
        
        // Si condition remplie ET fonction dispo, retire
        let output = 0;
        if (isOpen && typeof withdrawFunc === 'function') {
            // Calcule combien retirer
            let amountToWithdraw = 0;
            if (params.withdrawAmount > 0) {
                amountToWithdraw = params.withdrawAmount;
            } else if (params.withdrawPercent > 0) {
                amountToWithdraw = conditionValue * (params.withdrawPercent / 100);
            } else {
                amountToWithdraw = conditionValue; // Tout
            }
            
            // Appelle la fonction
            output = withdrawFunc(amountToWithdraw);
            
            // Marque comme ouvert si oneTimeOnly
            if (params.oneTimeOnly && output > 0) {
                state.hasOpened = true;
            }
        }
        
        return {
            outputs: { out: Math.round(output) },
            state,
            display: {
                primary: isOpen ? `✅ ${Math.round(output).toLocaleString('fr-FR')} €` : '🚫 Fermé',
                secondary: `${Math.round(conditionValue).toLocaleString('fr-FR')} / ${params.threshold.toLocaleString('fr-FR')} €`
            }
        };
    }
};

// Enregistrement global
if (!window.blockDefinitions) window.blockDefinitions = {};
window.blockDefinitions.gate = BlockGate;
