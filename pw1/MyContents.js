import * as THREE from 'three';
import { MyAxis } from './MyAxis.js';
import { MyTable } from './MyTable.js';
import { MyGlass } from './MyGlass.js';
import { MyReadingTable } from './MyReadingTable.js';
import { MyPlate } from './MyPlate.js';
import { MyFork } from './MyFork.js';
import { MyKnife } from './MyKnife.js';
import { MyChair } from './MyChair.js';

/**
 *  This class contains the contents of out application
 */
class MyContents  {

    /**
       constructs the object
       @param {MyApp} app The application object
    */ 
    constructor(app) {
        this.app = app
        this.axis = null
        this.table = null
        this.readingTable = null

        // box related attributes
        this.boxMesh = null
        this.boxMeshSize = 1.0
        this.boxEnabled = true
        this.lastBoxEnabled = null
        this.boxDisplacement = new THREE.Vector3(0,2,0)

        // plane related attributes
        this.diffusePlaneColor = "#f7f3f3ff"
        this.specularPlaneColor = "#2500f5ff"
        this.planeShininess = 100
        this.planeMaterial = new THREE.MeshPhongMaterial({ color: this.diffusePlaneColor, 
            specular: this.specularPlaneColor, emissive: "#f60000ff", shininess: this.planeShininess })

        // floor texture and material
        this.textureLoader = new THREE.TextureLoader()
        this.floorTexture = this.textureLoader.load('textures/fancy_floor.webp')
        this.floorTexture.wrapS = THREE.MirroredRepeatWrapping
        this.floorTexture.wrapT = THREE.RepeatWrapping
        this.floorTexture.repeat.set(4,4)
        this.floorMaterial = this.planeMaterial.clone()
        this.floorMaterial.map = this.floorTexture
        this.floorMaterial.needsUpdate = true

        // wall related attributes
        this.wallTexture = this.textureLoader.load('textures/wallpaper.avif')
        this.wallTexture.wrapS = THREE.MirroredRepeatWrapping
        this.wallTexture.wrapT = THREE.MirroredRepeatWrapping
        this.wallTexture.repeat.set(1,1)
        this.wallMaterial = this.planeMaterial.clone()
        this.wallMaterial.color.set("rgba(234, 222, 164, 1)");
        this.wallMaterial.map = this.wallTexture;
        this.wallMaterial.needsUpdate = true;

        // window realated attributes
        this.windowTexture = this.textureLoader.load('textures/window.jpg')
        //this.windowTexture.rotation = Math.PI
        // this.windowTexture.wrapS = THREE.ClampToEdgeWrapping
        // this.windowTexture.wrapT = THREE.ClampToEdgeWrapping
        // this.windowTexture.repeat.set(3,2)
        // this.windowTexture.offset.set((1 - this.windowTexture.repeat.x) / 2, (1 - this.windowTexture.repeat.y) / 2 );
        this.windowMaterial = this.planeMaterial.clone()
        this.windowMaterial.map = this.windowTexture
        this.windowMaterial.needsUpdate = true
        
    }

    /**
     * builds the box mesh with material assigned
    buildBox() {    
        let boxMaterial = new THREE.MeshPhongMaterial({ color: "#ffff77", 
        specular: "#000000", emissive: "#000000", shininess: 90 })

        // Create a Cube Mesh with basic material
        let box = new THREE.BoxGeometry(  this.boxMeshSize,  this.boxMeshSize,  this.boxMeshSize );
        this.boxMesh = new THREE.Mesh( box, boxMaterial );
        this.boxMesh.scale.x = 3;
        this.boxMesh.scale.y = 2;
        this.boxMesh.scale.z = 1;   
        this.boxMesh.rotateX( 30 * Math.PI / 180);
        this.boxMesh.rotateX( 30 * Math.PI / 180);
        this.boxMesh.position.y = this.boxDisplacement.y;

        // this.boxMesh.position.y = this.boxDisplacement.y;
        // this.boxMesh.rotation.x = 30 * Math.PI / 180;
        // this.boxMesh.scale.x = 3;
        // this.boxMesh.scale.y = 2;
        // this.boxMesh.scale.z = 1;   
    }
    */

