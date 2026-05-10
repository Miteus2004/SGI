import * as THREE from 'three';
import { MyApp } from './MyApp.js';

/**
 * This class contains a 3D rock representation
 */
class MyRock extends THREE.Object3D {

    /**
     * * @param {MyApp} app the application object
     * @param {number} xPosition the position of the rock along the x axis
     * @param {number} yPosition the position of the rock along the y axis
     * @param {number} zPosition the position of the rock along the z axis
     * @param {number} xScale the scale factor of the rock along the x axis
     * @param {number} yScale the scale factor of the rock along the y axis
     * @param {number} zScale the scale factor of the rock along the z axis
     */
    constructor(app, xPosition, yPosition, zPosition, xScale, yScale, zScale) {
        super();
        this.app = app;
        this.type = 'Group';
        this.xPosition = xPosition || 0;
        this.yPosition = yPosition || 0;
        this.zPosition = zPosition || 0;
        this.scaleFactorX = xScale || 1;
        this.scaleFactorY = yScale || 1;
        this.scaleFactorZ = zScale || 1;

        const rock = new THREE.Group();

        // Load rock textures
        const textureLoader = new THREE.TextureLoader();
        
        // Use a descriptive name for the color/diffuse map
        const rockColorTexture = textureLoader.load('textures/rock.jpg');
        const rockBumpTexture = textureLoader.load('textures/rock.jpg');
        
        // Optional: Repeat the texture on the geometry for better scale
        rockColorTexture.wrapS = rockColorTexture.wrapT = THREE.RepeatWrapping;
        rockBumpTexture.wrapS = rockBumpTexture.wrapT = THREE.RepeatWrapping;
        rockColorTexture.repeat.set(2, 2);
        rockBumpTexture.repeat.set(2, 2);


        // Base rock
        const rockbase = new THREE.BoxGeometry(3, 3, 3);
        const rockbaseMaterial = new THREE.MeshPhongMaterial({ 
            color: 0x987340, 
            specular: 0x444444, 
            shininess: 5, 
            map: rockColorTexture,
            bumpMap: rockBumpTexture,
            bumpScale: 0.2, 
            transparent: false, 
            opacity: 1.0 
        });
        
        const rockbaseMesh = new THREE.Mesh(rockbase, rockbaseMaterial);
        rockbaseMesh.castShadow = true;
        rockbaseMesh.receiveShadow = true;
        rock.add(rockbaseMesh);

        // Position adjustment: set position of the rock group
        rock.position.set(this.xPosition, this.yPosition + 1.5 * this.scaleFactorY, this.zPosition);
        rock.scale.set(this.scaleFactorX, this.scaleFactorY, this.scaleFactorZ);
        this.add(rock);
    }
}

MyRock.prototype.isGroup = true;

export { MyRock };