import { GUI } from 'three/addons/libs/lil-gui.module.min.js';
import { MyApp } from './MyApp.js';
import { MyContents } from './MyContents.js';

/**
    This class customizes the gui interface for the app
*/
class MyGuiInterface  {

    /**
     * 
     * @param {MyApp} app The application object 
     */
    constructor(app) {
        this.app = app
        this.datgui =  new GUI();
        this.contents = null
    }

    /**
     * Set the contents object
     * @param {MyContents} contents the contents objects 
     */
    setContents(contents) {
        this.contents = contents
    }

    /**
     * Initialize the gui interface
     */
    init() {
        // add a folder to the gui interface for the box
        const boxFolder = this.datgui.addFolder( 'Box' );
        // note that we are using a property from the contents object 
        boxFolder.add(this.contents, 'boxMeshSize', 0, 10).name("size").onChange( () => { this.contents.rebuildBox() } );
        boxFolder.add(this.contents, 'boxEnabled', true).name("enabled");
        boxFolder.add(this.contents.boxDisplacement, 'x', -5, 5)
        boxFolder.add(this.contents.boxDisplacement, 'y', -5, 5)
        boxFolder.add(this.contents.boxDisplacement, 'z', -5, 5)
        boxFolder.open()
        
        const data = {  
            'diffuse color': this.contents.diffusePlaneColor,
            'specular color': this.contents.specularPlaneColor,
        };

        // adds a folder to the gui interface for the plane
        const planeFolder = this.datgui.addFolder( 'Plane' );
        planeFolder.addColor( data, 'diffuse color' ).onChange( (value) => { this.contents.updateDiffusePlaneColor(value) } );
        planeFolder.addColor( data, 'specular color' ).onChange( (value) => { this.contents.updateSpecularPlaneColor(value) } );
        planeFolder.add(this.contents, 'planeShininess', 0, 1000).name("shininess").onChange( (value) => { this.contents.updatePlaneShininess(value) } );
        planeFolder.open();

        // adds a folder to the gui interface for the camera
        const cameraFolder = this.datgui.addFolder('Camera')
        cameraFolder.add(this.app, 'activeCameraName', [ 'Perspective1', 'Perspective2', 'Left', 'Right', 'Top', 'Front', 'Back' ] ).name("active camera");
        // note that we are using a property from the app 
        cameraFolder.add(this.app.activeCamera.position, 'x', 0, 10).name("x coord")
        cameraFolder.open()

        // adds a folder to the gui interface for the  directional light
        const directionalLightFolder = this.datgui.addFolder('Directional Light');
        const directionalLightData = {color: this.contents.directionalLight.color.getHex()};
        directionalLightFolder.addColor(directionalLightData, 'color').name("color").onChange((value) => {this.contents.directionalLight.color.set(value);});
        directionalLightFolder.add(this.contents.directionalLight, 'intensity', 0, 100).name("intensity");
        directionalLightFolder.add(this.contents.directionalLight.position, 'y', 0, 30).name("position Y");
        directionalLightFolder.add(this.contents.directionalLight.target.position, 'y', -5, 30).name("target Y");
        directionalLightFolder.add(this.contents.directionalLight, 'visible', true).name("visible");
        directionalLightFolder.open();

        // adds a folder to the gui interface for the spot light
        const spotlightFolder = this.datgui.addFolder('Spotlight');
        const spotlightData = {color: this.contents.spotLight.color.getHex()};
        const angleData = { angleDegrees: this.contents.spotLight.angle * 180 / Math.PI };
        const penumbraData = { penumbraPercent: this.contents.spotLight.penumbra * 100 };
        spotlightFolder.addColor(spotlightData, 'color').name("color").onChange((value) => {this.contents.spotLight.color.set(value);});
        spotlightFolder.add(this.contents.spotLight, 'intensity', 0, 100).name("intensity");
        spotlightFolder.add(this.contents.spotLight, 'distance', 0, 50).name("limit distance");
        spotlightFolder.add(angleData, 'angleDegrees', 0, 90).name("angle (degrees)").onChange((value) => { this.contents.spotLight.angle = value * Math.PI / 180; });        
        spotlightFolder.add(penumbraData, 'penumbraPercent', 0, 100).name("penumbra (%)").onChange((value) => { this.contents.spotLight.penumbra = value / 100; });
        spotlightFolder.add(this.contents.spotLight, 'decay', 0, 2).name("decay");
        spotlightFolder.add(this.contents.spotLight.position, 'y', 0, 30).name("position Y");
        spotlightFolder.add(this.contents.spotLight.target.position, 'y', -5, 30).name("target Y");
        spotlightFolder.add(this.contents.spotLight, 'visible', true).name("visible");
        spotlightFolder.open();

        // Adds a folder to the gui interface for the window texture wrapping
        // const windowFolder = this.datgui.addFolder('Window Texture');
        // const wrapOptions = ['Clamp', 'Repeat'];
        // const windowSettings = { wrapMode: 'Clamp' }; // default
        // windowFolder.add(windowSettings, 'wrapMode', wrapOptions).name('repeat mode').onChange((value) => {this.contents.setWindowWrapMode(value);});
        // windowFolder.open();
    }
}

export { MyGuiInterface };