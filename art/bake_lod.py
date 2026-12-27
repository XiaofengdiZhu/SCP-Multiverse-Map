"""Run in a fresh background Blender process only. Never save the source scene."""

from pathlib import Path

import bpy
import sys

root = Path(__file__).resolve().parents[1]
if not bpy.app.background:
    raise RuntimeError(
        "Use blender --background --factory-startup --python art/bake_lod.py"
    )

sys.dont_write_bytecode = True
sys.path.insert(0, str(root / "art"))
from scarlet_domain import build
from atelier import shade

for level, (tier, ratio) in enumerate([("far", 0.055), ("mid", 0.23), ("near", 1)]):
    bpy.ops.wm.open_mainfile(
        filepath=str(root / "art/khahrakh.blend"), load_ui=level == 2
    )
    bpy.context.scene.frame_set(1)
    bpy.ops.object.select_all(action="DESELECT")
    for obj in bpy.context.scene.objects:
        if obj.type == "EMPTY" and level:
            obj.select_set(True)
        if obj.type != "MESH":
            continue
        obj.select_set(True)
        if level == 2:
            continue
        mod = obj.modifiers.new("Reduce", "DECIMATE")
        # Thin blades, teeth and the tips of the crown define the silhouette.
        mod.ratio = max(
            ratio, min(1, (120 if tier == "far" else 350) / len(obj.data.polygons))
        )
        mod.use_collapse_triangulate = True
        bpy.context.view_layer.objects.active = obj
    if tier == "far":
        bpy.ops.object.convert(target="MESH")
        bpy.ops.object.parent_clear(type="CLEAR_KEEP_TRANSFORM")
        bpy.ops.object.join()
        bpy.context.object.data.validate()
        bpy.context.object.data.update()
    build(level)
    if level == 2:
        shade(bpy.context.scene, include=lambda obj: obj.get("court"), radius=0.19)
        bpy.ops.object.select_all(action="DESELECT")
        bpy.ops.wm.save_as_mainfile(
            filepath=str(root / "art/scarlet_domain.blend"), compress=True
        )
    for obj in bpy.context.scene.objects:
        obj.select_set(
            obj.type == "MESH"
            or (obj.type == "EMPTY" and (bool(level) or obj.get("court", False)))
        )
    suffix = ("-far", "-mid", "")[level]
    bpy.ops.export_scene.gltf(
        use_selection=True,
        filepath=str(root / f"assets/scarlet-king{suffix}.glb"),
        export_apply=True,
        export_vertex_color="ACTIVE",
        export_animations=bool(level),
        export_animation_mode="SCENE",
        export_frame_step=4 if level == 2 else 8,
    )
