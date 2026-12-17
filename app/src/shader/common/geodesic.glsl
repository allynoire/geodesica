

/// A geodesic represents the shortest path in a 

#define GEODESIC_TYPE_LINE 0.0
#define GEODESIC_TYPE_CIRC 1.0

const float TOL = 1e-6;

vec3 polar(vec2 p) { return vec3(p.xy, -0.5 * dot(p, p) - 0.5); }

vec2 perp(vec2 p) { return vec2(-p.y, p.x); }

vec3 stereoUnprojectPoint(vec2 p) {
    float rsq = dot(p, p);
    return vec3(
        (2. * p.x) / (1. + rsq),
        (2. * p.y) / (1. + rsq),
        (-1. + rsq) / (1. + rsq)
    );
}


vec2 stereoProjectPoint(vec3 p) {
    return vec2(
        p.x / (1.0 - p.z),
        p.y / (1.0 - p.z)
    );
}

// projects a great circle normal `n` to a geodesic using stereographic projection
vec4 stereoProjectGeodesic(vec3 n) {
    if (n.z == 0.) {
        return vec4(n, GEODESIC_TYPE_LINE);
    }
    else {
        vec2 center = -n.xy / n.z;
        float radius = sqrt(1. + dot(center, center));
        return vec4(center, radius, GEODESIC_TYPE_CIRC);
    }
}

vec4 geodesicLine(vec2 normal, float distance) {
    return vec4(normal, distance, GEODESIC_TYPE_LINE);
}

vec4 geodesicCirc(vec2 center, float signedRadius) {
    return vec4(center, signedRadius, GEODESIC_TYPE_CIRC);
}

vec4 geodesicHyp(vec2 p, vec2 q) {
    vec3 l1 = polar(p);
    vec3 l2 = polar(q);
    vec3 a = cross(l1, l2); // intersect
    if (abs(a.z) < TOL) {
        vec2 normal = normalize(perp(p - q));
        return geodesicLine(normal, 0.0);
    }
    else {
        vec2 center = a.xy / a.z;
        float signedRadius = distance(center, p) * sign(a.z);
        return geodesicCirc(center, signedRadius);
    }
}

vec4 geodesicEuc(vec2 p, vec2 q) {
    vec2 normal = normalize(perp(q - p));
    float distance = dot(normal, p);
    return geodesicLine(normal, distance);
}

vec4 geodesicSph(vec2 p, vec2 q) {
    vec3 g1 = stereoUnprojectPoint(p);
    vec3 g2 = stereoUnprojectPoint(p);
    vec3 n = cross(g1, g2);
    return stereoProjectGeodesic(n);
}

float geodesicLineSDF(vec2 p, vec3 l) {
    return dot(p, l.xy) - l.z;
}

float geodesicCircSDF(vec2 p, vec3 c) {
    return length(p - c.xy) * sign(c.z) - c.z;
}

float geodesicSDF(vec2 p, vec4 g) {
    return g.w == GEODESIC_TYPE_LINE 
        ? geodesicLineSDF(p, g.xyz) 
        : geodesicCircSDF(p, g.xyz);
}

vec2 geodesicLineReflect(vec2 p, vec3 l) {
    return p - l.xy * 2.0 * geodesicLineSDF(p, l);
}

vec2 geodesicCircReflect(vec2 p, vec3 c) {
    p -= c.xy;                   // remove offset
    p /= dot(p, p);              // take conjugate reciprocal of p
    p *= c.z * c.z;              // multiply by r^2
    p += c.xy;                   // add offset
    return p;
}

vec2 geodesicReflect(vec2 p, vec4 g) {
    return g.w == GEODESIC_TYPE_LINE
        ? geodesicLineReflect(p, g.xyz)
        : geodesicCircReflect(p, g.xyz);
}

