import { error } from "three";

type WythoffSymbol = [number, number, number]

/**
 * Returns 1 if the described triangle is euclidean,
 * a value greater than 1 if it is spherical
 * and a value lower than 1 if it is hyperbolic.
 * @param {number} p 
 * @param {number} q 
 * @param {number} r 
 */
export function discriminator(pqr: WythoffSymbol): number {
    const [p, q, r] = pqr;
    return (q*r + p*r + p*q) / (p*q*r);
}
    
/**
 * Returns the angle sum of the described triangle in radians.
 * @param {number} p 
 * @param {number} q 
 * @param {number} r 
 */
export function angleSum(pqr: WythoffSymbol): number {
    return discriminator(pqr) * Math.PI;
}

/**
 * Returns the curvature of the described triangle.
 * @param {*} p 
 * @param {*} q 
 * @param {*} r 
 */
export function curvature(pqr: WythoffSymbol): number {
    return Math.sign(discriminator(pqr) - 1);
}

export function validate(pqr: WythoffSymbol) {
    const errors = []
    for (let i in pqr) {
        if (!Number.isInteger(pqr[i]) || pqr[i] < 2) {
            errors.push(`Component ${i} must be an integer greater or equal to 2.`);
        } 
    }

    if (errors.length > 0) { return errors; }

    const d = discriminator(pqr);
    if (d < 0 || d > 2) { 
        errors.push("Invalid angle sum.")
    }

    return errors;
}
