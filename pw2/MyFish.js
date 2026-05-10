import * as THREE from 'three';
import { MyApp } from './MyApp.js';
import { PerlinNoiseShader } from './shaders/PerlinNoise.js';

/**
 * This class contains a 3D fish representation
 */
class MyFish extends THREE.Object3D {

        /**
     * 
     * @param {number} y the position of the fish along the y axis
     * @param {number} x the position of the fish along the x axis
     * @param {number} y the position of the fish along the y axis
     * @param {number} fishlength the fish's body lenght from beak to tail
     * @param {number} fishwidth the fish's body width from side to side
     * @param {number} fishheight the fish's body height from top to bottom
     * @param {number|THREE.Texture} colorOrTexture Either a hex color or a THREE.Texture
     * @param {boolean} animated wether the fish is moving or not
     */
constructor( x, y, z, fishlength, fishwidth, fishheight, colorOrTexture, animated) {
        super();
        this.type = 'Group';
        this.x = x || 0;
        this.y = y || 0;
        this.z = z || 0;

        // LOD properties
        this.lodThreshold = 50;
        this.currentLOD = 'detailed';

        this.fishlength = fishlength;
        this.fishwidth = fishwidth;
        this.fishheight = fishheight;
        this.colorOrTexture = colorOrTexture;
        this.animated = animated;
        this.avoidanceRadius = fishlength * 1.2;

        let fishMaterial;
        let staticFishMaterial; 

        if (this.colorOrTexture instanceof THREE.Texture) {
            fishMaterial = new THREE.MeshPhongMaterial({
                map: this.colorOrTexture,
                shininess: 60,
                side: THREE.DoubleSide
            });
            staticFishMaterial = fishMaterial.clone(); 
        } else {
            // SHADER SETUP
            this.hasShader = true;

            // Shared uniforms ensures both parts of the fish look the same
            const uniforms = {
                baseColor: { value: new THREE.Color(this.colorOrTexture) },
                time: { value: 0.0 },
                noiseScale: { value: 20 }, // Adjust scale size of the fish scales
            };

            // 1. Material WITH skinning (For Body and Dorsal Fin)
            // This enables the bone attributes in the shader
            fishMaterial = new THREE.ShaderMaterial({
                uniforms: uniforms,
                vertexShader: PerlinNoiseShader.vertexShader,
                fragmentShader: PerlinNoiseShader.fragmentShader,
                side: THREE.DoubleSide,
                skinning: true // <--- CRITICAL: Enables bone animation
            });

            // 2. Material WITHOUT skinning (For Belly Fins and LOD Box)
            staticFishMaterial = new THREE.ShaderMaterial({
                uniforms: uniforms, 
                vertexShader: PerlinNoiseShader.vertexShader,
                fragmentShader: PerlinNoiseShader.fragmentShader,
                side: THREE.DoubleSide,
                skinning: false // <--- CRITICAL: Disables bone calculations
            });
        }
        this.fishMaterial = fishMaterial;       
        this.staticFishMaterial = staticFishMaterial; 

        this.detailedGroup = new THREE.Group();
        
        // Create skeleton and skinned fish
        this.createSkeleton();
        this.createDetailedFish();
        this.createSimpleFish();
        this.add(this.detailedGroup);
        this.position.set(x, y, z);

        if (animated) {
            this.createSwimAnimation();
            this.createSkeletalAnimation();
        }
    }

    createSkeleton() {
        // Create 4 bones along the fish body (from head to tail)
        this.bones = [];
        
        // Bone positions along Z axis (head to tail)
        const bonePositions = [
            { x: 0, y: 0, z: this.fishlength * 0.4 },    // Head bone 
            { x: 0, y: 0, z: this.fishlength * 0.15 },    // Body front 
            { x: 0, y: 0, z: -this.fishlength * 0.15 },   // Body back
            { x: 0, y: 0, z: -this.fishlength * 0.4 }   // Tail bone 
        ];

        // Create bones
        for (let i = 0; i < bonePositions.length; i++) {
            const bone = new THREE.Bone();
            if (i === 0) {
                bone.position.set(0, 0, 0);
            } else {
                const relativeZ = bonePositions[i].z - bonePositions[i-1].z;
                bone.position.set(0, 0, relativeZ);
            }
            bone.name = `bone_${i}`;
            this.bones.push(bone);
            
            if (i > 0) {
                this.bones[i - 1].add(bone);
            }
        }

        // Position the root bone at the fish center
        this.bones[0].position.set(0, 0, this.fishlength * 0.3);

        // Create skeleton
        this.skeleton = new THREE.Skeleton(this.bones);
        
        // Add root bone to the scene
        this.skeletonHelper = new THREE.SkeletonHelper(this.bones[0]);
        this.skeletonHelper.visible = false; 
        this.add(this.skeletonHelper);
    }

