import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from shapes import *
from sheet import swing_sheet
from tee_sign import sample_text
from check import clearance

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.fps = 30
for asset in ("beaver", "clubs", "props", "tee_sign"):
    bpy.ops.import_scene.gltf(filepath=str(OUT / (asset + ".glb")), bone_heuristic="BLENDER")
objects = bpy.data.objects
rig = objects["Bebriukas"]
rig.animation_data.use_nla = False
scene.render.engine = "BLENDER_EEVEE"
scene.render.resolution_x = scene.render.resolution_y = 1024
scene.render.resolution_percentage = 100
scene.render.film_transparent = True
scene.eevee.taa_render_samples = 16
scene.eevee.use_gtao = True
scene.eevee.gtao_distance = 0.15
scene.eevee.gtao_factor = 1.35
scene.world = bpy.data.worlds.new("Studio")
scene.world.color = (0.43, 0.5, 0.66)
scene.view_settings.view_transform = "AgX"
scene.view_settings.look = "AgX - Medium High Contrast"
bpy.ops.object.camera_add()
cam = scene.camera = bpy.context.object


def aim(o, p):
    o.rotation_euler = (V(p) - o.location).to_track_quat("-Z", "Y").to_euler()


for pos, power, tint, size in [
    ((-3, -4, 5), 570, (1, 0.84, 0.69), 4),
    ((4, -3, 3), 340, (0.69, 0.86, 1), 3),
    ((1, 3, 4), 810, (1, 0.83, 0.62), 3),
]:
    bpy.ops.object.light_add(type="AREA", location=pos)
    lamp = bpy.context.object
    lamp.data.energy = power
    lamp.data.size = size
    lamp.data.color = tint
    aim(lamp, (0, 0, 0.4))


def reset():
    for o in scene.objects:
        if o.type == "MESH":
            o.hide_render = True


def place(name, p=(0, 0, 0), scale=1, yaw=0, copy=False):
    o = objects[name]
    if copy:
        o = o.copy()
        scene.collection.objects.link(o)
    o.hide_render = False
    o.matrix_world = M.Translation(p) @ rot("Z", yaw).to_4x4() @ M.Scale(scale, 4)
    return o


def player(action, frame):
    place("BebriukasMesh")
    rig.animation_data.action = bpy.data.actions[action + "_Bebriukas"]
    scene.frame_set(frame)
    socket = rig.matrix_world @ rig.pose.bones["club_socket"].matrix
    club = place("Driver")
    club.matrix_world = socket @ rot("X", -90).to_4x4()
    print(action, frame, "club head", club.matrix_world @ V((-0.014, -0.027, -0.546)), flush=True)
    if action == "Address" or (action == "Swing" and frame == 22):
        head = club.matrix_world @ V((-0.014, -0.027, -0.546))
        assert (head - V((-0.014, -0.7305, 0.0465))).length < 0.002
        place("Ball", (0.043, -0.733, 0))


def render(name, target, offset, width):
    cam.location = V(target) + V(offset)
    aim(cam, target)
    cam.data.type = "ORTHO"
    cam.data.ortho_scale = width
    scene.render.filepath = str(OUT / "previews" / (name + ".png"))
    bpy.ops.render.render(write_still=True)


def sign_preview():
    reset()
    for name in ("TeeSign", "SignFace"):
        objects[name].hide_render = False
    sample_text()
    render("tee_sign", (0, -0.12, 0.855), (1.22, -6, 0.84), 1.91)


clearance(scene, objects, rig)
reset()
player("Idle", 0)
render("beaver_front", (0.025, -0.03, 0.49), (0.55, -5, 0.55), 1.16)
player("Swing", 22)
render("beaver_swing", (0, -0.17, 0.465), (3.5, -4, 1.53), 1.36)
reset()
for j, name in enumerate(("Driver", "Wood", "Iron", "Wedge", "Putter")):
    place(name, ((j - 2) * 0.15, 0, 0.559), 1, -76)
