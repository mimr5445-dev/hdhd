#pragma once
#include "renderer/RenderBackend.hpp"
#include <vulkan/vulkan.h>
#include <cstdint>
#include <string>
#include <vector>

namespace rws {

struct PushConstantsStage1 {
    float mvp[16];
    float colorTint[4];
};

/**
 * Stage 1+ Vulkan 1.1 rendering backend for Android (arm64-v8a).
 * Owns instance, surface, physical/logical device, swapchain, render pass,
 * Stage 1 triangle pipeline, command pool/buffers, and double-buffered sync objects.
 */
class VulkanRenderer final : public RenderBackend {
public:
    VulkanRenderer() = default;
    ~VulkanRenderer() override { shutdown(); }

    const char* name() const override { return "Vulkan 1.1+"; }
    bool initialize(const NativeSurfaceHandle& surface, const EngineConfig& config) override;
    void resize(uint32_t width, uint32_t height) override;
    void renderFrame(const FramePacket& packet) override;
    void shutdown() override;
    bool isInitialized() const override { return initialized_; }

    void setShaderBytecode(std::vector<uint8_t> vertSpv, std::vector<uint8_t> fragSpv);
    const std::string& lastError() const { return lastError_; }
    const std::string& deviceName() const { return deviceName_; }

private:
    bool createInstance(bool enableValidation);
    bool createSurface(void* nativeWindow);
    bool pickPhysicalDevice();
    bool createLogicalDevice();
    bool createSwapchain(uint32_t width, uint32_t height);
    bool createRenderPass();
    bool createGraphicsPipeline();
    bool createFramebuffers();
    bool createCommandResources();
    bool createSyncObjects();
    void destroySwapchainResources();
    VkShaderModule createShaderModule(const std::vector<uint8_t>& code);

    static constexpr uint32_t kMaxFramesInFlight = 2;

    bool initialized_ = false;
    bool needsResize_ = false;
    uint32_t pendingWidth_ = 0;
    uint32_t pendingHeight_ = 0;
    std::string lastError_;
    std::string deviceName_;

    VkInstance instance_ = VK_NULL_HANDLE;
    VkSurfaceKHR surface_ = VK_NULL_HANDLE;
    VkPhysicalDevice physicalDevice_ = VK_NULL_HANDLE;
    VkDevice device_ = VK_NULL_HANDLE;
    uint32_t graphicsFamily_ = UINT32_MAX;
    VkQueue graphicsQueue_ = VK_NULL_HANDLE;
    VkQueue presentQueue_ = VK_NULL_HANDLE;

    VkSwapchainKHR swapchain_ = VK_NULL_HANDLE;
    VkFormat swapchainFormat_ = VK_FORMAT_R8G8B8A8_UNORM;
    VkExtent2D swapchainExtent_{0, 0};
    std::vector<VkImage> swapchainImages_;
    std::vector<VkImageView> swapchainViews_;

    VkRenderPass renderPass_ = VK_NULL_HANDLE;
    VkDescriptorSetLayout descriptorSetLayout_ = VK_NULL_HANDLE;
    VkPipelineLayout pipelineLayout_ = VK_NULL_HANDLE;
    VkPipeline graphicsPipeline_ = VK_NULL_HANDLE;
    std::vector<VkFramebuffer> framebuffers_;

    VkCommandPool commandPool_ = VK_NULL_HANDLE;
    std::vector<VkCommandBuffer> commandBuffers_;
    std::vector<VkSemaphore> imageAvailable_;
    std::vector<VkSemaphore> renderFinished_;
    std::vector<VkFence> inFlightFences_;
    uint32_t currentFrame_ = 0;

    std::vector<uint8_t> vertSpv_;
    std::vector<uint8_t> fragSpv_;
};

} // namespace rws
