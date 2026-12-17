#pragma once
#include <cstdint>
#include <string>
#include <vector>

namespace rws {

enum class TrackKind : uint8_t { Animation, Transform, Camera, Audio, Event };

struct TimelineClip {
    std::string id;
    TrackKind track = TrackKind::Animation;
    std::string targetId;
    std::string payload; // state name, preset id, or asset id
    double startTime = 0.0;
    double duration = 1.0;
    bool fired = false;
};

class Timeline {
public:
    void setDuration(double seconds);
    double duration() const { return duration_; }
    void addClip(const TimelineClip& clip);
    void clear() { clips_.clear(); }
    void seek(double seconds);
    double playhead() const { return playhead_; }
    std::vector<TimelineClip> activeAt(double seconds) const;
    std::vector<TimelineClip> advanceTo(double seconds);
    size_t clipCount() const { return clips_.size(); }

private:
    double duration_ = 20.0;
    double playhead_ = 0.0;
    std::vector<TimelineClip> clips_;
};

} // namespace rws
