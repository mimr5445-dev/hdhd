#include "assets/AssetManager.hpp"
#include <cstring>

namespace rws {

namespace {
uint32_t readU32LE(const uint8_t* p) {
    return static_cast<uint32_t>(p[0]) |
           (static_cast<uint32_t>(p[1]) << 8) |
           (static_cast<uint32_t>(p[2]) << 16) |
           (static_cast<uint32_t>(p[3]) << 24);
}
} // namespace

bool AssetManager::registerAsset(const AssetDescriptor& desc) {
    if (desc.id.empty() || desc.type == AssetType::Unknown || desc.relativePath.empty()) {
        return false;
    }
    registry_[desc.id] = desc;
    return true;
}

bool AssetManager::unregisterAsset(const AssetId& id) {
    return registry_.erase(id) > 0;
}

const AssetDescriptor* AssetManager::find(const AssetId& id) const {
    const auto it = registry_.find(id);
    return it == registry_.end() ? nullptr : &it->second;
}

std::vector<AssetDescriptor> AssetManager::listByType(AssetType type) const {
    std::vector<AssetDescriptor> out;
    for (const auto& [key, desc] : registry_) {
        if (desc.type == type) out.push_back(desc);
    }
    return out;
}

GlbProbeResult AssetManager::probeGlbContainer(const uint8_t* data, size_t size) {
    GlbProbeResult r{};
    if (!data || size < 12) {
        r.error = "Buffer smaller than 12-byte GLB header";
        return r;
    }
    constexpr uint32_t kGlbMagic = 0x46546C67u; // "glTF"
    constexpr uint32_t kChunkJson = 0x4E4F534Au; // "JSON"
    constexpr uint32_t kChunkBin = 0x004E4942u;  // "BIN\0"

    if (readU32LE(data) != kGlbMagic) {
        r.error = "Invalid GLB magic header";
        return r;
    }
    r.version = readU32LE(data + 4);
    r.totalLength = readU32LE(data + 8);
    if (r.version != 2) {
        r.error = "Unsupported glTF version (expected 2)";
        return r;
    }
    if (r.totalLength > size || r.totalLength < 20) {
        r.error = "GLB declared length exceeds buffer bounds";
        return r;
    }

    size_t offset = 12;
    bool sawJson = false;
    while (offset + 8 <= r.totalLength) {
        const uint32_t chunkLen = readU32LE(data + offset);
        const uint32_t chunkType = readU32LE(data + offset + 4);
        offset += 8;
        if (offset + chunkLen > r.totalLength) {
            r.error = "GLB chunk exceeds container length";
            return r;
        }
        if (chunkType == kChunkJson && !sawJson) {
            sawJson = true;
            r.jsonChunkLength = chunkLen;
            const size_t previewLen = chunkLen < 256 ? chunkLen : 256;
            r.jsonPreview.assign(reinterpret_cast<const char*>(data + offset), previewLen);
        } else if (chunkType == kChunkBin) {
            r.binChunkLength = chunkLen;
        }
        offset += chunkLen;
    }

    if (!sawJson) {
        r.error = "Missing mandatory JSON chunk";
        return r;
    }
    r.valid = true;
    return r;
}

AssetType AssetManager::parseType(const std::string& raw) {
    if (raw == "character")   return AssetType::Character;
    if (raw == "environment") return AssetType::Environment;
    if (raw == "vehicle")     return AssetType::Vehicle;
    if (raw == "object")      return AssetType::Object;
    if (raw == "animation")   return AssetType::Animation;
    if (raw == "audio")       return AssetType::Audio;
    if (raw == "texture")     return AssetType::Texture;
    if (raw == "material")    return AssetType::Material;
    return AssetType::Unknown;
}

} // namespace rws
