"""Scarlet King | Khahrahk. Run with bridge.py in the dedicated atlas instance.
Authoring convention: (right, height, depth towards viewer), in atlas units.
"""

import bpy
from mathutils import Vector as V
from math import pi, sin, cos, tau, sqrt
from collections import defaultdict
from pathlib import Path
from random import Random

random = Random(231)


assert not bpy.data.is_dirty, "Save edits before rebuilding"
assert bpy.app.driver_namespace["atlas_mcp"].is_serving()
root = Path.cwd()
assert (root / "atlas.js").is_file()

scene = bpy.context.scene
assert not bpy.data.filepath or Path(bpy.data.filepath) == root / "art/khahrakh.blend"
# Never replace hand edits in another open scene.
assert all(
    o.get("atlas") or (not bpy.data.filepath and o.name in ("Cube", "Light", "Camera"))
    for o in scene.objects
)
for obj in list(scene.objects):
    if obj.name in ("Cube", "Light", "Camera") or obj.get("atlas"):
        bpy.data.objects.remove(obj, do_unlink=True)
assert len(scene.objects) == 0
for data in (
    bpy.data.meshes,
    bpy.data.materials,
    bpy.data.actions,
    bpy.data.cameras,
    bpy.data.lights,
):
    for block in list(data):
        if block.users == 0:
            data.remove(block)
mats = {}


def material(name, hex, metal=0, rough=0.5, fire=0):
    c = [(int(hex[i : i + 2], 16) / 255) ** 2.2 for i in (0, 2, 4)]
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    mat.diffuse_color = (*c, 1)
    node = mat.node_tree.nodes.get("Principled BSDF")
    for slot, value in {
        "Base Color": (*c, 1),
        "Roughness": rough,
        "Metallic": metal,
        "Emission Color": (*c, 1),
        "Emission Strength": fire,
    }.items():
        node.inputs[slot].default_value = value
    mats[name] = mat
    return name


ink = material("Void", "09050f", 0.01, 0.76)
skin = material("Cinder", "361321", 0.13, 0.41)
ridge = material("Sinew", "711323", 0.1, 0.38)
blood = material("Vascular", "c61524", 0.05, 0.43, 0.15)
horn = material("Pitch", "1c0c18", 0.16, 0.35)
edge = material("Carapace", "681124", 0.22, 0.35)
iron = material("Fetters", "56404a", 0.54, 0.38)
red = material("Brand", "fc1126", 0.11, 0.29, 1.25)
light = material("Glare", "ff9446", 0.04, 0.32, 1.32)
ivory = material("Ivory", "ffe6ce", 0.08, 0.32, 0.4)
parts = defaultdict(lambda: [[], [], []])


def mesh(mat, pts, faces, smooth=False):
    vs, fs, ss = parts[part, mat]
    k = len(vs)
    vs.extend((x, -d, h) for x, h, d in pts)
    fs.extend(tuple(k + j for j in f) for f in faces)
    ss.extend([smooth] * len(faces))


def grid(mat, rows, wrap=False, smooth=True, caps=False):
    n = len(rows[0])
    faces = []
    for i in range(len(rows) - 1):
        for j in range(n if wrap else n - 1):
            a = i * n + j
            b = i * n + (j + 1) % n
            faces.append((a, b, b + n, a + n))
    if caps:
        faces.extend(
            [list(reversed(range(n))), list(range((len(rows) - 1) * n, len(rows) * n))]
        )
    mesh(mat, [p for row in rows for p in row], faces, smooth)


def tube(mat, path, r, N=7, smooth=True, closed=False):
    p = list(map(V, path))
    rows = []
    for i, v in enumerate(p):
        tangent = (
            p[(i + 1) % len(p) if closed else min(i + 1, len(p) - 1)]
            - p[i - 1 if i or closed else 0]
        ).normalized()
        if not i:
            normal = V((0, 0, 1)) if abs(tangent.z) < 0.93 else V((1, 0, 0))
        side = tangent.cross(normal).normalized()
        normal = side.cross(tangent).normalized()
        radius = r[i] if isinstance(r, list) else r
        rows.append(
            [
                v + radius * (normal * cos(j * tau / N) + side * sin(j * tau / N))
                for j in range(N)
            ]
        )
    grid(mat, rows + rows[:1] if closed else rows, True, smooth, not closed)


def orb(mat, c, w, h, d, n=12, m=8, faceted=False):
    x, y, z = c
    grid(
        mat,
        [
            [
                (x + w * cos(a) * cos(b), y + h * sin(b), z + d * sin(a) * cos(b))
                for a in [j * tau / n for j in range(n)]
            ]
            for b in [pi * (i / m - 0.5) for i in range(m + 1)]
        ],
        True,
        not faceted,
    )


def plate(mat, outline, peak, rim=None, r=0.009):
    # Folded plates have an actual keel and a recessed return on the back.
    n = len(outline)
    back = [(x, y, z - 0.046) for x, y, z in outline]
    mesh(
        mat,
        outline + [peak] + back,
        [(i, (i + 1) % n, n) for i in range(n)]
        + [(i, i + n + 1, (i + 1) % n + n + 1, (i + 1) % n) for i in range(n)]
        + [list(range(2 * n, n, -1))],
    )
    if rim:
        tube(rim, outline, r, 5, False, True)


