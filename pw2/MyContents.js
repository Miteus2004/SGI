import * as THREE from 'three';
import { MyTerrain } from './MyTerrain.js';
import { MyRock } from './MyRock.js';
import { MyCoral } from './MyCoral.js';
import { MyGeyser } from './MyGeyser.js';
import { MyFish } from './MyFish.js';
import { MyBubble } from './MyBubble.js';
import { MySeaweed } from './MySeaweed.js';
import { MySubmarine } from './MySubmarine.js';
import { MyFish2 } from './MyFish2.js';
import { MyShark } from './MyShark.js';
import { School } from './School.js';
import { MySnow } from './MySnow.js';
import { buildBVHForScene, addBVHVisualizers, buildSceneObjectBVH } from './BVHManager.js';
import { MyVideoCylinder } from './MyVideoCylinder.js';

class MyContents {
    constructor(app) {

        this.app = app
        this.wireframe = false
        this.lodObjects = [];
        this.geyserLODEnabled = true;
        this.enableBVH = false;
        this.debugBVH = false;
        this.animatedObjects = [];
        this.animationClock = new THREE.Clock();

        this.shield = {
            enabled: false,
            mesh: null,
            time: 0,
            intensity: 0.9
        };
    
    }

    buildSceneContents() {
        // Groups and primary containers
        this.seafloorGroup = new THREE.Group();
        this.fishGroup = new THREE.Group();
        this.coralGroup = new THREE.Group();
        this.rockGroup = new THREE.Group();
        this.seaweedGroup = new THREE.Group();

        // Video cylinder
        this.cylinder = new MyVideoCylinder(
            this.app,
            'textures/underwater_video2_fixed.mp4',
            60,      // radius 
            80,      // height 
            12        // number of repeats around circle
        );
        this.cylinder.position.set(0, 40, 0);

        // Terrain and procedural placement
        this.terrain = new MyTerrain(this.app);
        this.terrain.position.set(0, -0.8, 0);
        this.seafloorGroup.add(this.terrain);
        this.populateAquariumTerrain();

        // Rocks (organized into clusters for readability)
        this.rockCluster1 = new THREE.Group();
        this.rock1 = new MyRock(this.app, -3.5, 0, 4.2, 0.9,0.9,0.9); 
        this.rockCluster1.add(this.rock1);
        this.rock2 = new MyRock(this.app, -1.1, 2, 4.04, 0.7, 0.7, 0.7);
        this.rockCluster1.add(this.rock2);
        this.rock3 = new MyRock(this.app, -1, 0, 4, 1.2, 0.8, 1.2);
        this.rockCluster1.add(this.rock3);
        this.rockCluster1.position.set(14, 0, 8);
        this.rockGroup.add(this.rockCluster1);

        this.rockCluster2 = new THREE.Group();
        this.rock4 = new MyRock(this.app, -2, 0, 1.5, 1.1, 0.8, 1.0);
        this.rockCluster2.add(this.rock4);
        this.rock5 = new MyRock(this.app, -0.8, 0.5, 1.2, 0.6, 0.9, 0.6);
        this.rockCluster2.add(this.rock5);
        this.rock6 = new MyRock(this.app, -1.5, 0, 0.8, 0.8, 0.7, 0.8);
        this.rockCluster2.add(this.rock6);
        this.rockCluster2.position.set(-8, 0, -6);
        this.rockGroup.add(this.rockCluster2);

        this.rockCluster3 = new THREE.Group();
        this.rock7 = new MyRock(this.app, 0, 0, 0, 1.3, 1.0, 1.3);
        this.rockCluster3.add(this.rock7);
        this.rock8 = new MyRock(this.app, 2, 1, 0.5, 0.7, 0.8, 0.7);
        this.rockCluster3.add(this.rock8);
        this.rock9 = new MyRock(this.app, 1.2, 0, 1.8, 0.9, 0.6, 0.9);
        this.rockCluster3.add(this.rock9);
        this.rockCluster3.position.set(4, 0, -12);
        this.rockGroup.add(this.rockCluster3);

        this.rockCluster4 = new THREE.Group();
        this.rock10 = new MyRock(this.app, 0, 0, 0, 1.3, 1.5, 2);
        this.rockCluster4.add(this.rock10);
        this.rock11 = new MyRock(this.app, -0.3, 0, 2, 2, 0.4, 3);
        this.rockCluster4.add(this.rock11);
        this.rock12 = new MyRock(this.app, 1.3, 0.3, 3, 0.9, 1, 1.2);
        this.rockCluster4.add(this.rock12);
        this.rockCluster4.position.set(17, 0, -8);
        this.rockGroup.add(this.rockCluster4);

        // Individual rocks
        this.singleRock1 = new MyRock(this.app, -18, 0, 3, 1.4, 1.1, 1.4);
        this.rockGroup.add(this.singleRock1);
        this.singleRock2 = new MyRock(this.app, 4, 0, -9, 0.8, 0.6, 0.8);
        this.rockGroup.add(this.singleRock2);
        this.singleRock3 = new MyRock(this.app, 2, 0, 13, 1.1, 0.9, 1.1);
        this.rockGroup.add(this.singleRock3);
        this.singleRock4 = new MyRock(this.app, -11, 0, 11, 0.7, 1.2, 0.7);
        this.rockGroup.add(this.singleRock4);
        this.singleRock5 = new MyRock(this.app, 0, 0, -7.5, 1.2, 0.8, 1.2);
        this.rockGroup.add(this.singleRock5);

        // Geysers
        this.geyser1 = new MyGeyser(this.app, -10, 0, 23, 3.0, 0.8, 0.55, {size: 2.0, color : "rgba(173, 244, 255, 1)", count: 100});
        this.rockGroup.add(this.geyser1);
        this.lodObjects.push(this.geyser1);
        this.animatedObjects.push(this.geyser1);

        this.geyser2 = new MyGeyser(this.app, -18, 3.3, 3, 3.0, 0.8, 0.55, {size: 2.0, color : "rgba(173, 244, 255, 1)", count: 160 });
        this.rockGroup.add(this.geyser2);
        this.lodObjects.push(this.geyser2);
        this.animatedObjects.push(this.geyser2);

        this.geyser3 = new MyGeyser(this.app, -24.3, 0, 8, 6, 1.3, 0.6, {size: 3.0, color : "rgba(173, 244, 255, 1)", count: 110 });
        this.rockGroup.add(this.geyser3);
        this.lodObjects.push(this.geyser3);
        this.animatedObjects.push(this.geyser3);

        // Seaweed 
        const seaweedDefs = [
            {x:0,z:-1,scale:[1,1,1]},
            {x:2,z:2,scale:[0.8,1.2,0.8]},
            {x:4,z:-3,scale:[1.3,0.9,1.3]},
            {x:-5,z:-2,scale:[1.1,1.0,1.1]},
            {x:6,z:-5,scale:[0.9,1.3,0.9]},
            {x:-3,z:4,scale:[1.2,0.8,1.2]},
            {x:8,z:-8,scale:[0.7,1.4,0.7]},
            {x:-7,z:-6,scale:[1.0,1.1,1.0]},
            {x:3,z:6,scale:[0.8,1.2,0.8]},
            {x:12,z:4,scale:[0.9,1.0,0.9]},
            {x:-10,z:2,scale:[1.1,1.2,1.1]},
            {x:9,z:-12,scale:[0.8,1.3,0.8]},
            {x:-14,z:-3,scale:[1.0,1.0,1.0]},
            {x:5,z:10,scale:[0.7,1.1,0.7]},
            {x:-2,z:12,scale:[1.2,0.9,1.2]},
            {x:14,z:-6,scale:[0.85,1.25,0.85]},
            {x:-9,z:-10,scale:[0.95,1.05,0.95]},
            {x:0,z:14,scale:[1.3,0.9,1.3]},
            {x:7,z:14,scale:[0.9,1.15,0.9]}
        ];
        seaweedDefs.forEach((d, i) => {
            const s = new MySeaweed(this.app, d.x, 0, d.z);
            if (d.scale) s.scale.set(...d.scale);
            this.seaweedGroup.add(s);
            this.animatedObjects.push(s);
            this[`seaweed${i+1}`] = s;
        });

        // Corals
        const coralDefs = [
            {x:2,z:-1,scale:1},
            {x:-2,z:1,scale:0.8},
            {x:1,z:-3,scale:1.2},
            {x:-6,z:-4,scale:0.9},
            {x:8,z:-7,scale:1.1},
            {x:-4,z:5,scale:0.7},
            {x:12,z:-2,scale:1.3},
            {x:0,z:-10,scale:1.0}
        ];
        coralDefs.forEach((c, i) => {
            const coro = new MyCoral(this.app, c.x, 0, c.z, c.scale, c.scale, c.scale);
            if (c.scale !== 1) coro.scale.set(c.scale, c.scale, c.scale);
            this.coralGroup.add(coro);
            this.lodObjects.push(coro);
            this.animatedObjects.push(coro);
            this[`coral${i+1}`] = coro;
        });

        // Fishes and school
        this.fish1 = new MyFish(3, 5.4, 0, 2, 0.5, 1, "rgba(247, 202, 4, 1)", true);
        this.fishGroup.add(this.fish1);
        this.animatedObjects.push(this.fish1);
        this.lodObjects.push(this.fish1);

        this.fish2 = new MyFish(-1, 8, -3, 2, 0.5, 1, null, true);
        this.fish2.scale.set(0.7, 0.7, 0.7);
        this.fishGroup.add(this.fish2);
        this.animatedObjects.push(this.fish2);
        this.lodObjects.push(this.fish2);

        this.fish3 = new MyFish(-4, 13, 2, 2, 0.5, 1, null, true);
        this.fish3.rotation.y = Math.PI / 4;
        this.fishGroup.add(this.fish3);
        this.animatedObjects.push(this.fish3);
        this.lodObjects.push(this.fish3);

        this.fish4 = new MyFish2(0, 7.4, -4, 3.0, 0.8, 1.6, true);
        this.fishGroup.add(this.fish4);
        this.animatedObjects.push(this.fish4);
        this.lodObjects.push(this.fish4);

        this.fish5 = new MyFish2(12, 13, 8, 3.0, 0.8, 1.6, true);
        this.fishGroup.add(this.fish5);
        this.animatedObjects.push(this.fish5);
        this.lodObjects.push(this.fish5);

        this.shark = new MyShark(-6, 5, 6, 6.0, 1.5, 3.0, true);
        this.shark.scale.set(1.2, 1.2, 1.2);
        this.fishGroup.add(this.shark);
        this.animatedObjects.push(this.shark);
        this.lodObjects.push(this.shark);

        const extraFishDefs = [
            { x: 10, y: 6, z: -4, scale: 0.9, color: null },
            { x: -12, y: 9, z: 5, scale: 1.0, color: "rgba(247, 202, 4, 1)" },
            { x: 6, y: 12, z: 8, scale: 0.8, color: null },
            { x: -4, y: 3, z: -10, scale: 1.1, color: "rgba(247, 202, 4, 1)" },
            { x: 2, y: 10, z: -14, scale: 0.85, color: null },
            { x: 14, y: 4, z: 10, scale: 1.05, color: "rgba(247, 202, 4, 1)" }
        ];
        this.extraFish = [];
        extraFishDefs.forEach((fdef, i) => {
            const fish = new MyFish(fdef.x, fdef.y, fdef.z, 2, 0.5, 1, fdef.color, true);
            if (typeof fdef.scale === 'number') fish.scale.set(fdef.scale, fdef.scale, fdef.scale);
            this.fishGroup.add(fish);
            this.animatedObjects.push(fish);
            this.lodObjects.push(fish);
            this.extraFish.push(fish);
            this[`extraFish${i+1}`] = fish;
        });

        this.school = new School(this.app, { count: 150, boxCenter: new THREE.Vector3(0, 20, 0), boxSize: new THREE.Vector3(20, 15, 20) });
        this.school.position.set(0, 0, 0);
        this.fishGroup.add(this.school);
        this.animatedObjects.push(this.school);

        // Submarine
        this.submarine = new MySubmarine(this.app, 0, 8, 0);
        this.animatedObjects.push(this.submarine);
        this.app.cameras['SwimView'] = this.submarine.camera;
        this.createSubmarineShieldProxy();

        const sceneObjects = [
            this.cylinder,
            this.seafloorGroup,
            this.rockGroup,
            this.coralGroup,
            this.fishGroup,
            this.seaweedGroup,
            this.submarine
        ];
        this.app.scene.add(...sceneObjects);
        this.objects = sceneObjects;

        this.snow = new MySnow();
        this.app.scene.add(this.snow);
        this.animatedObjects.push(this.snow);

        if (this.school) {
            if (this.submarine) this.school.addDangerousEntity(this.submarine);
            if (this.fish4) this.school.addDangerousEntity(this.fish4);
            if (this.fish5) this.school.addDangerousEntity(this.fish5);
        }
    }
    async init() {

        const ambientLight = new THREE.AmbientLight(0x004466, 0.4);
        this.directionalLight = new THREE.DirectionalLight(0x7ee1f3, 0.8);
        this.directionalLight.position.set(25, 60, 25);
        this.directionalLight.target.position.set(0, 0, 0);
        this.directionalLight.castShadow = true;
        this.directionalLight.shadow.mapSize.set(2048, 2048);
        this.directionalLight.shadow.bias = -0.00015;
        this.directionalLight.shadow.normalBias = 0.02;
        const cam = this.directionalLight.shadow.camera;
        cam.near = 1;
        cam.far = 120;
        cam.left   = -50;
        cam.right  =  50;
        cam.top    =  50;
        cam.bottom = -50;

        const pointLight1 = new THREE.PointLight("rgba(33, 127, 250, 1)", 1, 20);
        pointLight1.position.set(-5, 8, -5);
        const pointLight2 = new THREE.PointLight(0x66aaff, 0.3, 20);
        pointLight2.position.set(5, 8, 5);

        // Add lights and directional target
        this.app.scene.add(ambientLight, this.directionalLight, this.directionalLight.target, pointLight1, pointLight2);
        // Build scene contents 
        this.buildSceneContents();
                // - this.enableBVH: build BVH to accelerate queries/raycasting (no visualizer)
                // - this.debugBVH: build BVH and add visualizers (debugging only)
                if (this.enableBVH || this.debugBVH) {
                        await buildBVHForScene(this.app.scene, { lazyGeneration: false, verbose: !!this.debugBVH });
                }

                // Build a scene-object BVH over entities of interest (submarine, large fish, and boid visuals)
                try {
                    const items = [];
                    if (this.submarine) items.push(this.submarine);
                    // include larger/keyframe animated fish
                    if (this.fish1) items.push(this.fish1);
                    if (this.fish2) items.push(this.fish2);
                    if (this.fish3) items.push(this.fish3);
                    if (this.fish4) items.push(this.fish4);
                    if (this.fish5) items.push(this.fish5);
                    // include each boid visual (MyFish instances created by School)
                    if (this.school && Array.isArray(this.school.fishInstances)) {
                        for (const f of this.school.fishInstances) items.push(f);
                    }
                    if (items.length > 0) {
                        await buildSceneObjectBVH(this.app.scene, { items, leafSize: 8, verbose: !!this.debugBVH });
                    }
                } catch (e) {
                    console.warn('Failed to build scene-object BVH from MyContents:', e);
                }

                if (this.debugBVH) {
                        this.bvhVisualizers = await addBVHVisualizers(this.app.scene, { color: 0xff0000 });
                }

    }

