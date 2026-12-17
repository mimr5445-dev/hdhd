#include "materials/MaterialSystem.hpp"

namespace rws {

MaterialSystem::MaterialSystem() {
    PbrMaterial fallback{};
    fallback.name = "rws_default_pbr";
    materials_.push_back(fallback);
}

MaterialHandle MaterialSystem::create(const PbrMaterial& desc) {
    const MaterialHandle h = static_cast<MaterialHandle>(materials_.size());
    materials_.push_back(desc);
    return h;
}

const PbrMaterial* MaterialSystem::get(MaterialHandle handle) const {
    return handle < materials_.size() ? &materials_[handle] : nullptr;
}

} // namespace rws
