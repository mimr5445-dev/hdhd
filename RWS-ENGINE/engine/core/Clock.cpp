#include "core/Clock.hpp"
#include <algorithm>

namespace rws {

Clock::Clock(double fixedStep, double maxDelta)
    : fixedStep_(fixedStep > 1e-4 ? fixedStep : 1.0 / 60.0),
      maxDelta_(maxDelta > fixedStep_ ? maxDelta : 0.1) {}

void Clock::advance(double rawDeltaSeconds) {
    const double clamped = std::clamp(rawDeltaSeconds, 0.0, maxDelta_);
    lastDelta_ = clamped;
    accumulator_ += clamped;
    ++frameCount_;
}

bool Clock::consumeFixedStep() {
    if (accumulator_ + 1e-9 < fixedStep_) return false;
    accumulator_ = std::max(0.0, accumulator_ - fixedStep_);
    elapsed_ += fixedStep_;
    return true;
}

void Clock::seek(double seconds) {
    elapsed_ = std::max(0.0, seconds);
    accumulator_ = 0.0;
}

void Clock::reset() {
    elapsed_ = 0.0;
    accumulator_ = 0.0;
    lastDelta_ = 0.0;
    frameCount_ = 0;
}

} // namespace rws
