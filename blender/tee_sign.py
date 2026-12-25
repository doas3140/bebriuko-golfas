from shapes import *

panel = "064734"


def tee_sign():
    s = Shape()
    walnut, cedar, honey = "70361f", "ad582b", "dc8642"

    def timber(p, size, color, bevel=0.01, R=M.Identity(3)):
        s.box(p, size, color, bevel, R, segments=1)

    for i in (-1, 1):
        x = i * 0.477
        s.lathe([(0, 0.097), (0.045, 0.097), (0.51, 0.081), (1.55, 0.085)], cedar, 10, (x, 0, 0))
        for z in (0.064, 0.45):
            s.lathe([(z, 0.097), (z + 0.04, 0.097)], walnut, 10, (x, 0, 0))
        for j in (-1, 1):
            s.tube(
                [
                    (x + 0.036 * j, -0.078, 0.121),
                    (x + 0.031 * j, -0.08, 0.27),
                    (x + 0.043 * j, -0.072, 0.422),
                ],
                [0.002, 0.008, 0.001],
                walnut,
                4,
            )

    for j, c in enumerate((honey, cedar, "c96d32", honey)):
        timber((0, -0.093, 0.636 + j * 0.236), (1.215 + 0.017 * (j % 2), 0.128, 0.235), c, 0.014)
        for i in (-1, 1):
            x = i * 0.553
            s.ball((x, -0.16, 0.63 + j * 0.236), (0.019, 0.011, 0.019), walnut, 6, 3)
            s.tube(
                [
                    (x - 0.05, -0.158, 0.63 + j * 0.236 + 0.062),
                    (x + 0.015, -0.158, 0.62 + j * 0.236 + 0.062),
                    (x + 0.053, -0.158, 0.63 + j * 0.236 + 0.058),
                ],
                [0.001, 0.005, 0.001],
                cedar if c == honey else honey,
                3,
            )

    timber((0, -0.165, 0.923), (1.034, 0.047, 0.614), walnut, 0.018)
    timber((0, -0.189, 0.923), (0.982, 0.008, 0.562), gold, 0.003)
    # Pitched cedar roof, individually chamfered shingles with staggered eaves.
    for i in (-1, 1):
        slope = rot("X", -i * 30)
        timber((0, -0.051 + i * 0.135, 1.544), (1.31, 0.346, 0.061), walnut, 0.012, slope)
        for j in range(9):
            timber(
                ((j - 4) * 0.15, -0.051 + i * 0.15, 1.585),
                (0.149, 0.366 + 0.019 * (j % 2), 0.048),
                ("be4327", "dc592d", "ac3225")[j % 3],
                0.009 if i < 0 else 0,
                slope,
            )
    timber((0, -0.051, 1.685), (1.36, 0.088, 0.064), walnut, 0.016)

    for i in (-1, 1):

        def swag(t):
            return V((i * t * 0.62, -0.337, 1.477 - 0.092 * sin(pi * t) - 0.028 * t))

        s.tube([swag(j / 8) for j in range(9)], 0.043, "00432e", 6)
        for j in range(10):
            for k in (-1, 1):
                p = swag(j / 10)
                s.tube(
                    [p, p + V((i * 0.097, -0.026, k * 0.071 - 0.018 * cos(pi * j / 10)))],
                    [0.053, 0.004],
                    ("007048", "108856", "00583c")[(j + k) % 3],
                    5,
                )
        for j in range(7):
            p = swag(0.235 + j * 0.119) + V((0, -0.063, -0.039 if j % 2 == 0 else 0.015))
            s.ball(
                p, 0.042 if j % 2 == 0 else 0.023, ("ef1730", "ffd06a*", gold, "ffd06a*")[j % 4], 6, 3
            )
        # Bow loops, with darker folds and notched tails.
        s.ball((i * 0.094, -0.416, 1.49), (0.103, 0.052, 0.075), red, 8, 5, rot("Y", -i * 18))
        s.ball((i * 0.106, -0.459, 1.48), (0.072, 0.013, 0.028), "9c1027", 7, 3, rot("Y", -i * 12))
        pts = [
            (i * x, -0.422, z)
            for x, z in [(0, 1.48), (0.055, 1.48), (0.135, 1.306), (0.079, 1.33), (0.044, 1.288)]
        ]
        s.add(pts, [(0, 1, 2, 3), (0, 3, 4)], red, False)
    s.ball((0, -0.478, 1.462), (0.057, 0.046, 0.057), "f42130", 8, 5)

    # Striped crook on the left post.
    path = [(0, j * 0.03) for j in range(8)] + [
        (0.052 * (1 - cos(a)), 0.21 + 0.052 * sin(a)) for a in [pi * j / 6 for j in range(1, 8)]
    ]
    path = [V((-0.511, -0.112, 0.139)) + rot("Y", -14) @ V((x, 0, z)) for x, z in path]
    for j, (a, b) in enumerate(zip(path, path[1:])):
        s.tube([a, b], 0.019, [white, red][j % 2], 6)

    R = rot("Z", 13)
    for z, w, h, color in [(0.102, 0.229, 0.204, red), (0.211, 0.25, 0.056, "fb2737")]:
        timber((0.439, -0.239, z), (w, w, h), color, 0.009, R)
    for i in (-1, 1):
        timber((0.439, -0.239, 0.121), (0.253, 0.046, 0.242), gold, 0, R @ rot("Z", i * 45 + 45))
        s.tube(
            [
                (0.439 + i * 0.046 * (1 - cos(a)), -0.239, 0.27 - 0.023 * cos(a) + 0.028 * sin(a))
                for a in angles(9)
            ],
            0.012,
            gold,
            5,
            True,
        )

    root = s.finish("TeeSign")
    face = Shape()
    uv = [(0, 0), (1, 0), (1, 1), (0, 1)]
    face.add(
        [((u - 0.5) * 0.96, -0.195, 0.923 + (v - 0.5) * 0.54) for u, v in uv],
        [(0, 1, 2, 3)],
        panel,
        False,
    )
    obj = face.finish("SignFace")
    obj.parent = root
    obj.active_material.name = "SignFace"
    layer = obj.data.uv_layers.new()
    for loop, coords in zip(layer.data, uv):
        loop.uv = coords
    return [root, obj]


def sample_text():
    font = bpy.data.fonts.load("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf")

    def label(text, x, z, size, color=white):
        bpy.ops.object.text_add(location=(x, -0.198, z), rotation=(pi / 2, 0, 0))
        data = bpy.context.object.data
        data.font = font
        data.align_x = data.align_y = "CENTER"
        data.body = text
        data.size = size
        data.materials.append(material(color))

    label("10", -0.238, 0.943, 0.365)
    label("DUOBUTĖ", -0.238, 1.116, 0.067, "ffd573")
    label("PAR 5", -0.238, 0.747, 0.092, "ffd573")
    ink = Shape()
    ink.box((-0.023, -0.198, 0.923), (0.005, 0.001, 0.402), "ffd573")
    for j, (d, c) in enumerate([(530, white), (490, "ffce14"), (395, "ff202d")]):
        z = 1.07 - j * 0.147
        ink.ball((0.073, -0.198, z), (0.038, 0.002, 0.038), c, 32, 8)
        label(str(d) + " m", 0.274, z, 0.112)
    ink.finish("Print")
