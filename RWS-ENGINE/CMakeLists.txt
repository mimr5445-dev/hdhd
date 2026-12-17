cmake_minimum_required(VERSION 3.22)
project(RWS_ENGINE VERSION 0.1.0 LANGUAGES C CXX)

set(CMAKE_CXX_STANDARD 20)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_CXX_EXTENSIONS OFF)
set(CMAKE_EXPORT_COMPILE_COMMANDS ON)

option(RWS_BUILD_TESTS "Build host C++20 unit tests" ON)
option(RWS_CHECK_VULKAN "Compile VulkanRenderer against Vulkan headers" ON)
option(RWS_WITH_JOLT "Link Jolt Physics when vendored in third_party/jolt" OFF)
option(RWS_WITH_OBOE "Link Google Oboe when vendored in third_party/oboe" OFF)

# Strict warning flags to catch engine defects early
add_library(rws_warnings INTERFACE)
if(CMAKE_CXX_COMPILER_ID MATCHES "GNU|Clang")
    target_compile_options(rws_warnings INTERFACE
        -Wall -Wextra -Wpedantic
        -Wno-unused-parameter
    )
endif()

# Platform-independent core engine sources (100% content-agnostic)
set(RWS_CORE_SOURCES
    engine/math/Vector.cpp
    engine/math/Matrix.cpp
    engine/math/Quaternion.cpp
    engine/core/Clock.cpp
    engine/core/MemoryManager.cpp
    engine/core/Application.cpp
    engine/core/Engine.cpp
    engine/scene/SceneGraph.cpp
    engine/materials/MaterialSystem.cpp
    engine/assets/AssetManager.cpp
    engine/animation/AnimationRuntime.cpp
    engine/characters/CharacterSystem.cpp
    engine/environments/EnvironmentSystem.cpp
    engine/physics/PhysicsIntegration.cpp
    engine/audio/AudioRuntime.cpp
    engine/camera/CameraSystem.cpp
    engine/timeline/Timeline.cpp
    engine/simulation/SimulationSystem.cpp
    engine/project/ProjectSystem.cpp
    engine/export/ExportSystem.cpp
)

add_library(rws_core STATIC ${RWS_CORE_SOURCES})
target_include_directories(rws_core PUBLIC
    ${CMAKE_CURRENT_SOURCE_DIR}/engine
)
target_link_libraries(rws_core PUBLIC rws_warnings)

if(RWS_WITH_JOLT AND EXISTS "${CMAKE_CURRENT_SOURCE_DIR}/third_party/jolt/Build/CMakeLists.txt")
    target_compile_definitions(rws_core PUBLIC RWS_WITH_JOLT=1)
endif()

if(RWS_WITH_OBOE AND EXISTS "${CMAKE_CURRENT_SOURCE_DIR}/third_party/oboe/CMakeLists.txt")
    target_compile_definitions(rws_core PUBLIC RWS_WITH_OBOE=1)
endif()

# Vulkan rendering backend (primary graphics backend; compiled on Android and optionally on host)
if(ANDROID)
    find_library(VULKAN_LIB vulkan REQUIRED)
    find_library(ANDROID_LIB android REQUIRED)
    find_library(LOG_LIB log REQUIRED)

    add_library(rws_vulkan STATIC engine/renderer/vulkan/VulkanRenderer.cpp)
    target_include_directories(rws_vulkan PUBLIC ${CMAKE_CURRENT_SOURCE_DIR}/engine)
    target_compile_definitions(rws_vulkan PUBLIC RWS_ENABLE_VULKAN=1 VK_USE_PLATFORM_ANDROID_KHR=1)
    target_link_libraries(rws_vulkan PUBLIC rws_core ${VULKAN_LIB} ${ANDROID_LIB} ${LOG_LIB})

    # Shared library loaded by Kotlin via System.loadLibrary("rws_engine")
    add_library(rws_engine SHARED android-app/app/src/main/cpp/rws_jni.cpp)
    target_link_libraries(rws_engine PRIVATE rws_vulkan rws_core ${VULKAN_LIB} ${ANDROID_LIB} ${LOG_LIB})
else()
    if(RWS_CHECK_VULKAN)
        find_package(Vulkan QUIET)
        if(Vulkan_FOUND)
            message(STATUS "RWS Engine: Vulkan headers found (${Vulkan_INCLUDE_DIRS}) — compiling VulkanRenderer")
            add_library(rws_vulkan STATIC engine/renderer/vulkan/VulkanRenderer.cpp)
            target_include_directories(rws_vulkan PUBLIC
                ${CMAKE_CURRENT_SOURCE_DIR}/engine
                ${Vulkan_INCLUDE_DIRS}
            )
            target_compile_definitions(rws_vulkan PUBLIC RWS_ENABLE_VULKAN=1)
            target_link_libraries(rws_vulkan PUBLIC rws_core Vulkan::Vulkan)
        else()
            message(WARNING "RWS Engine: Vulkan SDK/headers not found on host; skipping VulkanRenderer check")
        endif()
    endif()

    if(RWS_BUILD_TESTS)
        enable_testing()
        add_executable(rws_core_tests tests/test_engine_core.cpp)
        target_link_libraries(rws_core_tests PRIVATE rws_core)
        add_test(NAME rws_core_unit_tests COMMAND rws_core_tests)
    endif()
endif()