    createSubmarineShieldProxy() {
        if (!this.submarine) return;
    
        // Remove old shield if re-creating
        if (this.shield?.mesh) {
            this.submarine.remove(this.shield.mesh);
            this.shield.mesh.geometry?.dispose?.();
            this.shield.mesh.material?.dispose?.();
            this.shield.mesh = null;
        }
    
        const geo = new THREE.SphereGeometry(1, 48, 32);
    
        const mat = new THREE.ShaderMaterial({
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
            uniforms: {
                uTime: { value: 0 },
                uColor: { value: new THREE.Color(0x4bdcff) },
                uIntensity: { value: this.shield.intensity }
            },
            vertexShader: /* glsl */`
                varying vec3 vNormalW;
                varying vec3 vPosW;
                void main() {
                    vNormalW = normalize(mat3(modelMatrix) * normal);
                    vec4 wp = modelMatrix * vec4(position, 1.0);
                    vPosW = wp.xyz;
                    gl_Position = projectionMatrix * viewMatrix * wp;
                }
            `,
            fragmentShader: /* glsl */`
                varying vec3 vNormalW;
                varying vec3 vPosW;
                uniform float uTime;
                uniform vec3 uColor;
                uniform float uIntensity;
    
                float hash(vec2 p) {
                    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
                }
    
                void main() {
                    float fres = pow(1.0 - abs(vNormalW.z), 3.0);
    
                    float band = 0.5 + 0.5 * sin((vPosW.y * 4.0) + uTime * 3.0);
                    band = smoothstep(0.55, 0.9, band);
    
                    float n = hash(gl_FragCoord.xy * 0.05 + uTime);
    
                    float alpha = (0.10 + 0.55 * fres + 0.25 * band + 0.10 * n) * uIntensity;
    
                    gl_FragColor = vec4(uColor, alpha);
                }
            `
        });
    
        const mesh = new THREE.Mesh(geo, mat);
        mesh.visible = false;
        mesh.frustumCulled = false;
    
        // Parent to MySubmarine (so it follows movement/rotation)
        this.submarine.add(mesh);
    
        const visual = this.submarine.submarine ?? this.submarine;
    
        visual.updateWorldMatrix(true, true);
        const box = new THREE.Box3().setFromObject(visual);
        const size = new THREE.Vector3();
        const centerW = new THREE.Vector3();
        box.getSize(size);
        box.getCenter(centerW);
    
        const centerLocal = this.submarine.worldToLocal(centerW.clone());
        mesh.position.copy(centerLocal);
        const pad = 1.35;
        mesh.scale.set(size.x * 0.5 * pad, size.y * 0.5 * pad, size.z * 0.5 * pad);
    
        this.shield.mesh = mesh;
    }

