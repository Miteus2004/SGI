import * as THREE from 'three';
import { Boid } from './Boid.js';
import { MyFish } from './MyFish.js';
import { querySceneObjectBVH, buildSceneObjectBVH } from './BVHManager.js';

class School extends THREE.Object3D {
    constructor(app, options = {}) {
        super();
        this.app = app;
        this.count = options.count || 60;
        this.boids = [];
        this.fishInstances = [];
        this.dangerousEntities = [];

        this.boxCenter = options.boxCenter || new THREE.Vector3(0, -0.5, 0);
        this.boxSize = options.boxSize || new THREE.Vector3(6, 2, 6);

        const fishColors = [
            0xff6b6b, 
            0x4ecdc4, 
            0x45b7d1, 
            0x96ceb4, 
            0xfeca57, 
            0x5f27cd, 
            0xff0000
        ];

        for (let i = 0; i < this.count; i++) {
            const pos = new THREE.Vector3(
                this.boxCenter.x + (Math.random() * 2 - 1) * this.boxSize.x,
                this.boxCenter.y + (Math.random() * 2 - 1) * this.boxSize.y,
                this.boxCenter.z + (Math.random() * 2 - 1) * this.boxSize.z
            );
            const vel = new THREE.Vector3((Math.random() - 0.5), (Math.random() - 0.2) * 0.3, (Math.random() - 0.5));
            
            const randomColor = fishColors[Math.floor(Math.random() * fishColors.length)];
            
            const fish = new MyFish(pos.x, pos.y, pos.z, 1, 0.3, 0.6, randomColor);
            fish.scale.set(0.5, 0.5, 0.5); 
            this.add(fish);
            this.fishInstances.push(fish);
            
            const b = new Boid(pos, vel);
            b.maxSpeed = options.maxSpeed || 1.5;
            b.maxForce = options.maxForce || 1.0;
            b.perceptionRadius = options.perceptionRadius || 1.4;
            b.separationRadius = options.separationRadius || 0.5;
            this.boids.push(b);
        }

        this.neighborSearch = 'brute';
        this.bvhRoot = null;
        this.bvhLeafSize = options.bvhLeafSize || 8;
        this.rebuildEveryNFrames = options.rebuildEveryNFrames || 4;
        this._frameCounter = 0;

        this.stats = {
            neighborMethod: this.neighborSearch,
            neighborTimeMs: 0,
            rebuildTimeMs: 0
        };
    }

    buildPointBVH() {
        const positions = this.boids.map(b => b.position.clone());
        const indices = positions.map((_, i) => i);

        const buildNode = (inds) => {
            const node = { indices: null, left: null, right: null, min: new THREE.Vector3(+Infinity, +Infinity, +Infinity), max: new THREE.Vector3(-Infinity, -Infinity, -Infinity) };
            if (inds.length === 0) return null;
            for (const i of inds) {
                node.min.min(positions[i]);
                node.max.max(positions[i]);
            }
            if (inds.length <= this.bvhLeafSize) {
                node.indices = inds.slice();
                return node;
            }
            const ext = new THREE.Vector3().subVectors(node.max, node.min);
            let axis = 0;
            if (ext.y > ext.x && ext.y >= ext.z) axis = 1;
            else if (ext.z > ext.x && ext.z > ext.y) axis = 2;

            inds.sort((a, b) => positions[a].getComponent(axis) - positions[b].getComponent(axis));
            const mid = Math.floor(inds.length / 2);
            const leftInds = inds.slice(0, mid);
            const rightInds = inds.slice(mid);
            node.left = buildNode(leftInds);
            node.right = buildNode(rightInds);
            return node;
        };

        this.bvhRoot = buildNode(indices);
    }

    queryBVHNeighbors(boid, radius) {
        const result = [];
        if (!this.bvhRoot) return result;
        const r2 = radius * radius;
        const stack = [this.bvhRoot];
        while (stack.length) {
            const node = stack.pop();
            if (!node) continue;
            const dx = Math.max(0, node.min.x - boid.position.x, boid.position.x - node.max.x);
            const dy = Math.max(0, node.min.y - boid.position.y, boid.position.y - node.max.y);
            const dz = Math.max(0, node.min.z - boid.position.z, boid.position.z - node.max.z);
            const dist2 = dx*dx + dy*dy + dz*dz;
            if (dist2 > r2) continue; // no overlap
            if (node.indices) {
                for (const idx of node.indices) {
                    const other = this.boids[idx];
                    if (other === boid) continue;
                    if (boid.position.distanceToSquared(other.position) < r2) result.push(other);
                }
            } else {
                if (node.left) stack.push(node.left);
                if (node.right) stack.push(node.right);
            }
        }
        return result;
    }

