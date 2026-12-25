from shapes import *

fur, paw, cream, ink = "ae5327", "71341e", "ffbf72", "281728"
sides = [(-1, ".R"), (1, ".L")]
shoulder = lambda i: V((i * 0.146, -0.046, 0.405))
elbow = lambda i: V((i * 0.195, -0.18, 0.316))
wrist = lambda i: V((i * 0.049, -0.292, 0.373 - i * 0.023))
grip = V((0, -0.292, 0.373))


def skeleton():
    data = bpy.data.armatures.new("Golfer")
    rig = bpy.data.objects.new("Bebriukas", data)
    bpy.context.collection.objects.link(rig)
    bpy.context.view_layer.objects.active = rig
    bpy.ops.object.mode_set(mode="EDIT")

    def bone(name, start, end, parent=None):
        b = data.edit_bones.new(name)
        b.head = start
        b.tail = end
        if parent:
            b.parent = data.edit_bones[parent]

    bone("root", (0, 0, 0), (0, 0, 0.135))
    bone("spine", (0, 0, 0.135), (0, 0, 0.3), "root")
    bone("chest", (0, 0, 0.3), (0, 0, 0.416), "spine")
    bone("neck", (0, 0, 0.416), (0, 0, 0.47), "chest")
    bone("head", (0, 0, 0.47), (0, 0, 0.78), "neck")
    bone("hat_tip", (0.045, 0, 0.853), (0.29, 0, 0.81), "head")
    bone("tail_1", (0, 0.095, 0.16), (0, 0.3, 0.087), "spine")
    bone("tail_2", (0, 0.3, 0.087), (0, 0.544, 0.073), "tail_1")
    for i, k in sides:
        bone("shoulder" + k, (0, 0, 0.405), shoulder(i), "chest")
        bone("upper_arm" + k, shoulder(i), elbow(i), "shoulder" + k)
        bone("lower_arm" + k, elbow(i), wrist(i), "upper_arm" + k)
        bone("sleeve" + k, wrist(i), wrist(i) + Z * 0.04, "lower_arm" + k)
        bone("cuff" + k, elbow(i), elbow(i) + Z * 0.04, "upper_arm" + k)
        bone("hand" + k, wrist(i), wrist(i) - Y * 0.056, "lower_arm" + k)
        bone("upper_leg" + k, (i * 0.091, 0, 0.21), (i * 0.112, -0.039, 0.132), "spine")
        bone("lower_leg" + k, (i * 0.112, -0.039, 0.132), (i * 0.119, 0, 0.057), "upper_leg" + k)
        bone("foot" + k, (i * 0.119, 0, 0.057), (i * 0.119, -0.145, 0.057), "lower_leg" + k)
    bone("club_socket", grip, grip + Z * 0.05, "hand.R")
    bpy.ops.object.mode_set(mode="OBJECT")
    return rig


# Compute skin weights from position within each anatomical region. Smooth
# transitions keep unrelated overlapping surfaces (eyes, teeth, paws) rigid.
def blend(a, b, axis, start, end):
    def weights(p):
        t = min(1, max(0, (p[axis] - start) / (end - start)))
        t = t * t * (3 - 2 * t)
        return {a: 1 - t, b: t}

    return weights