    /**
     * initializes the contents
     */
    init() {
       
        // create once 
        if (this.axis === null) {
            // create and attach the axis to the scene
            this.axis = new MyAxis(this)
            //this.app.scene.add(this.axis)
        }

        // add a point light on top of the model
        const pointLight = new THREE.PointLight( 0xffffff, 500, 0 );
        pointLight.position.set( 0, 20, 0 );
        this.app.scene.add( pointLight );

        // add a point light helper for the previous point light
        const sphereSize = 0.5;
        const pointLightHelper = new THREE.PointLightHelper( pointLight, sphereSize );
        this.app.scene.add( pointLightHelper );

        // add an ambient light
        const ambientLight = new THREE.AmbientLight( 0x555555 );
        this.app.scene.add( ambientLight );

        // add a directional light
        this.directionalLight = new THREE.DirectionalLight(0xffffff, 1);
        this.directionalLight.position.set(0, 9, 15);
        this.directionalLight.intensity = 1;
        this.directionalLight.target.position.set(0, 0, 0);
        this.directionalLight.visible = true;
        this.app.scene.add(this.directionalLight);
        this.app.scene.add(this.directionalLight.target);

        // add a directional light helper for the previous directional light
        this.directionalLightHelper = new THREE.DirectionalLightHelper(this.directionalLight, 5);
        //this.app.scene.add(this.directionalLightHelper);

        // create and attach the reading table to the scene
        this.readingTable = new MyReadingTable(this.app, 9, 1, 8);
        this.app.scene.add(this.readingTable);

        // Modify spot light to work as desk lamp - positioned at the lamp shade
        this.spotLight = new THREE.SpotLight(0xffffcc, 50); // Warm white light
        this.spotLight.angle = Math.PI / 4; // MUCH NARROWER beam
        this.spotLight.penumbra = 0.5; // Softer edges to blend better
        this.spotLight.decay = 2; // FASTER decay
        this.spotLight.distance = 2; // EVEN SHORTER distance (was 3) - stops light right at table
        
        // Position the spotlight EXACTLY at the lamp shade location
        this.spotLight.position.set(9 + 0.95, 1 + 1.083, 8 + 0); // (9.95, 2.083, 8)
        
        // Target the TABLE SURFACE, not the center
        this.spotLight.target.position.set(9, 1.05, 8); // Table surface level
        this.spotLight.visible = true;
        
        this.app.scene.add(this.spotLight);
        this.app.scene.add(this.spotLight.target);
        
        //this.buildBox();
        
        // Room geometry
        let floor = new THREE.PlaneGeometry( 30, 30 );
        this.floorMesh = new THREE.Mesh( floor, this.floorMaterial );
        this.floorMesh.rotation.x = -Math.PI / 2;
        this.floorMesh.position.y = -0;
        this.app.scene.add( this.floorMesh );

        // Left Wall
        let LeftWall = new THREE.PlaneGeometry( 30, 20 );
        this.LeftWallMesh = new THREE.Mesh( LeftWall, this.wallMaterial );
        this.LeftWallMesh.rotation.y = Math.PI / 2;
        this.LeftWallMesh.position.x = -15;
        this.LeftWallMesh.position.y = 10;
        this.app.scene.add( this.LeftWallMesh );

        // Right Wall
        let RightWall = new THREE.PlaneGeometry( 30, 20 );
        this.RightWallMesh = new THREE.Mesh( RightWall, this.wallMaterial);
        this.RightWallMesh.rotation.y = -Math.PI / 2;
        this.RightWallMesh.position.x = 15;
        this.RightWallMesh.position.y = 10;
        this.app.scene.add( this.RightWallMesh );

        // Back Wall (base wallpaper)
        let BackWall = new THREE.PlaneGeometry(30, 20);
        this.BackWallMesh = new THREE.Mesh(BackWall, this.wallMaterial);
        this.BackWallMesh.position.z = -15;
        this.BackWallMesh.position.y = 10;
        this.app.scene.add(this.BackWallMesh);

        // Window overlay (on top of wallpaper)
        let WindowPlane = new THREE.PlaneGeometry(10, 10);
        this.WindowMesh = new THREE.Mesh(WindowPlane, this.windowMaterial);
        this.WindowMesh.position.z = -14.99;
        this.WindowMesh.position.y = 10;
        this.windowMaterial.transparent = true;
        this.windowMaterial.opacity = 1.0;
        this.app.scene.add(this.WindowMesh);


        // Front Wall (with a window hole)
        const wallWidth = 30;
        const wallHeight = 20;

        this.frontWallGeometry = new THREE.RingGeometry(5, 14.2, 4, 1, Math.PI / 4);
        this.frontWallGeometry.rotateY(Math.PI);
        this.frontWallGeometry.scale(1.5, 1, 1);

        const textureScale = 10;
        this.wallTexture.wrapS = THREE.MirroredRepeatWrapping;
        this.wallTexture.wrapT = THREE.MirroredRepeatWrapping;
        this.wallTexture.repeat.set(wallWidth / textureScale, wallHeight / textureScale);

        this.FrontWallMesh = new THREE.Mesh(this.frontWallGeometry, this.wallMaterial);
        this.FrontWallMesh.position.set(0, 10, 15);
        this.app.scene.add(this.FrontWallMesh);

        // Add a thin wooden frame to the window hole in the front wall
        const frameThickness = 0.2;
        const frameDepth = 0.2;
        const frameColor = 0x8B5A2B; 
        const windowFrameMaterial = new THREE.MeshPhongMaterial({ color: frameColor });

        // Window hole center in wall coordinates
        const windowCenterX = 0;
        const wallZ = 15 + 0.06; // Slightly in front of the wall to avoid z-fighting

        // Top frame
        const topFrameGeom = new THREE.BoxGeometry(10 + frameThickness * 2, frameThickness, frameDepth);
        const topFrame = new THREE.Mesh(topFrameGeom, windowFrameMaterial);
        topFrame.position.set(windowCenterX,  14 - frameThickness * 2 , wallZ);
        this.app.scene.add(topFrame);

        // Bottom frame
        const bottomFrameGeom = new THREE.BoxGeometry(10 + frameThickness * 2, frameThickness, frameDepth);
        const bottomFrame = new THREE.Mesh(bottomFrameGeom, windowFrameMaterial);
        bottomFrame.position.set(windowCenterX, 6 + frameThickness * 2, wallZ);
        this.app.scene.add(bottomFrame);

        // Left frame
        const leftFrameGeom = new THREE.BoxGeometry(frameThickness, 7 + frameThickness * 2, frameDepth);
        const leftFrame = new THREE.Mesh(leftFrameGeom, windowFrameMaterial);
        leftFrame.position.set( - 5 - frameThickness , 10 , wallZ);
        this.app.scene.add(leftFrame);

        // Right frame
        const rightFrameGeom = new THREE.BoxGeometry(frameThickness, 7 + frameThickness * 2, frameDepth);
        const rightFrame = new THREE.Mesh(rightFrameGeom, windowFrameMaterial);
        rightFrame.position.set( 5 + frameThickness , 10, wallZ);
        this.app.scene.add(rightFrame);

        // create landscape
        this.landscape = new THREE.PlaneGeometry(80,60)
        this.landscapeTexture = this.textureLoader.load('textures/landscape.jpg')
        this.landscapeMesh = new THREE.Mesh(this.landscape, new THREE.MeshBasicMaterial({map: this.landscapeTexture}))
        this.landscapeMesh.rotation.y = Math.PI;
        this.landscapeMesh.position.set(0, 5, 45);
        this.app.scene.add(this.landscapeMesh);

        // create and add paintings to the walls
        this.painting1 = new THREE.PlaneGeometry(3,4)
        this.paintingTexture1 = this.textureLoader.load('textures/Manuel.jpg')
        this.paintingMesh1 = new THREE.Mesh(this.painting1, new THREE.MeshBasicMaterial({map: this.paintingTexture1}))
        this.paintingMesh1.rotation.y = -Math.PI / 2;
        this.paintingMesh1.position.set(14.85, 12, -7);
        this.app.scene.add(this.paintingMesh1);
        
        this.painting2 = new THREE.PlaneGeometry(3,4)
        this.paintingTexture2 = this.textureLoader.load('textures/Miguel.jpg')
        this.paintingMesh2 = new THREE.Mesh(this.painting2, new THREE.MeshBasicMaterial({map: this.paintingTexture2}))
        this.paintingMesh2.rotation.y = -Math.PI / 2;
        this.paintingMesh2.position.set(14.85, 12, 0);
        this.app.scene.add(this.paintingMesh2);
        
        this.painting3 = new THREE.PlaneGeometry(3,4)
        this.paintingTexture3 = this.textureLoader.load('textures/Eduardo.jpg')
        this.paintingMesh3 = new THREE.Mesh(this.painting3, new THREE.MeshBasicMaterial({map: this.paintingTexture3}))
        this.paintingMesh3.rotation.y = -Math.PI / 2;
        this.paintingMesh3.position.set(14.85, 12, 7);
        this.app.scene.add(this.paintingMesh3);
        

        // create and attach the table to the scene
        this.table = new MyTable(this, 0, 0, 0);
        this.app.scene.add(this.table);

        // create four glasses on top of the table
        this.glass = new MyGlass(this.app, 0, 0, 0);
        this.glass.position.x = -3.2
        this.glass.position.z = -0.5
        this.app.scene.add(this.glass);

        this.glass = new MyGlass(this.app, 0, 0, 0);
        this.glass.position.x = 1.8
        this.glass.position.z = -0.5
        this.app.scene.add(this.glass);

        this.glass = new MyGlass(this.app, 0, 0, 0);
        this.glass.position.x = -1.8
        this.glass.position.z = 0.5
        this.app.scene.add(this.glass);

        this.glass = new MyGlass(this.app, 0, 0, 0);
        this.glass.position.x = 3.2
        this.glass.position.z = 0.5
        this.app.scene.add(this.glass);

        // create four plates on top of the table
        this.plate = new MyPlate(this.app, 0, 0, 0);
        this.plate.position.x = -2.5
        this.plate.position.z = -1.5
        this.app.scene.add(this.plate);

        this.plate = new MyPlate(this.app, 0, 0, 0);
        this.plate.position.x = 2.5
        this.plate.position.z = -1.5
        this.app.scene.add(this.plate);

        this.plate = new MyPlate(this.app, 0, 0, 0);
        this.plate.position.x = -2.5
        this.plate.position.z = 1.5
        this.app.scene.add(this.plate);

        this.plate = new MyPlate(this.app, 0, 0, 0);
        this.plate.position.x = 2.5
        this.plate.position.z = 1.5
        this.app.scene.add(this.plate);

        // create four forks on top of the table
        this.fork = new MyFork(this.app, 0, 0, 0);
        this.fork.rotation.y = Math.PI  
        this.fork.position.x = -1.5
        this.fork.position.z = -1.3
        this.app.scene.add(this.fork);

        this.fork = new MyFork(this.app, 0, 0, 0);
        this.fork.rotation.y = Math.PI
        this.fork.position.x = 3.5
        this.fork.position.z = -1.3
        this.app.scene.add(this.fork);

        this.fork = new MyFork(this.app, 0, 0, 0);
        this.fork.position.x = -3.5
        this.fork.position.z = 1.3
        this.app.scene.add(this.fork);

        this.fork = new MyFork(this.app, 0, 0, 0);
        this.fork.position.x = 1.5
        this.fork.position.z = 1.3
        this.app.scene.add(this.fork);

        // create four knifes on top of the table
        this.knife = new MyKnife(this.app, 0, 0, 0);
        this.knife.rotation.y = Math.PI  
        this.knife.position.x = -3.5
        this.knife.position.z = -1.4
        this.app.scene.add(this.knife);

        this.knife = new MyKnife(this.app, 0, 0, 0);
        this.knife.rotation.y = Math.PI
        this.knife.position.x = 1.5
        this.knife.position.z = -1.4
        this.app.scene.add(this.knife);

        this.knife = new MyKnife(this.app, 0, 0, 0);
        this.knife.position.x = -1.5
        this.knife.position.z = 1.4
        this.app.scene.add(this.knife);

        this.knife = new MyKnife(this.app, 0, 0, 0);
        this.knife.position.x = 3.5
        this.knife.position.z = 1.4
        this.app.scene.add(this.knife);

        // create four chairs on top of the table
        this.chair = new MyChair(this.app, 0, 0, 0);
        this.chair.position.x = -2.5
        this.chair.position.z = -3
        this.app.scene.add(this.chair);

        this.chair = new MyChair(this.app, 0, 0, 0);
        this.chair.position.x = 2.5
        this.chair.position.z = -3
        this.app.scene.add(this.chair);

        this.chair = new MyChair(this.app, 0, 0, 0);
        this.chair.rotation.y = Math.PI
        this.chair.position.x = -2.5
        this.chair.position.z = 3
        this.app.scene.add(this.chair);

        this.chair = new MyChair(this.app, 0, 0, 0);
        this.chair.rotation.y = Math.PI 
        this.chair.position.x = 2.5
        this.chair.position.z = 3
        this.app.scene.add(this.chair);
    }
    
