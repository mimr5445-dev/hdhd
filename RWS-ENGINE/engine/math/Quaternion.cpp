#include "math/MathTypes.hpp"

namespace rws {

Quat Quat::identity() { return {0.0f, 0.0f, 0.0f, 1.0f}; }

Quat Quat::fromAxisAngle(const Vec3& axis, float radians) {
    const Vec3 n = axis.normalized();
    const float half = radians * 0.5f;
    const float s = std::sin(half);
    return {n.x * s, n.y * s, n.z * s, std::cos(half)};
}

Quat Quat::fromEulerYXZ(float yawRad, float pitchRad, float rollRad) {
    return (fromAxisAngle({0, 1, 0}, yawRad) *
            fromAxisAngle({1, 0, 0}, pitchRad) *
            fromAxisAngle({0, 0, 1}, rollRad)).normalized();
}

Quat Quat::normalized() const {
    const float len = std::sqrt(x * x + y * y + z * z + w * w);
    if (len < 1e-6f) return identity();
    return {x / len, y / len, z / len, w / len};
}

Quat Quat::operator*(const Quat& r) const {
    return {
        w * r.x + x * r.w + y * r.z - z * r.y,
        w * r.y - x * r.z + y * r.w + z * r.x,
        w * r.z + x * r.y - y * r.x + z * r.w,
        w * r.w - x * r.x - y * r.y - z * r.z,
    };
}

Vec3 Quat::rotate(const Vec3& v) const {
    const Vec3 qv{x, y, z};
    const Vec3 t = Vec3::cross(qv, v) * 2.0f;
    return v + t * w + Vec3::cross(qv, t);
}

Mat4 Quat::toMat4() const {
    const Quat q = normalized();
    const float xx = q.x * q.x, yy = q.y * q.y, zz = q.z * q.z;
    const float xy = q.x * q.y, xz = q.x * q.z, yz = q.y * q.z;
    const float wx = q.w * q.x, wy = q.w * q.y, wz = q.w * q.z;
    Mat4 out = Mat4::identity();
    out.at(0, 0) = 1.0f - 2.0f * (yy + zz);
    out.at(0, 1) = 2.0f * (xy + wz);
    out.at(0, 2) = 2.0f * (xz - wy);
    out.at(1, 0) = 2.0f * (xy - wz);
    out.at(1, 1) = 1.0f - 2.0f * (xx + zz);
    out.at(1, 2) = 2.0f * (yz + wx);
    out.at(2, 0) = 2.0f * (xz + wy);
    out.at(2, 1) = 2.0f * (yz - wx);
    out.at(2, 2) = 1.0f - 2.0f * (xx + yy);
    return out;
}

Quat Quat::slerp(const Quat& a, const Quat& b, float t) {
    Quat qa = a.normalized();
    Quat qb = b.normalized();
    float d = qa.x * qb.x + qa.y * qb.y + qa.z * qb.z + qa.w * qb.w;
    if (d < 0.0f) {
        d = -d;
        qb = {-qb.x, -qb.y, -qb.z, -qb.w};
    }
    if (d > 0.9995f) {
        return Quat{
            qa.x + t * (qb.x - qa.x),
            qa.y + t * (qb.y - qa.y),
            qa.z + t * (qb.z - qa.z),
            qa.w + t * (qb.w - qa.w),
        }.normalized();
    }
    const float theta0 = std::acos(d);
    const float theta = theta0 * t;
    const float sinTheta = std::sin(theta);
    const float sinTheta0 = std::sin(theta0);
    const float s0 = std::cos(theta) - d * sinTheta / sinTheta0;
    const float s1 = sinTheta / sinTheta0;
    return Quat{
        s0 * qa.x + s1 * qb.x,
        s0 * qa.y + s1 * qb.y,
        s0 * qa.z + s1 * qb.z,
        s0 * qa.w + s1 * qb.w,
    }.normalized();
}

} // namespace rws
