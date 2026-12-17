#include "core/Engine.hpp"
#include <algorithm>

namespace rws {

Engine::Engine(const EngineConfig& config)
    : config_(config),
      clock_(config.fixedTimestep, config.maxFrameDelta),
      memory_(config.frameArenaBytes) {}

Engine::~Engine() {
    shutdown();
}

bool Engine::initialize(std::unique_ptr<RenderBackend> backend, const NativeSurfaceHandle& surface) {
    width_ = std::max<uint32_t>(1, surface.width);
    height_ = std::max<uint32_t>(1, surface.height);
    physics_.initialize();
    audio_.initialize(48000);
    renderer_ = std::move(backend);
    if (!renderer_ || !renderer_->initialize(surface, config_)) return false;
    running_ = true;
    return true;
}

void Engine::resize(uint32_t width, uint32_t height) {
    width_ = std::max<uint32_t>(1, width);
    height_ = std::max<uint32_t>(1, height);
    if (renderer_) renderer_->resize(width_, height_);
}

void Engine::seek(double seconds) {
    clock_.seek(seconds);
    timeline_.seek(seconds);
    audio_.resetPlayback();
}

EntityId Engine::pickEntityAt(float normX, float normY) {
    const float aspect = static_cast<float>(width_) / static_cast<float>(height_);
    const Ray ray = camera_.screenPointToRay(normX, normY, aspect);
    const RayHit hit = physics_.raycast(ray, 250.0f);
    return hit.hit ? hit.entity : kNullEntity;
}

void Engine::tick(double rawDeltaSeconds) {
    if (!running_) return;
    memory_.resetFrame();
    clock_.advance(rawDeltaSeconds);

    while (clock_.consumeFixedStep()) {
        const float dt = static_cast<float>(clock_.fixedStep());
        if (playing_) {
            const auto dueClips = timeline_.advanceTo(clock_.elapsed());
            for (const auto& clip : dueClips) {
                if (clip.track == TrackKind::Camera) {
                    camera_.applyPreset(clip.payload);
                }
            }
            characters_.updateAll(dt);
            physics_.step(dt, environment_.active().groundHeight);
            (void)audio_.collectDueCues(clock_.elapsed());
        }
    }

    audio_.setListener(camera_.eyePosition());
    scene_.updateWorldTransforms();

    if (renderer_) {
        const float aspect = static_cast<float>(width_) / static_cast<float>(height_);
        FramePacket packet{};
        packet.view = camera_.viewMatrix();
        packet.projection = camera_.projectionMatrix(aspect);
        packet.clearColor = environment_.active().skyColor;
        packet.sunDirection = environment_.active().sunDirection;
        packet.sunColor = environment_.active().sunColor;
        packet.elapsedSeconds = clock_.elapsed();

        for (EntityId id : scene_.allAlive()) {
            const SceneNode* node = scene_.get(id);
            if (!node || !node->visible) continue;
            DrawItem item{};
            item.entity = id;
            item.mesh = node->mesh;
            item.material = node->material;
            item.modelMatrix = node->world;
            if (auto* ch = characters_.find(id)) {
                item.skinPalette = &ch->skinPalette;
            }
            packet.items.push_back(item);
        }
        renderer_->renderFrame(packet);
    }
}

void Engine::shutdown() {
    if (!running_ && !renderer_) return;
    if (renderer_) {
        renderer_->shutdown();
        renderer_.reset();
    }
    audio_.shutdown();
    physics_.shutdown();
    scene_.clear();
    running_ = false;
}

} // namespace rws
