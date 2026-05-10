import * as THREE from 'three';
import { MyApp } from './MyApp.js';

/**
 * This class contains a 3D table representation
 */
class MyTable extends THREE.Object3D {

    /**
     * 
     * @param {MyApp} app the application object
     * @param {number} yRotation the angle of rotation around the y axis
     * @param {number} xPosition the position of the table along the x axis
     * @param {number} yPosition the position of the table along the y axis
     */
    constructor(app, yRotation, xPosition, zPosition) {
        super();
        this.app = app;
        this.type = 'Group';
        this.yRotation = yRotation || 0;
        this.xPosition = xPosition || 0;
        this.zPosition = zPosition || 0;

        const tableGroup = new THREE.Group();

        // Tabletop
        const tabletop = new THREE.BoxGeometry( 10, 0.7, 5 ); 
        const tabletopMaterial = new THREE.MeshPhongMaterial({ color: "#8B4513", 
                specular: "#654321", emissive: "#000000", shininess: 60 });
        const tabletopMesh = new THREE.Mesh(tabletop, tabletopMaterial ); 
        tabletopMesh.position.set(0, 1.95, 0); 
        tableGroup.add( tabletopMesh );

        // White towel on the top of the table
        const towel = new THREE.BoxGeometry( 10.1, 0.05, 5.2 ); 
        const towelMaterial = new THREE.MeshPhongMaterial({ 
            color: "#ffffff", 
            specular: "#cccccc", 
            emissive: "#000000", 
            shininess: 30 
        });
        const towelMesh = new THREE.Mesh(towel, towelMaterial ); 
        towelMesh.position.set(0, 2.3, 0);
        tableGroup.add( towelMesh );

        // Hanging towel edges - Front and Back 
        const towelHangZ = new THREE.BoxGeometry(10.1, 1, 0.15);
        const frontTowelMesh = new THREE.Mesh(towelHangZ, towelMaterial);
        frontTowelMesh.position.set(0, 1.8, 2.525); 
        tableGroup.add(frontTowelMesh);

        const backTowelMesh = new THREE.Mesh(towelHangZ, towelMaterial);
        backTowelMesh.position.set(0, 1.8, -2.525); 
        tableGroup.add(backTowelMesh);

        // Hanging towel edges - Left and Right 
        const towelHangX = new THREE.BoxGeometry(0.05, 1, 5);
        const leftTowelMesh = new THREE.Mesh(towelHangX, towelMaterial);
        leftTowelMesh.position.set(-5.025, 1.8, 0); 
        tableGroup.add(leftTowelMesh);

        const rightTowelMesh = new THREE.Mesh(towelHangX, towelMaterial);
        rightTowelMesh.position.set(5.025, 1.8, 0);
        tableGroup.add(rightTowelMesh);

        // Table legs
        const legGeom = new THREE.CylinderGeometry( 0.25, 0.25, 4 );
        const legMaterial = new THREE.MeshPhongMaterial({ color: "#8B4513",
                specular: "#654321", emissive: "#000000", shininess: 60 });
        const leg1Mesh = new THREE.Mesh(legGeom, legMaterial );
        leg1Mesh.position.set(-4.5, 0, -2);
        tableGroup.add( leg1Mesh );

        const leg2Mesh = new THREE.Mesh(legGeom, legMaterial );
        leg2Mesh.position.set(4.5, 0, -2);
        tableGroup.add( leg2Mesh );

        const leg3Mesh = new THREE.Mesh(legGeom, legMaterial );
        leg3Mesh.position.set(-4.5, 0, 2);
        tableGroup.add( leg3Mesh );

        const leg4Mesh = new THREE.Mesh(legGeom, legMaterial );
        leg4Mesh.position.set(4.5, 0, 2);
        tableGroup.add( leg4Mesh );

        tableGroup.rotation.y = this.yRotation;
        tableGroup.position.set(this.xPosition, 2, this.zPosition);
        this.add(tableGroup);
    }
}

MyTable.prototype.isGroup = true;

export { MyTable };