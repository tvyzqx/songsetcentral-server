#!/usr/bin/env python3
"""Writes the list of everything a server bundle consists of (CycloneDX 1.6, JSON).

    sbom.py BUNDLE_DIR POCKETBASE_VERSION [APP_PUBSPEC_LOCK] > sbom.cdx.json

Read from the bundle itself, not from memory: the Go modules out of the
PocketBase program, the packages of the web app out of its NOTICES. Versions of
the web app's packages come from its pubspec.lock, when there is one.
"""
import hashlib
import json
import os
import re
import sys


def varint(data, at):
    value = shift = 0
    while True:
        byte = data[at]
        at += 1
        value |= (byte & 0x7F) << shift
        if byte < 0x80:
            return value, at
        shift += 7


def go_modules(path):
    """The modules in the build information every Go program carries."""
    with open(path, "rb") as f:
        data = f.read()
    for m in re.finditer(rb"\xff Go buildinf:", data):
        at = m.start()
        # Flag 2: two strings with their length, 32 bytes after the start.
        if not data[at + 15] & 2:
            continue
        length, start = varint(data, at + 32)
        go = data[start:start + length].decode()
        length, start = varint(data, start + length)
        info = data[start:start + length]
        if len(info) < 33:
            continue
        # The text stands between two marks of 16 bytes.
        text = info[16:-16].decode("utf-8", "replace")
        modules = []
        for line in text.splitlines():
            part = line.split("\t")
            if part[0] == "dep":
                modules.append((part[1], part[2]))
            elif part[0] == "=>" and modules:
                modules[-1] = (part[1], part[2])
        return go, modules
    raise SystemExit(f"sbom: no build information in {path}")


def web_packages(notices):
    """Package names of a Flutter app: every notice starts with its packages."""
    if not os.path.exists(notices):
        return []
    with open(notices, encoding="utf-8") as f:
        text = f.read()
    names = set()
    for notice in text.split("\n" + "-" * 80 + "\n"):
        for line in notice.split("\n\n")[0].splitlines():
            if re.fullmatch(r"[A-Za-z0-9_.+-]{2,60}", line.strip()):
                names.add(line.strip())
    return sorted(names)


def locked(path):
    if not path or not os.path.exists(path):
        return {}
    with open(path, encoding="utf-8") as f:
        text = f.read()
    return dict(re.findall(r'^  (\w+):\n(?:    .*\n|      .*\n)*?    version: "([^"]+)"', text, re.M))


def main():
    bundle, pocketbase = sys.argv[1:3]
    lock = locked(sys.argv[3] if len(sys.argv) > 3 else "")
    with open(os.path.join(bundle, "VERSION")) as f:
        version = f.read().strip()
    program = next(p for p in (os.path.join(bundle, n) for n in ("pocketbase", "pocketbase.exe")) if os.path.exists(p))
    go, modules = go_modules(program)
    with open(program, "rb") as f:
        digest = hashlib.sha256(f.read()).hexdigest()

    def library(name, number, purl, license=None):
        entry = {"type": "library", "bom-ref": purl, "name": name, "purl": purl}
        if number:
            entry["version"] = number
        if license:
            entry["licenses"] = [{"license": {"id": license}}]
        return entry

    components = [
        {
            "type": "application", "bom-ref": "pocketbase", "name": "PocketBase", "version": pocketbase,
            "purl": f"pkg:github/pocketbase/pocketbase@v{pocketbase}", "licenses": [{"license": {"id": "MIT"}}],
            "hashes": [{"alg": "SHA-256", "content": digest}],
        },
        library("go", go.replace("go", "", 1), f"pkg:generic/go@{go.replace('go', '', 1)}", "BSD-3-Clause"),
        library("qrcode-generator", "2.0.4", "pkg:npm/qrcode-generator@2.0.4", "MIT"),
    ]
    components += [library(n, v, f"pkg:golang/{n}@{v}") for n, v in modules]
    for name in web_packages(os.path.join(bundle, "pb_public", "assets", "NOTICES")):
        number = lock.get(name, "")
        components.append(library(name, number, f"pkg:pub/{name}" + (f"@{number}" if number else "")))
    seen = set()
    components = [c for c in components if not (c["bom-ref"] in seen or seen.add(c["bom-ref"]))]
    json.dump(
        {
            "bomFormat": "CycloneDX", "specVersion": "1.6", "version": 1,
            "metadata": {
                "component": {
                    "type": "application", "bom-ref": "songsetcentral-server", "name": "songsetcentral-server",
                    "version": version, "licenses": [{"license": {"id": "MIT"}}],
                },
            },
            "components": components,
        },
        sys.stdout, indent=1, sort_keys=True, ensure_ascii=False,
    )
    print()


main()