def character(rig):
    s = Shape()
    s.bone = blend("spine", "chest", 2, 0.24, 0.374)
    s.ball((0, 0, 0.284), (0.188, 0.164, 0.215), fur, 22, 15)
    s.ball((0, -0.101, 0.273), (0.146, 0.09, 0.16), cream, 18, 12)
    s.bone = blend("tail_1", "tail_2", 1, 0.232, 0.365)
    s.ball((0, 0.348, 0.092), (0.138, 0.241, 0.046), "693529", 20, 10, rot("X", -10))
    for sign in (-1, 1):
        for j in range(-2, 3):
            pts = []
            for l in range(-10, 11):
                x = l * 0.012
                y = sign * x + j * 0.069
                q = 1 - (x / 0.138) ** 2 - (y / 0.241) ** 2
                if q > 0.08:
                    pts.append(V((0, 0.348, 0.092)) + rot("X", -10) @ V((x, y, 0.046 * sqrt(q))))
            s.tube(pts[::3], 0.004, "412332", 4)
    for i, k in sides:
        s.bone = blend("lower_leg" + k, "upper_leg" + k, 2, 0.083, 0.162)
        s.ball((i * 0.115, 0, 0.136), (0.088, 0.098, 0.107), fur)
        s.bone = "foot" + k
        s.ball((i * 0.123, -0.053, 0.057), (0.102, 0.132, 0.058), paw, 16, 10)
        for j in (-1, 0, 1):
            s.ball(
                (i * 0.123 + j * 0.049, -0.15 + abs(j) * 0.011, 0.045),
                (0.035, 0.047, 0.033),
                "914323",
                9,
                6,
            )
        # Separate sleeve ends follow the joint position without inheriting
        # wrist roll. Each tapered segment can extend without twisting shut.
        for start, end, base, tip, radii in [
            (shoulder(i), elbow(i), "upper_arm", "cuff", [0.066, 0.065]),
            (elbow(i), wrist(i), "lower_arm", "sleeve", [0.065, 0.044]),
        ]:
            s.bone = lambda p: (
                {base + k: 1} if (V(p) - start).length < (V(p) - end).length else {tip + k: 1}
            )
            s.tube([start, end], radii, fur, 14)
        s.bone = "lower_arm" + k
        s.ball(elbow(i), 0.069, fur, 12, 8)
        s.bone = "hand" + k
        s.ball(wrist(i), (0.067, 0.06, 0.058), paw)
        s.ball(wrist(i) + V((-i * 0.024, -0.042, 0.029)), (0.033, 0.023, 0.028), "914323", 10, 7)
    s.bone = "neck"
    s.ball((0, 0, 0.431), (0.208, 0.183, 0.059), green, 20, 9)
    s.ball((0, 0, 0.415), (0.205, 0.181, 0.036), "005d48", 20, 7)
    s.ball((-0.144, -0.128, 0.415), (0.047, 0.036, 0.048), red, 10, 7)
    s.bone = "head"
    s.ball((0, -0.011, 0.611), (0.236, 0.187, 0.201), fur, 26, 17)
    for i, k in sides:
        s.ball((i * 0.206, -0.001, 0.708), (0.062, 0.04, 0.067), paw)
        s.ball((i * 0.212, -0.032, 0.71), (0.041, 0.015, 0.045), "ed8960", 12, 7)
        s.ball((i * 0.137, -0.098, 0.55), (0.106, 0.092, 0.093), "c86831", 16, 10)
        s.ball((i * 0.165, -0.178, 0.548), (0.038, 0.011, 0.021), "fa8857", 10, 6)
        s.ball((i * 0.089, -0.167, 0.634), (0.066, 0.049, 0.079), white, 18, 11)
        s.ball((i * 0.08, -0.205, 0.63), (0.043, 0.023, 0.057), "482230", 16, 10)
        s.ball((i * 0.079, -0.219, 0.635), (0.034, 0.016, 0.047), "160f25", 14, 8)
        s.ball((i * 0.079 - 0.012, -0.233, 0.658), 0.013, white, 10, 6)
        s.ball((i * 0.079 + 0.014, -0.234, 0.622), 0.0055, white, 8, 5)
        s.tube(
            [(i * 0.05, -0.156, 0.72), (i * 0.091, -0.147, 0.734), (i * 0.128, -0.129, 0.722)],
            [0.007, 0.012, 0.005],
            paw,
            9,
        )
    s.ball((0, -0.175, 0.505), (0.102, 0.04, 0.051), ink)
    for i, k in sides:
        s.box((i * 0.026, -0.218, 0.487), (0.049, 0.036, 0.067), white, 0.008, rot("Y", i * -4))
        s.ball((i * 0.066, -0.192, 0.548), (0.088, 0.059, 0.057), cream, 16, 10)
        for j in range(3):
            s.ball(
                (i * (0.087 + j * 0.014), -0.248 + j * 0.003, 0.55 + 0.012 * (j % 2)),
                0.004,
                "b96639",
                7,
                4,
            )
    s.ball((0, -0.233, 0.587), (0.061, 0.041, 0.035), "211729", 16, 10)
    s.ball((-0.014, -0.27, 0.599), (0.017, 0.005, 0.006), "896977", 9, 5)
    s.bone = blend("head", "hat_tip", 0, 0.08, 0.223)
    s.tube(
        [
            (0, 0, 0.747),
            (0, 0, 0.801),
            (0.028, 0, 0.858),
            (0.104, 0, 0.9),
            (0.178, 0, 0.908),
            (0.242, 0, 0.881),
            (0.293, 0, 0.797),
        ],
        [0.157, 0.159, 0.143, 0.106, 0.075, 0.05, 0.016],
        red,
        22,
    )
    s.bone = "head"
    s.lathe(
        [
            (0.727, 0.19),
            (0.735, 0.21),
            (0.758, 0.219),
            (0.79, 0.213),
            (0.806, 0.195),
            (0.811, 0.178),
        ],
        white,
        28,
        aspect=0.855,
    )
    s.bone = "hat_tip"
    s.ball((0.294, 0, 0.786), 0.067, white, 16, 10)
    obj = s.finish("BebriukasMesh")
    obj.parent = rig
    obj.modifiers.new("Skin", "ARMATURE").object = rig
    return obj


