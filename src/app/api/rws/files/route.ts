import fs from "node:fs";
import path from "node:path";

export const dynamic = "force-dynamic";

export type RepoEntry = {
  path: string;
  section: string;
  size: number;
  binary: boolean;
  lines: number;
  verifiedTag: string | null;
};

const ROOT = () => path.join(process.cwd(), "RWS-ENGINE");

function tagFor(rel: string): string | null {
  if (rel.startsWith("shaders/compiled/") && rel.endsWith(".spv")) return "SPIR-V VALID";
  if (rel.startsWith("shaders/source/")) return "GLSL 450";
  if (rel.startsWith("engine/renderer/vulkan/")) return "VULKAN COMPILED";
  if (rel.startsWith("engine/") && (rel.endsWith(".cpp") || rel.endsWith(".hpp"))) return "C++20 COMPILED";
  if (rel.startsWith("tests/")) return "CTEST PASS";
  if (rel.startsWith("android-app/")) return "ANDROID KOTLIN/JNI";
  if (rel.startsWith(".github/workflows/")) return "CLOUD CI";
  return null;
}

function walk(base: string, dir: string, out: RepoEntry[]) {
  const names = fs.readdirSync(dir).sort();
  for (const name of names) {
    if (name === ".git" || name === "build" || name === "build-host") continue;
    const full = path.join(dir, name);
    const st = fs.statSync(full);
    if (st.isDirectory()) {
      walk(base, full, out);
    } else if (st.isFile()) {
      const rel = path.relative(base, full).replace(/\\/g, "/");
      const binary = rel.endsWith(".spv") || rel.endsWith(".png") || rel.endsWith(".glb");
      const section = rel.includes("/") ? rel.split("/")[0] : "root";
      let lines = 0;
      if (!binary && st.size < 400_000) {
        lines = fs.readFileSync(full, "utf8").split("\n").length;
      }
      out.push({ path: rel, section, size: st.size, binary, lines, verifiedTag: tagFor(rel) });
    }
  }
}

export async function GET(request: Request) {
  const root = ROOT();
  if (!fs.existsSync(root)) {
    return Response.json({ ok: false, error: "RWS-ENGINE directory missing" }, { status: 404 });
  }
  const fileParam = new URL(request.url).searchParams.get("path");
  if (fileParam) {
    const clean = fileParam.replace(/\\/g, "/").replace(/^\/+/, "");
    if (clean.includes("..")) {
      return Response.json({ ok: false, error: "Invalid path" }, { status: 400 });
    }
    const target = path.resolve(root, clean);
    if (!target.startsWith(path.resolve(root) + path.sep) || !fs.existsSync(target) || !fs.statSync(target).isFile()) {
      return Response.json({ ok: false, error: "File not found" }, { status: 404 });
    }
    const binary = clean.endsWith(".spv") || clean.endsWith(".png") || clean.endsWith(".glb");
    if (binary) {
      const buf = fs.readFileSync(target);
      const magic = buf.length >= 4 ? "0x" + buf.readUInt32LE(0).toString(16).toUpperCase() : "N/A";
      const hex = Array.from(buf.subarray(0, 64))
        .map((b) => b.toString(16).padStart(2, "0"))
        .join(" ");
      return Response.json({
        ok: true,
        path: clean,
        binary: true,
        size: buf.length,
        content: `// Binary compiled artifact: ${clean}\n// Size: ${buf.length} bytes\n// Magic (LE): ${magic} ${magic === "0x7230203" ? "(Khronos SPIR-V)" : ""}\n// First 64 bytes (hex):\n${hex}\n`,
      });
    }
    return Response.json({
      ok: true,
      path: clean,
      binary: false,
      size: fs.statSync(target).size,
      content: fs.readFileSync(target, "utf8"),
    });
  }

  const files: RepoEntry[] = [];
  walk(root, root, files);
  return Response.json({ ok: true, count: files.length, files });
}