render("clubs", (0, 0, 0.297), (0, -5, 1.18), 0.81)
reset()
for j, (name, h) in enumerate(
    zip(["Pine_A", "Pine_B", "Pine_C", "XmasTree", "Flag"], [8, 11, 14, 3.18, 2.24])
):
    place(name, ((j - 2) * 0.72, 1.66, 0), [1.23, 1.37, 1.48, 1.33, 1.22][j] / h)
place("Bench", (-1, 0, 0), 0.74)
place("Rake", (-0.18, 0, 0), 0.54)
place("Lantern", (0.3, 0, 0), 1.6)
place("CandyCane", (0.81, 0, 0), 0.91)
place("Cup", (1.43, 0, 0), 3.1)
place("Ball", (1.43, 0, 0.014), 3.1)
for j, col in enumerate(("Red", "Green", "Gold")):
    place("Gift_" + col, (-1.39 + 0.5 * j, -1.23, 0), 1.13)
for j, d in enumerate((100, 150, 200, 300)):
    place("DistanceMarker_" + str(d), (0.09 + 0.211 * j, -1.23, 0), 0.85)
for j, col in enumerate(("White", "Yellow", "Red")):
    place("TeeMarker_" + col, (1.02 + 0.31 * j, -1.23, 0), 1.27)
render("props", (0, 0.34, 0.61), (0, -6, 3.8), 3.91)

# A miniature landscape for the illustration only.
reset()
player("Address", 0)
land = Shape()
land.lathe([(-0.35, 1.75), (-0.32, 1.94), (-0.16, 2.025), (-0.08, 2.035)], "925131", 80, (0, 0.59, 0))
land.lathe([(-0.13, 2.03), (-0.095, 2.066), (-0.045, 2.05), (0, 1.98)], "5aa637", 80, (0, 0.59, 0))
for i in range(13):
    y = -1.15 + i * 0.266
    rows = []
    for z in [y, y + 0.266]:
        mid = 0.34 * sin(z * 1.9)
        w = 0.75 - 0.1 * z
        rows.extend([(mid - w, z, 0.002), (mid + w, z, 0.002)])
    land.add(rows, [(0, 1, 3, 2)], ["95cf40", "85c838"][i % 2])
for x, y, w, h in [(-1.22, 1, 0.77, 0.24), (1.15, 1.22, 0.72, 0.26), (-0.47, 1.95, 0.49, 0.15)]:
    land.ball((x, y, -0.09), (w, w, h), "5aa637", 32, 16)
land.finish("Landscape")
for i, (x, y, h) in enumerate(
    [(-1.41, 1.19, 1.57), (-1, 1.67, 2.11), (-0.55, 2, 1.35), (1.43, 1.18, 1.87), (1, 1.91, 1.34)]
):
    place(["Pine_A", "Pine_B", "Pine_C"][i % 3], (x, y, 0.04), h / [8, 11, 14][i % 3], copy=True)
place("XmasTree", (-1.12, -0.097, 0), 0.48)
for j, col in enumerate(("Green", "Red", "Gold")):
    place("Gift_" + col, (-1.47 + 0.31 * j, -0.49 - 0.09 * (j % 2), 0), 0.78, 15 - 27 * j)
for j in (-1, 1):
    place("TeeMarker_White", (j * 0.67, -0.79, 0), 0.91, copy=True)
place("Flag", (0.37, 1.43, 0), 0.76)
place("Cup", (0.37, 1.43, 0.003))
place("Lantern", (1.31, -0.27, 0), 0.86)
place("CandyCane", (1.48, -0.16, 0), 0.72)
render("scene", (0, 0.52, 0.63), (1.87, -7, 3.95), 4.52)
swing_sheet(scene, objects, player, render, reset)
scene.render.resolution_x = scene.render.resolution_y = 1024
scene.render.film_transparent = True
sign_preview()
