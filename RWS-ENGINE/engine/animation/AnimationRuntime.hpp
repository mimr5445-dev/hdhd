#pragma once
#include "core/Types.hpp"
#include "math/MathTypes.hpp"
#include <string>
#include <unordered_map>
#include <vector>

namespace rws {

struct Joint {
    std::string name;
    int32_t parentIndex = -1;
    Transform bindLocal{};
    Mat4 inverseBind = Mat4::identity();
};

struct Skeleton {
    std::vector<Joint> joints;
    int32_t findJoint(const std::string& name) const;
};

struct Vec3Key { float time = 0.0f; Vec3 value{}; };
struct QuatKey { float time = 0.0f; Quat value = Quat::identity(); };

enum class InterpolationMode : uint8_t { Step, Linear };

struct AnimationChannel {
    uint32_t jointIndex = 0;
    InterpolationMode mode = InterpolationMode::Linear;
    std::vector<Vec3Key> translations;
    std::vector<QuatKey> rotations;
    std::vector<Vec3Key> scales;
};

struct AnimationClip {
    std::string name;
    float duration = 0.0f;
    bool looping = true;
    std::vector<AnimationChannel> channels;
};

struct Pose {
    std::vector<Transform> localTransforms;
    void resizeFrom(const Skeleton& skel);
};

struct AnimationState {
    std::string name;
    std::string clipName;
    float speed = 1.0f;
    bool looping = true;
};

/**
 * Project-owned Animation State Machine supporting smooth crossfades between arbitrary states.
 * Pipeline: StateMachine -> Keyframe Interpolation -> Bone Transform Calculation -> GPU Skinning.
 */
class AnimationStateMachine {
public:
    void addState(const AnimationState& state);
    bool setState(const std::string& stateName, float blendDuration = 0.25f);
    void update(float dt);
    void seek(float seconds);

    const std::string& currentState() const { return currentState_; }
    const std::string& previousState() const { return previousState_; }
    float currentTime() const { return currentTime_; }
    float previousTime() const { return previousTime_; }
    float blendWeight() const; // 0 = previous, 1 = current
    const AnimationState* findState(const std::string& name) const;

private:
    std::unordered_map<std::string, AnimationState> states_;
    std::string currentState_;
    std::string previousState_;
    float currentTime_ = 0.0f;
    float previousTime_ = 0.0f;
    float blendElapsed_ = 1.0f;
    float blendDuration_ = 0.0f;
};

class AnimationController {
public:
    void bindSkeleton(const Skeleton* skeleton);
    void registerClip(const AnimationClip& clip);
    AnimationStateMachine& stateMachine() { return fsm_; }

    /** Evaluates pose, resolves parent->child hierarchy, and emits final[i] = world[i] * invBind[i]. */
    void evaluate(float dt, std::vector<Mat4>& outSkinPalette);
    void evaluateAt(float absoluteTime, std::vector<Mat4>& outSkinPalette);
    const std::vector<Mat4>& lastWorldJoints() const { return worldJoints_; }

    static void sampleClip(const Skeleton& skel, const AnimationClip& clip, float time, bool loop, Pose& out);
    static void blendPoses(const Pose& a, const Pose& b, float alpha, Pose& out);
    static void computeSkinPalette(const Skeleton& skel, const Pose& pose,
                                   std::vector<Mat4>& outWorld, std::vector<Mat4>& outSkin);

private:
    void computeCurrent(std::vector<Mat4>& outSkinPalette);
    const Skeleton* skeleton_ = nullptr;
    std::unordered_map<std::string, AnimationClip> clips_;
    AnimationStateMachine fsm_;
    Pose poseA_;
    Pose poseB_;
    Pose poseBlended_;
    std::vector<Mat4> worldJoints_;
};

} // namespace rws
