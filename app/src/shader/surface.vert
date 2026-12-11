// #version 300 es

/// Interpolates `coord` directly from attribute position.
/// Expects a planar geometry where attribute position is in world space.
/// 
/// Intendet use 
/// - rendering implicit shapes with AABB
/// - rendering implicit shapes on 3d surfaces

uniform mat4 viewMatrix;
uniform mat4 projectionMatrix;
uniform mat4 modelMatrix;

in vec3 position;

out vec3 surface_coord;

void main() {
    surface_coord = position.xyz;
    mat4 mvp = projectionMatrix * viewMatrix * modelMatrix;
    gl_Position = mvp * vec4(position, 1);
}
