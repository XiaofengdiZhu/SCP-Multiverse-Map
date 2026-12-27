"""Reusable Y-up, Z-forward modelling primitives for atlas dioramas."""

import bpy
import bmesh
from mathutils import Vector as V
from math import sin, cos, tau, pi
from collections import defaultdict


def paint(name, hex, metal=0.0, rough=0.5, light=0.0):
    rgb = tuple((int(hex[i : i + 2], 16) / 255) ** 2.2 for i in (0, 2, 4))
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    mat.diffuse_color = (*rgb, 1)
    bs = mat.node_tree.nodes.get("Principled BSDF")
    for slot, v in {
        "Base Color": (*rgb, 1),
        "Roughness": rough,
        "Metallic": metal,
        "Emission Color": (*rgb, 1),
        "Emission Strength": light,
    }.items():
        bs.inputs[slot].default_value = v
    return mat


class Workshop:
    def __init__(self, tier):
        self.tier = tier
        self.parts = defaultdict(lambda: [[], [], []])
        self.section = "City"

    def mesh(self, mat, points, faces, smooth=False):
        vs, fs, ss = self.parts[self.section, mat]
        k = len(vs)
        vs.extend((x, -z, y) for x, y, z in points)
        for f in faces:
            fs.append(tuple(i + k for i in f))
            ss.append(smooth)

    def shell(self, mat, rows, smooth=True):
        n = len(rows[0])
        end = (len(rows) - 1) * n
        faces = [list(range(n))[::-1], list(range(end, end + n))]
        for k in range(0, end, n):
            for i in range(n):
                a = k + i
                b = k + (i + 1) % n
                faces.append((a, b, b + n, a + n))
        self.mesh(mat, [p for row in rows for p in row], faces, smooth)

    def turn(self, mat, x, z, profile, n=None, smooth=True, angle=0):
        n = n or [8, 14, 24][self.tier]
        self.shell(
            mat,
            [
                [
                    (
                        x + r * sin(a * tau / n + angle),
                        y,
                        z + r * cos(a * tau / n + angle),
                    )
                    for a in range(n)
                ]
                for y, r in profile
            ],
            smooth,
        )

    def box(self, m, x, y, z, w, h, d, a=0):
        self.shell(
            m,
            [
                [
                    (
                        x + i * w * cos(a) / 2 + j * d * sin(a) / 2,
                        y + k * h / 2,
                        z + j * d * cos(a) / 2 - i * w * sin(a) / 2,
                    )
                    for i, j in [(-1, 1), (1, 1), (1, -1), (-1, -1)]
                ]
                for k in (-1, 1)
            ],
            False,
        )

    def orb(self, m, x, y, z, w, h, d, n=None):
        n = n or [6, 10, 16][self.tier]
        self.shell(
            m,
            [
                [
                    (
                        x + w * sin(a * tau / n) * cos(b),
                        y + h * sin(b),
                        z + d * cos(a * tau / n) * cos(b),
                    )
                    for a in range(n)
                ]
                for b in [(j / (n // 2) - 0.5) * pi for j in range(n // 2 + 1)]
            ],
        )

    def tube(self, m, path, r, n=None):
        n = n or [4, 6, 8][self.tier]
        p = list(map(V, path))
        rows = []
        for i, v in enumerate(p):
            t = (p[min(len(p) - 1, i + 1)] - p[max(0, i - 1)]).normalized()
            if not i:
                axis = V((1, 0, 0)) if abs(t.x) < 0.9 else V((0, 1, 0))
            side = t.cross(axis).normalized()
            axis = side.cross(t).normalized()
            radius = r[i] if isinstance(r, list) else r
            rows.append(
                [
                    v + radius * (axis * cos(j * tau / n) + side * sin(j * tau / n))
                    for j in range(n)
                ]
            )
        self.shell(m, rows)

    def finish(self, anchors):
        rigs = {}
        scene = bpy.context.scene
        for name, (x, y, z) in anchors.items():
            obj = bpy.data.objects.new(name, None)
            scene.collection.objects.link(obj)
            obj.location = (x, -z, y)
            obj.empty_display_size = 0.08
            obj["court"] = True
            rigs[name] = obj
        for (part, mat), (vs, fs, ss) in self.parts.items():
            name = part + " | " + mat.name
            mesh = bpy.data.meshes.new(name)
            mesh.from_pydata(vs, [], fs)
            mesh.materials.append(mat)
            mesh.update()
            for f, s in zip(mesh.polygons, ss):
                f.use_smooth = s
            bm = bmesh.new()
            bm.from_mesh(mesh)
            bmesh.ops.remove_doubles(bm, verts=list(bm.verts), dist=0.00001)
            bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
            bm.to_mesh(mesh)
            bm.free()
            mesh.validate()
            obj = bpy.data.objects.new(name, mesh)
            obj["court"] = True
            scene.collection.objects.link(obj)
            obj.parent = rigs[part]
            obj.location = -rigs[part].location
        return rigs


def shade(scene, *, include=lambda obj: True, radius=0.74):
    """Bake short-range occlusion into vertex colour, no lightmaps needed."""
    from mathutils.bvhtree import BVHTree

    meshes = [o.data for o in scene.objects if o.type == "MESH" and include(o)]
    pts, faces = [], []
    for data in meshes:
        offset = len(pts)
        pts.extend(v.co.copy() for v in data.vertices)
        faces.extend([i + offset for i in p.vertices] for p in data.polygons)
    tree = BVHTree.FromPolygons(pts, faces)
    rays = []
    for k in range(32):
        h = (k + 0.5) / 16 - 1
        rays.append(
            V(
                (
                    sin(2.39996 * k) * (1 - h * h) ** 0.5,
                    cos(2.39996 * k) * (1 - h * h) ** 0.5,
                    h,
                )
            )
        )
    for data in meshes:
        attr = data.color_attributes.new(
            name="Patina", type="BYTE_COLOR", domain="POINT"
        )
        data.color_attributes.active_color = attr
        for v in data.vertices:
            p = v.co + 0.004 * v.normal
            blocked = 0
            for direction in rays:
                weight = v.normal.dot(direction)
                if weight <= 0:
                    continue
                dist = tree.ray_cast(p, direction, radius)[3]
                if dist is not None:
                    blocked += weight * (1 - dist / radius)
            c = max(0.135, 1 - blocked * 0.129)
            attr.data[v.index].color = (c, c, c, 1)
