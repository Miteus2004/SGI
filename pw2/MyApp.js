import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { MyContents } from './MyContents.js';
import { MyGuiInterface } from './MyGuiInterface.js';
import { MySandPuff } from './MySandPuff.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import Stats from 'three/addons/libs/stats.module.js'
import { PeriscopeShader } from './shaders/PeriscopeShader.js';
import { createCrosshairTexture, createScratchesTexture } from './PeriscopeTextures.js';
import { PeriscopeHUD }  from './PeriscopeHUD.js';

class MyApp  {
    constructor() {
        this.scene = null
        this.stats = null
        this.activeCamera = null
        this.activeCameraName = null
        this.lastCameraName = null
        this.cameras = []
        this.frustumSize = 20
        this.renderer = null
        this.controls = null
        this.gui = null
        this.axis = null
        this.contents = null
        this.freeFlyPost = {
            enabled: true,
            focus: 25.0,
            aperture: 0.1, 
            maxblur: 0.05
        };
        this.freeFlyComposer = null;
        this.freeFlyRenderPass = null;
        this.freeFlyBokehPass = null;
        this.periscopePost = {
            enabled: true,
            dofEnabled: false,
            focus: 10.0,
            aperture: 0.12,
            maxblur: 0.025,
            tintColor: [0.6, 1.0, 0.65],  // Greenish tint array
            vignetteRadius: 0.78,
            vignetteHardness: 4.0,
            scratchIntensity: 0.15,
            crosshairIntensity: 0.7,
            borderWidth: 0.08
        };
        this.periscopeComposer = null;
        this.periscopeRenderPass = null;
        this.periscopeBokehPass = null;
        this.periscopeShaderPass = null;
        this.raycaster = new THREE.Raycaster();
        this.mouse = new THREE.Vector2();
        this.selectedObject = null;
        this.selectionHelper = null;
        this.clickEffects = [];
        this._lastFrameTime = performance.now();
    }
    
    init() {     
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color( 0x001122 );

        this.stats = new Stats()
        this.stats.showPanel(1)
        document.body.appendChild(this.stats.dom)

        this.initCameras();
        this.setActiveCamera('FreeFly')

        this.renderer = new THREE.WebGLRenderer({antialias:true});
        this.renderer.setPixelRatio( window.devicePixelRatio );
        this.renderer.setClearColor("#001122");

        this.renderer.outputColorSpace = THREE.SRGBColorSpace;
        this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
        this.renderer.toneMappingExposure = 1.0;
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

        this.renderer.setSize( window.innerWidth, window.innerHeight );

        document.getElementById("canvas").appendChild( this.renderer.domElement );

        this.renderer.domElement.setAttribute('tabindex', '0');
        this.renderer.domElement.style.outline = 'none';
        
        this.initFreeFlyPost();
        this.initPeriscopePost();
        if (this.hud) {
            if (this.cameras && this.cameras['SwimView']) {
                this.cameras['SwimView'].remove(this.hud.hudGroup);
            }
        }
        
        if (this.cameras['SwimView']) {
            this.hud = new PeriscopeHUD(this.cameras['SwimView']);
        } else {
            console.error("SwimView camera not found when initializing HUD");
        }
        this.renderer.domElement.addEventListener('pointerdown', this.onPointerDown.bind(this), false );
        window.addEventListener('resize', this.onResize.bind(this), false );
        this.onResize();
    }

    initFreeFlyPost() {
        const freeFlyCam = this.cameras?.['FreeFly'];
        if (!this.renderer || !this.scene || !freeFlyCam) return;
    
        this.freeFlyComposer = new EffectComposer(this.renderer);
    
        this.freeFlyRenderPass = new RenderPass(this.scene, freeFlyCam);
        this.freeFlyComposer.addPass(this.freeFlyRenderPass);
    
        this.freeFlyBokehPass = new BokehPass(this.scene, freeFlyCam, {
            focus: this.freeFlyPost.focus,
            aperture: this.freeFlyPost.aperture * 0.00001,
            maxblur: this.freeFlyPost.maxblur
        });
        this.freeFlyComposer.addPass(this.freeFlyBokehPass);
    
        this.freeFlyComposer.addPass(new OutputPass());
    }

