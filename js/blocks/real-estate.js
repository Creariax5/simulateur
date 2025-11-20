// === BLOC: IMMOBILIER ===
// Achat de bien immobilier avec prêt hypothécaire

const BlockRealEstate = {
    name: 'Immobilier',
    icon: '🏠',
    color: '#F59E0B',
    
    defaultParams: {
        price: 250000,        // Prix du bien
        downPaymentPercent: 20, // Apport requis en %
        appreciation: 2,      // Appréciation annuelle (%)
        rent: 0,              // Loyer mensuel (0 si résidence principale)
        expenses: 200         // Charges mensuelles (copro, taxe, etc.)
    },
    
    inputs: ['in', 'loan'],
    outputs: ['value', 'out', 'borrow'],
    
    compute: (inputs, state, params, context) => {
        // Initialize
        if (!state.initialized) {
            state.initialized = true;
            state.purchased = false;
            state.currentValue = 0;
            state.loanAmount = 0;
            state.totalPaid = 0;
        }
        
        // Si pas encore acheté, vérifie si on peut acheter
        if (!state.purchased) {
            const downPaymentRequired = params.price * (params.downPaymentPercent / 100);
            const loanRequired = params.price - downPaymentRequired;
            
            const availableDownPayment = inputs.in || 0;
            const loanGranted = inputs.loan || 0;
            
            // Vérifie si les fonds sont suffisants
            // On accepte une petite marge d'erreur pour les arrondis
            if (availableDownPayment >= (downPaymentRequired - 1) && loanGranted >= (loanRequired - 1)) {
                // ACHAT !
                state.purchased = true;
                state.currentValue = params.price;
                state.loanAmount = loanGranted;
                state.totalPaid = downPaymentRequired;
            } else {
                // Pas encore les moyens - demande le prêt
                // On envoie 1 comme signal "Je veux emprunter"
                return {
                    outputs: { 
                        value: 0,
                        out: 0,
                        borrow: 1 
                    },
                    state,
                    display: {
                        primary: '🔒 Non acheté',
                        secondary: `Besoin: ${downPaymentRequired.toLocaleString('fr-FR')} € apport + ${loanRequired.toLocaleString('fr-FR')} € prêt`
                    }
                };
            }
        }
        
        // Si acheté, gestion normale
        
        // Apply appreciation
        const monthlyAppreciation = params.appreciation / 100 / 12;
        state.currentValue *= (1 + monthlyAppreciation);
        
        // Calculate cashflow (loyer - charges)
        const cashflow = params.rent - params.expenses;
        
        // Calculate equity (valeur - prêt restant)
        // Note: le prêt est géré par le bloc Loan, pas ici
        const equity = state.currentValue;
        
        return {
            outputs: { 
                value: Math.round(equity),
                out: Math.round(cashflow),
                borrow: 0
            },
            state,
            display: {
                primary: `${Math.round(state.currentValue).toLocaleString('fr-FR')} €`,
                secondary: `Prêt: ${Math.round(state.loanAmount).toLocaleString('fr-FR')} € | Loyer net: ${Math.round(cashflow).toLocaleString('fr-FR')} €`
            }
        };
    }
};

// Enregistrement global
if (!window.blockDefinitions) window.blockDefinitions = {};
window.blockDefinitions['real-estate'] = BlockRealEstate;
