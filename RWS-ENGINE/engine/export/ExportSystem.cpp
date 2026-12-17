#include "export/ExportSystem.hpp"
#include <cmath>

namespace rws {

void ExportSystem::begin(const ExportSettings& settings) {
    settings_ = settings;
    const uint32_t fps = settings.fps == 0 ? 30 : settings.fps;
    totalFrames_ = static_cast<uint32_t>(std::ceil(settings.durationSeconds * static_cast<double>(fps)));
    currentFrame_ = 0;
    active_ = totalFrames_ > 0;
}

bool ExportSystem::nextFrame(double& outTimestamp) {
    if (!active_ || currentFrame_ >= totalFrames_) {
        active_ = false;
        return false;
    }
    const uint32_t fps = settings_.fps == 0 ? 30 : settings_.fps;
    outTimestamp = static_cast<double>(currentFrame_) / static_cast<double>(fps);
    ++currentFrame_;
    return true;
}

} // namespace rws
