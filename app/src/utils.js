/**
 * 
 * @param {THREE.OrthographicCamera} camera 
 * @returns 
 */
export function getVisibleBounds(camera) {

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