def gem(mat, x, y, z, w, h, d=0.035, rim=None):
    plate(
        mat,
        [(x, y + h, z), (x + w, y, z), (x, y - h, z), (x - w, y, z)],
        (x, y, z + d),
        rim,
    )


# Shape-preserving sweeps through anatomical landmarks.
def curve(points, steps):
    seq = [V(p) for p in points]
    out = []
    for i, (b, c) in enumerate(zip(seq, seq[1:])):
        a = seq[max(0, i - 1)]
        d = seq[min(i + 2, len(seq) - 1)]
        for k in range(steps):
            t = k / steps
            out.append(
                b
                + 0.5
                * t
                * (
                    c
                    - a
                    + t * (2 * a - 5 * b + 4 * c - d + t * (-a + 3 * b - 3 * c + d))
                )
            )
    return out + [seq[-1]]


def vein(mat, p, rs, n=9, k=5):
    spans = curve([(*x, r) for x, r in zip(p, rs)], k)
    tube(mat, [x.xyz for x in spans], [max(0.001, x.w) for x in spans], n)


def loop(mat, x, h, z, w, d, r):
    tube(
        mat,
        [(x + w * sin(a * tau / 32), h, z + d * cos(a * tau / 32)) for a in range(32)],
        r,
        8,
        True,
        True,
    )


def loft(mat, levels, cx=0, N=36, flute=0):
    rows = []
    for y, w, d, z in curve(levels, 4):
        row = []
        for j in range(N):
            a = j * tau / N
            f = 1 + flute * (sin(9 * a + 2 * y) + 0.47 * sin(14 * a - 4 * y))
            row.append((cx + sin(a) * w * f, y, z + cos(a) * d * f))
        rows.append(row)
    grid(mat, rows, True, True, True)


part = "Spine"
loft(
    skin,
    [
        (-1.75, 0.44, 0.32, -0.12),
        (-1.32, 0.402, 0.27, -0.09),
        (-1.05, 0.329, 0.226, -0.04),
        (-0.67, 0.46, 0.27, 0),
        (-0.3, 0.615, 0.318, 0),
        (0.01, 0.67, 0.31, 0),
        (0.15, 0.61, 0.27, 0),
        (0.245, 0.351, 0.21, 0),
        (0.35, 0.194, 0.17, 0.01),
        (0.68, 0.147, 0.158, 0.073),
    ],
    N=48,
    flute=0.02,
)
for s in (-1, 1):
    for j in range(6):
        y = 0.055 - j * 0.183
        w = 0.684 - j * 0.048
        vein(
            ridge,
            [
                (s * 0.028, y - 0.121, 0.323 - j * 0.014),
                (s * w * 0.52, y - 0.105, 0.314 - j * 0.014),
                (s * w * 0.89, y + 0.016, 0.173),
                (s * w, y + 0.038, -0.05),
                (s * w * 0.7, y - 0.049, -0.232),
                (s * 0.052, y - 0.168, -0.339 + j * 0.014),
            ],
            [0.018, 0.078, 0.073, 0.06, 0.064, 0.018],
        )
        vein(
            horn,
            [
                (s * w * 0.42, y - 0.175, 0.31 - 0.011 * j),
                (s * w * 0.82, y - 0.051, 0.234),
                (s * (w + 0.03), y + 0.018, 0.035),
                (s * w * 0.86, y - 0.042, -0.197),
            ],
            [0.006, 0.049, 0.03, 0.004],
        )
    for j in range(4):
        x = 0.072 + j * 0.038
        vein(
            ridge,
            [
                (s * x, 0.704, 0.135),
                (s * (0.063 + j * 0.033), 0.397, 0.151),
                (s * (0.31 + j * 0.091), 0.184, 0.172 - j * 0.052),
                (s * 0.76, 0.05, 0.05),
            ],
            [0.026, 0.028, 0.056, 0.01],
        )
        vein(
            ridge,
            [
                (s * (0.38 + j * 0.028), -0.514, 0.125),
                (s * (0.194 + j * 0.054), -1, 0.195 - j * 0.042),
                (s * (0.29 + j * 0.036), -1.34, 0.099),
                (s * 0.56, -1.94, 0.14),
            ],
            [0.02, 0.048, 0.037, 0.001],
        )
    # Swept organic shoulder blades.
    for j in range(3):
        x = 0.709 + 0.094 * j
        y = 0.059 - 0.174 * j
        p = [
            (s * (x - 0.17), y - 0.128, 0.026),
            (s * x, y, 0.025),
            (s * (x + 0.158), y + 0.204, -0.069),
            (s * (x + 0.114), y + 0.411, -0.081),
        ]
        vein(edge, p, [0.123, 0.178, 0.081, 0.001], 14, 7)
        vein(
            blood,
            [
                (x1 + s * 0.021, y1, z1 + r)
                for (x1, y1, z1), r in zip(p, [0.095, 0.17, 0.074, 0])
            ],
            [0.001, 0.018, 0.012, 0.001],
        )
    for j in range(4):
        y = -0.242 * j
        vein(
            horn,
            [
                (s * 0.14, y, -0.287),
                (s * 0.4, y + 0.09, -0.285),
                (s * 0.63, y + 0.12, -0.417),
                (s * (0.864 - j * 0.075), y + 0.23, -0.576),
            ],
            [0.035, 0.074, 0.041, 0.001],
        )
