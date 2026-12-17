#pragma once
#include "core/Engine.hpp"

namespace rws {

/** Lifecycle adapter decoupling platform entrypoints (Android JNI / Host tests) from Engine. */
class Application {
public:
    explicit Application(const EngineConfig& config = {}) : engine_(config) {}
    bool onSurfaceCreated(std::unique_ptr<RenderBackend> backend, const NativeSurfaceHandle& surface);
    void onSurfaceChanged(uint32_t width, uint32_t height);
    void onFrame(double deltaSeconds);
    void onSurfaceDestroyed();
    Engine& engine() { return engine_; }

private:
    Engine engine_;
};

} // namespace rws
