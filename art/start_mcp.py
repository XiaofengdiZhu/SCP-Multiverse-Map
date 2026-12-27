"""Start the installed MCP for Blender add-on in an isolated authoring session."""

import bpy
import blender_mcp

assert blender_mcp.ADDON_VERSION == (2, 11)
assert not bpy.app.background
bpy.context.preferences.filepaths.save_version = 0
bpy.context.preferences.filepaths.use_auto_save_temporary_files = False
server = blender_mcp.BlenderMCPServer(host="127.0.0.1", port=19876)
bpy.types.blendermcp_server = server
server.start()
assert server.is_serving()
bpy.app.driver_namespace["atlas_mcp"] = server
