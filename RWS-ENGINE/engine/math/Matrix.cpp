#include "math/MathTypes.hpp"

namespace rws {

Mat4 Mat4::identity() {
    Mat4 out{};
    out.m = {
        1, 0, 0, 0,
        0, 1, 0, 0,
        0, 0, 1, 0,
        0, 0, 0, 1,
    };
    return out;
}

Mat4 Mat4::translation(const Vec3& t) {
    Mat4 out = identity();
    out.at(3, 0) = t.x;
    out.at(3, 1) = t.y;
    out.at(3, 2) = t.z;
    return out;
}

Mat4 Mat4::scale(const Vec3& s) {
    Mat4 out{};
    out.at(0, 0) = s.x;
    out.at(1, 1) = s.y;
    out.at(2, 2) = s.z;
    out.at(3, 3) = 1.0f;
    return out;
}

Mat4 Mat4::trs(const Vec3& t, const Quat& r, const Vec3& s) {
    Mat4 rm = r.normalized().toMat4();
    rm.at(0, 0) *= s.x; rm.at(0, 1) *= s.x; rm.at(0, 2) *= s.x;
    rm.at(1, 0) *= s.y; rm.at(1, 1) *= s.y; rm.at(1, 2) *= s.y;
    rm.at(2, 0) *= s.z; rm.at(2, 1) *= s.z; rm.at(2, 2) *= s.z;
    rm.at(3, 0) = t.x;
    rm.at(3, 1) = t.y;
    rm.at(3, 2) = t.z;
    return rm;
}

Mat4 Mat4::lookAt(const Vec3& eye, const Vec3& target, const Vec3& up) {
    const Vec3 f = (target - eye).normalized();
    const Vec3 r = Vec3::cross(f, up).normalized();
    const Vec3 u = Vec3::cross(r, f);

    Mat4 out = identity();
    out.at(0, 0) = r.x;  out.at(1, 0) = r.y;  out.at(2, 0) = r.z;  out.at(3, 0) = -Vec3::dot(r, eye);
    out.at(0, 1) = u.x;  out.at(1, 1) = u.y;  out.at(2, 1) = u.z;  out.at(3, 1) = -Vec3::dot(u, eye);
    out.at(0, 2) = -f.x; out.at(1, 2) = -f.y; out.at(2, 2) = -f.z; out.at(3, 2) = Vec3::dot(f, eye);
    return out;
}

Mat4 Mat4::perspectiveVulkan(float fovYRad, float aspect, float nearZ, float farZ) {
    const float safeAspect = aspect > 1e-4f ? aspect : 1.0f;
    const float f = 1.0f / std::tan(fovYRad * 0.5f);
    Mat4 out{};
    out.at(0, 0) = f / safeAspect;
    out.at(1, 1) = -f; // Vulkan NDC Y points downward
    out.at(2, 2) = farZ / (nearZ - farZ); // [0, 1] clip depth
    out.at(2, 3) = -1.0f;
    out.at(3, 2) = (farZ * nearZ) / (nearZ - farZ);
    return out;
}

Mat4 Mat4::operator*(const Mat4& r) const {
    Mat4 out{};
    for (int col = 0; col < 4; ++col) {
        for (int row = 0; row < 4; ++row) {
            out.at(col, row) =
                at(0, row) * r.at(col, 0) +
                at(1, row) * r.at(col, 1) +
                at(2, row) * r.at(col, 2) +
                at(3, row) * r.at(col, 3);
        }
    }
    return out;
}

Vec4 Mat4::operator*(const Vec4& v) const {
    return {
        at(0, 0) * v.x + at(1, 0) * v.y + at(2, 0) * v.z + at(3, 0) * v.w,
        at(0, 1) * v.x + at(1, 1) * v.y + at(2, 1) * v.z + at(3, 1) * v.w,
        at(0, 2) * v.x + at(1, 2) * v.y + at(2, 2) * v.z + at(3, 2) * v.w,
        at(0, 3) * v.x + at(1, 3) * v.y + at(2, 3) * v.z + at(3, 3) * v.w,
    };
}

Vec3 Mat4::transformPoint(const Vec3& p) const {
    const Vec4 r = (*this) * Vec4{p.x, p.y, p.z, 1.0f};
    if (std::fabs(r.w) > 1e-6f) return {r.x / r.w, r.y / r.w, r.z / r.w};
    return {r.x, r.y, r.z};
}

} // namespace rws
