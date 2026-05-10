import * as THREE from 'three';
import { MyApp } from './MyApp.js';

/**
 * This class contains a 3D bubble representation
 */
class MyBubble extends THREE.Object3D {

    /**
     * 
     * @param {MyApp} app the application object
     * @param {number} yPosition the position of the bubble along the y axis
     * @param {number} xPosition the position of the bubble along the x axis
     * @param {number} yPosition the position of the bubble along the y axis
     */
    constructor(app, xPosition, yPosition, zPosition) {
        super();
        this.app = app;
        this.type = 'Group';
        this.xPosition = xPosition || 0;
        this.yPosition = yPosition || 0;
        this.zPosition = zPosition || 0;

        const bubble = new THREE.Group();

        // Base bubble
        const bubblebase = new THREE.SphereGeometry(1, 20, 10);
        const bubblebaseMaterial = new THREE.MeshPhongMaterial({ 
            color: "rgba(212, 236, 255, 1)", 
            specular: "rgba(255, 255, 255, 1)", 
            emissive: "#ffffffff", 
            shininess: 50, 
            transparent: false, 
            opacity: 0.9 
        });
        const bubblebaseMesh = new THREE.Mesh(bubblebase, bubblebaseMaterial);
        bubble.add(bubblebaseMesh);

        bubble.position.set(this.xPosition, this.yPosition, this.zPosition);
        bubble.scale.set(0.2, 0.2, 0.2);
        this.add(bubble);
    }
}

MyBubble.prototype.isGroup = true;

export { MyBubble };