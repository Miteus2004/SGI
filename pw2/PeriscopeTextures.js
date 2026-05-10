import * as THREE from 'three';

/**
 * Creates a procedural crosshair texture for the periscope HUD
 */
function createCrosshairTexture(size = 512) {
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    
    // Clear background (transparent)
    ctx.clearRect(0, 0, size, size);
    
    const center = size / 2;
    const crosshairColor = 'rgba(100, 255, 100, 0.9)'; // Green crosshair to match HUD
    const lineWidth = 2;
    const gap = 15; // Gap in center
    const shortLength = 30; // Short tick marks
    const longLength = 80; // Long crosshair lines
    
    ctx.strokeStyle = crosshairColor;
    ctx.lineWidth = lineWidth;
    ctx.lineCap = 'square';
    
    // Horizontal line - full width with center gap
    ctx.beginPath();
    ctx.moveTo(gap, center);
    ctx.lineTo(center - gap, center);
    ctx.stroke();
    
    ctx.beginPath();
    ctx.moveTo(center + gap, center);
    ctx.lineTo(size - gap, center);
    ctx.stroke();
    
    // Vertical line - full height with center gap
    ctx.beginPath();
    ctx.moveTo(center, gap);
    ctx.lineTo(center, center - gap);
    ctx.stroke();
    
    ctx.beginPath();
    ctx.moveTo(center, center + gap);
    ctx.lineTo(center, size - gap);
    ctx.stroke();
    
    // Small tick marks at cardinal directions
    ctx.lineWidth = 1.5;
    const tickDistance = 60;
    const tickLength = 10;
    
    // Top ticks
    for (let i = -2; i <= 2; i++) {
        if (i === 0) continue;
        const x = center + i * 30;
        ctx.beginPath();
        ctx.moveTo(x, gap + 20);
        ctx.lineTo(x, gap + 20 + tickLength);
        ctx.stroke();
    }
    
    // Bottom ticks
    for (let i = -2; i <= 2; i++) {
        if (i === 0) continue;
        const x = center + i * 30;
        ctx.beginPath();
        ctx.moveTo(x, size - gap - 20 - tickLength);
        ctx.lineTo(x, size - gap - 20);
        ctx.stroke();
    }
    
    const texture = new THREE.CanvasTexture(canvas);
    texture.needsUpdate = true;
    return texture;
}

/**
 * Creates a procedural scratches/dirt texture for the periscope lens
 */
function createScratchesTexture(size = 512) {
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    
    // Very subtle background fog
    ctx.fillStyle = 'rgba(255, 255, 255, 0.02)';
    ctx.fillRect(0, 0, size, size);
    
    // Add random scratches - bright white, clearly visible
    const numScratches = 18;
    for (let i = 0; i < numScratches; i++) {
        ctx.strokeStyle = `rgba(255, 255, 255, ${0.5 + Math.random() * 0.4})`;
        ctx.lineWidth = Math.random() * 2.0 + 0.6;
        
        const x1 = Math.random() * size;
        const y1 = Math.random() * size;
        const angle = Math.random() * Math.PI * 2;
        const length = Math.random() * 80 + 20;
        
        const x2 = x1 + Math.cos(angle) * length;
        const y2 = y1 + Math.sin(angle) * length;
        
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
    }
    
    // Add dirt spots - subtle but visible
    const numSpots = 25;
    for (let i = 0; i < numSpots; i++) {
        const x = Math.random() * size;
        const y = Math.random() * size;
        const radius = Math.random() * 3 + 1;
        const alpha = Math.random() * 0.08 + 0.02;
        
        ctx.fillStyle = `rgba(200, 200, 200, ${alpha})`;
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.fill();
    }
    
    // Add some blur/smudges
    const numSmudges = 8;
    for (let i = 0; i < numSmudges; i++) {
        const x = Math.random() * size;
        const y = Math.random() * size;
        const radius = Math.random() * 30 + 10;
        
        const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
        gradient.addColorStop(0, 'rgba(100, 90, 80, 0.1)');
        gradient.addColorStop(1, 'rgba(100, 90, 80, 0)');
        
        ctx.fillStyle = gradient;
        ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    }
    
    const texture = new THREE.CanvasTexture(canvas);
    texture.needsUpdate = true;
    return texture;
}

/**
 * Creates a spritesheet texture containing numbers 0-9 and coordinate labels
 * Layout: 10 columns (0-9), 1 row
 */
function createTextSpritesheet() {
    const canvas = document.createElement('canvas');
    const size = 64; // Size of one character
    canvas.width = size * 10; // 0-9
    canvas.height = size;
    const ctx = canvas.getContext('2d');

    // Transparent background
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Text Style - High contrast green
    ctx.font = 'bold 48px "Courier New", monospace';
    ctx.fillStyle = '#00FF00'; // HUD Green
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Draw numbers 0-9
    for (let i = 0; i < 10; i++) {
        // Draw centered in its cell
        const x = (i * size) + (size / 2);
        const y = size / 2;
        ctx.fillText(i.toString(), x, y);
    }

    const texture = new THREE.CanvasTexture(canvas);
    // Important for spritesheets to stay sharp
    texture.minFilter = THREE.NearestFilter;
    texture.magFilter = THREE.NearestFilter;
    texture.needsUpdate = true;
    
    return texture;
}

export { createCrosshairTexture, createScratchesTexture, createTextSpritesheet };
