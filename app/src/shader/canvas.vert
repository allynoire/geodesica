// #version 300 es
/* Shader for a */

in vec3 position;

uniform mat4 invViewMatrix;
uniform mat4 invProjectionMatrix;

// in vec3 position;

out vec2 v_coord;

void main() {
    v_coord = (invViewMatrix * invProjectionMatrix * vec4(position, 1)).xy;
    gl_Position = vec4(position, 1);
}
