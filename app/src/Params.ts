import * as THREE from 'three'

const STORAGE_KEY = 'params';

export enum GeometryModel { 
    EuclideanPlane,
    HyperbolicDisk,
    SphericalStereo,
}

export namespace GeometryModel {
    export function getCurvature(model: GeometryModel): number | undefined {
        switch (model) {
            case GeometryModel.EuclideanPlane: return 0;
            case GeometryModel.SphericalStereo: return 1;
            case GeometryModel.HyperbolicDisk: return -1;
            default:
                console.debug("UNREACHABLE")
                return undefined;
        }
    }
}

export enum GridType {
    Cartesian,
    Polar
}



export class Params {
    view = {
        geometryModel: GeometryModel.EuclideanPlane,
        autoselectModel: true
    }
    grid = {
        type: GridType.Cartesian,
        polarStep: new THREE.Vector2(1, Math.PI / 2),
        polarSubdivisions: new THREE.Vector2(5, 3),
        cartesianStep: new THREE.Vector2(1, 1),
        cartesianSubdivisions: new THREE.Vector2(5, 5),
        enableDomainColor: true
    }
    wythoff = {
        pqr: new THREE.Vector3(3, 3, 3),
        generator: new THREE.Vector2(0, 0),
        iterations: 32
    }

    tryLoad(): Params {
        /// TODO: implement proper loading
        console.debug("Loading params from storage")
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw != null) {
            const params = JSON.parse(raw);
            Object.assign(this, this, params);
        }
        return this;
    }

    save() {
        /// TODO: implement proper saving
        console.debug("Saving params to storage")
        localStorage.setItem(STORAGE_KEY, JSON.stringify(this))
    }
}
