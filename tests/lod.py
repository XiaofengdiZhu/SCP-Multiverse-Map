"""Render isolated frames with the application render loop suspended."""

import os
from pathlib import Path

Path("temp").mkdir(exist_ok=True)
os.environ["TMP"] = os.environ["TEMP"] = str(Path("temp").resolve())
from playwright.sync_api import sync_playwright

probe = """
const king=scene.getObjectByName('Scarlet King')
const probeCamera=cam.clone()
window.probe=(z,render=false,force=false,selected=null)=>{
 const c=probeCamera
 c.clearViewOffset()
 c.position.set(0,z>=34?0:-7,z)
 c.lookAt(0,c.position.y,z<0?-30:0)
 view.update(c,state.H,1)
 const sample=force?{...view,pixels:()=>Infinity}:view
 grow(1,sample)
 animate(1,sample,selected)
 if(!king.visible)return -1
 if(!render)return king.userData.lod
 renderer.render(scene,c)
 return [king.userData.lod,renderer.info.render.triangles,renderer.info.render.calls]
}
"""

with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page(viewport={"width": 960, "height": 680})
    errors, downloads = [], []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on(
        "console",
        lambda m: errors.append(m.text)
        if m.type == "error" and "Shader" in m.text
        else None,
    )
    page.on(
        "request",
        lambda r: downloads.append(r.url.split("/")[-1])
        if r.url.endswith(".glb")
        else None,
    )
    page.route(
        "**/atlas.js",
        lambda r: r.fulfill(
            content_type="application/javascript",
            body=Path("atlas.js").read_text(encoding="utf8") + probe,
        ),
    )
    page.goto("http://127.0.0.1:8712/?render=0")
    page.wait_for_function("window.probe !== undefined")
    assert page.evaluate("probe(-15)") == -1 and not downloads
    for z, tier in [(37, 0), (19, 1), (12, 2), (37, 0)]:
        page.wait_for_function(f"probe({z})==={tier}", timeout=6000)
        result = page.evaluate(f"probe({z},true)")
        print(z, result)
        assert result[0] == tier
        if not tier:
            assert len(downloads) in (1, 3)
    assert downloads == [
        "scarlet-king-far.glb",
        "scarlet-king-mid.glb",
        "scarlet-king.glb",
    ]
    full = page.evaluate("probe(37,true,true)")
    print("Full detail at identical viewpoint", full)
    assert full[0] == 2 and result[1] < full[1] / 3
    assert page.evaluate("probe(25,false,false,'king')") == 2
    assert page.evaluate("probe(-15)") == -1
    page.route("**/scarlet-king.glb", lambda r: r.abort())
    page.reload()
    page.wait_for_function("window.probe && probe(37)===0", timeout=6000)
    page.wait_for_function("window.probe && probe(12)===1", timeout=6000)
    assert not errors, errors
    browser.close()