    initPeriscopePost() {
        if (!this.renderer || !this.scene) return;

        this.periscopeComposer = new EffectComposer(this.renderer);
        const dummyCam = new THREE.PerspectiveCamera();
        this.periscopeRenderPass = new RenderPass(this.scene, dummyCam);
        this.periscopeComposer.addPass(this.periscopeRenderPass);
        this.periscopeBokehPass = new BokehPass(this.scene, dummyCam, {
            focus: 10.0,
            aperture: 0.001, 
            maxblur: 0.015
        });
        this.periscopeComposer.addPass(this.periscopeBokehPass);
        const periscopeShader = PeriscopeShader;
        this.periscopeShaderPass = new ShaderPass(periscopeShader);
        const crosshairTex = createCrosshairTexture(512);
        const texLoader = new THREE.TextureLoader();
        const scratchesTex = texLoader.load('textures/Scratches.jpg');
        scratchesTex.minFilter = THREE.LinearFilter;
        scratchesTex.magFilter = THREE.LinearFilter;
        scratchesTex.wrapS = THREE.ClampToEdgeWrapping;
        scratchesTex.wrapT = THREE.ClampToEdgeWrapping;
        scratchesTex.generateMipmaps = false;
        scratchesTex.needsUpdate = true;

        this.periscopeShaderPass.uniforms['tCrosshair'].value = crosshairTex;
        this.periscopeShaderPass.uniforms['tScratches'].value = scratchesTex;
        this.periscopeShaderPass.uniforms['tintColor'].value = new THREE.Vector3(0.6, 1.0, 0.65);
        this.periscopeShaderPass.uniforms['vignetteRadius'].value = 0.45; 
        this.periscopeShaderPass.uniforms['vignetteHardness'].value = 4.0;
        this.periscopeShaderPass.uniforms['borderWidth'].value = 0.05;
        this.periscopeShaderPass.uniforms['scratchIntensity'].value = 0.25;
        this.periscopeShaderPass.uniforms['crosshairIntensity'].value = 0.8;

        this.periscopeComposer.addPass(this.periscopeShaderPass);
        const outputPass = new OutputPass();
        this.periscopeComposer.addPass(outputPass);
    }

    initCameras() {
        const aspect = window.innerWidth / window.innerHeight

        const freeFly = new THREE.PerspectiveCamera(75, aspect, 0.1, 1000)
        freeFly.position.set(10, 5, 10) 
        this.cameras['FreeFly'] = freeFly 

        const swimView = new THREE.PerspectiveCamera(75, aspect, 0.1, 500)
        swimView.position.set(0, 3, 8) 
        this.cameras['SwimView'] = swimView

        const aquariumView = new THREE.PerspectiveCamera(45, aspect, 0.1, 200)
        aquariumView.position.set(0, 15, 25) 
        aquariumView.lookAt(0, 0, 0) 
        this.cameras['AquariumView'] = aquariumView 

        const left = -this.frustumSize / 2 * aspect
        const right = this.frustumSize /2 * aspect 
        const top = this.frustumSize / 2 
        const bottom = -this.frustumSize / 2
        const near = -this.frustumSize /2
        const far =  this.frustumSize

        const orthoLeft = new THREE.OrthographicCamera( left, right, top, bottom, near, far);
        orthoLeft.up = new THREE.Vector3(0,1,0);
        orthoLeft.position.set(-this.frustumSize /4, 0, 0) 
        orthoLeft.lookAt( new THREE.Vector3(0,0,0) );
        this.cameras['Left'] = orthoLeft

        const orthoTop = new THREE.OrthographicCamera( left, right, top, bottom, near, far);
        orthoTop.up = new THREE.Vector3(0,0,1);
        orthoTop.position.set(0, this.frustumSize /4, 0) 
        orthoTop.lookAt( new THREE.Vector3(0,0,0) );
        this.cameras['Top'] = orthoTop

        const orthoFront = new THREE.OrthographicCamera( left, right, top, bottom, near, far);
        orthoFront.up = new THREE.Vector3(0,1,0);
        orthoFront.position.set(0, 0, this.frustumSize /4) 
        orthoFront.lookAt( new THREE.Vector3(0,0,0) );
        this.cameras['Front'] = orthoFront
    }