for i in range(13):
    y = 0.368 - 0.149 * i
    z = -0.347 + 0.13 * max(0, y * 3)
    vein(
        horn,
        [
            (0, y + 0.03, z + 0.15),
            (0, y, z),
            (0, y - 0.106, z - 0.107),
            (0, y - 0.201, z - 0.069),
        ],
        [0.087, 0.084, 0.049, 0.001],
        8,
    )
    orb(blood, (0, y, z - 0.074), 0.014, 0.043, 0.009, 7, 5)
# Seven watchful sockets, in three pairs and one at the solar plexus.
part = "Eyes"
for j, (cx, h, w, z) in enumerate(
    [
        (-0.294, 0.038, 0.169, 0.337),
        (0.294, 0.038, 0.169, 0.337),
        (-0.263, -0.253, 0.145, 0.331),
        (0.263, -0.253, 0.145, 0.331),
        (-0.213, -0.542, 0.13, 0.301),
        (0.213, -0.542, 0.13, 0.301),
        (0, -0.812, 0.145, 0.275),
    ]
):
    w *= 1.13
    z += 0.032
    direction = -1 if cx < 0 else 1 if cx else 0

    def lens(f, t, b):
        return (cx + w * f, h + w * (0.265 * f * direction + t), z + b - 0.035 * f * f)

    for s in (-1, 1):
        rows = []
        for i in range(8):
            f = i / 7
            rows.append(
                [
                    lens(
                        u,
                        s * 0.468 * f * (1 - u * u),
                        0.049 * (1 - f * f) * (1 - u * u),
                    )
                    for u in [k / 12 for k in range(-12, 13)]
                ]
            )
        grid(red, rows)
        for radius, scale, d, mat in [
            (0.023, 0.519, 0.004, horn),
            (0.027, 0.69, -0.005, ridge),
            (0.009, 0.825, -0.015, blood),
        ]:
            path = [
                lens(u * 1.14, s * scale * (1 - u * u), d)
                for u in [k / 12 for k in range(-12, 13)]
            ]
            tube(
                mat,
                path,
                [0.001 + radius * sin(pi * i / 24) ** 0.65 for i in range(25)],
                6,
            )
    orb(light, (cx, h, z + 0.042), w * 0.291, w * 0.356, 0.015)
    orb(ink, (cx, h, z + 0.056), w * 0.118, w * 0.35, 0.012)
    orb(ivory, (cx - 0.017, h + 0.018, z + 0.068), 0.009, 0.009, 0.005, 8, 5)

# The brow is uninterrupted, with no facial eyes. Teeth follow the curvature of the mouth.
part = "Skull"
loft(
    horn,
    [
        (0.426, 0.037, 0.071, 0.228),
        (0.495, 0.156, 0.163, 0.21),
        (0.611, 0.236, 0.205, 0.185),
        (0.742, 0.289, 0.236, 0.184),
        (0.952, 0.349, 0.299, 0.145),
        (1.16, 0.279, 0.253, 0.114),
        (1.267, 0.152, 0.169, 0.089),
        (1.303, 0.018, 0.026, 0.092),
    ],
    N=52,
)


def mouth(f, t):
    return (
        0.252 * f,
        0.636 + 0.087 * f * f + 0.081 * t * (1 - 0.66 * f * f),
        0.422 - 0.106 * f * f + 0.019 * t,
    )


grid(ink, [[mouth(k / 24, i / 5) for k in range(-24, 25)] for i in range(-5, 6)])
for s in [-1, 1]:
    tube(ridge, [mouth(k / 24, s * 1.04) for k in range(-24, 25)], 0.015)
    for i in range(17):
        f = (i - 8 + 0.19 * s) / 8.81
        x, y, z = mouth(f, s * 0.953)
        l = (0.089 + 0.02 * sin(9 * i) + 0.042 * (i in [2, 14])) * (1 - 0.65 * f * f)
        tube(
            ivory,
            [
                (x, y, z + 0.009),
                (x - 0.001 * f, y - s * l * 0.34, z + 0.018),
                (x - s * 0.008, y - s * l, z + 0.016),
            ],
            [0.014, 0.011, 0.0005],
            7,
        )
    for i in range(4):
        vein(
            skin,
            [
                (s * (0.172 + i * 0.027), 0.747 + i * 0.028, 0.363),
                (s * (0.235 + i * 0.018), 0.897, 0.345 - i * 0.026),
                (s * (0.191 + i * 0.025), 1.167, 0.269 - 0.023 * i),
                (s * 0.112, 1.264, 0.19),
            ],
            [0.002, 0.019, 0.011, 0.001],
        )
    vein(
        edge,
        [
            (s * 0.183, 0.543, 0.321),
            (s * 0.252, 0.618, 0.271),
            (s * 0.327, 0.665, 0.132),
            (s * 0.475, 0.562, 0.037),
        ],
        [0.02, 0.061, 0.047, 0.001],
    )
    for j in range(2):
        vein(
            horn,
            [
                (s * 0.183, 0.579, 0.231),
                (s * 0.247, 0.51, 0.231),
                (s * (0.329 + j * 0.036), 0.486 - j * 0.078, 0.26),
                (s * (0.298 + j * 0.067), 0.388 - j * 0.09, 0.242),
            ],
            [0.037, 0.028, 0.014, 0.001],
        )
