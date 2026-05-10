/**
 * BVHManager
 *
 * Integrates `three-mesh-bvh` to build per-geometry MeshBVH structures,
 * patch accelerated raycasting, and create debug visualizers.
 */

import * as THREE from 'three';

let _bvhModule = null;
let _initialized = false;
// Scene object AABB BVH (for object-level proximity queries)
let _sceneObjectItems = null; // array of { object, min: Vector3, max: Vector3, center: Vector3 }
let _sceneObjectBVHRoot = null;

async function tryImportBVH() {
    if (_bvhModule) return _bvhModule;
    try {
        // Try dynamic import (works in bundlers). In plain browser environments
        // this may fail if the specifier isn't mapped; that's handled below.
        _bvhModule = await import('three-mesh-bvh');
        return _bvhModule;
    } catch (err) {
        console.warn('three-mesh-bvh import failed with error:', err);
        // Fallback: attempt to load an ESM build from a CDN (jsDelivr). This
        // avoids requiring a local npm install when running in a browser.
        const cdnUrls = [
            'https://cdn.jsdelivr.net/npm/three-mesh-bvh@0.9.2/build/index.module.js',
            'https://cdn.jsdelivr.net/npm/three-mesh-bvh@0.9.1/build/index.module.js'
        ];
        for (const url of cdnUrls) {
            try {
                console.log('Attempting to load three-mesh-bvh from CDN:', url);
                _bvhModule = await import(/* @vite-ignore */ url);
                console.log('Loaded three-mesh-bvh from CDN:', url);
                return _bvhModule;
            } catch (err2) {
                console.warn('CDN import failed for', url, err2);
                _bvhModule = null;
            }
        }
        console.warn('three-mesh-bvh not available — BVH features disabled.');
        _bvhModule = null;
        return null;
    }
}

/**
 * Build BVH for all BufferGeometry objects in the provided scene.
 * Will attach a `boundsTree` to each BufferGeometry via `computeBoundsTree`.
 * @param {THREE.Scene} scene
 * @param {{lazyGeneration?: boolean, verbose?: boolean, forceRebuild?: boolean}} options
 */
async function buildBVHForScene(scene, options = {}) {
    const mod = await tryImportBVH();
    if (!mod) return false;

    // Some ESM builds (CDN) export under `default` — normalize the module shape.
    const m = mod && mod.default ? mod.default : mod;
    const { computeBoundsTree, disposeBoundsTree, acceleratedRaycast, MeshBVH, MeshBVHVisualizer } = m;

    // Patch prototypes if needed. computeBoundsTree expects to be called with
    // the BufferGeometry as `this`, so attach wrappers that call the imported
    // function with the correct `this`.
    if (THREE.BufferGeometry) {
        if (typeof computeBoundsTree === 'function' && !THREE.BufferGeometry.prototype.computeBoundsTree) {
            THREE.BufferGeometry.prototype.computeBoundsTree = function(options) {
                return computeBoundsTree.call(this, options);
            };
        }
        if (typeof disposeBoundsTree === 'function' && !THREE.BufferGeometry.prototype.disposeBoundsTree) {
            THREE.BufferGeometry.prototype.disposeBoundsTree = function() {
                return disposeBoundsTree.call(this);
            };
        }
    }
    if (THREE.Mesh && acceleratedRaycast && (!THREE.Mesh.prototype.raycast || THREE.Mesh.prototype.raycast.name !== acceleratedRaycast.name)) {
        THREE.Mesh.prototype.raycast = acceleratedRaycast;
    }

    const lazy = options.lazyGeneration === undefined ? false : !!options.lazyGeneration;
    const verbose = !!options.verbose;
    const forceRebuild = !!options.forceRebuild;

    const geometries = new Set();
    let processed = 0;
    scene.traverse((obj) => {
        if (!obj.isMesh) return;
        const geom = obj.geometry;
        if (!geom) {
            if (verbose) console.log('Mesh has no geometry, skipping', obj);
            return;
        }
        if (!geom.isBufferGeometry) {
            if (verbose) console.log('Non-BufferGeometry encountered, skipping', geom);
            return;
        }
        if (geometries.has(geom)) return;
        geometries.add(geom);

        try {
            if (geom.boundsTree && !forceRebuild) {
                if (verbose) console.log('BVH already present on geometry, skipping');
                processed++;
                return;
            }

            if (typeof geom.computeBoundsTree === 'function') {
                try {
                    geom.computeBoundsTree({ lazyGeneration: lazy });
                } catch (e) {
                    try {
                        geom.computeBoundsTree();
                    } catch (e2) {
                        console.warn('geom.computeBoundsTree invocation failed for geometry', geom, e2);
                    }
                }
                if (verbose) console.log('Built boundsTree for geometry (via geom.computeBoundsTree)', geom);
            } else if (typeof MeshBVH === 'function') {
                // Fallback to constructing MeshBVH directly
                geom.boundsTree = new MeshBVH(geom, { lazyGeneration: lazy });
                if (verbose) console.log('Built MeshBVH for geometry (fallback)', geom);
            } else {
                if (verbose) console.log('No MeshBVH export found in module; skipping geometry', geom);
            }
            processed++;
        } catch (e) {
            console.warn('Failed to build BVH for geometry', e);
        }
    });
    if (verbose) console.log(`Processed ${processed} geometries for BVH build`);

    // Also build a scene-object AABB BVH for proximity queries (over object bounding boxes)
    try {
        await buildSceneObjectBVH(scene, { leafSize: options.sceneLeafSize || 8, verbose });
    } catch (e) {
        if (verbose) console.warn('Failed to build scene-object BVH:', e);
    }

    _initialized = true;
    return true;
}


