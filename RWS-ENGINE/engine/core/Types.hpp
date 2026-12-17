#pragma once
#include <cstdint>
#include <string>

namespace rws {

constexpr const char* kEngineVersion = "0.1.0-stage1";
constexpr uint32_t kMaxSkinJoints = 128;

/** Generational entity handle preventing dangling references after destroy(). */
struct EntityId {
    uint32_t index = 0;
    uint32_t generation = 0;
    bool valid() const { return index != 0; }
    bool operator==(const EntityId& o) const { return index == o.index && generation == o.generation; }
    bool operator!=(const EntityId& o) const { return !(*this == o); }
};

constexpr EntityId kNullEntity{0, 0};

/** Content-agnostic asset taxonomy. The engine never knows specific content names. */
enum class AssetType : uint8_t {
    Unknown = 0,
    Character,
    Environment,
    Vehicle,
    Object,
    Animation,
    Audio,
    Texture,
    Material,
};

inline const char* assetTypeToString(AssetType t) {
    switch (t) {
        case AssetType::Character:   return "character";
        case AssetType::Environment: return "environment";
        case AssetType::Vehicle:     return "vehicle";
        case AssetType::Object:      return "object";
        case AssetType::Animation:   return "animation";
        case AssetType::Audio:       return "audio";
        case AssetType::Texture:     return "texture";
        case AssetType::Material:    return "material";
        default:                     return "unknown";
    }
}

using AssetId = std::string;
using MaterialHandle = uint32_t;
using MeshHandle = uint32_t;

struct EngineConfig {
    uint32_t targetFps = 60;
    float fixedTimestep = 1.0f / 60.0f;
    float maxFrameDelta = 0.1f;
    uint32_t shadowMapSize = 1024;
    bool enableValidationLayers = false;
    bool enableGpuSkinning = true;
    size_t frameArenaBytes = 4 * 1024 * 1024;
};

} // namespace rws
