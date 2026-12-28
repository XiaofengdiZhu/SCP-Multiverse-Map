"""Lamplight and the eroded Harkhretian anglerfish, in atlas coordinates."""

from math import cos, sin, pi, tau
from random import Random
from atelier import paint


def lamplight(w):
    tier = w.tier
    w.section = "Anglerfish"
    skin = paint("Aubergine", "743a94", 0.16, 0.43)
    shadow = paint("Abyss", "21142e", 0.12)
    lip = paint("Iridescence", "b271bc", 0.31, 0.32)
    fin = paint("Vane", "482563", 0.17)
    bone = paint("Exposed ivory", "dcafcb", 0.12)
    eye = paint("Clouded", "ffebcf", 0.1, 0.26, 0.52)
    lamp = paint("Candlelight", "ffb655", 0.1, 0.29, 3)
    slate = paint("Roof", "4b4772", 0.32)
    snow = paint("Hoarfrost", "caddff", 0.08)

    # Section planes from the snout to the ascending caudal peduncle.
    def flesh(profile):
        rows = []
        count = [10, 20, 42][tier]
        for x, top, bottom, breadth in profile:
            rows.append(
                [
                    (
                        x,
                        (top + bottom + (top - bottom) * cos(a * tau / count)) / 2,
                        breadth * sin(a * tau / count),
                    )
                    for a in range(count)
                ]
            )
        w.shell(skin, rows)

    flesh(
        [
            (-0.386, -0.097, -0.126, 0.052),
            (-0.356, -0.016, -0.124, 0.097),
            (-0.309, 0.055, -0.139, 0.138),
            (-0.25, 0.113, -0.16, 0.16),
            (-0.19, 0.145, -0.188, 0.18),
            (-0.119, 0.16, -0.243, 0.191),
            (-0.053, 0.165, -0.294, 0.195),
            (0.025, 0.157, -0.284, 0.182),
            (0.101, 0.144, -0.244, 0.159),
            (0.177, 0.131, -0.183, 0.117),
            (0.221, 0.115, -0.121, 0.086),
            (0.256, 0.104, -0.053, 0.062),
            (0.305, 0.107, 0.009, 0.045),
            (0.33, 0.098, 0.034, 0.026),
        ]
    )
    flesh(
        [
            (-0.388, -0.21, -0.224, 0.045),
            (-0.35, -0.201, -0.248, 0.085),
            (-0.278, -0.194, -0.283, 0.112),
            (-0.21, -0.174, -0.308, 0.143),
            (-0.145, -0.139, -0.32, 0.164),
            (-0.065, -0.108, -0.309, 0.158),
            (0.052, -0.14, -0.26, 0.122),
        ]
    )
    w.orb(shadow, -0.202, -0.17, 0, 0.054, 0.069, 0.141)
    for s in (-1, 1):
        # Hinged jaw and two combs of translucent-looking needle teeth.
        for upper in (True, False):
            line = []
            n = [5, 11, 21][tier]
            for j in range(n):
                u = j / (n - 1)
                x = -0.382 + 0.193 * u
                y = -0.121 - 0.055 * u**1.7 if upper else -0.21 + 0.037 * u**1.7
                z = s * (0.035 + 0.09 * u**0.65)
                line.append((x, y, z))
                if j < n - 2:
                    h = (
                        (0.035 + 0.024 * cos(7 * j) ** 4)
                        * (1 - u**2)
                        * (1 if upper else -0.74)
                    )
                    w.tube(
                        bone,
                        [
                            (x, y, z),
                            (x + 0.004, y - h * 0.46, z * 0.96),
                            (x + 0.016, y - h, z * 0.89),
                        ],
                        [0.005, 0.003, 0.0005],
                        5,
                    )
            w.tube(lip, line, 0.008)
        for r, z, m in [
            (0.058, 0.137, fin),
            (0.045, 0.15, lip),
            (0.039, 0.158, shadow),
            (0.03, 0.17, eye),
        ]:
            w.orb(m, -0.258, -0.032, s * z, r, r * 0.97, r * 0.54)
        for i in range(3):
            x = -0.105 + 0.028 * i
            w.tube(
                fin,
                [
                    (x - 0.012, 0.069, s * 0.159),
                    (x + 0.013, -0.012, s * 0.19),
                    (x - 0.003, -0.094, s * 0.191),
                    (x - 0.031, -0.156, s * 0.17),
                ],
                [0.002, 0.008, 0.007, 0.001],
            )
        if tier:
            for j in range(11):
                x = -0.278 + 0.032 * j
                w.orb(
                    eye,
                    x,
                    0.044 + 0.038 * sin(j * 0.27),
                    s * (0.101 + 0.04 * sin(j * 0.32)),
                    0.004,
                    0.004,
                    0.004,
                    6,
                )
            for j in range(6):
                x = 0.126 + j * 0.023
                w.tube(
                    bone,
                    [
                        (x, 0.073, s * (0.11 - j * 0.012)),
                        (x + 0.022, 0.001, s * (0.16 - j * 0.015)),
                        (x + 0.009, -0.106 + j * 0.019, s * (0.147 - j * 0.016)),
                        (x - 0.002, -0.171 + j * 0.026, s * (0.098 - j * 0.013)),
                    ],
                    [0.009, 0.007, 0.005, 0.001],
                )
        # Webbed pectoral fins with a raised ray on each pleat.
        fan(
            w, fin, lip, (-0.061, -0.076, s * 0.18), (0.18, -0.155, s * 0.265), 0.079, 9
        )
    fan(w, fin, lip, (0.267, 0.037, 0), (0.489, 0.139, 0), 0.16, 15)
    for i in range(7):
        x = 0.109 + i * 0.022
        w.tube(
            fin,
            [
                (x, 0.118 - i * 0.005, 0),
                (x + 0.034, 0.186 - i * 0.008, 0),
                (x + 0.02, 0.119 - i * 0.005, 0),
            ],
            [0.009, 0.003, 0.01],
        )
    # The lamp arches over the roofs. The stalk stays attached as the esca pulses.
    stalk = []
    for i in range(19):
        a = pi * i / 18
        stalk.append(
            (
                -0.287 - 0.179 * sin(a) + 0.155 * i / 18,
                0.089 + 0.303 * (1 - cos(a)) * 0.5 + 0.088 * sin(a),
                0,
            )
        )
    w.tube(skin, stalk, [0.024 - 0.014 * i / 18 for i in range(19)])
    w.tube(lip, [(x, y, z + 0.011) for x, y, z in stalk], 0.003, 5)
    w.section = "Esca"
    w.orb(lamp, -0.132, 0.392, 0, 0.035, 0.043, 0.035)
    w.section = "Lamplight"
    w.orb(snow, -0.069, 0.136, 0, 0.199, 0.036, 0.121)
    rng = Random(5005)
    for row in (-1, 0, 1):
        for j in range(8):
            x = -0.232 + j * 0.045 + 0.009 * row
            z = row * 0.061 + rng.uniform(-0.007, 0.007)
            h = rng.uniform(0.029, 0.078)
            if row == 0 and j == 4:
                continue
            if abs(row) and (not tier or j in (0, 7)):
                continue
            if row == 1:
                h *= 0.69
            y = 0.15 + 0.019 * cos((j - 3.5) * 0.41) - abs(row) * 0.01
            w.box(slate, x, y + h / 2, z, 0.04, h, 0.043)
            w.turn(
                snow, x, z, [(y + h, 0.035), (y + h + 0.021, 0.003)], 4, False, pi / 4
            )
            for s in (-1, 1):
                for dx in (-0.009, 0.009) if tier else (0,):
                    w.box(
                        lamp, x + dx, y + h - 0.012, z + s * 0.022, 0.006, 0.011, 0.002
                    )
                    if tier == 2 and h > 0.045:
                        w.box(
                            eye,
                            x + dx,
                            y + h - 0.032,
                            z + s * 0.022,
                            0.006,
                            0.01,
                            0.002,
                        )
            if tier == 2:
                w.box(slate, x + 0.012, y + h + 0.014, z, 0.006, 0.029, 0.008)
    for x, h in [(-0.051, 0.303), (0.041, 0.265), (-0.189, 0.254)]:
        w.turn(
            slate,
            x,
            0,
            [(0.145, 0.024), (h - 0.03, 0.021), (h, 0.023), (h + 0.064, 0.001)],
            8,
            False,
        )
        w.turn(lamp, x, 0, [(h - 0.024, 0.023), (h - 0.009, 0.023)], 8)
        w.turn(snow, x, 0, [(h, 0.03), (h + 0.062, 0.002)], 8, False)
        w.orb(lamp, x, h + 0.065, 0, 0.004, 0.004, 0.004, 6)
    return {
        "Anglerfish": (0, 0, 0),
        "Lamplight": (-0.069, 0.136, 0),
        "Esca": (-0.132, 0.392, 0),
    }


def fan(w, membrane, ray, base, end, height, count):
    rows = []
    for j in range(count):
        u = j / (count - 1) * 2 - 1
        x, y, z = end
        x -= 0.034 * cos(u * pi) ** 2 + 0.011 * (j % 2)
        y += u * height
        z += 0.008 * (j % 2)
        points = [
            base,
            ((base[0] + x) / 2, (base[1] + y) / 2 + 0.009, (base[2] + z) / 2),
            (x, y, z),
        ]
        if w.tier or j % 2 == 0:
            w.tube(ray, points, [0.004, 0.003, 0.0008], 4)
        rows.append((x, y, z))
    # Stitch the pleats into a single closed, two-sided fin.
    outline = [base, *rows]
    n = len(outline)
    faces = []
    for j in range(1, n - 1):
        faces.extend([(0, j, j + 1), (n, n + j + 1, n + j)])
    for j in range(n):
        k = (j + 1) % n
        faces.append((j, j + n, k + n, k))
    w.mesh(membrane, outline + [(x, y, z - 0.005) for x, y, z in outline], faces)
