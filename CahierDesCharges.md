# Cahier des Charges Complet - Simulateur de Vie Financière Temporel

## 1. Vue d'ensemble

### 1.1 Concept
Application web de simulation financière avec dimension temporelle native. Les blocs financiers sont placés sur un canvas et connectés entre eux pour former des flux d'argent. Un slider permet de naviguer dans le temps pour visualiser l'évolution.

### 1.2 Philosophie de design
- **Minimalisme absolu** : Blanc, gris, un accent color
- **Temps réel** : Tous les calculs synchrones, instantanés
- **Extensibilité** : Système de blocs modulaire (1 fichier = 1 bloc)
- **Simplicité** : Pas de statuts complexes, logique binaire (ça marche ou ça marche pas)

### 1.3 Public cible
- Particuliers voulant planifier leurs finances
- Investisseurs simulant différents scénarios
- Étudiants apprenant la gestion financière

---

## 2. Architecture technique

### 2.1 Stack technologique

**Frontend**
- React 18 avec TypeScript
- Tailwind CSS (configuration minimaliste)
- React Flow (drag & drop canvas)
- Zustand (state management léger)
- Recharts (graphiques simples)

**Calculs**
- JavaScript natif
- Memoization pour optimisation
- Pas de Web Workers pour MVP (à évaluer si perf insuffisante)

**Stockage**
- LocalStorage (auto-save toutes les 30s)
- Export/Import JSON

### 2.2 Structure des dossiers

```
/src
  /blocks          # Définitions des blocs (1 fichier = 1 type de bloc)
    /sources
      salary.js
      passive-income.js
    /storage
      bank-account.js
      savings.js
    /investments
      stocks.js
      real-estate-house.js
      real-estate-building.js
    /expenses
      living-costs.js
      one-time.js
    /utilities
      splitter.js
      merger.js
      condition.js
    index.js       # Charge tous les blocs
  
  /engine
    SimulationEngine.js
    BlockManager.js
    ConnectionManager.js
    Calculator.js
    SafeMath.js
  
  /components
    /Canvas
      Canvas.jsx
      Block.jsx
      Connection.jsx
    /Sidebar
      BlockLibrary.jsx
    /Timeline
      Timeline.jsx
      Slider.jsx
    /StatsPanel
      StatsPanel.jsx
    /Modals
      BlockConfig.jsx
  
  /utils
    validation.js
    export.js
    storage.js
```

### 2.3 Architecture du système de blocs

#### Format d'un fichier bloc

```javascript
// blocks/sources/salary.js

export default {
  // === MÉTADONNÉES ===
  id: 'salary',
  name: 'Salaire',
  icon: '💰',
  category: 'sources',
  color: '#10B981',
  description: 'Revenus mensuels du travail',
  
  // === CONFIGURATION DES PORTS ===
  ports: {
    inputs: [],  // Pas d'entrée pour une source
    outputs: [
      {
        id: 'amount',
        name: 'Montant',
        type: 'flow',      // Type: flow, asset, event, rate, boolean
        unit: 'EUR/month',
        required: false
      }
    ]
  },
  
  // === ÉTAT INTERNE ===
  state: {
    // Initialisé à la création du bloc
    // Persiste entre les périodes
  },
  
  // === PARAMÈTRES CONFIGURABLES ===
  params: [
    {
      id: 'monthlyAmount',
      name: 'Montant mensuel',
      type: 'money',
      default: 2500,
      min: 0,
      max: 1000000,
      step: 100,
      required: true
    },
    {
      id: 'annualIncrease',
      name: 'Augmentation annuelle',
      type: 'percentage',
      default: 3,
      min: 0,
      max: 20,
      step: 0.5
    },
    {
      id: 'startPeriod',
      name: 'Début',
      type: 'period',
      default: 0
    },
    {
      id: 'endPeriod',
      name: 'Fin',
      type: 'period',
      default: null  // null = infini
    },
    {
      id: 'indexedToInflation',
      name: 'Indexé sur l\'inflation',
      type: 'boolean',
      default: false
    }
  ],
  
  // === LOGIQUE DE CALCUL ===
  compute: function(inputs, state, params, context) {
    const { period, granularity, globalParams } = context;
    
    // Vérifie si le bloc est actif cette période
    if (period < params.startPeriod) {
      return { outputs: {}, active: false };
    }
    if (params.endPeriod !== null && period > params.endPeriod) {
      return { outputs: {}, active: false };
    }
    
    // Calcule le salaire avec augmentation annuelle
    const yearsElapsed = Math.floor(period / 12);
    const increaseFactor = Math.pow(1 + params.annualIncrease / 100, yearsElapsed);
    let amount = params.monthlyAmount * increaseFactor;
    
    // Applique l'inflation si demandé
    if (params.indexedToInflation && globalParams.inflation) {
      const inflationFactor = Math.pow(1 + globalParams.inflation / 100, yearsElapsed);
      amount *= inflationFactor;
    }
    
    // Retourne les outputs
    return {
      outputs: {
        amount: Math.round(amount * 100) / 100
      },
      state: state,
      active: true,
      display: {
        primary: `${Math.round(amount)}€`,
        secondary: `+${params.annualIncrease}%/an`
      }
    };
  },
  
  // === VALIDATION (optionnel) ===
  validate: function(inputs, state, params, context) {
    if (params.monthlyAmount <= 0) {
      return {
        valid: false,
        errors: ['Le montant doit être positif']
      };
    }
    return { valid: true };
  }
};
```

