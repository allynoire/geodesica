import * as THREE from 'three';
import { Line2 } from 'three/addons/lines/Line2.js'
import { LineGeometry } from 'three/addons/lines/LineGeometry.js'
import { LineMaterial } from 'three/addons/lines/LineMaterial.js'
import { QuadMesh } from 'three/webgpu';
import { MapControls } from 'three/addons/controls/MapControls.js';
import { degToRad } from 'three/src/math/MathUtils.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import GUI from 'lil-gui'
import { shaderDefine, shaderDefines } from './shaderutils';
import { CoordGrid2D } from './components/CoordGrid2D';
import { GeometryModel, GridType, Params } from './Params';
import * as Wythoff from './math/wythoff.js'

// Shader sources
import canvasVS from './shader/canvas.vert'
import wythoffFS from './shader/Wythoff.frag'

// Mathematical constants
const PI = Math.PI
const HALF_PI = PI / 2

// Layers
const GEOMETRY_LAYERS = {
    [GeometryModel.EuclideanPlane]: 1,
    [GeometryModel.SphericalStereo]: 2,
    [GeometryModel.HyperbolicDisk]: 3,
}

// DomElement
const container = document.getElementById('scene-container')
const resizeObserver = new ResizeObserver(resize)
resizeObserver.observe(container)
 
// Setup GL renderer
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(container.clientWidth, container.clientHeight);
renderer.setPixelRatio(window.devicePixelRatio)
container.appendChild(renderer.domElement);

// Setup label renderer
const labelRenderer = new CSS2DRenderer();
labelRenderer.setSize(container.clientWidth, container.clientHeight)
labelRenderer.domElement.style.position = 'absolute';
labelRenderer.domElement.style.top = '0px';
container.appendChild(labelRenderer.domElement);


// Setup scene and render loop
let renderRequested = false;
const params = new Params().tryLoad();
window.addEventListener('beforeunload', () => params.save())

const camera = new THREE.OrthographicCamera();
const scene = new THREE.Scene();
const controls = setupControls(camera, container);

init2DMode(camera, controls);
initGeometryModel(params.view.geometryModel, camera);


/**
 * 
 * @param {THREE.Camera} camera 
 * @param {HTMLElement} domElement 
 * @returns 
 */
function setupControls(camera, domElement) {
    const controls = new MapControls(camera, domElement);
    controls.zoomSpeed = 2;
    controls.dampingFactor = 1.
    controls.addEventListener('change', requestRender)
    return controls
}


/**
 * Initialize the camera and controls for 2D mode.
 * @param {THREE.OrthographicCamera} camera 
 * @param {MapControls} controls 
 */
function init2DMode(camera, controls) {
    // camera looking down from center
    camera.position.set(0, -1, 0);
    camera.rotation.set(HALF_PI, 0, 0);
    camera.zoom = 0.25

    controls.enablePan = true;
    controls.enableZoom = true;
    controls.enableRotate = false;
    controls.enableDamping = false;
    controls.zoomToCursor = true;
    controls.screenSpacePanning = true;
    controls.update()
}

/**
 * Initialize the camera and controls for 3D mode.
 * @param {THREE.PerspectiveCamera} camera 
 * @param {MapControls} controls 
 */
function init3DMode(camera, controls) {

    // camera looking at center from axis angle
    const dist = 5;
    const angle = degToRad(60)
    const axis = new THREE.Vector3(1, -1, 0).normalize()

    camera.position.set(0, 0, -dist)
    camera.position.applyAxisAngle(axis, angle)
    camera.lookAt(0, 0, 0)

    // controls.maxPolarAngle = degToRad(90 - 1);
    controls.minDistance = 1.1;
    controls.maxDistance = 100;

    controls.target.set(0, 2, 0);
    controls.enablePan = false;
    controls.enableZoom = true;
    controls.enableRotate = true;
    controls.enableDamping = true;
    controls.zoomToCursor = false;

    controls.update()
}

/**
 * 
 * @param {GeometryModel} model 
 * @param {THREE.Camera} camera 
 */
