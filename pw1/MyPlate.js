import * as THREE from 'three';
import { MyApp } from './MyApp.js';

/**
 * This class contains a 3D plate representation
 */
class MyPlate extends THREE.Object3D {

    /**
     * 
     * @param {MyApp} app the application object
     * @param {number} yPosition the position of the plate along the y axis
     * @param {number} xPosition the position of the plate along the x axis
     * @param {number} yPosition the position of the plate along the y axis
     */
    constructor(app, xPosition, yPosition, zPosition) {
        super();
        this.app = app;
        this.type = 'Group';
        this.xPosition = xPosition || 0;
        this.yPosition = yPosition || 0;
        this.zPosition = zPosition || 0;

        const Plate = new THREE.Group();

        // Base plate
        const platebase = new THREE.CylinderGeometry(0.5, 0.5, 0.04);
        const platebaseMaterial = new THREE.MeshPhongMaterial({ 
            color: "#ffffff", 
            specular: "#cccccc", 
            emissive: "#000000", 
            shininess: 90, 
            transparent: false, 
            opacity: 1.0 
        });
        const platebaseMesh = new THREE.Mesh(platebase, platebaseMaterial);
        Plate.add(platebaseMesh);

        // Plate rim
        const platerim = new THREE.TorusGeometry(0.5, 0.03, 8, 32);
        const platerimMesh = new THREE.Mesh(platerim, platebaseMaterial);
        platerimMesh.position.set(0, 0.04, 0);
        platerimMesh.rotation.x = Math.PI / 2;
        Plate.add(platerimMesh);

        Plate.position.set(this.xPosition, this.yPosition + 4.4, this.zPosition);
        Plate.scale.set(1.5, 1.5, 1.5);
        this.add(Plate);
    }
}

MyPlate.prototype.isGroup = true;

export { MyPlate };