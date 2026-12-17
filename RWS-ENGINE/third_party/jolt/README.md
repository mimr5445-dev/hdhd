# third_party/jolt — Jolt Physics Integration (Stage 4)
- **Role:** 3D rigid-body physics, collisions, character controller, raycasts.
- **License:** MIT (https://github.com/jrouwe/JoltPhysics)
- **Boundary:** Accessed exclusively through `engine/physics/PhysicsIntegration.{hpp,cpp}` when `-DRWS_WITH_JOLT=ON`.
- **Android ARM64:** Supported natively via CMake (`TARGET_UNIT_TESTS=OFF`, `BUILD_SHARED_LIBS=OFF`, `CROSS_PLATFORM_DETERMINISTIC=ON`).
