#pragma once
#include "core/Types.hpp"
#include "math/MathTypes.hpp"

namespace rws {

struct EnvironmentDescriptor {
    AssetId assetId;
    Vec3 skyColor{0.08f, 0.10f, 0.14f};
    Vec3 fogColor{0.08f, 0.10f, 0.14f};
    float fogDensity = 0.015f;
    Vec3 sunDirection{-0.4f, -0.8f, -0.4f};
    Vec3 sunColor{1.0f, 0.94f, 0.86f};
    float sunIntensity = 2.6f;
    float groundHeight = 0.0f;
};

class EnvironmentSystem {
public:
    void apply(const EnvironmentDescriptor& desc) { active_ = desc; }
    const EnvironmentDescriptor& active() const { return active_; }
    float sampleGroundHeight(float /*x*/, float /*z*/) const { return active_.groundHeight; }

private:
    EnvironmentDescriptor active_{};
};

} // namespace rws
