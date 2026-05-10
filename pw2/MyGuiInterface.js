import { GUI } from 'three/addons/libs/lil-gui.module.min.js';
import { MyApp } from './MyApp.js';
import { MyContents } from './MyContents.js';
import { buildBVHForScene, addBVHVisualizers, clearSceneObjectBVH } from './BVHManager.js';

class MyGuiInterface  {
    constructor(app) {
        this.app = app
        this.datgui =  new GUI();
        this.contents = null
    }

    setContents(contents) {
        this.contents = contents
    }

    init() {
        const cameraFolder = this.datgui.addFolder('Camera')
        cameraFolder.add(this.app, 'activeCameraName', [ 
            'FreeFly',      // Full freedom underwater exploration
            'SwimView',     // Submarine/swimmer perspective  
            'AquariumView', // Fixed aquarium overview
        ] ).name("active camera");
        
        const positionControl = {
            x: this.app.activeCamera.position.x,
            updateX: (value) => {
                this.app.activeCamera.position.x = value;
                if (this.app.controls) {
                    this.app.controls.update();
                }
            }
        };
        cameraFolder.open()

        this.app.freeFlyPost = this.app.freeFlyPost ?? {
            enabled: true,
            focus: 25.0,
            aperture: 0.00015,
            maxblur: 0.01
        };

        if (this.contents.school) {
            const schoolFolder = this.datgui.addFolder('Fish School Behavior');
            
            const params = {
                separation: 1.5,
                alignment: 1.0,
                cohesion: 1.0,
                speed: 2.5
            };

            schoolFolder.add(params, 'separation', 0.0, 5.0).name('Separation').onChange(v => {
                this.contents.school.updateSeparation(v);
            });

            schoolFolder.add(params, 'alignment', 0.0, 5.0).name('Alignment').onChange(v => {
                this.contents.school.updateAlignment(v);
            });

            schoolFolder.add(params, 'cohesion', 0.0, 5.0).name('Cohesion').onChange(v => {
                this.contents.school.updateCohesion(v);
            });
            
            schoolFolder.add(params, 'speed', 0.1, 10.0).name('Max Speed').onChange(v => {
                this.contents.school.updateSpeed(v);
            });

            schoolFolder.open();
        }

        // Submarine Light options folder

        // Scene options folder
        const sceneFolder = this.datgui.addFolder('Scene')
        this.contents.wireframe = this.contents.wireframe ?? false
        sceneFolder.add(this.contents, 'wireframe').name('Wireframe').onChange((v) => { this.contents.setWireframe(v) })

        const dofFolder = sceneFolder.addFolder('FreeFly DOF');
        dofFolder.add(this.app.freeFlyPost, 'enabled').name('Enabled');
        dofFolder.add(this.app.freeFlyPost, 'aperture', 0.0, 10, 0.1).name('Aperture');
        dofFolder.add(this.app.freeFlyPost, 'focus', 10, 3000, 1).name('Focus');
        dofFolder.add(this.app.freeFlyPost, 'maxblur', 0.0, 0.1, 0.01).name('Max blur');

        sceneFolder.open()

        // Performance / Spatial index controls
        const perfFolder = this.datgui.addFolder('Performance');
        this.contents.enableBVH = this.contents.enableBVH ?? false;
        this.contents.debugBVH = this.contents.debugBVH ?? false;

        if (this.contents) {
            this.contents.shield = this.contents.shield ?? { enabled: false, intensity: 0.9 };
    
            const subFolder = this.datgui.addFolder('Submarine');
            subFolder.add(this.contents.shield, 'enabled').name('Shield');
            subFolder.add(this.contents.shield, 'intensity', 0.0, 2.0, 0.01).name('Shield intensity');


            const lightFolder = subFolder.addFolder('Lights')
            const lightParams = {
                color: '#ecfd00'
            }; 
            lightFolder.addColor(lightParams, 'color').name('Color').onChange((value) => {
                if (this.contents && this.contents.submarine && this.contents.submarine.light) {
                    this.contents.submarine.light.color.set(value); // update the front light color
                }
            });
            if (this.contents && this.contents.submarine && this.contents.submarine.light) {
                lightFolder.add(this.contents.submarine.light, 'decay', 0, 1).name('Decay Intensity');
                lightFolder.add(this.contents.submarine, 'flashSpeed', 0, 2).name('Warning Light Freq');
            }
            lightFolder.open()

            // Periscope HUD controls nested under Submarine
            const periscopeFolder = subFolder.addFolder('Periscope HUD (SwimView)');
            periscopeFolder.add(this.app.periscopePost, 'enabled').name('Enable HUD Effects');
            periscopeFolder.add(this.app.periscopePost, 'dofEnabled').name('Depth of Field'); 

            const periscopeDofFolder = periscopeFolder.addFolder('DOF Settings');
            periscopeDofFolder.add(this.app.periscopePost, 'focus', 0.1, 50.0, 0.1).name('Focus Distance');
            periscopeDofFolder.add(this.app.periscopePost, 'aperture', 0.0, 1.0, 0.01).name('Aperture');
            periscopeDofFolder.add(this.app.periscopePost, 'maxblur', 0.0, 0.1, 0.001).name('Max Blur');

            const periscopeVisualFolder = periscopeFolder.addFolder('Visual Effects');
            periscopeVisualFolder.add(this.app.periscopePost, 'vignetteRadius', 0.3, 0.9, 0.01).name('Vignette Radius');
            periscopeVisualFolder.add(this.app.periscopePost, 'vignetteHardness', 1.0, 10.0, 0.1).name('Edge Hardness');
            periscopeVisualFolder.add(this.app.periscopePost, 'scratchIntensity', 0.0, 1.0, 0.01).name('Scratches');
            periscopeVisualFolder.add(this.app.periscopePost, 'crosshairIntensity', 0.0, 1.0, 0.01).name('Crosshair');
            periscopeVisualFolder.add(this.app.periscopePost, 'borderWidth', 0.0, 0.2, 0.01).name('Border Width');

            const tintColorControl = {
                r: this.app.periscopePost.tintColor[0],
                g: this.app.periscopePost.tintColor[1],
                b: this.app.periscopePost.tintColor[2]
            };
            periscopeVisualFolder.add(tintColorControl, 'r', 0.0, 1.0, 0.01).name('Tint Red').onChange(v => this.app.periscopePost.tintColor[0] = v);
            periscopeVisualFolder.add(tintColorControl, 'g', 0.0, 1.0, 0.01).name('Tint Green').onChange(v => this.app.periscopePost.tintColor[1] = v);
            periscopeVisualFolder.add(tintColorControl, 'b', 0.0, 1.0, 0.01).name('Tint Blue').onChange(v => this.app.periscopePost.tintColor[2] = v);
            periscopeFolder.open();
        }
        
        perfFolder.add(this.contents, 'enableBVH').name('Enable Scene BVH').onChange(async (v) => {
            if (v) {
                try {
                    await buildBVHForScene(this.contents.app.scene, { lazyGeneration: false, verbose: !!this.contents.debugBVH });
                    console.log('Scene BVH build requested via GUI.');
                } catch (e) {
                    console.warn('Scene BVH build failed:', e);
                }
            } else {
                try {
                    if (this.contents.bvhVisualizers && Array.isArray(this.contents.bvhVisualizers)) {
                        this.contents.bvhVisualizers.forEach(vis => { if (vis.parent) vis.parent.remove(vis); });
                        this.contents.bvhVisualizers = [];
                    }

                    this.contents.app.scene.traverse((obj) => {
                        if (!obj || !obj.isMesh) return;
                        const geom = obj.geometry;
                        if (!geom) return;
                        try {
                            if (typeof geom.disposeBoundsTree === 'function') {
                                geom.disposeBoundsTree();
                            } else if (geom.boundsTree) {
                                try { delete geom.boundsTree; } catch (e) { geom.boundsTree = null; }
                            }
                        } catch (e) {
                            console.warn('Failed to dispose boundsTree for geometry', geom, e);
                        }
                    });

                    try { if (typeof clearSceneObjectBVH === 'function') clearSceneObjectBVH(); } catch (e) { /* ignore */ }

                    console.log('Scene BVH disabled via GUI and per-geometry boundsTrees cleared.');
                } catch (e) {
                    console.warn('Error while disabling Scene BVH:', e);
                }
            }
        });

        perfFolder.add(this.contents, 'debugBVH').name('Show BVH Visualizers').onChange(async (v) => {
            if (v) {
                try {
                    await buildBVHForScene(this.contents.app.scene, { lazyGeneration: false, verbose: true });
                    this.contents.bvhVisualizers = await addBVHVisualizers(this.contents.app.scene, { color: 0xff0000 });
                    console.log('BVH visualizers added.');
                } catch (e) {
                    console.warn('Failed to add BVH visualizers:', e);
                }
            } else {
                if (this.contents.bvhVisualizers && Array.isArray(this.contents.bvhVisualizers)) {
                    this.contents.bvhVisualizers.forEach(vis => { if (vis.parent) vis.parent.remove(vis); });
                    this.contents.bvhVisualizers = [];
                }
                console.log('BVH visualizers removed.');
            }
        });

        const neighborOpts = { neighborSearch: (this.contents.school && this.contents.school.neighborSearch) ? this.contents.school.neighborSearch : 'brute' };
        perfFolder.add(neighborOpts, 'neighborSearch', ['brute', 'bvh']).name('Proximity Search').onChange((v) => {
            if (this.contents && this.contents.school) {
                this.contents.school.neighborSearch = v;
                if (v === 'bvh' && this.contents.school.buildPointBVH) {
                    this.contents.school.buildPointBVH();
                }
            }
        });

        if (this.contents && this.contents.school) {
            this.contents.school.rebuildEveryNFrames = this.contents.school.rebuildEveryNFrames ?? 4;
            perfFolder.add(this.contents.school, 'rebuildEveryNFrames', 1, 60, 1).name('BVH rebuild (frames)');

            const actions = {
                rebuildBVH: () => {
                    if (!this.contents.school) return;
                    console.log('GUI: Rebuild BVH requested');
                    const t0 = performance.now();
                    const measured = this.contents.school.rebuildBVHNow();
                    const t1 = performance.now();
                    const wallMs = Math.max(0, t1 - t0);
                    console.log('GUI: Rebuild BVH finished (wall ms):', wallMs.toFixed(3), 'stats.rebuildTimeMs:', (typeof measured === 'number' ? measured.toFixed(3) : this.contents.school.stats.rebuildTimeMs));
                },
                clearBVH: () => {
                    if (!this.contents.school) return;
                    console.log('GUI: Clear BVH requested');
                    this.contents.school.clearBVH();
                    console.log('GUI: Clear BVH finished');
                }
            };
            perfFolder.add(actions, 'rebuildBVH').name('Rebuild BVH Now');
            perfFolder.add(actions, 'clearBVH').name('Clear BVH');

            this.contents.school.stats = this.contents.school.stats ?? { neighborMethod: 'brute', neighborTimeMs: 0, rebuildTimeMs: 0 };
            perfFolder.add(this.contents.school.stats, 'neighborMethod').name('Neighbor method').listen();
            perfFolder.add(this.contents.school.stats, 'neighborTimeMs').name('Neighbor ms').listen();
            perfFolder.add(this.contents.school.stats, 'rebuildTimeMs').name('Rebuild ms').listen();
        }

        this.contents.geyserLODEnabled = this.contents.geyserLODEnabled ?? true;
        perfFolder.add(this.contents, 'geyserLODEnabled').name('Bubble LOD').onChange((v) => {
            console.log('GUI: Geyser LOD enabled =', v);
        });

        perfFolder.open();
    }
}

export { MyGuiInterface };