# Flame-like antlers in several depth planes, with split tines and bark ridges.
for s in (-1, 1):

    def bough(points, width):
        p = [(s * x, y + 0.029 * sin(7 * x + s), z) for x, y, z in points]
        n = len(p)
        r = [width * (1 - i / (n - 1)) ** 0.68 + 0.0009 for i in range(n)]
        vein(horn, p, r, 13 if width > 0.09 else 8)
        vein(
            edge,
            [(x, y, z + 0.941 * d) for (x, y, z), d in zip(p, r)],
            [d * 0.16 for d in r],
            5,
        )
        if width > 0.08:
            vein(
                blood,
                [(x + s * d * 0.47, y, z + 0.864 * d) for (x, y, z), d in zip(p, r)],
                [0.057 * d for d in r],
                5,
            )

    bough(
        [
            (0.203, 0.996, 0.121),
            (0.398, 1.107, 0.07),
            (0.564, 1.37, 0.006),
            (0.586, 1.628, -0.073),
            (0.474, 1.886, -0.038),
            (0.543, 2.161, 0.035),
        ],
        0.153,
    )
    bough(
        [
            (0.517, 1.324, 0.015),
            (0.361, 1.526, 0.05),
            (0.381, 1.71, 0.098),
            (0.315, 1.814, 0.112),
        ],
        0.072,
    )
    bough(
        [
            (0.56, 1.545, -0.046),
            (0.748, 1.735, -0.091),
            (0.799, 1.956, -0.111),
            (0.952, 2.058, -0.026),
        ],
        0.076,
    )
    bough(
        [
            (0.234, 0.921, 0.044),
            (0.567, 1.003, -0.022),
            (0.801, 1.185, -0.078),
            (0.934, 1.464, -0.12),
            (1.145, 1.581, -0.068),
            (1.227, 1.827, 0.008),
        ],
        0.129,
    )
    bough([(0.779, 1.143, -0.066), (0.741, 1.341, 0.008), (0.806, 1.508, 0.063)], 0.063)
    bough(
        [
            (0.951, 1.413, -0.126),
            (1.185, 1.364, -0.11),
            (1.346, 1.422, -0.063),
            (1.465, 1.594, -0.05),
        ],
        0.073,
    )
    bough(
        [(1.179, 1.354, -0.112), (1.391, 1.263, -0.176), (1.531, 1.292, -0.14)], 0.037
    )
    bough(
        [
            (0.23, 0.82, 0.065),
            (0.46, 0.823, -0.072),
            (0.732, 0.962, -0.158),
            (1.023, 1.121, -0.15),
            (1.286, 1.058, -0.225),
            (1.55, 1.148, -0.17),
        ],
        0.101,
    )
    bough(
        [
            (0.452, 0.803, -0.058),
            (0.666, 0.72, -0.119),
            (0.828, 0.796, -0.112),
            (0.991, 0.773, -0.098),
        ],
        0.05,
    )
    bough([(0.934, 1.08, -0.135), (1.145, 0.887, -0.218), (1.406, 0.923, -0.13)], 0.056)
    bough(
        [
            (0.308, 1.048, 0.08),
            (0.519, 1.205, 0.232),
            (0.593, 1.426, 0.341),
            (0.526, 1.517, 0.366),
        ],
        0.076,
    )
    bough(
        [
            (0.207, 0.888, 0.001),
            (0.468, 1.04, -0.296),
            (0.703, 1.114, -0.506),
            (0.782, 1.311, -0.611),
        ],
        0.096,
    )
    bough(
        [(0.469, 1.05, -0.294), (0.451, 1.345, -0.452), (0.296, 1.562, -0.617)], 0.057
    )
# Suspended angular crown like the sigil in the silhouette reference.
part = "Crown"
for s in [-1, 1]:
    vein(
        red,
        [
            (0, 1.548, 0.154),
            (s * 0.12, 1.618, 0.132),
            (s * 0.232, 1.584, 0.052),
            (s * 0.331, 1.943, -0.011),
        ],
        [0.024, 0.036, 0.034, 0.001],
        7,
    )
    vein(
        blood,
        [
            (s * 0.217, 1.565, 0.048),
            (s * 0.149, 1.694, 0.097),
            (s * 0.109, 1.811, 0.082),
        ],
        [0.021, 0.024, 0.001],
    )
    vein(
        edge,
        [(s * 0.243, 1.6, 0.067), (s * 0.164, 1.552, -0.148), (0, 1.607, -0.229)],
        [0.026, 0.026, 0.034],
    )
gem(red, 0, 1.778, 0.141, 0.071, 0.352, 0.039)
gem(light, 0, 1.77, 0.192, 0.024, 0.174, 0.02)

part = "Arms"


def flesh(p, r):
    vein(skin, p, r, 16)
    for i in range(6):
        a = tau * i / 6
        vein(
            ridge if i % 2 else horn,
            [
                (x + 0.865 * d * cos(a), y, z + 0.91 * d * sin(a))
                for (x, y, z), d in zip(p, r)
            ],
            [d * 0.126 for d in r],
            6,
        )


