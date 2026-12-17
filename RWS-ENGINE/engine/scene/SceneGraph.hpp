#pragma once
#include "core/Types.hpp"
#include "math/MathTypes.hpp"
#include <string>
#include <vector>

namespace rws {

struct SceneNode {
    EntityId id = kNullEntity;
    EntityId parent = kNullEntity;
    std::string name;
    AssetId assetId;
    AssetType assetType = AssetType::Unknown;
    Transform local{};
    Mat4 world = Mat4::identity();
    bool alive = false;
    bool visible = true;
    bool dirty = true;
    MeshHandle mesh = 0;
    MaterialHandle material = 0;
};

/** Hierarchical scene graph storing generic entities and propagating world transforms. */
class SceneGraph {
public:
    SceneGraph();
    EntityId createEntity(const std::string& name, AssetType type = AssetType::Object);
    void destroyEntity(EntityId id);
    bool isAlive(EntityId id) const;

    SceneNode* get(EntityId id);
    const SceneNode* get(EntityId id) const;
    bool setParent(EntityId child, EntityId parent);
    void setLocalTransform(EntityId id, const Transform& t);
    void markDirty(EntityId id);
    void updateWorldTransforms();

    size_t aliveCount() const;
    std::vector<EntityId> allAlive() const;
    void clear();

private:
    void resolveWorld(uint32_t idx);
    std::vector<SceneNode> nodes_;
    std::vector<uint32_t> generations_;
    std::vector<uint32_t> freeList_;
};

} // namespace rws