/**
 * Build a simple BVH over object world-space AABBs. You can pass `options.items`
 * as an array of Object3D to index; otherwise the function will scan the scene
 * and index any non-empty Object3D (groups or meshes) once.
 */
function buildSceneObjectBVH(scene, options = {}) {
    const leafSize = options.leafSize || options.sceneLeafSize || 8;
    const verbose = !!options.verbose;

    // Collect items to index
    const items = [];
    if (Array.isArray(options.items) && options.items.length > 0) {
        for (const obj of options.items) {
            if (!obj) continue;
            const box = new THREE.Box3().setFromObject(obj);
            if (box.isEmpty()) continue;
            const min = box.min.clone();
            const max = box.max.clone();
            const center = new THREE.Vector3().addVectors(min, max).multiplyScalar(0.5);
            items.push({ object: obj, min, max, center });
        }
    } else {
        // Scan scene: include top-level logical objects (Object3D that have geometry children)
        const seen = new Set();
        scene.traverse((obj) => {
            if (seen.has(obj)) return;
            // choose objects that are not the scene root and that contain geometry
            if (obj === scene) return;
            // skip any runtime visualizer helpers we created earlier
            if (obj.userData && obj.userData._bvhFallback) return;
            // skip the School root and its descendants (to avoid indexing the whole flock as one item)
            try {
                const schoolRoot = (typeof window !== 'undefined' && window.contents && window.contents.school) ? window.contents.school : null;
                if (schoolRoot) {
                    let p = obj;
                    while (p) {
                        if (p === schoolRoot) return;
                        p = p.parent;
                    }
                }
            } catch (e) {
                // ignore errors in detection
            }
            // compute bounding box for the whole object
            try {
                const box = new THREE.Box3().setFromObject(obj);
                if (!box.isEmpty()) {
                    // choose the object as an entity root if it has children or is a mesh
                    if (obj.isMesh || (obj.children && obj.children.length > 0)) {
                        const min = box.min.clone();
                        const max = box.max.clone();
                        const center = new THREE.Vector3().addVectors(min, max).multiplyScalar(0.5);
                        items.push({ object: obj, min, max, center });
                        seen.add(obj);
                    }
                }
            } catch (e) {
                // ignore objects that can't be boxed
            }
        });
    }

    // If nothing to index, clear previous BVH
    if (items.length === 0) {
        _sceneObjectItems = [];
        _sceneObjectBVHRoot = null;
        if (verbose) console.log('No scene objects found to build scene-object BVH');
        return;
    }

    _sceneObjectItems = items;

    const indices = items.map((_, i) => i);

    const buildNode = (inds) => {
        const node = { indices: null, left: null, right: null, min: new THREE.Vector3(+Infinity, +Infinity, +Infinity), max: new THREE.Vector3(-Infinity, -Infinity, -Infinity) };
        if (inds.length === 0) return null;
        for (const i of inds) {
            node.min.min(items[i].min);
            node.max.max(items[i].max);
        }
        if (inds.length <= leafSize) {
            node.indices = inds.slice();
            return node;
        }
        const ext = new THREE.Vector3().subVectors(node.max, node.min);
        let axis = 0;
        if (ext.y > ext.x && ext.y >= ext.z) axis = 1;
        else if (ext.z > ext.x && ext.z > ext.y) axis = 2;
        inds.sort((a, b) => items[a].center.getComponent(axis) - items[b].center.getComponent(axis));
        const mid = Math.floor(inds.length / 2);
        node.left = buildNode(inds.slice(0, mid));
        node.right = buildNode(inds.slice(mid));
        return node;
    };

    _sceneObjectBVHRoot = buildNode(indices);
    if (verbose) console.log(`Built scene-object BVH for ${items.length} items`);
}


