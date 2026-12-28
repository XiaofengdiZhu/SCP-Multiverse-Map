"""Inspect the static atlas' exported GLBs without launching Blender or a browser."""

import argparse
import json
import math
import struct
from itertools import product
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
TIERS = ("-far", "-mid", "")
# Minimum contract per asset. Other GLBs are discovered automatically.
REGIONS = {
    "scarlet-king": ("SaltPan", "DaeviteCity", "Jeser", "SevenBrides", "Sanna"),
    "alagadda": ("City", "HangedKing", "Lords", "Ambassador"),
    "worm": ("Worm", "Feeler0", "Feeler1", "Feeler2", "Feeler3"),
    "lamplight": ("Anglerfish", "Lamplight", "Esca"),
}


def require(condition, message):
    if not condition:
        raise ValueError(message)


def read_glb(path):
    with path.open("rb") as f:
        magic, version, size, length, tag = struct.unpack("<4sIII4s", f.read(20))
        require(
            magic == b"glTF" and version == 2 and tag == b"JSON", "expected GLB 2.0"
        )
        require(
            size == path.stat().st_size and length <= size - 28, "incorrect GLB length"
        )
        doc = json.loads(f.read(length))
        binary, tag = struct.unpack("<I4s", f.read(8))
        require(tag == b"BIN\0" and f.tell() + binary == size, "invalid binary chunk")
        require(
            len(doc["buffers"]) == 1
            and 0 <= binary - doc["buffers"][0]["byteLength"] <= 3,
            "expected one embedded buffer",
        )
        for item in doc["bufferViews"]:
            require(
                item["buffer"] == 0
                and 0 <= item.get("byteOffset", 0) <= binary - item["byteLength"],
                "invalid buffer view",
            )
        return doc


def transform(node, point):
    # glTF column-major matrices, or scale then quaternion rotation then translation.
    if "matrix" in node:
        m = node["matrix"]
        return tuple(
            sum(a * m[4 * j + i] for j, a in enumerate((*point, 1))) for i in range(3)
        )
    x, y, z, w = node.get("rotation", (0, 0, 0, 1))
    a, b, c = (p * s for p, s in zip(point, node.get("scale", (1, 1, 1))))
    u, v, t = 2 * (y * c - z * b), 2 * (z * a - x * c), 2 * (x * b - y * a)
    rotated = (
        a + w * u + y * t - z * v,
        b + w * v + z * u - x * t,
        c + w * t + x * v - y * u,
    )
    return tuple(p + d for p, d in zip(rotated, node.get("translation", (0, 0, 0))))