#### Types de données

```typescript
// Types de ports
type PortType = 
  | 'flow'      // Flux récurrent (EUR/month)
  | 'asset'     // Capital/patrimoine (EUR)
  | 'event'     // Ponctuel (EUR, one-time)
  | 'rate'      // Pourcentage (%)
  | 'boolean';  // Vrai/faux

// Compatibilité des connexions
const compatibilityMatrix = {
  'flow': ['flow'],           // flux → flux
  'asset': ['asset'],         // capital → capital
  'event': ['flow', 'event'], // ponctuel → flux ou ponctuel
  'rate': ['rate'],
  'boolean': ['boolean']
};
```

---

## 3. Moteur de simulation

### 3.1 SimulationEngine

```javascript
class SimulationEngine {
  constructor(config) {
    this.config = {
      totalPeriods: 360,        // 30 ans en mois
      granularity: 'month',     // 'month', 'quarter', 'year'
      startDate: new Date(),
      globalParams: {
        inflation: 2,           // %/an
        realEstateAppreciation: 2,
        stockMarketReturn: 7
      }
    };
    
    this.blocks = [];           // Instances de blocs
    this.connections = [];      // Connexions entre blocs
    this.states = [];           // États calculés par période
    this.cache = new Map();     // Cache pour memoization
    this.displayPeriod = 0;     // Période affichée
    this.maxRecursion = 10;     // Protection contre boucles infinies
  }
  
  // === GESTION DES BLOCS ===
  
  addBlock(blockType, position, params = {}) {
    const definition = BlockRegistry.get(blockType);
    
    const block = {
      id: generateId(),
      type: blockType,
      definition: definition,
      position: { x: position.x, y: position.y },
      params: { ...getDefaultParams(definition), ...params },
      state: { ...definition.state }
    };
    
    this.blocks.push(block);
    this.invalidateCache();
    return block;
  }
  
  removeBlock(blockId) {
    // Supprime le bloc
    this.blocks = this.blocks.filter(b => b.id !== blockId);
    
    // Supprime les connexions associées
    this.connections = this.connections.filter(
      c => c.source !== blockId && c.target !== blockId
    );
    
    this.invalidateCache();
  }
  
  updateBlockParams(blockId, newParams) {
    const block = this.blocks.find(b => b.id === blockId);
    if (!block) return;
    
    block.params = { ...block.params, ...newParams };
    this.invalidateCache();
  }
  
  // === GESTION DES CONNEXIONS ===
  
  addConnection(sourceId, sourcePort, targetId, targetPort) {
    // Validation de compatibilité
    const sourceBlock = this.blocks.find(b => b.id === sourceId);
    const targetBlock = this.blocks.find(b => b.id === targetId);
    
    const sourceDef = sourceBlock.definition.ports.outputs.find(p => p.id === sourcePort);
    const targetDef = targetBlock.definition.ports.inputs.find(p => p.id === targetPort);
    
    if (!this.arePortsCompatible(sourceDef, targetDef)) {
      throw new Error('Types incompatibles');
    }
    
    // Vérifie qu'il n'y a pas déjà une connexion sur cet input
    const existingConnection = this.connections.find(
      c => c.target === targetId && c.targetPort === targetPort
    );
    if (existingConnection) {
      throw new Error('Cet input est déjà connecté');
    }
    
    this.connections.push({
      id: generateId(),
      source: sourceId,
      sourcePort: sourcePort,
      target: targetId,
      targetPort: targetPort
    });
    
    this.invalidateCache();
  }
  
  arePortsCompatible(sourcePort, targetPort) {
    const compatibilityMatrix = {
      'flow': ['flow'],
      'asset': ['asset'],
      'event': ['flow', 'event'],
      'rate': ['rate'],
      'boolean': ['boolean']
    };
    
    return compatibilityMatrix[sourcePort.type]?.includes(targetPort.type);
  }
  
  // === CALCUL DE LA SIMULATION ===
  
  runFullSimulation() {
    console.time('simulation');
    
    // Réinitialise les états
    this.states = [];
    this.cache.clear();
    
    // Réinitialise les états des blocs
    this.blocks.forEach(block => {
      block.state = { ...block.definition.state };
    });
    
    // Calcule période par période
    for (let period = 0; period < this.config.totalPeriods; period++) {
      this.computePeriod(period);
    }
    
    console.timeEnd('simulation');
  }
  
  computePeriod(period) {
    const periodState = {
      period: period,
      blockOutputs: {},
      blockStates: {},
      alerts: [],
      timestamp: Date.now()
    };
    
    // Obtient l'ordre d'exécution (topological sort)
    const executionOrder = this.getExecutionOrder();
    
    // Compteur de récursion pour détecter boucles infinies
    const recursionCount = {};
    executionOrder.forEach(id => recursionCount[id] = 0);
    
    // Exécute chaque bloc
    for (const blockId of executionOrder) {
      // Protection contre boucles infinies
      if (recursionCount[blockId] >= this.maxRecursion) {
        console.warn(`Max recursion atteinte pour bloc ${blockId}`);
        continue;
      }
      recursionCount[blockId]++;
      
      const block = this.blocks.find(b => b.id === blockId);
      if (!block) continue;
      
      // Vérifie le cache (memoization)
      const inputs = this.collectInputs(block, periodState.blockOutputs);
      const cacheKey = this.getCacheKey(block, period, inputs);
      
      if (this.cache.has(cacheKey)) {
        const cachedResult = this.cache.get(cacheKey);
        periodState.blockOutputs[blockId] = cachedResult.outputs;
        block.state = cachedResult.state;
        continue;
      }
      
      // Exécute le calcul
      try {
        const result = block.definition.compute(
          inputs,
          block.state,
          block.params,
          {
            period: period,
            granularity: this.config.granularity,
            globalParams: this.config.globalParams
          }
        );
        
        // Stocke les résultats
        periodState.blockOutputs[blockId] = result.outputs || {};
        block.state = result.state || block.state;
        
        // Cache le résultat
        this.cache.set(cacheKey, {
          outputs: result.outputs,
          state: { ...block.state }
        });
        
        // Collecte les alertes
        if (result.alerts) {
          periodState.alerts.push(...result.alerts.map(a => ({
            ...a,
            blockId: blockId,
            period: period
          })));
        }
        
      } catch (error) {
        console.error(`Erreur bloc ${blockId} période ${period}:`, error);
        periodState.alerts.push({
          type: 'error',
          blockId: blockId,
          period: period,
          message: error.message
        });
      }
    }
    
    // Sauvegarde l'état des blocs
    this.blocks.forEach(block => {
      periodState.blockStates[block.id] = { ...block.state };
    });
    
    // Stocke l'état de la période
    this.states[period] = periodState;
    
    return periodState;
  }
  
  // === TRI TOPOLOGIQUE ===
  
  getExecutionOrder() {
    const visited = new Set();
    const visiting = new Set();
    const order = [];
    
    // Build adjacency list
    const graph = new Map();
    this.blocks.forEach(b => graph.set(b.id, []));
    
    this.connections.forEach(conn => {
      if (!graph.has(conn.target)) graph.set(conn.target, []);
      graph.get(conn.target).push(conn.source);
    });
    
    const visit = (blockId) => {
      if (visited.has(blockId)) return;
      
      // Détection de cycle
      if (visiting.has(blockId)) {
        console.warn(`Cycle détecté incluant ${blockId}`);
        return;
      }
      
      visiting.add(blockId);
      
      // Visite les dépendances (inputs)
      const deps = graph.get(blockId) || [];
      deps.forEach(depId => visit(depId));
      
      visiting.delete(blockId);
      visited.add(blockId);
      order.push(blockId);
    };
    
    // Commence par les blocs sans dépendances (sources)
    this.blocks.forEach(block => visit(block.id));
    
    return order;
  }
  
  // === COLLECTE DES INPUTS ===
  
  collectInputs(block, currentOutputs) {
    const inputs = {};
    
    const incomingConnections = this.connections.filter(
      c => c.target === block.id
    );
    
    for (const conn of incomingConnections) {
      const sourceOutputs = currentOutputs[conn.source];
      if (sourceOutputs && sourceOutputs[conn.sourcePort] !== undefined) {
        inputs[conn.targetPort] = sourceOutputs[conn.sourcePort];
      } else {
        inputs[conn.targetPort] = null;
      }
    }
    
    return inputs;
  }
  
  // === MEMOIZATION ===
  
  getCacheKey(block, period, inputs) {
    return `${block.id}-${period}-${JSON.stringify(inputs)}-${JSON.stringify(block.params)}`;
  }
  
  invalidateCache() {
    this.cache.clear();
  }
  
  // === RECALCUL PARTIEL ===
  
  recalculateFrom(startPeriod) {
    // Restaure les états à la période précédente
    if (startPeriod > 0) {
      const previousState = this.states[startPeriod - 1];
      this.blocks.forEach(block => {
        if (previousState.blockStates[block.id]) {
          block.state = { ...previousState.blockStates[block.id] };
        }
      });
    }
    
    // Invalide le cache pour les périodes concernées
    for (let p = startPeriod; p < this.config.totalPeriods; p++) {
      this.blocks.forEach(block => {
        const pattern = new RegExp(`^${block.id}-${p}-`);
        for (const key of this.cache.keys()) {
          if (pattern.test(key)) {
            this.cache.delete(key);
          }
        }
      });
    }
    
    // Recalcule
    for (let period = startPeriod; period < this.config.totalPeriods; period++) {
      this.computePeriod(period);
    }
  }
  
  // === NAVIGATION TEMPORELLE ===
  
  setDisplayPeriod(period) {
    if (period < 0 || period >= this.config.totalPeriods) return;
    this.displayPeriod = period;
  }
  
  getDisplayState() {
    return this.states[this.displayPeriod];
  }
  
  // === EXPORT / IMPORT ===
  
  export() {
    return {
      version: '1.0',
      config: this.config,
      blocks: this.blocks.map(b => ({
        id: b.id,
        type: b.type,
        position: b.position,
        params: b.params
      })),
      connections: this.connections
    };
  }
  
  import(data) {
    this.config = data.config;
    this.blocks = data.blocks.map(b => ({
      ...b,
      definition: BlockRegistry.get(b.type),
      state: { ...BlockRegistry.get(b.type).state }
    }));
    this.connections = data.connections;
    
    // Recalcule tout
    this.runFullSimulation();
  }
}
```

