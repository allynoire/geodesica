// #version 300 es

uniform mat4 viewMatrix;
uniform mat4 projectionMatrix;

in vec3 position;

out vec3 surface_coord;

void main() {
    mat4 invProjection = inverse(viewMatrix) * inverse(projectionMatrix);
    surface_coord = vec3((invProjection * vec4(position, 1)).xz, 0.0);
    gl_Position = vec4(position, 1);
}
