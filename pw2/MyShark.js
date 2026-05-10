import * as THREE from 'three';
import { modelManager } from './ModelManager.js';

/**
 * This class contains a 3D fish representation using GLB models with skeletal animation
 */
class MyShark extends THREE.Object3D {
    constructor(x, y, z, fishlength, fishwidth, fishheight, animated) {
        super();
        this.type = 'Group';
        
        this.x = x || 0;
        this.y = y || 0;
        this.z = z || 0;
        
        // LOD properties
        this.lodThreshold = 140;
        this.currentLOD = 'detailed';
        
        this.fishlength = fishlength || 2;
        this.fishwidth = fishwidth || 0.5;
        this.fishheight = fishheight || 1;
        this.avoidanceRadius = Math.max(fishlength, fishwidth, fishheight) * 1.5;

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
            { x: this.fishlength * 0.4, y: 0, z: 0 },   // Head (Positive X)
            { x: 0, y: 0, z: 0 },                       // Center
            { x: -this.fishlength * 0.4, y: 0, z: 0 }   // Tail (Negative X)
        ];
    
        for (let i = 0; i < bonePositions.length; i++) {
            const bone = new THREE.Bone();
            if (i === 0) {
                bone.position.set(bonePositions[i].x, 0, 0);
            } else {
                // Relative distance from previous bone
                bone.position.set(bonePositions[i].x - bonePositions[i-1].x, 0, 0);
            }
            this.bones.push(bone);
            if (i > 0) this.bones[i - 1].add(bone);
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
            const detailedModel = await modelManager.loadModel('shark_detailed', 'shark.glb', 0);
            
            // Find the Main Body Mesh
            let mainMesh = null;
            let maxVolume = 0;
            const meshes = [];

            detailedModel.traverse((child) => {
                if (child.isMesh) {
                    meshes.push(child);
                    if (!child.geometry.boundingBox) child.geometry.computeBoundingBox();
                    const b = child.geometry.boundingBox;
                    const volume = (b.max.x - b.min.x) * (b.max.y - b.min.y) * (b.max.z - b.min.z);
                    if (volume > maxVolume) {
                        maxVolume = volume;
                        mainMesh = child;
                    }
                }
            });

            if (mainMesh) {
                // Measure & Scale
                const box = mainMesh.geometry.boundingBox;
                const size = new THREE.Vector3();
                box.getSize(size);
                const maxDim = Math.max(size.x, size.y, size.z);
                const scaleFactor = this.fishlength / maxDim;

                meshes.forEach(mesh => {
                    mesh.geometry.scale(scaleFactor, scaleFactor, scaleFactor);
                    if (size.z === maxDim) mesh.geometry.rotateY(Math.PI / 2);
                    else if (size.y === maxDim) mesh.geometry.rotateZ(-Math.PI / 2);
                    mesh.geometry.rotateX(Math.PI / 2); 
                    mesh.geometry.rotateY(Math.PI); 
                    mesh.geometry.center(); 
                    mesh.position.set(0,0,0);
                    mesh.rotation.set(0,0,0);
                    mesh.scale.set(1,1,1);
                });

                detailedModel.scale.set(1, 1, 1);
                detailedModel.rotation.set(0, 0, 0);
                detailedModel.rotation.y = Math.PI / 2; 

                modelManager.setupBasicModel(detailedModel, {
                    castShadow: true, receiveShadow: true, targetSize: null, centerModel: false
                });

                if (this.animated && this.skeleton) {
                    this.body = modelManager.createSkeletalAnimation(mainMesh, this.skeleton, {
                        lengthAxis: 'x', 
                        flipOrientation: false
                    });
                }
                
                meshes.forEach(mesh => {
                    if (mesh !== mainMesh && this.bones && this.bones[0]) {
                        this.bones[0].attach(mesh);
                    }
                });

                this.detailedGroup.add(detailedModel);
            }
        } catch (error) {
            console.warn('Failed to load shark:', error);
        }
    }
    
    createSkeletalAnimation() {
        this.animationTime = 0;
        this.bendAngle = Math.PI / 8; 
        this.animationSpeed = 3; 
    }

    updateAnimation(elapsedTime) {
        if (this.mixer) {
            if (this._lastAnimTime === undefined) this._lastAnimTime = elapsedTime;
            const delta = elapsedTime - this._lastAnimTime;
            this._lastAnimTime = elapsedTime;
            this.mixer.update(delta);
        }

        if (this.bones && this.bones.length > 0 && this.animated) {
            this.animationTime += 0.016; 
            const waveSpeed = this.animationSpeed || 3;
            const time = this.animationTime * waveSpeed;
            
            for (let i = 1; i < this.bones.length; i++) {
                const wavePhase = time - i * 0.8; 
                const amplitude = this.bendAngle * (i * 0.1); 
                this.bones[i].rotation.y = Math.sin(wavePhase) * amplitude;
                this.bones[i].rotation.x = 0;
                this.bones[i].rotation.z = 0;
            }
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

        const r = 40; 
        const yHigh = 45; 
        const yLow = 5;
        
        const points = [
            new THREE.Vector3(r, yLow, r),      // Corner 1 (Front-Right)
            new THREE.Vector3(r, yHigh, -r),    // Corner 2 (Back-Right)
            new THREE.Vector3(-r, yLow, -r),    // Corner 3 (Back-Left)
            new THREE.Vector3(-r, yHigh, r),    // Corner 4 (Front-Left)
            new THREE.Vector3(r, yLow, r)       // Loop back to Start
        ];
        const speed = 6.0; 
        const turnDuration = 3; 
        
        const positionTimes = [];
        const positionValues = [];
        const rotationTimes = [];
        const rotationValues = [];
        
        let totalTime = 0;

        for (let i = 0; i < points.length - 1; i++) {
            const currentPoint = points[i];
            const nextPoint = points[i + 1];
            
            const distance = currentPoint.distanceTo(nextPoint);
            const duration = distance / speed;
            const startTime = totalTime;
            const endTime = startTime + duration;
            
            if (i === 0) {
                positionTimes.push(startTime);
                positionValues.push(currentPoint.x, currentPoint.y, currentPoint.z);
            }
            positionTimes.push(endTime);
            positionValues.push(nextPoint.x, nextPoint.y, nextPoint.z);

            const segmentQ = this.getQuaternion(currentPoint, nextPoint);

            rotationTimes.push(startTime);
            rotationValues.push(segmentQ.x, segmentQ.y, segmentQ.z, segmentQ.w);

            if (duration > turnDuration) {
                rotationTimes.push(endTime - turnDuration);
                rotationValues.push(segmentQ.x, segmentQ.y, segmentQ.z, segmentQ.w);
            }

            totalTime = endTime;
        }

        const positionTrack = new THREE.VectorKeyframeTrack(
            '.position', 
            positionTimes, 
            positionValues, 
            THREE.InterpolateLinear
        );

        const rotationTrack = new THREE.QuaternionKeyframeTrack(
            '.quaternion', 
            rotationTimes, 
            rotationValues, 
            THREE.InterpolateLinear 
        );

        const clip = new THREE.AnimationClip('swimPath', -1, [positionTrack, rotationTrack]);
        this.action = this.mixer.clipAction(clip);
        this.action.setLoop(THREE.LoopRepeat);
        this.action.setEffectiveTimeScale(1.0); 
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

MyShark.prototype.isGroup = true;

export { MyShark };