### 3.2 SafeMath utility

```javascript
class SafeMath {
  static round(value, decimals = 2) {
    const factor = Math.pow(10, decimals);
    return Math.round(value * factor) / factor;
  }
  
  static add(a, b) {
    const result = a + b;
    if (!isFinite(result)) {
      console.warn('Overflow detected in addition');
      return a;
    }
    return this.round(result);
  }
  
  static subtract(a, b) {
    return this.add(a, -b);
  }
  
  static multiply(a, b) {
    const result = a * b;
    if (!isFinite(result)) {
      console.warn('Overflow detected in multiplication');
      return 0;
    }
    return this.round(result);
  }
  
  static divide(a, b) {
    if (b === 0) {
      console.warn('Division by zero');
      return 0;
    }
    const result = a / b;
    if (!isFinite(result)) {
      console.warn('Overflow detected in division');
      return 0;
    }
    return this.round(result);
  }
  
  static percentage(value, percent) {
    return this.multiply(value, percent / 100);
  }
  
  static compound(principal, rate, periods) {
    // Intérêts composés: principal * (1 + rate)^periods
    const result = principal * Math.pow(1 + rate, periods);
    if (!isFinite(result)) {
      console.warn('Overflow in compound interest');
      return principal;
    }
    return this.round(result);
  }
}
```