function initGeometryModel(model, camera) {
    const layer = GEOMETRY_LAYERS[model];
    if (layer == undefined) { 
        console.debug("Unknown geometry model: ", model)
        return
    }
    Object.values(GEOMETRY_LAYERS).forEach(layer => {
        camera.layers.disable(layer);
    });
    camera.layers.enable(layer);
}

const coordLabelElement = document.createElement('div');
coordLabelElement.classList.add('label', 'coord-label');

const coordLabel = new CSS2DObject(coordLabelElement);
coordLabel.center.set(0, 1)

container.addEventListener('mousemove', ev => {
    const mouse = new THREE.Vector3(
        ( ev.clientX / container.clientWidth ) * 2 - 1,
        0.0
        - ( ev.clientY / container.clientHeight ) * 2 + 1,
        1.0
    );

    mouse.applyMatrix4(camera.projectionMatrixInverse);
    mouse.applyMatrix4(camera.matrixWorld);

    const x = mouse.x;
    const y = mouse.z;

    coordLabel.element.innerText = `${x.toPrecision(2)} + ${y.toPrecision(2)}i`
    coordLabel.position.set(x, 0, y)
    labelRenderer.render(scene, camera)
})

scene.add(coordLabel);


const wythoffUniforms = {
    iterations: { value: 0 },
    pqr: { value: new THREE.Vector3() },
    generator: { value: new THREE.Vector2() }
};

const globalUniforms = {
    resolution: { value: new THREE.Vector2(0, 0) }
}

const coordGrid2D = new CoordGrid2D()
coordGrid2D.renderOrder = 4;
coordGrid2D.layers.set(1)

scene.add(coordGrid2D)

const eucView = createEucView();
const hypView = createHypView();
const sphView = createSphView();

scene.add(eucView);
scene.add(hypView);
scene.add(sphView);

const gui = createGUI();

syncWythoffParams(params.wythoff);
syncGridParams(params.grid)


function syncWythoffParams() {
    const { pqr, iterations, generator } = params.wythoff;
    
    const errors = Wythoff.validate(Object.values(pqr));

    errors.forEach(msg => console.warn(msg))

    if (params.view.autoselectModel) {
        const k = Wythoff.curvature(Object.values(pqr));
        let model = GeometryModel.EuclideanPlane;
        if (k < 0) { model = GeometryModel.HyperbolicDisk; }
        if (k > 0) { model = GeometryModel.SphericalStereo; }
        console.log(k, model)
        params.view.geometryModel = model;
        initGeometryModel(model, camera)
    }
    wythoffUniforms.iterations.value = iterations;
    wythoffUniforms.pqr.value.copy(pqr)
    wythoffUniforms.generator.value.copy(generator)
}

function syncGridParams(params) {
    coordGrid2D._gridType = params.type
    coordGrid2D._enableDomainColor = params.enableDomainColor
    coordGrid2D._cartesianStep.copy(params.cartesianStep)
    coordGrid2D._cartesianSubdivisions.copy(params.cartesianSubdivisions);
    coordGrid2D._polarStep.copy(params.polarStep)
    coordGrid2D._polarSubdivisions.copy(params.polarSubdivisions)
}

function createGUI() {
    const gui = new GUI();

    gui.onChange(() => {
        requestRender();
    })

    const viewGUI = gui.addFolder('View');
    
    viewGUI.add(params.view, "geometryModel")
        .name("Geometry Model")
        .options({
            EuclideanPlane: GeometryModel.EuclideanPlane,
            SphericalStereo: GeometryModel.SphericalStereo,
            HyperbolicDisk: GeometryModel.HyperbolicDisk
        })
        .listen(true)
        .onChange((value) => initGeometryModel(value, camera));

    viewGUI.add(params.view, 'autoselectModel');



    const wythoffGUI = gui.addFolder('Wythoff')
        .onChange(() => syncWythoffParams(params.wythoff));

    wythoffGUI.add(params.wythoff, 'iterations')
        .name("Iterations")

    gui_addVector(wythoffGUI, params.wythoff, 'pqr')
        .title("Wythoff Symbol")
        
    gui_addVector(wythoffGUI, params.wythoff, 'generator')    
        .title("Generator Point")

    const gridGUI = gui.addFolder('Grid')
        .onChange(() => syncGridParams(params.grid));

    gridGUI.add(params.grid, 'type')
        .name("Type")
        .options({
            Cartesian: GridType.Cartesian,
            Polar: GridType.Polar
        })

    gridGUI.add(params.grid, 'enableDomainColor')
        .name("Domain Color");

    gui_addVector(gridGUI, params.grid, 'cartesianSubdivisions')
        .title("Cartesian Subdivisions")
        .close();
        
    gui_addVector(gridGUI, params.grid, 'polarSubdivisions')
        .title("Polar Subdivisions")
        .close()   ;

    return gui;
}

