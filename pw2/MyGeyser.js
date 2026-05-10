import * as THREE from 'three';
import { MyApp } from './MyApp.js';

/**
 * This class contains a 3D geyser representation
 */
class MyGeyser extends THREE.Object3D {

    /**
     * * @param {MyApp} app the application object
     * @param {number} xPosition the position of the geyser along the x axis
     * @param {number} yPosition the position of the geyser along the y axis
     * @param {number} zPosition the position of the geyser along the z axis
     * @param {number} height the height of the geyser
     * @param {number} bottomRadius the scale factor of the geyser along the y axis
     * @param {number} topRadius the scale factor of the geyser along the z axis
     */
    constructor(app, xPosition, yPosition, zPosition, height, bottomRadius, topRadius, options={}) {
        super();
        this.app = app;
        this.type = 'Group';
        this.xPosition = xPosition || 0;
        this.yPosition = yPosition || 0;
        this.zPosition = zPosition || 0;
        this.bottomRadius = bottomRadius || 1;
        this.topRadius = topRadius || 1;
        this.height = height || 1;
        this.options = options;
        this.lodThreshold = 50;
        this.currentLOD = 'detailed';

        const geyser = new THREE.Group();

        // Load geyser textures
        const textureLoader = new THREE.TextureLoader();
        const geyserColorTexture = textureLoader.load('textures/rock.jpg');
        const geyserBumpTexture = textureLoader.load('textures/rock.jpg');

        geyserColorTexture.wrapS = geyserColorTexture.wrapT = THREE.RepeatWrapping;
        geyserBumpTexture.wrapS = geyserBumpTexture.wrapT = THREE.RepeatWrapping;
        geyserColorTexture.repeat.set(2, 2);
        geyserBumpTexture.repeat.set(2, 2);


        // Base geyser
        const geyserbase = new THREE.CylinderGeometry(this.topRadius, this.bottomRadius, this.height, 32, 1, true);
        const geyserbaseMaterial = new THREE.MeshPhongMaterial({ 
            color: 0x987340, 
            specular: 0x444444, 
            shininess: 5, 
            map: geyserColorTexture,
            bumpMap: geyserBumpTexture,
            bumpScale: 0.2, 
            transparent: false, 
            opacity: 1.0 
        });
        
        const geyserbaseMesh = new THREE.Mesh(geyserbase, geyserbaseMaterial);
        geyserbaseMesh.castShadow = true;
        geyserbaseMesh.receiveShadow = true;
        geyser.add(geyserbaseMesh);
        geyser.position.set(this.xPosition, this.yPosition + 1, this.zPosition);
        this.add(geyser);

        // parameters
        this.count = options.count || 300;
        this.spawnRadius = this.topRadius || 0.5;
        this.minSpeed = options.minSpeed || 0.5;
        this.maxSpeed = options.maxSpeed || 4.0;
        this.lifeMax = options.lifeMax || 8.0;

        const positions = new Float32Array(this.count * 3);
        const velocities = new Float32Array(this.count * 3);
        const life = new Float32Array(this.count);
        const drift = new Float32Array(this.count);

        // initialize
        for (let i = 0; i < this.count; i++) {
            const ix = i * 3;
            // spawn around base (local coordinates)
            positions[ix + 0] = this.xPosition + (Math.random() - 0.5) * this.spawnRadius;
            positions[ix + 1] = this.yPosition + this.height * 0.75; 
            positions[ix + 2] = this.zPosition + (Math.random() - 0.5) * this.spawnRadius;

            const speed = this.minSpeed + Math.random() * (this.maxSpeed - this.minSpeed);
            velocities[ix + 0] = (Math.random() - 0.5) * 0.2; 
            velocities[ix + 1] = speed;
            velocities[ix + 2] = (Math.random() - 0.5) * 0.2;

            life[i] = Math.random() * this.lifeMax;
            // per-particle horizontal drift magnitude
            drift[i] = 0.1 + Math.random() * 0.9;
        }

        const geometry = new THREE.BufferGeometry();
        const posAttr = new THREE.Float32BufferAttribute(positions, 3).setUsage(THREE.DynamicDrawUsage);
        const lifeAttr = new THREE.Float32BufferAttribute(life, 1).setUsage(THREE.DynamicDrawUsage);
        geometry.setAttribute('position', posAttr);
        geometry.setAttribute('aLife', lifeAttr);
        this.capacity = this.count; // maximum allocated particles
        this.activeCount = this.count; // currently active (drawn/updated)
        geometry.setDrawRange(0, this.activeCount);
        // simple LOD particle count (reduced)
        this.simpleCount = options.simpleCount || Math.max(20, Math.floor(this.count / 4));

        this._positions = positions;
        this._velocities = velocities;
        this._life = life;
        this._drift = drift;
        this.maxHorizSpeed = options.maxHorizSpeed || 0.6;
        this.geometry = geometry;

        const loader = new THREE.TextureLoader();
        const sprite = loader.load(options.texture || 'textures/bubble.png');

        const fadeDuration = options.fadeDuration !== undefined ? options.fadeDuration : 0.8;

        this.material = new THREE.ShaderMaterial({
            uniforms: {
                uMap: { value: sprite },
                uSize: { value: options.size || 1.0 },
                uColor: { value: new THREE.Color(options.color !== undefined ? options.color : 0x6fbfff) },
                uOpacity: { value: options.opacity !== undefined ? options.opacity : 0.6 },
                uLifeMax: { value: this.lifeMax },
                uFade: { value: fadeDuration }
            },
            vertexShader: /* glsl */`
                attribute float aLife;
                uniform float uSize;
                varying float vLife;
                void main() {
                    vLife = aLife;
                    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
                    gl_Position = projectionMatrix * mvPosition;
                    gl_PointSize = uSize * (300.0 / -mvPosition.z);
                }
            `,
            fragmentShader: /* glsl */`
                uniform sampler2D uMap;
                uniform vec3 uColor;
                uniform float uOpacity;
                uniform float uLifeMax;
                uniform float uFade;
                varying float vLife;
                void main() {
                    vec4 samp = texture2D(uMap, gl_PointCoord);
                    float fadeStart = uLifeMax - uFade;
                    float lifeFactor = 1.0;
                    if (vLife >= uLifeMax) lifeFactor = 0.0;
                    else if (vLife > fadeStart) lifeFactor = 1.0 - ((vLife - fadeStart) / uFade);
                    float alpha = samp.a * lifeFactor * uOpacity;
                    if (alpha <= 0.001) discard;
                    vec3 rgb = samp.rgb * uColor;
                    gl_FragColor = vec4(rgb, alpha);
                }
            `,
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending
        });

        this.points = new THREE.Points(geometry, this.material);
        this.add(this.points);
    }

