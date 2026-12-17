// #version 300 es

/*
 * This shader is based on the work of Fizzer.
 * Their implementation can be found on shadertoy: <https://www.shadertoy.com/view/3tyXWw>
 */

precision highp float;

#include "./common/geodesic.glsl"

const float PI = acos(-1.0);
const int MAX_ITERATIONS = 100;

const float THICKNESS = 0.01;
const vec3 POLYGON_COLOR1 = vec3(0.9725, 0.8157, 0.1137);
const vec3 POLYGON_COLOR2 = vec3(0.8588, 0.5882, 0.9686);
const vec3 POLYGON_COLOR3 = vec3(0.5216, 0.9765, 0.9529);
const vec3 LINE_COLOR = vec3(1);
const vec3 POINT_COLOR = vec3(0.2);
const vec4 PARITY_COLOR = vec4(0.6275, 0.2078, 0.2078, 0.3);

const vec3 COLOR_EVEN = vec3(0.9);
const vec3 COLOR_ODD = vec3(0.6);

uniform vec3 pqr;
uniform vec3 generator;
uniform int iterations;

in vec3 surface_coord;

out vec4 fragColor;


/// a point is in the triangle if its signed distance from all edges is negative.
/// the edges are enumerated anti clockwise. the frist edge being aligned with the x-axis.


#ifdef EUCLIDEAN
// float distancePointEdge(vec3 p, vec3 edge) {
//     return sdLine(p.xy, edge);
// }

// vec3 reflectPointOnEdge(vec3 p, vec3 edge) {
//     p.xy = reflectOnLine(p.xy, edge);
//     return p;
// }

vec4 createEdge(vec2 p, vec2 q) {
    return geodesicEuc(p, q);
}

vec4[3] getTriangleEdges(vec3 pqr) {
    vec4 edges[3];
    vec3 angles = vec3(PI) / vec3(pqr);
    // triangle edge planes defined by a (orthogonal) normal vector
    // the normal vector is described by the xy components.
    // the z component describes the distance of the plane from the origin.
    float sinzx = sin(angles.z + angles.x);
    
    edges[0] = vec4(0, -1, 0, 0);
    edges[1] = vec4(sinzx, -cos(angles.z + angles.x), sinzx, 0);
    edges[2] = vec4(-sin(angles.x), cos(angles.x), 0, 0);
    
    return edges;
}
#endif // EUCLIDEAN

#ifdef SPHERICAL
// float sphericalDistance(vec3 p, vec3 q) {
//     return acos(dot(p, q));
// }

vec3 liftPointToSphere(vec2 p) {
    float rsq = dot(p, p);
    return vec3(
        (2. * p.x) / (1. + rsq),
        (2. * p.y) / (1. + rsq),
        (-1. + rsq) / (1. + rsq)
    );
}

vec2 lowerPointFromSphere(vec3 p) {
    return vec2(
        p.x / (1.0 - p.z),
        p.y / (1.0 - p.z)
    );
}

// float distancePointEdge(vec3 p, vec3 edge) {
//     return dot(p, edge);
// }

// vec3 reflectPointOnEdge(vec3 p, vec3 edge) {
//     p -= edge * distancePointEdge(p, edge) * 2.0;
//     return p;
// }

vec4 createEdge(vec2 p, vec2 q) {
    return geodesicSph(p, q);
}

vec4[3] getTriangleEdges(vec3 pqr) {
    vec4 edges[3];
    vec3 angles = PI / pqr;
    vec3 _sin = sin(angles);
    vec3 _cos = cos(angles);

    edges[0] = vec4(0, -1, 0, 0);
    edges[2] = vec4(-_sin.x, _cos.x, 0, 0);
    
    // find the great circle in R^3 and project it to R^2.
    // this is much simpler than doing spherical trig in projection space...
    float x3 = -_cos.z;
    float y3 = -(_cos.y + _cos.x*_cos.z) / _sin.x;
    float z3 = sqrt(1.0 - x3*x3 - y3*y3);
    
    // antipodal point of great circle (normal vector of the intersecting plane)
    vec3 n = vec3(x3, y3, z3);

    // // projection
    vec2 center = n.xy / n.z;
    float radius = sqrt(1. + dot(center, center));
    edges[1] = vec4(center, radius, 1);
    // edges[1] = stereoProjectGeodesic(n);
    // edges[1].z *= -1.0;

    // antipodal point of great circle (normal vector of the intersecting plane)
    // edges[2] = geodesicCirc(x3, y3, z3);

    return edges;
}
#endif // SPHERICAL

