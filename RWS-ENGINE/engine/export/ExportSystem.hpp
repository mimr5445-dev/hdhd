#pragma once
#include <cstdint>

namespace rws {

struct ExportSettings {
    uint32_t width = 1280;
    uint32_t height = 720;
    uint32_t fps = 30;
    double durationSeconds = 10.0;
};

/** Deterministic offline export frame-stepper (feeds Android MediaCodec in Stage 7). */
class ExportSystem {
public:
    void begin(const ExportSettings& settings);
    bool nextFrame(double& outTimestamp);
    void cancel() { active_ = false; }
    bool active() const { return active_; }
    uint32_t frameIndex() const { return currentFrame_; }
    uint32_t totalFrames() const { return totalFrames_; }

private:
    ExportSettings settings_{};
    uint32_t currentFrame_ = 0;
    uint32_t totalFrames_ = 0;
    bool active_ = false;
};

} // namespace rws
