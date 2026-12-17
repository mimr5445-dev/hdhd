#!/usr/bin/env python3
"""CI Guard: Enforces Constitution Article 3 — RWS Engine MUST be 100% content-agnostic.
Scans RWS-ENGINE/engine/ for any hardcoded character, environment, or story names."""
import pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parents[2] / "engine"
FORBIDDEN = [
    r"\bcozmo\b",
    r"\bold\s*city\b",
    r"\brashed\b",
    r"\bdania\b",
    r"\baleppo\b",
    r"\bzaid\b",
    r"\bamira\b",
    r"\bsoldier\b",
    r"\bxbot\b",
    r"\bt72\b",
    r"\bunity\b",
    r"\bgodot\b",
    r"\bunreal\b",
    r"\bwebview\b",
]
pattern = re.compile("|".join(FORBIDDEN), re.IGNORECASE)

violations = []
scanned = 0
for path in sorted(ROOT.rglob("*")):
    if not path.is_file() or path.suffix not in {".hpp", ".h", ".cpp", ".cc", ".c"}:
        continue
    scanned += 1
    text = path.read_text(encoding="utf-8", errors="ignore")
    for lineno, line in enumerate(text.splitlines(), 1):
        m = pattern.search(line)
        if m:
            violations.append((str(path.relative_to(ROOT.parent)), lineno, m.group(0), line.strip()))

if violations:
    print("FAIL: Content-agnostic engine audit found forbidden references:")
    for rel, ln, tok, line in violations:
        print(f"  {rel}:{ln} [{tok}] -> {line}")
    sys.exit(1)

print(f"PASS: Scanned {scanned} C++ engine files — 0 hardcoded content references found.")