function clearSceneObjectBVH() {
    _sceneObjectItems = null;
    _sceneObjectBVHRoot = null;
}

// Sphere vs AABB distance test
function _sphereIntersectsBoxSq(center, radius, min, max) {
    const cx = center.x, cy = center.y, cz = center.z;
    let dx = 0, dy = 0, dz = 0;
    if (cx < min.x) dx = min.x - cx; else if (cx > max.x) dx = cx - max.x;
    if (cy < min.y) dy = min.y - cy; else if (cy > max.y) dy = cy - max.y;
    if (cz < min.z) dz = min.z - cz; else if (cz > max.z) dz = cz - max.z;
    return dx*dx + dy*dy + dz*dz <= radius*radius;
}

/**
 * Query the built scene-object BVH and return an array of objects whose world AABB
 * intersects the sphere centered at `center` with radius `radius`.
 */
function querySceneObjectBVH(center, radius) {
    const results = [];
    if (!_sceneObjectItems || !_sceneObjectBVHRoot) return results;
    const stack = [_sceneObjectBVHRoot];
    while (stack.length) {
        const node = stack.pop();
        if (!node) continue;
        // quick reject by node bbox
        if (!_sphereIntersectsBoxSq(center, radius, node.min, node.max)) continue;
        if (node.indices) {
            for (const idx of node.indices) {
                const item = _sceneObjectItems[idx];
                if (!item) continue;
                if (_sphereIntersectsBoxSq(center, radius, item.min, item.max)) {
                    results.push(item.object);
                }
            }
        } else {
            if (node.left) stack.push(node.left);
            if (node.right) stack.push(node.right);
        }
    }
    return results;
}

function isBVHAvailable() {
    return !!_bvhModule;
}

/**
 * Add visualizers for meshes that have an attached boundsTree.
 * Returns an array of MeshBVHVisualizer instances added to the scene.
 */
