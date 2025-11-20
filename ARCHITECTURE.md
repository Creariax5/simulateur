# Architecture et Améliora tions

## 🏗️ Nouvelle Architecture

### Séparation des responsabilités

**index.html** (120 lignes)
- Structure HTML pure
- Imports des scripts dans l'ordre
- Pas de code inline

**styles.css** (440 lignes)
- Tous les styles centralisés
- Plus de CSS inline
- Facile à modifier le design

**app.js** (130 lignes)
- État global de l'application
- Initialisation
- Orchestration des autres modules
- Point d'entrée principal

**engine.js** (110 lignes)
- Moteur de simulation pur
- Calculs et tri topologique
- Pas de dépendance UI
- Testable unitairement

**ui.js** (240 lignes)
- Gestion de l'interface
- Drag & drop
- Rendering des blocs
- Événements utilisateur

**connections.js** (90 lignes)
- Gestion des connexions
- Rendu SVG
- Validation des connexions

**blocks/*.js** (30-40 lignes chacun)
- 1 fichier = 1 type de bloc
- Définition pure (métadonnées + compute)
- Facile à ajouter de nouveaux blocs
- Réutilisable et testable

## 🎯 Bénéfices Concrets

### Développement
- **Navigation**: CMD+P pour chercher un fichier spécifique
- **Edition**: Plusieurs fichiers ouverts côte à côte
- **Git**: Diff clairs, pas de conflits sur 1 gros fichier
- **Debug**: Console logs plus clairs avec modules

### Maintenance
- **Bug dans les calculs?** → `engine.js`
- **Bug dans le drag&drop?** → `ui.js`
- **Nouveau bloc?** → Crée `blocks/nouveau.js`
- **Changer le design?** → `styles.css`

### Performance
- Navigateur peut mieux cacher les fichiers
- Facilite le lazy loading futur
- Prêt pour le bundling (Webpack/Vite)

### Évolution
- Facile d'ajouter des tests unitaires
- Prêt pour TypeScript
- Prêt pour React/Vue si besoin
- Architecture scalable

## 📊 Comparaison

### Avant
```
simulateur_final.html (1244 lignes)
  ├─ HTML (100 lignes)
  ├─ CSS (440 lignes)
  ├─ Blocs (160 lignes)
  ├─ Engine (200 lignes)
  ├─ UI (300 lignes)
  └─ App (44 lignes)
```

### Après
```
simulateur/
  ├─ index.html (120 lignes)
  ├─ styles.css (440 lignes)
  └─ js/
      ├─ app.js (130 lignes)
      ├─ engine.js (110 lignes)
      ├─ ui.js (240 lignes)
      ├─ connections.js (90 lignes)
      └─ blocks/
          ├─ salary.js (30 lignes)
          ├─ account.js (40 lignes)
          ├─ expenses.js (30 lignes)
          └─ stocks.js (40 lignes)
```

## 🚀 Prochaines Étapes

### Court terme
- [ ] Ajouter blocs: immo, épargne, prêts
- [ ] Système de sauvegarde LocalStorage
- [ ] Undo/Redo

### Moyen terme
- [ ] Tests unitaires (Jest)
- [ ] TypeScript migration
- [ ] Graphiques (Chart.js)

### Long terme
- [ ] Migration React (si nécessaire)
- [ ] Backend API (si partage)
- [ ] PWA (offline-first)

## 💡 Comment Débugger

1. **Problème de calcul?**
   - Ouvre `engine.js`
   - Check `SimulationEngine.computePeriod()`
   - Ajoute des console.log

2. **Problème d'affichage?**
   - Ouvre `ui.js`
   - Check `UIManager.updateDisplay()`

3. **Problème de connexion?**
   - Ouvre `connections.js`
   - Check `ConnectionManager.render()`

4. **Problème avec un bloc?**
   - Ouvre `blocks/nom-du-bloc.js`
   - Check la fonction `compute()`

## 🎨 Style Guide

### Ajouter un bloc
```javascript
// blocks/mon-bloc.js
const BlockMonBloc = {
    name: 'Mon Bloc',
    icon: '🎯',
    color: '#FF5733',
    defaultParams: { value: 100 },
    inputs: ['input1'],
    outputs: ['output1'],
    compute: (inputs, state, params, context) => {
        // Ta logique ici
        return {
            outputs: { output1: params.value },
            state,
            display: {
                primary: `${params.value} €`,
                secondary: 'Description'
            }
        };
    }
};

window.blockDefinitions.monBloc = BlockMonBloc;
```

Puis ajoute dans `index.html`:
```html
<script src="js/blocks/mon-bloc.js"></script>
```

C'est tout! 🎉