    /**
     * updates the diffuse plane color and the material
     * @param {THREE.Color} value 
     */
    updateDiffusePlaneColor(value) {
        this.diffusePlaneColor = value
        this.planeMaterial.color.set(this.diffusePlaneColor)
        this.floorMaterial.color.set(this.diffusePlaneColor)
    }
    /**
     * updates the specular plane color and the material
     * @param {THREE.Color} value 
     */
    updateSpecularPlaneColor(value) {
        this.specularPlaneColor = value
        this.planeMaterial.specular.set(this.specularPlaneColor)
        this.floorMaterial.specular.set(this.specularPlaneColor)
    }
    /**
     * updates the plane shininess and the material
     * @param {number} value 
     */
    updatePlaneShininess(value) {
        this.planeShininess = value
        this.planeMaterial.shininess = this.planeShininess
        this.floorMaterial.shininess = this.planeShininess
    }
    
    /**
     * updates the specular plane color and the material
     * @param {THREE.Color} value 
     */
    updateSpotLightColor(value) {
        this.spotLight.color.set(value); // Fixed: proper reference and method
    }
    /**
     * rebuilds the box mesh if required
     * this method is called from the gui interface

    rebuildBox() {
        // remove boxMesh if exists
        if (this.boxMesh !== undefined && this.boxMesh !== null) {  
            this.app.scene.remove(this.boxMesh)
        }
        this.buildBox();
        this.lastBoxEnabled = null
    }
    */
    
