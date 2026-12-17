#include "animation/AnimationRuntime.hpp"
#include "assets/AssetManager.hpp"
#include "audio/AudioRuntime.hpp"
#include "camera/CameraSystem.hpp"
#include "characters/CharacterSystem.hpp"
#include "core/Application.hpp"
#include "core/Clock.hpp"
#include "core/MemoryManager.hpp"
#include "export/ExportSystem.hpp"
#include "math/MathTypes.hpp"
#include "physics/PhysicsIntegration.hpp"
#include "project/ProjectSystem.hpp"
#include "renderer/RenderBackend.hpp"
#include "scene/SceneGraph.hpp"
#include "simulation/SimulationSystem.hpp"
#include "timeline/Timeline.hpp"
#include <cassert>
#include <cmath>
#include <cstdint>
#include <cstring>
#include <iostream>
#include <vector>

using namespace rws;

static bool approx(float a, float b, float eps = 1e-3f) { return std::fabs(a - b) <= eps; }

static void testMath() {
    const Vec3 a{3.0f, 4.0f, 0.0f};
    assert(approx(a.length(), 5.0f));
    const Quat q = Quat::fromAxisAngle({0.0f, 1.0f, 0.0f}, kPi * 0.5f);
    const Vec3 rot = q.rotate({1.0f, 0.0f, 0.0f});
    assert(approx(rot.x, 0.0f) && approx(rot.z, -1.0f));
    const Quat mid = Quat::slerp(Quat::identity(), q, 0.5f);
    const Vec3 rmid = mid.rotate({1.0f, 0.0f, 0.0f});
    assert(approx(rmid.x, std::cos(kPi * 0.25f)));
    const Mat4 proj = Mat4::perspectiveVulkan(60.0f * kDegToRad, 16.0f / 9.0f, 0.1f, 100.0f);
    assert(proj.at(1, 1) < 0.0f); // Vulkan Y-flip
    std::cout << "[PASS] 1. Math (Vec3, Quat slerp, Vulkan projection)\n";
}

static void testClockAndMemory() {
    Clock clk(1.0 / 60.0, 0.1);
    clk.advance(0.05);
    int steps = 0;
    while (clk.consumeFixedStep()) ++steps;
    assert(steps == 3);
    assert(std::fabs(clk.elapsed() - 0.05) < 1e-4);

    MemoryManager mem(1024 * 64);
    void* p1 = mem.allocateFrame(17, 16);
    void* p2 = mem.allocateFrame(32, 32);
    assert(p1 && p2);
    assert(reinterpret_cast<uintptr_t>(p2) % 32 == 0 || mem.frameUsed() >= 64);
    mem.resetFrame();
    assert(mem.frameUsed() == 0 && mem.framePeak() > 0);
    std::cout << "[PASS] 2. Clock (fixed timestep) & MemoryManager (arena)\n";
}

static void testSceneGraph() {
    SceneGraph sg;
    EntityId parent = sg.createEntity("node_a", AssetType::Character);
    EntityId child = sg.createEntity("node_b", AssetType::Object);
    assert(sg.setParent(child, parent));
    assert(!sg.setParent(parent, child)); // cycle blocked
    Transform pt{}; pt.position = {2.0f, 0.0f, 0.0f};
    Transform ct{}; ct.position = {0.0f, 3.0f, 0.0f};
    sg.setLocalTransform(parent, pt);
    sg.setLocalTransform(child, ct);
    sg.updateWorldTransforms();
    const Vec3 wp = sg.get(child)->world.transformPoint({0, 0, 0});
    assert(approx(wp.x, 2.0f) && approx(wp.y, 3.0f));
    sg.destroyEntity(parent);
    assert(!sg.isAlive(parent));
    assert(sg.isAlive(child)); // child detached cleanly
    std::cout << "[PASS] 3. SceneGraph (hierarchy, cycle guard, generational IDs)\n";
}

