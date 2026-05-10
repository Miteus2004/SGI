import * as THREE from 'three';
import { modelManager } from './ModelManager.js';

/**
 * This class contains a 3D fish representation using GLB models with skeletal animation
 */
class MyFish2 extends THREE.Object3D {
    constructor(x, y, z, fishlength, fishwidth, fishheight, animated) {
        super();
        this.type = 'Group';
        
        this.x = x || 0;
        this.y = y || 0;
        this.z = z || 0;
        
        // LOD properties
        this.lodThreshold = 50;
        this.currentLOD = 'detailed';
        
        this.fishlength = fishlength || 2;
        this.fishwidth = fishwidth || 0.5;
        this.fishheight = fishheight || 1;
        this.avoidanceRadius = Math.max(fishlength, fishwidth, fishheight) * 1.5;
        
        // Create fish material
        this.fishMaterial = new THREE.MeshPhongMaterial({
            color: 0x4488ff,
            specular: 0x6699ff,
            shininess: 50, 
            transparent: false, 
            opacity: 1.0
        });
        
        this.simpleMaterial = new THREE.MeshPhongMaterial({
            color: 0xFF6600,
            specular: 0xFFAA66,
            shininess: 50
        });
        
        this.detailedGroup = new THREE.Group();
        this.simpleGroup = new THREE.Group();
        
        this.animated = animated || false;
        
        // Initialize skeletal animation properties
        this.bones = [];
        this.skeleton = null;
        this.body = null;
        this.animationTime = 0;
        
        this.position.set(x, y, z);
        
        // Create skeleton first
        if (this.animated) {
            this.createSkeleton();
        }
        
        this.createSimpleFish();
        this.add(this.detailedGroup);
        
        // Load and setup models
        this.loadModels();
        
        if (this.animated) {
            this.createSwimAnimation();
        }
    }

    createSkeleton() {
        this.bones = [];
        
        const bonePositions = [
            { x: 0, y: 0, z: this.fishlength * 0.5 },    // Head bone 
            { x: 0, y: 0, z: this.fishlength * 0.15 },   // Body front 
            { x: 0, y: 0, z: -this.fishlength * 0.15 },  // Body back
            { x: 0, y: 0, z: -this.fishlength * 0.4 }    // Tail bone 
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

        this.createSkeletalAnimation();
    }

    createSimpleFish() {
        const simpleGeometry = new THREE.BoxGeometry(
            this.fishwidth || 0.5,
            this.fishheight || 0.3,
            this.fishlength || 1
        );
        
        this.simpleMesh = new THREE.Mesh(simpleGeometry, this.simpleMaterial);
        this.simpleGroup.add(this.simpleMesh);
    }

    async loadModels() {
        try {
            const detailedModel = await modelManager.loadModel('fish2_detailed', 'Fish2.glb', 0);
            
            // Setup basic model properties
            modelManager.setupBasicModel(detailedModel, {
                castShadow: true,
                receiveShadow: true,
                targetSize: new THREE.Vector3(this.fishwidth, this.fishheight, this.fishlength),
                centerModel: true
            });
            
            // Apply skeletal animation to the loaded model if needed
            if (this.animated && this.skeleton) {
                this.body = modelManager.createSkeletalAnimation(detailedModel, this.skeleton, {
                    lengthAxis: 'auto',
                    flipOrientation: false
                });
            }
            
            this.detailedGroup.add(detailedModel);
            
        } catch (error) {
            console.warn('Failed to load fish model:', error);
        }
    }

    createSkeletalAnimation() {
        this.animationTime = 0;
        this.bendAngle = Math.PI / 8; 
        this.animationSpeed = 3; 
    }

    updateAnimation(elapsedTime) {
        // Update swim animation
        if (this.mixer) {
            if (this._lastAnimTime === undefined) this._lastAnimTime = elapsedTime;
            const delta = elapsedTime - this._lastAnimTime;
            this._lastAnimTime = elapsedTime;
            this.mixer.update(delta);
        }

        // Skeletal animation
        if (this.bones && this.animationTime !== undefined && this.animated) {
            this.animationTime += 0.016; 
            const waveSpeed = this.animationSpeed;
            const time = this.animationTime * waveSpeed;
            const bonePositions = [0, 0.33, 0.66, 1.0];
            const angles = [];
            
            // Calculate wave angle for each bone position
            for (let i = 0; i < bonePositions.length; i++) {
                const position = bonePositions[i];
                const wavePhase = time + position * Math.PI * 2;
                const amplitude = this.bendAngle * (0.9 - position * position * 0.8); // Head gets 90%, tail gets 10%
                angles[i] = Math.sin(wavePhase) * amplitude;
            }
            
            if (this.bones[0]) this.bones[0].rotation.x = angles[0];
            if (this.bones[1]) this.bones[1].rotation.x = angles[1];
            if (this.bones[2]) this.bones[2].rotation.x = angles[2];
            if (this.bones[3]) this.bones[3].rotation.x = angles[3];
        }
    }

    getQuaternion(currentPos, targetPos) {
        const dir = new THREE.Vector3().subVectors(targetPos, currentPos);
        if (dir.lengthSq() < 1e-6) return new THREE.Quaternion();

        dir.normalize();
        const yaw = Math.atan2(dir.x, dir.z);
        const pitch = -Math.atan2(dir.y, Math.sqrt(dir.x * dir.x + dir.z * dir.z));

        const targetEuler = new THREE.Euler(pitch, yaw, 0, 'XYZ');
        const targetQuat = new THREE.Quaternion().setFromEuler(targetEuler);
        return targetQuat;
    }

    createSwimAnimation() {
        this.mixer = new THREE.AnimationMixer(this);

        // Medium speed swim animation - balanced for visibility
        const positionTimes = [0, 3, 6, 9, 12]; 
        const positionValues = new Float32Array([
            this.x, this.y, this.z,
            this.x + Math.random() * 10 - 5, this.y + Math.random() * 3 - 1.5, this.z + Math.random() * 10 - 5,
            this.x + Math.random() * 10 - 5, this.y + Math.random() * 3 - 1.5, this.z + Math.random() * 10 - 5,
            this.x + Math.random() * 10 - 5, this.y + Math.random() * 3 - 1.5, this.z + Math.random() * 10 - 5,
            this.x, this.y, this.z
        ]);

        // Medium speed rotation changes
        const quaternionTimes = [0, 4, 7, 10, 12];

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
            this.remove(this.detailedGroup);
            this.add(this.simpleGroup);
            this.currentLOD = 'simple';
        } else if (distance <= this.lodThreshold && this.currentLOD === 'simple') {
            this.remove(this.simpleGroup);
            this.add(this.detailedGroup);
            this.currentLOD = 'detailed';
        }
    }
}

MyFish2.prototype.isGroup = true;

export { MyFish2 };