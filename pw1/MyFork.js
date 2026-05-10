import * as THREE from 'three';
import { MyApp } from './MyApp.js';

/**
 * This class contains a 3D fork representation
 */
class MyFork extends THREE.Object3D {

    /**
     * 
     * @param {MyApp} app the application object
     * @param {number} yPosition the position of the fork along the y axis
     * @param {number} xPosition the position of the fork along the x axis
     * @param {number} yPosition the position of the fork along the y axis
     */
    constructor(app, xPosition, yPosition, zPosition) {
        super();
        this.app = app;
        this.type = 'Group';
        this.xPosition = xPosition || 0;
        this.yPosition = yPosition || 0;
        this.zPosition = zPosition || 0;

        const Fork = new THREE.Group();

        // Handle
        const handle = new THREE.CylinderGeometry(0.015, 0.02, 0.4);
        const handleMaterial = new THREE.MeshPhongMaterial({ 
            color: "#c0c0c0", 
            specular: "#ffffff", 
            emissive: "#000000", 
            shininess: 100 
        });
        const handleMesh = new THREE.Mesh(handle, handleMaterial);
        handleMesh.position.set(0, -0.2, 0);
        Fork.add(handleMesh);

        // Fork head
        const forkHead = new THREE.BoxGeometry(0.07, 0.07, 0.01);
        const forkHeadMesh = new THREE.Mesh(forkHead, handleMaterial);
        forkHeadMesh.position.set(0, 0.035, 0);
        Fork.add(forkHeadMesh);

        // Fork prongs
        const prongGeometry = new THREE.BoxGeometry(0.005, 0.08, 0.01);
        for (let i = 0; i < 4; i++) {
            const prong = new THREE.Mesh(prongGeometry, handleMaterial);
            prong.position.set(-0.03 + i * 0.02, 0.1, 0);
            Fork.add(prong);
        }

        Fork.position.set(this.xPosition, this.yPosition + 4.4, this.zPosition);
        Fork.scale.set(2,2,2);
        Fork.rotation.x = 3*Math.PI / 2;
        this.add(Fork);
    }
}


MyFork.prototype.isGroup = true;

export { MyFork };