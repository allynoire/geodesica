
precision mediump float;

const float SPACING = 0.5;
const vec4 LINE_COLOR1 = vec4(.1,.6,1.,.5);
const vec4 LINE_COLOR2 = vec4(.1,.6,1.,-.5);

uniform vec2 uResolution;
uniform mat4 viewMatrix;
  
in vec2 v_coord;

out vec4 o_color;

void main() {
    
    mat3 mvp = mat3(viewMatrix);
    vec2 scale = vec2(length(mvp[0]), length(mvp[1]));

    vec4 p = vec4(v_coord, vec2(2.0 / length(scale)));
    
    vec3 color = mix(
        vec3(0.3412, 0.3373, 0.4275),
        vec3(0.2039, 0.1922, 0.2863),
        step(fract(v_coord.x), 0.5)
    );

    vec2 lineDist = mod(p.xy, SPACING);
    lineDist = min(lineDist, SPACING - lineDist);

    float lineWidth = 2.0 / length(uResolution);
    float t = smoothstep(
        lineWidth * length(p.zw), 0.0,
        min(lineDist.x, lineDist.y));

    color = mix(
        color,
        LINE_COLOR1.rgb,
        t * LINE_COLOR1.a
    );

    // vec4 color = texture(u_texture_0, uv);
    o_color = vec4(color, 1);
}
