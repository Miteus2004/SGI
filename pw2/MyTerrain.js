import * as THREE from 'three';
import { MyApp } from './MyApp.js';

/**
 * This class contains a 3D terrain segment representation
 */
class MyTerrain extends THREE.Object3D {

    /**
     * 
     * @param {MyApp} app the application object
     * @param {number} yPosition the position of the terrain along the y axis
     * @param {number} xPosition the position of the terrain along the x axis
     * @param {number} yPosition the position of the terrain along the y axis
     */
    constructor(app, xPosition, yPosition, zPosition) {
        super();
        this.app = app;
        this.type = 'Group';
        this.xPosition = xPosition || 0;
        this.yPosition = yPosition || 0;
        this.zPosition = zPosition || 0;

        const terrain = new THREE.Group();

        // Load terrain textures
        const textureLoader = new THREE.TextureLoader();
        const sandColorTexture = textureLoader.load('textures/sand.jpg');
        const sandDisplacementTexture = textureLoader.load('textures/sand_displacement.jpg');
        const sandNormalTexture = textureLoader.load('textures/sand_displacement.jpg');

        // Configure MIPMAPs for terrain 
        [sandColorTexture, sandDisplacementTexture, sandNormalTexture].forEach(texture => {
            texture.generateMipmaps = true;
            
            // Use trilinear filtering for smooth transitions between mipmap levels
            texture.minFilter = THREE.LinearMipmapLinearFilter;
            texture.magFilter = THREE.LinearFilter;
            
            // Enable anisotropic filtering
            const maxAnisotropy = this.app.renderer.capabilities.getMaxAnisotropy();
            texture.anisotropy = maxAnisotropy; 
            
            // Configure wrapping and tiling
            texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
            texture.repeat.set(8, 8);
        });

        // High tessellation for displacement mapping
        const terrainbase = new THREE.PlaneGeometry(120, 120, 128, 256);
        const terrainbaseMaterial = new THREE.MeshPhongMaterial({ 
            color: "rgba(250, 174, 74, 1)", 
            specular: "rgba(188, 186, 178, 0.79)", 
            emissive: "#000000", 
            shininess: 5,
            map: sandColorTexture,
            displacementMap: sandDisplacementTexture,
            displacementScale: 1, 
            normalMap: sandNormalTexture,
            normalScale: new THREE.Vector2(2, 0.5),
            transparent: false, 
            opacity: 1.0 
        });
        const terrainbaseMesh = new THREE.Mesh(terrainbase, terrainbaseMaterial);
        terrainbaseMesh.receiveShadow = true;

        terrain.add(terrainbaseMesh);

        terrain.position.set(this.xPosition, this.yPosition, this.zPosition);
        terrain.rotation.x = - Math.PI / 2;
        this.add(terrain);
    }
}

MyTerrain.prototype.isGroup = true;

export { MyTerrain };