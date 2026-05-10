import * as THREE from 'three';
import { MyApp } from './MyApp.js';

/**
 * This class contains a 3D chair representation
 */
class MyChair extends THREE.Object3D {

    /**
     * 
     * @param {MyApp} app the application object
     * @param {number} yPosition the position of the chair along the y axis
     * @param {number} xPosition the position of the chair along the x axis
     * @param {number} yPosition the position of the chair along the y axis
     */
    constructor(app, xPosition, yPosition, zPosition) {
        super();
        this.app = app;
        this.type = 'Group';
        this.xPosition = xPosition || 0;
        this.yPosition = yPosition || 0;
        this.zPosition = zPosition || 0;

        const Chair = new THREE.Group();

        const woodMaterial = new THREE.MeshPhongMaterial({ 
            color: "#8B4513", 
            specular: "#654321", 
            emissive: "#000000", 
            shininess: 60 
        });

        // Seat
        const seat = new THREE.BoxGeometry(1.5, 0.1, 1.5);
        const seatMesh = new THREE.Mesh(seat, woodMaterial);
        seatMesh.position.set(0, 1.8, 0);
        Chair.add(seatMesh);

        // Chair legs
        const legGeometry = new THREE.CylinderGeometry(0.05, 0.07, 1.8);
        const positions = [
            [-0.7, 0.9, -0.7],
            [0.7, 0.9, -0.7],
            [-0.7, 0.9, 0.7],
            [0.7, 0.9, 0.7]
        ];

        positions.forEach(pos => {
            const legMesh = new THREE.Mesh(legGeometry, woodMaterial);
            legMesh.position.set(pos[0], pos[1], pos[2]);
            Chair.add(legMesh);
        });

        // Backrest
        const backrest = new THREE.BoxGeometry(1.5, 0.5, 0.1);
        const backrestMesh = new THREE.Mesh(backrest, woodMaterial);
        backrestMesh.position.set(0, 3, -0.7);
        Chair.add(backrestMesh);

        // Backrest support legs
        const backLegGeometry = new THREE.CylinderGeometry(0.05, 0.05, 1.2);
        const backLegPositions = [
            [-0.7, 2.45, -0.7],
            [0.7, 2.45, -0.7]
        ];

        backLegPositions.forEach(pos => {
            const backLegMesh = new THREE.Mesh(backLegGeometry, woodMaterial);
            backLegMesh.position.set(pos[0], pos[1], pos[2]);
            Chair.add(backLegMesh);
        });

        Chair.position.set(this.xPosition, this.yPosition, this.zPosition);
        Chair.scale.set(1.5, 1.5, 1.5);
        this.add(Chair);
    }
}

MyChair.prototype.isGroup = true;

export { MyChair };