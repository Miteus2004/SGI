import * as THREE from 'three';
import { MyApp } from './MyApp.js';

/**
 * This class contains a 3D knife representation
 */
class MyKnife extends THREE.Object3D {

    /**
     * 
     * @param {MyApp} app the application object
     * @param {number} yPosition the position of the knife along the y axis
     * @param {number} xPosition the position of the knife along the x axis
     * @param {number} yPosition the position of the knife along the y axis
     */
    constructor(app, xPosition, yPosition, zPosition) {
        super();
        this.app = app;
        this.type = 'Group';
        this.xPosition = xPosition || 0;
        this.yPosition = yPosition || 0;
        this.zPosition = zPosition || 0;

        const Knife = new THREE.Group();

        // Handle
        const handle = new THREE.CylinderGeometry(0.02, 0.025, 0.4);
        const handleMaterial = new THREE.MeshPhongMaterial({ 
            color: "#8B4513", 
            specular: "#654321", 
            emissive: "#000000", 
            shininess: 50 
        });
        const handleMesh = new THREE.Mesh(handle, handleMaterial);
        handleMesh.position.set(0, -0.2, 0);
        Knife.add(handleMesh);

        // Blade
        const blade = new THREE.BoxGeometry(0.03, 0.2, 0.005);
        const bladeMaterial = new THREE.MeshPhongMaterial({ 
            color: "#e6e6e6", 
            specular: "#ffffff", 
            emissive: "#000000", 
            shininess: 100 
        });
        const bladeMesh = new THREE.Mesh(blade, bladeMaterial);
        bladeMesh.position.set(0, 0.1, 0);
        Knife.add(bladeMesh);

        // Blade tip 
        const steps = 15;
        const stepHeight = 0.01;
        const baseWidth = 0.03;
        const baseDepth = 0.005;
        
        for (let i = 0; i < steps; i++) {
            const widthReduction = (baseWidth / steps) * i;
            const currentWidth = baseWidth - widthReduction;
            
            const stepGeometry = new THREE.BoxGeometry(currentWidth, stepHeight, baseDepth);
            const stepMesh = new THREE.Mesh(stepGeometry, bladeMaterial);
            stepMesh.position.set(-widthReduction / 2, 0.2 + (i * stepHeight), 0);
            Knife.add(stepMesh);
        }

        Knife.position.set(this.xPosition, this.yPosition + 4.4, this.zPosition);
        Knife.rotation.x = -Math.PI / 2; 
        Knife.scale.set(1.8, 1.8, 1.8); 
        this.add(Knife);
    }
}

MyKnife.prototype.isGroup = true;

export { MyKnife };
