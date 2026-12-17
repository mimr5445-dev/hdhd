#!/usr/bin/env python3
"""Validates an asset.rws.json manifest against the RWS Engine taxonomy."""
import json, pathlib, sys

ALLOWED_TYPES = {"character", "environment", "vehicle", "object", "animation", "audio", "texture", "material"}

def validate_manifest(path: pathlib.Path) -> list[str]:
    errors = []
    try:
        doc = json.loads(path.read_text(encoding="utf-8"))
    except Exception as e:
        return [f"Invalid JSON: {e}"]
    for key in ("schema", "id", "type", "displayName", "source"):
        if key not in doc or not isinstance(doc[key], str) or not doc[key].strip():
            errors.append(f"Missing or empty string field: {key}")
    if doc.get("schema") != "rws.asset.v1":
        errors.append("schema must be 'rws.asset.v1'")
    if doc.get("type") not in ALLOWED_TYPES:
        errors.append(f"type must be one of {sorted(ALLOWED_TYPES)}")
    if "license" not in doc:
        errors.append("license field is mandatory for asset provenance")
    return errors

if __name__ == "__main__":
    if len(sys.argv) < 2:
        print("Usage: validate_asset.py <manifest.rws.json>")
        sys.exit(2)
    errs = validate_manifest(pathlib.Path(sys.argv[1]))
    if errs:
        print("INVALID:", *errs, sep="\n  - ")
        sys.exit(1)
    print("VALID:", sys.argv[1])