    createDetailedFish() {
        // === Fish Body ===
        const fishGeometry = new THREE.BufferGeometry();

        const p1 = new THREE.Vector3(0, 0, this.fishlength / 2);                                     // Beak
        const p2 = new THREE.Vector3(0, -this.fishheight / 3, this.fishlength * 0.3);                  // Bottom of head
        const p3 = new THREE.Vector3(this.fishwidth / 2, 0, this.fishlength * 0.3);                   // Right of head
        const p4 = new THREE.Vector3(-this.fishwidth / 2, 0, this.fishlength * 0.3);                   // Left of head
        const p5 = new THREE.Vector3(0, this.fishheight / 2, this.fishlength * 0.3);                  // Top of head
        const p6 = new THREE.Vector3(0, 0, -this.fishlength / 2);                                     // Tail
        const p7 = new THREE.Vector3(0, 0, -this.fishlength / 2 - this.fishlength * 0.1);                  // Tail fin
        const p8 = new THREE.Vector3(0, this.fishheight / 2, -this.fishlength / 2 - this.fishlength * 0.3); // Tail fin top
        const p9 = new THREE.Vector3(0, -this.fishheight / 2, -this.fishlength / 2 - this.fishlength * 0.2); // Tail fin bottom

        const vertices = new Float32Array([
            ...p1.toArray(), // 0
            ...p2.toArray(), // 1
            ...p3.toArray(), // 2
            ...p4.toArray(), // 3 
            ...p5.toArray(), // 4 
            ...p6.toArray(), // 5 
            ...p7.toArray(), // 6 
            ...p8.toArray(), // 7 
            ...p9.toArray(), // 8 
        ]);

        // Define vertex weights for each bone 
        const skinWeights = new Float32Array([
            // Vertex 0 
            1.0, 0.0, 0.0, 0.0,
            // Vertex 1 
            0.8, 0.2, 0.0, 0.0,
            // Vertex 2 
            0.8, 0.2, 0.0, 0.0,
            // Vertex 3 
            0.8, 0.2, 0.0, 0.0,
            // Vertex 4 
            0.8, 0.2, 0.0, 0.0,
            // Vertex 5 
            0.0, 0.0, 0.7, 0.3,
            // Vertex 6 
            0.0, 0.0, 0.1, 0.9,
            // Vertex 7 
            0.0, 0.0, 0.0, 1.0,
            // Vertex 8 
            0.0, 0.0, 0.0, 1.0,
        ]);

        // Define bone indices for each vertex
        const skinIndices = new Float32Array([
            0, 1, 2, 3, // Vertex 0
            0, 1, 2, 3, // Vertex 1
            0, 1, 2, 3, // Vertex 2
            0, 1, 2, 3, // Vertex 3
            0, 1, 2, 3, // Vertex 4
            0, 1, 2, 3, // Vertex 5
            0, 1, 2, 3, // Vertex 6
            0, 1, 2, 3, // Vertex 7
            0, 1, 2, 3, // Vertex 8
        ]);

        const indices = [
            0, 1, 2,
            0, 3, 1,
            0, 2, 4,
            0, 4, 3,
            5, 3, 4,
            5, 4, 2,
            5, 2, 1,
            5, 1, 3,
            5, 6, 7,
            5, 7, 6,
            5, 8, 6,
            5, 6, 8 
        ];

        fishGeometry.setIndex(indices);
        fishGeometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
        fishGeometry.setAttribute('skinWeight', new THREE.Float32BufferAttribute(skinWeights, 4));
        fishGeometry.setAttribute('skinIndex', new THREE.Float32BufferAttribute(skinIndices, 4));
        fishGeometry.computeVertexNormals();

        this.fishMesh = new THREE.SkinnedMesh(fishGeometry, this.fishMaterial);
        this.fishMesh.add(this.bones[0]); 
        this.fishMesh.bind(this.skeleton); 
        this.fishMesh.castShadow = this.animated;
        this.fishMesh.receiveShadow = this.animated;

        this.detailedGroup.add(this.fishMesh);

        // === Dorsal Fin ===
        const finGeometry = new THREE.BufferGeometry();

        const finBaseFront = new THREE.Vector3(0, this.fishheight / 2, this.fishlength * 0.3);
        const finBaseBack  = new THREE.Vector3(0, this.fishheight / 4, 0);
        const finTip       = new THREE.Vector3(0, this.fishheight / 2 + this.fishheight * 0.15, this.fishlength * 0.1);

        const finVertices = new Float32Array([
            ...finBaseFront.toArray(), // 0
            ...finBaseBack.toArray(),  // 1
            ...finTip.toArray(),       // 2
        ]);

        // Reduced fin animation - make it follow body movement more closely
        const finSkinWeights = new Float32Array([
            0.9, 0.1, 0.0, 0.0, // Front base
            0.2, 0.8, 0.0, 0.0, // Back base 
            0.3, 0.7, 0.0, 0.0, // Tip 
        ]);

        const finSkinIndices = new Float32Array([
            0, 1, 2, 3, // Front base
            0, 1, 2, 3, // Back base
            0, 1, 2, 3, // Tip
        ]);

        const finIndices = [0, 1, 2];

        finGeometry.setIndex(finIndices);
        finGeometry.setAttribute('position', new THREE.Float32BufferAttribute(finVertices, 3));
        finGeometry.setAttribute('skinWeight', new THREE.Float32BufferAttribute(finSkinWeights, 4));
        finGeometry.setAttribute('skinIndex', new THREE.Float32BufferAttribute(finSkinIndices, 4));
        finGeometry.computeVertexNormals();

        const finMaterial = this.fishMaterial.clone();
        finMaterial.side = THREE.DoubleSide;

        const dorsalFinMesh = new THREE.SkinnedMesh(finGeometry, finMaterial);
        dorsalFinMesh.add(this.bones[0]);
        dorsalFinMesh.bind(this.skeleton);
        dorsalFinMesh.castShadow = this.animated;
        dorsalFinMesh.receiveShadow = this.animated;

        this.detailedGroup.add(dorsalFinMesh);

        // === Belly Fins ===
        const makeBellyFin = (side = 1) => { // side = 1 → right, side = -1 → left
            const bellyGeometry = new THREE.BufferGeometry();

            const base = new THREE.Vector3(side * this.fishwidth * 0.3, -this.fishheight / 4, this.fishlength * 0.3);
            const back = new THREE.Vector3(side * this.fishwidth * 0.3, -this.fishheight / 6, this.fishlength * 0.1);
            const tip  = new THREE.Vector3(side * this.fishwidth * 0.6, -this.fishheight / 2 - this.fishheight * 0.3, this.fishlength * 0.05);

            const bellyVertices = new Float32Array([
                ...base.toArray(),
                ...back.toArray(),
                ...tip.toArray(),
            ]);
            bellyGeometry.setIndex([0, 1, 2]);
            bellyGeometry.setAttribute('position', new THREE.Float32BufferAttribute(bellyVertices, 3));
            bellyGeometry.computeVertexNormals();

            const fin = new THREE.Mesh(bellyGeometry, finMaterial);
            fin.castShadow = this.animated;
            fin.receiveShadow = this.animated;
            return fin;
        };

        const leftBellyFinMesh = makeBellyFin(-1);
        const rightBellyFinMesh = makeBellyFin(1);

        this.detailedGroup.add(leftBellyFinMesh);
        this.detailedGroup.add(rightBellyFinMesh);

        // Store references
        this.leftBellyFinMesh = leftBellyFinMesh;
        this.rightBellyFinMesh = rightBellyFinMesh;
        this.dorsalFin = dorsalFinMesh;
        this.body = this.fishMesh;
    }