#ifdef HYPERBOLIC
// float distancePointEdge(vec3 p, vec3 edge) {
//     return -sdGeodesic(p.xy, edge);
// }

// vec3 reflectPointOnEdge(vec3 p, vec3 edge) {
//     p.xy = reflectOnGeodesic(p.xy, edge);
//     return p;
// }

vec4 createEdge(vec2 p, vec2 q) {
    return geodesicHyp(p, q);
}

vec4[3] getTriangleEdges(vec3 pqr) {
    vec4 edges[3];
    vec3 angles = PI / vec3(pqr);
    
    vec3 _cos = cos(angles);
    vec3 _sin = sin(angles);

    float cpqr = (_cos.x*_cos.y + _cos.z);
    
    float f_sq = 1./(cpqr*cpqr - _sin.x*_sin.x*_sin.y*_sin.y);
    float f = sqrt(f_sq);

    float r = sqrt(_sin.x*_sin.x*f_sq);

    edges[0] = vec4(0, -1, 0, 0);
    edges[1] = vec4(f*cpqr, _sin.x*f*_cos.y, -r, 1);    
    edges[2] = vec4(-_sin.x, _cos.x, 0, 0);

    return edges;
}
#endif // HYPERBOLIC

void foldIntoTrinagle(
    inout vec2 p, 
    vec4 edges[3], 
    out float edgeDistance,
    out float parity
) {
    
    // we try to get the uv position back into the fundametal domain, by reflecting it a bunch of times
    parity = 1.0;
    for (int i = 0; i < MAX_ITERATIONS; ++i) {

        if (i >= iterations) { break; }

        int j = 0;
        while (j < 3) {
            edgeDistance = geodesicSDF(p, edges[j]); 
            if (0.0 < edgeDistance) { 
                p = geodesicReflect(p, edges[j]);
                parity *= -1.0;
                break;
            }
            ++j;
        }

        if (j == 3)
            return;
    }

    discard;
}


void main() {

    
    vec2 p = surface_coord.xy;
    vec2 g = generator.xy;

    #ifdef HYPERBOLIC
    if (1.0 < length(p)) { discard; }
    #endif


    vec4[3] edges = getTriangleEdges(pqr);

    float parity;
    float edgeDistance;

    foldIntoTrinagle(g, edges, edgeDistance, parity);
    foldIntoTrinagle(p, edges, edgeDistance, parity);

    vec3 color = COLOR_EVEN;
    float sides[3];
    float linedist = 1e6;

    float pointdist = distance(p, g);
    
    for (int i = 0; i < 3; ++i) {
        vec2 q = geodesicReflect(g, edges[i]);
        vec4 edge = createEdge(g, q);
        
        sides[i] = geodesicSDF(p, edge);

        if (0.0 < dot(q-g, p-g)) {
            linedist = min(linedist, abs(sides[i]));
        }
    }

    if (sides[0] < 0.0 && sides[2] > 0.0)
        color = POLYGON_COLOR2;
    else if(sides[2] < 0.0 && sides[1] > 0.0)
        color = POLYGON_COLOR1;
    else
        color = POLYGON_COLOR3;

    // color parity, lines, points
    color = mix(color, PARITY_COLOR.rgb, PARITY_COLOR.a * step(0.0, parity));
    // color = mix(color, LINE_COLOR, 1.0 - step(THICKNESS, linedist));
    color = mix(color, POINT_COLOR, 1.0 - step(THICKNESS, pointdist));

    fragColor = vec4(color, 1);
}
