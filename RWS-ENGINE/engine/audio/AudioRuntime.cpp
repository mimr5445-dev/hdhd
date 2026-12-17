#include "audio/AudioRuntime.hpp"
#include <algorithm>
#include <cmath>

namespace rws {

bool AudioRuntime::initialize(uint32_t sampleRate) {
    sampleRate_ = sampleRate;
    initialized_ = true;
    return true;
}

void AudioRuntime::shutdown() {
    cues_.clear();
    initialized_ = false;
}

void AudioRuntime::setBusVolume(AudioBus bus, float linear) {
    busGain_[static_cast<size_t>(bus)] = std::clamp(linear, 0.0f, 1.0f);
}

float AudioRuntime::busVolume(AudioBus bus) const {
    return busGain_[static_cast<size_t>(bus)];
}

void AudioRuntime::setListener(const Vec3& position) {
    listener_ = position;
}

void AudioRuntime::scheduleCue(const AudioCue& cue) {
    cues_.push_back(cue);
}

void AudioRuntime::resetPlayback() {
    for (auto& c : cues_) c.triggered = false;
}

std::vector<AudioCue> AudioRuntime::collectDueCues(double clockSeconds) {
    std::vector<AudioCue> due;
    if (!initialized_) return due;
    for (auto& c : cues_) {
        if (!c.triggered && c.triggerTime <= clockSeconds) {
            c.triggered = true;
            due.push_back(c);
        }
    }
    return due;
}

float AudioRuntime::computeSpatialGain(const Vec3& sourcePos, float minDist, float maxDist) const {
    const float dist = (sourcePos - listener_).length();
    if (dist <= minDist) return 1.0f;
    if (dist >= maxDist) return 0.0f;
    return 1.0f - (dist - minDist) / std::max(0.001f, maxDist - minDist);
}

const char* AudioRuntime::backendName() const {
#ifdef RWS_WITH_OBOE
    return "Google Oboe (AAudio/OpenSL ES)";
#else
    return "HeadlessAudioScheduler (Oboe ready via RWS_WITH_OBOE)";
#endif
}

} // namespace rws
