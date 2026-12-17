#include <jni.h>
#include <android/asset_manager.h>
#include <android/asset_manager_jni.h>
#include <android/log.h>
#include <android/native_window_jni.h>
#include "core/Application.hpp"
#include "renderer/vulkan/VulkanRenderer.hpp"
#include <memory>
#include <mutex>
#include <vector>

#define LOGI(...) __android_log_print(ANDROID_LOG_INFO, "RWS_ENGINE", __VA_ARGS__)
#define LOGE(...) __android_log_print(ANDROID_LOG_ERROR, "RWS_ENGINE", __VA_ARGS__)

namespace {
std::mutex gMutex;
std::unique_ptr<rws::Application> gApp;
ANativeWindow* gWindow = nullptr;

std::vector<uint8_t> readApkAsset(AAssetManager* mgr, const char* path) {
    if (!mgr) return {};
    AAsset* asset = AAssetManager_open(mgr, path, AASSET_MODE_BUFFER);
    if (!asset) return {};
    const size_t len = static_cast<size_t>(AAsset_getLength(asset));
    std::vector<uint8_t> out(len);
    AAsset_read(asset, out.data(), len);
    AAsset_close(asset);
    return out;
}
} // namespace

extern "C" {

JNIEXPORT jboolean JNICALL
Java_com_rws_engine_platform_RwsNativeBridge_nativeOnSurfaceCreated(
    JNIEnv* env, jobject /*thiz*/, jobject surface, jobject assetManager, jint width, jint height) {
    std::lock_guard<std::mutex> lock(gMutex);
    if (gWindow) { ANativeWindow_release(gWindow); gWindow = nullptr; }
    gWindow = ANativeWindow_fromSurface(env, surface);
    if (!gWindow) { LOGE("ANativeWindow_fromSurface failed"); return JNI_FALSE; }

    AAssetManager* mgr = AAssetManager_fromJava(env, assetManager);
    auto vert = readApkAsset(mgr, "shaders/stage1_triangle.vert.spv");
    auto frag = readApkAsset(mgr, "shaders/stage1_triangle.frag.spv");

    auto vk = std::make_unique<rws::VulkanRenderer>();
    vk->setShaderBytecode(std::move(vert), std::move(frag));
    const rws::VulkanRenderer* vkRaw = vk.get();

    rws::EngineConfig cfg{};
    cfg.targetFps = 60;
    cfg.enableValidationLayers = false;
    gApp = std::make_unique<rws::Application>(cfg);

    const bool ok = gApp->onSurfaceCreated(
        std::move(vk),
        {gWindow, static_cast<uint32_t>(width), static_cast<uint32_t>(height)});
    if (!ok) {
        LOGE("Vulkan initialize failed: %s", vkRaw->lastError().c_str());
        return JNI_FALSE;
    }
    LOGI("RWS Engine Vulkan ready on GPU: %s", vkRaw->deviceName().c_str());
    return JNI_TRUE;
}

JNIEXPORT void JNICALL
Java_com_rws_engine_platform_RwsNativeBridge_nativeOnSurfaceChanged(
    JNIEnv*, jobject, jint width, jint height) {
    std::lock_guard<std::mutex> lock(gMutex);
    if (gApp) gApp->onSurfaceChanged(static_cast<uint32_t>(width), static_cast<uint32_t>(height));
}

JNIEXPORT void JNICALL
Java_com_rws_engine_platform_RwsNativeBridge_nativeOnFrame(
    JNIEnv*, jobject, jdouble deltaSeconds) {
    std::lock_guard<std::mutex> lock(gMutex);
    if (gApp) gApp->onFrame(deltaSeconds);
}

JNIEXPORT void JNICALL
Java_com_rws_engine_platform_RwsNativeBridge_nativeOnSurfaceDestroyed(JNIEnv*, jobject) {
    std::lock_guard<std::mutex> lock(gMutex);
    if (gApp) { gApp->onSurfaceDestroyed(); gApp.reset(); }
    if (gWindow) { ANativeWindow_release(gWindow); gWindow = nullptr; }
}

JNIEXPORT void JNICALL
Java_com_rws_engine_platform_RwsNativeBridge_nativeOrbit(
    JNIEnv*, jobject, jfloat deltaYaw, jfloat deltaPitch) {
    std::lock_guard<std::mutex> lock(gMutex);
    if (gApp) gApp->engine().camera().orbit(deltaYaw, deltaPitch);
}

JNIEXPORT void JNICALL
Java_com_rws_engine_platform_RwsNativeBridge_nativeZoom(JNIEnv*, jobject, jfloat scaleFactor) {
    std::lock_guard<std::mutex> lock(gMutex);
    if (gApp) gApp->engine().camera().zoom(scaleFactor);
}

JNIEXPORT void JNICALL
Java_com_rws_engine_platform_RwsNativeBridge_nativeApplyCameraPreset(
    JNIEnv* env, jobject, jstring presetId) {
    std::lock_guard<std::mutex> lock(gMutex);
    if (!gApp || !presetId) return;
    const char* raw = env->GetStringUTFChars(presetId, nullptr);
    gApp->engine().camera().applyPreset(raw ? raw : "establishing");
    env->ReleaseStringUTFChars(presetId, raw);
}

JNIEXPORT void JNICALL
Java_com_rws_engine_platform_RwsNativeBridge_nativeSeek(JNIEnv*, jobject, jdouble seconds) {
    std::lock_guard<std::mutex> lock(gMutex);
    if (gApp) gApp->engine().seek(seconds);
}

JNIEXPORT void JNICALL
Java_com_rws_engine_platform_RwsNativeBridge_nativeSetPlaying(JNIEnv*, jobject, jboolean playing) {
    std::lock_guard<std::mutex> lock(gMutex);
    if (gApp) gApp->engine().setPlaying(playing == JNI_TRUE);
}

} // extern "C"
