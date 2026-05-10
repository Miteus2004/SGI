import * as THREE from 'three';

/**
 * This class creates objects with video textures
 */
class MyVideoScreen extends THREE.Object3D {
    constructor(app, videoPath, xPosition, yPosition, zPosition, width = 4, height = 3) {
        super();
        this.app = app;
        this.type = 'Group';

        // Create video element
        this.video = document.createElement('video');
        this.video.src = videoPath;
        this.video.loop = true;
        this.video.muted = true;
        this.video.playsInline = true;
        this.video.autoplay = true;
        
        // Start playing
        this.video.play().catch(e => console.warn('Video autoplay failed:', e));

        // Create video texture
        this.videoTexture = new THREE.VideoTexture(this.video);
        this.videoTexture.minFilter = THREE.LinearFilter;
        this.videoTexture.magFilter = THREE.LinearFilter;
        this.videoTexture.format = THREE.RGBAFormat;

        // Create screen mesh (flat plane)
        const screenGeometry = new THREE.PlaneGeometry(width, height);
        const screenMaterial = new THREE.MeshBasicMaterial({
            map: this.videoTexture,
            side: THREE.DoubleSide
        });
        this.screenMesh = new THREE.Mesh(screenGeometry, screenMaterial);
        
        // Create frame around screen
        const frameGeometry = new THREE.BoxGeometry(width + 0.2, height + 0.2, 0.1);
        const frameMaterial = new THREE.MeshPhongMaterial({ color: 0x222222 });
        this.frame = new THREE.Mesh(frameGeometry, frameMaterial);
        this.frame.position.z = -0.1;

        const screenGroup = new THREE.Group();
        screenGroup.add(this.frame);
        screenGroup.add(this.screenMesh);
        screenGroup.position.set(xPosition, yPosition, zPosition);
        
        this.add(screenGroup);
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

MyVideoScreen.prototype.isGroup = true;

export { MyVideoScreen };