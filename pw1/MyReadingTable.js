import * as THREE from 'three';

/**
 * This class contains a 3D reading table representation
 */
class MyReadingTable extends THREE.Object3D {
    /**
     * @param {MyApp} app the application object
     * @param {number} xPosition the position along the x axis
     * @param {number} yPosition the position along the y axis  
     * @param {number} zPosition the position along the z axis
     */
    constructor(app, xPosition, yPosition, zPosition) {
        super();
        this.app = app;
        this.type = 'Group';
        this.xPosition = xPosition || 0;
        this.yPosition = yPosition || 0;
        this.zPosition = zPosition || 0;

        const tableGroup = new THREE.Group();

        // Smaller tabletop for reading
        const tabletop = new THREE.BoxGeometry(4, 0.1, 3);
        const tabletopMaterial = new THREE.MeshPhongMaterial({ 
            color: "#8B4513", 
            specular: "#333333", 
            emissive: "#000000", 
            shininess: 60 
        });
        const tabletopMesh = new THREE.Mesh(tabletop, tabletopMaterial);
        tabletopMesh.position.set(0, 0, 0);
        tableGroup.add(tabletopMesh);

        // Table legs - correct positioning
        const legHeight = 1.0;
        const legGeometry = new THREE.BoxGeometry(0.1, legHeight, 0.1);
        const legMaterial = new THREE.MeshPhongMaterial({ 
            color: "#654321", 
            specular: "#222222", 
            emissive: "#000000", 
            shininess: 40 
        });

        const legYPosition = -0.5;
        const positions = [
            [-1.8, legYPosition, -1.3],
            [1.8, legYPosition, -1.3],
            [-1.8, legYPosition, 1.3],
            [1.8, legYPosition, 1.3]
        ];

        positions.forEach(pos => {
            const leg = new THREE.Mesh(legGeometry, legMaterial);
            leg.position.set(...pos);
            tableGroup.add(leg);
        });

        // STEP 1: Lamp base - on table surface
        const lampBase = new THREE.CylinderGeometry(0.3, 0.4, 0.2);
        const lampBaseMaterial = new THREE.MeshPhongMaterial({ 
            color: "#2C2C2C", 
            specular: "#666666", 
            emissive: "#000000", 
            shininess: 80 
        });
        const lampBaseMesh = new THREE.Mesh(lampBase, lampBaseMaterial);
        lampBaseMesh.position.set(1.2, 0.15, 0); // Base center at y=0.15 (on table)
        tableGroup.add(lampBaseMesh);

        // STEP 2: Lamp arm - PROPERLY CONNECTED to base
        const lampArmHeight = 1;
        const lampArm = new THREE.CylinderGeometry(0.05, 0.05, lampArmHeight);
        const lampArmMaterial = new THREE.MeshPhongMaterial({ 
            color: "#2C2C2C", 
            specular: "#666666", 
            emissive: "#000000", 
            shininess: 80 
        });
        const lampArmMesh = new THREE.Mesh(lampArm, lampArmMaterial);
        
        // Position arm so its BOTTOM touches the TOP of the base
        // Base top is at y = 0.15 + 0.1 = 0.25
        // Arm center should be at base_top + (armHeight/2) = 0.25 + 0.4 = 0.65
        lampArmMesh.position.set(1.2, 0.65, 0);
        
        // Rotate arm to lean forward toward the table center
        lampArmMesh.rotation.z = Math.PI / 6; // 30 degrees forward
        tableGroup.add(lampArmMesh);

        // STEP 3: Calculate the END position of the angled arm
        const armAngle = Math.PI / 6; // 30 degrees
        const armHalfLength = lampArmHeight / 2; // 0.4
        
        // End position of the arm (where shade should be)
        const armEndX = 0.7 + (armHalfLength * Math.sin(armAngle)); // 1.2 + 0.2 = 1.4
        const armEndY = 0.65 + (armHalfLength * Math.cos(armAngle)); // 0.65 + 0.346 = ~0.996
        
// ...existing code...
        // STEP 4: Lamp shade - positioned AT THE END of the arm with texture
        const lampShade = new THREE.ConeGeometry(0.25, 0.4, 8);
        
        // Load the lamp shade texture
        const textureLoader = new THREE.TextureLoader();
        const lampShadeTexture = textureLoader.load('./textures/lamp_shade_mesh.png');
        
        const lampShadeMaterial = new THREE.MeshPhongMaterial({ 
            color: "#F5F5DC", 
            specular: "#CCCCCC", 
            emissive: "#000000", 
            shininess: 20,
            map: lampShadeTexture  // Apply the texture map
        });
        const lampShadeMesh = new THREE.Mesh(lampShade, lampShadeMaterial);
        
        // Position shade at the calculated arm end
        lampShadeMesh.position.set(armEndX, armEndY, 0);
        
        // STEP 5: Orient shade to point DOWN at 90° angle (straight down)
        lampShadeMesh.rotation.x = Math.PI; // 180° = pointing straight down
        lampShadeMesh.rotation.z = -Math.PI / 2 - Math.PI / 4;
        
        tableGroup.add(lampShadeMesh);
// ...existing code...

        // Books
        const bookGeometry = new THREE.BoxGeometry(0.6, 0.05, 0.4);
        const bookColors = ["#8B0000", "#000080", "#006400"];
        
        bookColors.forEach((color, index) => {
            const bookMaterial = new THREE.MeshPhongMaterial({ 
                color: color, 
                specular: "#333333", 
                emissive: "#000000", 
                shininess: 30 
            });
            const book = new THREE.Mesh(bookGeometry, bookMaterial);
            book.position.set(0.1 + index * 0.1, 0.075 + index * 0.05, -0.25);
            book.rotation.y = (Math.random() - 0.5) * 0.3;
            tableGroup.add(book);
        });

        tableGroup.position.set(this.xPosition, this.yPosition, this.zPosition);
        this.add(tableGroup);
    }
}

MyReadingTable.prototype.isGroup = true;

export { MyReadingTable };