#include "timeline/Timeline.hpp"
#include <algorithm>

namespace rws {

void Timeline::setDuration(double seconds) {
    duration_ = std::max(0.5, seconds);
}

void Timeline::addClip(const TimelineClip& clip) {
    clips_.push_back(clip);
    std::sort(clips_.begin(), clips_.end(),
              [](const TimelineClip& a, const TimelineClip& b) { return a.startTime < b.startTime; });
}

void Timeline::seek(double seconds) {
    playhead_ = std::clamp(seconds, 0.0, duration_);
    for (auto& c : clips_) c.fired = (c.startTime < playhead_);
}

std::vector<TimelineClip> Timeline::activeAt(double seconds) const {
    std::vector<TimelineClip> out;
    for (const auto& c : clips_) {
        if (seconds >= c.startTime && seconds <= c.startTime + c.duration) out.push_back(c);
    }
    return out;
}

std::vector<TimelineClip> Timeline::advanceTo(double seconds) {
    const double target = std::clamp(seconds, 0.0, duration_);
    if (target < playhead_) seek(target);
    playhead_ = target;
    std::vector<TimelineClip> due;
    for (auto& c : clips_) {
        if (!c.fired && c.startTime <= playhead_) {
            c.fired = true;
            due.push_back(c);
        }
    }
    return due;
}

} // namespace rws
