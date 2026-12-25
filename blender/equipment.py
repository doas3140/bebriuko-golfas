from shapes import *


def clubs():
    result = {}
    for i, name in enumerate(["Driver", "Wood", "Iron", "Wedge", "Putter"]):
        s = Shape()
        s.lathe([(-0.55, 0.006), (-0.11, 0.009), (-0.09, 0.009)], silver)
        s.lathe([(-0.12, 0.01), (-0.11, 0.012), (0.053, 0.014), (0.058, 0.011)], dark)
        for z in (-0.11, 0.04):
            s.tube([(0, 0, z), (0, 0, z + 0.006)], 0.0135, gold if i == 4 else red)
        s.tube([(0, 0, -0.55), (0, 0, -0.508)], [0.01, 0.008], dark)
        if i < 2:
            k = 1 - i * 0.15
            p = (-0.014, -0.027, -0.546)
            s.ball(p, (0.052 * k, 0.054 * k, 0.032 * k), red if not i else "1763af", 22, 12)
            s.ball((0.026, -0.027, -0.546), (0.013, 0.041 * k, 0.025 * k), silver)
            s.ball((-0.022, -0.027, -0.546), (0.046 * k, 0.008, 0.033 * k), white)
        else:
            R = rot("Y", [0, 0, -19, -36, 0][i])
            p = V((0, -0.032, -0.55))
            d = 0.035 if i == 4 else 0.017
            s.box(p, (d, 0.092, 0.032), gold if i == 4 else silver, 0.006, R)
            for j in range(-2, 3):
                s.box(p + R @ V((d / 2, 0, j * 0.004)), (0.001, 0.069, 0.0013), dark, 0, R)
            s.box(p + R @ V((-d / 2, 0, 0)), (0.003, 0.051, 0.011), dark, 0.001, R)
        result[name] = s.finish(name)
    return result


lights = ["ff3322*", "ffc532*", "22eaff*", "ff43ab*"]


def pine(h, layers, width, party=False):
    s = Shape()
    s.tube([(0, 0, 0), (0, 0, h * 0.36)], [h * 0.045, h * 0.03], "78402a")
    s.tube([(0, 0, 0), (0, 0, h * 0.07)], [h * 0.054, h * 0.046], "ab5932")
    for j in range(layers):
        f = j / layers
        z = h * (0.16 + 0.68 * f)
        r = h * width * (1 - 0.64 * f)
        length = h - z if j == layers - 1 else h * 1.52 / layers
        s.lathe(
            [
                (z, r * 0.84),
                (z + r * 0.07, r),
                (z + r * 0.18, r * 0.98),
                (z + length * 0.84, r * 0.19),
                (z + length * 0.98, r * 0.062),
                (z + length, r * 0.02),
            ],
            ["006949", "009655", "00854d", "16ab5d", "26b962"][j],
            10 if party else 18,
        )
    if party:

        def gar(t):
            r = 0.804 - 0.629 * t - 0.057 * sin(3 * pi * t) ** 2
            return (r * cos(6 * pi * t), r * sin(6 * pi * t), 0.59 + 1.79 * t)

        s.tube([gar(i / 48) for i in range(49)], 0.022, gold, 4)
        for i in range(18):
            s.ball(gar(i / 18), 0.049, lights[i % 4], 5, 3)
        for i in range(12):
            j = i // 4
            a = i * pi / 2 + 0.63 + j * 0.5
            r = 0.72 - 0.163 * j
            s.ball(
                (r * cos(a), r * sin(a), 0.73 + 0.61 * j),
                0.094,
                [red, gold, blue, "ed3488"][i % 4],
                7,
                4,
            )
        points = [
            V((sin(t), 0, cos(t))) * (0.3 if i % 2 == 0 else 0.138) + Z * 2.88
            for i, t in enumerate(angles(10))
        ]
        s.add(
            points + [Z * 2.88 - Y * 0.105, Z * 2.88 + Y * 0.105],
            [
                (a, b, k)
                for i in range(10)
                for a, b, k in [(i, (i + 1) % 10, 11), ((i + 1) % 10, i, 10)]
            ],
            gold,
            False,
        )
    return s


def gift(w, h, c, ribbon):
    s = Shape()
    s.box((0, 0, h * 0.46), (w, w, h * 0.92), c, 0.029)
    s.box((0, 0, h * 0.9), (w * 1.055, w * 1.055, h * 0.2), c, 0.014)
    for i in (-1, 1):
        R = rot("Z", i * 45 + 45)
        s.box((0, 0, h * 0.5), (w * 1.065, w * 0.18, h * 1.012), ribbon, 0.009, R)
        s.tube(
            [
                (
                    i * w * (0.21 - 0.2 * cos(a)),
                    0.03 * sin(a),
                    h + w * (0.135 - 0.1 * cos(a) + 0.11 * sin(a)),
                )
                for a in angles(12)
            ],
            w * 0.048,
            ribbon,
            7,
            True,
        )
    s.ball((0, 0, h + 0.033), w * 0.1, ribbon, 9, 5)
    return s


