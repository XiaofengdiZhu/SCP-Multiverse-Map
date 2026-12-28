"""Background Blender build. Run from the repository root."""

from pathlib import Path
import sys
from math import sin, cos, tau
import bpy

root = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(root / "art"))
sys.dont_write_bytecode = True
from atelier import Workshop, shade  # noqa: E402
from lamplight import lamplight  # noqa: E402
from worm import worm  # noqa: E402

for name, build in [("worm", worm), ("lamplight", lamplight)]:
    for tier, suffix in enumerate(("-far", "-mid", "")):
        bpy.ops.wm.read_factory_settings(use_empty=True)
        bpy.context.preferences.filepaths.save_version = 0
        scene = bpy.context.scene
        scene.frame_end = 121
        w = Workshop(tier)
        rigs = w.finish(build(w))
        if tier:
            shade(scene, radius=0.065)
            for i, (label, obj) in enumerate(rigs.items()):
                if label not in ("Anglerfish", "Worm", "Lamplight"):
                    for f in range(1, 122, 10):
                        phase = tau * (f - 1) / 120
                        if label == "Esca":
                            obj.scale = (1 + 0.1 * sin(phase * 2),) * 3
                            obj.keyframe_insert(data_path="scale", frame=f)
                        else:
                            obj.rotation_euler = (
                                0.15 * sin(phase + i),
                                0.13 * cos(phase + i),
                                0.22 * sin(phase - i),
                            )
                            obj.keyframe_insert(data_path="rotation_euler", frame=f)
        scene.frame_set(1)
        if tier == 2:
            bpy.ops.wm.save_as_mainfile(
                filepath=str(root / f"art/{name}.blend"), compress=True
            )
        bpy.ops.export_scene.gltf(
            filepath=str(root / f"assets/{name}{suffix}.glb"),
            export_vertex_color="ACTIVE",
            export_animations=bool(tier),
            export_animation_mode="SCENE",
            export_frame_step=4,
        )
