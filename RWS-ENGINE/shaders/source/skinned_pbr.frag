#version 450

layout(location = 0) in vec3 vWorldNormal;
layout(location = 1) in vec2 vUv;
layout(location = 2) in vec4 vColor;

layout(location = 0) out vec4 outColor;

vec3 acesToneMap(vec3 x) {
    const float a = 2.51;
    const float b = 0.03;
    const float c = 2.43;
    const float d = 0.59;
    const float e = 0.14;
    return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
}

void main() {
    vec3 n = normalize(vWorldNormal);
    vec3 sunDir = normalize(vec3(0.45, 0.78, 0.42));
    float ndl = max(dot(n, sunDir), 0.0);
    vec3 hemi = mix(vec3(0.10, 0.11, 0.14), vec3(0.32, 0.36, 0.44), n.y * 0.5 + 0.5);
    vec3 lit = vColor.rgb * (hemi * 0.65 + vec3(1.0, 0.93, 0.84) * ndl * 1.45);
    outColor = vec4(acesToneMap(lit), vColor.a);
}
