#version 450

layout(push_constant) uniform Push {
    mat4 mvp;
    vec4 tint;
} pc;

layout(location = 0) out vec3 vColor;

// Stage 1: first verified 3D rotating pyramid (4 faces, 12 vertices) without vertex buffer yet.
const vec3 kPositions[12] = vec3[](
    vec3( 0.0,  1.2,  0.0), vec3(-0.9, -0.4,  0.9), vec3( 0.9, -0.4,  0.9),
    vec3( 0.0,  1.2,  0.0), vec3( 0.9, -0.4,  0.9), vec3( 0.9, -0.4, -0.9),
    vec3( 0.0,  1.2,  0.0), vec3( 0.9, -0.4, -0.9), vec3(-0.9, -0.4, -0.9),
    vec3( 0.0,  1.2,  0.0), vec3(-0.9, -0.4, -0.9), vec3(-0.9, -0.4,  0.9)
);

const vec3 kColors[12] = vec3[](
    vec3(1.00, 0.72, 0.42), vec3(0.85, 0.36, 0.16), vec3(0.95, 0.52, 0.24),
    vec3(1.00, 0.72, 0.42), vec3(0.65, 0.28, 0.14), vec3(0.42, 0.20, 0.14),
    vec3(0.90, 0.62, 0.36), vec3(0.30, 0.22, 0.20), vec3(0.22, 0.18, 0.20),
    vec3(1.00, 0.72, 0.42), vec3(0.55, 0.30, 0.18), vec3(0.82, 0.42, 0.20)
);

void main() {
    gl_Position = pc.mvp * vec4(kPositions[gl_VertexIndex], 1.0);
    vColor = kColors[gl_VertexIndex] * pc.tint.rgb;
}
