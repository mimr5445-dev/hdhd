#pragma once
#include "core/Types.hpp"
#include "math/MathTypes.hpp"
#include <string>
#include <vector>

namespace rws {

struct ProjectEntityRecord {
    std::string id;
    std::string label;
    AssetType type = AssetType::Object;
    AssetId assetId;
    Transform transform{};
    std::string initialState;
};

struct ProjectDocument {
    std::string schema = "rws.project.v1";
    std::string code;
    std::string title;
    uint32_t fps = 60;
    double duration = 20.0;
    AssetId environmentAsset;
    std::vector<ProjectEntityRecord> entities;
};

class ProjectSystem {
public:
    static std::string serializeJson(const ProjectDocument& doc);
    static bool validateHeader(const std::string& jsonText);
};

} // namespace rws