    rebuildBVHNow() {
        const t0 = performance.now();
        this.buildPointBVH();
        const t1 = performance.now();
        this.stats.rebuildTimeMs = parseFloat(Math.max(0, t1 - t0).toFixed(3));
        return this.stats.rebuildTimeMs;
    }

    clearBVH() {
        this.bvhRoot = null;
        this.stats.rebuildTimeMs = 0;
    }

    addDangerousEntity(entity) {
        this.dangerousEntities.push(entity);
    }

    removeDangerousEntity(entity) {
        const index = this.dangerousEntities.indexOf(entity);
        if (index > -1) {
            this.dangerousEntities.splice(index, 1);
        }
    }

    updateSeparation(val) {
        this.boids.forEach(b => b.separationWeight = val);
    }

    updateAlignment(val) {
        this.boids.forEach(b => b.alignmentWeight = val);
    }

    updateCohesion(val) {
        this.boids.forEach(b => b.cohesionWeight = val);
    }
    
    updateSpeed(val) {
         this.boids.forEach(b => b.maxSpeed = val);
    }

    update(dt) {
        const boids = this.boids;
        const count = boids.length;

        if (this.neighborSearch === 'bvh') {
            this._frameCounter = (this._frameCounter + 1) | 0;
            if (this._frameCounter % Math.max(1, this.rebuildEveryNFrames) === 0) {
                const t0 = performance.now();
                this.buildPointBVH();
                try {
                    if (typeof buildSceneObjectBVH === 'function') {
                        buildSceneObjectBVH(this.parent || this.app.scene, { items: this.fishInstances, leafSize: this.bvhLeafSize });
                    }
                } catch (e) {
                }
                const t1 = performance.now();
                this.stats.rebuildTimeMs = Math.max(0, t1 - t0);
            }
        }

        const neighborLists = new Array(count);
        const tNeighbors0 = performance.now();
        if (this.neighborSearch === 'bvh') {
            for (let i = 0; i < count; i++) {
                const b = boids[i];
                neighborLists[i] = this.queryBVHNeighbors(b, b.perceptionRadius);
            }
        } else {
            for (let i = 0; i < count; i++) {
                const b = boids[i];
                const localNeighbors = [];
                for (let j = 0; j < count; j++) {
                    if (i === j) continue;
                    const other = boids[j];
                    const dx = b.position.x - other.position.x;
                    const dy = b.position.y - other.position.y;
                    const dz = b.position.z - other.position.z;
                    const d2 = dx*dx + dy*dy + dz*dz;
                    const r = b.perceptionRadius;
                    if (d2 < r*r) localNeighbors.push(other);
                }
                neighborLists[i] = localNeighbors;
            }
        }
        const tNeighbors1 = performance.now();
        this.stats.neighborTimeMs = Math.max(0, tNeighbors1 - tNeighbors0);

        for (let i = 0; i < count; i++) {
            const b = boids[i];
            const neighborsList = neighborLists[i] || [];

            let sceneNearby = [];
            try {
                if (typeof querySceneObjectBVH === 'function') {
                    sceneNearby = querySceneObjectBVH(b.position, b.avoidanceRadius || b.perceptionRadius);
                    sceneNearby = sceneNearby.filter(o => this.fishInstances.indexOf(o) === -1);
                }
            } catch (e) {
                sceneNearby = [];
            }

            const mergedDanger = this.dangerousEntities.slice();
            for (const o of sceneNearby) {
                if (mergedDanger.indexOf(o) === -1) mergedDanger.push(o);
            }

            b.applyBehaviors(neighborsList, mergedDanger);
            b.keepWithin(this.boxCenter, this.boxSize);
        }

        this.stats.neighborMethod = this.neighborSearch;

        for (let i = 0; i < boids.length; i++) {
            const b = boids[i];
            b.update(dt);            
            const fish = this.fishInstances[i];
            fish.position.copy(b.position);
            
            if (b.velocity.lengthSq() > 1e-6) {
                const forward = b.velocity.clone().normalize();
                fish.lookAt(fish.position.clone().add(forward));
            }

            if (fish.update) {
                fish.update(dt);
            }
        }
    }
}

export { School };
