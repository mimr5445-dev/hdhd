#version 450

layout(location = 0) in vec3 inPos;
layout(location = 1) in vec3 inNormal;
layout(location = 2) in vec2 inUv;
layout(location = 3) in uvec4 inJoints;
layout(location = 4) in vec4 inWeights;

layout(set = 0, binding = 0) readonly buffer BonePalette {
    mat4 joints[128];
} bones;

layout(push_constant) uniform DrawPush {
    mat4 mvp;
    mat4 model;
    vec4 baseColor;
} pc;

layout(location = 0) out vec3 vWorldNormal;
layout(location = 1) out vec2 vUv;
layout(location = 2) out vec4 vColor;

void main() {
    mat4 skinMat =
        bones.joints[inJoints.x] * inWeights.x +
        bones.joints[inJoints.y] * inWeights.y +
        bones.joints[inJoints.z] * inWeights.z +
        bones.joints[inJoints.w] * inWeights.w;

    vec4 skinnedPos = skinMat * vec4(inPos, 1.0);
    vec3 skinnedNormal = mat3(skinMat) * inNormal;

    vWorldNormal = normalize(mat3(pc.model) * skinnedNormal);
    vUv = inUv;
    vColor = pc.baseColor;
    gl_Position = pc.mvp * skinnedPos;
}
