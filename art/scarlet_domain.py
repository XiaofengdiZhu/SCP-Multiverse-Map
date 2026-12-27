"""Add the four root vignettes in Khahrahk's local Y-up space."""

from math import cos, sin, tau, pi
from random import Random
from atelier import Workshop, paint
import bpy

ANCHORS = {
    "SaltPan": (-3.10, 0.79, 1.12),
    "DaeviteCity": (-3.04, -1.02, 1.23),
    "Jeser": (-2.04, -1.97, 1.79),
    "SevenBrides": (-1.48, -3.19, 1.86),
    "Sanna": (-0.19, -3.06, 1.89),
}


ANCHORS["Visages"] = ANCHORS["Jeser"]


class Domain(Workshop):
    def mesh(self, mat, points, faces, smooth=False):
        x, y, z = ANCHORS[self.section]
        super().mesh(mat, [(a + x, b + y, c + z) for a, b, c in points], faces, smooth)


def build(tier):
    w = Domain(tier)
    rng = Random(2317)
    dark = paint("Court / volcanic glass", "362635", 0.31, 0.44)
    red = paint("Court / garnet", "861127", 0.24, 0.37, 0.11)
    gold = paint("Court / beaten electrum", "d79c55", 0.64, 0.34, 0.16)
    bone = paint("Court / alabaster", "efddc4", 0.09, 0.55, 0.14)
    glow = paint("Court / sunset", "ff571c", 0.16, 0.29, 1.38)
    white = paint("Court / opal", "ffecce", 0.15, 0.28, 0.46)
    jade = paint("Court / rebellion", "36ffd2", 0.26, 0.24, 1.22)
    orb, turn, box, tube = w.orb, w.turn, w.box, w.tube
    N = [7, 14, 26][tier]

    def hoop(m, x, y, z, r, t, vertical=False):
        path = []
        for i in range(N + 1):
            a = tau * i / N
            path.append(
                (
                    x + r * sin(a),
                    y + r * cos(a) * vertical,
                    z + r * cos(a) * (not vertical),
                )
            )
        tube(m, path, t, 4)

    def rock(x, y, z, r, h):
        turn(
            dark,
            x,
            z,
            [
                (y - h, 0.03 * r),
                (y - h * 0.59, 0.54 * r),
                (y - h * 0.23, r),
                (y, r * 0.95),
            ],
            N,
            False,
        )
        turn(red, x, z, [(y - h * 0.24, r * 1.01), (y - h * 0.18, r * 1.01)], N, False)
        if tier:
            for i in range(N):
                a = tau * i / N
                p = x + 0.81 * r * sin(a)
                q = z + 0.81 * r * cos(a)
                d = rng.uniform(0.24, 0.97) * h
                turn(
                    red if i % 4 == 0 else dark,
                    p,
                    q,
                    [
                        (y - d, 0.001),
                        (y - 0.12 * h, 0.16 * r),
                        (y - 0.025 * h, 0.13 * r),
                    ],
                    5,
                    False,
                )

    def horn(m, path, r):
        tube(
            m,
            path,
            [r * (1 - i / (len(path) - 1)) ** 0.8 + 0.0008 for i in range(len(path))],
            5 + tier,
        )

    def braid(path, r):
        tube(dark, path, r)
        if tier:
            for j in range(3):
                tube(
                    red if j else gold,
                    [
                        (
                            x + r * sin(i + j * 2.1),
                            y + r * cos(i + j * 2.1),
                            z + r * 0.8,
                        )
                        for i, (x, y, z) in enumerate(path)
                    ],
                    r * 0.17,
                    4,
                )

    # An exposed salt stratum, with seven fluted columns and six severed chains.
    w.section = "SaltPan"
    turn(bone, 0, 0, [(0.13, 0.42), (0.18, 0.72), (0.23, 0.79), (0.26, 0.75)], N, False)
    turn(gold, 0, 0, [(0.17, 0.715), (0.19, 0.77)], N, False)
    hoop(gold, 0, 0.261, 0, 0.48, 0.011)
    for i in range(7):
        a = tau * i / 7 + 0.45
        x, z = 0.586 * sin(a), 0.586 * cos(a)
        turn(
            bone,
            x,
            z,
            [
                (0.26, 0.082),
                (0.32, 0.081),
                (0.36, 0.052),
                (0.74, 0.042),
                (0.82, 0.078),
                (0.85, 0.078),
            ],
            [6, 9, 14][tier],
            False,
        )
        for height in [0.79] if not tier else [0.326, 0.41, 0.73, 0.797]:
            turn(gold, x, z, [(height, 0.067), (height + 0.013, 0.067)], 8, False)
        if tier == 2:
            for j in range(5):
                a1 = tau * j / 5
                tube(
                    gold,
                    [
                        (
                            x + 0.05 * sin(a1 + t * 0.4),
                            0.43 + 0.29 * t,
                            z + 0.05 * cos(a1 + t * 0.4),
                        )
                        for t in (0, 0.5, 1)
                    ],
                    0.003,
                    3,
                )
        end = -0.48 if not i else -0.03 - 0.032 * (i % 4)
        if not tier:
            tube(dark, [(x, 0.19, z), (x * 0.8, end, z * 0.8)], 0.017)
        else:
            links = round((0.18 - end) / 0.068)
            for j in range(links):
                t = j / links
                cx = x * (1 - t * 0.16)
                cz = z * (1 - t * 0.16)
                tube(
                    gold if i == 0 else dark,
                    [
                        (
                            cx + 0.026 * sin(b) * (0.25 if j % 2 else 1),
                            0.16 - 0.068 * j + 0.05 * cos(b),
                            cz + 0.026 * sin(b) * (1 if j % 2 else 0.25),
                        )
                        for b in [k * pi / 4 for k in range(9)]
                    ],
                    0.009,
                    4,
                )
        if tier:
            orb(glow if not i else gold, x, 0.86, z, 0.031, 0.031, 0.031, 6)
    # Door, open leaf and the dark wood panels.
    for s in [-1, 1]:
        box(dark, 0.14 * s, 0.49, 0, 0.035, 0.46, 0.052)
    box(dark, 0, 0.72, 0, 0.32, 0.052, 0.067)
    box(glow, 0, 0.476, 0, 0.247, 0.432, 0.018)
    box(red, -0.235, 0.475, 0.1, 0.26, 0.426, 0.021, 0.84)
    if tier:
        for y in [0.38, 0.57]:
            box(gold, -0.232, y, 0.125, 0.192, 0.144, 0.012, 0.84)
        orb(white, -0.31, 0.47, 0.202, 0.014, 0.014, 0.014, 8)
    if tier:
        # A view through the threshold, with the last link glowing beneath it.
        box(dark, 0, 0.48, 0.012, 0.222, 0.401, 0.006)
        for i in range(9):
            t = (i - 4) * 0.0215
            height = 0.064 + 0.14 * (0.5 + 0.5 * sin(i * 5.4))
            horn(red, [(t, 0.28, 0.018), (t, height + 0.28, 0.018)], 0.015)
        orb(glow, 0, 0.55, 0.019, 0.061, 0.061, 0.014)
        hoop(gold, 0, 0.55, 0.021, 0.08, 0.004, True)
        for i in range(32):
            a = tau * i / 32
            box(
                gold,
                0.67 * sin(a),
                0.263,
                0.67 * cos(a),
                0.008,
                0.006,
                0.075 if i % 4 else 0.13,
                a,
            )
        for i in range(21):
            a = tau * i / 21
            horn(
                bone,
                [
                    (0.714 * sin(a), 0.196, 0.714 * cos(a)),
                    (0.721 * sin(a), 0.12 - 0.056 * cos(a * 3), 0.729 * cos(a)),
                ],
                0.031,
            )
    # A branch-horned upper skull, vanishing into a mass of slate scales.
    orb(dark, 0, -0.487, 0, 0.41, 0.39, 0.296)
    orb(dark, 0, -0.29, 0.218, 0.204, 0.169, 0.174)
    for s in [-1, 1]:
        orb(dark, 0.34 * s, -0.5, 0.045, 0.17, 0.286, 0.22)
        tube(
            dark,
            [(s * 0.4, -0.53, 0.11), (s * 0.32, -0.68, 0.24), (s * 0.075, -0.58, 0.33)],
            [0.119, 0.12, 0.079],
        )
        horn(
            gold,
            [
                (s * 0.11, -0.24, 0.19),
                (s * 0.23, -0.145, 0.17),
                (s * 0.32, -0.08, 0.12),
                (s * 0.33, 0.077, 0.10),
            ],
            0.053,
        )
        horn(
            gold,
            [(s * 0.25, -0.13, 0.17), (s * 0.4, -0.093, 0.15), (s * 0.46, 0.032, 0.14)],
            0.032,
        )
        horn(bone, [(s * 0.32, -0.07, 0.13), (s * 0.27, 0.043, 0.17)], 0.015)
        tube(
            glow,
            [
                (s * 0.034, -0.31, 0.388),
                (s * 0.108, -0.28, 0.362),
                (s * 0.15, -0.25, 0.335),
            ],
            [0.012, 0.02, 0.001],
        )
        if tier:
            for j in range(5):
                x = s * (0.014 + 0.029 * j)
                horn(
                    bone,
                    [
                        (x, -0.37, 0.364 - 3 * x * x),
                        (x * 0.87, -0.4 - 0.05 * (j % 2), 0.351 - 3 * x * x),
                    ],
                    0.014,
                )
            for j in range(4):
                tube(
                    bone,
                    [
                        (s * (0.065 + 0.03 * j), -0.56, 0.369),
                        (s * (0.06 + 0.029 * j), -0.59, 0.409),
                        (s * (0.079 + 0.031 * j), -0.65 - 0.006 * j, 0.37),
                    ],
                    [0.017, 0.016, 0.002],
                )
    if tier:
        for s in (-1, 1):
            for i in range(6):
                x = s * (0.025 * i + 0.012)
                tube(
                    red if i % 2 else dark,
                    [
                        (x, -0.136, 0.195),
                        (x * 1.12, -0.18, 0.319),
                        (x * 1.2, -0.26 + 0.009 * i, 0.386 - i * 0.01),
                    ],
                    [0.026, 0.025, 0.009],
                    5,
                )
                horn(
                    dark,
                    [
                        (s * (0.266 + 0.031 * i), -0.377, 0.094),
                        (s * (0.283 + 0.038 * i), -0.23, 0.041),
                        (s * (0.294 + 0.048 * i), -0.158 - 0.016 * i, -0.034),
                    ],
                    0.045,
                )
            for i in range(7):
                a = i * 0.49
                tube(
                    red,
                    [
                        (s * (0.41 + 0.053 * sin(a)), -0.44 - 0.031 * i, 0.289),
                        (s * (0.353 + 0.044 * sin(a)), -0.455 - 0.029 * i, 0.331),
                        (s * (0.272 + 0.053 * sin(a)), -0.444 - 0.026 * i, 0.267),
                    ],
                    0.013,
                    4,
                )
            for j in range(5):
                horn(
                    gold,
                    [
                        (s * (0.13 + 0.027 * j), -0.237 + 0.027 * j, 0.175),
                        (s * (0.22 + 0.031 * j), -0.217 + 0.033 * j, 0.11),
                        (s * (0.217 + 0.042 * j), -0.149 + 0.048 * j, 0.088),
                    ],
                    0.016,
                )
    for k in range(2 + tier * 2):
        for j in range(N):
            a = tau * (j + 0.5 * (k % 2)) / N
            y = -0.36 - 0.42 * k / (1 + tier * 2)
            r = (1 - ((y + 0.487) / 0.4) ** 2) ** 0.5
            x = 0.41 * r * sin(a)
            z = 0.296 * r * cos(a)
            turn(
                red if (k + j) % 6 == 0 else dark,
                x,
                z,
                [(y - 0.11, 0.002), (y, 0.23 / N + 0.03), (y + 0.037, 0.024)],
                5,
                False,
            )

    # The empty city: hollow burgundy towers, stepped terraces, seven portals.
    w.section = "DaeviteCity"
    rock(0, -0.23, 0, 0.76, 0.51)
    turn(
        red, 0, 0, [(-0.23, 0.72), (-0.16, 0.7), (-0.16, 0.55), (-0.1, 0.53)], N, False
    )
    hoop(gold, 0, -0.159, 0, 0.65, 0.011)
    for i in range([12, 24, 40][tier]):
        a = tau * i / [12, 24, 40][tier]
        r = 0.54 + 0.049 * sin(5 * a)
        h = 0.12 + (0.27 - 0.19 * cos(a)) * (0.5 + 0.5 * sin(13 * a + 2))
        x, z = r * sin(a), r * cos(a)
        b = 0.086 if not tier else 0.055
        box(dark if i % 2 else red, x, -0.16 + h * 0.5, z, b * 1.65, h, b * 1.65, a)
        if tier:
            box(gold, x, h - 0.17, z, b * 1.82, 0.014, b * 1.82, a)
            box(
                glow,
                x + b * 0.85 * sin(a),
                h * 0.62 - 0.16,
                z + b * 0.85 * cos(a),
                b * 0.23,
                h * 0.36,
                0.006,
                a,
            )
    for i in range(4):
        box(red, 0, -0.081 + 0.066 * i, 0, 0.72 - i * 0.11, 0.079, 0.62 - i * 0.09)
        box(gold, 0, -0.04 + 0.066 * i, 0, 0.73 - i * 0.11, 0.009, 0.63 - i * 0.09)
    for s in [-1, 1]:
        for j in range(3):
            h = [0.74, 0.55, 0.38][j]
            x = s * (0.28 + 0.069 * j)
            z = -0.24 + 0.18 * j
            turn(
                dark,
                x,
                z,
                [
                    (-0.09, 0.091),
                    (h - 0.15, 0.067),
                    (h - 0.14, 0.093),
                    (h - 0.06, 0.079),
                    (h, 0.012),
                ],
                6,
                False,
            )
            turn(gold, x, z, [(h - 0.142, 0.096), (h - 0.119, 0.096)], 6, False)
            horn(glow, [(x, h - 0.049, z), (x, h + 0.048, z)], 0.026)
    box(dark, 0, 0.28, 0, 0.31, 0.27, 0.27)
    for i in range(7):
        b = 0.152 - i * 0.017
        z = 0.137 + i * 0.005
        for s in [-1, 1]:
            box(gold if i % 2 == 0 else glow, s * b, 0.27, z, 0.011, b + 0.112, 0.013)
        box(gold, 0, 0.326 + b * 0.5, z, 2 * b, 0.012, 0.014)
    for j in range(9):
        box(bone, 0, 0.175 - j * 0.035, 0.19 + j * 0.042, 0.19, 0.037, 0.055)
    if tier:
        for s in [-1, 1]:
            for j in range(4):
                z = 0.12 * j - 0.07
                x = (0.24 + j * 0.047) * s
                box(dark, x, 0.057, z, 0.045, 0.315, 0.045)
                box(gold, x, 0.204, z, 0.063, 0.036, 0.063)
                horn(gold, [(x, 0.214, z), (x, 0.284, z)], 0.022)
            for j in range(3):
                h = [0.74, 0.55, 0.38][j]
                x = s * (0.28 + 0.069 * j)
                z = -0.24 + 0.18 * j
                for k in range(6):
                    a = (k + 0.5) * tau / 6
                    box(
                        gold,
                        x + 0.067 * sin(a),
                        h * 0.37,
                        z + 0.067 * cos(a),
                        0.009,
                        h * 0.78,
                        0.008,
                        a,
                    )
                    for u in range(3):
                        box(
                            glow,
                            x + 0.074 * sin(a),
                            h * (0.22 + 0.184 * u),
                            z + 0.074 * cos(a),
                            0.015,
                            h * 0.094,
                            0.01,
                            a,
                        )
        for i in range(22):
            a = tau * i / 22
            box(gold, 0.68 * sin(a), -0.186, 0.68 * cos(a), 0.034, 0.082, 0.032, a)
    orb(white, 0, 0.575, -0.18, 0.114, 0.114, 0.114)
    hoop(gold, 0, 0.575, -0.18, 0.142, 0.009, True)
    if tier:
        for j in range(16):
            a = j * tau / 16
            horn(
                gold,
                [
                    (sin(a) * r, 0.575 + cos(a) * r, -0.18)
                    for r in [0.14, 0.188 + 0.033 * (j % 2)]
                ],
                0.009,
            )
    braid(
        [
            (0, -0.4, 0),
            (0.13, -0.53, 0.21),
            (0.48, -0.85, 0.35),
            (0.49, -1.37, 0.4),
            (0.75, -1.61, 0.5),
            (1, -1.64, 0.56),
        ],
        0.061,
    )
    braid(
        [
            (-0.54, -0.22, -0.22),
            (-0.73, 0.13, -0.27),
            (-0.74, 0.78, -0.32),
            (-0.32, 1.03, -0.34),
            (0.08, 1.38, -0.3),
        ],
        0.044,
    )

    # Pleated ceremonial gowns. The hems spread asymmetrically behind the wearers.
    def gown(m, x, y, z, h, spread, lean=0):
        rows = []
        n = [8, 18, 38][tier]
        for v, width in [
            (0, spread),
            (0.06, spread * 0.91),
            (0.42, 0.125),
            (0.56, 0.093),
            (0.72, 0.165),
            (0.765, 0.136),
            (0.79, 0.056),
        ]:
            row = []
            for j in range(n):
                a = j * tau / n
                r = h * width * (1 + (0.14 - 0.09 * v) * cos((n // 3) * a))
                row.append(
                    (
                        x + lean * v + r * sin(a),
                        y + h * v,
                        z + 0.79 * r * cos(a) - h * 0.15 * (1 - v) ** 3,
                    )
                )
            rows.append(row)
        w.shell(m, rows, False)
        if tier:
            tube(gold, rows[1] + rows[1][:1], h * 0.009, 4)
            for s in [-1, 1]:
                tube(
                    gold,
                    [
                        (
                            row[(s * max(1, n // 10)) % n][0],
                            row[0][1],
                            row[(s * max(1, n // 10)) % n][2] + h * 0.01,
                        )
                        for row in rows
                    ],
                    h * 0.008,
                    4,
                )

    def jewel(m, x, y, z, r):
        turn(m, x, z, [(y - r, 0), (y, 0.58 * r), (y + r, 0)], 5, False)

    def hand(x, y, z, s):
        orb(bone, x, y, z, 0.032, 0.057, 0.024)
        if tier:
            for i in range(5):
                d = s * (i - 2)
                tube(
                    bone,
                    [
                        (x + 0.012 * d, y + 0.03, z),
                        (x + 0.022 * d, y + 0.073 + 0.025 * sin(i * 0.79), z + 0.01),
                        (x + 0.027 * d, y + 0.086 + 0.025 * sin(i * 0.79), z + 0.028),
                    ],
                    [0.008, 0.006, 0.002],
                    4,
                )

    w.section = "Jeser"
    rock(0, -0.64, 0, 0.32, 0.17)
    gown(dark, 0, -0.64, 0, 1.21, 0.29, -0.06)
    orb(red, -0.04, 0.27, 0, 0.243, 0.092, 0.16)
    orb(bone, -0.047, 0.407, 0.038, 0.092, 0.14, 0.105)
    for s in [-1, 1]:
        # Open sleeves, raised right hand and an empty gold filigree collar.
        horn(
            gold,
            [
                (-0.05, 0.197, 0.07),
                (s * 0.18 - 0.05, 0.31, 0.05),
                (s * 0.26 - 0.05, 0.52, -0.06),
            ],
            0.035,
        )
        for j in range(4 + tier * 2):
            u = j / (3 + tier * 2)
            horn(
                red if j % 2 else gold,
                [
                    (-0.05 + s * 0.12 * u, 0.26, -0.10),
                    (-0.05 + s * 0.23 * u, 0.56 - 0.085 * u, -0.13),
                ],
                0.031,
            )
        palm = (s * 0.365 - 0.028, 0.36 if s == 1 else 0.064, 0.221)
        tube(
            red,
            [
                (-0.04 + 0.129 * s, 0.214, 0),
                (-0.04 + s * 0.29, 0.018, 0.073),
                (palm[0], palm[1] - 0.055, palm[2]),
            ],
            [0.074, 0.083, 0.033],
        )
        horn(
            dark,
            [
                (-0.04 + s * 0.29, 0.036, 0.073),
                (-0.04 + s * 0.34, -0.27, 0.041),
                (-0.04 + s * 0.27, -0.48, 0.12),
            ],
            0.086,
        )
        hand(*palm, s)
        tube(
            gold,
            [
                (-0.04 + s * 0.154, 0.292, 0.072),
                (-0.04 + s * 0.087, 0.199, 0.15),
                (-0.04, 0.135, 0.177),
            ],
            0.012,
        )
        if tier:
            for j in range(3):
                tube(
                    red,
                    [
                        (-0.048 + s * 0.07, 0.46 - 0.028 * j, 0.096),
                        (-0.047 + s * 0.049, 0.423 - 0.029 * j, 0.13),
                        (-0.044 + s * 0.02, 0.44 - 0.04 * j, 0.14),
                    ],
                    0.004,
                    3,
                )
    if tier:
        for j in range(15):
            a = tau * j / 15
            horn(
                gold,
                [
                    (-0.04 + 0.064 * sin(a), 0.261, 0.091 * cos(a)),
                    (-0.04 + 0.248 * sin(a), 0.304, 0.155 * cos(a)),
                    (-0.04 + 0.284 * sin(a), 0.389 - 0.071 * cos(a), 0.181 * cos(a)),
                ],
                0.021,
            )
        for j in range(3):
            tube(
                gold,
                [
                    (
                        -0.04 + 0.149 * sin(i * pi / 12),
                        0.179 + 0.026 * j - 0.092 * cos(i * pi / 12),
                        0.159 * cos(i * pi / 12),
                    )
                    for i in range(-6, 7)
                ],
                0.006,
                4,
            )
        for s in [-1, 1]:
            for j in range(8):
                t = j / 8
                x = -0.032 + s * (0.065 + 0.083 * t)
                y = -0.036 - 0.067 * j
                z = 0.111 + 0.088 * t**3
                jewel(gold, x, y, z, 0.019)
                tube(
                    red,
                    [
                        (x, y + 0.02, z),
                        (x + s * 0.058, y + 0.067, z - 0.05),
                        (x + s * 0.108, y + 0.116, z - 0.13),
                    ],
                    0.011,
                    4,
                )
        for j in range(5):
            jewel(glow, -0.031, -0.025 - 0.089 * j, 0.124 + 0.005 * j, 0.016)
    jewel(glow, -0.04, 0.135, 0.183, 0.065)
    # Three shifting visages around the unmarked face.
    w.section = "Visages"
    for i, (x, y, z) in enumerate(
        [(-0.38, 0.453, 0.217), (-0.24, 0.686, 0.056), (0.305, 0.645, 0.2)]
    ):
        orb(red, x, y, z, 0.073, 0.102, 0.052)
        for s in [-1, 1]:
            tube(
                glow,
                [
                    (x + s * 0.012, y + 0.011, z + 0.054),
                    (x + s * 0.05, y + 0.026, z + 0.041),
                ],
                [0.011, 0.003],
            )
            horn(
                gold,
                [(x + s * 0.048, y + 0.061, z), (x + s * 0.073, y + 0.136, z - 0.01)],
                0.019,
            )
        tube(
            gold,
            [
                (x - 0.045, y - 0.026, z + 0.045),
                (x, y - 0.055, z + 0.051),
                (x + 0.045, y - 0.026, z + 0.045),
            ],
            0.005,
            4,
        )
    w.section = "Jeser"
    braid(
        [
            (0.13, -0.69, 0),
            (0.19, -0.89, -0.08),
            (0.36, -1.1, -0.05),
            (0.4, -1.53, 0.02),
            (0.84, -1.58, 0.03),
            (1.52, -1.47, 0.09),
            (1.9, -1.51, 0.1),
        ],
        0.074,
    )

    w.section = "SevenBrides"
    for i in range(7):
        x = (i - 3) * 0.202
        z = 0.048 * (i - 3) ** 2 - 0.15
        y = -0.285 + 0.035 * (6 - i)
        accent = jade if i == 6 else glow
        h = 0.49 + 0.03 * sin(i * 1.88)
        turn(dark, x, z, [(y - 0.184, 0.012), (y - 0.048, 0.111), (y, 0.105)], 7, False)
        hoop(accent, x, y, z, 0.097, 0.006)
        gown(red if i != 6 else bone, x, y, z, h, 0.21)
        orb(dark, x, y + h * 0.86, z, 0.049, 0.068, 0.055)
        orb(gold, x, y + h * 0.86, z + 0.027, 0.036, 0.052, 0.039)
        hoop(gold, x, y + h * 0.897, z - 0.036, 0.092, 0.006, True)
        jewel(accent, x, y + h * 1.18, z - 0.03, 0.028)
        for s in [-1, 1]:
            tube(
                dark,
                [
                    (x + s * 0.062, y + h * 0.73, z),
                    (x + s * 0.073, y + h * 0.55, z + 0.036),
                    (x, y + h * 0.53, z + 0.083),
                ],
                [0.021, 0.017, 0.011],
                5,
            )
            if tier:
                # Sweeping veils and individual coronets.
                tube(
                    bone if i == 6 else red,
                    [
                        (x + s * 0.027, y + h * 0.951, z),
                        (x + s * 0.054, y + h * 0.778, z - 0.04),
                        (x + s * 0.084, y + h * 0.19, z - 0.148),
                    ],
                    [0.021, 0.032, 0.016],
                )
                horn(
                    gold,
                    [
                        (x + s * 0.038, y + h * 0.92, z + 0.021),
                        (x + s * 0.057, y + h * 0.995 + 0.026 * (i % 3), z + 0.012),
                    ],
                    0.011,
                )
        jewel(accent, x, y + h * 0.55, z + 0.087, 0.043)
        if tier:
            for j in range(i + 1):
                a = (j - i * 0.5) * 0.294
                jewel(
                    accent,
                    x + 0.092 * sin(a),
                    y + h * 0.897 + 0.092 * cos(a),
                    z - 0.035,
                    0.009,
                )
    braid(
        [
            (-0.66, -0.216, 0.29),
            (-0.42, -0.281, 0.012),
            (0, -0.335, -0.132),
            (0.25, -0.41, -0.081),
            (0.59, -0.41, 0.241),
            (0.9, -0.34, 0.138),
            (1.34, -0.31, 0.04),
        ],
        0.043,
    )

    # Sanna crouches over the root, arm stretched towards the seven seals.
    w.section = "Sanna"
    rock(0, -0.414, 0, 0.404, 0.21)
    orb(red, 0.019, -0.284, -0.023, 0.222, 0.152, 0.182)
    tube(
        bone,
        [
            (0.099, -0.237, 0.007),
            (0.058, -0.04, 0),
            (0.006, 0.108, 0.022),
            (-0.064, 0.167, 0.033),
        ],
        [0.158, 0.102, 0.145, 0.042],
    )
    for s in [-1, 1]:
        knee = (s * 0.25, -0.098 if s == -1 else -0.187, 0.142)
        tube(
            red,
            [
                (0.071 * s, -0.287, 0.008),
                knee,
                (s * 0.215, -0.341, 0.207),
                (s * 0.096, -0.389, 0.257),
            ],
            [0.128, 0.093, 0.056, 0.047],
        )
        tube(gold, [knee, (s * 0.228, -0.288, 0.244), (s * 0.137, -0.386, 0.29)], 0.014)
    for i in range(9 + tier * 6):
        a = tau * i / (9 + tier * 6)
        x, z = sin(a), cos(a)
        if z > 0.53:
            continue
        tube(
            bone if i % 3 else gold,
            [
                (-0.063 + 0.103 * x, 0.302, 0.033 + 0.107 * z),
                (0.024 + 0.155 * x, 0.135, 0.167 * z),
                (0.054 + 0.203 * x, -0.161, 0.25 * z),
                (0.022 + 0.338 * x, -0.386, 0.372 * z),
            ],
            [0.04, 0.05, 0.046, 0.014],
            5,
        )
    if tier:
        # Draped mantle, sleeves, embroidered border and a crown of root filaments.
        for side in (-1, 1):
            for j in range(5):
                d = (j - 2) * 0.019
                tube(
                    red if j != 2 else gold,
                    [
                        (side * 0.108 + d, 0.112, 0.077),
                        (side * 0.041 + d, -0.071, 0.113),
                        (-side * 0.061 + d, -0.185, 0.125),
                        (-side * 0.162 + d, -0.33, 0.139),
                    ],
                    [0.019, 0.017, 0.021, 0.026],
                    6,
                )
            for j in range(7):
                a = j / 7
                tube(
                    gold if j % 3 == 0 else bone,
                    [
                        (-0.077 + side * 0.073, 0.322 - a * 0.049, 0.14),
                        (-0.041 + side * (0.139 + a * 0.046), 0.269 - a * 0.057, 0.097),
                        (-0.026 + side * (0.178 + a * 0.074), 0.167 - a * 0.133, 0.051),
                        (0.008 + side * (0.23 + a * 0.065), 0.128 - a * 0.119, -0.074),
                    ],
                    [0.008, 0.018, 0.012, 0.003],
                    6,
                )
            for j in range(4):
                a = j / 4
                tube(
                    gold,
                    [
                        (side * 0.21, -0.306, 0.265 - a * 0.039),
                        (side * 0.162, -0.354, 0.303 - a * 0.039),
                        (side * 0.11, -0.37, 0.292 - a * 0.039),
                    ],
                    0.006,
                    4,
                )
    orb(white, -0.071, 0.273, 0.068, 0.118, 0.15, 0.131)
    if tier:
        for i in range(-4, 5):
            a = i * 0.28
            horn(
                gold,
                [
                    (-0.071 + 0.118 * sin(a), 0.277, 0.068 + 0.125 * cos(a)),
                    (-0.071 + 0.132 * sin(a), 0.35, 0.068 + 0.123 * cos(a)),
                    (
                        -0.071 + 0.143 * sin(a),
                        0.436 + 0.043 * (i % 2),
                        0.041 + 0.118 * cos(a),
                    ),
                ],
                0.014,
            )
        for s in [-1, 1]:
            tube(
                gold,
                [
                    (-0.071 + s * 0.083, 0.305, 0.169),
                    (-0.071 + s * 0.051, 0.278, 0.191),
                    (-0.071, 0.261, 0.205),
                ],
                0.006,
                4,
            )
            tube(
                dark,
                [
                    (-0.071 + s * 0.065, 0.259, 0.178),
                    (-0.071 + s * 0.039, 0.248, 0.196),
                    (-0.071 + s * 0.017, 0.255, 0.199),
                ],
                [0.002, 0.006, 0.001],
                5,
            )
        jewel(jade, -0.071, 0.278, 0.212, 0.022)
    hoop(gold, -0.066, 0.275, -0.076, 0.218, 0.011, True)
    for j in range([9, 19, 37][tier]):
        a = tau * j / [9, 19, 37][tier]
        horn(
            gold,
            [
                (-0.066 + r * sin(a), 0.275 + r * cos(a), -0.076)
                for r in [0.205, 0.245 + 0.069 * (j % 2)]
            ],
            0.009,
        )
    tube(
        bone,
        [(-0.079, 0.104, 0.042), (-0.232, 0.09, 0.056), (-0.379, -0.074, 0.155)],
        [0.065, 0.044, 0.027],
    )
    tube(
        bone,
        [(0.119, 0.086, 0.022), (0.2, -0.027, 0.095), (0.127, -0.123, 0.214)],
        [0.059, 0.049, 0.026],
    )
    for i in range(5):
        tube(
            bone,
            [
                (-0.374, -0.074, 0.149 + i * 0.007),
                (-0.404, -0.086 + 0.008 * i, 0.156 + i * 0.009),
                (-0.441, -0.117 + 0.011 * i, 0.162 + 0.012 * i),
            ],
            [0.008, 0.006, 0.003],
            4,
        )
    orb(bone, 0.122, -0.143, 0.214, 0.036, 0.051, 0.022)
    for j in range(3):
        tube(
            gold,
            [
                (-0.088, 0.113, 0.1),
                (0.022, 0.015 + j * 0.027, 0.143),
                (0.133, 0.102, 0.071),
            ],
            0.009,
            4,
        )
    jewel(jade, 0.017, -0.009, 0.152, 0.036)
    # Long roots return from the underside of the tableau into the King's mantle.
    for i in range(3):
        braid(
            [
                (0.13, -0.48, 0),
                (0.45, -0.46, -0.16),
                (0.72, -0.23, -0.38 - i * 0.12),
                (0.77, 0.02, -0.7 - i * 0.18),
                (0.43, 0.45, -1.15 - i * 0.13),
                (0.31, 0.91, -1.82),
            ],
            0.094 - i * 0.018,
        )
    rigs = w.finish(ANCHORS)
    if tier:
        faces = rigs["Visages"]
        for frame, dy, angle in [
            (1, 0, 0),
            (49, 0.043, 0.11),
            (97, 0, 0),
            (145, -0.043, -0.11),
            (193, 0, 0),
        ]:
            faces.location.z = ANCHORS["Jeser"][1] + dy
            faces.rotation_euler.z = angle
            faces.keyframe_insert(data_path="location", frame=frame)
            faces.keyframe_insert(data_path="rotation_euler", frame=frame)
    bpy.context.scene.frame_set(1)
    bpy.context.view_layer.update()
