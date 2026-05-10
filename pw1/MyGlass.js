import * as THREE from 'three';
import { MyApp } from './MyApp.js';

/**
 * This class contains a 3D glass representation
 */
class MyGlass extends THREE.Object3D {

    /**
     * 
     * @param {MyApp} app the application object
     * @param {number} yPosition the position of the glass along the y axis
     * @param {number} xPosition the position of the glass along the x axis
     * @param {number} yPosition the position of the glass along the y axis
     */
    constructor(app, xPosition, yPosition, zPosition) {
        super();
        this.app = app;
        this.type = 'Group';
        this.xPosition = xPosition || 0;
        this.yPosition = yPosition || 0;
        this.zPosition = zPosition || 0;

        const Glass = new THREE.Group();

        // Base
        const glassbase = new THREE.CylinderGeometry( 0.35, 0.35, 0.075 );
        const glassbaseMaterial = new THREE.MeshPhongMaterial({ color: "#C0C0C0", 
                specular: "#000000", emissive: "#000000", shininess: 90, transparent: false, opacity: 0.6 });
        const glassbaseMesh = new THREE.Mesh(glassbase, glassbaseMaterial );
        Glass.add( glassbaseMesh ); 

        // Stem
        const glassstem = new THREE.CylinderGeometry(0.1, 0.15, 0.8); 
        const glassstemMaterial = new THREE.MeshPhongMaterial({ color: "#C0C0C0", 
                specular: "#000000", emissive: "#000000", shininess: 90, transparent: false, opacity: 0.6 });   
        const glassstemMesh = new THREE.Mesh(glassstem, glassstemMaterial );
        glassstemMesh.position.set(0, 0.4, 0); 
        Glass.add( glassstemMesh );

        // Top
        const glasstop = new THREE.SphereGeometry(0.5, 32, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2);  
        const glasstopMaterial = new THREE.MeshPhongMaterial({ color: "#C0C0C0", 
                specular: "#000000", emissive: "#000000", shininess: 90, transparent: false, opacity: 0.6, side: THREE.DoubleSide });
        const glasstopMesh = new THREE.Mesh(glasstop, glasstopMaterial );
        glasstopMesh.position.set(0, 1.1, 0); 
        Glass.add( glasstopMesh );

            // Wine
        const wine = new THREE.CylinderGeometry(0.48, 0.48, 0.01, 32);
        const wineMaterial = new THREE.MeshPhongMaterial({ color: "#aa0000", 
                specular: "#330000", emissive: "#330000", shininess: 50, transparent: false, opacity: 0.8 });
        const wineMesh = new THREE.Mesh(wine, wineMaterial);
        wineMesh.position.set(0, 1, 0); 
        Glass.add(wineMesh);

        Glass.position.set(this.xPosition, this.yPosition + 4.4, this.zPosition);
        Glass.scale.set(0.5, 0.5, 0.5);
        this.add(Glass);
    }
}

MyGlass.prototype.isGroup = true;

export { MyGlass };