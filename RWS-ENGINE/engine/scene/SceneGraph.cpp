#include "scene/SceneGraph.hpp"
#include <algorithm>

namespace rws {

SceneGraph::SceneGraph() {
    // Index 0 reserved as kNullEntity.
    nodes_.emplace_back();
    generations_.push_back(0);
}

EntityId SceneGraph::createEntity(const std::string& name, AssetType type) {
    uint32_t idx = 0;
    if (!freeList_.empty()) {
        idx = freeList_.back();
        freeList_.pop_back();
    } else {
        idx = static_cast<uint32_t>(nodes_.size());
        nodes_.emplace_back();
        generations_.push_back(1);
    }
    SceneNode& n = nodes_[idx];
    n = SceneNode{};
    n.id = EntityId{idx, generations_[idx]};
    n.name = name;
    n.assetType = type;
    n.alive = true;
    n.dirty = true;
    return n.id;
}

void SceneGraph::destroyEntity(EntityId id) {
    if (!isAlive(id)) return;
    // Detach direct children to root before recycling slot.
    for (uint32_t i = 1; i < nodes_.size(); ++i) {
        if (nodes_[i].alive && nodes_[i].parent == id) {
            nodes_[i].parent = kNullEntity;
            nodes_[i].dirty = true;
        }
    }
    nodes_[id.index].alive = false;
    generations_[id.index] += 1;
    freeList_.push_back(id.index);
}

bool SceneGraph::isAlive(EntityId id) const {
    return id.index > 0 && id.index < nodes_.size() &&
           nodes_[id.index].alive && generations_[id.index] == id.generation;
}

SceneNode* SceneGraph::get(EntityId id) {
    return isAlive(id) ? &nodes_[id.index] : nullptr;
}

const SceneNode* SceneGraph::get(EntityId id) const {
    return isAlive(id) ? &nodes_[id.index] : nullptr;
}

bool SceneGraph::setParent(EntityId child, EntityId parent) {
    if (!isAlive(child)) return false;
    if (parent.valid() && !isAlive(parent)) return false;
    if (child == parent) return false;
    // Prevent hierarchy cycles.
    EntityId cursor = parent;
    while (cursor.valid() && isAlive(cursor)) {
        if (cursor == child) return false;
        cursor = nodes_[cursor.index].parent;
    }
    nodes_[child.index].parent = parent;
    markDirty(child);
    return true;
}

void SceneGraph::setLocalTransform(EntityId id, const Transform& t) {
    if (!isAlive(id)) return;
    nodes_[id.index].local = t;
    markDirty(id);
}

void SceneGraph::markDirty(EntityId id) {
    if (!isAlive(id)) return;
    nodes_[id.index].dirty = true;
    for (uint32_t i = 1; i < nodes_.size(); ++i) {
        if (nodes_[i].alive && nodes_[i].parent == id && !nodes_[i].dirty) {
            markDirty(nodes_[i].id);
        }
    }
}

void SceneGraph::resolveWorld(uint32_t idx) {
    SceneNode& n = nodes_[idx];
    if (!n.alive || !n.dirty) return;
    if (n.parent.valid() && isAlive(n.parent)) {
        if (nodes_[n.parent.index].dirty) resolveWorld(n.parent.index);
        n.world = nodes_[n.parent.index].world * n.local.toMatrix();
    } else {
        n.world = n.local.toMatrix();
    }
    n.dirty = false;
}

void SceneGraph::updateWorldTransforms() {
    for (uint32_t i = 1; i < nodes_.size(); ++i) {
        if (nodes_[i].alive && nodes_[i].dirty) resolveWorld(i);
    }
}

size_t SceneGraph::aliveCount() const {
    return static_cast<size_t>(std::count_if(nodes_.begin() + 1, nodes_.end(),
                                             [](const SceneNode& n) { return n.alive; }));
}

std::vector<EntityId> SceneGraph::allAlive() const {
    std::vector<EntityId> out;
    for (uint32_t i = 1; i < nodes_.size(); ++i) {
        if (nodes_[i].alive) out.push_back(nodes_[i].id);
    }
    return out;
}

void SceneGraph::clear() {
    nodes_.clear();
    generations_.clear();
    freeList_.clear();
    nodes_.emplace_back();
    generations_.push_back(0);
}

} // namespace rws
