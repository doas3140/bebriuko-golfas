import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from equipment import *
from beaver import *
from tee_sign import tee_sign

bpy.ops.wm.read_factory_settings(use_empty=True)
rig = skeleton()
body = character(rig)
animate(rig)
export("beaver", [rig, body], True)
kit = clubs()
export("clubs", list(kit.values()))
course = props()
export("props", list(course.values()))
export("tee_sign", tee_sign())