---

## 4. Interface utilisateur

### 4.1 Design system

#### Palette de couleurs

```css
/* colors.css */
:root {
  /* Neutrals */
  --white: #FFFFFF;
  --gray-50: #F8F9FA;
  --gray-100: #F3F4F6;
  --gray-200: #E5E7EB;
  --gray-300: #D1D5DB;
  --gray-500: #6B7280;
  --gray-700: #374151;
  --gray-900: #111827;
  
  /* Accent */
  --blue: #3B82F6;
  --blue-dark: #2563EB;
  
  /* Semantic */
  --success: #10B981;
  --warning: #F59E0B;
  --error: #EF4444;
  
  /* Shadows */
  --shadow-sm: 0 1px 2px rgba(0, 0, 0, 0.05);
  --shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
  --shadow-lg: 0 4px 6px rgba(0, 0, 0, 0.1);
}
```

#### Typographie

```css
/* typography.css */
body {
  font-family: -apple-system, BlinkMacSystemFont, 'Inter', 'Segoe UI', sans-serif;
  font-size: 14px;
  line-height: 1.5;
  color: var(--gray-900);
  -webkit-font-smoothing: antialiased;
}

.text-xs { font-size: 12px; }
.text-sm { font-size: 14px; }
.text-base { font-size: 16px; }
.text-lg { font-size: 18px; }
.text-xl { font-size: 20px; }
.text-2xl { font-size: 24px; }

.font-medium { font-weight: 500; }
.font-semibold { font-weight: 600; }
.font-bold { font-weight: 700; }
```

#### Espacements

```css
/* spacing.css */
.p-1 { padding: 4px; }
.p-2 { padding: 8px; }
.p-3 { padding: 12px; }
.p-4 { padding: 16px; }
.p-6 { padding: 24px; }
.p-8 { padding: 32px; }

/* Same for margin (m-) */
```

### 4.2 Composants principaux

#### Layout

```jsx
// App.jsx
function App() {
  return (
    <div className="h-screen flex flex-col bg-white">
      {/* Header */}
      <Header />
      
      {/* Main content */}
      <div className="flex-1 flex overflow-hidden">
        <Sidebar />
        <Canvas />
        <StatsPanel />
      </div>
      
      {/* Timeline */}
      <Timeline />
    </div>
  );
}
```

#### Header

```jsx
// components/Header.jsx
function Header() {
  return (
    <header className="h-14 border-b border-gray-200 flex items-center justify-between px-6">
      <div className="flex items-center gap-4">
        <h1 className="text-lg font-semibold text-gray-900">
          Simulateur
        </h1>
        <span className="text-sm text-gray-500">
          Mon plan 30 ans
        </span>
      </div>
      
      <div className="flex items-center gap-3">
        <button className="btn-icon">
          <UserIcon />
        </button>
        <button className="btn-icon">
          <SettingsIcon />
        </button>
        <button className="btn-primary">
          Nouvelle simulation
        </button>
      </div>
    </header>
  );
}
```

#### Sidebar (Bibliothèque de blocs)

```jsx
// components/Sidebar/BlockLibrary.jsx
function BlockLibrary() {
  const categories = [
    {
      name: 'Revenus',
      icon: '💰',
      blocks: ['salary', 'passive-income']
    },
    {
      name: 'Comptes',
      icon: '🏦',
      blocks: ['bank-account', 'savings']
    },
    {
      name: 'Investissements',
      icon: '📊',
      blocks: ['stocks', 'real-estate-house', 'crypto']
    },
    {
      name: 'Dépenses',
      icon: '💸',
      blocks: ['living-costs', 'one-time']
    },
    {
      name: 'Outils',
      icon: '🔧',
      blocks: ['splitter', 'merger', 'condition']
    }
  ];
  
  return (
    <aside className="w-60 border-r border-gray-200 bg-gray-50 overflow-y-auto">
      <div className="p-4 space-y-6">
        {categories.map(category => (
          <div key={category.name}>
            <h3 className="text-xs font-semibold text-gray-700 mb-2 flex items-center gap-2">
              <span>{category.icon}</span>
              <span>{category.name}</span>
            </h3>
            <div className="space-y-1">
              {category.blocks.map(blockType => (
                <BlockItem key={blockType} blockType={blockType} />
              ))}
            </div>
          </div>
        ))}
      </div>
    </aside>
  );
}

function BlockItem({ blockType }) {
  const definition = BlockRegistry.get(blockType);
  
  const handleDragStart = (e) => {
    e.dataTransfer.setData('blockType', blockType);
  };
  
  return (
    <div
      draggable
      onDragStart={handleDragStart}
      className="px-3 py-2 rounded bg-white border border-gray-200 cursor-move hover:border-blue hover:shadow-sm transition-all"
    >
      <div className="flex items-center gap-2">
        <span className="text-lg">{definition.icon}</span>
        <span className="text-sm text-gray-900">{definition.name}</span>
      </div>
    </div>
  );
}
```

