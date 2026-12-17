#include "camera/CameraSystem.hpp"
#include <algorithm>
#include <cmath>

namespace rws {

void CameraSystem::orbit(float deltaYaw, float deltaPitch) {
    rig_.yaw += deltaYaw;
    rig_.pitch = std::clamp(rig_.pitch + deltaPitch, -0.2f, 1.42f);
}

void CameraSystem::zoom(float scaleFactor) {
    if (scaleFactor <= 1e-4f) return;
    rig_.distance = std::clamp(rig_.distance / scaleFactor, 1.4f, 40.0f);
}

void CameraSystem::pan(float deltaRight, float deltaUp) {
    const Vec3 right{std::cos(rig_.yaw), 0.0f, -std::sin(rig_.yaw)};
    rig_.target = rig_.target + right * deltaRight + Vec3{0.0f, deltaUp, 0.0f};
}

void CameraSystem::focusOn(const Vec3& point, float distance) {
    rig_.target = point;
    rig_.distance = std::clamp(distance, 1.4f, 40.0f);
}

void CameraSystem::applyPreset(const std::string& presetId) {
    if (presetId == "establishing") { rig_.yaw = 0.65f; rig_.pitch = 0.38f; rig_.distance = 11.0f; rig_.fovDeg = 50.0f; }
    else if (presetId == "closeup") { rig_.yaw = 0.15f; rig_.pitch = 0.08f; rig_.distance = 2.6f; rig_.fovDeg = 35.0f; }
    else if (presetId == "low_angle") { rig_.yaw = 0.4f; rig_.pitch = -0.05f; rig_.distance = 5.2f; rig_.fovDeg = 42.0f; }
    else if (presetId == "over_shoulder") { rig_.yaw = -0.55f; rig_.pitch = 0.12f; rig_.distance = 3.2f; rig_.fovDeg = 40.0f; }
    else if (presetId == "top_down") { rig_.yaw = 0.0f; rig_.pitch = 1.38f; rig_.distance = 14.0f; rig_.fovDeg = 52.0f; }
}

void CameraSystem::setFov(float fovDeg) {
    rig_.fovDeg = std::clamp(fovDeg, 18.0f, 100.0f);
}

Vec3 CameraSystem::eyePosition() const {
    const float cp = std::cos(rig_.pitch);
    return {
        rig_.target.x + std::sin(rig_.yaw) * cp * rig_.distance,
        rig_.target.y + std::sin(rig_.pitch) * rig_.distance,
        rig_.target.z + std::cos(rig_.yaw) * cp * rig_.distance,
    };
}

Mat4 CameraSystem::viewMatrix() const {
    return Mat4::lookAt(eyePosition(), rig_.target, {0.0f, 1.0f, 0.0f});
}

Mat4 CameraSystem::projectionMatrix(float aspect) const {
    return Mat4::perspectiveVulkan(rig_.fovDeg * kDegToRad, aspect, rig_.nearZ, rig_.farZ);
}

Ray CameraSystem::screenPointToRay(float normX, float normY, float aspect) const {
    const Vec3 eye = eyePosition();
    const Vec3 forward = (rig_.target - eye).normalized();
    const Vec3 right = Vec3::cross(forward, {0.0f, 1.0f, 0.0f}).normalized();
    const Vec3 up = Vec3::cross(right, forward);
    const float tanHalf = std::tan(rig_.fovDeg * kDegToRad * 0.5f);
    const float ndcX = normX * 2.0f - 1.0f;
    const float ndcY = 1.0f - normY * 2.0f;
    const Vec3 dir = (forward + right * (ndcX * tanHalf * aspect) + up * (ndcY * tanHalf)).normalized();
    return {eye, dir};
}

} // namespace rws
