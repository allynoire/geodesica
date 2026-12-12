// #version 300 es

/*
 * This shader is based on the work of Mattz.
 * Their implementation can be found on shadertoy: <https://www.shadertoy.com/view/wtj3Ry>
 */

precision mediump float;

#include "./common/math.glsl"
#include "./common/geometry.glsl"



const int MAX_ITERATIONS = 30;
const float THICKNESS = 0.012;
const vec3 POLYGON_COLOR1 = vec3(0.9725, 0.8157, 0.1137);
const vec3 POLYGON_COLOR2 = vec3(0.8588, 0.5882, 0.9686);
const vec3 POLYGON_COLOR3 = vec3(0.5216, 0.9765, 0.9529);
const vec3 LINE_COLOR = vec3(1);
const vec3 POINT_COLOR = vec3(0);
const vec4 PARITY_COLOR = vec4(0.6275, 0.2078, 0.2078, 0.3);

uniform vec3 pqr;
uniform vec2 generator;
uniform int iterations;

in vec3 surface_coord;

out vec4 frag_color;

/**
 * @source Calculations by Mattz <https://www.shadertoy.com/view/wtj3Ry>
 */
mat3 setupTriangle(in vec3 pqr) {

    vec3 angles = PI / vec3(pqr);
    
    vec3 _cos = cos(angles);
    vec3 _sin = sin(angles);

    float cpqr = (_cos.x*_cos.y + _cos.z);
    
    float f_sq = 1./(cpqr*cpqr - _sin.x*_sin.x*_sin.y*_sin.y);
    float f = sqrt(f_sq);
   
    float d2 = _sin.x*_sin.x*f_sq;
    
    float k = (cpqr - _sin.x*_sin.y)*f;

    float bsz = (_cos.x*_cos.z + _cos.y - _sin.x*_sin.z)*f;

    vec3 l1 = vec3(f*cpqr, _sin.x*f*_cos.y, d2);    
    vec3 l2 = vec3(_sin.x, -_cos.x, 0);
    vec3 l3 = vec3(0, 1, 0);

    return mat3(l1, l2, l3);
}


vec2 involution(vec2 z, mat3 edges, int iter, out float parity) {
    parity = 1.0;
    for (int i = 0; i < MAX_ITERATIONS; ++i) {

        if (i >= iter) break;
        // reflection on j-th edge
        int j = 0;
        while (j < 3) {
            float d = sdGeodesic(z, edges[j]); // distance to the j-th edge
            
            // if the point is on the wrong side of the edge (not near the triangle) 
            if (d < 0.) { 
                // reflect
                z = reflectOnGeodesic(z, edges[j]);
                parity *= -1.0;
                break;
            }
            ++j; // count how many times the point is on the correct side
        }

        if (j == 3) // if the point is whitin the fundamental domain
            return z;
    }

    discard;
}


void main() {
    
    vec2 z = surface_coord.xy; // position on the complex plane
    vec2 g = generator; // generator
    vec3 pqr = pqr;

   
    // z = cmoebiusInv(z, uMoebiusTransform);
    
    // discard non domain
    if (length(z) > 1.0) discard;

    // setup triangle
    mat3 edges = setupTriangle(pqr);

    // bring points into fundamental domain
    float parity;
    vec2 gInv = involution(g, edges, 32, parity);
    vec2 zInv = involution(z, edges, iterations, parity);

    // fragColor = vec4(vec3(step(0., parity)), 1);

    // return;


    float sides[3];
    float linedist = 1e6;
    float pointdist = distance(zInv, gInv);

    for (int i = 0; i < 3; ++i) {
        vec2 gRef = reflectOnGeodesic(gInv, edges[i]);
        vec3 G = createGeodesic(gInv, gRef);
        sides[i] = sdGeodesic(zInv, G);
        // if dot is withing segment
        if (dot(gRef-gInv, zInv-gInv) > 0.0)
            linedist = min(linedist, abs(sides[i]));
    }

    // correct parity for bowed side
    vec2 l = perp(reflectOnGeodesic(vec2(0), edges[0]));
    sides[0] *= sign(sdLine(gInv, vec3(l, 0)));

    // color segments
    vec3 col;
    if (sides[0] < 0.0 && sides[1] < 0.0)
        col = POLYGON_COLOR2;
    else if(sides[2] < 0.0 && sides[0] > 0.0)
        col = POLYGON_COLOR1;
    else
        col = POLYGON_COLOR3;

    // color parity, lines, points
    col = mix(col, PARITY_COLOR.rgb, PARITY_COLOR.a * step(0.0, parity));
    col = mix(col, LINE_COLOR, 1.0 - step(THICKNESS, linedist));
    col = mix(col, POINT_COLOR, 1.0 - step(THICKNESS, pointdist));

    frag_color = vec4(col, 1);
}
