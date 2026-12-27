"""Local development client for MCP for Blender 2.11's add-on socket."""

import json
import socket
import sys
from pathlib import Path


def call(method, **params):
    with socket.create_connection(("127.0.0.1", 19876), timeout=90) as sock:
        sock.sendall(json.dumps(dict(type=method, params=params)).encode())
        data = bytearray()
        while part := sock.recv(65536):
            data.extend(part)
            try:
                reply = json.loads(data)
            except (ValueError, UnicodeError):
                continue
            if reply["status"] != "success":
                raise RuntimeError(reply)
            return reply["result"]
    raise ConnectionError("Blender disconnected")


if __name__ == "__main__":
    info = call("get_addon_info")
    print(
        info["name"],
        info["addon_version"],
        info["protocol_version"],
        info["blender_version"],
    )
    assert info["addon_version"] == [2, 11] and info["protocol_version"] == 23
    if len(sys.argv) > 1:
        source = Path(sys.argv[1]).read_text(encoding="utf8")
        print(call("execute_code", code=source)["result"])