    setActiveCamera(cameraName) {   
        this.activeCameraName = cameraName
        this.activeCamera = this.cameras[this.activeCameraName]
    }

    updateCameraIfRequired() {
        if (this.lastCameraName !== this.activeCameraName) {
            this.lastCameraName = this.activeCameraName;
            this.activeCamera = this.cameras[this.activeCameraName]
            document.getElementById("camera").innerHTML = this.activeCameraName
           
            this.onResize()

            if (this.activeCameraName === 'FreeFly') {
                if (!this.freeFlyComposer) this.initFreeFlyPost();
                if (this.freeFlyRenderPass) this.freeFlyRenderPass.camera = this.activeCamera;
                if (this.freeFlyBokehPass) this.freeFlyBokehPass.camera = this.activeCamera;
            }

            if (this.activeCameraName === 'SwimView') {
                if (!this.periscopeComposer) this.initPeriscopePost();
                if (this.periscopeRenderPass) this.periscopeRenderPass.camera = this.activeCamera;
                if (this.periscopeBokehPass) this.periscopeBokehPass.camera = this.activeCamera;
                
                this.renderer.domElement.focus();
                console.log('SwimView active - Use WASD to move, PL for up/down');
            }

            if (this.activeCameraName !== 'SwimView') {
                if (this.controls === null) {
                    this.controls = new OrbitControls( this.activeCamera, this.renderer.domElement );
                    this.controls.enableZoom = true;    
                }
                else {
                    this.controls.object = this.activeCamera
                }
                this.configureUnderwaterControls();
                this.controls.update();
            }else {
                if (this.controls) this.controls.enabled = false;
            }
        }
    }

    configureUnderwaterControls() {
        if (this.activeCameraName === 'AquariumView') {
            this.controls.enabled = true;
            this.controls.enableRotate = true;
            this.controls.enablePan = false;
            this.controls.enableZoom = true;
            this.controls.minDistance = 15;
            this.controls.maxDistance = 40;
            this.controls.maxPolarAngle = Math.PI; 
            this.controls.target.set(0,5,0);
            
        } else if (this.activeCameraName === 'SwimView') {
            this.controls.enabled = false;
            this.controls.enableRotate = false;
            this.controls.enablePan = false;
            this.controls.enableZoom = false;

        } else if (this.activeCameraName === 'FreeFly') {
            this.controls.enabled = true;
            this.controls.enableRotate = true;
            this.controls.enablePan = true;
            this.controls.enableZoom = true;
            this.controls.minDistance = 0.1;
            this.controls.maxDistance = 100;
            this.controls.maxPolarAngle = Math.PI;
            this.controls.target.set(0,5,0);
            
        } else {
            this.controls.enableRotate = true;
            this.controls.enablePan = true;
            this.controls.enableZoom = true;
        }
    }

    onResize() {
        if (this.activeCamera !== undefined && this.activeCamera !== null) {
            this.activeCamera.aspect = window.innerWidth / window.innerHeight;
            this.activeCamera.updateProjectionMatrix();
            this.renderer.setSize( window.innerWidth, window.innerHeight );
            if (this.renderer) {
                if (this.freeFlyComposer) this.freeFlyComposer.setSize(window.innerWidth, window.innerHeight);
                if (this.periscopeComposer) this.periscopeComposer.setSize(window.innerWidth, window.innerHeight);
            }
        }
    }

    setContents(contents) {
        this.contents = contents;
    }

    setGui(gui) {   
        this.gui = gui
    }

