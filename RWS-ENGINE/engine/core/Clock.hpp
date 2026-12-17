#pragma once
#include <cstdint>

namespace rws {

/** Single deterministic master clock driving simulation, animation, and audio cues. */
class Clock {
public:
    explicit Clock(double fixedStep = 1.0 / 60.0, double maxDelta = 0.1);
    void advance(double rawDeltaSeconds);
    bool consumeFixedStep();
    void seek(double seconds);
    void reset();

    double fixedStep() const { return fixedStep_; }
    double elapsed() const { return elapsed_; }
    double alpha() const { return fixedStep_ > 0.0 ? accumulator_ / fixedStep_ : 0.0; }
    uint64_t frameCount() const { return frameCount_; }
    double lastDelta() const { return lastDelta_; }

private:
    double fixedStep_;
    double maxDelta_;
    double accumulator_ = 0.0;
    double elapsed_ = 0.0;
    double lastDelta_ = 0.0;
    uint64_t frameCount_ = 0;
};

} // namespace rws
