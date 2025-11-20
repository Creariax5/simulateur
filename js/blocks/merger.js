// === BLOC: FUSIONNEUR ===
// Combine plusieurs flux en un seul (somme)

const BlockMerger = {
    name: 'Fusionneur',
    icon: '🔗',
    color: '#6B7280',
    
    defaultParams: {},
    
    inputs: ['in1', 'in2', 'in3'],
    outputs: ['out'],
    
    compute: (inputs, state, params, context) => {
        // 1. Gestion de l'affichage (valeur de la période précédente)
        const displayValue = state.lastValue || 0;
        state.lastValue = 0; // Reset pour la période actuelle

        // 2. Collecte des inputs
        const inputValues = [inputs.in1, inputs.in2, inputs.in3].filter(v => v !== undefined);
        
        const numericSum = inputValues
            .filter(v => typeof v === 'number')
            .reduce((acc, v) => acc + v, 0);
            
        const sources = inputValues.filter(v => typeof v === 'function');

        // 3. Logique de fusion
        if (sources.length > 0) {
            // Mode "Source" (Fonction)
            // On retourne une fonction qui puisera dans le cash puis les sources
            
            // Variable locale pour suivre la consommation du cash durant cette période
            // (au cas où la fonction est appelée plusieurs fois)
            let consumedCash = 0;

            const mergedFunction = (amount) => {
                let remaining = amount;
                let totalWithdrawn = 0;
                
                // D'abord le cash disponible (inputs numériques)
                const availableCash = Math.max(0, numericSum - consumedCash);
                if (availableCash > 0) {
                    const fromCash = Math.min(remaining, availableCash);
                    totalWithdrawn += fromCash;
                    remaining -= fromCash;
                    consumedCash += fromCash;
                }
                
                // Ensuite les sources
                for (const source of sources) {
                    if (remaining <= 0) break;
                    const fromSource = source(remaining);
                    totalWithdrawn += fromSource;
                    remaining -= fromSource;
                }
                
                state.lastValue += totalWithdrawn;
                return totalWithdrawn;
            };
            
            return {
                outputs: { out: mergedFunction },
                state,
                display: {
                    primary: `${Math.round(displayValue).toLocaleString('fr-FR')} €`,
                    secondary: 'Flux sortant'
                }
            };
        } else {
            // Mode "Somme" (Numérique)
            state.lastValue = numericSum;
            
            return {
                outputs: { out: Math.round(numericSum) },
                state,
                display: {
                    primary: `${Math.round(displayValue).toLocaleString('fr-FR')} €`,
                    secondary: 'Somme'
                }
            };
        }
    }
};

// Enregistrement global
if (!window.blockDefinitions) window.blockDefinitions = {};
window.blockDefinitions.merger = BlockMerger;
