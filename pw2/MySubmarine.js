    import * as THREE from 'three';
    import { MyApp } from './MyApp.js';
    import { PeriscopeHUD } from './PeriscopeHUD.js';

    /**
     * This class contains a 3D submarine representation
     */
    class MySubmarine extends THREE.Object3D {

        /**
         * 
         * @param {MyApp} app the application object
         * @param {number} xPosition the position of the submarine along the x axis
         * @param {number} yPosition the position of the submarine along the y axis
         * @param {number} zPosition the position of the submarine along the z axis
         */
        constructor(app, xPosition, yPosition, zPosition) {
            super();
            this.app = app;
            this.type = 'Group';
            this.xPosition = xPosition || 0;
            this.yPosition = yPosition || 0;
            this.zPosition = zPosition || 0;
            this.maxSpeed = 7;
            this.horizontalSpeed = 0;
            this.verticalSpeed = 1;
            this.acceleration = 1;
            this.rotationY = 0; // Facing direction (yaw)
            this.turnSpeed = THREE.MathUtils.degToRad(60); // degrees/sec
            this.flashSpeed = 0.5; // flashes per second

            // Track input state
            this.keys = { w: false, s: false, a: false, d: false, p: false, l: false };

        const submarine = new THREE.Group();

        // Load submarine textures
        const textureLoader = new THREE.TextureLoader();
        const submarineTexture = textureLoader.load('textures/submarine.jpg');

            // Base submarine
            const submarineBase = new THREE.CapsuleGeometry( 1, 4, 12, 16 );
            submarineBase.rotateZ(Math.PI / 2);
            const submarineBaseMaterial = new THREE.MeshPhongMaterial({ 
                color: "rgb(178, 178, 181)", 
                specular: "rgba(101, 88, 103, 1)", 
                shininess: 50, 
            map: submarineTexture,
                transparent: false, 
                opacity: 1.0 
            });
            const submarineBaseMesh = new THREE.Mesh(submarineBase, submarineBaseMaterial);
            submarineBaseMesh.castShadow = true;
            submarineBaseMesh.receiveShadow = true;
            submarine.add(submarineBaseMesh);

            // Submarine hatch
            const hatch = new THREE.CylinderGeometry(0.3, 0.3 , 0.15, 16);
            hatch.translate(0, 1, 0);

            const hatchMesh = new THREE.Mesh(hatch, submarineBaseMaterial);
            hatchMesh.castShadow = true;
            hatchMesh.receiveShadow = true;
            submarine.add(hatchMesh);

            // Submarine Propeller
            const propeller = new THREE.CylinderGeometry(0.8, 0.8 , 0.4, 32, 1, true);
            propeller.rotateZ(Math.PI / 2);
            propeller.translate(-3.15, 0, 0);
            const submarinePropMaterial = submarineBaseMaterial.clone();
            submarinePropMaterial.side = THREE.DoubleSide;

            const propellerMesh = new THREE.Mesh(propeller, submarinePropMaterial);
            propellerMesh.castShadow = true;
            propellerMesh.receiveShadow = true;
            submarine.add(propellerMesh);

            // Submarine Periscope
            const periscope = new THREE.Group();

            // Vertircal part of Periscope
            const periscopeVertical = new THREE.CylinderGeometry(0.05, 0.05 , 0.7, 8, 1, true);
            periscopeVertical.translate(1.4, 1, 0);

            // Horizontal part of Periscope
            const periscopeHorizontal = new THREE.CylinderGeometry(0.05, 0.05 , 0.4, 8, 1, true);
            periscopeHorizontal.rotateZ(Math.PI / 2);
            periscopeHorizontal.translate(1.6, 1.35, 0);

            const periscopeVerticalMesh = new THREE.Mesh(periscopeVertical, submarinePropMaterial);
            periscopeVerticalMesh.castShadow = true;
            periscopeVerticalMesh.receiveShadow = true;
            submarine.add(periscopeVerticalMesh); 

            const periscopeHorizontalMesh = new THREE.Mesh(periscopeHorizontal, submarinePropMaterial);
            periscopeHorizontalMesh.castShadow = true;
            periscopeHorizontalMesh.receiveShadow = true;
            submarine.add(periscopeHorizontalMesh);

            submarine.position.set(this.xPosition, this.yPosition, this.zPosition);
            submarine.castShadow = true;
            submarine.receiveShadow = true;

            this.add(submarine);

            this.submarine = submarine;
            
            // Front Light
            this.light = new THREE.SpotLight("rgba(216, 226, 76, 1)", 1.5, 14, Math.PI/5, 0.8, 0.3)
            this.light.position.set(3, 0, 0);
            this.light.target.position.set(4, -0.4 ,0);
            this.light.castShadow = true;
            this.submarine.add(this.light);
            this.submarine.add(this.light.target);

            // Red Warning Light
            this.warningLight = new THREE.PointLight(0xff0000, 0.8, 5, 0.8);
            this.warningLight.position.set(1.6, 1.7, 0); 
            this.submarine.add(this.warningLight);

            // Camera for Swim View
            this.camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
            this.camera.rotation.y = -Math.PI / 2;
            this.cameraHolder = new THREE.Object3D();
            this.submarine.add(this.cameraHolder);
            this.camera.position.set(3, 1.35, 0); // 3 units in front, at periscope height
            this.camera.lookAt(new THREE.Vector3(10, 1.35, 0));
            this.cameraHolder.add(this.camera);

            //Periscope HUD for coordinate display
            this.periscopeHUD = new PeriscopeHUD(this.camera);

            window.addEventListener('keydown', (e) => this.handleKey(e, true));
            window.addEventListener('keyup', (e) => this.handleKey(e, false));
        }

        handleKey(event, isDown) {
            const key = event.key.toLowerCase();
            if (this.keys.hasOwnProperty(key)) {
                this.keys[key] = isDown;
            }
        }

        update(deltaTime) {
            // Calculate horizontal speed changes
            if (this.keys.w) this.horizontalSpeed = Math.min(this.horizontalSpeed + this.acceleration * deltaTime, this.maxSpeed);
            if (this.keys.s) this.horizontalSpeed = Math.max(this.horizontalSpeed - this.acceleration * deltaTime, 0);

            // Update movement direction based on submarine rotation
            if (this.keys.a) this.rotationY += this.turnSpeed * deltaTime;
            if (this.keys.d) this.rotationY -= this.turnSpeed * deltaTime;

            // Update submarine rotation 
            this.submarine.rotation.y = this.rotationY;

            // Move up and down
            if (this.keys.p) this.position.y += this.verticalSpeed * deltaTime;
            if (this.keys.l) this.position.y -= this.verticalSpeed * deltaTime;
            
            // Move forward in the direction the submarine is facing 
            this.forward = new THREE.Vector3(
                Math.cos(this.rotationY),
                0,
                Math.sin(-this.rotationY)
            );

            const up = new THREE.Vector3(0,1,0);

            // Move forward based on current HorizontalSpeed
            this.position.addScaledVector(this.forward, this.horizontalSpeed * deltaTime);

            // Flash Warning Light
            if (this.warningLight) {
                this.warningLight.intensity = 0.8 * (Math.sin(performance.now() * 0.01 * this.flashSpeed * Math.PI) > 0 ? 1 : 0);
            }

            // Update Periscope HUD coordinates
            if (this.periscopeHUD) {
                const worldPos = new THREE.Vector3();
                this.submarine.getWorldPosition(worldPos);
                this.periscopeHUD.update(worldPos);
            }
        }
    }

    MySubmarine.prototype.isGroup = true;

    export { MySubmarine };