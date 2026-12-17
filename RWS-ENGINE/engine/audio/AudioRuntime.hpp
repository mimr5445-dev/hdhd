#pragma once
#include "core/Types.hpp"
#include "math/MathTypes.hpp"
#include <string>
#include <vector>

namespace rws {

enum class AudioBus : uint8_t { Master, Music, Sfx, Dialogue, Ambience };

struct AudioCue {
    AssetId assetId;
    AudioBus bus = AudioBus::Sfx;
    double triggerTime = 0.0;
    float volume = 1.0f;
    float fadeIn = 0.0f;
    float fadeOut = 0.0f;
    bool spatial = false;
    Vec3 position{};
    bool triggered = false;
};

/**
 * Low-latency audio runtime designed to sit above Google Oboe (RWS_WITH_OBOE).
 * Cues are scheduled against the master Clock; spatial attenuation is computed per listener.
 */
class AudioRuntime {
public:
    bool initialize(uint32_t sampleRate = 48000);
    void shutdown();
    void setBusVolume(AudioBus bus, float linear);
    float busVolume(AudioBus bus) const;
    void setListener(const Vec3& position);
    void scheduleCue(const AudioCue& cue);
    void resetPlayback();
    std::vector<AudioCue> collectDueCues(double clockSeconds);
    float computeSpatialGain(const Vec3& sourcePos, float minDist = 1.5f, float maxDist = 45.0f) const;
    const char* backendName() const;
    size_t queuedCount() const { return cues_.size(); }

private:
    bool initialized_ = false;
    uint32_t sampleRate_ = 48000;
    float busGain_[5] = {1.0f, 0.7f, 0.9f, 1.0f, 0.5f};
    Vec3 listener_{};
    std::vector<AudioCue> cues_;
};

} // namespace rws
