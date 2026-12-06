import * as THREE from 'three';
import { Line2 } from 'three/addons/lines/Line2.js'
import { LineGeometry } from 'three/addons/lines/LineGeometry.js'
import { LineMaterial } from 'three/addons/lines/LineMaterial.js'

import GUI from 'lil-gui'

import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { QuadMesh } from 'three/webgpu';
import { DragControls } from 'three/addons/controls/DragControls.js';

import canvasVS from './shader/canvas.vert'
import gridFS from './shader/grid2.frag'
import testFS from './shader/test.frag'


const container = document.getElementById('scene-container')


const resizeObserver = new ResizeObserver(resize)
resizeObserver.observe(container)

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(75, container.clientWidth / container.clientHeight, 0.1, 1000);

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

// const controls = new DragControls(camera, labelRenderer.domElement);
// controls.addEventListener('change', requestRender)
const controls = new OrbitControls(camera, labelRenderer.domElement);
controls.minDistance = 1;
controls.maxDistance = 100;
controls.enablePan = true;
controls.enableDamping = true;
controls.addEventListener('change', requestRender)

const geometry = new THREE.BoxGeometry(1, 1, 1);
const material = new THREE.MeshBasicMaterial({ color: 0x00ff00 });
const cube = new THREE.Mesh(geometry, material);
scene.add(cube);

const label = new CSS2DObject(createLabel("hello"));
label.position.set(0.5, 0.5, 0.5);
label.center.set(0, 0)
cube.add(label)


const globalUniforms = {
    resolution: { value: new THREE.Vector2(0, 0) }
}

const gridMaterial = new THREE.RawShaderMaterial({
    vertexShader: canvasVS,
    fragmentShader: gridFS,
    glslVersion: THREE.GLSL3,
    uniforms: {
        invProjectionMatrix: { value: camera.projectionMatrixInverse },
        invViewMatrix: { value: camera.matrixWorld },
        uResolution: globalUniforms.resolution,
        projectionMatrix: { value: camera.projectionMatrix },
        viewMatrix: { value: camera.matrixWorldInverse }
    }
    // wireframe: true
})

const gridMaterial2 = new THREE.MeshBasicMaterial({
    color: 0x11ffff
    
});

const grid = new QuadMesh(gridMaterial);
scene.add(grid)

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
scene.add(line2)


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

scene.add(points)

camera.position.z = 5;

let renderRequested = false


const gui = new GUI()
const params = {
    lineColor: 0xff0000
}
gui.addColor(params, "lineColor")
    .onChange((value) => line2Material.color.set(value))

gui.onChange(requestRender)


requestRender()

function requestRender() {
    if (!renderRequested) {
        renderRequested = true
        requestAnimationFrame(render)
    }
}

function render(time) {
    renderRequested = false
    console.log("render")
    controls.update()
    const sidebar = document.getElementById('sidebar')
    // sidebar.style.width = `${800 * (0.5 * Math.sin(time * 0.001) + 0.5)}px`  

    renderer.render(scene, camera);
    labelRenderer.render(scene, camera);

}

function resize(entries) {

    const width = container.clientWidth;
    const height = container.clientHeight;

    globalUniforms.resolution.value.set(width, height)

    camera.aspect = width / height;

    camera.updateProjectionMatrix();

    renderer.setSize(width, height);

    labelRenderer.setSize(width, height);

    requestRender()
}

function createLabel(text) {
    const div = document.createElement('div');
    div.className = 'label';
    div.textContent = text;
    div.style.backgroundColor = 'transparent';
    return div
}

