"""Small indexed mesh builder. Dimensions are radii unless marked as full sizes."""

import bpy, bmesh
from math import *
from mathutils import Vector as V, Matrix as M
from pathlib import Path

OUT = Path(__file__).resolve().parents[1] / "public/models"
(OUT / "previews").mkdir(parents=True, exist_ok=True)
white, red, green, gold, dark, silver, blue = (
    "fff9ed",
    "df1732",
    "00895c",
    "ffb621",
    "242039",
    "c0d5e2",
    "2789ff",
)
materials = {}


def material(key):
    if key not in materials:
        rgb = tuple((int(key[i : i + 2], 16) / 255) ** 2.2 for i in (0, 2, 4)) + (1,)
        mat = bpy.data.materials.new(key)
        mat.use_nodes = True
        p = mat.node_tree.nodes["Principled BSDF"].inputs
        p["Base Color"].default_value = rgb
        p["Roughness"].default_value = 0.46
        if key in (gold, silver):
            p["Metallic"].default_value = 0.38
            p["Roughness"].default_value = 0.28
        if key.endswith("*"):
            p["Emission Color"].default_value = rgb
            p["Emission Strength"].default_value = 4
        materials[key] = mat
    return materials[key]


X, Y, Z = V((1, 0, 0)), V((0, 1, 0)), V((0, 0, 1))


def rot(axis, angle):
    return M.Rotation(radians(angle), 3, axis)


class Shape:
    def __init__(self):
        self.v, self.f, self.info, self.weights = [], [], [], []
        self.bone = None

    def add(self, verts, faces, c, smooth=True):
        base = len(self.v)
        for p in verts:
            self.v.append(V(p))
            self.weights.append(self.bone(p) if callable(self.bone) else {self.bone: 1})
        for face in faces:
            self.f.append(tuple(base + i for i in face))
            self.info.append((c, smooth))

    def finish(self, name):
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata(self.v, [], self.f)
        palette = list(dict.fromkeys(c for c, _ in self.info))
        for c in palette:
            mesh.materials.append(material(c))
        for poly, (c, smooth) in zip(mesh.polygons, self.info):
            poly.material_index = palette.index(c)
            poly.use_smooth = smooth
        mesh.update()
        obj = bpy.data.objects.new(name, mesh)
        bpy.context.collection.objects.link(obj)
        groups = {}
        for i, weights in enumerate(self.weights):
            for bone, w in weights.items():
                if bone and w > 0:
                    if bone not in groups:
                        groups[bone] = obj.vertex_groups.new(name=bone)
                    groups[bone].add([i], w, "REPLACE")
        return obj

    def rings(self, rows, c, closed=False, smooth=True):
        n = len(rows[0])
        faces = []
        for i in range(len(rows) if closed else len(rows) - 1):
            a, b = i * n, (i + 1) % len(rows) * n
            for j in range(n):
                k = (j + 1) % n
                faces.append((a + j, a + k, b + k, b + j))
        if not closed:
            faces.extend([range(n - 1, -1, -1), range(b, b + n)])
        self.add([p for row in rows for p in row], faces, c, smooth)

    def lathe(self, profile, c, n=16, center=(0, 0, 0), R=M.Identity(3), aspect=1):
        self.rings(
            [
                [V(center) + R @ V((r * cos(t), aspect * r * sin(t), z)) for t in angles(n)]
                for z, r in profile
            ],
            c,
        )

    def ball(self, p, r, c, n=14, m=9, R=M.Identity(3)):
        a, b, d = (r, r, r) if isinstance(r, (float, int)) else r
        self.lathe(
            [(d * sin(t), a * cos(t)) for t in [pi * ((i + 0.5) / m - 0.5) for i in range(m)]],
            c,
            n,
            p,
            R,
            b / a,
        )

    def tube(self, pts, r, c, n=10, closed=False):
        pts = list(map(V, pts))
        rows = []
        u = None
        for i, p in enumerate(pts):
            tangent = (
                pts[(i + 1) % len(pts) if closed else min(i + 1, len(pts) - 1)]
                - pts[i - 1 if closed or i else 0]
            ).normalized()
            if u is None:
                u = tangent.orthogonal().normalized()
            v = tangent.cross(u).normalized()
            u = v.cross(tangent)
            radius = r[i] if isinstance(r, list) else r
            rows.append([p + radius * (u * cos(t) + v * sin(t)) for t in angles(n)])
        self.rings(rows, c, closed)

    def box(self, p, size, c, bevel=0, R=M.Identity(3), segments=2):
        bm = bmesh.new()
        bmesh.ops.create_cube(bm, size=1)
        for v in bm.verts:
            v.co = V([x * s for x, s in zip(v.co, size)])
        bm.normal_update()
        if bevel:
            bmesh.ops.bevel(
                bm,
                geom=list(bm.edges) + list(bm.verts),
                offset=bevel,
                profile=0.5,
                segments=segments,
                affect="EDGES",
                clamp_overlap=True,
            )
        bm.verts.index_update()
        self.add(
            [V(p) + R @ v.co for v in bm.verts],
            [[v.index for v in f.verts] for f in bm.faces],
            c,
            False,
        )
        bm.free()


def angles(n):
    return [tau * i / n for i in range(n)]


def export(name, objects, animated=False):
    bpy.ops.object.select_all(action="DESELECT")
    for o in objects:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objects[0]
    bpy.ops.export_scene.gltf(
        filepath=str(OUT / (name + ".glb")),
        use_selection=True,
        export_format="GLB",
        export_yup=True,
        export_animations=animated,
        export_animation_mode="NLA_TRACKS",
        export_skins=True,
        export_texcoords=True,
    )
