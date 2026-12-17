#!/usr/bin/env python3
"""Inspects any binary glTF 2.0 (.glb) file and prints a structured JSON report."""
import json, pathlib, struct, sys

def inspect_glb(file_path: str) -> dict:
    p = pathlib.Path(file_path)
    data = p.read_bytes()
    if len(data) < 20:
        return {"valid": False, "error": "File smaller than GLB header"}
    magic, version, total = struct.unpack_from("<III", data, 0)
    if magic != 0x46546C67:
        return {"valid": False, "error": "Not a valid GLB file (bad magic)"}
    if version != 2:
        return {"valid": False, "error": f"Unsupported glTF version {version}"}
    if total > len(data):
        return {"valid": False, "error": "Declared length exceeds actual file size"}

    off = 12
    doc = None
    bin_bytes = 0
    while off + 8 <= total:
        c_len, c_type = struct.unpack_from("<II", data, off)
        off += 8
        if c_type == 0x4E4F534A and doc is None:
            doc = json.loads(data[off:off + c_len].decode("utf-8").rstrip(" \x00"))
        elif c_type == 0x004E4942:
            bin_bytes = c_len
        off += c_len
    if doc is None:
        return {"valid": False, "error": "Missing JSON chunk"}

    skins = doc.get("skins", [])
    joints = sum(len(s.get("joints", [])) for s in skins)
    accessors = doc.get("accessors", [])
    tris = 0
    for mesh in doc.get("meshes", []):
        for prim in mesh.get("primitives", []):
            if "indices" in prim:
                tris += accessors[prim["indices"]]["count"] // 3
            elif "POSITION" in prim.get("attributes", {}):
                tris += accessors[prim["attributes"]["POSITION"]]["count"] // 3
    clips = [a.get("name") or f"clip_{i}" for i, a in enumerate(doc.get("animations", []))]
    warnings = []
    if joints > 128:
        warnings.append(f"Joint count ({joints}) exceeds default GPU skinning SSBO budget (128).")
    if tris > 65000:
        warnings.append(f"Triangle count ({tris}) is heavy for mid-range mobile GPUs; consider LOD.")
    if len(data) > 25 * 1024 * 1024:
        warnings.append("File exceeds 25 MB mobile asset target.")

    return {
        "valid": True,
        "file": p.name,
        "bytes": len(data),
        "binBytes": bin_bytes,
        "version": version,
        "generator": doc.get("asset", {}).get("generator", "unknown"),
        "meshes": len(doc.get("meshes", [])),
        "triangles": tris,
        "skins": len(skins),
        "joints": joints,
        "materials": len(doc.get("materials", [])),
        "textures": len(doc.get("images", [])),
        "animations": clips,
        "warnings": warnings,
    }

if __name__ == "__main__":
    if len(sys.argv) < 2:
        print("Usage: inspect_glb.py <file.glb> [file2.glb ...]")
        sys.exit(2)
    results = [inspect_glb(arg) for arg in sys.argv[1:]]
    print(json.dumps(results if len(results) > 1 else results[0], indent=2, ensure_ascii=False))