async function addBVHVisualizers(scene, options = {}) {
    const mod = await tryImportBVH();
    if (!mod) return [];

    // Normalize module shape (some CDN builds export under `default`). Also
    // handle cases where the visualizer is wrapped (e.g. { default: ctor }).
    const m = mod && mod.default ? mod.default : mod;

    let MeshBVHVisualizer = m.MeshBVHVisualizer || m.MeshBVHVisualizer?.default ||
        (m.visualizers && (m.visualizers.MeshBVHVisualizer || m.visualizers.MeshBVHVisualizer?.default)) ||
        null;

    // If we still don't have a constructor, try a couple of common fallbacks
    // (some builds may export under different names or nested objects).
    if (!MeshBVHVisualizer && m.default && m.default.MeshBVHVisualizer) MeshBVHVisualizer = m.default.MeshBVHVisualizer;
    if (MeshBVHVisualizer && MeshBVHVisualizer.default) MeshBVHVisualizer = MeshBVHVisualizer.default;

    if (!MeshBVHVisualizer || typeof MeshBVHVisualizer !== 'function') {
        console.warn('MeshBVHVisualizer constructor not found on three-mesh-bvh module; using simple Box3 fallback visualizers.');

        // Fallback: create a simple Box3 wireframe helper for each mesh that has
        // a `boundsTree`. This gives a visual indication of BVH-covered meshes
        // even when the full visualizer helper isn't available.
        const visualizersFallback = [];
        scene.traverse((obj) => {
            if (!obj.isMesh) return;
            const geom = obj.geometry;
            if (!geom || !geom.boundsTree) return;
            try {
                const box = new THREE.Box3().setFromObject(obj);
                // Use Box3Helper if available (some three builds include it)
                let helper = null;
                if (typeof THREE.Box3Helper === 'function') {
                    helper = new THREE.Box3Helper(box, 0x00ff00);
                } else {
                    // Build a LineSegments box wireframe in world coordinates
                    const min = box.min;
                    const max = box.max;
                    const corners = [
                        [min.x, min.y, min.z], // 0
                        [max.x, min.y, min.z], // 1
                        [max.x, max.y, min.z], // 2
                        [min.x, max.y, min.z], // 3
                        [min.x, min.y, max.z], // 4
                        [max.x, min.y, max.z], // 5
                        [max.x, max.y, max.z], // 6
                        [min.x, max.y, max.z]  // 7
                    ];
                    const edges = [
                        [0,1],[1,2],[2,3],[3,0], // bottom
                        [4,5],[5,6],[6,7],[7,4], // top
                        [0,4],[1,5],[2,6],[3,7]  // sides
                    ];
                    const pos = new Float32Array(edges.length * 2 * 3);
                    let oi = 0;
                    for (const e of edges) {
                        const a = corners[e[0]];
                        const b = corners[e[1]];
                        pos[oi++] = a[0]; pos[oi++] = a[1]; pos[oi++] = a[2];
                        pos[oi++] = b[0]; pos[oi++] = b[1]; pos[oi++] = b[2];
                    }
                    const geomLines = new THREE.BufferGeometry();
                    geomLines.setAttribute('position', new THREE.BufferAttribute(pos, 3));
                    const mat = new THREE.LineBasicMaterial({ color: 0x00ff00 });
                    helper = new THREE.LineSegments(geomLines, mat);
                }
                if (helper) {
                    helper.userData = helper.userData || {};
                    helper.userData._bvhFallback = true;
                    helper.userData.target = obj;
                    // mark which fallback shape we created so the updater can handle it
                    if (helper.type === 'LineSegments' || helper.isLineSegments) helper.userData._fallbackShape = 'LineSegments';
                    else helper.userData._fallbackShape = 'Box3Helper';
                    scene.add(helper);
                    visualizersFallback.push(helper);
                }
            } catch (e) {
                console.warn('Failed to create fallback BVH visualizer for', obj, e);
            }
        });
        return visualizersFallback;
    }

    const visualizers = [];
    scene.traverse((obj) => {
        if (!obj.isMesh) return;
        const geom = obj.geometry;
        if (!geom || !geom.boundsTree) return;
        try {
            const vis = new MeshBVHVisualizer(obj, options);
            // ensure the visualizer is attached to the scene so it renders
            scene.add(vis);
            vis.visible = true;
                // store a reference to the source mesh so updater can use it if needed
                vis.userData = vis.userData || {};
                vis.userData._sourceMesh = obj;
            visualizers.push(vis);
        } catch (e) {
            console.warn('Failed to add BVH visualizer:', e);
        }
    });
    return visualizers;
}

/**
 * Update BVH visualizers so they follow moving objects.
 * Accepts an array of visualizer objects (as returned by `addBVHVisualizers`).
 * If no array is provided, the function tries to read `window.contents.bvhVisualizers`.
 */
