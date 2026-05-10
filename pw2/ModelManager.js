import * as THREE from 'three';
import { GLTFLoader } from 'https://unpkg.com/three@0.158.0/examples/jsm/loaders/GLTFLoader.js';

/**
 * Singleton Model Manager for loading and caching GLB models
 */
class ModelManager {
    constructor() {
        if (ModelManager.instance) {
            return ModelManager.instance;
        }
        
        this.loader = new GLTFLoader();
        this.models = new Map(); 
        this.basePath = './';
        this.loadingPromises = new Map(); // Prevent duplicate loading
        
        ModelManager.instance = this;
    }

    async loadModel(key, url, lodLevel = 0) {
        const fullKey = `${key}_${lodLevel}`;
        
        // Return existing model if already loaded
        if (this.models.has(fullKey)) {
            return this.models.get(fullKey).clone();
        }
        
        // Return existing promise if currently loading
        if (this.loadingPromises.has(fullKey)) {
            const gltf = await this.loadingPromises.get(fullKey);
            return gltf.scene.clone();
        }
        
        // Create new loading promise
        const loadingPromise = new Promise((resolve, reject) => {
            this.loader.load(
                this.basePath + url,
                (gltf) => {
                    console.log(`Model loaded: ${key} (LOD ${lodLevel})`);
                    resolve(gltf);
                },
                (progress) => {
                    console.log(`Loading ${key}: ${(progress.loaded / progress.total * 100).toFixed(1)}%`);
                },
                (error) => {
                    console.error(`Failed to load model ${key}:`, error);
                    reject(error);
                }
            );
        });
        
        this.loadingPromises.set(fullKey, loadingPromise);
        
        try {
            const gltf = await loadingPromise;
            this.models.set(fullKey, gltf);
            this.loadingPromises.delete(fullKey);
            return gltf.scene.clone();
        } catch (error) {
            this.loadingPromises.delete(fullKey);
            throw error;
        }
    }

    getModel(key, lodLevel = 0) {
        const fullKey = `${key}_${lodLevel}`;
        const gltf = this.models.get(fullKey);
        return gltf ? gltf.scene.clone() : null;
    }

    // Utility method for setting up basic model properties
    setupBasicModel(model, options = {}) {
        const {
            castShadow = true,
            receiveShadow = true,
            targetSize = null,
            centerModel = true
        } = options;

        model.traverse((child) => {
            if (child.isMesh) {
                child.castShadow = castShadow;
                child.receiveShadow = receiveShadow;
                
                // Handle material properties
                if (child.material) {
                    // Remove unsupported properties for MeshPhongMaterial
                    if (child.material.type === 'MeshStandardMaterial' || 
                        child.material.type === 'MeshPhysicalMaterial') {
                        // Convert to MeshPhongMaterial if needed
                        const phongMaterial = new THREE.MeshPhongMaterial({
                            color: child.material.color,
                            map: child.material.map,
                            transparent: child.material.transparent,
                            opacity: child.material.opacity
                        });
                        child.material = phongMaterial;
                    }
                }
            }
        });

        // Scale and center the model if requested
        if (targetSize || centerModel) {
            const box = new THREE.Box3().setFromObject(model);
            
            if (targetSize) {
                const size = box.getSize(new THREE.Vector3());
                if (size.length() > 0) {
                    const scaleX = targetSize.x / size.x;
                    const scaleY = targetSize.y / size.y;
                    const scaleZ = targetSize.z / size.z;
                    
                    const averageScale = (scaleX + scaleY + scaleZ) / 3;
                    model.scale.set(averageScale, averageScale, averageScale);
                    
                    // Recalculate box after scaling
                    box.setFromObject(model);
                }
            }
            
            if (centerModel) {
                const center = box.getCenter(new THREE.Vector3());
                model.position.sub(center);
            }
        }

        return model;
    }