static void testAnimationPipeline() {
    Skeleton skel;
    skel.joints.push_back({"root", -1, Transform{}, Mat4::identity()});
    Transform armBind{}; armBind.position = {0.0f, 1.0f, 0.0f};
    skel.joints.push_back({"limb_01", 0, armBind, Mat4::translation({0.0f, -1.0f, 0.0f})});

    AnimationClip idleClip{"state_a", 1.0f, true, {}};
    AnimationClip moveClip{"state_b", 1.0f, true, {}};
    AnimationChannel ch{};
    ch.jointIndex = 1;
    ch.rotations = {
        {0.0f, Quat::identity()},
        {0.5f, Quat::fromAxisAngle({0.0f, 0.0f, 1.0f}, kPi * 0.5f)},
        {1.0f, Quat::identity()},
    };
    moveClip.channels.push_back(ch);

    AnimationController ctrl;
    ctrl.bindSkeleton(&skel);
    ctrl.registerClip(idleClip);
    ctrl.registerClip(moveClip);
    ctrl.stateMachine().addState({"Idle", "state_a", 1.0f, true});
    ctrl.stateMachine().addState({"Move", "state_b", 1.0f, true});
    assert(ctrl.stateMachine().setState("Move", 0.25f));

    std::vector<Mat4> palette;
    ctrl.evaluate(0.125f, palette); // mid-crossfade
    assert(palette.size() == 2);
    assert(approx(ctrl.stateMachine().blendWeight(), 0.5f));
    ctrl.evaluateAt(0.5f, palette); // peak 90-deg rotation
    assert(std::fabs(palette[1].at(0, 0)) < 0.05f); // rotated away from identity
    std::cout << "[PASS] 4. AnimationRuntime (FSM crossfade, slerp, skin palette)\n";
}

static void testAssetGlbProbe() {
    AssetManager am;
    assert(am.registerAsset({"char.generic_01", AssetType::Character, "characters/a.glb", "Actor A", "CC0", 1024}));
    assert(!am.registerAsset({"bad", AssetType::Unknown, "", "", "", 0}));
    assert(am.listByType(AssetType::Character).size() == 1);

    const std::string json = "{\"asset\":{\"version\":\"2.0\"}}"; // 27 bytes -> pad to 28
    std::string padded = json + " ";
    const uint32_t jLen = static_cast<uint32_t>(padded.size());
    const uint32_t total = 12 + 8 + jLen;
    std::vector<uint8_t> buf(total, 0);
    auto put = [&](size_t off, uint32_t v) { std::memcpy(buf.data() + off, &v, 4); };
    put(0, 0x46546C67u); put(4, 2); put(8, total);
    put(12, jLen); put(16, 0x4E4F534Au);
    std::memcpy(buf.data() + 20, padded.data(), jLen);
    const auto probe = AssetManager::probeGlbContainer(buf.data(), buf.size());
    assert(probe.valid && probe.version == 2 && probe.jsonChunkLength == jLen);

    buf[0] = 0x00;
    assert(!AssetManager::probeGlbContainer(buf.data(), buf.size()).valid);
    std::cout << "[PASS] 5. AssetManager (agnostic registry + GLB 2.0 header validation)\n";
}

static void testTimelineAndSimulation() {
    const auto spans = SimulationSystem::resolveSequence({
        {"s1", "", 0.0, 3.0, "cam.preset", "main"},
        {"s2", "s1", 0.5, 4.0, "actor.move", "e1"},
        {"s3", "prev", 1.0, 2.0, "audio.play", "cue1"},
    });
    assert(approx(static_cast<float>(spans.at("s2").start), 3.5f));
    assert(approx(static_cast<float>(spans.at("s3").start), 8.5f));

    Timeline tl;
    tl.setDuration(15.0);
    tl.addClip({"c1", TrackKind::Animation, "e1", "Walk", 2.0, 3.0, false});
    assert(tl.advanceTo(1.5).empty());
    assert(tl.advanceTo(2.5).size() == 1);
    tl.seek(0.0);
    assert(tl.advanceTo(2.1).size() == 1); // re-fires cleanly after backward seek
    std::cout << "[PASS] 6. Timeline & Simulation (sequential after-chain + seek)\n";
}