flesh(
    [
        (0.572, 0.059, 0.005),
        (0.807, 0.037, 0.005),
        (1.056, 0.136, 0.044),
        (1.284, 0.244, 0.118),
        (1.45, 0.283, 0.199),
    ],
    [0.165, 0.232, 0.202, 0.145, 0.128],
)
vein(
    ridge,
    [
        (0.822, 0.053, 0.12),
        (1.058, 0.084, 0.152),
        (1.271, 0.192, 0.19),
        (1.402, 0.27, 0.242),
    ],
    [0.066, 0.138, 0.096, 0.033],
    12,
)
flesh(
    [
        (1.392, 0.257, 0.16),
        (1.503, 0.386, 0.214),
        (1.545, 0.625, 0.287),
        (1.56, 0.933, 0.316),
        (1.595, 1.164, 0.346),
    ],
    [0.131, 0.182, 0.167, 0.098, 0.093],
)
vein(
    horn,
    [(1.478, 0.389, 0.19), (1.69, 0.638, 0.155), (1.768, 0.912, 0.15)],
    [0.105, 0.081, 0.001],
)
flesh(
    [
        (-0.639, 0.044, -0.006),
        (-0.85, -0.175, 0.035),
        (-0.99, -0.446, 0.024),
        (-1.079, -0.802, 0.135),
        (-1.13, -0.909, 0.212),
    ],
    [0.199, 0.236, 0.188, 0.121, 0.108],
)
flesh(
    [
        (-1.093, -0.794, 0.14),
        (-1.183, -0.959, 0.306),
        (-1.32, -1.096, 0.571),
        (-1.445, -1.218, 0.872),
    ],
    [0.123, 0.178, 0.162, 0.091],
)
vein(
    edge,
    [(-1.076, -0.862, 0.243), (-1.369, -0.794, 0.314), (-1.556, -0.608, 0.446)],
    [0.119, 0.071, 0.002],
)
# Open five-fingered hand thrust towards the viewer.
orb(skin, (-1.48, -1.289, 0.978), 0.193, 0.173, 0.123)
for i in range(4):
    x = -1.63 + 0.088 * i
    y = -1.306 - 0.038 * sin(i)
    s = (i - 1.5) * 0.069
    p = [
        (x, y, 1.01),
        (x + s, y - 0.112, 1.113),
        (x + 1.5 * s, y - 0.149, 1.252),
        (x + 1.7 * s, y - 0.137, 1.395),
    ]
    vein(skin, p, [0.059, 0.053, 0.037, 0.024], 9)
    vein(
        horn,
        [
            p[-2],
            p[-1],
            (x + 1.56 * s, y - 0.068, 1.472),
            (x + 1.25 * s, y + 0.061, 1.513),
        ],
        [0.033, 0.032, 0.021, 0.001],
    )
    vein(
        ridge,
        [(-1.459, -1.219, 0.846), (x, y - 0.032, 0.956), p[1], p[2]],
        [0.006, 0.021, 0.014, 0.001],
    )
vein(
    skin,
    [
        (-1.355, -1.29, 0.991),
        (-1.256, -1.188, 1.013),
        (-1.199, -1.092, 1.135),
        (-1.221, -1.049, 1.216),
    ],
    [0.086, 0.067, 0.043, 0.005],
)
vein(
    horn,
    [(-1.206, -1.11, 1.124), (-1.219, -1.046, 1.227), (-1.294, -1.035, 1.336)],
    [0.044, 0.035, 0.001],
)
# Raised fist and straight sword entering the roots.
part = "Sword"


def blade(x, y, z):
    return (1.625 + x - 0.115 * (y - 1.312), y, 0.399 + z - 0.105 * (y - 1.312))


tube(iron, [blade(0, 0.825, 0), blade(0, 1.71, 0)], 0.052, 12)
for s in [-1, 1]:
    vein(
        edge,
        [
            blade(0, 1.641, 0),
            blade(s * 0.166, 1.644, 0.003),
            blade(s * 0.315, 1.609, 0),
            blade(s * 0.401, 1.517, 0.018),
        ],
        [0.065, 0.044, 0.052, 0.001],
    )
    vein(
        red,
        [
            blade(0, 1.672, 0.052),
            blade(s * 0.266, 1.663, 0.042),
            blade(s * 0.385, 1.541, 0.023),
        ],
        [0.016, 0.012, 0.001],
    )
    plate(
        blood,
        [
            blade(0, 1.657, 0.063),
            blade(s * 0.129, 1.722, 0),
            blade(s * 0.095, 3.696, 0),
            blade(0, 4.16, 0),
        ],
        blade(s * 0.042, 2.552, 0.089),
    )
    tube(
        red,
        [
            blade(s * 0.128, 1.732, 0.008),
            blade(s * 0.096, 3.69, 0.008),
            blade(0, 4.16, 0),
        ],
        [0.012, 0.011, 0.001],
        6,
    )
tube(
    horn,
    [blade(0, 1.704, 0.083), blade(0, 2.992, 0.088), blade(0, 3.936, 0.038)],
    [0.034, 0.021, 0.001],
)
gem(edge, *blade(0, 0.844, 0), 0.091, 0.157, 0.085)
orb(skin, (1.598, 1.309, 0.349), 0.139, 0.218, 0.103)
for j in range(4):
    y = 1.509 - j * 0.088
    vein(
        ridge,
        [
            blade(0.04, y, -0.088),
            blade(0.131, y - 0.011, 0.018),
            blade(0.061, y, 0.097),
            blade(-0.059, y - 0.002, 0.092),
            blade(-0.107, y - 0.042, 0.025),
        ],
        [0.045, 0.054, 0.051, 0.041, 0.019],
        10,
    )