    /**
     * updates the box mesh if required
     * this method is called from the render method of the app
     * updates are trigered by boxEnabled property changes

    updateBoxIfRequired() {
        if (this.boxEnabled !== this.lastBoxEnabled) {
            this.lastBoxEnabled = this.boxEnabled
            if (this.boxEnabled) {
                this.app.scene.add(this.boxMesh)
            }
            else {
                this.app.scene.remove(this.boxMesh)
            }
        }
    }
    */

    setWindowWrapMode(mode) {
        if (mode === 'Clamp') {
            this.windowTexture.wrapS = THREE.ClampToEdgeWrapping;
            this.windowTexture.wrapT = THREE.ClampToEdgeWrapping;
        } else if (mode === 'Repeat') {
            this.windowTexture.wrapS = THREE.RepeatWrapping;
            this.windowTexture.wrapT = THREE.RepeatWrapping;
        }

        this.windowTexture.needsUpdate = true;
        this.windowMaterial.needsUpdate = true;
    }


    /**
     * updates the contents
     * this method is called from the render method of the app
     * 
     */
    update() {
        // check if directional light helper needs to be updated
        if (this.directionalLightHelper) {
            this.directionalLightHelper.update();
        }

        // check if spot light helper needs to be updated
        if (this.spotLightHelper) {
            this.spotLightHelper.update();
        }

        // check if box mesh needs to be updated
        //this.updateBoxIfRequired()

        // sets the box mesh position based on the displacement vector
        //this.boxMesh.position.x = this.boxDisplacement.x
        //this.boxMesh.position.y = this.boxDisplacement.y
        //this.boxMesh.position.z = this.boxDisplacement.z
        
    }

}

export { MyContents };