function updateBVHVisualizers(visualizers) {
    // defensive: allow passing scene or defaulting to window.contents.bvhVisualizers
    let visArray = visualizers;
    if (!Array.isArray(visArray)) {
        visArray = (typeof window !== 'undefined' && window.contents && Array.isArray(window.contents.bvhVisualizers)) ? window.contents.bvhVisualizers : [];
    }

    for (const vis of visArray) {
        if (!vis) continue;

        // MeshBVHVisualizer from three-mesh-bvh usually exposes an update() method
        if (typeof vis.update === 'function') {
            try { vis.update(); } catch (e) { /* ignore update errors */ }
            continue;
        }

        // Fallback helpers (Box3Helper or LineSegments) — we stored the target object
        const ud = vis.userData || {};
        if (!ud._bvhFallback) continue;
        const target = ud.target || ud._target || ud._sourceMesh || null;
        if (!target) continue;
        try {
            const box = new THREE.Box3().setFromObject(target);
            if (ud._fallbackShape === 'LineSegments') {
                // Recreate the line segments geometry to match new world AABB
                const min = box.min;
                const max = box.max;
                const corners = [
                    [min.x, min.y, min.z], // 0
                    [max.x, min.y, min.z], // 1
                    [max.x, max.y, min.z], // 2
                    [min.x, max.y, min.z], // 3
                    [min.x, min.y, max.z], // 4
                    [max.x, min.y, max.z], // 5
                    [max.x, max.y, max.z], // 6
                    [min.x, max.y, max.z]  // 7
                ];
                const edges = [
                    [0,1],[1,2],[2,3],[3,0],
                    [4,5],[5,6],[6,7],[7,4],
                    [0,4],[1,5],[2,6],[3,7]
                ];
                const pos = new Float32Array(edges.length * 2 * 3);
                let oi = 0;
                for (const e of edges) {
                    const a = corners[e[0]];
                    const b = corners[e[1]];
                    pos[oi++] = a[0]; pos[oi++] = a[1]; pos[oi++] = a[2];
                    pos[oi++] = b[0]; pos[oi++] = b[1]; pos[oi++] = b[2];
                }
                const geomLines = new THREE.BufferGeometry();
                geomLines.setAttribute('position', new THREE.BufferAttribute(pos, 3));
                const mat = vis.material && vis.material.color ? vis.material : new THREE.LineBasicMaterial({ color: 0x00ff00 });
                const newHelper = new THREE.LineSegments(geomLines, mat);
                newHelper.userData = vis.userData || {};
                const parent = vis.parent;
                if (parent) {
                    const arr = (Array.isArray(window.contents?.bvhVisualizers) ? window.contents.bvhVisualizers : [])
                    const idx = arr.indexOf(vis);
                    parent.remove(vis);
                    parent.add(newHelper);
                    if (idx !== -1) arr[idx] = newHelper;
                }
            } else {
                // Replace Box3Helper with a fresh one that matches the new world AABB
                const newHelper = new THREE.Box3Helper(box, 0x00ff00);
                newHelper.userData = vis.userData || {};
                const parent = vis.parent;
                if (parent) {
                    const arr = (Array.isArray(window.contents?.bvhVisualizers) ? window.contents.bvhVisualizers : [])
                    const idx = arr.indexOf(vis);
                    parent.remove(vis);
                    parent.add(newHelper);
                    if (idx !== -1) arr[idx] = newHelper;
                }
            }
        } catch (e) {
            // ignore per-helper update errors
        }
    }
}

export { buildBVHForScene, isBVHAvailable, addBVHVisualizers, buildSceneObjectBVH, querySceneObjectBVH, clearSceneObjectBVH };

// Expose a small debug helper when running in a browser so the console can
// trigger BVH builds without needing to resolve module specifiers manually.
if (typeof window !== 'undefined') {
    window.__BVHManager = window.__BVHManager || {};
    window.__BVHManager.buildBVHForScene = buildBVHForScene;
    window.__BVHManager.addBVHVisualizers = addBVHVisualizers;
    window.__BVHManager.isBVHAvailable = isBVHAvailable;
    // expose scene-object BVH helpers for console testing
    window.__BVHManager.buildSceneObjectBVH = buildSceneObjectBVH;
    window.__BVHManager.querySceneObjectBVH = querySceneObjectBVH;
    window.__BVHManager.clearSceneObjectBVH = clearSceneObjectBVH;
    // expose visualizer updater
    window.__BVHManager.updateBVHVisualizers = updateBVHVisualizers;
}

(async () => {
  console.log('window.app present?', !!window.app);
  console.log('window.contents present?', !!window.contents);
  console.log('window.__BVHManager present?', !!window.__BVHManager);

  // wait up to 15s for scene to populate
  const waitForScene = async (timeout = 15000) => {
    const start = Date.now();
    while (Date.now() - start < timeout) {
      if (window.app && window.app.scene && window.app.scene.children && window.app.scene.children.length) return window.app.scene;
      await new Promise(r => setTimeout(r, 200));
    }
    return null;
  };

  const scene = await waitForScene();
  if (!scene) {
    console.warn('No scene found within timeout. Ensure the app page is the correct one and fully loaded.');
    return;
  }

  console.log('scene found, child count:', scene.children.length);

  let meshCount = 0, bvhCount = 0;
  scene.traverse(o => {
    if (o && o.isMesh) {
      meshCount++;
      if (o.geometry && o.geometry.boundsTree) bvhCount++;
    }
  });
  console.log('meshes:', meshCount, 'meshes with geometry.boundsTree:', bvhCount);

  if (window.__BVHManager && typeof window.__BVHManager.querySceneObjectBVH === 'function' && window.contents && window.contents.school && window.contents.school.boids && window.contents.school.boids.length) {
    const b = window.contents.school.boids[0];
    const hits = window.__BVHManager.querySceneObjectBVH(b.position.clone(), 2.0);
    console.log('scene BVH hits near boid0:', hits.length, hits.slice(0,5));
  } else {
    console.log('Scene-object BVH helper not available or no boids found.');
  }
})();
