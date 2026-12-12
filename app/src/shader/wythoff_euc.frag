// #version 300 es

/*
 * This shader is based on the work of Fizzer.
 * Their implementation can be found on shadertoy: <https://www.shadertoy.com/view/3tyXWw>
 */

precision mediump float;

#include "./common/math.glsl"
#include "./common/geometry.glsl"

const int MAX_ITERATIONS = 100;

const float THICKNESS = 0.;
const vec3 POLYGON_COLOR2 = vec3(0.93, 0.65, 0.8);
const vec3 POLYGON_COLOR1 = vec3(0.74, 0.95, 0.98);
const vec3 POLYGON_COLOR3 = vec3(0.92, 0.85, 0.36);
const vec3 LINE_COLOR = vec3(0.03);
const vec3 POINT_COLOR = vec3(0);
const vec4 PARITY_COLOR = vec4(0.11, 0.24, 0.86, 0.61);

uniform vec3 pqr;
uniform vec2 generator;
uniform int iterations;

in vec3 surface_coord;

out vec4 frag_color;

vec2 involution(vec2 z, vec3 edges[3], int iter, out float parity) {
    
    // we try to get the uv position back into the fundametal domain, by reflecting it a bunch of times
    parity = 1.0;
    for (int i = 0; i < MAX_ITERATIONS; ++i) {

        if (i >= iter) break;
        // reflection on j-th edge
        int j = 0;
        while (j < 3) {
            float sd = sdLine(z, edges[j]); // distance to the j-th edge
            
            // if the point is on the wrong side of the edge (not near the triangle) 
            if (sd > 0.) { 
                // reflect
                z = reflectOnLine(z, edges[j]);
                //z -= edges[j].xy * sd * 2.0; // we subtract because, the normal vectors point outwards of the triangle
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


void setup_triangle(vec3 pqr, out vec3 edges[3]) {
    // get triangle angles from wythoff symbol
    vec3 angles = vec3(PI) / vec3(pqr);
    vec3 sins = sin(angles);

    // the wythoff symbol describes a right triangle
    // get the side length, where c=1
    float a = sins.x / sins.z;
    float b = sins.y / sins.z;
    float c = 1.0;

    // corner positions
    vec2 A = vec2(0, 0);
    vec2 B = vec2(1, 0);
    vec2 C = vec2(cos(angles.x), sin(angles.x)) * b;
 
    // triangle edge planes defined by a (orthogonal) normal vector
    // the normal vector is described by the xy components.
    // the z component describes the distance of the plane from the origin.
    float sinzx = sin(angles.z + angles.x);
    edges[0] = vec3(-sin(angles.x), cos(angles.x), 0);        // orthogonal vector on side b
    edges[1] = vec3(0., -1., 0);                              // orthogonal vector on side c
    edges[2] = vec3(sinzx, -cos(angles.z + angles.x), sinzx); // orthogonal vector on side a 
}


void main() {



    // position
    vec2 z = surface_coord.xy;
    vec2 g = generator;
    vec3 pqr = pqr;

    // z = cmoebiusInv(z, uMoebiusTransform);
    
    // setup triangle
    vec3 edges[3];
    setup_triangle(pqr, edges);

    // bring points into fundamental domain
    float parity;
    vec2 gInv = involution(g, edges, 32, parity);
    vec2 zInv = involution(z, edges, iterations, parity);

    frag_color = vec4(vec3(step(0., parity)), 1);


    // float sides[3];
    // float linedist = 1e6;
    // float pointdist = distance(zInv, gInv);
    
    // for (int i = 0; i < 3; ++i) {
    //     // 'Lotfusspunkt' of gen on i-th edge
    //     vec2 gi = edges[i].xy * (dot(gInv, edges[i].xy) - 1.01 * edges[i].z);
    //     vec2 si = normalize(perp(gi));
    //     sides[i] = dot(zInv-gInv, si); // distance to separator
    //     if (dot(gi, zInv-gInv) < 0.0)
    //         linedist = min(linedist, abs(sides[i]));
    // }

    // // color sides
    // vec3 clr;
    // if (sides[1] < 0.0 && sides[2] > 0.0)
    //     clr = u_polyColor0;
    // else if(sides[2] < 0.0 && sides[0] > 0.0)
    //     clr = u_polyColor1;
    // else
    //     clr = u_polyColor2;

    // // color parity, lines, points
    // clr = mix(clr, u_parityColor.rgb, u_parityColor.a * step(0.0, parity));
    // clr = mix(clr, u_lineColor, 1.0 - step(u_thickness, linedist));
    // clr = mix(clr, u_pointColor, 1.0 - step(u_thickness, pointdist));

    // o_color = vec4(clr, 1);
}
