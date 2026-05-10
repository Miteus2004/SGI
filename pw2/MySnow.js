import * as THREE from "three";


class MySnow extends THREE.Object3D {
  constructor() {
    super();
    // Particle system parameters
    const count = 10000;
    const areaX = 120;
    const areaY = 60;
    const areaZ = 120;

    const positions = new Float32Array(count * 3);
    const velocities = new Float32Array(count);
    const baseX = new Float32Array(count);
    const baseZ = new Float32Array(count);
    const swayPhaseX = new Float32Array(count);
    const swayPhaseZ = new Float32Array(count);
    const swaySpeedX = new Float32Array(count);
    const swaySpeedZ = new Float32Array(count);
    const swayAmpX = new Float32Array(count);
    const swayAmpZ = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      const ix = i * 3;
      positions[ix + 0] = areaX * Math.random() - areaX / 2; // x
      positions[ix + 1] = areaY * Math.random(); // y
      positions[ix + 2] = areaZ * Math.random() - areaZ / 2; // z

      baseX[i] = positions[ix + 0];
      baseZ[i] = positions[ix + 2];
      // randomize initial sway phase, speed and amplitude
      swayPhaseX[i] = Math.random() * Math.PI * 2;
      swayPhaseZ[i] = Math.random() * Math.PI * 2;
      swaySpeedX[i] = 0.5 + Math.random() * 1.2; // radians/sec
      swaySpeedZ[i] = 0.3 + Math.random() * 1.0;
      swayAmpX[i] = 0.1 + Math.random() * 1.0; // horizontal amplitude
      swayAmpZ[i] = 0.1 + Math.random() * 1.0;

      // Downward speed (units per second)
      velocities[i] = - (0.1 + Math.random() * 1.0);
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3).setUsage(THREE.DynamicDrawUsage));

    this.count = count;
    this.areaY = areaY;
    this.areaX = areaX;
    this.areaZ = areaZ;
    this.geometry = geometry;
    this.positions = positions;
    this.velocities = velocities;
    this.baseX = baseX;
    this.baseZ = baseZ;
    this.swayPhaseX = swayPhaseX;
    this.swayPhaseZ = swayPhaseZ;
    this.swaySpeedX = swaySpeedX;
    this.swaySpeedZ = swaySpeedZ;
    this.swayAmpX = swayAmpX;
    this.swayAmpZ = swayAmpZ;

    this.materials = this.buildMaterials();
    // Single Points object for all particles
    this.points = new THREE.Points(geometry, this.materials[0]);
    this.add(this.points);
  }

  buildMaterials() {
    const textureLoader = new THREE.TextureLoader();
    const sprite1 = textureLoader.load("textures/disc.png");

    const size = 0.12;
    const mat = new THREE.PointsMaterial({
      size: size,
      map: sprite1,
      blending: THREE.AdditiveBlending,
      depthTest: true,
      transparent: true,
      opacity: 0.3,
    });

    return [mat];
  }

  getMaterials() {
    return this.materials;
  }

  // deltaTime in seconds
  update(deltaTime) {
    if (!this.geometry) return;
    const posAttr = this.geometry.attributes.position;
    const arr = posAttr.array;

    for (let i = 0; i < this.count; i++) {
      const ix = i * 3;
      // advance sway phases
      this.swayPhaseX[i] += this.swaySpeedX[i] * deltaTime;
      this.swayPhaseZ[i] += this.swaySpeedZ[i] * deltaTime;

      // apply horizontal sway relative to base positions
      arr[ix + 0] = this.baseX[i] + Math.sin(this.swayPhaseX[i]) * this.swayAmpX[i];
      arr[ix + 2] = this.baseZ[i] + Math.sin(this.swayPhaseZ[i]) * this.swayAmpZ[i];

      // update vertical position
      arr[ix + 1] += this.velocities[i] * deltaTime;

      // If below ground (y <= 0), respawn at top with new x,z
      if (arr[ix + 1] <= 0) {
        arr[ix + 1] = 60;
        this.baseX[i] = (Math.random() * this.areaX) - this.areaX / 2;
        this.baseZ[i] = (Math.random() * this.areaZ) - this.areaZ / 2;
        // set current x/z from the new base plus existing sway
        arr[ix + 0] = this.baseX[i] + Math.sin(this.swayPhaseX[i]) * this.swayAmpX[i];
        arr[ix + 2] = this.baseZ[i] + Math.sin(this.swayPhaseZ[i]) * this.swayAmpZ[i];
      }
    }

    posAttr.needsUpdate = true;
  }
}
export { MySnow };
