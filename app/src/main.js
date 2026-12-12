import * as THREE from 'three';
import { Line2 } from 'three/addons/lines/Line2.js'
import { LineGeometry } from 'three/addons/lines/LineGeometry.js'
import { LineMaterial } from 'three/addons/lines/LineMaterial.js'

import GUI from 'lil-gui'

import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { QuadMesh } from 'three/webgpu';
import { MapControls } from 'three/addons/controls/MapControls.js';
import { clamp, degToRad } from 'three/src/math/MathUtils.js';

import canvasVS from './shader/canvas.vert'
import testFS from './shader/test.frag'
import geometryVS from './shader/geometry.vert'
import surfaceVS from './shader/surface.vert'
import debugFS from './shader/debug.frag'
import wythoffEucFS from './shader/wythoff_euc.frag'
import wythoffHypFS from './shader/wythoff_hyp.frag'
import wythoffSphFS from './shader/wythoff_sph.frag'
import mapSphFS from './shader/map_sph.frag'
import { cos, sin } from 'three/tsl';
import { contain } from 'three/src/extras/TextureUtils.js';
import { shaderDefine } from './shaderutils';
import { getGroundProjectedNormal } from 'three/examples/jsm/tsl/utils/GroundedSkybox.js';
import { CoordGrid2D } from './components/CoordGrid2D';

const PI = Math.PI
const HALF_PI = PI / 2

// const LAYER_DEFAULT = 1;
const LAYER_EUC_VIEW = 2;
const LAYER_SPH_VIEW = 3;
const LAYER_HYP_VIEW = 4;



const container = document.getElementById('scene-container')


const resizeObserver = new ResizeObserver(resize)
resizeObserver.observe(container)

const scene = new THREE.Scene();



const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(container.clientWidth, container.clientHeight);
// renderer.setAnimationLoop(render);
renderer.setPixelRatio(window.devicePixelRatio)

container.appendChild(renderer.domElement);

const labelRenderer = new CSS2DRenderer();
labelRenderer.setSize(container.clientWidth, container.clientHeight)
labelRenderer.domElement.style.position = 'absolute';
labelRenderer.domElement.style.top = '0px';
container.appendChild(labelRenderer.domElement);

let renderRequested = false


const camera = new THREE.OrthographicCamera()
camera.layers.disableAll();
camera.layers.enable(0)
camera.layers.enable(LAYER_EUC_VIEW)
// const camera = new THREE.PerspectiveCamera();

const controls = setupControls(camera, container);
// 
// init3DMode(camera, controls)
init2DMode(camera, controls)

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


const wythoff_uniforms = {
    iterations: { value: 10 },
    pqr: { value: new THREE.Vector3(2, 3, 4) },
    generator: { value: new THREE.Vector2(0, 0) }
};


const sphere_geometry = new THREE.SphereGeometry(1, 64, 32);
const sphere_material = new THREE.RawShaderMaterial({
    vertexShader: surfaceVS,
    fragmentShader: shaderDefine(wythoffSphFS, "SURFACE_SPHERE"),
    glslVersion: THREE.GLSL3,
    uniforms: {
        ...wythoff_uniforms
    },
})
const sphere_map_material = new THREE.RawShaderMaterial({
    vertexShader: surfaceVS,
    fragmentShader: shaderDefine(mapSphFS, "SURFACE_SPHERE"),
    glslVersion: THREE.GLSL3
})
const sphere = new THREE.Mesh(sphere_geometry, sphere_material);
sphere.translateY(2);
sphere.rotateOnWorldAxis(new THREE.Vector3(1, 0, 0), -HALF_PI)


const map_uniforms = {
    sampler: { value: new THREE.Texture() }
}

const loader = new THREE.TextureLoader();
const map_texture = loader.loadAsync("./assets/bluemarble.jpg")
    .then(value => {
        map_uniforms.sampler.value = value
    })
console.log(map_texture)



