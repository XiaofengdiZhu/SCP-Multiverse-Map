"""Inspect the composed domain with the continuous 3D loop paused."""

import os
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

os.environ["TEMP"] = os.environ["TMP"] = str(Path("temp").resolve())
probe = """
const kingRoot=scene.getObjectByName("Scarlet King")
window.frameDomain=(id,render=false,angle=0)=>{
  state.list=false
  const n=nodes.find(o=>o.id===id)
  focus(n,false)
  updateCamera(performance.now(),0)
  if(angle) {
    cam.position.sub(controls.target).applyAxisAngle(new V(0,1,0),angle).add(controls.target)
    cam.lookAt(controls.target)
  }
  view.update(cam,state.H,state.quality)
  animate(1,view,id)
  if(render) {
    state.rendering=true
    grow(1,view)
    pulse(1)
    renderer.render(scene,cam)
    draw()
    state.rendering=false
  }
  const p=pos(n).project(cam)
  const obj=kingRoot.getObjectByName(n.shot?.node)
  return {tier:kingRoot.userData.lod,proxy:scene.getObjectByName("Scarlet King proxy").visible,
    y:(1-p.y)*state.H/2,x:(1+p.x)*state.W/2,top:state.infoRect?.y,
    error:obj?.getWorldPosition(new V()).distanceTo(pos(n)),
    objects:state.zones.map(b=>b.key).filter(k=>k.startsWith('object:'))}
}
"""
ids = ["king", "scp-2317", "scp-6462", "map-680-3261", "map-759-3362", "map-778-3345"]
with sync_playwright() as pw:
    browser = pw.chromium.launch()
    page = browser.new_page(viewport={"width": 1120, "height": 760})
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on(
        "console",
        lambda m: errors.append(m.text)
        if m.type == "error" and "Shader" in m.text
        else None,
    )
    page.add_init_script("localStorage['scp-atlas:v1:motion']='off'")
    page.route(
        "**/atlas.js",
        lambda r: r.fulfill(
            content_type="application/javascript",
            body=Path("atlas.js").read_text(encoding="utf8") + probe,
        ),
    )
    for fallback in (True, False):
        if fallback:
            page.route("**/scarlet-king*.glb", lambda r: r.abort())
        else:
            page.unroute("**/scarlet-king*.glb")
        page.goto(f"http://127.0.0.1:8712/?render=0&fallback={fallback}#king")
        page.wait_for_function("!!window.frameDomain", timeout=7000)
        if not fallback:
            page.wait_for_function("frameDomain('king').tier===2", timeout=9000)
        for name in ids:
            shot = page.evaluate("id=>frameDomain(id,true)", name)
            assert shot["proxy"] == fallback, shot
            if not fallback and name != "king":
                assert shot["error"] < 0.05, shot
            if "--capture" in sys.argv:
                page.screenshot(
                    path=f"temp/p3-{'proxy-' if fallback else ''}{name}.png"
                )
            if name == "king":
                assert all("object:" + key in shot["objects"] for key in ids[1:]), shot
                print("Domain anchors OK", "fallback" if fallback else "near")
        if "--draft" in sys.argv:
            break
    if "--draft" not in sys.argv:
        for angle in [1.1, -1.1]:
            page.evaluate("a=>frameDomain('king',true,a)", angle)
            if "--capture" in sys.argv:
                page.screenshot(path=f"temp/p3-angle{angle}.png")
        for width, height in [(390, 844), (740, 360)]:
            page.set_viewport_size({"width": width, "height": height})
            page.wait_for_timeout(150)
            for name in ids[1:]:
                shot = page.evaluate("id=>frameDomain(id,true)", name)
                assert 0 < shot["x"] < width and 55 < shot["y"] < height, shot
                if width < height:
                    assert shot["y"] < shot["top"], shot
    assert not errors, errors
    browser.close()
