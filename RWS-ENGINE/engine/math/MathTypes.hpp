#pragma once
#include <array>
#include <cmath>
#include <cstdint>

namespace rws {

constexpr float kPi = 3.14159265358979323846f;
constexpr float kDegToRad = kPi / 180.0f;

struct Vec2 {
    float x = 0.0f, y = 0.0f;
    Vec2 operator+(const Vec2& o) const;
    Vec2 operator-(const Vec2& o) const;
    Vec2 operator*(float s) const;
    float length() const;
};

struct Vec3 {
    float x = 0.0f, y = 0.0f, z = 0.0f;
    Vec3 operator+(const Vec3& o) const;
    Vec3 operator-(const Vec3& o) const;
    Vec3 operator*(float s) const;
    Vec3 operator-() const;
    float lengthSq() const;
    float length() const;
    Vec3 normalized() const;
    static float dot(const Vec3& a, const Vec3& b);
    static Vec3 cross(const Vec3& a, const Vec3& b);
    static Vec3 lerp(const Vec3& a, const Vec3& b, float t);
};

struct Vec4 {
    float x = 0.0f, y = 0.0f, z = 0.0f, w = 1.0f;
};

struct Mat4;

struct Quat {
    float x = 0.0f, y = 0.0f, z = 0.0f, w = 1.0f;
    static Quat identity();
    static Quat fromAxisAngle(const Vec3& axis, float radians);
    static Quat fromEulerYXZ(float yawRad, float pitchRad, float rollRad);
    Quat normalized() const;
    Quat operator*(const Quat& r) const;
    Vec3 rotate(const Vec3& v) const;
    Mat4 toMat4() const;
    static Quat slerp(const Quat& a, const Quat& b, float t);
};

/** Column-major 4x4 matrix matching GLSL/Vulkan memory layout (depth [0, 1]). */
struct Mat4 {
    std::array<float, 16> m{};
    static Mat4 identity();
    static Mat4 translation(const Vec3& t);
    static Mat4 scale(const Vec3& s);
    static Mat4 trs(const Vec3& t, const Quat& r, const Vec3& s);
    static Mat4 lookAt(const Vec3& eye, const Vec3& target, const Vec3& up);
    static Mat4 perspectiveVulkan(float fovYRad, float aspect, float nearZ, float farZ);
    Mat4 operator*(const Mat4& r) const;
    Vec4 operator*(const Vec4& v) const;
    Vec3 transformPoint(const Vec3& p) const;
    float& at(int col, int row) { return m[static_cast<size_t>(col * 4 + row)]; }
    float at(int col, int row) const { return m[static_cast<size_t>(col * 4 + row)]; }
};

struct Transform {
    Vec3 position{0.0f, 0.0f, 0.0f};
    Quat rotation = Quat::identity();
    Vec3 scale{1.0f, 1.0f, 1.0f};
    Mat4 toMatrix() const { return Mat4::trs(position, rotation, scale); }
};

} // namespace rws
