#pragma once
#include "core/Types.hpp"
#include "math/MathTypes.hpp"
#include <string>
#include <vector>

namespace rws {

struct PbrMaterial {
    std::string name;
    Vec4 baseColor{0.8f, 0.8f, 0.8f, 1.0f};
    float roughness = 0.55f;
    float metallic = 0.1f;
    float emissiveStrength = 0.0f;
    AssetId albedoTexture;
    AssetId normalTexture;
    AssetId metallicRoughnessTexture;
};

class MaterialSystem {
public:
    MaterialSystem();
    MaterialHandle create(const PbrMaterial& desc);
    const PbrMaterial* get(MaterialHandle handle) const;
    MaterialHandle defaultMaterial() const { return 0; }
    size_t count() const { return materials_.size(); }

private:
    std::vector<PbrMaterial> materials_;
};

} // namespace rws
