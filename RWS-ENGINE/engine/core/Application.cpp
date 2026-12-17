#include "core/Application.hpp"

namespace rws {

bool Application::onSurfaceCreated(std::unique_ptr<RenderBackend> backend, const NativeSurfaceHandle& surface) {
    return engine_.initialize(std::move(backend), surface);
}

void Application::onSurfaceChanged(uint32_t width, uint32_t height) {
    engine_.resize(width, height);
}

void Application::onFrame(double deltaSeconds) {
    engine_.tick(deltaSeconds);
}

void Application::onSurfaceDestroyed() {
    engine_.shutdown();
}

} // namespace rws
