import * as THREE from 'three';
import { createTextSpritesheet } from './PeriscopeTextures.js';

export class PeriscopeHUD {
    constructor(camera) {
        this.camera = camera;
        this.sprites = [];
        this.hudEntries = [];
        this.texture = createTextSpritesheet();

        // cached simple textures for signs
        this.signTextures = {
            '-': this._createTextTexture('-', '#00ff00'),
            '': this._createTextTexture('', '#00ff00')
        };
        
        // Group to hold the HUD elements
        this.hudGroup = new THREE.Group();
        
        // Create digit slots (with labels and sign support)
        this.createDigitDisplay('X', 3, -0.3, 0.2); // Label, numDigits, xPos, yPos
        this.createDigitDisplay('Y', 3, 0.3, 0.2);
        
        // Position the HUD group in front of the camera
        this.hudGroup.position.z = -1; 
        
        camera.add(this.hudGroup);
    }

    createDigitDisplay(prefix, numDigits, xOffset, yOffset) {
        const charSize = 0.08; // Slightly larger for readability

        const entry = { prefix, digits: [], signMesh: null, labelMesh: null };

        // Label mesh (e.g., 'X' or 'Y') placed left of sign
        const labelTex = this._createTextTexture(prefix, '#00ff00');
        const labelGeom = new THREE.PlaneGeometry(charSize * 0.9, charSize * 0.9);
        const labelMat = new THREE.MeshBasicMaterial({ map: labelTex, transparent: true, depthTest: false, depthWrite: false });
        const labelMesh = new THREE.Mesh(labelGeom, labelMat);
        labelMesh.position.set(xOffset - charSize * 1.4, yOffset, 0);
        this.hudGroup.add(labelMesh);
        entry.labelMesh = labelMesh;

        // Sign mesh (shows '-' when negative)
        const signGeom = new THREE.PlaneGeometry(charSize, charSize);
        const signMat = new THREE.MeshBasicMaterial({ map: this.signTextures[''], transparent: true, depthTest: false, depthWrite: false });
        const signMesh = new THREE.Mesh(signGeom, signMat);
        signMesh.position.set(xOffset - charSize * 0.8, yOffset, 0);
        this.hudGroup.add(signMesh);
        entry.signMesh = signMesh;

        // Create meshes for the digits
        for (let i = 0; i < numDigits; i++) {
            const geometry = new THREE.PlaneGeometry(charSize, charSize);
            const material = new THREE.MeshBasicMaterial({
                map: this.texture,
                transparent: true,
                depthTest: false,
                depthWrite: false,
                color: new THREE.Color(0x00ff00)
            });

            const mesh = new THREE.Mesh(geometry, material);

            // Layout logic
            mesh.position.set(xOffset + (i * charSize * 0.8), yOffset, 0);

            mesh.userData = {
                isDigit: true,
                place: Math.pow(10, (numDigits - 1) - i) // 100, 10, 1
            };

            this.hudGroup.add(mesh);
            entry.digits.push(mesh);
            this.sprites.push({ mesh: mesh, prefix: prefix });
        }

        this.hudEntries.push(entry);
    }

    // Helper to create a small canvas-based texture for single-character labels/signs
    _createTextTexture(text, color = '#00ff00') {
        const size = 128;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        ctx.clearRect(0, 0, size, size);
        ctx.fillStyle = 'rgba(0,0,0,0)';
        ctx.fillRect(0, 0, size, size);
        ctx.fillStyle = color;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = 'bold 96px sans-serif';
        ctx.fillText(text || '', size / 2, size / 2 + 6);
        const tex = new THREE.CanvasTexture(canvas);
        tex.needsUpdate = true;
        return tex;
    }

    update(position) {
        // Assume reference origin is (0,0,0).
        const xVal = Math.floor(position.x);
        const yVal = Math.floor(position.z);

        this.hudEntries.forEach(entry => {
            const raw = (entry.prefix === 'X') ? xVal : yVal;
            const sign = raw < 0 ? '-' : '';
            const absVal = Math.abs(raw);

            // Update sign texture
            const signTex = this.signTextures[sign] || this.signTextures[''];
            if (entry.signMesh && entry.signMesh.material.map !== signTex) {
                entry.signMesh.material.map = signTex;
                entry.signMesh.material.needsUpdate = true;
            }

            // Update each digit mesh
            entry.digits.forEach(mesh => {
                const place = mesh.userData.place;
                const digit = Math.floor((absVal / place) % 10);
                const colWidth = 1 / 10;
                const uLeft = digit * colWidth;
                const uRight = uLeft + colWidth;
                const uvs = mesh.geometry.attributes.uv;
                uvs.setXY(0, uLeft, 1);
                uvs.setXY(1, uRight, 1);
                uvs.setXY(2, uLeft, 0);
                uvs.setXY(3, uRight, 0);
                uvs.needsUpdate = true;
            });
        });
    }
}