from mathutils.bvhtree import BVHTree
from shapes import *


def clearance(scene, objects, rig):
    rig.animation_data.action = bpy.data.actions["Swing_Bebriukas"]
    body = objects["BebriukasMesh"]
    groups = {
        g.index
        for g in body.vertex_groups
        if not g.name.startswith(("hand", "lower_arm", "upper_arm", "sleeve", "cuff"))
    }
    indices = {
        v.index
        for v in body.data.vertices
        if any(g.group in groups and g.weight > 0.5 for g in v.groups)
    }
    faces = [tuple(p.vertices) for p in body.data.polygons if p.vertices[0] in indices]
    clubs = {}
    for name in ("Driver", "Wood", "Iron", "Wedge", "Putter"):
        mesh = objects[name].data
        clubs[name] = ([v.co.copy() for v in mesh.vertices], [tuple(p.vertices) for p in mesh.polygons])
    minimum = 1
    for j in range(48 * 4 + 1):
        scene.frame_set(j // 4, subframe=j % 4 / 4)
        matrix = rig.matrix_world @ rig.pose.bones["club_socket"].matrix @ rot("X", -90).to_4x4()
        evaluated = body.evaluated_get(bpy.context.evaluated_depsgraph_get())
        tree = BVHTree.FromPolygons([body.matrix_world @ v.co for v in evaluated.data.vertices], faces)
        for name, (vertices, polygons) in clubs.items():
            pts = [matrix @ v for v in vertices]
            z = min(v.z for v in pts)
            minimum = min(z, minimum)
            assert z >= 0, (name, j / 4, "ground", z)
            assert not tree.overlap(BVHTree.FromPolygons(pts, polygons)), (name, j / 4, "body")
    print("Swing minimum sampled club height", minimum, flush=True)