const sphere_outline_material = new THREE.MeshBasicMaterial({
    color: 0xff0000,
    depthWrite: false,
    depthTest: false
});

const globalUniforms = {
    resolution: { value: new THREE.Vector2(0, 0) }
}


sphere.renderOrder = 2;
const sphere_outline = new THREE.Mesh(sphere_geometry, sphere_outline_material);



sphere_outline.scale.addScalar(0.1);
sphere_outline.renderOrder = 1;
sphere.add(sphere_outline)
// scene.add(sphere);


const coordGrid2D = new CoordGrid2D()
coordGrid2D.renderOrder = 4;
coordGrid2D.layers.set(1)

scene.add(coordGrid2D)
// scene.add(coordGrid)

const geometry = new THREE.BoxGeometry(1, 1, 1);
const material = new THREE.MeshBasicMaterial({ color: 0x00ff00 });
const cube = new THREE.Mesh(geometry, material);
cube.scale.setScalar(0.1)
// scene.add(cube);

// const label = new CSS2DObject(createLabel("hello"));
// label.position.set(0.5, 0.5, 0.5);
// label.center.set(0, 0)
// cube.add(label)




// const lineMaterial = new THREE.LineBasicMaterial({ color: 0x00fff })

// const points = [];
// points.push( new THREE.Vector3( - 10, 0, 0 ) );
// points.push( new THREE.Vector3( 0, 10, 0 ) );
// points.push( new THREE.Vector3( 10, 0, 0 ) );

// const pointsGeometry = new THREE.BufferGeometry().setFromPoints( points );

// const line = new THREE.Line(pointsGeometry, lineMaterial)

const line2Geometry = new LineGeometry();
line2Geometry.setFromPoints([
    new THREE.Vector3(-1, 0, -1),
    new THREE.Vector3(-1, 0, 1),
    new THREE.Vector3(1, 0, 1),
    new THREE.Vector3(1, 0, -1),
])

const line2Material = new LineMaterial({
    color: 0x00aaff,
    linewidth: 2,
    // wireframe: true
})

const line2 = new Line2(line2Geometry, line2Material)
line2.computeLineDistances();
// scene.add(line2)


const pointsMaterial = new THREE.PointsMaterial({
    color: 0xff0000,
    size: 4,

    sizeAttenuation: false
})

const pointsGeometry = new THREE.BufferGeometry()
pointsGeometry.setFromPoints([
    new THREE.Vector3(-1, 0, -1),
    new THREE.Vector3(-1, 0, 1),
    new THREE.Vector3(1, 0, 1),
    new THREE.Vector3(1, 0, -1),
])

const points = new THREE.Points(pointsGeometry, pointsMaterial)

// scene.add(points)



const planeSize = 1000;
const planeGeometry = new THREE.PlaneGeometry(planeSize, planeSize)



const plane_wythoff_material = new THREE.RawShaderMaterial({
    vertexShader: surfaceVS,
    fragmentShader: wythoffSphFS,
    uniforms: {
        ...wythoff_uniforms
    },
    glslVersion: THREE.GLSL3
    // uniforms: {
    //     viewMatrix: { value: camera.matrix },
    //     projectionMatrix: { value: camera.projectionMatrix },
    // }
})

const plane_map_material = new THREE.RawShaderMaterial({
    vertexShader: surfaceVS,
    fragmentShader: mapSphFS,
    glslVersion: THREE.GLSL3,
    uniforms: {
        ...map_uniforms
    }
})

const plane = new THREE.Mesh(planeGeometry, plane_wythoff_material)
plane.rotateX(-HALF_PI)
// scene.add(plane)


const fsqMaterial = new THREE.RawShaderMaterial({
    vertexShader: canvasVS,
    fragmentShader: wythoffHypFS,
    uniforms: {
        ...wythoff_uniforms
    },
    glslVersion: THREE.GLSL3
})
const fsq = new QuadMesh(fsqMaterial)
// scene.add(fsq)



