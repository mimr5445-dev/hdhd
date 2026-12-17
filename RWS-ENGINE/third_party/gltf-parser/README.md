# third_party/gltf-parser — glTF / GLB Parser (Stage 2)
- **Role:** Reads raw glTF 2.0 / GLB buffers (vertices, indices, joints, weights, skins, animation samplers).
- **Recommended library:** `cgltf` (MIT, single-header C) or `tinygltf` (MIT).
- **Boundary:** Parser only decodes raw arrays; `engine/assets/` and `engine/animation/` own the runtime, state machine, interpolation, and GPU skinning upload.