function gui_addVector(gui, object, property) {
    const folder = gui.addFolder(property);
    const vector = object[property];
    const axes = ['x', 'y', 'z'].filter((axis) => axis in vector)

    for (const axis of axes) {
        folder.add(vector, axis)
    }

    return folder
}


function requestRender() {
    if (!renderRequested) {
        renderRequested = true
        requestAnimationFrame(render)
    }
}

function render(time) {
    renderRequested = false
    console.debug("Rendering")
    if (controls.enableDamping) {
        controls.update()
    }
    const sidebar = document.getElementById('sidebar')
    // sidebar.style.width = `${800 * (0.5 * Math.sin(time * 0.001) + 0.5)}px`  


    coordGrid2D.update(camera);

    renderer.render(scene, camera);
    labelRenderer.render(scene, camera);

}

function resize(entries) {
    
    const width = container.clientWidth;
    const height = container.clientHeight;
    
    if (camera instanceof THREE.PerspectiveCamera) {
        camera.aspect = width / height;
    }
    if (camera instanceof THREE.OrthographicCamera) {
        const a = Math.max(width, height)
        camera.left = -width / a
        camera.right = width / a
        camera.top = height / a
        camera.bottom = -height / a
    }

    const resolution = globalUniforms.resolution.value;

    camera.updateProjectionMatrix();

    renderer.setSize(width, height);
    renderer.getDrawingBufferSize(resolution)
    labelRenderer.setSize(width, height);

    console.debug(
        'Resizing:',
        `Client: (${width}, ${height}),`,
        `Buffer: (${resolution.x}, ${resolution.y})`)

    requestRender()
}

function createEucView() {

    const group = new THREE.Group();

    const wythoff_material = new THREE.RawShaderMaterial({
        vertexShader: canvasVS,
        fragmentShader: shaderDefine(wythoffFS, "EUCLIDEAN"),
        glslVersion: THREE.GLSL3,
        uniforms: {
            ...wythoffUniforms
        }
    });

    const wythoff_mesh = new QuadMesh(wythoff_material);
    wythoff_mesh.frustumCulled = false;
    wythoff_mesh.layers.set(GEOMETRY_LAYERS[GeometryModel.EuclideanPlane])
    group.add(wythoff_mesh);

    return group;
}

function createSphView() {
    const group = new THREE.Group();

    const wythoff_material = new THREE.RawShaderMaterial({
        vertexShader: canvasVS,
        fragmentShader: shaderDefine(wythoffFS, "SPHERICAL"),
        glslVersion: THREE.GLSL3,
        uniforms: {
            ...wythoffUniforms
        }
    });

    const wythoff_mesh = new QuadMesh(wythoff_material);
    wythoff_mesh.frustumCulled = false;
    wythoff_mesh.layers.set(GEOMETRY_LAYERS[GeometryModel.SphericalStereo])
    group.add(wythoff_mesh);

    return group
}

function createHypView() {
    const group = new THREE.Group();

    const wythoff_material = new THREE.RawShaderMaterial({
        vertexShader: canvasVS,
        fragmentShader: shaderDefine(wythoffFS, "HYPERBOLIC"),
        glslVersion: THREE.GLSL3,
        uniforms: {
            ...wythoffUniforms
        }
    });

    const wythoff_mesh = new QuadMesh(wythoff_material);
    wythoff_mesh.frustumCulled = false;
    wythoff_mesh.layers.set(GEOMETRY_LAYERS[GeometryModel.HyperbolicDisk]);
    group.add(wythoff_mesh);

    return group
}