    createSkeletalAnimation() {
        this.animationTime = 0;
        this.bendAngle = Math.PI / 6; 
        this.animationSpeed = 3; 
    }

    createSimpleFish() {
        const simpleGeometry = new THREE.BoxGeometry(
            this.fishwidth || 0.5,
            this.fishheight || 0.3,
            this.fishlength || 1
        );
        
        this.simpleMesh = new THREE.Mesh(simpleGeometry, this.staticFishMaterial);
    }

    updateAnimation(elapsedTime) {
        // Update shader time uniform for animated noise
        if (this.hasShader && this.fishMaterial.uniforms) {
            this.fishMaterial.uniforms.time.value = elapsedTime;
        }
        // Update swim animation
        if (this.mixer) {
            if (this._lastAnimTime === undefined) this._lastAnimTime = elapsedTime;
            const delta = elapsedTime - this._lastAnimTime;
            this._lastAnimTime = elapsedTime;
            this.mixer.update(delta);
        }
    
        // Manual skeletal animation 
        if (this.bones && this.animationTime !== undefined) {
            this.animationTime += 0.016; 
            const waveSpeed = this.animationSpeed;
            const time = this.animationTime * waveSpeed;
            const bonePositions = [0, 0.33, 0.66, 1.0];
            const angles = [];
            
            // Calculate wave angle for each bone position
            for (let i = 0; i < bonePositions.length; i++) {
                const position = bonePositions[i];
                const wavePhase = time - position * Math.PI * 1.5;
                const amplitude = this.bendAngle * (0.3 + position * 0.7); 
                angles[i] = Math.sin(wavePhase) * amplitude;
            }
            
            // Apply the calculated angles to bones
            this.bones[0].rotation.y = angles[0]; // Head 
            this.bones[1].rotation.y = angles[1]; // Front body
            this.bones[2].rotation.y = angles[2]; // Back body  
            this.bones[3].rotation.y = angles[3]; // Tail
        }
    }
    