#### Canvas

```jsx
// components/Canvas/Canvas.jsx
import ReactFlow, { Background, Controls } from 'reactflow';
import 'reactflow/dist/style.css';

function Canvas() {
  const { blocks, connections, addBlock, addConnection } = useSimulation();
  
  // Convertit les blocs en nodes ReactFlow
  const nodes = blocks.map(block => ({
    id: block.id,
    type: 'customBlock',
    position: block.position,
    data: { block }
  }));
  
  // Convertit les connexions en edges ReactFlow
  const edges = connections.map(conn => ({
    id: conn.id,
    source: conn.source,
    sourceHandle: conn.sourcePort,
    target: conn.target,
    targetHandle: conn.targetPort,
    animated: true,
    style: { stroke: 'var(--blue)', strokeWidth: 2 }
  }));
  
  const handleDrop = (e) => {
    e.preventDefault();
    const blockType = e.dataTransfer.getData('blockType');
    const position = {
      x: e.clientX - e.target.offsetLeft,
      y: e.clientY - e.target.offsetTop
    };
    addBlock(blockType, position);
  };
  
  return (
    <div 
      className="flex-1 bg-white"
      onDrop={handleDrop}
      onDragOver={(e) => e.preventDefault()}
    >
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onConnect={addConnection}
        nodeTypes={{ customBlock: CustomBlockNode }}
        fitView
      >
        <Background color="#E5E7EB" gap={16} />
        <Controls />
      </ReactFlow>
    </div>
  );
}
```

#### Bloc sur le canvas

```jsx
// components/Canvas/Block.jsx
function CustomBlockNode({ data }) {
  const { block } = data;
  const { displayPeriod } = useSimulation();
  const state = getBlockStateAtPeriod(block.id, displayPeriod);
  
  const isActive = state?.active !== false;
  const displayInfo = state?.display || {};
  
  return (
    <div 
      className={`
        min-w-[160px] rounded-lg border-2 bg-white shadow-lg
        ${isActive ? 'border-gray-300' : 'border-gray-200 opacity-30'}
      `}
      style={{ borderColor: isActive ? block.definition.color : undefined }}
    >
      {/* Header */}
      <div className="px-4 py-2 border-b border-gray-200">
        <div className="flex items-center gap-2">
          <span className="text-xl">{block.definition.icon}</span>
          <span className="text-sm font-medium text-gray-900">
            {block.definition.name}
          </span>
        </div>
      </div>
      
      {/* Body */}
      <div className="px-4 py-6 text-center">
        <div className="text-2xl font-semibold text-gray-900">
          {displayInfo.primary || '—'}
        </div>
        {displayInfo.secondary && (
          <div className="text-xs text-gray-500 mt-1">
            {displayInfo.secondary}
          </div>
        )}
      </div>
      
      {/* Ports */}
      <div className="px-4 py-2 border-t border-gray-200">
        <div className="flex justify-center">
          {block.definition.ports.outputs.map(port => (
            <Handle
              key={port.id}
              type="source"
              position="bottom"
              id={port.id}
              className="handle"
            />
          ))}
        </div>
      </div>
      
      {/* Input ports en haut */}
      {block.definition.ports.inputs.length > 0 && (
        <div className="absolute -top-2 left-1/2 transform -translate-x-1/2">
          {block.definition.ports.inputs.map(port => (
            <Handle
              key={port.id}
              type="target"
              position="top"
              id={port.id}
              className="handle"
            />
          ))}
        </div>
      )}
    </div>
  );
}
```

#### Timeline

