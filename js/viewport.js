// ===== VIEWPORT MANAGER =====
// Gestion du zoom et du pan (déplacement) du canvas

const ViewportManager = {
    scale: 1,
    offsetX: 0,
    offsetY: 0,
    isPanning: false,
    lastMouseX: 0,
    lastMouseY: 0,

    init: function() {
        const canvas = document.getElementById('canvas');
        
        // Zoom avec la molette
        canvas.addEventListener('wheel', (e) => this.handleWheel(e), { passive: false });
        
        // Pan avec clic molette ou Alt+Clic
        canvas.addEventListener('mousedown', (e) => this.handleMouseDown(e));
        window.addEventListener('mousemove', (e) => this.handleMouseMove(e));
        window.addEventListener('mouseup', (e) => this.handleMouseUp(e));
        
        // Initial update
        this.update();
    },

    handleWheel: function(e) {
        e.preventDefault();
        
        const zoomIntensity = 0.1;
        const delta = e.deltaY < 0 ? 1 : -1;
        const newScale = Math.min(Math.max(0.2, this.scale + delta * zoomIntensity), 4);
        
        // Zoom vers la souris
        const rect = document.getElementById('canvas').getBoundingClientRect();
        const mouseX = e.clientX - rect.left;
        const mouseY = e.clientY - rect.top;
        
        // Calcul du décalage pour garder le point sous la souris fixe
        const scaleRatio = newScale / this.scale;
        this.offsetX = mouseX - (mouseX - this.offsetX) * scaleRatio;
        this.offsetY = mouseY - (mouseY - this.offsetY) * scaleRatio;
        
        this.scale = newScale;
        this.update();
    },

    handleMouseDown: function(e) {
        // Clic molette (1) ou Espace+Clic (souvent utilisé dans les outils de design) ou Alt+Clic
        if (e.button === 1 || (e.button === 0 && e.altKey)) {
            this.isPanning = true;
            this.lastMouseX = e.clientX;
            this.lastMouseY = e.clientY;
            document.getElementById('canvas').style.cursor = 'grabbing';
            e.preventDefault();
            e.stopPropagation();
        }
    },

    handleMouseMove: function(e) {
        if (this.isPanning) {
            const deltaX = e.clientX - this.lastMouseX;
            const deltaY = e.clientY - this.lastMouseY;
            
            this.offsetX += deltaX;
            this.offsetY += deltaY;
            
            this.lastMouseX = e.clientX;
            this.lastMouseY = e.clientY;
            
            this.update();
        }
    },

    handleMouseUp: function(e) {
        if (this.isPanning) {
            this.isPanning = false;
            document.getElementById('canvas').style.cursor = '';
        }
    },

    update: function() {
        const content = document.getElementById('canvas-content');
        if (content) {
            content.style.transform = `translate(${this.offsetX}px, ${this.offsetY}px) scale(${this.scale})`;
        }
        
        // Mise à jour de la grille
        const grid = document.getElementById('canvas-grid');
        if (grid) {
            const gridSize = 20 * this.scale;
            grid.style.backgroundSize = `${gridSize}px ${gridSize}px`;
            grid.style.backgroundPosition = `${this.offsetX}px ${this.offsetY}px`;
            
            // Ajuster l'opacité de la grille selon le zoom pour éviter l'effet moiré
            grid.style.opacity = Math.min(0.5, Math.max(0.1, this.scale * 0.5));
        }
    },
    
    // Convertit les coordonnées écran (relatives au viewport) en coordonnées monde (canvas)
    toWorld: function(screenX, screenY) {
        const rect = document.getElementById('canvas').getBoundingClientRect();
        const x = (screenX - rect.left - this.offsetX) / this.scale;
        const y = (screenY - rect.top - this.offsetY) / this.scale;
        return { x, y };
    }
};
