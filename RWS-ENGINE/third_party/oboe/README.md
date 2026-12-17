# third_party/oboe — Google Oboe Integration (Stage 5)
- **Role:** Low-latency audio output stream (AAudio / OpenSL ES) on Android.
- **License:** Apache-2.0 (https://github.com/google/oboe)
- **Boundary:** Our `engine/audio/AudioRuntime` owns buses, fades, spatial attenuation, and timeline scheduling; Oboe only delivers the PCM output callback when `-DRWS_WITH_OBOE=ON`.
