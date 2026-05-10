import * as THREE from 'three';

class MyVideoCylinder extends THREE.Object3D {
    constructor(app, videoPath, radius = 200, height = 100, repeats = 4) {
        super();
        this.app = app;

        // Create HTML video element
        this.video = document.createElement('video');
        this.video.src = videoPath;
        this.video.loop = true;
        this.video.muted = true;
        this.video.playsInline = true;
        this.video.crossOrigin = 'anonymous';
        
        // Add event listeners for debugging
        this.video.addEventListener('loadeddata', () => {
            console.log('✓ Cylinder video loaded:', videoPath);
            console.log('  Video dimensions:', this.video.videoWidth, 'x', this.video.videoHeight);
            console.log('  Ready state:', this.video.readyState);
        });
        
        this.video.addEventListener('error', (e) => {
            console.error('✗ Cylinder video error:', videoPath);
            console.error('  Error code:', this.video.error?.code);
            console.error('  Error message:', this.video.error?.message);
        });
        
        this.video.play().catch(e => console.warn('Cylinder video autoplay failed:', e));

        // Create video texture
        this.videoTexture = new THREE.VideoTexture(this.video);
        this.videoTexture.wrapS = THREE.RepeatWrapping;
        this.videoTexture.wrapT = THREE.ClampToEdgeWrapping;
        this.videoTexture.repeat.set(repeats, 1);
        this.videoTexture.format = THREE.RGBAFormat;
        this.videoTexture.minFilter = THREE.LinearFilter;
        this.videoTexture.magFilter = THREE.LinearFilter;

        const geometry = new THREE.CylinderGeometry(
            radius, radius, height, 64, 1, true
        );
        geometry.scale(-1, 1, 1); // flip normals

        const material = new THREE.MeshBasicMaterial({
            map: this.videoTexture,
            side: THREE.DoubleSide  // Changed from THREE.BackSide to show inside
        });

        const cylinder = new THREE.Mesh(geometry, material);
        cylinder.position.set(0, 0, 0);

        this.add(cylinder);
    }

    dispose() {
        if (this.video) {
            this.video.pause();
            this.video.src = '';
        }
        if (this.videoTexture) {
            this.videoTexture.dispose();
        }
    }
}

export { MyVideoCylinder };