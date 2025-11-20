// === BLOC: PRÊT ===
// Prêt bancaire - emprunte quand demandé et gère le remboursement

const BlockLoan = {
    name: 'Prêt',
    icon: '💳',
    color: '#EF4444',
    
    defaultParams: {
        maxAmount: 200000,  // Montant maximum empruntable
        rate: 3.5,          // Taux d'intérêt annuel (%)
        years: 25,          // Durée en années
        oneTimeOnly: false  // Emprunte une seule fois
    },
    
    inputs: ['borrow', 'in'],
    outputs: ['out', 'monthlyPayment', 'debt'],
    
    compute: (inputs, state, params, context) => {
        // Initialize
        if (!state.initialized) {
            state.initialized = true;
            state.totalDebt = 0;
            state.monthlyPayment = 0;
            state.loanGranted = 0;
            state.hasBorrowed = false;
        }
        
        // Reset loan granted chaque période
        state.loanGranted = 0;
        
        // Si on demande à emprunter (signal > 0)
        const borrowSignal = inputs.borrow || 0;
        
        // On accorde le prêt si le signal est actif (> 0)
        if (borrowSignal > 0 && (!params.oneTimeOnly || !state.hasBorrowed)) {
            // Accorde le prêt (limité par le maxAmount global)
            // On emprunte tout ce qu'on peut jusqu'au maxAmount
            const remainingCapacity = Math.max(0, params.maxAmount - state.totalDebt);
            const amountGranted = remainingCapacity;
            
            if (amountGranted > 0) {
                state.totalDebt += amountGranted;
                state.loanGranted = amountGranted; // Montant accordé cette période
                state.hasBorrowed = true;
                
                // Recalcule la mensualité sur la nouvelle dette totale
                const monthlyRate = params.rate / 100 / 12;
                const numPayments = params.years * 12;
                
                if (monthlyRate === 0) {
                    state.monthlyPayment = state.totalDebt / numPayments;
                } else {
                    // Formule simplifiée : on recalcule comme si on repartait pour N années
                    state.monthlyPayment = state.totalDebt * monthlyRate / 
                        (1 - Math.pow(1 + monthlyRate, -numPayments));
                }
            }
        }
        
        // Si on a de la dette
        if (state.totalDebt > 0) {
            // Applique les intérêts
            const monthlyRate = params.rate / 100 / 12;
            const interest = state.totalDebt * monthlyRate;
            state.totalDebt += interest;
            
            // Reçoit le paiement
            const payment = inputs.in;
            
            if (typeof payment === 'function') {
                // Paiement automatique depuis une source (ex: compte ou fusionneur)
                // On essaie de rembourser toute la dette restante
                if (state.totalDebt > 0) {
                    const amountPaid = payment(state.totalDebt);
                    state.totalDebt -= amountPaid;
                }
            } else {
                // Paiement manuel (flux d'argent classique)
                const paymentAmount = Number(payment) || 0;
                if (paymentAmount > 0) {
                    const actualPayment = Math.min(paymentAmount, state.totalDebt);
                    state.totalDebt -= actualPayment;
                }
            }
            
            // Si remboursé complètement
            if (state.totalDebt < 1) {
                state.totalDebt = 0;
                state.monthlyPayment = 0;
            }
        }
        
        return {
            outputs: { 
                out: Math.round(state.loanGranted),
                monthlyPayment: Math.round(state.monthlyPayment),
                debt: Math.round(state.totalDebt)
            },
            state,
            display: {
                primary: state.totalDebt > 0 
                    ? `Dette: ${Math.round(state.totalDebt).toLocaleString('fr-FR')} €`
                    : '✅ Aucune dette',
                secondary: state.totalDebt > 0 
                    ? `Mensualité: ${Math.round(state.monthlyPayment).toLocaleString('fr-FR')} €`
                    : `Max: ${params.maxAmount.toLocaleString('fr-FR')} €`
            }
        };
    }
};

// Enregistrement global
if (!window.blockDefinitions) window.blockDefinitions = {};
window.blockDefinitions.loan = BlockLoan;