const eucView = createEucView();
const hypView = createHypView();
const sphView = createSphView();

scene.add(eucView);
scene.add(hypView);
scene.add(sphView);





const gui = new GUI();

const params = {
    lineColor: 0xff0000,
    activeLayer: LAYER_EUC_VIEW,

}

gui.add(params, "activeLayer")
    .onChange(value => {
        camera.layers.disableAll()
        camera.layers.enable(0)
        camera.layers.enable(value)
        requestRender()
    })

gui.addColor(params, "lineColor")
    .onChange((value) => line2Material.color.set(value))


gui.add(wythoff_uniforms.iterations, "value").name("Iterations")
    .onChange(requestRender)

gui_addVector(gui, wythoff_uniforms.pqr.value, "pqr")
    .onChange(requestRender)


function gui_addVector(gui, vector, name) {
    const folder = gui.addFolder(name)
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
    console.log("render")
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
    console.log("resizing")

    const width = container.clientWidth;
    const height = container.clientHeight;

    console.log(`display size: (${width}, ${height})`)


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

    camera.updateProjectionMatrix();

    renderer.setSize(width, height);
    renderer.getDrawingBufferSize(globalUniforms.resolution.value)
    labelRenderer.setSize(width, height);

    requestRender()
}

/**
 * 
 * @param {THREE.OrthographicCamera} camera 
 * @returns 
 */
function getVisibleBounds(camera) {

    const halfWidth = (camera.right - camera.left) / (2 * camera.zoom);
    const halfHeight = (camera.top - camera.bottom) / (2 * camera.zoom);

    const centerX = camera.position.x + (camera.left + camera.right) / (2 * camera.zoom);
    const centerZ = camera.position.z + (camera.top + camera.bottom) / (2 * camera.zoom);

    return {
        minX: centerX - halfWidth,
        maxX: centerX + halfWidth,
        minZ: centerZ - halfHeight,
        maxZ: centerZ + halfHeight,
        width: halfWidth * 2,
        height: halfHeight * 2,
    };
}


function createLabelElement() {
    const div = document.createElement('div');
    div.className = 'label';
    div.style.backgroundColor = 'transparent';
    return div
}




function createEucView() {

    const group = new THREE.Group();

    const wythoff_material = new THREE.RawShaderMaterial({
        vertexShader: canvasVS,
        fragmentShader: wythoffEucFS,
        glslVersion: THREE.GLSL3,
        uniforms: {
            ...wythoff_uniforms
        }
    });

    const wythoff_mesh = new QuadMesh(wythoff_material);
    wythoff_mesh.frustumCulled = false;
    wythoff_mesh.layers.set(LAYER_EUC_VIEW)
    group.add(wythoff_mesh);

    return group;
}

function createSphView() {
    const group = new THREE.Group();

    const wythoff_material = new THREE.RawShaderMaterial({
        vertexShader: canvasVS,
        fragmentShader: wythoffSphFS,
        glslVersion: THREE.GLSL3,
        uniforms: {
            ...wythoff_uniforms
        }
    });

    const wythoff_mesh = new QuadMesh(wythoff_material);
    wythoff_mesh.frustumCulled = false;
    wythoff_mesh.layers.set(LAYER_SPH_VIEW);
    group.add(wythoff_mesh);

    return group
}

function createHypView() {
    const group = new THREE.Group();

    const wythoff_material = new THREE.RawShaderMaterial({
        vertexShader: canvasVS,
        fragmentShader: wythoffHypFS,
        glslVersion: THREE.GLSL3,
        uniforms: {
            ...wythoff_uniforms
        }
    });

    const wythoff_mesh = new QuadMesh(wythoff_material);
    wythoff_mesh.frustumCulled = false;
    wythoff_mesh.layers.set(LAYER_HYP_VIEW);
    group.add(wythoff_mesh);

    return group
}