vein(
    skin,
    [
        blade(-0.085, 1.202, -0.034),
        blade(-0.137, 1.27, 0.055),
        blade(-0.071, 1.385, 0.138),
        blade(0.041, 1.43, 0.132),
    ],
    [0.084, 0.069, 0.055, 0.004],
)
# Lower body dissipates in braided, torn streamers underneath the roots.
part = "Shroud"
loft(
    ink,
    [
        (-2.88, 0.09, 0.1, -0.36),
        (-2.43, 0.467, 0.337, -0.22),
        (-1.873, 0.546, 0.367, -0.148),
        (-1.478, 0.44, 0.338, -0.09),
        (-1.16, 0.311, 0.253, -0.05),
    ],
    flute=0.041,
)
for j in range(24):
    a = j * tau / 24
    phase = random.uniform(0, tau)
    length = random.uniform(1.63, 2.37)
    reach = random.uniform(0.34, 1.81)
    rows = []
    for k in range(25):
        t = k / 24
        row = []
        for i in range(7):
            f = i / 6 - 0.5
            u = a + 0.42 * f * (1 - t**3) + t * t * 1.19
            r = (
                0.383
                + 0.29 * t
                + (reach - 0.56) * t**2.2
                + 0.072 * cos(10 * t + phase)
                + 0.06 * cos(f * tau + t * 4)
            )
            x = sin(u) * r + 0.147 * sin(phase + t * 8) * t
            h = -1.144 - length * t - 0.055 * cos(u * 8)
            z = -0.085 + 0.68 * cos(u) * r - 0.238 * t
            row.append((x, h, z))
        rows.append(row)
    grid([skin, horn, ink, skin][j % 4], rows)
    tube(
        ridge if j % 4 else blood,
        [row[3] for row in rows],
        [0.021 * sin(pi * i / 24) + 0.001 for i in range(25)],
        5,
    )
    if j % 2:
        tube(
            horn,
            [row[0] for row in rows],
            [0.048 * (1 - i / 24) + 0.001 for i in range(25)],
            6,
        )
for s in [-1, 1]:
    # Long shadow curls with individually split ends.
    for j in range(6):
        h = -1.36 - j * 0.121
        d = -0.24 + 0.17 * cos(j * 1.4)
        p = [
            (s * 0.304, -1.159, d),
            (s * 0.562, h, d + 0.09),
            (s * (0.92 + 0.07 * j), h - 0.377, d + 0.36),
            (s * (1.643 - 0.076 * j), h - 0.594, d + 0.158),
            (
                s * (1.968 - 0.11 * j + 0.226 * sin(j * 2.45 + s)),
                h - 0.723 - 0.144 * j + 0.23 * sin(j * 3.6 + s),
                d - 0.06,
            ),
            (
                s * (2.19 - 0.131 * j + 0.408 * sin(j * 2.45 + s)),
                h - 0.67 - 0.18 * j + 0.41 * sin(j * 3.6 + s),
                d - 0.127,
            ),
        ]
        vein(
            ink if j % 2 else ridge,
            p,
            [0.014, 0.095, 0.103, 0.064, 0.039, 0.001],
            10,
            8,
        )
        vein(
            blood if j % 3 == 0 else skin,
            [(x, y + 0.022, z + 0.069) for x, y, z in p],
            [0.002, 0.036, 0.034, 0.016, 0.011, 0.001],
            6,
        )
    for j in range(9):
        y = 0.073 - 0.062 * j
        x = 0.591 + 0.015 * j
        z = -0.196 - 0.037 * j
        vein(
            horn if j % 2 else skin,
            [
                (s * x, y, z),
                (s * (x + 0.19), y - 0.26, z - 0.11),
                (s * (0.868 + 0.18 * sin(j)), y - 0.72, z - 0.23),
                (s * (0.96 + 0.036 * j), y - 1.249, z - 0.12),
                (s * (1.46 + 0.19 * cos(j)), y - 1.671, z + 0.206),
            ],
            [0.056, 0.064, 0.043, 0.022, 0.001],
        )
part = "Chains"


def chain(p):
    # Resample by distance to keep alternating links interlocked.
    path = curve(p, 22)
    lengths = [0]
    for a, b in zip(path, path[1:]):
        lengths.append(lengths[-1] + (a - b).length)
    count = round(lengths[-1] / 0.112)
    j = 1
    for i in range(count):
        u = lengths[-1] * (i + 0.5) / count
        while lengths[j] < u:
            j += 1
        a = path[j - 1]
        b = path[j]
        center = a.lerp(b, (u - lengths[j - 1]) / (lengths[j] - lengths[j - 1]))
        tangent = (b - a).normalized()
        axis = tangent.cross(V((0, 0, 1))).normalized()
        angle = i * pi / 2 + 0.31 + 0.26 * sin(0.31 * i)
        axis = axis * cos(angle) + tangent.cross(axis) * sin(angle)
        tube(
            iron,
            [
                center
                + 0.077 * tangent * cos(k * tau / 12)
                + 0.036 * axis * sin(k * tau / 12)
                for k in range(12)
            ],
            0.011,
            5,
            True,
            True,
        )