    render () {
        this.stats.begin();
        const _now = performance.now();
        const _dt = Math.max(0, (_now - (this._lastFrameTime || _now)) / 1000);
        this._lastFrameTime = _now;
        this.updateClickEffects(_dt);
        this.updateCameraIfRequired();
    
        if (this.contents) this.contents.update();
    
        if (this.contents && this.contents.updateLOD) {
            const camWorldPos = new THREE.Vector3();
            this.activeCamera.getWorldPosition(camWorldPos);
            this.contents.updateLOD(camWorldPos);
        }
    
        if (this.controls && this.controls.enabled) {
            this.controls.update();
        }

        if (this.activeCameraName === 'SwimView' && this.contents && this.contents.submarine && this.hud) {
            this.hud.update(this.contents.submarine.position);
        }
    
        try {
            if (this.contents?.debugBVH && window.__BVHManager && typeof window.__BVHManager.updateBVHVisualizers === 'function') {
                window.__BVHManager.updateBVHVisualizers(this.contents.bvhVisualizers);
            }
        } catch (e) { /* ignore */ }
    
        const useFreeFlyDof =
            this.activeCameraName === 'FreeFly' &&
            this.freeFlyPost?.enabled &&
            this.freeFlyComposer &&
            this.freeFlyBokehPass;
        
        const usePeriscopeHud =
            this.activeCameraName === 'SwimView' &&
            this.periscopePost?.enabled &&
            this.periscopeComposer;
        
        if (this.scene.overrideMaterial) this.scene.overrideMaterial = null;
    
        if (useFreeFlyDof) {
            if (this.freeFlyRenderPass) this.freeFlyRenderPass.camera = this.activeCamera;
            if (this.freeFlyBokehPass) this.freeFlyBokehPass.camera = this.activeCamera;
    
            this.freeFlyBokehPass.uniforms.focus.value = this.freeFlyPost.focus;
            this.freeFlyBokehPass.uniforms.aperture.value = this.freeFlyPost.aperture * 0.00001;
            this.freeFlyBokehPass.uniforms.maxblur.value = this.freeFlyPost.maxblur;
    
            this.freeFlyComposer.render(0.1);
        
        } else if (usePeriscopeHud) {
            if (this.periscopeRenderPass) this.periscopeRenderPass.camera = this.activeCamera;
            if (this.periscopeBokehPass) {
                this.periscopeBokehPass.camera = this.activeCamera;
                this.periscopeBokehPass.enabled = this.periscopePost.dofEnabled;
                this.periscopeBokehPass.uniforms.focus.value = this.periscopePost.focus;
                this.periscopeBokehPass.uniforms.aperture.value = this.periscopePost.aperture * 0.02;
                this.periscopeBokehPass.uniforms.maxblur.value = this.periscopePost.maxblur * 2.0;
            }

            if (this.periscopeShaderPass && this.periscopeShaderPass.uniforms) {
                const uniforms = this.periscopeShaderPass.uniforms;
                if (uniforms.tintColor && uniforms.tintColor.value instanceof THREE.Vector3) {
                    uniforms.tintColor.value.set(
                        this.periscopePost.tintColor[0],
                        this.periscopePost.tintColor[1],
                        this.periscopePost.tintColor[2]
                    );
                }
                if (uniforms.vignetteRadius) uniforms.vignetteRadius.value = this.periscopePost.vignetteRadius;
                if (uniforms.vignetteHardness) uniforms.vignetteHardness.value = this.periscopePost.vignetteHardness;
                if (uniforms.scratchIntensity) uniforms.scratchIntensity.value = this.periscopePost.scratchIntensity;
                if (uniforms.crosshairIntensity) uniforms.crosshairIntensity.value = this.periscopePost.crosshairIntensity;
                if (uniforms.borderWidth) uniforms.borderWidth.value = this.periscopePost.borderWidth;
            }

            this.periscopeComposer.render(0.1);
        } else {
            this.renderer.render(this.scene, this.activeCamera);
        }
        
        requestAnimationFrame(this.render.bind(this));
        this.lastCameraName = this.activeCameraName;
        this.stats.end();
    }

