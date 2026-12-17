#include "math/MathTypes.hpp"

namespace rws {

Vec2 Vec2::operator+(const Vec2& o) const { return {x + o.x, y + o.y}; }
Vec2 Vec2::operator-(const Vec2& o) const { return {x - o.x, y - o.y}; }
Vec2 Vec2::operator*(float s) const { return {x * s, y * s}; }
float Vec2::length() const { return std::sqrt(x * x + y * y); }

Vec3 Vec3::operator+(const Vec3& o) const { return {x + o.x, y + o.y, z + o.z}; }
Vec3 Vec3::operator-(const Vec3& o) const { return {x - o.x, y - o.y, z - o.z}; }
Vec3 Vec3::operator*(float s) const { return {x * s, y * s, z * s}; }
Vec3 Vec3::operator-() const { return {-x, -y, -z}; }
float Vec3::lengthSq() const { return x * x + y * y + z * z; }
float Vec3::length() const { return std::sqrt(lengthSq()); }

Vec3 Vec3::normalized() const {
    const float len = length();
    if (len < 1e-6f) return {0.0f, 0.0f, 0.0f};
    return {x / len, y / len, z / len};
}

float Vec3::dot(const Vec3& a, const Vec3& b) {
    return a.x * b.x + a.y * b.y + a.z * b.z;
}

Vec3 Vec3::cross(const Vec3& a, const Vec3& b) {
    return {
        a.y * b.z - a.z * b.y,
        a.z * b.x - a.x * b.z,
        a.x * b.y - a.y * b.x,
    };
}

Vec3 Vec3::lerp(const Vec3& a, const Vec3& b, float t) {
    return {a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, a.z + (b.z - a.z) * t};
}

} // namespace rws
