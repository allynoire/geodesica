// #version 300 es

/// Draws coordinate grid lines on a surface.
/// This shader uses fwidth for line thickness, instead of a resoltion based 
/// aproach. This will also support moebius transforms in the future.

precision mediump float;

#include "common/hsluv.glsl"

const float MAJOR_OPACITY = 0.8;
const float MINOR_OPACITY = 0.2;
const float MAJOR_THICKNESS = 3.00;
const float MINOR_THICKNESS = 2.0; 
const vec3 GRID_COLOR = vec3(0.5);

uniform float majorStep;
uniform float minorStep;

in vec3 surface_coord;

out vec4 frag_color;

vec3 getDomainColor(vec2 p) {
    return hpluvToRgb(degrees(atan(p.y, p.x)), 100., 80.);
}

float getGrid(vec2 p, float stepSize, float thickness) {
    vec2 r = p / stepSize;
    vec2 grid = abs(fract(r - 0.5) - 0.5) / (fwidth(r) * thickness); 
    float line = min(grid.x, grid.y);
    return 1.0 - min(line, 1.0);
}

void main() {
    vec2 p = surface_coord.xy;

    float g1 = getGrid(p, majorStep, MAJOR_THICKNESS);
    float g2 = getGrid(p, minorStep, MINOR_THICKNESS);
    
    float alpha = max(g1 * MAJOR_OPACITY, g2 * MINOR_OPACITY);
    if (alpha <= 0.01) discard;

    vec3 color = getDomainColor(p);

    frag_color = vec4(color, alpha);
}
