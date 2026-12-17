#pragma once
#include "core/Types.hpp"
#include "math/MathTypes.hpp"
#include <unordered_map>

namespace rws {

struct Ray { Vec3 origin; Vec3 direction; };

struct RayHit {
    bool hit = false;
    EntityId entity = kNullEntity;
    Vec3 point{};
    float distance = 0.0f;
};

struct RigidBodyDesc {
    EntityId entity = kNullEntity;
    Vec3 halfExtents{0.4f, 0.9f, 0.4f};
    Vec3 position{};
    Vec3 velocity{};
    bool isStatic = false;
    bool useGravity = true;
};

/**
 * Abstraction layer for 3D physics & collision.
 * In Stage 4 compiles against third_party/jolt (RWS_WITH_JOLT); on host without Jolt
 * provides a deterministic bounding-box & ground-plane fallback for unit tests.
 */
class PhysicsIntegration {
public:
    bool initialize();
    void shutdown();
    void addBody(const RigidBodyDesc& desc);
    void removeBody(EntityId entity);
    void setBodyPosition(EntityId entity, const Vec3& pos);
    void step(float dt, float groundY = 0.0f);
    bool getBodyPosition(EntityId entity, Vec3& outPos) const;
    RayHit raycast(const Ray& ray, float maxDistance = 200.0f) const;
    const char* backendName() const;
    size_t bodyCount() const { return bodies_.size(); }

private:
    bool initialized_ = false;
    std::unordered_map<uint32_t, RigidBodyDesc> bodies_;
};

} // namespace rws