def inspect(path, name, tier):
    doc = read_glb(path)
    accessors = doc["accessors"]
    nodes = doc["nodes"]
    materials = doc["materials"]
    seen, used, anchors = set(), set(), {}
    corners = []
    triangles = draws = 0

    def visit(index, parents):
        nonlocal triangles, draws
        require(
            0 <= index < len(nodes) and index not in seen,
            f"invalid or repeated node {index}",
        )
        seen.add(index)
        node = nodes[index]
        chain = (node, *parents)
        label = node.get("name", "")
        if label in REGIONS.get(name, ()):
            require(label not in anchors, f"duplicate {label} node")
            origin = (0, 0, 0)
            for parent in chain:
                origin = transform(parent, origin)
            anchors[label] = origin
        for child in node.get("children", []):
            visit(child, chain)
        if "mesh" not in node:
            return
        for primitive in doc["meshes"][node["mesh"]]["primitives"]:
            require(primitive.get("mode", 4) == 4, "expected triangle mesh")
            material = primitive["material"]
            require(0 <= material < len(materials), f"invalid material {material}")
            used.add(material)
            pos = accessors[primitive["attributes"]["POSITION"]]
            indices = accessors[primitive["indices"]] if "indices" in primitive else pos
            count = indices["count"]
            require(count > 0 and count % 3 == 0, "invalid triangle count")
            triangles += count // 3
            draws += 1
            bounds = list(zip(pos["min"], pos["max"]))
            require(
                len(bounds) == 3 and all(a <= b for a, b in bounds),
                "invalid position bounds",
            )
            for point in product(*bounds):
                for parent in chain:
                    point = transform(parent, point)
                require(all(math.isfinite(p) for p in point), "non-finite position")
                corners.append(point)

    for index in doc["scenes"][doc.get("scene", 0)]["nodes"]:
        visit(index, ())
    require(triangles, "no geometry in default scene")
    for node_name in REGIONS.get(name, ()):
        require(node_name in anchors, f"missing {node_name} node")
    clips = doc.get("animations", [])
    if name in REGIONS and tier:
        require(clips, "missing animation")
    for clip in clips:
        require(clip["channels"], "empty animation")
        for channel in clip["channels"]:
            require(channel["target"]["node"] in seen, "missing animation target")
            sampler = clip["samplers"][channel["sampler"]]
            times = accessors[sampler["input"]]
            values = accessors[sampler["output"]]
            factor = 3 if sampler.get("interpolation") == "CUBICSPLINE" else 1
            require(
                times["count"] > 0
                and (
                    channel["target"]["path"] == "weights"
                    or times["count"] * factor == values["count"]
                ),
                "animation key count mismatch",
            )
    images = doc.get("images", [])
    require(all("bufferView" in img for img in images), "expected embedded images")
    low, high = [list(map(op, zip(*corners))) for op in (min, max)]
    size = [round(b - a, 5) for a, b in zip(low, high)]
    require(max(size) > 0, "zero extent")
    return dict(
        file=path.name,
        bytes=path.stat().st_size,
        triangles=triangles,
        primitives=draws,
        materials=len(used),
        nodes=len(seen),
        image_bytes=sum(
            doc["bufferViews"][img["bufferView"]]["byteLength"] for img in images
        ),
        animations=[a.get("name", "") for a in clips],
        anchors=anchors,
        size=size,
        bounds=[low, high],
    )


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("names", nargs="*", help="asset stems, e.g. scarlet-king")
    parser.add_argument(
        "--report", action="store_true", help="also write temp/assets.json"
    )
    args = parser.parse_args()
    directory = ROOT / "assets"
    names = args.names or sorted(
        set(REGIONS)
        | {
            p.stem.removesuffix("-mid").removesuffix("-far")
            for p in directory.glob("*.glb")
        }
    )
    rows, errors, warnings = [], [], []
    print(
        f"{'Model':30} {'Bytes':>10} {'Tris':>8} {'Prims':>6} {'Mats':>5} {'Nodes':>6} {'Anims':>6}    Size XYZ"
    )
    for name in names:
        if not name or Path(name).name != name:
            parser.error("specify asset stems only")
        levels = []
        for tier, suffix in enumerate(TIERS):
            path = directory / f"{name}{suffix}.glb"
            try:
                row = inspect(path, name, tier)
            except (
                OSError,
                ValueError,
                KeyError,
                IndexError,
                TypeError,
                struct.error,
            ) as exc:
                errors.append(f"{path.name}: {type(exc).__name__} {exc}")
                continue
            levels.append(row)
            rows.append(row)
            print(
                "{file:30} {bytes:10} {triangles:8} {primitives:6} {materials:5} {nodes:6} {clips:6}    {size}".format(
                    **row, clips=len(row["animations"])
                )
            )
        for prev, current in zip(levels, levels[1:]):
            if current["triangles"] <= prev["triangles"]:
                warnings.append(
                    f"{name}: triangle count does not increase at {current['file']}"
                )
            # Flag a displaced origin as well as an unexpected change in scale.
            delta = max(
                abs(a - b)
                for p, q in zip(prev["bounds"], current["bounds"])
                for a, b in zip(p, q)
            )
            if delta > 0.1 * max(current["size"]):
                warnings.append(
                    f"{name}: check placement and bounds of {current['file']}"
                )
            for label, point in current["anchors"].items():
                if math.dist(prev["anchors"][label], point) > 0.01 * max(
                    current["size"]
                ):
                    warnings.append(f"{current['file']}: check {label} node origin")
    for warning in warnings:
        print("WARN", warning)
    for error in errors:
        print("ERROR", error)
    if args.report:
        report = ROOT / "temp/assets.json"
        report.parent.mkdir(exist_ok=True)
        report.write_text(
            json.dumps(
                dict(models=rows, warnings=warnings, errors=errors),
                ensure_ascii=False,
                indent=2,
            ),
            encoding="utf8",
        )
    return int(bool(errors))


if __name__ == "__main__":
    raise SystemExit(main())