    // Method to create skeletal animations for loaded models
    createSkeletalAnimation(model, skeleton, options = {}) {
        const {
            lengthAxis = 'auto', // 'auto', 'x', 'y', 'z'
            flipOrientation = false
        } = options;

        let mainMesh = null;
        model.traverse((child) => {
            if (child.isMesh && !mainMesh) {
                mainMesh = child;
            }
        });

        if (!mainMesh) {
            console.warn('No mesh found for skeletal animation');
            return null;
        }

        const originalGeometry = mainMesh.geometry;
        const skinnedGeometry = originalGeometry.clone();
        
        // Auto-detect or use specified axis
        const axis = this.detectLengthAxis(skinnedGeometry, lengthAxis);
        
        // Create bone weights based on detected axis
        this.assignBoneWeights(skinnedGeometry, skeleton.bones.length, axis, flipOrientation);
        
        // Create skinned mesh
        const skinnedMesh = new THREE.SkinnedMesh(skinnedGeometry, mainMesh.material);
        skinnedMesh.position.copy(mainMesh.position);
        skinnedMesh.rotation.copy(mainMesh.rotation);
        skinnedMesh.scale.copy(mainMesh.scale);
        skinnedMesh.castShadow = true;
        skinnedMesh.receiveShadow = true;
        
        // Bind skeleton
        skinnedMesh.add(skeleton.bones[0]);
        skinnedMesh.bind(skeleton);
        
        // Replace original mesh
        const parent = mainMesh.parent;
        if (parent) {
            parent.remove(mainMesh);
            parent.add(skinnedMesh);
        }
        
        return skinnedMesh;
    }

    detectLengthAxis(geometry, preferredAxis = 'auto') {
        if (preferredAxis !== 'auto') {
            return preferredAxis;
        }

        geometry.computeBoundingBox();
        const bbox = geometry.boundingBox;
        
        const sizeX = Math.abs(bbox.max.x - bbox.min.x);
        const sizeY = Math.abs(bbox.max.y - bbox.min.y);
        const sizeZ = Math.abs(bbox.max.z - bbox.min.z);
        
        if (sizeX > sizeY && sizeX > sizeZ) return 'x';
        if (sizeY > sizeX && sizeY > sizeZ) return 'y';
        return 'z';
    }

    assignBoneWeights(geometry, boneCount, axis, flipOrientation) {
        const positions = geometry.attributes.position;
        const vertexCount = positions.count;
        
        const skinIndices = new Uint16Array(vertexCount * 4);
        const skinWeights = new Float32Array(vertexCount * 4);
        
        // Get axis bounds
        const bbox = geometry.boundingBox;
        let minValue, maxValue, getAxisValue;
        
        switch (axis) {
            case 'x':
                minValue = bbox.min.x;
                maxValue = bbox.max.x;
                getAxisValue = (i) => positions.getX(i);
                break;
            case 'y':
                minValue = bbox.min.y;
                maxValue = bbox.max.y;
                getAxisValue = (i) => positions.getY(i);
                break;
            default:
                minValue = bbox.min.z;
                maxValue = bbox.max.z;
                getAxisValue = (i) => positions.getZ(i);
        }
        
        const axisSize = maxValue - minValue;
        
        for (let i = 0; i < vertexCount; i++) {
            const axisValue = getAxisValue(i);
            let normalizedPos = (axisValue - minValue) / axisSize;
            
            if (flipOrientation) {
                normalizedPos = 1.0 - normalizedPos;
            }
            
            // Clear weights
            for (let j = 0; j < 4; j++) {
                skinIndices[i * 4 + j] = 0;
                skinWeights[i * 4 + j] = 0;
            }
            
            // Distribute weights across bones based on position
            const segmentSize = 1.0 / (boneCount - 1);
            const segment = Math.floor(normalizedPos / segmentSize);
            const localPos = (normalizedPos % segmentSize) / segmentSize;
            
            if (segment >= boneCount - 1) {
                // Last bone
                skinIndices[i * 4] = boneCount - 1;
                skinWeights[i * 4] = 1.0;
            } else {
                // Blend between two bones
                skinIndices[i * 4] = segment;
                skinWeights[i * 4] = 1.0 - localPos;
                skinIndices[i * 4 + 1] = segment + 1;
                skinWeights[i * 4 + 1] = localPos;
            }
        }
        
        geometry.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(skinIndices, 4));
        geometry.setAttribute('skinWeight', new THREE.Float32BufferAttribute(skinWeights, 4));
    }

    // Clear cache
    clearCache() {
        this.models.clear();
        this.loadingPromises.clear();
    }

    // Get cache info
    getCacheInfo() {
        return {
            loadedModels: Array.from(this.models.keys()),
            loadingModels: Array.from(this.loadingPromises.keys())
        };
    }
}

// Create singleton instance
const modelManager = new ModelManager();

export { ModelManager, modelManager };