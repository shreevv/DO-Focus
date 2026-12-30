"""Generate a real, optimized SPDX 2.3 JSON SBOM from package-lock.json and Cargo.lock."""
from __future__ import annotations

import hashlib
import json
import os
import re
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "packaging" / "sbom.spdx.json"


def spdx_id(prefix: str, name: str, version: str) -> str:
    clean = re.sub(r"[^A-Za-z0-9.-]", "-", f"{name}-{version}")
    return f"SPDXRef-{prefix}-{clean}"


def parse_npm_packages() -> list[dict]:
    lock_path = ROOT / "package-lock.json"
    if not lock_path.exists():
        return []
    data = json.loads(lock_path.read_text(encoding="utf-8"))
    pkgs = []
    seen = set()
    for path_key, meta in data.get("packages", {}).items():
        if not path_key or "node_modules/" not in path_key:
            continue
        name = path_key.split("node_modules/")[-1]
        ver = meta.get("version", "0.0.0")
        key = (name, ver)
        if key in seen:
            continue
        seen.add(key)
        entry = {
            "SPDXID": spdx_id("npm", name, ver),
            "name": name,
            "versionInfo": ver,
            "downloadLocation": meta.get("resolved") or "NOASSERTION",
            "filesAnalyzed": False,
            "licenseConcluded": meta.get("license") or "NOASSERTION",
            "licenseDeclared": meta.get("license") or "NOASSERTION",
            "externalRefs": [
                {
                    "referenceCategory": "PACKAGE-MANAGER",
                    "referenceType": "purl",
                    "referenceLocator": f"pkg:npm/{name.replace('@', '%40')}@{ver}",
                }
            ],
        }
        pkgs.append(entry)
    return pkgs


def parse_cargo_packages() -> list[dict]:
    lock_path = ROOT / "src-tauri" / "Cargo.lock"
    if not lock_path.exists():
        return []
    text = lock_path.read_text(encoding="utf-8")
    blocks = text.split("[[package]]")[1:]
    pkgs = []
    seen = set()
    for block in blocks:
        m_name = re.search(r'^name = "([^"]+)"', block, re.M)
        m_ver = re.search(r'^version = "([^"]+)"', block, re.M)
        if not m_name or not m_ver:
            continue
        name, ver = m_name.group(1), m_ver.group(1)
        if name == "do-focus" or (name, ver) in seen:
            continue
        seen.add((name, ver))
        m_src = re.search(r'^source = "([^"]+)"', block, re.M)
        src = m_src.group(1) if m_src else "NOASSERTION"
        pkgs.append(
            {
                "SPDXID": spdx_id("cargo", name, ver),
                "name": name,
                "versionInfo": ver,
                "downloadLocation": f"https://crates.io/crates/{name}/{ver}" if "crates.io" in src else "NOASSERTION",
                "filesAnalyzed": False,
                "licenseConcluded": "NOASSERTION",
                "licenseDeclared": "NOASSERTION",
                "externalRefs": [
                    {
                        "referenceCategory": "PACKAGE-MANAGER",
                        "referenceType": "purl",
                        "referenceLocator": f"pkg:cargo/{name}@{ver}",
                    }
                ],
            }
        )
    return pkgs


def main() -> None:
    pkg_json = json.loads((ROOT / "package.json").read_text(encoding="utf-8"))
    version = pkg_json["version"]
    npm_pkgs = parse_npm_packages()
    cargo_pkgs = parse_cargo_packages()
    all_pkgs = sorted(npm_pkgs + cargo_pkgs, key=lambda p: p["SPDXID"])

    root_pkg = {
        "SPDXID": "SPDXRef-Package-DO-Focus",
        "name": "DO Focus",
        "versionInfo": version,
        "downloadLocation": f"https://github.com/shreevv/DO-Focus/releases/tag/v{version}",
        "filesAnalyzed": False,
        "licenseConcluded": "MIT",
        "licenseDeclared": "MIT",
        "supplier": "Organization: DO Focus Contributors",
    }

    relationships = [
        {
            "spdxElementId": "SPDXRef-DOCUMENT",
            "relationshipType": "DESCRIBES",
            "relatedSpdxElement": "SPDXRef-Package-DO-Focus",
        }
    ]
    for p in all_pkgs:
        relationships.append(
            {
                "spdxElementId": "SPDXRef-Package-DO-Focus",
                "relationshipType": "DEPENDS_ON",
                "relatedSpdxElement": p["SPDXID"],
            }
        )

    ns_seed = f"do-focus-{version}-{len(all_pkgs)}"
    digest = hashlib.sha256(ns_seed.encode("utf-8")).hexdigest()[:16]

    doc = {
        "spdxVersion": "SPDX-2.3",
        "dataLicense": "CC0-1.0",
        "SPDXID": "SPDXRef-DOCUMENT",
        "name": f"DO Focus v{version} SBOM",
        "documentNamespace": f"https://github.com/shreevv/DO-Focus/sbom/{version}-{digest}",
        "creationInfo": {
            "created": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
            "creators": ["Tool: DO-Focus-generate_sbom.py"],
        },
        "packages": [root_pkg] + all_pkgs,
        "relationships": relationships,
    }

    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(doc, indent=2) + "\n", encoding="utf-8")
    print(f"Wrote {OUT} ({os.path.getsize(OUT):,} bytes) — npm={len(npm_pkgs)}, cargo={len(cargo_pkgs)}, total={len(all_pkgs)}")


if __name__ == "__main__":
    main()
