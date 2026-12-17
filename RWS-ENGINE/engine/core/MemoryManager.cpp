#include "core/MemoryManager.hpp"
#include <algorithm>

namespace rws {

MemoryManager::MemoryManager(size_t frameArenaBytes)
    : arena_(std::max<size_t>(frameArenaBytes, 4096)) {}

void* MemoryManager::allocateFrame(size_t bytes, size_t alignment) {
    const size_t align = alignment < 1 ? 1 : alignment;
    const size_t mask = align - 1;
    const size_t aligned = (frameOffset_ + mask) & ~mask;
    if (aligned + bytes > arena_.size()) return nullptr;
    frameOffset_ = aligned + bytes;
    if (frameOffset_ > framePeak_) framePeak_ = frameOffset_;
    return arena_.data() + aligned;
}

void MemoryManager::resetFrame() {
    frameOffset_ = 0;
}

void MemoryManager::recordAssetBytes(size_t delta) {
    assetBytes_ += delta;
}

void MemoryManager::releaseAssetBytes(size_t delta) {
    assetBytes_ = delta >= assetBytes_ ? 0 : assetBytes_ - delta;
}

} // namespace rws
