import bpy, json, struct, sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from beaver import clips, OUT

expected = {
    "clubs": "Driver Wood Iron Wedge Putter",
    "props": """Pine_A Pine_B Pine_C XmasTree Gift_Red Gift_Green Gift_Gold Flag Cup
        TeeMarker_White TeeMarker_Yellow TeeMarker_Red DistanceMarker_100 DistanceMarker_150
        DistanceMarker_200 DistanceMarker_300 Bench Rake Ball Lantern CandyCane""",
    "beaver": "Bebriukas BebriukasMesh",
    "tee_sign": "TeeSign SignFace",
}
for name, names in expected.items():
    path = OUT / (name + ".glb")
    raw = path.read_bytes()
    gltf = json.loads(raw[20 : 20 + struct.unpack_from("<I", raw, 12)[0]])
    counts = {
        m["name"]: sum(gltf["accessors"][p["indices"]]["count"] // 3 for p in m["primitives"])
        for m in gltf["meshes"]
    }
    print(name, len(raw), "bytes", sum(counts.values()), "tris", counts, flush=True)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.render.fps = 30
    bpy.ops.import_scene.gltf(filepath=str(path))
    print("Nodes:", list(bpy.context.scene.objects.keys()), flush=True)
    assert set(names.split()) <= set(bpy.context.scene.objects.keys())
    if name == "beaver":
        bones = bpy.data.armatures[0].bones
        print("Bones:", list(bones.keys()))
        print("Actions:", list(bpy.data.actions.keys()))
        print("GLB clips:", [a["name"] for a in gltf["animations"]], flush=True)
        assert bones["club_socket"].parent.name == "hand.R"
        assert set(clips) == {a["name"] for a in gltf["animations"]}
        for action in bpy.data.actions:
            clip = action.name.split("_")[0]
            print(clip, "frames", tuple(action.frame_range), flush=True)
            assert abs(action.frame_range[1] - action.frame_range[0] - clips[clip]) < 0.001
        assert len(bpy.data.actions) == len(clips)
    if name == "tee_sign":
        face = bpy.data.objects["SignFace"]
        assert face.parent.name == "TeeSign" and face.active_material.name == "SignFace"
        assert sum(counts.values()) < 4000
        assert {tuple(d.uv) for d in face.data.uv_layers.active.data} == {(0, 0), (0, 1), (1, 0), (1, 1)}
        continue
    assert max(counts.values()) < (15000 if name == "beaver" else 2000)
print("Verified all exports")
