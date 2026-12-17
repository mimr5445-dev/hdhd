#pragma once
#include "core/Types.hpp"
#include <cstdint>
#include <string>
#include <unordered_map>
#include <vector>

namespace rws {

struct AssetDescriptor {
    AssetId id;
    AssetType type = AssetType::Unknown;
    std::string relativePath;
    std::string displayName;
    std::string license;
    uint64_t byteSize = 0;
};

struct GlbProbeResult {
    bool valid = false;
    uint32_t version = 0;
    uint32_t totalLength = 0;
    uint32_t jsonChunkLength = 0;
    uint32_t binChunkLength = 0;
    std::string jsonPreview;
    std::string error;
};

/**
 * Content-agnostic asset registry and glTF 2.0 binary container validator.
 * Raw mesh/animation decoding plugs into third_party/gltf-parser in Stage 2.
 */
class AssetManager {
public:
    bool registerAsset(const AssetDescriptor& desc);
    bool unregisterAsset(const AssetId& id);
    const AssetDescriptor* find(const AssetId& id) const;
    std::vector<AssetDescriptor> listByType(AssetType type) const;
    size_t count() const { return registry_.size(); }
    void clear() { registry_.clear(); }

    /** Inspects raw GLB header & chunk layout (glTF 2.0 spec section 4.4). */
    static GlbProbeResult probeGlbContainer(const uint8_t* data, size_t size);
    static AssetType parseType(const std::string& raw);

private:
    std::unordered_map<AssetId, AssetDescriptor> registry_;
};

} // namespace rws
