"""Smoke-test the actual dist/ files at a subpath without continuous 3D."""

import os
from pathlib import Path
from playwright.sync_api import sync_playwright

os.environ["TMP"] = os.environ["TEMP"] = str(Path("temp").resolve())

with sync_playwright() as pw:
    browser = pw.chromium.launch()
    page = browser.new_page(viewport={"width": 1100, "height": 740})
    errors = []
    requests = []
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    page.on(
        "request",
        lambda r: requests.append(r.url.split("/")[-1])
        if r.url.endswith(".glb")
        else None,
    )
    page.on(
        "console",
        lambda m: errors.append(m.text)
        if m.type == "error" and "Shader" in m.text
        else None,
    )
    page.add_init_script("""
      let callbacks=[]
      window.requestAnimationFrame=f=>callbacks.push(f)
      let time=0
      window.stepFrame=()=>{
        time=Math.max(performance.now(),time+100)
        callbacks.splice(0).forEach(f=>f(time))
      }
    """)
    for entry, model in [
        ("", "core"),
        ("king", "scarlet-king"),
        ("map-301-2195", "alagadda"),
        ("scp-5005", "lamplight"),
        ("map-1497-1259", "worm"),
    ]:
        requests.clear()
        page.goto("http://127.0.0.1:8712/dist/?render=0#" + entry)
        page.evaluate("stepFrame()")
        assert not requests and not errors, (requests, errors)
        page.mouse.click(1053, 43)
        page.evaluate("stepFrame()")
        if not entry:
            page.evaluate(
                "() => {window.links=[];window.open=url=>links.push(new URL(url,location.href).href)}"
            )
            for key in [
                "Shift+Tab",
                "Enter",
                "Tab",
                "Enter",
                "Tab",
                "Enter",
                "Tab",
                "Enter",
                "Escape",
            ]:
                page.keyboard.press(key)
                page.evaluate("stepFrame()")
            github, original, credits = page.evaluate("links")
            assert github == "https://github.com/XiaofengdiZhu/SCP-Multiverse-Map"
            assert "/r/SCP/comments/xnjuqq/" in original
            assert credits.endswith("/dist/CREDITS.txt")
            assert page.request.get(credits).body() == Path("CREDITS.txt").read_bytes()
            assert Path("dist/LICENSE.txt").read_bytes() == Path("LICENSE").read_bytes()
        page.mouse.click(966, 105)
        assert "render=0" not in page.evaluate("location.href")
        page.keyboard.press("Escape")
        page.evaluate("stepFrame()")
        page.wait_for_function(
            "name=>performance.getEntriesByType('measure').some(m=>m.name==='atlas:decode:'+name)",
            arg=model,
            polling=50,
            timeout=10000,
        )
        page.evaluate("stepFrame()")
        print(entry, requests, flush=True)
        assert not errors and requests[0] == model + ".glb", (requests, errors)
        assert not entry or "core.glb" not in requests
    browser.close()
