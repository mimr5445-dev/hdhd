#pragma once
#include "animation/AnimationRuntime.hpp"
#include "core/Types.hpp"
#include <string>
#include <unordered_map>

namespace rws {

struct CharacterInstance {
    EntityId entity = kNullEntity;
    AssetId assetId;
    AnimationController controller;
    std::vector<Mat4> skinPalette;
    std::unordered_map<std::string, uint32_t> sockets;
};

class CharacterSystem {
public:
    CharacterInstance* bind(EntityId entity, const AssetId& assetId, const Skeleton* skeleton);
    void unbind(EntityId entity);
    CharacterInstance* find(EntityId entity);
    bool transition(EntityId entity, const std::string& stateName, float blendDuration = 0.25f);
    void registerSocket(EntityId entity, const std::string& socketName, uint32_t jointIndex);
    bool querySocketWorld(EntityId entity, const std::string& socketName,
                          const Mat4& entityWorld, Vec3& outPos) const;
    void updateAll(float dt);
    size_t count() const { return instances_.size(); }

private:
    std::unordered_map<uint32_t, CharacterInstance> instances_;
};

} // namespace rws
