"""Atlas integration, paused WebGL. Optional IDs capture one frame per shot."""

import os
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

folder = Path("temp/batch")
folder.mkdir(parents=True, exist_ok=True)
os.environ["TMP"] = os.environ["TEMP"] = str(folder.resolve())
probe = """
import {areas as areaConfig} from './src/areas.js'
window.areaHome=(lang,density,id)=>{
  if(i18n.locale!==lang)i18n.cycle()
  state.density=density
  show('home',false)
  if(id){
    controls.target.copy(nodes.find(n=>n.id===id))
    cam.position.copy(controls.target)
    cam.position.z+=13
    cam.lookAt(controls.target)
    cam.updateMatrixWorld()
  }
  draw()
  return nodes.filter(n=>areaConfig[n.id]).map(n=>{
    const zones=state.zones.filter(z=>z.key==='object:'+n.id)
    const z=zones.at(-1)
    return [n.id,zones.length,z&&[z.x+z.w/2,z.y+z.h/2]]
  })
}
window.stackTargets=()=>{
  show('map-161-207',false)
  draw()
  return ['map-114-98','map-150-106','map-220-242'].map(id=>{
    const z=state.zones.filter(z=>z.key==='object:'+id).at(-1)
    return [id,z&&[z.x+z.w/2,z.y+z.h/2]]
  })
}
window.areaFocused=id=>{
  updateCamera(performance.now()+1000,0)
  cam.updateMatrixWorld()
  draw()
  return state.selected?.id===id && !!state.infoRect && cam.position.distanceTo(controls.target)>(state.selected.shot?.overview?3:0)
}
window.branchLabels=()=>{
 const {density,rendering}=state
 function shot(z,level){
   state.rendering=true
   state.density=level
   cam.position.set(0,9,z)
   cam.lookAt(0,9,0)
   cam.updateMatrixWorld()
   draw()
   return state.zones.filter(zone=>zone.key==='object:mainline').map(zone=>zone.w)
 }
 const results=[shot(16,2),shot(-16,2),shot(-16,0),shot(16,0)]
 state.rendering=rendering
 state.density=density
 return results
}
window.guardAndPick=()=>{
      const id='map-414-2455'
      show(id,false)
      const guard=()=>framingOutside(cityAnchor,court.focusedDistance)
      if(!guard())return false
      controls.target.x+=.3
      if(guard())return false
      const ids=['map-1342-857','map-750-2525','map-1145-2690','scp-6747-a1',
                 'map-423-2931','map-317-2642','scp-3890','scp-3004','map-1138-2579']
      return ids.every(key=>{
        show(key,false)
        state.detailHidden=true
        state.density=0
        state.rendering=true
        draw()
        state.rendering=false
        return state.zones.some(z=>z.key==='object:'+key)
      })
    }
window.inventory=()=>nodes.map(n=>[n.id,n.region,n.art,n.x,n.y,n.z,n.scale])
window.horizonPoint=([x,y,density])=>{
  show('map-162-1264',false)
  state.density=density
  state.rendering=true
  draw()
  state.rendering=false
  const p=scene.getObjectByName('Horizon').localToWorld(new V(x,y,0)).project(cam)
  return [(1+p.x)*state.W/2,(1-p.y)*state.H/2]
}
window.blocked=()=>{
 const city=nodes.find(n=>n.id==='alagadda')
 const probe=createFocusProbe([{config:court,origin:courtOrigin}])
 return nodes.filter((n,i)=>{
   if(!n.shot||n.region===court.id)return false
   show(n.id,false)
   const hit=probe.sample(cam,null,1000*i)
   return view.distance(city)<(hit?6:4) && !framingOutside(city,court.focusedDistance)
 }).map(n=>n.id)
}
window.show=(id,render=true,angle=0)=>{
 const n=nodes.find(n=>n.id===id)
 focus(n,false)
 updateCamera(performance.now()+1000,0)
 if(angle){
   cam.position.sub(controls.target).applyAxisAngle(new V(0,1,0),angle).add(controls.target)
   cam.lookAt(controls.target)
 }
 view.update(cam,state.H,state.quality)
 if(render){
  grow(1,view)
  pulse(1,view)
  animate(1,view,id)
  state.rendering=true
  renderer.render(scene,cam)
  draw()
  state.rendering=false
 }
 const p=n?pos(n).project(cam):new V()
 return [p.x,p.y,p.z,renderer.info.render.calls,renderer.info.render.triangles]
}
"""
with sync_playwright() as pw:
    browser = pw.chromium.launch()
    page = browser.new_page(viewport={"width": 1060, "height": 720}, has_touch=True)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.add_init_script("localStorage['scp-atlas:v1:motion']='off'")
    page.route(
        "**/atlas.js",
        lambda r: r.fulfill(
            content_type="application/javascript",
            body=Path("atlas.js").read_text(encoding="utf8") + probe,
        ),
    )
    page.goto("http://127.0.0.1:8712/?render=0")
    assert not errors, errors
    visible, behind, hidden_pick, visible_pick = page.evaluate("branchLabels()")
    assert visible_pick and len(visible) > len(visible_pick)
    assert not behind and not hidden_pick
    items = page.evaluate("inventory()")
    print(
        "Objects",
        len(items),
        "Tableaux",
        sum(i[2] == "tableau" for i in items),
        "Spheres",
        sum(i[2] == "sphere" for i in items),
    )
    assert {i[0] for i in items if not i[1]} == {"tree", "scp-239", "scp-999"}
    for key in sys.argv[1:] or [
        "home",
        "scp-3812",
        "scp-3008",
        "map-1342-857",
        "serpent",
        "voru",
    ]:
        if key == "phone":
            page.set_viewport_size({"width": 390, "height": 844})
            page.wait_for_timeout(150)
            continue
        entry, _, angle = key.partition("@")
        result = page.evaluate("([id,a])=>show(id,true,a)", [entry, float(angle or 0)])
        assert not errors, errors
        print(key, result[3:], flush=True)
        if sys.argv[1:]:
            page.screenshot(path=str(folder / (key + ".jpg")), quality=93)
    for w, h in [(1100, 760), (390, 844), (740, 360)]:
        page.set_viewport_size({"width": w, "height": h})
        page.wait_for_timeout(150)
        failures = page.evaluate(
            """inventory().filter(([id,region])=>region && show(id,false).slice(0,3).some(v=>!Number.isFinite(v)||Math.abs(v)>=1))"""
        )
        assert not failures, failures
        assert not page.evaluate("blocked()")
    page.set_viewport_size({"width": 1100, "height": 760})
    page.wait_for_timeout(150)
    assert page.evaluate("guardAndPick()")
    for w, h, lang in [(1100, 760, "zh-CN"), (390, 844, "en"), (740, 360, "zh-CN")]:
        page.set_viewport_size({"width": w, "height": h})
        page.wait_for_timeout(120)

        def labels(density, target=None):
            rows = page.evaluate("args=>areaHome(...args)", [lang, density, target])
            return {key: (count, xy) for key, count, xy in rows}

        # Ignore the physical object hit zones that remain when names are off.
        off = labels(0)
        assert len(off) >= 24 and "map-655-1946" not in off
        visible = {key for key, (count, _) in labels(1).items() if count > off[key][0]}
        assert {"map-317-2642", "map-286-2675", "map-1012-1049", "map-1556-2678"} <= visible
        if w >= 1000:
            assert {"map-114-98", "map-150-106", "map-161-207", "map-184-274", "map-165-300"} <= visible
            assert {"alagadda", "corbenic", "mainline", "voru", "map-640-657"} <= visible
        for key in off:
            if key not in visible and w < 1000:
                continue
            target = None if key in visible else key
            baseline = labels(0, target)[key][0] if target else off[key][0]
            count, xy = labels(1, target)[key]
            assert count > baseline, (w, key, count)
            if w >= 1000:
                page.mouse.click(*xy)
            else:
                page.touchscreen.tap(*xy)
            assert page.evaluate("areaFocused", key), (w, key)
        if h >= 700:
            for point in [(-0.036, 0.42, 1), (0, 0, 0), (0.09, -0.52, 1)]:
                xy = page.evaluate("horizonPoint", point)
                if w >= 1000:
                    page.mouse.click(*xy)
                else:
                    page.touchscreen.tap(*xy)
                assert page.evaluate("areaFocused", "map-287-1272"), (w, point, xy)
            for key, xy in page.evaluate("stackTargets()"):
                page.evaluate("stackTargets()")
                assert xy, (w, key)
                if w >= 1000:
                    page.mouse.click(*xy)
                else:
                    page.touchscreen.tap(*xy)
                assert page.evaluate("areaFocused", key), (w, key)
        print(w, lang, "area clicks OK")
    assert not errors, errors
    browser.close()
