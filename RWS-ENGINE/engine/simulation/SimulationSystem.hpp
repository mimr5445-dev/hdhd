#pragma once
#include <string>
#include <unordered_map>
#include <vector>

namespace rws {

struct SequenceStep {
    std::string id;
    std::string afterId; // empty = starts at delay, "prev" = after previous step
    double delay = 0.0;
    double duration = 1.0;
    std::string command;
    std::string targetId;
};

struct ResolvedSpan {
    double start = 0.0;
    double end = 0.0;
    std::string command;
};

/**
 * Resolves explicit & sequential ("after") scenario commands into deterministic spans.
 * Prevents the classic bug where every command fires simultaneously at t=0.
 */
class SimulationSystem {
public:
    static std::unordered_map<std::string, ResolvedSpan> resolveSequence(const std::vector<SequenceStep>& steps);
};

} // namespace rws
