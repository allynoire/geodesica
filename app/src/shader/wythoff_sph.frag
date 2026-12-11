// #version 300 es

/*
 * This shader is based on the work of Fizzer.
 * Their implementation can be found on shadertoy: <https://www.shadertoy.com/view/3tyXWw>
 */

precision mediump float;

#include "./common/math.glsl"
#include "./common/geometry.glsl"

const int MAX_ITERS = 32;
const float THICKNESS = 0.;
const vec3 POLYGON_COLOR2 = vec3(0.93f, 0.65f, 0.8f);
const vec3 POLYGON_COLOR1 = vec3(0.74f, 0.95f, 0.98f);
const vec3 POLYGON_COLOR3 = vec3(0.92f, 0.85f, 0.36f);
const vec3 LINE_COLOR = vec3(0.03f);
const vec3 POINT_COLOR = vec3(0);
const vec4 PARITY_COLOR = vec4(0.11f, 0.24f, 0.86f, 0.61f);

uniform vec3 pqr;
uniform vec2 generator;
uniform int iterations;

in vec3 surface_coord;

out vec4 frag_color;


vec3 lift_point_to_sphere(vec2 v) {
        // v /= 3.0;
    float rsq = dot(v, v);
    return vec3(
        (2. * v.x) / (1. + rsq),
        (2. * v.y) / (1. + rsq),
        (-1. + rsq) / (1. + rsq)
    );
}


// returns the normal vectors of the planes that intersect with the triangle on the sphere
mat3 getTriangleEdges(vec3 pqr) {

    // source :https://www.shadertoy.com/view/ldXczX

    // get triangle angles from wythoff symbol
    vec3 angles = PI / pqr;
    vec3 _sin = sin(angles);
    vec3 _cos = cos(angles);

    vec3 g1 = vec3(1, 0, 0);
    vec3 g2 = vec3(-_cos.x, _sin.x, 0);
    
    // find the great circle in R^3 and project it to R^2.
    // this is much simpler than doing spherical trig in projection space...
    float x3 = -_cos.z;
    float y3 = -(_cos.y + _cos.x*_cos.z) / _sin.x;
    float z3 = sqrt(1.0 - x3*x3 - y3*y3);
    
    // antipodal point of great circle (normal vector of the intersecting plane)
    vec3 g3 = vec3(x3, y3, z3);

    return mat3(g1, g2, g3);
}


void involution(mat3 edges, inout vec3 pos, out float parity) {

    parity = 1.; // keeping track of reflection

    for (int i = 0; i < MAX_ITERS; ++i) {
        
        if (i >= iterations) break;
		
		int j = 0;
		while (j < 3) {
			float sd = dot(pos, edges[j]);
			if (sd > 0.) { 
				pos -= edges[j] * sd * 2.0;
                parity *= -1.0;
                break;
            } 
			j++;
		}

        // if the point was on the "correct" side three times,
        // it must be inside the fundamental domain.
        if (j == 3) return;
    }

    discard;
}

void main() {

    #ifdef SURFACE_SPHERE
    vec3 sphere_coord = surface_coord.xyz;
    // frag_color = vec4(surface_coord, 1);
    #else
    vec3 sphere_coord = lift_point_to_sphere(surface_coord.xy);
    #endif

    mat3 edges = getTriangleEdges(pqr);

    float parity;
    involution(edges, sphere_coord, parity);

    vec3 color = vec3(step(0.0, parity));

    frag_color = vec4(color, 1);

}