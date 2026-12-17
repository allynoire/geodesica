import * as THREE from 'three'
import { CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';

import canvasVS from '../shader/canvas.vert'
import gridFS from '../shader/CoordGrid2D.frag'
import { getVisibleBounds } from '../utils';
import { clamp } from 'three/src/math/MathUtils.js';

const LABEL_COUNT = 100;
const GRID_TYPE_CARTESIAN = 0;
const GRID_TYPE_POLAR = 1;
const GRID_COLOR = new THREE.Color(0xafafaf);

// enum GridType {
//     Cartesian = 0,
//     Polar = 1,
// }

export class CoordGrid2D extends THREE.Group {

    // private _gridType: GridType = GridType.Cartesian
    // public get gridType() { return this._gridType }
    // public set gridType(value) { this._gridType = value }

    constructor() {
        super();

        const geometry = new THREE.PlaneGeometry(2, 2, 1, 1);
        const uniforms = {
            majorStep: { value: new THREE.Vector2() },
            minorStep: { value: new THREE.Vector2() },
            gridColor: { value: new THREE.Vector4()},
            gridType: { value: GRID_TYPE_CARTESIAN },
        };
        const material = new THREE.RawShaderMaterial({
            vertexShader: canvasVS,
            fragmentShader: gridFS,
            glslVersion: THREE.GLSL3,
            transparent: true,
            uniforms
        });

        const mesh = new THREE.Mesh(geometry, material)
        mesh.frustumCulled = false

        const labels = Array.from({ length: LABEL_COUNT }, createAxisLabel);

        this.add(mesh);
        this.add(...labels);
        this._labels = labels;
        this._mesh = mesh;
        this._uniforms = uniforms;

        this._gridType = GRID_TYPE_POLAR;
        this._enableDomainColor = true
        this._cartesianStep = new THREE.Vector2(1, 1);
        this._cartesianSubdivisions = new THREE.Vector2(5, 5);
        this._polarStep = new THREE.Vector2(1, Math.PI * 0.5);
        this._polarSubdivisions = new THREE.Vector2(1, 3);
    }

    dispose() {
        this._mesh.dispose()
        this._labels.forEach(label => label.dispose())
        this.removeFromParent()
    }

    update(camera) {
        if (camera instanceof THREE.OrthographicCamera) {
            const bounds = getVisibleBounds(camera);
            const span = Math.max(bounds.width, bounds.height)

            const step = getStep(span, 10);
            // let step;
            let majorStep;
            let minorStep;
            
            switch (this._gridType) {
            case GRID_TYPE_CARTESIAN:
                // step = new THREE.Vector2(
                //     getStep(span * this._cartesianStep.x, 10 * ),
                //     getStep(span * this._cartesianStep.x, 10 * )
                // );
                majorStep = this._uniforms.majorStep.value;
                minorStep = this._uniforms.minorStep.value;
                majorStep.copy(this._cartesianStep).multiplyScalar(step);
                minorStep.copy(majorStep).divide(this._cartesianSubdivisions);
                this._updateLabels(
                    majorStep.x,
                    majorStep.y,
                    bounds.minX,
                    bounds.minZ,
                    bounds.maxX,
                    bounds.maxZ
                )
                break;
                
            case GRID_TYPE_POLAR:
                majorStep = this._uniforms.majorStep.value;
                minorStep = this._uniforms.minorStep.value;
                majorStep.copy(this._polarStep).multiply({x: step, y: 1.0});
                minorStep.copy(majorStep).divide(this._polarSubdivisions);
                this._updateLabels(
                    majorStep.x,
                    majorStep.x,
                    bounds.minX,
                    bounds.minZ,
                    bounds.maxX,
                    bounds.maxZ
                )
                break;
            } 
            this._uniforms.gridType.value = this._gridType;
            this._uniforms.gridColor.value.set(
                ...GRID_COLOR, 
                this._enableDomainColor ? 0.0 : 1.0
            )
            
        }
    }

    _updateLabels(stepX, stepY, minX, minY, maxX, maxY) {

        let labelIndex = 0;

        const showLabel = (coord) => {
            if (Math.abs(coord) < 1e-5) { coord = 0; }
            if (labelIndex < this._labels.length) {
                const label = this._labels[labelIndex++]
                label.visible = true
                label.element.innerText = coord.toLocaleString(undefined, {
                    roundingPriority: 'lessPrecision',
                    roundingMode: 'halfTrunc',
                });
                return label
            }
            return undefined
        }

        const x0 = Math.ceil(minX / stepX) * stepX;
        const y0 = Math.ceil(minY / stepY) * stepY;
        const xAxis = clamp(0, minX, maxX);
        const yAxis = clamp(0, minY, maxY);

        // labels for x-axis
        for (let x = x0; x < maxX; x += stepX) {
            const label = showLabel(x)
            label?.position.set(x, 0, yAxis);
            label?.center.set(
                0.5,
                0.5 + Math.sign(yAxis) * 0.5,
            )
        }

        // labels for y-axis
        for (let y = y0; y < maxY; y += stepY) {
            const label = showLabel(y)
            label?.position.set(xAxis, 0, y);
            label?.center.set(
                0.5 - Math.sign(xAxis) * 0.5,
                0.5,
            )
        }

        // hide remaining labels
        for (; labelIndex < this._labels.length; labelIndex++) {
            this._labels[labelIndex].visible = false
        }
    }
}

function createAxisLabel() {
    const element = document.createElement('div');
    element.classList.add('label', 'axis-label')
    element.classList.add('axis-label')

    const label = new CSS2DObject(element)
    label.visible = false
    return label
}

function getStep(visibleSpan, targetDivisions = 10) {
    const rawStep = visibleSpan / targetDivisions;
    const magnitude = Math.pow(10, Math.floor(Math.log10(rawStep)));
    const normalized = rawStep / magnitude; // Value between 1.0 and 9.999...

    let niceNormalized;
    if (normalized < 1.5) {
        niceNormalized = 1;
    } else if (normalized < 3.5) {
        niceNormalized = 2;
    } else if (normalized < 7.5) {
        niceNormalized = 5;
    } else {
        niceNormalized = 10;
    }

    return niceNormalized * magnitude;
}
