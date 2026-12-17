
/**
 * 
 * @param {string} src 
 * @param {{[string]: string}} defines 
 */
export function shaderDefine(src, variable) {
    return `#define ${variable}\n${src}`
}

export function shaderDefines(src, defines) {
    return Object.entries(defines).map(([key, value]) => {
        switch (typeof(value)) {
            case 'boolean':
                return value ? `#define ${key}` : `#undef ${key}`
            default:
                return `#define ${key} ${value}`
        }
    })
    .concat(src)
    .join('\n')
}