clips = {"Idle": 60, "Address": 60, "Swing": 48, "Putt": 36, "Celebrate": 45, "Sad": 45}


def curve(t, keys):
    for (a, x), (b, y) in zip(keys, keys[1:]):
        if t <= b:
            f = (t - a) / (b - a)
            return x + (y - x) * f * f * (3 - 2 * f)
    return keys[-1][1]


def pose(rig, name, t):
    T = M.Translation

    def pivot(p, R):
        return T(p) @ R.to_4x4() @ T(-V(p))

    wave = sin(t * tau)
    pulse = sin(pi * t) ** 2
    lean, nod, turn, lift, reach, swing = 0, 0, 0, 0, 0, 0
    pitch = -50.5
    shift = hips = 0
    if name == "Idle":
        lean = 2 * wave - 3
        nod = 3 * wave - 6
        turn = 4 * wave
        pitch = -60 + 2 * wave
    elif name == "Address":
        lean = 4 + wave
        nod = 10 + wave
        swing = 3 * pulse
    elif name in ("Swing", "Putt"):
        # Keep the downswing continuous through contact at frame 22 (17 for putt).
        full = name == "Swing"
        impact = 22 / 48 if full else 17 / 36
        top = impact - 0.15
        if t < top:
            swing = curve(t, [(0, 0), (top, 1)])
        elif t < impact + 0.15:
            swing = cos(pi * (t - top) / 0.30)
        else:
            swing = curve(t, [(impact + 0.15, -1), (0.76, -1.08), (1, -1.025)])
        if full:
            shift = curve(t, [(0, 0), (top, -0.035), (impact, 0.022), (0.72, 0.093)])
            hips = curve(t, [(0, 0), (top, -41), (impact, 21), (0.72, 89)])
            turn = curve(t, [(0, 0), (top, -86), (impact + 0.015, 12), (0.69, 105), (1, 99)])
            swing *= 150
        else:
            turn = -6 * swing
            swing *= 14
        lean = 4
        nod = 10 + min(0, swing) * 0.10
    elif name == "Celebrate":
        lift = curve(t, [(0, 0), (0.15, -0.011), (0.39, 0.194), (0.65, 0), (0.8, 0.019), (1, 0)])
        reach = curve(t, [(0, 0), (0.12, 0), (0.34, 1), (0.72, 0.93), (1, 0)])
        nod = -15 * reach
        pitch -= 84 * reach
    elif name == "Sad":
        lean = 14 * pulse
        nod = 12 * pulse
        turn = 18 * sin(6 * pi * t) * pulse
        pitch -= 9 * pulse
    jump = T(Z * lift)
    trunk = jump @ T(X * shift) @ pivot(Z * 0.185, rot("X", lean))
    chest = trunk @ pivot(Z * 0.31, rot("Z", turn))
    gaze = 0.42 * turn
    if name == "Swing":
        gaze = curve(t, [(0, 0), (impact, 0), (0.71, 79)])
    elif name == "Sad":
        gaze = 1.35 * turn
    transforms = {
        "root": jump,
        "spine": trunk @ rot("Z", hips).to_4x4(),
        "chest": chest,
        "neck": chest,
        "head": chest @ pivot(Z * 0.47, rot("Z", gaze - turn) @ rot("X", nod)),
    }
    if name in ("Swing", "Address", "Putt"):
        transforms["head"] = T(Z * 0.025) @ transforms["head"]
    transforms["hat_tip"] = transforms["head"] @ pivot(
        (0.045, 0, 0.853), rot("Y", 7 * wave + reach * 15)
    )
    transforms["tail_1"] = (
        jump @ T(X * shift) @ pivot((0, 0.095, 0.16), rot("Z", 13 * wave) @ rot("X", 4 * pulse))
    )
    transforms["tail_2"] = transforms["tail_1"] @ pivot(
        (0, 0.3, 0.087), rot("Z", 10 * sin(t * tau + 0.4))
    )
    # Hands lead the club on a tilted plane. Let the shaft wrap behind
    # the shoulders while the hands stay outside the oversized head.
    angle = radians(swing * 0.59)
    rise = 1 - cos(angle)
    handle = grip + V((-0.36 * sin(angle) + shift * rise, 0.22 * rise, 0.24 * rise))
    plane = 43 + (12 if swing > 0 else 21) * rise
    hinge = swing * (1 + (0.19 if swing > 0 else 0.31) * rise)
    rotation = rot("X", -plane) @ rot("Y", hinge) @ rot("X", plane)
    if name == "Swing":
        # Cock the wrists above the shoulder. After release the grip travels
        # around the lead side and the shaft points back across the target line.
        if swing >= 0:
            rotation = rot("X", -55) @ rot("Y", swing) @ rot("X", 55)
            handle.z += 0.073 * rise
        else:
            wrap = curve(t, [(impact, 0), (impact + 0.11, 0.24), (0.73, 1), (1, 0.94)])
            rotation = (
                rot("Z", 97 * wrap)
                @ rot("X", -55 + 31 * wrap)
                @ rot("Y", swing + 12 * wrap)
                @ rot("X", 55)
            )
            handle.x += 0.059 * sin(pi * wrap) - 0.008 * wrap
            handle.y += 0.343 * wrap
            handle.z += 0.105 * rise
    for i, k in sides:
        transforms["foot" + k] = transforms["lower_leg" + k] = jump
        if name == "Swing" and i == -1:
            # Release the trailing heel, keeping the toe planted.
            heel = curve(t, [(0, 0), (impact, 0), (0.72, 43)])
            transforms["foot" + k] = pivot((-0.12, -0.15, 0.015), rot("Z", -heel * 0.7) @ rot("X", heel))
            transforms["lower_leg" + k] = T(V((0.0018 * heel, -0.0016 * heel, 0.001 * heel)))
        transforms["upper_leg" + k] = jump @ T(X * (shift * 0.55)) @ rot("Z", hips * 0.32).to_4x4()
        transforms["shoulder" + k] = chest
        a = chest @ shoulder(i)
        offset = V((i * 0.034, 0, 0)) + rot("X", pitch) @ V((0, 0, -i * 0.039))
        b = jump @ handle + rotation @ offset
        b += V((i * 0.296, 0.194, 0.312)) * reach
        if name == "Idle":
            b += Z * (0.013 + 0.011 * wave)
        if name == "Sad":
            b -= Z * 0.047 * pulse
        mid = a.lerp(b, 0.5) + V((i * 0.091 * (1 - 0.75 * rise), -0.019 - 0.06 * rise, -0.063)) * (
            1 - 0.65 * reach
        )
        if name == "Swing" and swing < 0:
            mid += V((0.115, 0.065, -0.035)) * wrap
        for part, start, end, c, d in [
            ("upper_arm", shoulder(i), elbow(i), a, mid),
            ("lower_arm", elbow(i), wrist(i), mid, b),
        ]:
            axis = (end - start).normalized()
            align = axis.rotation_difference(d - c).to_matrix().to_4x4()
            transforms[part + k] = T(c) @ align @ T(-start)
            tip = "cuff" if part == "upper_arm" else "sleeve"
            transforms[tip + k] = T(d) @ align @ T(-end)
        hand = T(b) @ rotation.to_4x4() @ T(-wrist(i))
        transforms["hand" + k] = hand
        if i == -1:
            transforms["club_socket"] = (
                T(b - rotation @ offset) @ (rotation @ rot("X", pitch)).to_4x4() @ T(-grip)
            )
    for bone in rig.pose.bones:
        rest = bone.bone.matrix_local
        rel = transforms[bone.name]
        if bone.parent:
            rel = transforms[bone.parent.name].inverted() @ rel
        bone.matrix_basis = rest.inverted() @ rel @ rest


def animate(rig):
    bpy.context.scene.render.fps = 30
    ad = rig.animation_data_create()
    for name, length in clips.items():
        ad.action = bpy.data.actions.new(name)
        for f in range(length + 1):
            pose(rig, name, f / length)
            for b in rig.pose.bones:
                for key in ("location", "rotation_quaternion", "scale"):
                    b.keyframe_insert(key, frame=f, group=b.name)
        track = ad.nla_tracks.new()
        track.name = name
        track.strips.new(name, 0, ad.action)
        track.mute = True
        ad.action = None