```jsx
// components/Timeline/Timeline.jsx
function Timeline() {
  const { config, displayPeriod, setDisplayPeriod, markers } = useSimulation();
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  
  useEffect(() => {
    if (!isPlaying) return;
    
    const interval = setInterval(() => {
      setDisplayPeriod(prev => {
        if (prev >= config.totalPeriods - 1) {
          setIsPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 1000 / speed);
    
    return () => clearInterval(interval);
  }, [isPlaying, speed]);
  
  return (
    <div className="h-24 border-t border-gray-200 bg-gray-50">
      {/* Controls */}
      <div className="h-10 px-6 flex items-center justify-between border-b border-gray-200">
        <div className="flex items-center gap-2">
          <button 
            className="btn-icon-sm"
            onClick={() => setDisplayPeriod(0)}
          >
            ◀◀
          </button>
          <button 
            className="btn-icon-sm"
            onClick={() => setDisplayPeriod(Math.max(0, displayPeriod - 1))}
          >
            ◀
          </button>
          <button 
            className="btn-icon-sm"
            onClick={() => setIsPlaying(!isPlaying)}
          >
            {isPlaying ? '⏸' : '▶'}
          </button>
          <button 
            className="btn-icon-sm"
            onClick={() => setDisplayPeriod(Math.min(config.totalPeriods - 1, displayPeriod + 1))}
          >
            ▶
          </button>
          <button 
            className="btn-icon-sm"
            onClick={() => setDisplayPeriod(config.totalPeriods - 1)}
          >
            ▶▶
          </button>
        </div>
        
        <div className="flex items-center gap-4">
          <select 
            value={speed}
            onChange={(e) => setSpeed(Number(e.target.value))}
            className="input-sm"
          >
            <option value={1}>1x</option>
            <option value={2}>2x</option>
            <option value={5}>5x</option>
            <option value={10}>10x</option>
          </select>
          
          <input
            type="number"
            value={displayPeriod}
            onChange={(e) => setDisplayPeriod(Number(e.target.value))}
            min={0}
            max={config.totalPeriods - 1}
            className="input-sm w-20"
          />
          <span className="text-sm text-gray-500">/ {config.totalPeriods - 1}</span>
        </div>
      </div>
      
      {/* Slider */}
      <div className="h-14 px-6 flex items-center">
        <div className="flex-1 relative">
          <input
            type="range"
            min={0}
            max={config.totalPeriods - 1}
            value={displayPeriod}
            onChange={(e) => setDisplayPeriod(Number(e.target.value))}
            className="slider w-full"
          />
          
          {/* Markers */}
          {markers.map(marker => (
            <div
              key={marker.id}
              className="absolute top-0 transform -translate-x-1/2 cursor-pointer"
              style={{ left: `${(marker.period / config.totalPeriods) * 100}%` }}
              onClick={() => setDisplayPeriod(marker.period)}
              title={marker.label}
            >
              <span className="text-lg">{marker.icon}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
```

#### Stats Panel

```jsx
// components/StatsPanel/StatsPanel.jsx
function StatsPanel() {
  const { displayPeriod, getDisplayState } = useSimulation();
  const state = getDisplayState();
  
  if (!state) return null;
  
  const stats = calculateStats(state);
  
  return (
    <aside className="w-64 border-l border-gray-200 bg-gray-50 overflow-y-auto">
      <div className="p-6 space-y-6">
        {/* Current period */}
        <div>
          <div className="text-xs text-gray-500 mb-1">Période</div>
          <div className="text-2xl font-semibold text-gray-900">
            Mois {displayPeriod}
          </div>
          <div className="text-xs text-gray-500">
            {formatDate(displayPeriod)}
          </div>
        </div>
        
        <Divider />
        
        {/* Income */}
        <Stat
          label="Revenus"
          value={formatMoney(stats.totalIncome)}
          icon="💰"
          color="success"
        />
        
        {/* Expenses */}
        <Stat
          label="Dépenses"
          value={formatMoney(stats.totalExpenses)}
          icon="💸"
          color="error"
        />
        
        {/* Balance */}
        <Stat
          label="Solde"
          value={formatMoney(stats.balance)}
          icon="💵"
          color={stats.balance >= 0 ? 'success' : 'error'}
        />
        
        <Divider />
        
        {/* Net worth */}
        <Stat
          label="Patrimoine"
          value={formatMoney(stats.netWorth)}
          icon="🏦"
        />
        
        {/* Growth */}
        {stats.growth !== null && (
          <div className="text-xs text-gray-500">
            {stats.growth >= 0 ? '📈' : '📉'} {stats.growth.toFixed(1)}%
          </div>
        )}
        
        {/* Alerts */}
        {state.alerts.length > 0 && (
          <>
            <Divider />
            <div className="space-y-2">
              {state.alerts.map((alert, i) => (
                <Alert key={i} alert={alert} />
              ))}
            </div>
          </>
        )}
      </div>
    </aside>
  );
}

function Stat({ label, value, icon, color }) {
  return (
    <div>
      <div className="text-xs text-gray-500 mb-1 flex items-center gap-1">
        {icon && <span>{icon}</span>}
        <span>{label}</span>
      </div>
      <div 
        className={`text-xl font-semibold ${
          color === 'success' ? 'text-success' :
          color === 'error' ? 'text-error' :
          'text-gray-900'
        }`}
      >
        {value}
      </div>
    </div>
  );
}
```

#### Modal de configuration

