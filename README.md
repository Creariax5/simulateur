# Simulateur Financier - Architecture Modulaire

## 📁 Structure

```
simulateur/
├── index.html          # Structure HTML de base (120 lignes)
├── styles.css          # Tous les styles (440 lignes)
└── js/
    ├── app.js         # État global + init (130 lignes)
    ├── engine.js      # Moteur de calcul (110 lignes)
    ├── ui.js          # Interface + drag&drop (240 lignes)
    ├── connections.js # Gestion connexions (90 lignes)
    └── blocks/        # Blocs modulaires
        ├── salary.js     # Bloc Salaire (30 lignes)
        ├── account.js    # Bloc Compte (40 lignes)
        ├── expenses.js   # Bloc Dépenses (30 lignes)
        └── stocks.js     # Bloc Actions (40 lignes)
```

**Total: ~1200 lignes → Séparé en 9 fichiers de 30-240 lignes**

## ✨ Avantages

### Avant (1 fichier)
- ❌ 1200 lignes impossible à naviguer
- ❌ Tout mélangé (HTML/CSS/JS)
- ❌ Difficile de trouver un bug
- ❌ Conflits Git garantis
- ❌ Impossible de réutiliser

### Après (9 fichiers)
- ✅ Chaque fichier fait 30-240 lignes max
- ✅ Séparation claire: HTML / CSS / JS
- ✅ 1 fichier = 1 responsabilité
- ✅ Facile de trouver et debugger
- ✅ Blocs réutilisables

## 🚀 Utilisation

Ouvre simplement `index.html` dans ton navigateur. Tout fonctionne en local, pas besoin de serveur.

## 📝 Ajouter un nouveau bloc

1. Crée `/js/blocks/mon-bloc.js`
2. Copie la structure d'un bloc existant
3. Ajoute `<script src="js/blocks/mon-bloc.js"></script>` dans index.html
4. C'est tout!

## 🔧 Modifier le code

- **Style** → `styles.css`
- **Calculs** → `engine.js`
- **Interface** → `ui.js`
- **État global** → `app.js`
- **Connexions** → `connections.js`
- **Nouveau bloc** → `blocks/nouveau.js`

Simple et propre! 🎯