    onPointerDown(event) {
        const rect = this.renderer.domElement.getBoundingClientRect();
        this.mouse.x = ( (event.clientX - rect.left) / rect.width ) * 2 - 1;
        this.mouse.y = - ( (event.clientY - rect.top) / rect.height ) * 2 + 1;

        const hit = this.pickAt(this.mouse);
        if (hit) {
            this.setSelection(hit);
            // spawn a small effect at hit point (aligned to hit normal)
            try {
                // Only spawn the effect if the clicked object is the seafloor/terrain
                let isGround = false;
                if (this.contents) {
                    const terrain = this.contents.terrain;
                    const seafloorGroup = this.contents.seafloorGroup;
                    let obj = hit.object;
                    while (obj) {
                        if (obj === terrain || obj === seafloorGroup) {
                            isGround = true;
                            break;
                        }
                        obj = obj.parent;
                    }
                }
                if (isGround) {
                    // compute world-space normal
                    let normal = new THREE.Vector3(0,1,0);
                    if (hit.face && hit.object && hit.object.matrixWorld) {
                        const nm = new THREE.Matrix3().getNormalMatrix(hit.object.matrixWorld);
                        normal = hit.face.normal.clone().applyMatrix3(nm).normalize();
                    }
                    this.spawnClickEffect(hit.point, normal, { size: 0.03, color: "rgba(138, 112, 83, 1)"});
                }
            } catch (e) {
                console.warn('spawnClickEffect failed', e);
            }
        } else {
            this.clearSelection();
        }
    }

    spawnClickEffect(point, normal, options={}) {
        options = options || {};
        const puff = new MySandPuff(this, point, normal, options);
        this.scene.add(puff);
        const totalDuration = (puff.duration || 0) + (puff.fadeDuration || 0);
        this.clickEffects.push({ mesh: puff, life: 0, duration: totalDuration, startScale: puff.startScale, endScale: puff.endScale });
    }
    updateClickEffects(dt) {
        if (!this.clickEffects || this.clickEffects.length === 0) return;
        for (let i = this.clickEffects.length - 1; i >= 0; --i) {
            const e = this.clickEffects[i];
            if (e.mesh && typeof e.mesh.update === 'function') {
                e.life += dt;
                try { e.mesh.update(dt); } catch (err) { /* ignore */ }
                if (e.life >= e.duration) {
                    try {
                        if (typeof e.mesh.dispose === 'function') e.mesh.dispose();
                        else this.scene.remove(e.mesh);
                    } catch (err) { /* ignore */ }
                    this.clickEffects.splice(i, 1);
                }
                continue;
            }
        }
    }
    pickAt(ndc) {
        if (!this.activeCamera || !this.scene) return null;
        this.raycaster.setFromCamera(ndc, this.activeCamera);
        const intersects = this.raycaster.intersectObject(this.scene, true);
        if (!intersects || intersects.length === 0) return null;
        for (let k = 0; k < intersects.length; k++) {
            const inter = intersects[k];
            let obj = inter.object;
            let skip = false;
            while (obj) {
                if (this.contents) {
                    if ((this.contents.snow && obj === this.contents.snow) || (this.contents.cylinder && obj === this.contents.cylinder)) {
                        skip = true;
                        break;
                    }
                }
                obj = obj.parent;
            }
            if (!skip) return inter;
        }
        return null;
    }

    pickCenter() {
        return this.pickAt(new THREE.Vector2(0,0));
    }

    setSelection(intersect) {
        if (!intersect || !intersect.object) return;
        const obj = intersect.object;
        if (this.selectedObject === obj) return;
        this.clearSelection();

        this.selectedObject = obj;

        try {
            const box = new THREE.Box3().setFromObject(obj);
            const helper = new THREE.Box3Helper(box, 0xffff00);
            helper.raycast = function() { return; };
            helper.frustumCulled = false;
            this.selectionHelper = helper;
            this.scene.add(this.selectionHelper);
        } catch (e) {
            console.warn('Selection helper failed', e);
        }
    }

    clearSelection() {
        if (this.selectionHelper) {
            this.scene.remove(this.selectionHelper);
            if (this.selectionHelper.geometry) this.selectionHelper.geometry.dispose && this.selectionHelper.geometry.dispose();
            this.selectionHelper = null;
        }
        this.selectedObject = null;
    }
}

export { MyApp };