    populateAquariumTerrain() {
        const center = new THREE.Vector3(0, 40, 0);
        const radius = 60;
    
        const floorY = 0.0;
        const wallMargin = 6;
        const spawnR = radius - wallMargin;
    
        const randomPointXZ = () => {
            const a = Math.random() * Math.PI * 2;
            const r = Math.sqrt(Math.random()) * spawnR;
            return { x: center.x + Math.cos(a) * r, z: center.z + Math.sin(a) * r };
        };
    
        const estimateRockRadius = (sx, sz) => 0.55 * Math.max(sx, sz);
        const placed = []; 
        const seedDefaultR = 1.0; 
    
        if (this.rockGroup) {
            this.rockGroup.updateMatrixWorld(true);
    
            this.rockGroup.traverse(obj => {
               if (obj === this.rockGroup) return;
                
               const hasMeshChild = obj.children && obj.children.some(c => c.isMesh);
                const isLeafish = obj.children.length === 0 || hasMeshChild;
    
                if (!isLeafish) return;
    
                const p = new THREE.Vector3();
                obj.getWorldPosition(p);
    
                // approximate footprint from world scale
                const s = new THREE.Vector3();
                obj.getWorldScale(s);
                const rr = estimateRockRadius(s.x || seedDefaultR, s.z || seedDefaultR);
    
                placed.push({ x: p.x, z: p.z, r: rr });
            });
        }
    
        const rockCount = 40;
        const extraGap = 0.35;
        const maxTriesPerRock = 500;
    
        for (let i = 0; i < rockCount; i++) {
            let placedRock = false;
    
            const sx = THREE.MathUtils.lerp(0.5, 1.8, Math.random());
            const sy = THREE.MathUtils.lerp(0.4, 1.4, Math.random());
            const sz = THREE.MathUtils.lerp(0.5, 1.8, Math.random());
            const rr = estimateRockRadius(sx, sz);
    
            for (let t = 0; t < maxTriesPerRock; t++) {
                const p = randomPointXZ();
    
                const dx = p.x - center.x;
                const dz = p.z - center.z;
                if (Math.hypot(dx, dz) > (spawnR - rr)) continue;
    
                let ok = true;
                for (let j = 0; j < placed.length; j++) {
                    const q = placed[j];
                    const d = Math.hypot(p.x - q.x, p.z - q.z);
                    if (d < (rr + q.r + extraGap)) {
                        ok = false;
                        break;
                    }
                }
                if (!ok) continue;
    
                const rock = new MyRock(this.app, p.x, floorY, p.z, sx, sy, sz);
                rock.rotation.y = Math.random() * Math.PI * 2;
                this.rockGroup.add(rock);
    
                placed.push({ x: p.x, z: p.z, r: rr });
                placedRock = true;
                break;
            }
        }
    
        const coralCount = 55;
        for (let i = 0; i < coralCount; i++) {
            if (typeof MyCoral === 'undefined') break;
            const p = randomPointXZ();
            const s = THREE.MathUtils.lerp(0.6, 1.6, Math.random());
            const coral = new MyCoral(this.app, p.x, floorY, p.z, s, s, s);
            coral.rotation.y = Math.random() * Math.PI * 2;
            this.coralGroup.add(coral);
            this.lodObjects.push(coral);
            this.animatedObjects.push(coral);
        }
    }
    update() {
        const deltaTime = this.animationClock.getDelta();
        const elapsedTime = this.animationClock.getElapsedTime();

        this.animatedObjects.forEach(obj => {
            if (obj.updateAnimation) {
                obj.updateAnimation(elapsedTime);
            } else if (obj.update) {
                obj.update(deltaTime);
            }
        });

        if (this.shield?.mesh) {
            this.shield.time += deltaTime;
            this.shield.mesh.visible = !!this.shield.enabled;
            this.shield.mesh.material.uniforms.uTime.value = this.shield.time;
            this.shield.mesh.material.uniforms.uIntensity.value = this.shield.intensity;
        }

        if (this.school) {
            this.school.update(deltaTime);
        }
    }   
    updateLOD(cameraPosition) {
        this.lodObjects.forEach(obj => {
            if (!obj || !obj.updateLOD) return;
            if (obj instanceof MyGeyser && !this.geyserLODEnabled) {
                if (typeof obj.capacity === 'number') {
                    obj.activeCount = obj.capacity;
                    if (obj.geometry) obj.geometry.setDrawRange(0, obj.activeCount);
                }
                obj.currentLOD = 'detailed';
                return;
            }
            obj.updateLOD(cameraPosition);
        });
    }

    setWireframe(wireframe) {
        this.wireframe = wireframe;

        const applyWireframe = (object) => {
            if (!object) return;
            if (object.material) {
                if (Array.isArray(object.material)) {
                    object.material.forEach(mat => { mat.wireframe = wireframe; });
                } else {
                    object.material.wireframe = wireframe;
                }
            }
            if (object.children && object.children.length > 0) {
                object.children.forEach(child => applyWireframe(child));
            }
        };

        this.objects.forEach(obj => applyWireframe(obj));
    }
}

export { MyContents };