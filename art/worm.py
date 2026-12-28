"""The four extended limbs and tapered body in the Palisade sketch."""

from math import sin, cos, tau, pi
from mathutils import Vector as V
from atelier import paint


def worm(w):
    tier = w.tier
    w.section = "Worm"
    void = paint("Event horizon", "13081f", 0.2, 0.36)
    hide = paint("Plum", "7629a4", 0.27, 0.31)
    plate = paint("Chitin", "a346c7", 0.36, 0.26)
    ridge = paint("Opal", "e098f5", 0.39, 0.32)
    nerve = paint("Axon", "df48ff", 0.05, 0.29, 1.55)
    fang = paint("Enamel", "ffcaed", 0.16, 0.29, 0.26)

    # A single curved taper, with telescoping enamel plates and glowing seams.
    def spine(t):
        return V(
            (
                -0.158 + 0.67 * t,
                0.097 - 0.42 * t - 0.039 * sin(t * tau),
                0.04 - 0.18 * sin(pi * t) - 0.05 * t,
            )
        )

    def row(t, r):
        a = (spine(t + 0.001) - spine(t - 0.001)).normalized()
        b = a.cross(V((0, 0, 1))).normalized()
        c = a.cross(b)
        n = [10, 18, 36][tier]

        def ring(theta):
            return spine(t) + r * (b * cos(theta) + c * sin(theta)) * (
                1 + 0.054 * cos(theta * 6)
            )

        return [ring(tau * j / n) for j in range(n)]

    def width(t):
        return 0.115 * (1 - t) ** 0.92 + 0.003

    segments = [11, 18, 26][tier]
    w.shell(
        hide,
        [row(i / segments, width(i / segments) * 0.88) for i in range(segments + 1)],
    )
    for i in range(segments):

        def band(u, f):
            t = (i + u) / segments
            return row(t, width(t) * f)

        w.shell(
            plate if i % 3 else hide,
            [band(0, 0.89), band(0.29, 1), band(0.8, 1.04), band(0.94, 0.91)],
        )
        if tier:
            w.shell(nerve, [band(0.93, 0.904), band(0.99, 0.897)])
        if tier == 2 and i < 18:
            for j in range(0, 36, 6):
                a = band(0.41, 1)[j]
                b = band(0.95, 1.12)[j]
                c = band(1.25, 1.19)[j]
                w.tube(ridge, [a, b, c], [0.009 * (1 - i / 26), 0.004, 0.0005], 5)
    # A recessed throat, viewed obliquely along the axis of the head.
    origin = V((-0.152, 0.089, 0.091))
    axis = V((-0.53, 0.29, 0.8)).normalized()
    side = V((0, 1, 0)).cross(axis).normalized()
    up = axis.cross(side)

    def polar(a, r, h):
        return origin + axis * h + (side * cos(a) + up * sin(a)) * r

    count = [16, 32, 64][tier]

    def bowl(m, profile):
        w.shell(
            m,
            [[polar(tau * j / count, r, h) for j in range(count)] for r, h in profile],
        )

    bowl(void, [(0.071, -0.117), (0.136, -0.043), (0.141, 0.03), (0.123, 0.075)])
    # Tube loops leave the mouth open, with progressively smaller rings of barbs.
    for i, (r, h, d, m) in enumerate(
        [
            (0.122, 0.068, 0.032, hide),
            (0.143, 0.067, 0.009, plate),
            (0.118, 0.096, 0.006, nerve),
            (0.093, 0.083, 0.011, void),
            (0.065, 0.082, 0.005, plate),
            (0.04, 0.082, 0.003, nerve),
        ]
    ):
        # Wrap both axes without end caps or a discontinuity in the normals.
        sides = [4, 7, 12][tier] if i == 0 else [4, 6, 8][tier]
        points, faces = [], []
        for j in range(count):
            for k in range(sides):
                a = tau * k / sides
                points.append(polar(tau * j / count, r + d * cos(a), h + d * sin(a)))
                p = j * sides
                q = ((j + 1) % count) * sides
                v = (k + 1) % sides
                faces.append((p + k, q + k, q + v, p + v))
        w.mesh(m, points, faces, True)
    for layer in range(1 if not tier else 2):
        n = [13, 23, 32][tier] - layer * 7
        r = 0.108 - 0.04 * layer
        for j in range(n):
            a = tau * (j + 0.41 * layer) / n
            h = 0.093 - 0.008 * layer
            w.tube(
                fang,
                [
                    polar(a, r, h),
                    polar(a + 0.05, r * 0.87, h + 0.011),
                    polar(a + 0.16, r * (0.58 + 0.13 * cos(7 * a)), h - 0.009),
                ],
                [0.009 - layer * 0.003, 0.005, 0.0004],
                5 if tier < 2 else 8,
            )
    # Detached feelers bracket the head in two pairs, as on the map.
    anchors = {"Worm": (0, 0, 0)}
    for i, coords in enumerate(
        [
            [
                (-0.057, 0.191, -0.04),
                (-0.081, 0.313, -0.07),
                (-0.19, 0.391, 0),
                (-0.29, 0.416, 0.086),
            ],
            [
                (-0.114, 0.187, 0.027),
                (-0.168, 0.263, 0.06),
                (-0.292, 0.302, 0.111),
                (-0.406, 0.355, 0.142),
            ],
            [
                (-0.204, 0.009, -0.03),
                (-0.34, -0.028, 0),
                (-0.452, 0.036, 0.088),
                (-0.545, 0.123, 0.139),
            ],
            [
                (-0.117, -0.016, 0.043),
                (-0.218, -0.118, 0.083),
                (-0.365, -0.132, 0.14),
                (-0.505, -0.057, 0.22),
            ],
        ]
    ):
        w.section = f"Feeler{i}"
        anchors[w.section] = coords[0]
        p, q, r, s = map(V, coords)

        def bezier(t):
            return (
                (1 - t) ** 3 * p
                + 3 * t * (1 - t) ** 2 * q
                + 3 * t * t * (1 - t) * r
                + t**3 * s
            )

        steps = [8, 20, 40][tier]
        points = [bezier(j / steps) for j in range(steps + 1)]
        w.tube(
            plate,
            points,
            [0.004 + 0.022 * sin(pi * j / steps) ** 0.65 for j in range(steps + 1)],
        )
        if tier:
            w.tube(
                nerve,
                [
                    pt + V((0, 0, 0.004 + 0.022 * sin(pi * j / steps) ** 0.65))
                    for j, pt in enumerate(points)
                ],
                0.0028,
                5,
            )
            for j in range(2, steps - 1, 2):
                t = j / steps
                rad = 0.005 + 0.022 * sin(pi * t) ** 0.65
                w.tube(hide, [bezier(t - 0.009), bezier(t + 0.009)], [rad, rad + 0.002])
                if tier == 2:
                    w.tube(
                        ridge,
                        [
                            points[j],
                            points[j] + V((-0.021, 0.005, 0.017)),
                            points[j] + V((-0.031, 0.013, 0.029)),
                        ],
                        [0.009, 0.006, 0.0004],
                        5,
                    )
        w.orb(nerve, *s, 0.009, 0.009, 0.009, 8)
    return anchors
