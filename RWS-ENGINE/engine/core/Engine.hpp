#pragma once
#include "assets/AssetManager.hpp"
#include "audio/AudioRuntime.hpp"
#include "camera/CameraSystem.hpp"
#include "characters/CharacterSystem.hpp"
#include "core/Clock.hpp"
#include "core/MemoryManager.hpp"
#include "core/Types.hpp"
#include "environments/EnvironmentSystem.hpp"
#include "export/ExportSystem.hpp"
#include "materials/MaterialSystem.hpp"
#include "physics/PhysicsIntegration.hpp"
#include "project/ProjectSystem.hpp"
#include "renderer/RenderBackend.hpp"
#include "scene/SceneGraph.hpp"
#include "simulation/SimulationSystem.hpp"
#include "timeline/Timeline.hpp"
#include <memory>

namespace rws {

/** Central RWS Engine runtime owning all 16 subsystems. Strictly content-agnostic. */
class Engine {
public:
    explicit Engine(const EngineConfig& config = {});
    ~Engine();

    bool initialize(std::unique_ptr<RenderBackend> backend, const NativeSurfaceHandle& surface);
    void resize(uint32_t width, uint32_t height);
    void tick(double rawDeltaSeconds);
    void shutdown();

    void setPlaying(bool playing) { playing_ = playing; }
    bool isPlaying() const { return playing_; }
    void seek(double seconds);
    EntityId pickEntityAt(float normX, float normY);

    Clock& clock() { return clock_; }
    MemoryManager& memory() { return memory_; }
    SceneGraph& scene() { return scene_; }
    MaterialSystem& materials() { return materials_; }
    AssetManager& assets() { return assets_; }
    CharacterSystem& characters() { return characters_; }
    EnvironmentSystem& environment() { return environment_; }
    PhysicsIntegration& physics() { return physics_; }
    AudioRuntime& audio() { return audio_; }
    CameraSystem& camera() { return camera_; }
    Timeline& timeline() { return timeline_; }
    ExportSystem& exporter() { return exporter_; }
    RenderBackend* renderer() { return renderer_.get(); }
    const EngineConfig& config() const { return config_; }

private:
    EngineConfig config_;
    Clock clock_;
    MemoryManager memory_;
    SceneGraph scene_;
    MaterialSystem materials_;
    AssetManager assets_;
    CharacterSystem characters_;
    EnvironmentSystem environment_;
    PhysicsIntegration physics_;
    AudioRuntime audio_;
    CameraSystem camera_;
    Timeline timeline_;
    ExportSystem exporter_;
    std::unique_ptr<RenderBackend> renderer_;
    uint32_t width_ = 1280;
    uint32_t height_ = 720;
    bool playing_ = true;
    bool running_ = false;
};

} // namespace rws