    // deltaTime in seconds
    update(deltaTime) {
        if (!this.geometry) return;
        const posAttr = this.geometry.attributes.position;
        const arr = posAttr.array;

        for (let i = 0; i < this.activeCount; i++) {
            const ix = i * 3;
            // advance life
            this._life[i] += deltaTime;

            // update position by velocity
            arr[ix + 0] += this._velocities[ix + 0] * deltaTime;
            arr[ix + 1] += this._velocities[ix + 1] * deltaTime;
            arr[ix + 2] += this._velocities[ix + 2] * deltaTime;

            // apply some horizontal drift
            const d = this._drift[i] || 0.2;
            this._velocities[ix + 0] += (Math.random() - 0.5) * d * deltaTime;
            this._velocities[ix + 2] += (Math.random() - 0.5) * d * deltaTime;
            const mx = this.maxHorizSpeed || 0.6;
            if (this._velocities[ix + 0] > mx) this._velocities[ix + 0] = mx;
            if (this._velocities[ix + 0] < -mx) this._velocities[ix + 0] = -mx;
            if (this._velocities[ix + 2] > mx) this._velocities[ix + 2] = mx;
            if (this._velocities[ix + 2] < -mx) this._velocities[ix + 2] = -mx;

            // respawn when life exceeded
            if (this._life[i] >= this.lifeMax) {
                // reset life
                this._life[i] = 0;
                // spawn near base
                arr[ix + 0] = this.xPosition + (Math.random() - 0.5) * this.spawnRadius;
                arr[ix + 1] = this.yPosition + this.height * 0.75; // start above the geyser
                arr[ix + 2] = this.zPosition + (Math.random() - 0.5) * this.spawnRadius;
                // reset
                const speed = this.minSpeed + Math.random() * (this.maxSpeed - this.minSpeed);
                const driftMag = this._drift[i] || 0.2;
                this._velocities[ix + 0] = (Math.random() - 0.5) * driftMag;
                this._velocities[ix + 1] = speed;
                this._velocities[ix + 2] = (Math.random() - 0.5) * driftMag;
            }

            // write life into attribute for shader fading
            if (this.geometry.attributes.aLife) this.geometry.attributes.aLife.array[i] = this._life[i];
        }

        posAttr.needsUpdate = true;
        if (this.geometry.attributes.aLife) this.geometry.attributes.aLife.needsUpdate = true;
    }

    updateLOD(cameraPosition) {
        const distance = this.position.distanceTo(cameraPosition);
        if (distance > this.lodThreshold && this.currentLOD !== 'simple') {
            this.currentLOD = 'simple';
            this.activeCount = Math.min(this.capacity, this.simpleCount);
            if (this.geometry) this.geometry.setDrawRange(0, this.activeCount);
        } else if (distance <= this.lodThreshold && this.currentLOD !== 'detailed') {
            this.currentLOD = 'detailed';
            this.activeCount = this.capacity;
            if (this.geometry) this.geometry.setDrawRange(0, this.activeCount);
        }
    }
}

MyGeyser.prototype.isGroup = true;

export { MyGeyser };