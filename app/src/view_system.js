import * as THREE from 'three';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { QuadMesh } from 'three/webgpu';
import { MapControls } from 'three/addons/controls/MapControls.js';
import { degToRad } from 'three/src/math/MathUtils.js';

export class ViewSystem {
    /**
     * 
     * @param {HTMLElement} domElement 
     */
    constructor(domElement) {

        this.domElement = domElement;
        
        // initialize resize observer
        this.resizeObserver = new ResizeObserver(() => this.resize());
        resizeObserver.observe(domElement);

        // initialize renderer
        this.renderer = new THREE.WebGLRenderer({ antialias: true });
        this.renderer.setSize(
            domElement.clientWidth,
            domElement.clientHeight
        );
        this.renderer.setPixelRatio(window.devicePixelRatio);
        domElement.appendChild(this.renderer.domElement);

        // initialize lable renderer
        this.labelRenderer = new CSS2DRenderer();
        this.labelRenderer.setSize(
            domElement.clientWidth, 
            domElement.clientHeight
        );
        this.labelRenderer.domElement.style.position = 'absolute';
        this.labelRenderer.domElement.style.top = '0px';
        domElement.appendChild(labelRenderer.domElement);

        // initialize cameras
        this.orthoCamera = new THREE.OrthographicCamera()
        this.perspectiveCamera = new THREE.PerspectiveCamera() 
        this.activeCamera = this.orthoCamera

        // initialize controls
        this.controls = new MapControls(this.activeCamera, domElement)


        this.renderRequested = false


    }

    resize() {
        console.log("resizing")
    
        const width = this.domElement.clientWidth;
        const height = this.domElement.clientHeight;
    
        globalUniforms.resolution.value.set(width, height)
    
        if (camera instanceof THREE.PerspectiveCamera) {
            camera.aspect = width / height;
        }
        if (camera instanceof THREE.OrthographicCamera) {
            const a = width / height
            camera.left = -a
            camera.right = a
            camera.top = 1
            camera.bottom = -1
        }
    
        camera.updateProjectionMatrix();
    
        renderer.setSize(width, height);
    
        labelRenderer.setSize(width, height);
    
        requestRender()
    }
    
    setupEuclideanView(layer) {

        

    }
}