def props():
    result = {}

    def save(name, s):
        result[name] = s.finish(name)

    for name, args in zip(
        ["Pine_A", "Pine_B", "Pine_C", "XmasTree"],
        [(8, 3, 0.233), (11, 4, 0.18), (14, 5, 0.164), (2.72, 3, 0.29, True)],
    ):
        save(name, pine(*args))
    for name, w, h, c, r in [
        ("Red", 0.38, 0.34, red, gold),
        ("Green", 0.29, 0.37, green, red),
        ("Gold", 0.345, 0.24, gold, "b31548"),
    ]:
        save("Gift_" + name, gift(w, h, c, r))
    s = Shape()
    s.tube([(0, 0, 0), (0, 0, 2.2)], 0.016, white)
    for i in range(5):
        s.tube([(0, 0, 0.4 * i), (0, 0, 0.4 * i + 0.19)], 0.017, red)
    s.ball((0, 0, 2.2), 0.038, gold)
    s.box((0.29, 0, 2), (0.56, 0.022, 0.34), red, 0.01)
    s.tube(
        [(0.267 + 0.107 * cos(a), -0.02, 2 + 0.107 * sin(a)) for a in angles(20)],
        0.029,
        green,
        8,
        True,
    )
    for i, a in enumerate(angles(10)):
        s.ball((0.267 + 0.107 * cos(a), -0.046, 2 + 0.107 * sin(a)), 0.017, lights[i % 4], 6, 4)
    save("Flag", s)
    s = Shape()
    s.rings(
        [
            [(r * cos(a), r * sin(a), z) for a in angles(36)]
            for r, z in [(0.059, 0), (0.059, 0.007), (0.054, 0.007), (0.054, 0)]
        ],
        white,
        True,
    )
    save("Cup", s)
    for name, c in zip(["White", "Yellow", "Red"], [white, "ffda16", red]):
        s = Shape()
        s.lathe([(0, 0.086), (0.025, 0.109), (0.055, 0.107), (0.116, 0.083), (0.143, 0.04)], c)
        s.tube([(0, 0, 0.044), (0, 0, 0.058)], 0.11, gold)
        s.ball((0, 0, 0.146), 0.032, green)
        save("TeeMarker_" + name, s)
    for d, c in zip([100, 150, 200, 300], [red, "ffda16", white, blue]):
        s = Shape()
        s.box((0, 0, 0.28), (0.13, 0.13, 0.56), "343650", 0.016)
        s.box((0, 0, 0.525), (0.15, 0.15, 0.19), c, 0.022)
        s.box((0, 0, 0.387), (0.133, 0.133, 0.029), white, 0.008)
        save("DistanceMarker_" + str(d), s)
    s = Shape()
    for i in [-1, 1]:
        for j in [-1, 1]:
            s.box((i * 0.62, j * 0.19, 0.22), (0.074, 0.074, 0.44), dark, 0.012)
        s.box((i * 0.62, 0.202, 0.64), (0.07, 0.07, 0.55), dark, 0.01, rot("X", -9))
    for j in range(3):
        s.box((0, 0.155 * (j - 1), 0.464), (1.6, 0.145, 0.065), "bf6130", 0.016)
        s.box(
            (0, 0.166 + j * 0.023, 0.605 + j * 0.139),
            (1.6, 0.063, 0.125),
            "e78a3b",
            0.014,
            rot("X", -9),
        )
    save("Bench", s)
    s = Shape()
    s.tube([(0, 0, 0.095), (0, 0, 1.52)], 0.021, "d47937")
    s.box((0, 0, 0.108), (0.48, 0.044, 0.058), green, 0.009)
    for i in range(-7, 8):
        s.tube([(i * 0.031, -0.018, 0), (i * 0.031, 0, 0.09)], 0.009, green, 7)
    save("Rake", s)
    s = Shape()
    s.ball((0, 0, 0.02135), (0.02135, 0.02135, 0.02135 / cos(pi / 30)), white, 24, 15)
    save("Ball", s)
    s = Shape()
    s.lathe(
        [(0, 0.115), (0.055, 0.122), (0.084, 0.092), (0.31, 0.09), (0.315, 0.144), (0.41, 0.049)],
        dark,
        8,
    )
    s.tube([(0, 0, 0.081), (0, 0, 0.31)], 0.099, "ffae38*", 8)
    for a in angles(4):
        s.tube([(0.1 * cos(a), 0.1 * sin(a), z) for z in (0.07, 0.32)], 0.014, dark)
    s.tube([(0.061 * cos(a), 0, 0.45 + 0.061 * sin(a)) for a in angles(16)], 0.012, gold, 7, True)
    save("Lantern", s)
    s = Shape()
    pts = [(0, 0, 0.05 * i) for i in range(13)] + [
        (0.125 * (1 - cos(i * pi / 12)), 0, 0.6 + 0.125 * sin(i * pi / 12)) for i in range(1, 13)
    ]
    for i in range(len(pts) - 1):
        s.tube(pts[i : i + 2], 0.039, [red, white][i % 2])
    s.ball(pts[-1], 0.039, white)
    save("CandyCane", s)
    return result
