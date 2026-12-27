"""The court of Alagadda. Run in a dedicated bridge.py session."""

import bpy
import sys
import importlib
from math import sin, cos, pi, tau
from mathutils import Vector, Quaternion
from pathlib import Path
from random import Random

root = Path.cwd()
assert (root / "src/regions.js").exists()
assert bpy.app.driver_namespace["atlas_mcp"].is_serving()
assert not bpy.data.is_dirty and (
    not bpy.data.filepath or Path(bpy.data.filepath) == root / "art/alagadda.blend"
)
scene = bpy.context.scene
assert all(
    o.get("court") or (not bpy.data.filepath and o.name in ("Cube", "Camera", "Light"))
    for o in scene.objects
)
if str(root / "art") not in sys.path:
    sys.path.insert(0, str(root / "art"))
sys.dont_write_bytecode = True
atelier = importlib.reload(importlib.import_module("atelier"))
anchors = {
    "City": (0, 4.23, 0),
    "HangedKing": (0, 9.44, 0),
    "Lords": (2.64, 3.65, 1.03),
    "Ambassador": (1.32, 1.05, 4.68),
}


def clean():
    for o in list(scene.objects):
        bpy.data.objects.remove(o, do_unlink=True)
    for group in [
        bpy.data.meshes,
        bpy.data.materials,
        bpy.data.lights,
        bpy.data.actions,
        bpy.data.cameras,
    ]:
        for block in list(group):
            if not block.users:
                group.remove(block)


