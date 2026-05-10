import * as THREE from "three";

/**
     * @param {MyApp} app the application object
     * @param {number} point the position of the sand puff
     * @param {number} normal the normal vector of the surface at the sand puff position
     * @param {Object} options additional options for the sand puff
     */
class MySandPuff extends THREE.Object3D {
  constructor(app, point, normal, options) {
    super();
    options = options || {};
    // particle cloud params
    this.app = app;
    this.duration = options.duration || 3.0; // seconds
    this.life = 0;
    this.count = options.count || 530;
    this.radius = options.radius || 0.25; // spawn radius around point
    this.speed= options.speed || 0.8;
    this.size = options.size || 0.08;
    this.gravity = options.gravity || -0.2;
    this.fadeDuration = options.fadeDuration !== undefined ? options.fadeDuration : 1.0; // seconds to fade after duration
    this.color = options.color || 0x8fb7a8;

    // buffers
    const positions = new Float32Array(this.count * 3);
    const velocities = new Float32Array(this.count * 3);
    const ages = new Float32Array(this.count);

    // hemisphere emission oriented by surface normal
    const upVec = (normal && normal.length() > 0) ? normal.clone().normalize() : new THREE.Vector3(0, 1, 0);
    const quat = new THREE.Quaternion();
    quat.setFromUnitVectors(new THREE.Vector3(0, 1, 0), upVec);

    for (let i = 0; i < this.count; i++) {
      const ix = i * 3;
      const u = Math.random();
      const phi = Math.random() * Math.PI * 2.0;
      const z = u;
      const r = Math.sqrt(Math.max(0, 1.0 - z * z));
      const lx = Math.cos(phi) * r;
      const ly = z;
      const lz = Math.sin(phi) * r;
      let dir = new THREE.Vector3(lx, ly, lz);
      dir.applyQuaternion(quat);

      // spawn position
      const angle = Math.random() * Math.PI * 2.0;
      const rr = Math.random() * this.radius;
      positions[ix + 0] = point.x + Math.cos(angle) * rr;
      positions[ix + 1] = point.y + 1.0 + (Math.random() - 0.5) * 0.02;
      positions[ix + 2] = point.z + Math.sin(angle) * rr;

      // initial velocity
      velocities[ix + 0] = dir.x * this.speed;
      velocities[ix + 1] = dir.y * this.speed;
      velocities[ix + 2] = dir.z * this.speed;

      ages[i] = 0.0;
    }

    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3).setUsage(THREE.DynamicDrawUsage));
    geom.setAttribute('aAge', new THREE.Float32BufferAttribute(ages, 1).setUsage(THREE.DynamicDrawUsage));

    const textureLoader = new THREE.TextureLoader();
    const sprite1 = textureLoader.load("textures/disc.png");

    const mat = new THREE.PointsMaterial({
      color: this.color,
      size: this.size,
      map: sprite1,
      blending: THREE.AdditiveBlending,
      depthTest: true,
      transparent: true,
      opacity: 0.7,
    });

    this._positions = positions;
    this._velocities = velocities;
    this._ages = ages;
    this.geometry = geom;
    this.material = mat;

    this.points = new THREE.Points(geom, mat);
    this.points.frustumCulled = false;
    this.add(this.points);
  }

  // deltaTime in seconds
  update(deltaTime) {
    // Advance particle ages, positions, and fade
    this.life += deltaTime;
    const posAttr = this.geometry.attributes.position;
    const ageAttr = this.geometry.attributes.aAge;
    const posArr = posAttr.array;
    const velArr = this._velocities;
    const ageArr = ageAttr.array;
    // get terrain Y if available
    const terrainY = (this.app && this.app.contents && this.app.contents.terrain && this.app.contents.terrain.position && typeof this.app.contents.terrain.position.y === 'number') ? this.app.contents.terrain.position.y : -0.8;

    for (let i = 0; i < this.count; i++) {
      const ix = i * 3;
      ageArr[i] += deltaTime;

      // integrate velocity with gravity
      velArr[ix + 1] += this.gravity * deltaTime;

      // update position
      posArr[ix + 0] += velArr[ix + 0] * deltaTime;
      posArr[ix + 1] += velArr[ix + 1] * deltaTime;
      posArr[ix + 2] += velArr[ix + 2] * deltaTime;

      // landing detection
      const groundY = terrainY + 1;
      if (posArr[ix + 1] <= groundY) {
        posArr[ix + 1] = groundY;
        // damp horizontal motion
        velArr[ix + 0] *= 0.2;
        velArr[ix + 2] *= 0.2;
        // zero vertical velocity
        velArr[ix + 1] = 0;
      } else {
        // apply small air drag to slow velocities while airborne
        velArr[ix + 0] *= 0.995;
        velArr[ix + 1] *= 0.998;
        velArr[ix + 2] *= 0.995;
      }
    }

    posAttr.needsUpdate = true;
    ageAttr.needsUpdate = true;

    // handle overall puff fading and disposal
    if (this.life < this.duration) {
      if (this.material) this.material.opacity = 1.0;
    } else {
      const t = this.life - this.duration;
      if (t >= this.fadeDuration) {
        this.dispose();
      } else {
        const fade = 1.0 - (t / this.fadeDuration);
        if (this.material) this.material.opacity = Math.max(0.0, fade);
      }
    }
  }

  dispose() {
    try {
      if (this.points) {
        if (this.geometry) this.geometry.dispose && this.geometry.dispose();
        if (this.material) this.material.dispose && this.material.dispose();
        if (this.parent) this.parent.remove(this);
      }
    } catch (e) {
      // ignore
    }
  }
}
export { MySandPuff };
