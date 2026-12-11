
/**
 * 
 * @param {string} src 
 * @param {{[string]: string}} defines 
 */
export function shaderDefine(src, variable) {
    return `#define ${variable}\n${src}`
}