    getQuaternion(currentPos, targetPos) {
        const dir = new THREE.Vector3().subVectors(targetPos, currentPos);
        if (dir.lengthSq() < 1e-6) return new THREE.Quaternion();

        // Normalize direction
        dir.normalize();

        // Yaw: angle around Y so fish faces the direction (fish forward = +Z)
        const yaw = Math.atan2(dir.x, dir.z);

        // Pitch: tilt up/down (positive = nose up)
        const pitch = -Math.atan2(dir.y, Math.sqrt(dir.x * dir.x + dir.z * dir.z));

        const targetEuler = new THREE.Euler(pitch, yaw, 0, 'XYZ');
        const targetQuat = new THREE.Quaternion().setFromEuler(targetEuler);
        return targetQuat;
    }

    createSwimAnimation() {
        // mixer bound to this fish root
        this.mixer = new THREE.AnimationMixer(this);

        const positionTimes = [0, 3, 6, 9, 12]; // seconds
        const positionValues = new Float32Array([
        this.x, this.y, this.z,
        this.x + Math.random() * 30 - 15, this.y + Math.random() * 3 - 1.5, this.z + Math.random() * 30 - 15,
        this.x + Math.random() * 30 - 15, this.y + Math.random() * 3 - 1.5, this.z + Math.random() * 30 - 15,
        this.x + Math.random() * 30 - 15, this.y + Math.random() * 3 - 1.5, this.z + Math.random() * 30 - 15,
        this.x, this.y, this.z
        ]);

        const quaternionTimes = [0, 4, 7, 10, 12]; // seconds

        // Build quaternion array (w,x,y,z) flattened for QuaternionKeyframeTrack
        const quatA = this.getQuaternion(new THREE.Vector3(positionValues[0], positionValues[1], positionValues[2]), new THREE.Vector3(positionValues[3], positionValues[4], positionValues[5]));
        const quatB = this.getQuaternion(new THREE.Vector3(positionValues[3], positionValues[4], positionValues[5]), new THREE.Vector3(positionValues[6], positionValues[7], positionValues[8]));
        const quatC = this.getQuaternion(new THREE.Vector3(positionValues[6], positionValues[7], positionValues[8]), new THREE.Vector3(positionValues[9], positionValues[10], positionValues[11]));
        const quatD = this.getQuaternion(new THREE.Vector3(positionValues[9], positionValues[10], positionValues[11]), new THREE.Vector3(positionValues[12], positionValues[13], positionValues[14]));
        
        const rotationValues = new Float32Array([
            quatA.x, quatA.y, quatA.z, quatA.w,
            quatB.x, quatB.y, quatB.z, quatB.w,
            quatC.x, quatC.y, quatC.z, quatC.w,
            quatD.x, quatD.y, quatD.z, quatD.w,
            quatA.x, quatA.y, quatA.z, quatA.w
        ]);

        const positionTrack = new THREE.VectorKeyframeTrack('.position', positionTimes, positionValues, THREE.InterpolateSmooth);
        const rotationTrack = new THREE.QuaternionKeyframeTrack('.quaternion', quaternionTimes, rotationValues, THREE.InterpolateSmooth);
        const clip = new THREE.AnimationClip('swimPath', -1, [ positionTrack, rotationTrack ]);
        this.action = this.mixer.clipAction(clip);
        this.action.setLoop(THREE.LoopRepeat);
        
        // Medium speed 
        this.action.setEffectiveTimeScale(0.6);
        this.action.play();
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
}

MyFish.prototype.isGroup = true;

export { MyFish };