for x, h, z, w in [
    (0, 0.394, 0.076, 0.199),
    (1.57, 1.065, 0.316, 0.142),
    (-1.373, -1.13, 0.731, 0.151),
]:
    for j in (-1, 0, 1):
        loop(iron if j else horn, x, h + 0.046 * j, z, w, w, 0.022 if j else 0.038)
chain(
    [
        (0.137, 0.397, 0.143),
        (0.412, 0.34, 0.162),
        (0.861, 0.05, 0.284),
        (1.368, 0.007, 0.326),
        (1.575, 1.042, 0.309),
    ]
)
chain(
    [
        (-0.126, 0.39, 0.173),
        (-0.43, 0.248, 0.171),
        (-0.772, -0.622, 0.263),
        (-1.177, -1.306, 0.597),
        (-1.38, -1.154, 0.775),
    ]
)
chain(
    [
        (-1.37, -1.204, 0.779),
        (-1.536, -1.915, 0.511),
        (-1.916, -2.316, 0.166),
        (-2.53, -2.513, -0.84),
    ]
)
chain(
    [
        (1.593, 1.047, 0.224),
        (1.894, 0.381, -0.033),
        (1.953, -0.751, -0.18),
        (1.708, -1.677, -0.011),
        (2.49, -2.56, -0.304),
    ]
)
for j in range(2):
    chain(
        [
            (-0.494, -1.162 - 0.27 * j, -0.17),
            (-0.378, -1.337, 0.249),
            (-0.041, -1.504 + 0.1 * j, 0.406),
            (0.413, -1.32 - 0.22 * j, 0.249),
            (0.518, -1.15 - 0.56 * j, -0.161),
        ]
    )

# Extend the sword side and let the palm fall open without foreshortening.
for (section, mat), (verts, fs, ss) in parts.items():
    if section not in ["Arms", "Sword", "Chains"]:
        continue
    for i, (x, z, y) in enumerate(verts):
        if section == "Sword" or x > 0:
            f = 1 if section == "Sword" else max(0, min(1, (x - 0.76) / 0.723))
            x += 0.292 * f
        elif section == "Arms" and z < -0.886:
            f = max(0, -z - 0.886)
            y -= f * 0.768
            z += f * 0.285
            x -= f * 0.186
        verts[i] = (x, z, y)

# Broken edges, wind-blown ash and sinews trailing from the ribs.
part = "Shroud"
for i in range(22):
    s = (-1, 1)[i % 2]
    a = random.uniform(0.12, 0.47)
    b = random.uniform(0.58, 1.65)
    h = random.uniform(1.1, 1.61)
    d = random.uniform(-0.67, 0.12)
    path = [
        (s * a, -h, d * 0.39),
        (s * (a + 0.16), -h - 0.351, d),
        (s * b, -2.466 + 0.232 * sin(i), d - 0.16),
        (s * (b + 0.242 * cos(i)), -2.88 + 0.172 * sin(i * 2), d),
        (s * (b + 0.392 * sin(i * 2)), -3.02 - 0.734 * random.random(), d + 0.34),
    ]
    vein(horn if i % 3 else ridge, path, [0.037, 0.067, 0.053, 0.018, 0.0005], 6)
# Tendons over the sternum.
part = "Spine"
for s in (-1, 1):
    for i in range(4):
        vein(
            skin,
            [
                (s * 0.069, 0.352, 0.171),
                (s * (0.072 + 0.022 * i), 0.205, 0.303),
                (s * (0.372 + 0.054 * i), 0.164, 0.282),
                (s * 0.638, 0.112, 0.216),
            ],
            [0.003, 0.021, 0.016, 0.001],
        )
        vein(
            horn,
            [
                (s * (0.32 + 0.025 * i), -0.717, 0.175),
                (s * (0.211 + 0.036 * i), -0.883, 0.237),
                (s * (0.153 + 0.027 * i), -1.252, 0.221),
                (s * (0.308 + 0.035 * i), -1.647, 0.292),
            ],
            [0.002, 0.043, 0.026, 0.001],
        )
    for i in range(4):
        y = 0.17 - i * 0.227
        vein(
            ridge,
            [
                (0, y, 0.32 - 0.018 * i),
                (s * 0.069, y - 0.127, 0.348 - 0.014 * i),
                (s * 0.04, y - 0.199, 0.332 - 0.014 * i),
                (0, y - 0.271, 0.321 - 0.014 * i),
            ],
            [0.008, 0.035, 0.029, 0.004],
        )
for (section, mat), (verts, fs, ss) in parts.items():
    for i, (x, z, y) in enumerate(verts):
        if section == "Sword" and y > 1.69:
            x -= (y - 1.69) * 0.063
            y += (y - 1.69) * 0.266
        if section == "Skull" and x < -0.36:
            x *= 1 + 0.11 * min(1, (-x - 0.36) * 2)
        if section == "Shroud":
            t = max(0, -y - 1.32)
            x += 0.112 * t * sin(5 * y + 2 * z)
            z += 0.068 * t * sin(y * 5 + x * 3)
        verts[i] = (x, z, y)