def city(tier):
    clean()
    rng = Random(2264)
    w = atelier.Workshop(tier)
    box, turn, tube, orb = w.box, w.turn, w.tube, w.orb
    paint = atelier.paint
    high = tier == 2
    ink = paint("Obsidian", "140e12", 0.2, 0.33)
    coal = paint("Jet", "282022", 0.27, 0.36)
    pale = paint("Porcelain", "ffedc5", 0.04, 0.49)
    wine = paint("Madder", "74111a", 0.14, 0.39)
    ruby = paint("Vermilion", "dd1e18", 0.13, 0.36, 0.09)
    gold = paint("Orpiment", "ffbd3f", 0.59, 0.28, 0.12)
    light = paint("Votive", "ffdc78", 0.15, 0.25, 1.1)
    bone = paint("Parchment", "cd9d63", 0.18, 0.42)

    def ring(m, x, y, z, r, h, n=None):
        turn(m, x, z, [(y - h / 2, r), (y + h / 2, r)], n, False)

    def disk(m, x, y, z, r, wire):
        tube(
            m,
            [
                (x + r * sin(a * tau / 48), y + r * cos(a * tau / 48), z)
                for a in range(49)
            ],
            wire,
        )

    def radial(x, z, a, r):
        return x + r * sin(a), z + r * cos(a)

    def point(m, x, y, z, h, r):
        turn(m, x, z, [(y, r), (y + h * 0.35, r * 0.66), (y + h, 0.001)], 6, False)

    def arch(x, y, z, width, h, a, trim, fill):
        # Recessed tracery with a pointed crown and a split lancet.
        def pos(u, v, d):
            return x + cos(a) * u + sin(a) * d, y + v, z - sin(a) * u + cos(a) * d

        contour = [
            (-0.5, 0),
            (-0.5, 0.64),
            (-0.38, 0.82),
            (0, 1),
            (0.38, 0.82),
            (0.5, 0.64),
            (0.5, 0),
        ]
        w.shell(
            fill,
            [[pos(u * width, v * h, d) for u, v in contour] for d in (-0.035, 0.008)],
            False,
        )
        if tier:
            tube(
                trim,
                [pos(u * width, v * h, 0.02) for u, v in contour],
                width * 0.063,
                5,
            )
        if high:
            tube(trim, [pos(0, 0, 0.022), pos(0, 0.78 * h, 0.022)], width * 0.032, 5)
            orb(
                trim,
                *pos(0, h * 0.86, 0.02),
                0.08 * width,
                0.08 * width,
                0.08 * width,
                6,
            )

    def drum(x, y, z, r, h, n, wall, glow=False):
        turn(wall, x, z, [(y, r), (y + h, r)], n, False, pi / n)
        ring(gold, x, y + h, z, r * 1.055, 0.07, n)
        for i in range(n):
            a = tau * i / n
            u, v = radial(x, z, a, r * cos(pi / n) + 0.004)
            arch(
                u,
                y + h * 0.12,
                v,
                3.7 * r / n,
                h * 0.79,
                a,
                gold,
                light if glow and i % 3 else ink,
            )
            if tier:
                u, v = radial(x, z, a + pi / n, r)
                ring(bone, u, y + h * 0.5, v, r * 0.05, h, 6)

    def dome(x, y, z, r, h, m):
        n = [12, 20, 32][tier]
        rows = [
            (0, 1),
            (0.12, 1.025),
            (0.34, 0.982),
            (0.54, 0.87),
            (0.74, 0.676),
            (0.9, 0.36),
            (1, 0.095),
        ]
        turn(m, x, z, [(y + h * k, r * q) for k, q in rows])
        for i in range(n):
            a = tau * i / n
            tube(
                gold,
                [(x + sin(a) * q * r, y + h * k, z + cos(a) * q * r) for k, q in rows],
                r * 0.023,
                5,
            )
        ring(gold, x, y, z, r * 1.06, 0.072)
        point(gold, x, y + h, z, h * 0.36, r * 0.083)

    # Tiered island, black basalt keel, marble plaza and a mosaic compass.
    turn(
        ink,
        0,
        0,
        [(-2.16, 0.15), (-1.53, 2.7), (-1, 3.63), (-0.4, 4.22), (-0.17, 4.36)],
        32,
        False,
    )
    for j in range(34):
        a = tau * j / 34
        x, z = radial(0, 0, a, 3.73)
        turn(
            coal,
            x,
            z,
            [(-rng.uniform(1, 2.76), 0.01), (-0.75, 0.32), (-0.27, 0.48)],
            5,
            False,
        )
    for y, r, m in [
        (-0.32, 4.32, gold),
        (-0.2, 4.38, wine),
        (-0.078, 4.31, bone),
        (0.012, 4.18, ink),
    ]:
        ring(m, 0, y, 0, r, 0.115, 48)
    for i in range(48):
        a = tau * i / 48
        x, z = radial(0, 0, a, 2.9)
        box(gold, x, 0.072, z, 0.032, 0.012, 2.49, a)
        if tier:
            x, z = radial(0, 0, a, 3.92)
            box(pale if i % 2 else ruby, x, 0.094, z, 0.32, 0.038, 0.34, a)
    # Central ducal palace.
    ring(wine, 0, 0.24, 0, 1.94, 0.34, 24)
    drum(0, 0.4, 0, 1.77, 1.41, 16, pale)
    ring(wine, 0, 1.91, 0, 1.91, 0.17, 24)
    drum(0, 2, 0, 1.49, 0.9, 16, wine, True)
    dome(0, 2.97, 0, 1.59, 1.66, ruby)
    for i in range(12):
        a = tau * i / 12
        x, z = radial(0, 0, a, 1.82)
        point(gold, x, 1.93, z, 0.79, 0.114)
        if high:
            orb(light, x, 2.78, z, 0.038, 0.038, 0.038, 6)
    for s in (-1, 1):
        box(pale, s * 0.65, 1.07, 1.93, 0.24, 1.91, 0.52)
        point(gold, s * 0.65, 2.03, 1.93, 0.86, 0.22)
    arch(0, 0.23, 2.11, 1.11, 1.9, 0, gold, ink)
    for j in range(9):
        box(bone, 0, 0.265 - 0.022 * j, 2.22 + j * 0.122, 1.49, 0.084, 0.16)
        box(wine, 0, 0.313 - 0.022 * j, 2.22 + j * 0.122, 0.89, 0.024, 0.16)
    # Unequal campaniles frame the royal axis.
    for j, (x, z, r, h) in enumerate(
        [
            (-2.71, 0.63, 0.72, 3.26),
            (-1.92, -1.65, 0.55, 4.38),
            (2.03, -1.72, 0.62, 4.19),
            (-3.44, -0.95, 0.42, 2.04),
            (3.52, -1.04, 0.48, 2.8),
            (0, -3, 0.65, 3.53),
            (-1.96, 2.38, 0.46, 1.46),
        ]
    ):
        turn(
            pale if j % 2 else wine,
            x,
            z,
            [(0, r * 1.16), (0.35, r), (h - 0.92, r * 0.84)],
            8,
            False,
        )
        for k in range(8):
            a = k * tau / 8
            u, v = radial(x, z, a, r * 0.9)
            ring(gold, u, (h - 0.91) / 2, v, 0.045, h - 0.91, 6)
        ring(ink, x, h - 0.93, z, r * 1.14, 0.14)
        drum(x, h - 0.87, z, r, 0.86, 8, pale, True)
        if j % 3 == 0:
            dome(x, h + 0.03, z, r * 1.05, r * 1.24, gold)
        else:
            point(wine if j % 2 else gold, x, h, z, r * 2.54, r * 1.12)
        if tier:
            for k in range(8):
                a = k * tau / 8
                u, v = radial(x, z, a, r)
                point(gold, u, h, v, r * 0.9, r * 0.094)
    for j in range(22):
        a = 1.75 + j * 3.66 / 21
        x, z = radial(0, 0, a, 3.69)
        height = rng.uniform(0.55, 1.95)
        box(pale if j % 3 else wine, x, height / 2, z, 0.75, height, 0.76, a)
        point(wine if j % 4 else gold, x, height, z, 0.63, 0.56)
        if tier:
            for k in (-0.16, 0.16):
                u, v = radial(x + k * cos(a), z - k * sin(a), a, 0.39)
                arch(u, height * 0.34, v, 0.19, height * 0.53, a, gold, ink)
    if tier:
        # Enamel ribs and trefoils on the tall, otherwise blind shafts.
        for i in range(16):
            a = i * tau / 16
            x, z = radial(0, 0, a, 1.89)
            u, v = radial(0, 0, a, 1.94)
            tube(gold, [(x, 1.778, z), (u, 1.919, v), (x, 2.087, z)], 0.035)
            orb(ruby, u, 1.92, v, 0.058, 0.069, 0.058, 8)
        for r in [0.26, 0.315, 0.36]:
            disk(gold, 0, 1.365, 2.172, r, 0.017)
        for i in range(12):
            a = tau * i / 12
            tube(
                gold,
                [
                    (0, 1.365, 2.18),
                    (0.184 * sin(a + 0.19), 1.365 + 0.184 * cos(a + 0.19), 2.222),
                    (0.286 * sin(a), 1.365 + 0.286 * cos(a), 2.18),
                ],
                0.014,
            )
        orb(light, 0, 1.365, 2.222, 0.063, 0.074, 0.041)
        for s in [-1, 1]:
            for i in range(4):
                box(gold, s * (0.14 + i * 0.098), 0.626, 2.16, 0.019, 0.72, 0.049)
            for j in range(6):
                ring(wine, s * 0.65, 0.31 + j * 0.298, 1.93, 0.193, 0.052, 8)
    # Entry bridge, patterned ceremonial carpet and lamp posts.
    for j in range(15):
        z = 3.31 + j * 0.19
        box(ink, 0, 0.04, z, 1.69, 0.21, 0.191)
        box(wine, 0, 0.154, z, 0.98, 0.034, 0.193)
        for s in [-1, 1]:
            box(gold, s * 0.48, 0.179, z, 0.025, 0.018, 0.19)
            box(pale, s * 0.61, 0.158, z, 0.22, 0.038, 0.173)
            if j % 3 == 0:
                ring(gold, s * 0.79, 0.32, z, 0.051, 0.44, 6)
                orb(light, s * 0.79, 0.57, z, 0.074, 0.112, 0.074, 8)
    for s in [-1, 1]:
        box(gold, s * 0.78, 0.432, 4.62, 0.046, 0.05, 2.7)
    ring(ink, 1.32, 0.061, 4.68, 0.868, 0.19, 20)
    ring(gold, 1.32, 0.18, 4.68, 0.87, 0.052, 20)
    ring(pale, 1.32, 0.213, 4.68, 0.786, 0.04, 20)
    # Stairways defy shared gravity above the west quarter.
    for j in range(33):
        a = j * pi / 32
        x, y = -3.3 - 1.15 * sin(a), 1.64 - 1.64 * cos(a)
        for k in range(2):
            box(pale if j % 2 else bone, x, y, 1.34 + k * 0.22, 0.23, 0.085, 0.23)
            if k == 0:
                tube(
                    gold,
                    [(x, y, 1.6), (x - 0.37 * sin(a), y - 0.37 * cos(a), 1.6)],
                    0.018,
                    4,
                )
    # Four niches. All four masked councillors have ceremonial robes.
    for y, r, m, h in [
        (0.35, 1.13, ink, 0.6),
        (1.48, 1, wine, 1.74),
        (2.32, 1.11, gold, 0.14),
        (2.6, 1.29, pale, 0.45),
        (2.89, 1.48, ink, 0.14),
        (2.98, 1.49, gold, 0.05),
    ]:
        ring(m, 2.64, y, 0.79, r, h, 16)
    for i in range(12):
        a = i * tau / 12
        x, z = radial(2.64, 0.79, a, 1)
        arch(x, 0.77, z, 0.26, 1.43, a, gold, ink)
    if tier:
        for j in range(20):
            a = j * tau / 20
            x, z = radial(2.64, 0.79, a, 1.27)
            arch(x, 2.415, z, 0.232, 0.361, a, bone, wine)
            x, z = radial(2.64, 0.79, a, 1.456)
            orb(gold, x, 2.902, z, 0.07, 0.069, 0.066, 6)
    w.section = "Lords"
    for i, m in enumerate((ink, pale, gold, ruby)):
        x = 2.64 + (i - 1.5) * 0.657
        z = 1.12 - 0.113 * (i - 1.5) ** 2
        y = 4.068 - 0.054 * (i - 1.5) ** 2
        contrast = gold if i == 0 else ink
        ring(ink, x, 3.09, z, 0.304, 0.174, 12)
        ring(gold, x, 3.18, z, 0.298, 0.026, 12)
        turn(
            m,
            x,
            z,
            [
                (3.18, 0.275),
                (y - 0.46, 0.167),
                (y - 0.344, 0.211),
                (y - 0.25, 0.082),
            ],
            12,
            False,
        )
        for s in [-1, 1]:
            tube(
                m,
                [
                    (x + s * 0.154, y - 0.36, z),
                    (x + s * 0.209, y - 0.493, z + 0.084),
                    (x + s * 0.076, y - 0.51, z + 0.207),
                ],
                [0.088, 0.069, 0.034],
            )
        if tier:
            for j in range(9):
                a = j * tau / 9
                tube(
                    contrast,
                    [
                        (x + 0.265 * sin(a), 3.19, z + 0.265 * cos(a)),
                        (x + 0.153 * sin(a), y - 0.45, z + 0.153 * cos(a)),
                    ],
                    0.009,
                    4,
                )
        disk(gold, x, y, z - 0.134, 0.327, 0.021)
        # Tapered carnival masks with swept brows, articulated gorgets and headdresses.
        turn(
            m,
            x,
            z,
            [
                (y - 0.283, 0.029),
                (y - 0.191, 0.118),
                (y - 0.079, 0.171),
                (y + 0.062, 0.199),
                (y + 0.169, 0.179),
                (y + 0.239, 0.095),
                (y + 0.248, 0.064),
            ],
            16,
        )
        if tier:
            for j in range(13):
                a = (j - 6) * 0.227
                u, v = x + 0.232 * sin(a), z + 0.218 * cos(a)
                tube(
                    pale if i != 1 else gold,
                    [
                        (x + 0.139 * sin(a), y - 0.374, z + 0.122 * cos(a)),
                        (u, y - 0.331, v),
                        (x + 0.267 * sin(a), y - 0.273, z + 0.245 * cos(a)),
                    ],
                    [0.029, 0.05, 0.008],
                )
                tube(
                    gold,
                    [
                        (x + 0.163 * sin(a), y - 0.461, z + 0.173 * cos(a)),
                        (
                            x + 0.204 * sin(a + 0.12),
                            y - 0.61,
                            z + 0.217 * cos(a + 0.12),
                        ),
                        (x + 0.28 * sin(a), 3.207, z + 0.281 * cos(a)),
                    ],
                    [0.012, 0.009, 0.004],
                    4,
                )
                if j % 2 == 0:
                    orb(
                        gold,
                        x + 0.175 * sin(a),
                        y + 0.131,
                        z + 0.165 * cos(a),
                        0.019,
                        0.023,
                        0.022,
                        6,
                    )
            ring(gold, x, 3.204, z, 0.288, 0.032)
            orb(contrast, x, y - 0.445, z + 0.21, 0.057, 0.087, 0.034, 8)
        if i == 1:
            point(pale, x, y + 0.161, z, 0.401, 0.169)
        if i == 2:
            orb(ruby, x, y + 0.184, z + 0.135, 0.046, 0.082, 0.043)
        for s in (-1, 1):
            tube(
                contrast,
                [
                    (x + s * 0.033, y + 0.018, z + 0.201),
                    (x + s * 0.106, y + [0.059, 0.024, -0.018, 0.065][i], z + 0.174),
                    (x + s * 0.164, y + 0.055, z + 0.117),
                ],
                [0.014, 0.044, 0.003],
            )
            tip = [
                (0.14, 0.382),
                (0.241, 0.277),
                (0.061 + 0.148 * s, 0.473),
                (0.318, 0.236),
            ][i]
            tube(
                m,
                [
                    (x + s * 0.089, y + 0.148, z),
                    (x + s * 0.188, y + 0.366, z - 0.029),
                    (x + s * tip[0], y + tip[1], z - 0.11),
                ],
                [0.094, 0.058, 0.002],
            )
            if i == 3:
                orb(gold, x + s * 0.309, y + 0.248, z - 0.103, 0.041, 0.041, 0.041, 8)
            if tier:
                for k in range(3):
                    tube(
                        gold,
                        [
                            (x + s * 0.142, y - 0.037, z + 0.097),
                            (
                                x + s * (0.117 - 0.02 * k),
                                y - 0.156 - 0.025 * k,
                                z + 0.092,
                            ),
                        ],
                        0.008,
                        4,
                    )
        tube(
            contrast,
            [
                (
                    x + j * 0.049,
                    y - 0.137 + [-0.04, 0.004, -0.022, 0.072][i] * (j / 2) ** 2,
                    z + 0.151 - 0.011 * j * j,
                )
                for j in range(-2, 3)
            ],
            0.016,
        )
        tube(
            gold,
            [
                (x, y + 0.067, z + 0.201),
                (x, y - 0.044, z + 0.254),
                (x, y - 0.082, z + 0.187),
            ],
            [0.011, 0.025, 0.009],
        )
    # Inverted court. The dome pins the chain down against upward gravity.
    w.section = "HangedKing"
    head = 8.12

    def path(m, pts, r, n=None):
        tube(m, [(x, head + y, z) for x, y, z in pts], r, n)

    def bead(m, x, y, z, rx, ry, rz, n=None):
        orb(m, x, head + y, z, rx, ry, rz, n)

    def link(x, y, z, i, r):
        n = 12 if high else 8
        a = i * pi / 2 + 0.4
        path(
            ink,
            [
                (
                    x + r * cos(t * tau / n) * cos(a),
                    y + 1.53 * r * sin(t * tau / n),
                    z + r * cos(t * tau / n) * sin(a),
                )
                for t in range(n + 1)
            ],
            r * 0.33,
            5,
        )

    # Collar and chain pass behind the skull. The fixed end meets the finial.
    ring(gold, 0, 5.13, 0, 0.084, 0.154, 10)
    if tier:
        for i in range(24):
            link(0, 5.21 - head + i * 0.14, -0.018 * i / 23, i, 0.064)
    else:
        tube(ink, [(0, 5.16, 0), (0, head + 0.35, 0)], 0.045)

    def wrap(m, profile, y, width, tilt, phase=0):
        # Closed linen strips follow the silhouette at each height.
        rows = []
        for off, out in [(-1, 0), (-1, 0.011), (1, 0.011), (1, 0)]:
            row = []
            n = 24 if high else 14
            for j in range(n):
                a = tau * j / n
                h = y + off * width * 0.5 + tilt * sin(a + phase)
                for lo, hi in zip(profile, profile[1:]):
                    if h <= hi[0]:
                        break
                f = max(0, min(1, (h - lo[0]) / (hi[0] - lo[0])))
                x, z, r, d = [b + (c - b) * f for b, c in zip(lo[1:], hi[1:])]
                row.append(
                    (
                        x + (r + out + 0.004) * sin(a),
                        head + h,
                        z + (d + out + 0.004) * cos(a),
                    )
                )
            rows.append(row)
        # Surface strips with independent edges, no caps through the band.
        faces = []
        for k in range(4):
            for j in range(n):
                a, b = k * n, (k + 1) % 4 * n
                faces.append((a + j, a + (j + 1) % n, b + (j + 1) % n, b + j))
        w.mesh(m, [p for row in rows for p in row], faces, True)

    def form(profile):
        n = 26 if high else 14
        w.shell(
            ink,
            [
                [
                    (x + r * sin(tau * j / n), head + y, z + d * cos(tau * j / n))
                    for j in range(n)
                ]
                for y, x, z, r, d in profile
            ],
        )

    skull = [
        (-0.307, -0.1, 0.19, 0.064, 0.092),
        (-0.255, -0.098, 0.195, 0.185, 0.177),
        (-0.129, -0.074, 0.202, 0.237, 0.225),
        (0.041, -0.04, 0.219, 0.217, 0.217),
        (0.188, -0.016, 0.228, 0.173, 0.163),
        (0.242, 0, 0.199, 0.099, 0.111),
    ]
    form(skull)
    path(
        ink, [(0, 0.14, 0.19), (0, 0.32, 0.092), (0, 0.55, 0.04)], [0.115, 0.126, 0.136]
    )
    for y, m, r, h in [
        (0.28, gold, 0.186, 0.018),
        (0.346, ink, 0.192, 0.12),
        (0.411, gold, 0.191, 0.017),
    ]:
        ring(m, 0, head + y, 0.081, r, h, 18)
    for j, (y, width, tilt) in enumerate(
        [
            (-0.232, 0.051, 0.031),
            (-0.177, 0.034, 0.042),
            (-0.092, 0.045, 0.098),
            (0.001, 0.024, 0.101),
            (0.175, 0.031, 0.019),
        ]
    ):
        wrap(pale if j % 2 == 0 else bone, skull, y, width, tilt, j * 0.22)
    for s in (-1, 1):
        x = -0.052 + s * 0.094
        bead(pale, x, -0.043, 0.425, 0.072, 0.044, 0.016)
        bead(ink, x - 0.01, -0.043, 0.444, 0.023, 0.029, 0.011)
    if tier:
        for j in range(13):
            x = j / 12 - 0.5
            path(
                pale,
                [
                    (x * 0.29 - 0.027, 0.057 + 0.044 * x * x, 0.449 - 0.21 * x * x),
                    (
                        x * 0.26 - 0.035,
                        0.143 + 0.022 * sin(j * 3.8),
                        0.438 - 0.19 * x * x,
                    ),
                ],
                [0.012, 0.001],
                5,
            )

    # Free-floating, canted openwork crown, pointing down with the brow.
    def crownPoint(x, h, z):
        return (
            -0.417 + 0.786 * x - 0.618 * h,
            -0.292 - 0.618 * x - 0.786 * h,
            z + 0.193,
        )

    for h, r in [(0, 0.021), (0.049, 0.015)]:
        path(
            gold,
            [
                crownPoint(0.231 * sin(tau * j / 24), h, 0.198 * cos(tau * j / 24))
                for j in range(25)
            ],
            r,
        )
    for j in range(5):
        a = j * tau / 5
        height = 0.37 if not j else 0.246

        def crownTip(d, h):
            return crownPoint(
                (0.216 + 0.2 * h) * sin(a) + d * cos(a),
                h,
                (0.19 + 0.2 * h) * cos(a) - d * sin(a),
            )

        for s in (-1, 1):
            path(
                gold,
                [
                    crownTip(s * 0.125, 0.047),
                    crownTip(s * 0.038, 0.122),
                    crownTip(s * 0.062, height * 0.69),
                    crownTip(0, height),
                ],
                [0.019, 0.034, 0.021, 0.003],
                6,
            )
        if high:
            bead(ruby, *crownTip(0, height * 0.69), 0.025, 0.034, 0.022, 8)
    chest = [
        (0.415, 0, 0.043, 0.154, 0.125),
        (0.537, 0.004, 0.039, 0.357, 0.204),
        (0.694, 0.019, 0.004, 0.349, 0.227),
        (0.878, 0.047, -0.014, 0.276, 0.182),
        (1.123, 0.084, -0.049, 0.194, 0.151),
        (1.317, 0.099, -0.063, 0.248, 0.179),
        (1.516, 0.114, -0.052, 0.228, 0.142),
    ]
    form(chest)
    for j in range(12 if tier else 6):
        wrap(
            pale if j % 3 else bone,
            chest,
            0.536 + j * (0.08 if tier else 0.16),
            0.024 if j % 3 else 0.048,
            (-1) ** (j // 3) * 0.109,
            0.28 * j,
        )
    for x, y, z in [
        (-0.114, 0.636, 0.239),
        (0.12, 0.889, 0.181),
        (0.042, 1.236, 0.129),
    ]:
        bead(pale, x, y, z, 0.104, 0.047, 0.019)
        bead(ink, x, y, z + 0.018, 0.029, 0.039, 0.012)
    # Two long, differently bent legs float upward, trailed by torn lengths of cloth.
    for s in (-1, 1):
        knee = (0.19 + s * 0.199, 2.222 + s * 0.095, 0.168 + s * 0.164)
        ankle = (0.308 + s * 0.331, 3.063 + s * 0.127, -0.105 + s * 0.051)
        thigh = (0.11 + 0.142 * s, 1.417, -0.062)
        calf = (0.266 + s * 0.207, 2.528 + s * 0.132, -0.028 + s * 0.129)
        path(
            ink,
            [thigh, (0.132 + 0.16 * s, 1.704, 0.024), knee, calf, ankle],
            [0.142, 0.141, 0.085, 0.107, 0.047],
            12,
        )
        x, y, z = ankle
        path(
            ink,
            [
                (x, y - 0.059, z),
                (x + 0.018, y + 0.084, z),
                (x + 0.091, y + 0.184, z + 0.151),
                (x + 0.141, y + 0.222, z + 0.231),
            ],
            [0.044, 0.064, 0.052, 0.004],
        )
        if tier:
            for start, end, r1, r2 in [
                (thigh, knee, 0.157, 0.096),
                (knee, calf, 0.089, 0.111),
                (calf, ankle, 0.117, 0.051),
            ]:
                axis = (Vector(end) - Vector(start)).normalized()
                side = axis.cross(Vector((0, 0, 1))).normalized()
                normal = axis.cross(side)
                knots = []
                for k in range(61):
                    f = k / 60
                    v = Vector(start).lerp(Vector(end), f)
                    knots.append(
                        v
                        + (r1 * (1 - f) + r2 * f)
                        * (side * sin(f * tau * 5) + normal * cos(f * tau * 5))
                    )
                path(bone, knots, 0.008, 4)
        for j in range(3):
            path(
                ink if j != 1 else wine,
                [
                    (0.083 + s * 0.182, 1.22, -0.117),
                    (0.12 + s * (0.234 + 0.062 * j), 1.669, -0.158),
                    (0.18 + s * (0.194 + 0.127 * j), 2.038, -0.261),
                    (0.164 + s * (0.303 + 0.131 * j), 2.383, -0.172),
                    (
                        0.431 + s * (0.27 + 0.171 * j),
                        2.784 + 0.231 * sin(j * 4 + s),
                        -0.31,
                    ),
                ],
                [0.061, 0.068, 0.046, 0.021, 0.001],
                5,
            )
        # Scalloped black shoulder mantle.
        wing = [
            (0.16, 0.501),
            (0.304, 0.365),
            (0.487, 0.314),
            (0.669, 0.188),
            (0.638, 0.342),
            (0.91, 0.434),
            (0.72, 0.515),
            (0.714, 0.638),
            (0.543, 0.552),
            (0.481, 0.695),
            (0.295, 0.612),
        ]
        w.shell(
            ink,
            [
                [(s * x, head + y, z - 0.155 * x) for x, y in wing]
                for z in (-0.121, -0.067)
            ],
            False,
        )
        if tier:
            for x, y in [(0.669, 0.188), (0.91, 0.434), (0.714, 0.638), (0.481, 0.695)]:
                path(
                    coal,
                    [
                        (s * 0.189, 0.546, -0.079),
                        (s * x * 0.785, y * 0.81 + 0.097, -0.114),
                        (s * x, y, -0.155 * x - 0.056),
                    ],
                    [0.025, 0.014, 0.001],
                )
    for s, elbow, hand in [
        (-1, (-0.498, 1.108, 0.156), (-0.809, 1.643, 0.284)),
        (1, (0.632, 0.974, 0.075), (0.898, 0.394, 0.244)),
    ]:
        shoulder = (s * 0.323, 0.598, 0.015)
        path(
            ink,
            [
                shoulder,
                Vector(shoulder).lerp(Vector(elbow), 0.32),
                elbow,
                Vector(elbow).lerp(Vector(hand), 0.26),
                hand,
            ],
            [0.129, 0.113, 0.067, 0.091, 0.047],
            12,
        )
        x, y, z = hand
        bead(ink, x, y, z, 0.082, 0.121, 0.053)
        for j in range(5):
            u = (j - 2) * 0.029
            path(
                ink,
                [
                    (x + u, y - s * 0.051, z),
                    (x + u * 1.32, y - s * 0.137, z + 0.031),
                    (x + u * 1.79, y - s * (0.231 - abs(u)), z + 0.019),
                    (x + u * 1.81, y - s * (0.248 - abs(u)), z - 0.009),
                ],
                [0.018, 0.014, 0.009, 0.002],
                5,
            )
        v = Vector(hand).lerp(Vector(elbow), 0.133)
        path(gold, [v, Vector(hand).lerp(Vector(elbow), 0.234)], [0.084, 0.091], 12)
        if tier:
            for j in range(5):
                t = j * 0.171
                path(
                    pale,
                    [
                        Vector(shoulder).lerp(Vector(elbow), t),
                        Vector(shoulder).lerp(Vector(elbow), t + 0.052),
                    ],
                    [0.136 - 0.064 * t, 0.133 - 0.064 * t],
                    10,
                )
            for j in range(9):
                rise = 0.046 if s < 0 else 0.076
                link(
                    v.x + s * (0.068 if s < 0 else 0.036) * j,
                    v.y + j * rise,
                    v.z - 0.021 * j,
                    j,
                    0.037,
                )
    # Broken blades protrude at distinct angles.
    for j in range(3):
        y = 0.896 + j * 0.223
        path(
            coal,
            [
                (0.118, y, -0.102),
                (0.593 + j * 0.076, y + 0.097 + 0.106 * j, -0.172),
                (0.78 + 0.116 * j, y + 0.15 + 0.137 * j, -0.216),
            ],
            [0.037, 0.029, 0.014],
            5,
        )
        path(
            gold,
            [
                (0.624 + j * 0.076, y + 0.033 + 0.106 * j, -0.172),
                (0.562 + j * 0.076, y + 0.161 + 0.106 * j, -0.172),
            ],
            0.017,
        )

    # The Ambassador steps forward, laughing into an elongated hand.
    w.section = "Ambassador"
    x, z = 1.32, 4.68
    for s in (-1, 1):
        d = s * 0.103
        tube(
            ink,
            [
                (x + s * 0.087, 1.125, z),
                (x + s * 0.102, 0.961, z + d),
                (x + s * 0.067, 0.704, z + d + 0.115),
                (x + s * 0.088, 0.549, z + d),
                (x + s * 0.119, 0.342, z + d),
            ],
            [0.113, 0.104, 0.049, 0.068, 0.026],
        )
        tube(
            ink,
            [
                (x + s * 0.12, 0.374, z + d),
                (x + s * 0.138, 0.261, z + d + 0.103),
                (x + s * 0.163, 0.255, z + d + 0.203),
            ],
            [0.036, 0.051, 0.003],
        )
        tube(
            ink,
            [(x + s * 0.12, 0.345, z + d), (x + s * 0.12, 0.234, z + d - 0.026)],
            [0.021, 0.007],
        )
    turn(
        ink,
        x,
        z,
        [
            (1, 0.098),
            (1.09, 0.194),
            (1.281, 0.114),
            (1.49, 0.231),
            (1.568, 0.195),
            (1.635, 0.086),
        ],
    )
    tube(
        ink,
        [(x, 1.58, z), (x - 0.044, 1.755, z + 0.029), (x - 0.041, 1.916, z + 0.101)],
        [0.105, 0.076, 0.096],
    )
    orb(ink, x - 0.03, 1.995, z + 0.124, 0.161, 0.238, 0.161, 24 if high else 10)
    ring(gold, x - 0.035, 2.097, z + 0.125, 0.153, 0.021)
    orb(ruby, x - 0.035, 2.089, z + 0.281, 0.026, 0.04, 0.024)
    for s in [-1, 1]:
        hand = (x - 0.041, 1.87, z + 0.32) if s == -1 else (x + 0.343, 0.964, z + 0.188)
        tube(
            ink,
            [
                (x + s * 0.141, 1.539, z),
                (x + s * 0.246, 1.539, z),
                (x + s * 0.359, 1.275, z + 0.088),
                hand,
            ],
            [0.092, 0.079, 0.046, 0.033],
        )
        orb(ink, *hand, 0.058, 0.078, 0.035)
        for j in range(5):
            u, v, d = hand
            tube(
                ink,
                [
                    (u + (j - 2) * 0.019, v, d),
                    (u + (j - 2) * 0.034 + 0.03, v - s * 0.081, d + 0.021),
                    (
                        u + (j - 2) * 0.042 + 0.06,
                        v - s * (0.133 - 0.008 * (j - 2) ** 2),
                        d - 0.018,
                    ),
                ],
                [0.014, 0.012, 0.003],
                6,
            )
        for j in range(4):
            tube(
                gold,
                [
                    (x, 1.609, z + 0.123),
                    (x + s * 0.178, 1.546, z + 0.159),
                    (x + s * (0.226 + 0.028 * j), 1.406 - j * 0.039, z + 0.09),
                    (x + s * 0.304, 1.491, z + 0.037),
                ],
                0.006,
                4,
            )
        for j in range(7):
            tube(
                ink,
                [
                    (x + s * 0.148, 1.571, z - 0.04),
                    (x + s * (0.268 + 0.018 * j), 1.541 + 0.032 * j, z - 0.107),
                    (x + s * (0.322 + 0.033 * j), 1.466 + 0.068 * j, z - 0.265),
                ],
                [0.044, 0.043, 0.002],
            )
    ring(gold, x, 1.61, z, 0.137, 0.06)
    if tier:
        for j in range(3):
            for s in (-1, 1):
                tube(
                    gold,
                    [
                        (x + s * 0.209, 1.558, z + 0.079),
                        (x + s * 0.184, 1.537 - j * 0.047, z + 0.159),
                        (x + s * 0.088, 1.454 - j * 0.046, z + 0.215),
                        (x, 1.41 - j * 0.041, z + 0.218),
                    ],
                    0.008,
                )
        orb(ruby, x, 1.364, z + 0.224, 0.03, 0.072, 0.024)
        for j in range(11):
            a = (j - 5) * 0.244
            tube(
                coal,
                [
                    (x + 0.159 * sin(a), 1.15, z - 0.1 * cos(a)),
                    (x + 0.221 * sin(a), 0.923, z - 0.17 * cos(a)),
                    (x + 0.316 * sin(a), 0.635, z - 0.241 * cos(a)),
                    (x + 0.42 * sin(a), 0.413 + 0.127 * cos(j), z - 0.524 * cos(a)),
                ],
                [0.046, 0.051, 0.038, 0.003],
            )
    return w.finish(anchors)


scene.frame_start = 1
scene.frame_end = 193
scene.render.fps = 24
for tier, suffix in enumerate(["-far", "-mid", ""]):
    scene.frame_set(1)
    rigs = city(tier)
    if tier < 2:
        for obj in list(scene.objects):
            if obj.type != "MESH":
                continue
            decimation = obj.modifiers.new("Distant silhouette", "DECIMATE")
            decimation.ratio = 0.38 if tier == 0 else 0.51
            decimation.use_collapse_triangulate = True
    if tier == 2:
        atelier.shade(scene)
    if tier:
        for part, amp, angle in [
            ("HangedKing", 0.0, 0.092),
            ("Ambassador", 0.0, 0.184),
            ("Lords", 0.0, 0.046),
        ]:
            obj = rigs[part]
            for i in range(17):
                phase = i * tau / 16
                obj.location.z = anchors[part][1] + amp * sin(phase)
                obj.rotation_euler.z = angle * sin(phase * 2)
                obj.keyframe_insert(data_path="location", frame=1 + i * 12)
                obj.keyframe_insert(data_path="rotation_euler", frame=1 + i * 12)
    scene.frame_set(1)
    bpy.context.view_layer.update()
    bpy.ops.export_scene.gltf(
        filepath=str(root / f"assets/alagadda{suffix}.glb"),
        export_format="GLB",
        export_apply=True,
        export_vertex_color="ACTIVE",
        export_animations=bool(tier),
        export_animation_mode="SCENE",
        export_frame_step=6,
    )
for name, power, pos, color in [
    ("Sunset", 2100, (-6, -7, 12), (1, 0.77, 0.47)),
    ("Fill", 1300, (7, -7, 6), (1, 0.91, 0.82)),
    ("Rim", 2450, (1, 6, 10), (1, 0.42, 0.072)),
]:
    data = bpy.data.lights.new(name, "AREA")
    data.energy = power
    data.size = 6
    data.color = color
    lamp = bpy.data.objects.new(name, data)
    scene.collection.objects.link(lamp)
    lamp["court"] = True
    lamp.location = pos
    lamp.rotation_euler = (
        (Vector((0, 0, 2)) - Vector(pos)).to_track_quat("-Z", "Y").to_euler()
    )
scene.world.color = (0.124, 0.054, 0.017)
bpy.ops.object.select_all(action="DESELECT")
for area in bpy.context.screen.areas:
    if area.type == "VIEW_3D":
        sp = area.spaces.active
        sp.overlay.show_overlays = False
        sp.shading.type = "SOLID"
        sp.shading.color_type = "MATERIAL"
        sp.shading.show_cavity = True
        sp.shading.cavity_type = "WORLD"
        sp.shading.background_type = "VIEWPORT"
        sp.shading.background_color = (0.048, 0.029, 0.021)
        sp.region_3d.view_rotation = Quaternion((0, 0, 1), -0.29) @ Quaternion(
            (1, 0, 0), 1.31
        )
        sp.region_3d.view_perspective = "ORTHO"
        sp.region_3d.view_location = (0, 0, 4.45)
        sp.region_3d.view_distance = 19.8
        area.tag_redraw()
bpy.ops.wm.save_as_mainfile(filepath=str(root / "art/alagadda.blend"), compress=True)
print(len(scene.objects), bpy.data.filepath)
