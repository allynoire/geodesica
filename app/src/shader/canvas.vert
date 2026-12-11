// #version 300 es

uniform mat4 viewMatrix;
uniform mat4 projectionMatrix;

in vec3 position;

out vec2 coord;

void main() {
    // mat4  = projectionMatrix * 
    coord = (inverse(viewMatrix) * inverse(projectionMatrix) * vec4(position, 1)).xz;
    gl_Position = vec4(position, 1);
}
