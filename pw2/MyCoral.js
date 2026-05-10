import * as THREE from 'three';
import { MyApp } from './MyApp.js';
import { PerlinNoiseShader } from './shaders/PerlinNoise.js';

/**
 * This class contains a 3D coral representation using L-System generation
 */
class MyCoral extends THREE.Object3D {

    /**
     * 
     * @param {MyApp} app the application object
     * @param {number} xPosition the position of the coral along the x axis
     * @param {number} yPosition the position of the coral along the y axis
     * @param {number} zPosition the position of the coral along the z axis
     */
    constructor(app, xPosition, yPosition, zPosition) {
        super();
        this.app = app;
        this.type = 'Group';
        this.xPosition = xPosition || 0;
        this.yPosition = yPosition || 0;
        this.zPosition = zPosition || 0;

        // Load texture for coral
        const textureLoader = new THREE.TextureLoader();
        
        // Load coral texture 
        const coralColorTexture = textureLoader.load('textures/coral.jpg');
        
        this.branchMat = new THREE.MeshPhongMaterial({ 
                color: "rgb(170, 34, 147)", // Purple coral color
                specular: "#E8B7EF", 
                emissive: "#000000", 
                shininess: 50,
                map: coralColorTexture,
            });

        this.polypMat = new THREE.MeshPhongMaterial({ 
                color: "#F0A0FF", // Lighter purple for polyps
                specular: "#FFFFFF", 
                emissive: "#000000", 
                shininess: 80,
                map: coralColorTexture,
            });

        // LOD properties
        this.lodThreshold = 50;
        this.currentLOD = 'detailed';

        // Animation properties for underwater swaying
        this.swayAmplitude = 0.15 + Math.random() * 0.1; // Random amplitude between 0.15-0.25
        this.swayFrequency = 0.8 + Math.random() * 0.4; // Random frequency between 0.8-1.2
        this.swayPhase = Math.random() * Math.PI * 2; // Random phase offset
        this.originalRotation = new THREE.Euler(); // Store original rotation

        this.detailedGroup = new THREE.Group();
        this.createCoralStructure();
        this.createSimpleCoral();
        this.add(this.detailedGroup);
    }

    createSimpleCoral() {
        const box = new THREE.Box3().setFromObject(this.detailedGroup);
        const actualCoralHeight = box.max.y - box.min.y;
        const simpleGeometry = new THREE.CylinderGeometry(0.3, 0.5, actualCoralHeight, 6);
        simpleGeometry.translate(0, actualCoralHeight / 2- 0.2, 0);
        this.simpleMesh = new THREE.Mesh(simpleGeometry, this.branchMat);
    }

    updateLOD(cameraPosition) {
        const distance = this.position.distanceTo(cameraPosition);
        
        if (distance > this.lodThreshold && this.currentLOD === 'detailed') {
            // Switch to simple geometry
            this.remove(this.detailedGroup);
            this.add(this.simpleMesh);
            this.currentLOD = 'simple';
        } else if (distance <= this.lodThreshold && this.currentLOD === 'simple') {
            // Switch back to detailed geometry
            this.remove(this.simpleMesh);
            this.add(this.detailedGroup);
            this.currentLOD = 'detailed';
        }
    }

    // ...existing code...
    /**
     * Updates the coral animation with underwater swaying motion
     * @param {number} time Current time in seconds
     */
    updateAnimation(time) {
        // Calculate swaying motion using sine waves
        const swayX = Math.sin(time * this.swayFrequency + this.swayPhase) * this.swayAmplitude;
        const swayZ = Math.cos(time * this.swayFrequency * 0.7 + this.swayPhase + 1) * this.swayAmplitude * 0.6;
        
        // Apply gentle swaying rotation to the entire coral
        this.detailedGroup.rotation.x = swayX;
        this.detailedGroup.rotation.z = swayZ;
        
        // Add subtle vertical bobbing - use the current position, not constructor parameters
        const bobbing = Math.sin(time * this.swayFrequency * 1.5 + this.swayPhase) * 0.05 ;
        // Store the initial Y position when animation starts (only once)
        if (this.initialY === undefined) {
            this.initialY = this.position.y;
        }
        this.position.y = this.initialY + bobbing;
    }