```jsx
// components/Modals/BlockConfig.jsx
function BlockConfigModal({ block, onClose, onSave }) {
  const [params, setParams] = useState(block.params);
  
  return (
    <div className="modal-overlay">
      <div className="modal w-[480px]">
        {/* Header */}
        <div className="modal-header">
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <span>{block.definition.icon}</span>
            <span>{block.definition.name}</span>
          </h2>
          <button onClick={onClose} className="btn-icon-sm">✕</button>
        </div>
        
        {/* Body */}
        <div className="modal-body space-y-4">
          {block.definition.params.map(param => (
            <ParamInput
              key={param.id}
              param={param}
              value={params[param.id]}
              onChange={(value) => setParams({ ...params, [param.id]: value })}
            />
          ))}
        </div>
        
        {/* Footer */}
        <div className="modal-footer">
          <button onClick={onClose} className="btn-secondary">
            Annuler
          </button>
          <button 
            onClick={() => {
              onSave(params);
              onClose();
            }}
            className="btn-primary"
          >
            Enregistrer
          </button>
        </div>
      </div>
    </div>
  );
}

function ParamInput({ param, value, onChange }) {
  switch (param.type) {
    case 'money':
      return (
        <div>
          <label className="label">{param.name}</label>
          <div className="input-group">
            <input
              type="number"
              value={value}
              onChange={(e) => onChange(Number(e.target.value))}
              min={param.min}
              max={param.max}
              step={param.step}
              className="input"
            />
            <span className="input-suffix">€</span>
          </div>
        </div>
      );
      
    case 'percentage':
      return (
        <div>
          <label className="label">{param.name}</label>
          <div className="input-group">
            <input
              type="range"
              value={value}
              onChange={(e) => onChange(Number(e.target.value))}
              min={param.min}
              max={param.max}
              step={param.step}
              className="slider"
            />
            <span className="text-sm font-medium">{value}%</span>
          </div>
        </div>
      );
      
    case 'boolean':
      return (
        <div className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={value}
            onChange={(e) => onChange(e.target.checked)}
            className="checkbox"
          />
          <label className="label mb-0">{param.name}</label>
        </div>
      );
      
    // ... autres types
  }
}
```

---

## 5. Blocs prédéfinis

### 5.1 Sources

```
- Salaire (salary.js)
- Revenus passifs (passive-income.js)
- Héritage (inheritance.js) [ponctuel]
```

### 5.2 Stockage

```
- Compte bancaire (bank-account.js)
  * Inputs: dépôts
  * Outputs: retraits (%, fixe, ou ponctuel)
  * Params: taux d'intérêt

- Épargne (savings.js)
  * Similar mais rendement plus élevé
```

### 5.3 Investissements

```
- Actions/Bourse (stocks.js)
  * Inputs: versements
  * Outputs: capital, dividendes
  * Params: rendement, frais

- Immobilier Maison (real-estate-house.js)
  * Inputs: apport, mensualités
  * Outputs: valeur bien, loyers (si locatif)
  * Params: prix, prêt, taux, durée, valorisation

- Immobilier Immeuble (real-estate-building.js)
  * Similar mais avec nb d'appartements, taux vacance, frais gestion

- Crypto (crypto.js)
  * High volatility simulation
```

### 5.4 Dépenses

```
- Dépenses courantes (living-costs.js)
  * Inputs: budget
  * Outputs: montant dépensé
  * Params: inflation auto

- Dépense ponctuelle (one-time.js)
  * Pour achats exceptionnels
```

### 5.5 Prêts

```
- Prêt immobilier (mortgage.js)
  * Inputs: remboursements
  * Outputs: capital restant dû
  * Auto-calcul mensualités

- Crédit conso (consumer-loan.js)
```

### 5.6 Utilitaires

```
- Répartiteur (splitter.js)
  * 1 input → N outputs avec %
  * Total = 100%

- Fusionneur (merger.js)
  * N inputs → 1 output (somme)

- Condition (condition.js)
  * Input valeur → output booléen
  * Opérateurs: >, <, >=, <=, ==
```

---

## 6. Fonctionnalités

### 6.1 Phase 1 - MVP (priorité haute)

✅ **Core**
- Canvas drag & drop
- 8 blocs de base (salaire, compte, épargne, immo, actions, dépenses, répartiteur, fusionneur)
- Connexions avec validation de types
- Timeline avec slider
- Calculs mensuels en temps réel
- Ordre d'exécution topologique
- Protection boucles (max recursion)
- Memoization
- SafeMath (gestion NaN/Infinity)
- Panneau stats basique
- Sauvegarde locale auto

✅ **UI**
- Design ultra épuré
- Modal configuration blocs
- Alertes visuelles
- Tooltips

### 6.2 Phase 2 - Améliorations (priorité moyenne)

✅ **Blocs avancés**
- Immeuble
- Crypto
- Prêts
- Condition/trigger
- Blocs custom (éditeur JSON)

✅ **Features**
- Undo/Redo
- Graphiques de projection
- Export Excel/CSV
- Comparaison scénarios
- Templates (profils types)
- Marqueurs personnalisés

### 6.3 Phase 3 - Avancé (priorité basse)

✅ **Nice to have**
- Mode "objectif" (reverse planning)
- Animations avancées
- Mode mobile responsive
- Partage en ligne (liens)
- Marketplace de blocs
- Multi-devises
- Fiscalité

---

## 7. Contraintes et validations

### 7.1 Validation des connexions

```javascript
// Règles
1. Un input ne peut avoir qu'UNE connexion
2. Un output peut avoir PLUSIEURS connexions
3. Les types doivent être compatibles (flow→flow, asset→asset)
4. Pas de connexion d'un bloc vers lui-même (direct)
5. Boucles autorisées mais limitées (maxRecursion = 10)
```

### 7.2 Validation des paramètres

```javascript
// Chaque param a des contraintes
- min/max pour nombres
- required pour champs obligatoires
- fonction validate() custom si besoin
- Messages d'erreur clairs
```

### 7.3 Limites techniques

```
- Max blocs sur canvas: 50
- Max périodes: 600 (50 ans en mois)
- Max connexions: 200
- Calcul total: < 2s pour 360 périodes
- Taille sauvegarde: < 1MB
```

