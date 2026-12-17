#include "animation/AnimationRuntime.hpp"
#include <algorithm>
#include <cmath>

namespace rws {

namespace {
Vec3 sampleVec3(const std::vector<Vec3Key>& keys, float t, InterpolationMode mode, const Vec3& fallback) {
    if (keys.empty()) return fallback;
    if (t <= keys.front().time || keys.size() == 1) return keys.front().value;
    if (t >= keys.back().time) return keys.back().value;
    for (size_t i = 0; i + 1 < keys.size(); ++i) {
        if (t >= keys[i].time && t <= keys[i + 1].time) {
            if (mode == InterpolationMode::Step) return keys[i].value;
            const float span = keys[i + 1].time - keys[i].time;
            const float alpha = span > 1e-6f ? (t - keys[i].time) / span : 0.0f;
            return Vec3::lerp(keys[i].value, keys[i + 1].value, alpha);
        }
    }
    return keys.back().value;
}

Quat sampleQuat(const std::vector<QuatKey>& keys, float t, InterpolationMode mode, const Quat& fallback) {
    if (keys.empty()) return fallback;
    if (t <= keys.front().time || keys.size() == 1) return keys.front().value;
    if (t >= keys.back().time) return keys.back().value;
    for (size_t i = 0; i + 1 < keys.size(); ++i) {
        if (t >= keys[i].time && t <= keys[i + 1].time) {
            if (mode == InterpolationMode::Step) return keys[i].value;
            const float span = keys[i + 1].time - keys[i].time;
            const float alpha = span > 1e-6f ? (t - keys[i].time) / span : 0.0f;
            return Quat::slerp(keys[i].value, keys[i + 1].value, alpha);
        }
    }
    return keys.back().value;
}
} // namespace

int32_t Skeleton::findJoint(const std::string& name) const {
    for (size_t i = 0; i < joints.size(); ++i) {
        if (joints[i].name == name) return static_cast<int32_t>(i);
    }
    return -1;
}

void Pose::resizeFrom(const Skeleton& skel) {
    localTransforms.resize(skel.joints.size());
    for (size_t i = 0; i < skel.joints.size(); ++i) {
        localTransforms[i] = skel.joints[i].bindLocal;
    }
}

void AnimationStateMachine::addState(const AnimationState& state) {
    states_[state.name] = state;
    if (currentState_.empty()) currentState_ = state.name;
}

bool AnimationStateMachine::setState(const std::string& stateName, float blendDuration) {
    if (states_.find(stateName) == states_.end()) return false;
    if (stateName == currentState_) return true;
    previousState_ = currentState_;
    previousTime_ = currentTime_;
    currentState_ = stateName;
    currentTime_ = 0.0f;
    blendDuration_ = std::max(0.0f, blendDuration);
    blendElapsed_ = 0.0f;
    return true;
}

void AnimationStateMachine::update(float dt) {
    if (const auto* cur = findState(currentState_)) {
        currentTime_ += dt * cur->speed;
    }
    if (!previousState_.empty()) {
        if (const auto* prev = findState(previousState_)) {
            previousTime_ += dt * prev->speed;
        }
        blendElapsed_ += dt;
        if (blendDuration_ <= 1e-5f || blendElapsed_ >= blendDuration_) {
            previousState_.clear();
            blendDuration_ = 0.0f;
        }
    }
}

void AnimationStateMachine::seek(float seconds) {
    currentTime_ = std::max(0.0f, seconds);
    previousState_.clear();
    blendDuration_ = 0.0f;
}

float AnimationStateMachine::blendWeight() const {
    if (previousState_.empty() || blendDuration_ <= 1e-5f) return 1.0f;
    return std::clamp(blendElapsed_ / blendDuration_, 0.0f, 1.0f);
}

const AnimationState* AnimationStateMachine::findState(const std::string& name) const {
    const auto it = states_.find(name);
    return it == states_.end() ? nullptr : &it->second;
}

void AnimationController::bindSkeleton(const Skeleton* skeleton) {
    skeleton_ = skeleton;
    if (skeleton_) {
        poseA_.resizeFrom(*skeleton_);
        poseB_.resizeFrom(*skeleton_);
        poseBlended_.resizeFrom(*skeleton_);
    }
}

void AnimationController::registerClip(const AnimationClip& clip) {
    clips_[clip.name] = clip;
}

void AnimationController::sampleClip(const Skeleton& skel, const AnimationClip& clip,
                                     float time, bool loop, Pose& out) {
    out.resizeFrom(skel);
    float t = time;
    if (clip.duration > 1e-5f) {
        t = loop ? std::fmod(std::max(0.0f, t), clip.duration) : std::clamp(t, 0.0f, clip.duration);
    } else {
        t = 0.0f;
    }
    for (const auto& ch : clip.channels) {
        if (ch.jointIndex >= skel.joints.size()) continue;
        Transform& dst = out.localTransforms[ch.jointIndex];
        dst.position = sampleVec3(ch.translations, t, ch.mode, dst.position);
        dst.rotation = sampleQuat(ch.rotations, t, ch.mode, dst.rotation);
        dst.scale = sampleVec3(ch.scales, t, ch.mode, dst.scale);
    }
}

void AnimationController::blendPoses(const Pose& a, const Pose& b, float alpha, Pose& out) {
    const size_t n = std::min(a.localTransforms.size(), b.localTransforms.size());
    out.localTransforms.resize(n);
    const float w = std::clamp(alpha, 0.0f, 1.0f);
    for (size_t i = 0; i < n; ++i) {
        out.localTransforms[i].position = Vec3::lerp(a.localTransforms[i].position, b.localTransforms[i].position, w);
        out.localTransforms[i].rotation = Quat::slerp(a.localTransforms[i].rotation, b.localTransforms[i].rotation, w);
        out.localTransforms[i].scale = Vec3::lerp(a.localTransforms[i].scale, b.localTransforms[i].scale, w);
    }
}

void AnimationController::computeSkinPalette(const Skeleton& skel, const Pose& pose,
                                             std::vector<Mat4>& outWorld, std::vector<Mat4>& outSkin) {
    const size_t count = std::min<size_t>(skel.joints.size(), kMaxSkinJoints);
    outWorld.resize(count);
    outSkin.resize(count);
    for (size_t i = 0; i < count; ++i) {
        const Mat4 local = pose.localTransforms[i].toMatrix();
        const int32_t parent = skel.joints[i].parentIndex;
        if (parent >= 0 && static_cast<size_t>(parent) < i) {
            outWorld[i] = outWorld[static_cast<size_t>(parent)] * local;
        } else {
            outWorld[i] = local;
        }
        outSkin[i] = outWorld[i] * skel.joints[i].inverseBind;
    }
}

void AnimationController::computeCurrent(std::vector<Mat4>& outSkinPalette) {
    if (!skeleton_) {
        outSkinPalette.clear();
        return;
    }
    const auto* cur = fsm_.findState(fsm_.currentState());
    if (!cur || clips_.find(cur->clipName) == clips_.end()) {
        poseBlended_.resizeFrom(*skeleton_);
        computeSkinPalette(*skeleton_, poseBlended_, worldJoints_, outSkinPalette);
        return;
    }
    const auto& curClip = clips_.at(cur->clipName);
    sampleClip(*skeleton_, curClip, fsm_.currentTime(), cur->looping && curClip.looping, poseB_);

    const float w = fsm_.blendWeight();
    if (w < 0.999f && !fsm_.previousState().empty()) {
        if (const auto* prev = fsm_.findState(fsm_.previousState())) {
            const auto it = clips_.find(prev->clipName);
            if (it != clips_.end()) {
                sampleClip(*skeleton_, it->second, fsm_.previousTime(), prev->looping && it->second.looping, poseA_);
                blendPoses(poseA_, poseB_, w, poseBlended_);
                computeSkinPalette(*skeleton_, poseBlended_, worldJoints_, outSkinPalette);
                return;
            }
        }
    }
    computeSkinPalette(*skeleton_, poseB_, worldJoints_, outSkinPalette);
}

void AnimationController::evaluate(float dt, std::vector<Mat4>& outSkinPalette) {
    fsm_.update(dt);
    computeCurrent(outSkinPalette);
}

void AnimationController::evaluateAt(float absoluteTime, std::vector<Mat4>& outSkinPalette) {
    fsm_.seek(absoluteTime);
    computeCurrent(outSkinPalette);
}

} // namespace rws