static void testCameraPhysicsAndAudio() {
    CameraSystem cam;
    cam.focusOn({0.0f, 1.0f, 0.0f}, 6.0f);
    cam.orbit(0.0f, 0.0f);
    cam.zoom(2.0f);
    assert(approx(cam.rig().distance, 3.0f));
    const Ray ray = cam.screenPointToRay(0.5f, 0.5f, 1.0f);

    PhysicsIntegration phys;
    phys.initialize();
    EntityId e{1, 1};
    phys.addBody({e, {0.5f, 1.0f, 0.5f}, {0.0f, 0.0f, 0.0f}, {}, true, false});
    const RayHit hit = phys.raycast(ray);
    assert(hit.hit && hit.entity == e);

    AudioRuntime audio;
    audio.initialize();
    audio.setListener({0, 0, 0});
    assert(approx(audio.computeSpatialGain({1.0f, 0.0f, 0.0f}), 1.0f));
    assert(audio.computeSpatialGain({100.0f, 0.0f, 0.0f}) == 0.0f);
    std::cout << "[PASS] 7. Camera (touch rig + ray), Physics (raycast), Audio (spatial)\n";
}

static void testProjectAndExport() {
    ProjectDocument doc{};
    doc.code = "prj.sample_01";
    doc.title = "Sample Project";
    doc.entities.push_back({"e1", "Entity 1", AssetType::Character, "char.01", {}, "Idle"});
    const std::string json = ProjectSystem::serializeJson(doc);
    assert(ProjectSystem::validateHeader(json));

    ExportSystem exp;
    exp.begin({1280, 720, 30, 1.0});
    int count = 0; double ts = 0.0;
    while (exp.nextFrame(ts)) ++count;
    assert(count == 30 && approx(static_cast<float>(ts), 29.0f / 30.0f));
    std::cout << "[PASS] 8. ProjectSystem (rws.project.v1 JSON) & ExportSystem (30fps stepper)\n";
}

static void testEngineLifecycle() {
    Application app{};
    auto backend = std::make_unique<NullRenderBackend>();
    NullRenderBackend* raw = backend.get();
    assert(app.onSurfaceCreated(std::move(backend), {nullptr, 1080, 2400}));
    EntityId e = app.engine().scene().createEntity("generic_entity", AssetType::Character);
    app.engine().physics().addBody({e, {0.5f, 1.0f, 0.5f}, {0, 0, 0}, {}, false, true});
    app.onFrame(1.0 / 60.0);
    app.onFrame(1.0 / 60.0);
    assert(raw->framesRendered() == 2 && raw->lastDrawCount() == 1);
    app.onSurfaceDestroyed();
    assert(app.engine().scene().aliveCount() == 0);
    std::cout << "[PASS] 9. Engine & Application lifecycle (NullRenderBackend)\n";
}

static void testCharacterSockets() {
    Skeleton skel;
    Transform rootT{}; rootT.position = {0.0f, 1.0f, 0.0f};
    skel.joints.push_back({"root", -1, rootT, Mat4::identity()});
    CharacterSystem cs;
    EntityId e{7, 1};
    cs.bind(e, "char.01", &skel);
    cs.registerSocket(e, "socket.attach_a", 0);
    cs.updateAll(0.016f);
    Vec3 wp{};
    assert(cs.querySocketWorld(e, "socket.attach_a", Mat4::translation({5.0f, 0.0f, 0.0f}), wp));
    assert(approx(wp.x, 5.0f) && approx(wp.y, 1.0f));
    std::cout << "[PASS] 10. CharacterSystem (generic socket world query)\n";
}

int main() {
    testMath();
    testClockAndMemory();
    testSceneGraph();
    testAnimationPipeline();
    testAssetGlbProbe();
    testTimelineAndSimulation();
    testCameraPhysicsAndAudio();
    testProjectAndExport();
    testEngineLifecycle();
    testCharacterSockets();
    std::cout << "\nALL 10 RWS ENGINE CORE TESTS PASSED.\n";
    return 0;
}