import bmesh

for (partname, mat), (verts, faces, smooth) in parts.items():
    name = partname + " | " + mat
    data = bpy.data.meshes.new(name)
    data.from_pydata(verts, [], faces)
    data.materials.append(mats[mat])
    data.update()
    for poly, flag in zip(data.polygons, smooth):
        poly.use_smooth = flag
    bm = bmesh.new()
    bm.from_mesh(data)
    bmesh.ops.remove_doubles(bm, verts=list(bm.verts), dist=0.00001)
    bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
    bm.to_mesh(data)
    bm.free()
    obj = bpy.data.objects.new(name, data)
    obj["atlas"] = True
    scene.collection.objects.link(obj)
# Keep moving parts editable and export one loop rather than duplicating meshes.
scene.frame_start = 1
scene.frame_end = 193
scene.render.fps = 24
scene.frame_set(1)
for section, height in [("Skull", 0.465), ("Crown", 1.75), ("Shroud", -1.23)]:
    rig = bpy.data.objects.new("Motion_" + section, None)
    rig["atlas"] = True
    rig.empty_display_size = 0.18
    rig.location = (0, 0, height)
    scene.collection.objects.link(rig)
    for o in scene.objects:
        if o.name.startswith(section + " |"):
            o.parent = rig
            o.location.z = -height
    for j in range(17):
        f = 1 + 12 * j
        a = tau * j / 16
        if section == "Crown":
            rig.location.z = height + 0.081 * sin(a * 2)
            rig.rotation_euler.z = 0.19 * sin(a)
        elif section == "Skull":
            rig.rotation_euler.y = -0.134 + 0.093 * sin(a)
            rig.rotation_euler.z = 0.124 * cos(a)
            rig.rotation_euler.x = 0.061 * sin(a * 2) - 0.032
        else:
            rig.rotation_euler.z = 0.11 * sin(a)
            rig.rotation_euler.y = 0.051 * cos(a)
        rig.keyframe_insert(data_path="location", frame=f)
        rig.keyframe_insert(data_path="rotation_euler", frame=f)
scene.frame_set(1)


# Studio setup is for Blender review only. Exclude it from the runtime GLB.
def studio(name, data, pos):
    obj = bpy.data.objects.new(name, data)
    obj["atlas"] = True
    scene.collection.objects.link(obj)
    obj.location = pos
    obj.rotation_euler = (
        (V((0, 0, 0.42)) - obj.location).to_track_quat("-Z", "Y").to_euler()
    )
    return obj


for name, pos, power, col, size in [
    ("Key", (-4, -6, 6), 940, (1, 0.62, 0.55), 5),
    ("Scarlet rim", (1, 3, 3), 1450, (1, 0.015, 0.025), 4),
    ("Moon", (5, -2, 4), 720, (0.49, 0.54, 1), 3),
    ("Coal", (-1, -2, -4), 350, (1, 0.042, 0.024), 4),
]:
    light = bpy.data.lights.new(name, "AREA")
    light.energy = power
    light.color = col
    light.size = size
    studio(name, light, pos)
camera = bpy.data.cameras.new("Portrait")
camera.lens = 52
scene.camera = studio("Portrait", camera, (1.28, -14.9, 0.77))
scene.render.resolution_x = 1080
scene.render.resolution_y = 1350
scene.render.resolution_percentage = 100
scene.world.color = (0.009, 0.003, 0.009)
if scene.world.node_tree:
    scene.world.node_tree.nodes.get("Background").inputs[0].default_value = (
        0.012,
        0.002,
        0.006,
        1,
    )

bpy.ops.object.select_all(action="DESELECT")
bpy.context.view_layer.update()
from mathutils import Quaternion

for area in bpy.context.screen.areas:
    if area.type == "VIEW_3D":
        sp = area.spaces.active
        sp.overlay.show_overlays = False
        sp.shading.type = "SOLID"
        sp.shading.color_type = "MATERIAL"
        sp.shading.show_cavity = True
        sp.shading.cavity_type = "WORLD"
        sp.shading.background_type = "VIEWPORT"
        sp.shading.background_color = (0.026, 0.013, 0.022)
        sp.region_3d.view_perspective = "ORTHO"
        sp.region_3d.view_rotation = Quaternion((1, 0, 0), pi / 2)
        sp.region_3d.view_location = (0, 0, 0.49)
        sp.region_3d.view_distance = 11.25
        area.tag_redraw()
print(
    len(scene.objects),
    sum(len(o.data.polygons) for o in scene.objects if o.type == "MESH"),
)
bpy.ops.wm.save_as_mainfile(filepath=str(root / "art/khahrakh.blend"), compress=True)
for obj in scene.objects:
    obj.select_set(obj.type in {"EMPTY", "MESH"})
bpy.ops.export_scene.gltf(
    use_selection=True,
    filepath=str(root / "assets/scarlet-king.glb"),
    export_format="GLB",
    export_yup=True,
    export_materials="EXPORT",
    export_normals=True,
    export_cameras=False,
    export_lights=False,
    export_animations=True,
    export_animation_mode="SCENE",
    export_frame_step=4,
)
bpy.ops.object.select_all(action="DESELECT")
print(
    "triangles",
    sum(len(o.data.loop_triangles) for o in scene.objects if o.type == "MESH"),
)
