#pragma once
#include <cstddef>
#include <cstdint>
#include <vector>

namespace rws {

/** Linear scratch arena reset every frame + explicit allocation telemetry for mobile budgets. */
class MemoryManager {
public:
    explicit MemoryManager(size_t frameArenaBytes = 4 * 1024 * 1024);
    void* allocateFrame(size_t bytes, size_t alignment = 16);
    void resetFrame();
    void recordAssetBytes(size_t delta);
    void releaseAssetBytes(size_t delta);

    size_t frameUsed() const { return frameOffset_; }
    size_t frameCapacity() const { return arena_.size(); }
    size_t framePeak() const { return framePeak_; }
    size_t trackedAssetBytes() const { return assetBytes_; }

private:
    std::vector<uint8_t> arena_;
    size_t frameOffset_ = 0;
    size_t framePeak_ = 0;
    size_t assetBytes_ = 0;
};

} // namespace rws
