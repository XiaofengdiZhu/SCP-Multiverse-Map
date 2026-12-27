"""Alagadda smoke test. Wait for assets without running a continuous WebGL loop."""

from pathlib import Path
import os
from playwright.sync_api import sync_playwright

Path("temp").mkdir(exist_ok=True)
os.environ["TEMP"] = os.environ["TMP"] = str(Path("temp").resolve())

probe = """
const city=core.find(n=>n.id===court.id)
let sampleTime=1e8
function probeHit(){return focusProbe.sample(cam,state.region,sampleTime+=500)}
window.regionProbe=(render=false,dt=Infinity)=>{
 view.update(cam,state.H,state.quality)
 const hit=probeHit()
 const frame=updateRegion(state.clock,view,hit,dt)
 const {amount,root}=frame
 const inside=amount>=.5
 if(root?.userData.lod===undefined || !state.selected?.region)return false
 if(render){
   state.rendering=true
   state.region=inside?court.id:null
   if(amount<1){grow(0,view);animate(0,view,state.selected.id)}
   frame.render(renderer,cam)
   draw()
   state.rendering=false
 }
 const point=pos(state.selected).project(cam)
 return {hit,cityDistance:view.distance(city),tier:root.userData.lod, inside,amount,distance:view.distance(state.selected), flock:!!root.getObjectByName("Court flock"),
   id:state.selected.id, y:(1-point.y)*state.H/2, top:state.infoRect?.y,
   objects:state.zones.map(b=>b.key).filter(key=>key.startsWith('object:'))}
}
window.frameShot=(id,list=false)=>{
  state.list=list
  focus(nodes.find(n=>n.id===id),false)
  updateCamera(performance.now(),0)
}
window.pullBack=(distance,dt)=>{
  cam.position.copy(pos(city))
  cam.position.z+=distance
  cam.clearViewOffset()
  cam.lookAt(pos(state.selected))
  const shot=regionProbe(dt!==undefined,dt)
  return dt===undefined?shot.inside:shot.amount
}
window.shiftView=(fraction,dt)=>{
  const distance=cam.position.distanceTo(controls.target)
  const offset=new V(1,0,0).applyQuaternion(cam.quaternion)
    .multiplyScalar(fraction*distance*2/cam.projectionMatrix.elements[0])
  cam.position.add(offset)
  controls.target.add(offset)
  return regionProbe(false,dt)
}
window.freeFlight=()=>{frameShot(null);mode(true)}
window.proximity=(distance)=>{
  const anchor=city
  cam.position.copy(pos(anchor))
  cam.position.z+=distance
  cam.lookAt(cam.position.clone().add(new V(1,0,0)))
  view.update(cam,state.H,state.quality)
  return updateRegion(0,view,probeHit(),Infinity).amount===1
}
window.aimWithoutSelection=(id)=>{
  const p=pos(nodes.find(n=>n.id===id))
  cam.clearViewOffset()
  cam.position.copy(pos(city))
  cam.position.z+=5.5
  cam.lookAt(p)
  view.update(cam,state.H,state.quality)
  const hit=probeHit()
  return !state.selected && hit===court.id && updateRegion(0,view,hit,Infinity).amount===1
}
window.worldProxy=()=>scene.getObjectByName('Alagadda').visible
"""
with sync_playwright() as pw:
    browser = pw.chromium.launch()
    page = browser.new_page(viewport={"width": 1100, "height": 740})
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
    page.goto("http://127.0.0.1:8712/?render=0#alagadda")
    page.wait_for_function("window.regionProbe && regionProbe().tier===2", timeout=8000)
    ids = ["alagadda", "map-301-2195", "map-355-2244", "map-387-2375"]
    for name in ids:
        page.evaluate("id=>frameShot(id)", name)
        assert page.evaluate("pullBack(5.99)")
        shot = page.evaluate("regionProbe(true)")
        assert shot.get("hit") == "alagadda", shot
        assert shot["id"] == name and shot["tier"] == 2
        assert shot["inside"]
        assert shot["flock"]
        away, back = page.evaluate("[shiftView(.48),shiftView(-.48)]")
        assert not away["inside"] and back["inside"]
        assert page.evaluate("proximity(3.99) && !proximity(4.01) && proximity(3.99)")
        assert page.evaluate("pullBack(5.99) && !pullBack(6.01) && pullBack(5.99)")
        assert all(key[7:] in ids for key in shot["objects"])
        if name == "alagadda":
            assert all("object:" + n in shot["objects"] for n in ids[1:])
            page.evaluate("frameShot('alagadda')")
            assert page.evaluate("pullBack(5.1)")
            page.mouse.move(600, 300)
            page.mouse.down(button="right")
            page.mouse.move(295, 300, steps=6)
            page.mouse.up(button="right")
            panned = page.evaluate("regionProbe()")
            assert panned["distance"] < 6 and not panned["inside"]
            page.evaluate("frameShot('alagadda')")
            assert page.evaluate("!pullBack(6)")
            a, b, c = page.evaluate(
                "[pullBack(5.9,.18),pullBack(5.9,.15),pullBack(6.1,.07)]"
            )
            assert 0 < a < c < b < 1
            assert not page.evaluate("pullBack(6.1)")
    assert not page.evaluate("worldProxy()")
    for width, height in [(320, 568), (730, 360), (390, 844), (1024, 1366)]:
        page.set_viewport_size({"width": width, "height": height})
        page.wait_for_timeout(160)
        assert page.evaluate("!!regionProbe()")
        for name in ids:
            page.evaluate("(args)=>frameShot(...args)", [name, width >= 990])
            shot = page.evaluate("regionProbe(true)")
            threshold = 6 if shot["hit"] == "alagadda" else 4
            assert shot["inside"] == (shot["cityDistance"] < threshold)
            assert shot["y"] > 60 and (
                width > height or width >= 990 or shot["y"] < shot["top"]
            )
        print(width, height, "camera OK")
    page.evaluate("freeFlight()")
    assert page.evaluate("!proximity(4.01) && proximity(3.99) && !proximity(4.01)")
    for name in ids:
        assert page.evaluate("id=>aimWithoutSelection(id)", name), name
    page.evaluate("frameShot('king')")
    outside = page.evaluate("regionProbe()")
    assert outside["id"] == "king" and outside["amount"] == 0
    page.route("**/alagadda*.glb", lambda r: r.abort())
    page.goto("http://127.0.0.1:8712/?render=0&fallback#alagadda")
    page.wait_for_function("window.regionProbe!==undefined")
    for _ in range(8):
        assert not page.evaluate("regionProbe()") and page.evaluate("worldProxy()")
        page.wait_for_timeout(60)
    assert not errors, errors
    print("Immersion, navigation, fallback OK")
    browser.close()
