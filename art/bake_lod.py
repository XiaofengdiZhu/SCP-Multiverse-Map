"""Run in a fresh background Blender process only. Never save the source scene."""

from pathlib import Path

import bpy

root = Path(__file__).resolve().parents[1]
if not bpy.app.background:
    raise RuntimeError(
        "Use blender --background --factory-startup --python art/bake_lod.py"
    )

for tier, ratio in [("far", 0.055), ("mid", 0.23)]:
    bpy.ops.wm.open_mainfile(filepath=str(root / "art/khahrakh.blend"), load_ui=False)
    bpy.context.scene.frame_set(1)
    bpy.ops.object.select_all(action="DESELECT")
    for obj in bpy.context.scene.objects:
        if obj.type == "EMPTY" and tier == "mid":
            obj.select_set(True)
        if obj.type != "MESH":
            continue
        obj.select_set(True)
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
    bpy.ops.export_scene.gltf(
        use_selection=True,
        filepath=str(root / f"assets/scarlet-king-{tier}.glb"),
        export_apply=True,
        export_animations=tier == "mid",
        export_animation_mode="SCENE",
        export_frame_step=8,
    )
