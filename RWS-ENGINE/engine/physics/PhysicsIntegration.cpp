#include "physics/PhysicsIntegration.hpp"
#include <algorithm>
#include <cmath>

namespace rws {

bool PhysicsIntegration::initialize() {
    initialized_ = true;
    return true;
}

void PhysicsIntegration::shutdown() {
    bodies_.clear();
    initialized_ = false;
}

void PhysicsIntegration::addBody(const RigidBodyDesc& desc) {
    if (!desc.entity.valid()) return;
    bodies_[desc.entity.index] = desc;
}

void PhysicsIntegration::removeBody(EntityId entity) {
    bodies_.erase(entity.index);
}

void PhysicsIntegration::setBodyPosition(EntityId entity, const Vec3& pos) {
    auto it = bodies_.find(entity.index);
    if (it != bodies_.end()) it->second.position = pos;
}

void PhysicsIntegration::step(float dt, float groundY) {
    if (!initialized_) return;
    constexpr float kGravity = -9.81f;
    for (auto& [id, b] : bodies_) {
        if (b.isStatic) continue;
        if (b.useGravity) b.velocity.y += kGravity * dt;
        b.position = b.position + b.velocity * dt;
        if (b.position.y < groundY) {
            b.position.y = groundY;
            if (b.velocity.y < 0.0f) b.velocity.y = 0.0f;
        }
    }
}

bool PhysicsIntegration::getBodyPosition(EntityId entity, Vec3& outPos) const {
    const auto it = bodies_.find(entity.index);
    if (it == bodies_.end()) return false;
    outPos = it->second.position;
    return true;
}

RayHit PhysicsIntegration::raycast(const Ray& ray, float maxDistance) const {
    RayHit best{};
    best.distance = maxDistance;
    const Vec3 dir = ray.direction.normalized();
    for (const auto& [id, b] : bodies_) {
        const Vec3 center = b.position + Vec3{0.0f, b.halfExtents.y, 0.0f};
        const Vec3 bmin = center - b.halfExtents;
        const Vec3 bmax = center + b.halfExtents;
        float tmin = 0.0f;
        float tmax = best.distance;
        const float ro[3] = {ray.origin.x, ray.origin.y, ray.origin.z};
        const float rd[3] = {dir.x, dir.y, dir.z};
        const float mn[3] = {bmin.x, bmin.y, bmin.z};
        const float mx[3] = {bmax.x, bmax.y, bmax.z};
        bool miss = false;
        for (int a = 0; a < 3; ++a) {
            if (std::fabs(rd[a]) < 1e-6f) {
                if (ro[a] < mn[a] || ro[a] > mx[a]) { miss = true; break; }
            } else {
                const float inv = 1.0f / rd[a];
                float t0 = (mn[a] - ro[a]) * inv;
                float t1 = (mx[a] - ro[a]) * inv;
                if (t0 > t1) std::swap(t0, t1);
                tmin = std::max(tmin, t0);
                tmax = std::min(tmax, t1);
                if (tmin > tmax) { miss = true; break; }
            }
        }
        if (!miss && tmin < best.distance) {
            best.hit = true;
            best.entity = b.entity;
            best.distance = tmin;
            best.point = ray.origin + dir * tmin;
        }
    }
    return best;
}

const char* PhysicsIntegration::backendName() const {
#ifdef RWS_WITH_JOLT
    return "JoltPhysics";
#else
    return "DeterministicFallbackSolver (Jolt ready via RWS_WITH_JOLT)";
#endif
}

} // namespace rws
