#include "simulation/SimulationSystem.hpp"
#include <algorithm>

namespace rws {

std::unordered_map<std::string, ResolvedSpan> SimulationSystem::resolveSequence(
    const std::vector<SequenceStep>& steps) {
    std::unordered_map<std::string, ResolvedSpan> spans;
    double lastEnd = 0.0;
    for (const auto& s : steps) {
        double start = s.delay;
        if (s.afterId == "prev") {
            start = lastEnd + s.delay;
        } else if (!s.afterId.empty()) {
            const auto it = spans.find(s.afterId);
            if (it != spans.end()) start = it->second.end + s.delay;
        }
        const double end = start + std::max(0.0, s.duration);
        lastEnd = std::max(lastEnd, end);
        if (!s.id.empty()) spans[s.id] = {start, end, s.command};
    }
    return spans;
}

} // namespace rws
