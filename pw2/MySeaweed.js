import * as THREE from 'three';
import { MyApp } from './MyApp.js';

/**
 * This class contains a 3D seaweed representation using simplified L-System generation
 */
class MySeaweed extends THREE.Object3D {

    /**
     * 
     * @param {MyApp} app the application object
     * @param {number} xPosition the position of the seaweed along the x axis
     * @param {number} yPosition the position of the seaweed along the y axis
     * @param {number} zPosition the position of the seaweed along the z axis
     */
    constructor(app, xPosition, yPosition, zPosition) {
        super();
        this.app = app;
        this.type = 'Group';
        this.xPosition = xPosition || 0;
        this.yPosition = yPosition || 0;
        this.zPosition = zPosition || 0;

        // Animation properties for underwater swaying (more pronounced than coral)
        this.swayAmplitude = 0.25 + Math.random() * 0.15; // Larger amplitude for seaweed (0.25-0.4)
        this.swayFrequency = 0.6 + Math.random() * 0.3; // Slower frequency for flowing motion (0.6-0.9)
        this.swayPhase = Math.random() * Math.PI * 2; // Random phase offset
        this.originalRotation = new THREE.Euler(); // Store original rotation

        this.createSeaweedStructure();
    }

    /**
     * Updates the seaweed animation with underwater swaying motion
     * @param {number} time Current time in seconds
     */
    updateAnimation(time) {
        // Calculate flowing seaweed motion using sine waves
        const swayX = Math.sin(time * this.swayFrequency + this.swayPhase) * this.swayAmplitude;
        const swayZ = Math.cos(time * this.swayFrequency * 0.8 + this.swayPhase + 0.5) * this.swayAmplitude * 0.7;
        
        // Add secondary wave for more complex motion
        const secondarySwayX = Math.sin(time * this.swayFrequency * 1.3 + this.swayPhase + 1) * this.swayAmplitude * 0.3;
        const secondarySwayZ = Math.cos(time * this.swayFrequency * 1.1 + this.swayPhase + 2) * this.swayAmplitude * 0.4;
        
        // Apply flowing swaying rotation to only the main seaweed group (not the entire object)
        if (this.children[0]) { // The main seaweed group
            this.children[0].rotation.x = this.originalRotation.x + swayX + secondarySwayX;
            this.children[0].rotation.z = this.originalRotation.z + swayZ + secondarySwayZ;
        }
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
     * Creates a flowing seaweed structure using simplified L-System generation
     */
    createSeaweedStructure() {
        const iterations = 2; // Simpler than coral
        const baseAngle = 15 * THREE.MathUtils.DEG2RAD; // Gentler curves
        const variableAngle = 10 * THREE.MathUtils.DEG2RAD;

        // Simplified stochastic L-System Rules for seaweed growth
        const stochasticRules = {
            'S': [ // S = Seaweed strand
                { prob: 0.50, rule: 'F[+S]F' },      // Main upward growth with side branch
                { prob: 0.30, rule: 'FF[&S]' },      // Longer growth with angled branch
                { prob: 0.20, rule: 'FL' }           // Growth with leaf
            ],
            'F': [ // F = Forward growth (blade segment)
                { prob: 0.70, rule: 'FF' },          // Continue growing
                { prob: 0.20, rule: 'F' },           // Single segment
                { prob: 0.10, rule: 'FL' }           // Add leaf
            ]
        };

        const axiom = 'S'; // Start with a seaweed strand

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

        // Turtle interpretation for seaweed growth
        const stack = [];
        let turtle = {
            position: new THREE.Vector3(0, 0, 0),
            quaternion: new THREE.Quaternion(),
        };

        let bladeLength = 0.6;
        let bladeWidth = 0.15;
        const lengthFactor = 0.85;  // Seaweed doesn't shrink as much
        const widthFactor = 0.90;   // Gradual tapering

        const bladeMatrices = [];

        const axisX = new THREE.Vector3(1, 0, 0);
        const axisY = new THREE.Vector3(0, 1, 0);
        const axisZ = new THREE.Vector3(0, 0, 1);
        const q = new THREE.Quaternion();

        const randomAngle = (base) => base + (Math.random() * 2 - 1) * variableAngle;

        // Add some natural sway to seaweed
        const swayAngle = (Math.random() - 0.5) * 20 * THREE.MathUtils.DEG2RAD;
        turtle.quaternion.multiply(q.setFromAxisAngle(axisX, swayAngle));

        // Process each character in the L-System string
        for (const char of currentString) {
            switch (char) {
                case 'F': {
                    // Create seaweed blade segment
                    const startPosition = turtle.position.clone();
                    const forward = new THREE.Vector3(0, 1, 0)
                        .applyQuaternion(turtle.quaternion)
                        .multiplyScalar(bladeLength);
                    turtle.position.add(forward);

                    const instanceMatrix = new THREE.Matrix4();
                    const orientation = new THREE.Quaternion().setFromUnitVectors(axisY, forward.clone().normalize());
                    
                    // Seaweed blades are flat and ribbon-like
                    const widthVariation = 0.8 + Math.random() * 0.4;
                    const scale = new THREE.Vector3(
                        bladeWidth * widthVariation, 
                        bladeLength, 
                        bladeWidth * 0.3 // Very thin depth for blade-like appearance
                    );
                    
                    instanceMatrix.compose(startPosition, orientation, scale);
                    bladeMatrices.push(instanceMatrix);
                    
                    // Add slight random sway as we grow
                    const microSway = (Math.random() - 0.5) * 5 * THREE.MathUtils.DEG2RAD;
                    turtle.quaternion.multiply(q.setFromAxisAngle(axisZ, microSway));
                    break;
                }
                case '+':
                    turtle.quaternion.multiply(q.setFromAxisAngle(axisZ, randomAngle(baseAngle)));
                    break;
                case '-':
                    turtle.quaternion.multiply(q.setFromAxisAngle(axisZ, -randomAngle(baseAngle)));
                    break;
                case '&':
                    turtle.quaternion.multiply(q.setFromAxisAngle(axisX, randomAngle(baseAngle * 0.5))); // Smaller pitch for seaweed
                    break;
                case '^':
                    turtle.quaternion.multiply(q.setFromAxisAngle(axisX, -randomAngle(baseAngle * 0.5)));
                    break;
                case '[':
                    stack.push({
                        position: turtle.position.clone(),
                        quaternion: turtle.quaternion.clone(),
                        length: bladeLength,
                        width: bladeWidth
                    });
                    bladeLength *= lengthFactor;
                    bladeWidth *= widthFactor;
                    break;
                case ']': {
                    const state = stack.pop();
                    if (!state) break;
                    turtle.position = state.position;
                    turtle.quaternion = state.quaternion;
                    bladeLength = state.length;
                    bladeWidth = state.width;
                    break;
                }
                default:
                    break;
            }
        }
        // Create the seaweed group
        const seaweed = new THREE.Group();

        // Create seaweed blades using instanced mesh
        if (bladeMatrices.length > 0) {
            const bladeGeo = new THREE.BoxGeometry(1, 1, 0.2); // Flat, blade-like geometry
            bladeGeo.translate(0, 0.5, 0); // Move pivot to bottom
            
            const bladeMat = new THREE.MeshPhongMaterial({ 
                color: "#2E8B57", // Sea green color
                specular: "#90EE90", 
                emissive: "#000000", 
                shininess: 30,
                transparent: true,
                opacity: 0.9 // Slightly transparent for underwater effect
            });
            
            const bladeMesh = new THREE.InstancedMesh(bladeGeo, bladeMat, bladeMatrices.length);
            for (let i = 0; i < bladeMatrices.length; i++) {
                bladeMesh.setMatrixAt(i, bladeMatrices[i]);
            }
            seaweed.add(bladeMesh);
        }

        // Add a simple root/base
        const rootGeo = new THREE.CylinderGeometry(0.1, 0.15, 0.2, 6);
        const rootMat = new THREE.MeshPhongMaterial({ 
            color: "#8B4513", // Brown root color
            specular: "#A0522D", 
            emissive: "#000000", 
            shininess: 20 
        });
        
        const rootMesh = new THREE.Mesh(rootGeo, rootMat);
        rootMesh.position.set(0, 0.1, 0);
        seaweed.add(rootMesh);

        // Add base leaves cluster for more robust appearance
        const baseLeafMatrices = [];
        const numBaseLeaves = 8 + Math.floor(Math.random() * 6); // 8-13 base leaves
        
        for (let i = 0; i < numBaseLeaves; i++) {
            const baseLeafMatrix = new THREE.Matrix4();
            
            // Create a ring of leaves around the base
            const angle = (i / numBaseLeaves) * Math.PI * 2;
            const radius = 0.2 + Math.random() * 0.15; // Vary radius slightly
            const height = 0.05 + Math.random() * 0.1; // Low to ground
            
            const baseLeafPosition = new THREE.Vector3(
                Math.cos(angle) * radius,
                height,
                Math.sin(angle) * radius
            );
            
            // Random rotation for natural look
            const baseLeafRotation = new THREE.Quaternion();
            baseLeafRotation.setFromEuler(new THREE.Euler(
                (Math.random() - 0.5) * Math.PI * 0.4, // Slight tilt
                angle + (Math.random() - 0.5) * 0.5,   // Face outward with variation
                (Math.random() - 0.5) * Math.PI * 0.3  // Random twist
            ));
            
            // Vary sizes for natural appearance
            const baseLeafScale = new THREE.Vector3(
                0. + Math.random() * 0.4,  // Width variation
                0.4 + Math.random() * 0.3,  // Height variation
                0.6 + Math.random() * 0.5   // Depth variation
            );
            
            baseLeafMatrix.compose(baseLeafPosition, baseLeafRotation, baseLeafScale);
            baseLeafMatrices.push(baseLeafMatrix);
        }

        // Create base leaves using instanced mesh
        if (baseLeafMatrices.length > 0) {
            const baseLeafGeo = new THREE.BoxGeometry(0.3, 0.8, 0.05); // Flat, elongated leaf shape
            baseLeafGeo.translate(0, 0.4, 0); // Move pivot to bottom
            
            const baseLeafMat = new THREE.MeshPhongMaterial({ 
                color: "#2F5233", // Darker green for base leaves
                specular: "#90EE90", 
                emissive: "#000000", 
                shininess: 25,
                transparent: true,
                opacity: 0.95
            });
            
            const baseLeafMesh = new THREE.InstancedMesh(baseLeafGeo, baseLeafMat, baseLeafMatrices.length);
            for (let i = 0; i < baseLeafMatrices.length; i++) {
                baseLeafMesh.setMatrixAt(i, baseLeafMatrices[i]);
            }
            seaweed.add(baseLeafMesh);
        }

        // Position and scale the entire seaweed
        seaweed.position.set(this.xPosition, this.yPosition, this.zPosition);
        seaweed.scale.set(1.2, 1.5, 1.2); // Slightly larger and taller
        
        this.add(seaweed);
    }
}

MySeaweed.prototype.isGroup = true;

export { MySeaweed };