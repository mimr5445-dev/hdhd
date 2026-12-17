#pragma once
#include "core/Types.hpp"
#include "math/MathTypes.hpp"
#include <cstdint>
#include <vector>

namespace rws {

struct DrawItem {
    EntityId entity = kNullEntity;
    MeshHandle mesh = 0;
    MaterialHandle material = 0;
    Mat4 modelMatrix = Mat4::identity();
    const std::vector<Mat4>* skinPalette = nullptr;
};

struct FramePacket {
    Mat4 view = Mat4::identity();
    Mat4 projection = Mat4::identity();
    Vec3 clearColor{0.05f, 0.06f, 0.09f};
    Vec3 sunDirection{-0.4f, -0.8f, -0.4f};
    Vec3 sunColor{1.0f, 0.94f, 0.86f};
    double elapsedSeconds = 0.0;
    std::vector<DrawItem> items;
};

struct NativeSurfaceHandle {
    void* nativeWindow = nullptr; // ANativeWindow* on Android
    uint32_t width = 1280;
    uint32_t height = 720;
};

/**
 * Internal graphics backend contract. Vulkan is the primary implementation;
 * keeping this boundary clean lets future backends plug in without rewriting the engine.
 */
class RenderBackend {
public:
    virtual ~RenderBackend() = default;
    virtual const char* name() const = 0;
    virtual bool initialize(const NativeSurfaceHandle& surface, const EngineConfig& config) = 0;
    virtual void resize(uint32_t width, uint32_t height) = 0;
    virtual void renderFrame(const FramePacket& packet) = 0;
    virtual void shutdown() = 0;
    virtual bool isInitialized() const = 0;
};

/** Zero-GPU backend used by host CI unit tests. */
class NullRenderBackend final : public RenderBackend {
public:
    const char* name() const override { return "NullRenderBackend"; }
    bool initialize(const NativeSurfaceHandle& s, const EngineConfig&) override {
        width_ = s.width; height_ = s.height; ready_ = true; return true;
    }
    void resize(uint32_t w, uint32_t h) override { width_ = w; height_ = h; }
    void renderFrame(const FramePacket& p) override {
        ++framesRendered_; lastDrawCount_ = p.items.size();
    }
    void shutdown() override { ready_ = false; }
    bool isInitialized() const override { return ready_; }
    uint64_t framesRendered() const { return framesRendered_; }
    size_t lastDrawCount() const { return lastDrawCount_; }

private:
    uint32_t width_ = 0, height_ = 0;
    bool ready_ = false;
    uint64_t framesRendered_ = 0;
    size_t lastDrawCount_ = 0;
};

} // namespace rws
