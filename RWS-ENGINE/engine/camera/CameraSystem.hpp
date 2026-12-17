#pragma once
#include "math/MathTypes.hpp"
#include "physics/PhysicsIntegration.hpp"
#include <string>

namespace rws {

struct CameraRig {
    Vec3 target{0.0f, 1.0f, 0.0f};
    float yaw = 0.55f;
    float pitch = 0.35f;
    float distance = 6.0f;
    float fovDeg = 45.0f;
    float nearZ = 0.1f;
    float farZ = 200.0f;
};

/** Touch-first mobile camera controller (2-finger orbit, 2-finger pinch zoom, screen ray). */
class CameraSystem {
public:
    void orbit(float deltaYaw, float deltaPitch);
    void zoom(float scaleFactor);
    void pan(float deltaRight, float deltaUp);
    void focusOn(const Vec3& point, float distance = 5.0f);
    void applyPreset(const std::string& presetId);
    void setFov(float fovDeg);

    Vec3 eyePosition() const;
    Mat4 viewMatrix() const;
    Mat4 projectionMatrix(float aspect) const;
    Ray screenPointToRay(float normX, float normY, float aspect) const;
    const CameraRig& rig() const { return rig_; }

private:
    CameraRig rig_{};
};

} // namespace rws
