from shapes import *


def swing_sheet(scene, objects, player, render, reset):
    # Freeze evaluated meshes so all six poses share one orthographic render.
    reset()
    for col, frame in enumerate((15, 22, 48)):
        player("Swing", frame)
        bpy.context.view_layer.update()
        for name in ("BebriukasMesh", "Driver", "Ball"):
            if name == "Ball" and frame != 22:
                continue
            obj = objects[name]
            mesh = bpy.data.meshes.new_from_object(
                obj.evaluated_get(bpy.context.evaluated_depsgraph_get())
            )
            for row in range(2):
                clone = bpy.data.objects.new("Pose", mesh)
                scene.collection.objects.link(clone)
                offset = ((col - 1) * 1.60 + row * 0.1, 0, -row * 1.38)
                clone.matrix_world = (
                    M.Translation(offset) @ rot("Z", -90 * row).to_4x4() @ obj.matrix_world
                )
            obj.hide_render = True
    scene.render.resolution_x, scene.render.resolution_y = 1500, 920
    scene.render.film_transparent = False
    render("swing_sheet", (0, 0, -0.045), (0, -5, 0), 4.80)
