// #version 300 es

precision highp float;

const vec3 COLOR_EVEN = vec3(1, 0, 1);
// const vec2 COLOR_POS = vec3(0, 1, 1)
const vec3 COLOR_ODD = vec3(0);

in vec3 surface_coord;
out vec4 frag_color;

void main() {
    // s in [-0.5, 0.5]^2 in each unit square
    // s is even when 0 < s.x * s.y otherwise s is odd

    #ifdef SURFACE_SPHERE
    vec2 coord = vec2(0.5);
    #else
    vec2 coord = surface_coord.xy;
    #endif

    vec2 s = fract(coord * 0.5) - 0.5;

    vec2 a = s * 2.0;

    vec3 even = mix(vec3(1.0 + s * 2.0, 0.0), vec3(s * 2.0, 0), step(0.0, s.x));
    // vec2 s = f - 0.5;
    // vec3 even = vec3(0, s * 2.0);
    vec3 color = mix(COLOR_ODD, even, step(0.0, s.x * s.y));
    frag_color = vec4(color, 1);
}