"""Run after node tools/release.mjs --bench. One explicit world draw per navigation."""

import gzip
import json
import os
import sys
import threading
from functools import lru_cache
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright

folder = Path("temp/benchmark").resolve()
os.environ["TMP"] = os.environ["TEMP"] = str(folder)


@lru_cache(maxsize=128)
def payload(path):
    data = path.read_bytes()
    if path == Path("atlas.js").resolve():
        data += b"\n" + Path("tests/startup-probe.js").read_bytes()
    return data if path.suffix == ".glb" else gzip.compress(data, compresslevel=6)


class Host(SimpleHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def log_message(self, *args):
        pass

    def do_GET(self):
        p = urlsplit(self.path).path.strip("/")
        root, _, name = p.partition("/")
        if root not in ["split", "regions", "overview", "source"]:
            return self.send_error(404)
        base = Path.cwd() if root == "source" else folder / root
        path = (base / (name or "index.html")).resolve()
        if (
            not path.is_relative_to(base)
            or path.suffix not in [".js", ".html", ".glb"]
            or not path.is_file()
        ):
            return self.send_error(404)
        data = payload(path)
        self.send_response(200)
        self.send_header("Content-Type", self.guess_type(str(path)))
        self.send_header("Content-Length", str(len(data)))
        if path.suffix != ".glb":
            self.send_header("Content-Encoding", "gzip")
        self.send_header("Cache-Control", "public, max-age=3600")
        self.end_headers()
        self.wfile.write(data)


def run(mode, mobile, deep, fail=False):
    lang = "zh-CN" if mobile else "en"
    ctx = browser.new_context(
        viewport={"width": 390, "height": 844}
        if mobile
        else {"width": 1100, "height": 740},
        locale=lang,
        is_mobile=mobile,
        has_touch=mobile,
    )
    page = ctx.new_page()
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    if fail:
        page.route("**/core.glb", lambda r: r.abort())
    session = ctx.new_cdp_session(page)
    session.send("Network.enable")
    session.send(
        "Network.emulateNetworkConditions",
        dict(
            offline=False,
            latency=65,
            downloadThroughput=1250000,
            uploadThroughput=625000,
        ),
    )
    url = f"http://127.0.0.1:{server.server_port}/{mode}/?render=0" + (
        "#map-301-2195" if deep else ""
    )
    for warm in [False] if fail else [False, True]:
        page.goto(url)
        page.wait_for_function("window.result!==undefined", timeout=15000)
        result = page.evaluate("window.result")
        print(mode, mobile, deep, warm, result, flush=True)
        assert not errors, errors
        assert result["lang"] == lang and result["triangles"] > 0
        assert (result["transfer"] == 0) == warm
        geometry = result["triangles"], result["calls"]
        assert geometry == reference.setdefault((mobile, deep), geometry)
        if deep:
            assert result["detail"] == "map-301-2195" and result["models"] == [
                "alagadda.glb"
            ]
        else:
            expected = {
                "split": ["alagadda-far", "scarlet-king-far"],
                "regions": ["core"],
                "overview": ["overview"],
            }
            if fail:
                expected["regions"] += expected["split"]
            assert sorted(result["models"]) == sorted(
                n + ".glb" for n in expected.get(mode, expected["split"])
            )
        rows.append(
            dict(mode=mode, mobile=mobile, deep=deep, warm=warm, fail=fail, **result)
        )
        if warm and mode == "regions" and not (mobile or deep):
            session.send(
                "Network.emulateNetworkConditions",
                dict(
                    offline=False, latency=0, downloadThroughput=-1, uploadThroughput=-1
                ),
            )
            for i in range(2):
                stats = page.evaluate("cycleAssets()")
                session.send("HeapProfiler.collectGarbage")
                print(
                    "cache", i, stats, session.send("Runtime.getHeapUsage"), flush=True
                )
                assert stats["files"] == 11 and stats["models"] == 12
        page.goto("about:blank")
    ctx.close()


rows = []
reference = {}
with ThreadingHTTPServer(("127.0.0.1", 0), Host) as server, sync_playwright() as pw:
    threading.Thread(target=server.serve_forever, daemon=True).start()
    browser = pw.chromium.launch()
    for mode in sys.argv[1:] or ["regions", "overview", "split", "source"]:
        for mobile in [False, True]:
            for deep in [False, True]:
                run(mode, mobile, deep)
    run("regions", False, False, True)
    browser.close()
    server.shutdown()
(folder / "results.json").write_text(json.dumps(rows, indent=2), encoding="utf8")
