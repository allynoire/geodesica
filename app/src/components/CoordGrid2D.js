import * as THREE from 'three'
import { CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';

import canvasVS from '../shader/canvas.vert'
import gridFS from '../shader/CoordGrid2D.frag'
import { getVisibleBounds } from '../utils';
import { clamp } from 'three/src/math/MathUtils.js';

const LABEL_COUNT = 100;
const MAJOR_STEPS = 10;
const MINOR_STEPS = 5;

export class CoordGrid2D extends THREE.Group {

    constructor() {
        super();

        const geometry = new THREE.PlaneGeometry(2, 2, 1, 1);
        const material = new THREE.RawShaderMaterial({
            vertexShader: canvasVS,
            fragmentShader: gridFS,
            glslVersion: THREE.GLSL3,
            transparent: true,
            uniforms: {
                majorStep: { value: 1.0 },
                minorStep: { value: 0.2 },
            }
        });

        const mesh = new THREE.Mesh(geometry, material)
        mesh.frustumCulled = false

        const labels = Array.from({ length: LABEL_COUNT }, createAxisLabel);

        this.add(mesh)
        this.add(...labels)
        this._labels = labels
        this._mesh = mesh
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

            const majorStep = getStep(span, MAJOR_STEPS);
            const minorStep = majorStep / MINOR_STEPS;

            this._mesh.material.uniforms.majorStep.value = majorStep
            this._mesh.material.uniforms.minorStep.value = minorStep

            this._updateLabels(
                majorStep,
                bounds.minX,
                bounds.minZ,
                bounds.maxX,
                bounds.maxZ
            )
        }
    }

    _updateLabels(step, minX, minY, maxX, maxY) {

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

        const x0 = Math.ceil(minX / step) * step;
        const y0 = Math.ceil(minY / step) * step;
        const xAxis = clamp(0, minX, maxX);
        const yAxis = clamp(0, minY, maxY);

        // labels for x-axis
        for (let x = x0; x < maxX; x += step) {
            const label = showLabel(x)
            label?.position.set(x, 0, yAxis);
            label?.center.set(
                0.5,
                0.5 + Math.sign(yAxis) * 0.5,
            )
        }

        // labels for y-axis
        for (let y = y0; y < maxY; y += step) {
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