---

## 8. Performance

### 8.1 Optimisations

**Memoization**
- Cache des résultats de compute()
- Clé = blockId + period + inputs + params
- Invalidation intelligente

**Calcul incrémental**
- Recalcul seulement depuis la période modifiée
- Downstreams uniquement

**Lazy loading**
- Graphiques chargés à la demande
- States compressés en mémoire

### 8.2 Benchmarks cibles

```
Config: 20 blocs, 360 périodes (30 ans)

- Calcul initial complet: < 500ms
- Recalcul partiel (depuis mois 120): < 200ms
- Navigation slider: < 16ms (60 FPS)
- Ajout/suppression bloc: < 100ms
```

---

## 9. Sécurité et robustesse

### 9.1 Gestion d'erreurs

```javascript
// Try/catch sur tous les compute()
// Fallback values si erreur
// Logs + alertes utilisateur
// État précédent préservé
```

### 9.2 Validation stricte

```javascript
// Inputs utilisateur
// Pas de NaN, Infinity
// Arrondis à 2 décimales
// Bornes min/max respectées
```

### 9.3 Auto-save

```javascript
// LocalStorage toutes les 30s
// Garde les 5 dernières versions
// Récupération si crash
```

---

## 10. Export et partage

### 10.1 Formats supportés

**JSON**
```json
{
  "version": "1.0",
  "name": "Mon plan 30 ans",
  "config": {...},
  "blocks": [...],
  "connections": [...]
}
```

**Excel/CSV**
```
Mois | Revenus | Dépenses | Solde | Patrimoine
0    | 2500    | 2000     | 500   | 500
1    | 2500    | 2000     | 500   | 1035
...
```

**Image PNG**
```
Screenshot du canvas avec tous les blocs
```

### 10.2 Import

```javascript
// Drag & drop fichier JSON
// Validation format
// Recalcul automatique
// Préservation des IDs si possible
```

---

## 11. Documentation technique

### 11.1 Pour développeurs

```markdown
# Ajouter un nouveau bloc

1. Créer `/blocks/mon-bloc.js`
2. Exporter objet avec structure standard
3. Définir ports, params, compute()
4. Tester avec unit tests
5. Ajouter à index.js
```

### 11.2 Pour utilisateurs

```markdown
# Tutoriel intégré dans l'app
- Tour guidé au premier lancement
- Tooltips contextuels
- Exemples pré-faits
```

---

## 12. Roadmap de développement

### Sprint 1 (Semaine 1-2) - Foundation
- ✅ Setup projet React + TypeScript
- ✅ Design system (CSS)
- ✅ Structure dossiers
- ✅ SimulationEngine de base
- ✅ SafeMath utility

### Sprint 2 (Semaine 3-4) - Core UI
- ✅ Layout principal
- ✅ Canvas avec ReactFlow
- ✅ Sidebar bibliothèque blocs
- ✅ Timeline basique
- ✅ Stats panel

### Sprint 3 (Semaine 5-6) - Blocs & Calculs
- ✅ 8 blocs MVP
- ✅ Système de connexions
- ✅ Topological sort
- ✅ Calculs mois par mois
- ✅ Memoization

### Sprint 4 (Semaine 7-8) - Polish MVP
- ✅ Modal configuration
- ✅ Validation & erreurs
- ✅ Sauvegarde locale
- ✅ Tests & debugging
- ✅ Documentation

### Sprint 5+ (Phase 2)
- Blocs avancés
- Graphiques
- Export
- Templates

---

## 13. Métriques de succès

### 13.1 Technique
- ✅ 0 crash
- ✅ Calculs corrects (validés par tests)
- ✅ Performance < 2s
- ✅ 90%+ couverture de tests

### 13.2 UX
- ✅ Temps de prise en main < 5 min
- ✅ Création première simulation < 10 min
- ✅ Feedback utilisateurs positif

---

## 14. Annexes

### 14.1 Glossaire

```
Bloc: Élément sur le canvas (salaire, épargne, etc.)
Port: Point de connexion (input ou output)
Connexion: Lien entre deux ports
Période: Unité de temps (mois, trimestre, année)
État: Données internes d'un bloc à une période donnée
Frame: Une période de calcul
```

### 14.2 Exemples d'utilisation

**Scénario 1: Jeune actif**
```
[Salaire 2500€] → [Répartiteur]
                    ├─ 50% Dépenses
                    ├─ 40% Épargne
                    └─ 10% Loisirs
```

**Scénario 2: Investisseur**
```
[Salaire 4000€] → [Répartiteur]
                    ├─ 30% Prêt immo
                    ├─ 30% Actions
                    ├─ 30% Dépenses
                    └─ 10% Épargne sécurité

[Bien immo] → Loyers 1200€ → [Réinvestissement]
```

---

## 🎯 Résumé exécutif

**Objectif**: Simulateur financier temporel ultra-simple et puissant

**Innovation**: Architecture modulaire (1 fichier = 1 bloc)

**Design**: Minimalisme absolu, blanc/gris/bleu

**Performance**: Temps réel, < 2s pour 30 ans

**MVP**: 8 semaines, 8 blocs, fonctionnel

**Next**: Blocs avancés, graphiques, partage

---

**Prêt à démarrer le développement ! 🚀**