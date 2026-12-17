#include "characters/CharacterSystem.hpp"

namespace rws {

CharacterInstance* CharacterSystem::bind(EntityId entity, const AssetId& assetId, const Skeleton* skeleton) {
    if (!entity.valid()) return nullptr;
    CharacterInstance& inst = instances_[entity.index];
    inst.entity = entity;
    inst.assetId = assetId;
    inst.controller.bindSkeleton(skeleton);
    return &inst;
}

void CharacterSystem::unbind(EntityId entity) {
    instances_.erase(entity.index);
}

CharacterInstance* CharacterSystem::find(EntityId entity) {
    const auto it = instances_.find(entity.index);
    return it == instances_.end() ? nullptr : &it->second;
}

bool CharacterSystem::transition(EntityId entity, const std::string& stateName, float blendDuration) {
    auto* inst = find(entity);
    return inst ? inst->controller.stateMachine().setState(stateName, blendDuration) : false;
}

void CharacterSystem::registerSocket(EntityId entity, const std::string& socketName, uint32_t jointIndex) {
    if (auto* inst = find(entity)) inst->sockets[socketName] = jointIndex;
}

bool CharacterSystem::querySocketWorld(EntityId entity, const std::string& socketName,
                                       const Mat4& entityWorld, Vec3& outPos) const {
    const auto it = instances_.find(entity.index);
    if (it == instances_.end()) return false;
    const auto sit = it->second.sockets.find(socketName);
    if (sit == it->second.sockets.end()) return false;
    const auto& worldJoints = it->second.controller.lastWorldJoints();
    if (sit->second >= worldJoints.size()) return false;
    const Mat4 jointWorld = entityWorld * worldJoints[sit->second];
    outPos = jointWorld.transformPoint({0.0f, 0.0f, 0.0f});
    return true;
}

void CharacterSystem::updateAll(float dt) {
    for (auto& [key, inst] : instances_) {
        inst.controller.evaluate(dt, inst.skinPalette);
    }
}

} // namespace rws