    /**
     * Choose next rule based on probability weights
     */
    chooseNextRule(options) {
        const total = options.reduce((sum, o) => sum + o.prob, 0);
        let randomValue = Math.random() * total;

        for (const opt of options) {
            randomValue -= opt.prob;
            if (randomValue <= 0)
                return opt.rule;
        }

        return options[options.length - 1].rule;
    }

    /**
     * Creates a realistic coral structure using L-System generation
     */
    createCoralStructure() {
        const iterations = 3; // Complexity level
        const baseAngle = 30 * THREE.MathUtils.DEG2RAD;
        const variableAngle = 15 * THREE.MathUtils.DEG2RAD;

        // Stochastic L-System Rules for coral growth
        const stochasticRules = {
            'C': [ // C = Coral branch
                { prob: 0.45, rule: 'F[+C]F[-C]&C' },     // Main branching pattern
                { prob: 0.25, rule: 'F[+C][-C]^C' },      // Alternative branching
                { prob: 0.20, rule: 'F&[+C]C' },          // Simple branch
                { prob: 0.10, rule: 'FP' }                // Branch with polyp
            ],
            'F': [ // F = Forward growth (cylinder segment)
                { prob: 0.60, rule: 'FF' },               // Continue growing
                { prob: 0.25, rule: 'F' },                // Single segment
                { prob: 0.15, rule: 'FPP' }               // Add polyps while growing
            ],
            'P': [ // P = Polyp cluster
                { prob: 0.70, rule: 'P' },                // Keep polyp
                { prob: 0.30, rule: 'PP' }                // Multiply polyps
            ]
        };

        const axiom = 'C'; // Start with a coral branch

        // Generate L-System string
        let currentString = axiom;
        for (let i = 0; i < iterations; i++) {
            let nextString = '';
            for (const char of currentString) {
                if (stochasticRules[char]) {
                    nextString += this.chooseNextRule(stochasticRules[char]);
                } else {
                    nextString += char;
                }
            }
            currentString = nextString;
        }

        // Turtle interpretation for coral growth
        const stack = [];
        let turtle = {
            position: new THREE.Vector3(0, 0, 0),
            quaternion: new THREE.Quaternion(),
        };

        let branchLength = 0.4;
        let branchRadius = 0.12;
        const lengthFactor = 0.75;  // Less dramatic shrinking than trees
        const radiusFactor = 0.85;  // Coral branches don't taper as much

        const branchMatrices = [];
        const polypMatrices = [];

        const axisX = new THREE.Vector3(1, 0, 0);
        const axisY = new THREE.Vector3(0, 1, 0);
        const axisZ = new THREE.Vector3(0, 0, 1);
        const q = new THREE.Quaternion();

        const randomAngle = (base) => base + (Math.random() * 2 - 1) * variableAngle;

        // Process each character in the L-System string
        for (const char of currentString) {
            switch (char) {
                case 'F': {
                    // Create coral branch segment
                    const startPosition = turtle.position.clone();
                    const forward = new THREE.Vector3(0, 1, 0)
                        .applyQuaternion(turtle.quaternion)
                        .multiplyScalar(branchLength);
                    turtle.position.add(forward);

                    const instanceMatrix = new THREE.Matrix4();
                    const orientation = new THREE.Quaternion().setFromUnitVectors(axisY, forward.clone().normalize());
                    
                    // Coral branches have variable radius for organic look
                    const radiusVariation = 0.8 + Math.random() * 0.4;
                    const scale = new THREE.Vector3(
                        branchRadius * radiusVariation, 
                        branchLength, 
                        branchRadius * radiusVariation
                    );
                    
                    instanceMatrix.compose(startPosition, orientation, scale);
                    branchMatrices.push(instanceMatrix);
                    break;
                }
                case 'P': {
                    // Create polyp cluster
                    const numPolyps = 2 + Math.floor(Math.random() * 4); // 2-5 polyps per cluster
                    
                    for (let i = 0; i < numPolyps; i++) {
                        const polypMatrix = new THREE.Matrix4();
                        
                        // Scatter polyps around current position
                        const offset = new THREE.Vector3(
                            (Math.random() - 0.5) * branchRadius * 2,
                            (Math.random() - 0.5) * 0.2,
                            (Math.random() - 0.5) * branchRadius * 2
                        );
                        
                        const polypPosition = turtle.position.clone().add(offset);
                        const polypScale = new THREE.Vector3(
                            0.6 + Math.random() * 0.4,
                            0.6 + Math.random() * 0.4,
                            0.6 + Math.random() * 0.4
                        );
                        
                        polypMatrix.compose(
                            polypPosition,
                            new THREE.Quaternion(),
                            polypScale
                        );
                        polypMatrices.push(polypMatrix);
                    }
                    break;
                }
                case '+':
                    turtle.quaternion.multiply(q.setFromAxisAngle(axisZ, randomAngle(baseAngle)));
                    break;
                case '-':
                    turtle.quaternion.multiply(q.setFromAxisAngle(axisZ, -randomAngle(baseAngle)));
                    break;
                case '&':
                    turtle.quaternion.multiply(q.setFromAxisAngle(axisX, randomAngle(baseAngle)));
                    break;
                case '^':
                    turtle.quaternion.multiply(q.setFromAxisAngle(axisX, -randomAngle(baseAngle)));
                    break;
                case '[':
                    stack.push({
                        position: turtle.position.clone(),
                        quaternion: turtle.quaternion.clone(),
                        length: branchLength,
                        radius: branchRadius
                    });
                    branchLength *= lengthFactor;
                    branchRadius *= radiusFactor;
                    break;
                case ']': {
                    const state = stack.pop();
                    if (!state) break;
                    turtle.position = state.position;
                    turtle.quaternion = state.quaternion;
                    branchLength = state.length;
                    branchRadius = state.radius;
                    break;
                }
                default:
                    break;
            }
        }

        // Create the coral group
        const coral = new THREE.Group();

        // Create coral branches using instanced mesh
        if (branchMatrices.length > 0) {
            const branchGeo = new THREE.CylinderGeometry(0.5, 0.7, 1, 8); // Slightly tapered
            branchGeo.translate(0, 0.5, 0); // Move pivot to bottom
            
            const branchMesh = new THREE.InstancedMesh(branchGeo, this.branchMat, branchMatrices.length);
            for (let i = 0; i < branchMatrices.length; i++) {
                branchMesh.setMatrixAt(i, branchMatrices[i]);
            }
            branchMesh.castShadow = true;
            coral.add(branchMesh);
        }

        // Create polyps using instanced mesh
        if (polypMatrices.length > 0) {
            const polypGeo = new THREE.IcosahedronGeometry(0.08, 1); // Detailed rounded shape
            
            const polypMesh = new THREE.InstancedMesh(polypGeo, this.polypMat, polypMatrices.length);
            for (let i = 0; i < polypMatrices.length; i++) {
                polypMesh.setMatrixAt(i, polypMatrices[i]);
            }
            polypMesh.castShadow = true;
            coral.add(polypMesh);
        }

        // Position and scale the entire coral
            
        // Compute the bounding box to find how far the base is from y=0
        coral.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(coral);
        const minY = box.min.y;

        // Shift coral so its bottom sits at local y = 0
        coral.position.y -= minY + 0.2;

        this.position.set(this.xPosition, this.yPosition, this.zPosition);
        coral.scale.set(1.5, 1.8, 1.5); // Make it larger and slightly taller
        
        this.detailedGroup.add(coral);
        this.detailedGroup.castShadow = true;
    }
}

MyCoral.prototype.isGroup = true;

export { MyCoral };