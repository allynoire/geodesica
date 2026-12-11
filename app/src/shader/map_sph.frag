// #version 300 es

precision highp float;

#include "./common/math.glsl"

in vec3 surface_coord;

out vec4 frag_color;

uniform sampler2D sampler;

vec2 toPolarS2(vec2 z) {
    float rho = atan(z.y, z.x);         // Polar Angle: [-pi, pi]
    float theta = 2. * atan(length(z)); // Azimuth [0, pi]
    return vec2(rho, theta);
}

vec2 toPolarH2(vec2 z) {
    float rho = atan(z.y, z.x);
    float r = 2. * atanh(length(z));
    return vec2(rho, r);
}

vec2 toPolar(vec2 z) {
    float rho = atan(z.y, z.x);
    float r = length(z);
    return vec2(rho, r);
}

vec3 lift_point_to_sphere(vec2 v) {
        // v /= 3.0;
    float rsq = dot(v, v);
    return vec3(
        (2. * v.x) / (1. + rsq),
        (2. * v.y) / (1. + rsq),
        (-1. + rsq) / (1. + rsq)
    );
}

void main() {

    #ifdef SURFACE_SPHERE
    vec3 sphere_coord = normalize(surface_coord.xyz);
    #else // SHAPE_PLANE
    vec3 sphere_coord = lift_point_to_sphere(surface_coord.xy);
    #endif

    float azimuth_angle = atan(sphere_coord.y, sphere_coord.x);
    float polar_angle = acos(sphere_coord.z);

    vec2 uv = vec2(
        azimuth_angle / PI * .5 + .5,
        1.0 - polar_angle / PI
    );

    vec3 color = texture(sampler, uv).rgb;

    frag_color = vec4(color, 1);
}