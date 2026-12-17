#include "project/ProjectSystem.hpp"
#include <sstream>

namespace rws {

namespace {
std::string escape(const std::string& s) {
    std::string out;
    out.reserve(s.size() + 4);
    for (char c : s) {
        if (c == '"' || c == '\\') out.push_back('\\');
        out.push_back(c);
    }
    return out;
}
} // namespace

std::string ProjectSystem::serializeJson(const ProjectDocument& doc) {
    std::ostringstream os;
    os << "{"
       << "\"schema\":\"" << escape(doc.schema) << "\","
       << "\"code\":\"" << escape(doc.code) << "\","
       << "\"title\":\"" << escape(doc.title) << "\","
       << "\"fps\":" << doc.fps << ","
       << "\"duration\":" << doc.duration << ","
       << "\"environmentAsset\":\"" << escape(doc.environmentAsset) << "\","
       << "\"entities\":[";
    for (size_t i = 0; i < doc.entities.size(); ++i) {
        const auto& e = doc.entities[i];
        if (i > 0) os << ",";
        os << "{\"id\":\"" << escape(e.id) << "\","
           << "\"label\":\"" << escape(e.label) << "\","
           << "\"type\":\"" << assetTypeToString(e.type) << "\","
           << "\"assetId\":\"" << escape(e.assetId) << "\","
           << "\"position\":[" << e.transform.position.x << "," << e.transform.position.y << "," << e.transform.position.z << "],"
           << "\"scale\":[" << e.transform.scale.x << "," << e.transform.scale.y << "," << e.transform.scale.z << "],"
           << "\"initialState\":\"" << escape(e.initialState) << "\"}";
    }
    os << "]}";
    return os.str();
}

bool ProjectSystem::validateHeader(const std::string& jsonText) {
    return jsonText.find("\"rws.project.v1\"") != std::string::npos &&
           jsonText.find("\"entities\"") != std::string::npos;
}

} // namespace rws
