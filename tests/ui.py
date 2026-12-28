from pathlib import Path
import os
from playwright.sync_api import sync_playwright

Path("temp").mkdir(exist_ok=True)

os.environ["TMP"] = os.environ["TEMP"] = str(Path("temp").resolve())

with sync_playwright() as p:
    b = p.chromium.launch(args=[])
    page = b.new_page(
        viewport={"width": 1024, "height": 500}, locale="en-US", has_touch=True
    )
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.add_init_script("""if(!location.search.includes("native"))delete window.EditContext;window.gl=0;
 const get=HTMLCanvasElement.prototype.getContext
 HTMLCanvasElement.prototype.getContext=function(kind,...args){if(kind.includes('webgl'))gl++;return get.call(this,kind,...args)}
 localStorage.motion='off'""")
    page.route(
        "**/atlas.js",
        lambda r: r.fulfill(
            content_type="application/javascript",
            body=Path("atlas.js").read_text(encoding="utf8")
            + """
 window.db=()=>({...state,gl,alive:!renderer.getContext().isContextLost(),frame:renderer.info.render.frame,triangles:renderer.info.render.triangles,particles:renderer.info.render.points,selected:state.selected?.id,query:search.value,cursor:nav.cursor,end:nav.end,eye:cam.position.toArray(),buttons:state.zones.map(({x,y,w,h,key})=>[key,x+w/2,y+h/2,w,h]),zones:undefined})""",
        ),
    )

    def wait(t=180):
        page.wait_for_timeout(t)
        assert not errors, errors

    def state():
        return page.evaluate("db()")

    def button(k):
        return next((v for v in state()["buttons"] if v[0] == k), None)

    def click(k):
        a = button(k)
        assert a, k
        page.mouse.click(*a[1:3])
        wait()

    def key(k):
        page.keyboard.press(k)
        wait()

    def resize(w, h):
        page.set_viewport_size(dict(width=w, height=h))
        wait()

    page.goto("http://127.0.0.1:8712/?render=0")
    wait(680)
    assert state()["gl"] > 0
    a = state()
    wait(320)
    z = state()
    print("paused", a["alive"], a["frame"], z["frame"], z["triangles"], z["particles"])
    assert (
        a["alive"]
        and a["frame"] == z["frame"]
        and z["clock"] == 0
        and z["triangles"] <= 2
        and z["particles"] == 0
    )
    click("lang")
    assert page.evaluate("document.documentElement.lang") == "zh-CN"
    click("lang")
    key("Tab")
    assert state()["keyboardKey"] == "index"
    key("Enter")
    click("rowtree")
    assert button("info") and button("fly")
    click("settings")
    key("ArrowRight")
    assert state()["settings"] and state()["selected"] == "tree"
    assert not button("fly")
    a = state()
    wait(320)
    z = state()
    print("paused", a["alive"], a["frame"], z["frame"], z["triangles"], z["particles"])
    assert (
        a["alive"]
        and a["frame"] == z["frame"]
        and z["clock"] == 0
        and z["triangles"] <= 2
        and z["particles"] == 0
    )
    key("Tab")
    assert state()["keyboardKey"] == "render"
    key("Shift+Tab")
    assert state()["keyboardKey"] == "about"
    key("Enter")
    assert state()["settings"] == "about" and not button("search")
    assert state()["keyboardKey"] == "about.close"
    page.evaluate("() => {window.links=[]; window.open=(...args)=>links.push(args)}")
    for name in ["github", "source", "credits"]:
        click("about." + name)
    github, source, credits = page.evaluate("links")
    assert github[0] == "https://github.com/XiaofengdiZhu/SCP-Multiverse-Map"
    assert "/r/SCP/comments/xnjuqq/" in source[0]
    assert credits[0] == "./CREDITS.txt"
    assert all(
        link[1:] == ["_blank", "noopener,noreferrer"]
        for link in [github, source, credits]
    )
    eye = state()["eye"]
    page.mouse.move(25, 200)
    page.mouse.wheel(0, 450)
    wait()
    assert state()["eye"] == eye
    key("Escape")
    assert state()["keyboardKey"] == "about" and state()["list"]
    key("Escape")
    key("Tab")
    key("Tab")
    click("search")
    page.keyboard.type("3125")
    wait()
    key("Enter")
    assert state()["selected"] == "scp-3125"
    key("ArrowRight")
    assert state()["selected"] == "scp-3125"
    print("focus, settings, single result ok")
    page.reload()
    wait(650)
    assert state()["query"] == "3125" and state()["cursor"] == 2, state()
    click("back")
    assert state()["selected"] == "tree"
    page.reload()
    wait(650)
    click("forward")
    assert state()["selected"] == "scp-3125"
    wait(550)
    click("play")
    click("stop")
    click("back")
    assert state()["selected"] == "scp-3125" and state()["list"]
    print("reload + tour ok")
    click("index")
    page.go_back()
    wait()
    page.go_forward()
    wait()
    assert not state()["list"] and state()["selected"] == "scp-3125"
    click("home")
    page.mouse.move(540, 240)
    page.mouse.wheel(0, -350)
    wait()
    eye = state()["eye"]
    resize(568, 320)
    assert all(abs(x - y) < 0.001 for x, y in zip(eye, state()["eye"]))
    click("index")
    click("clear")
    click("rowtree")
    assert state()["infoRect"]["y"] >= 60
    click("settings")
    assert not button("fly")
    page.touchscreen.tap(*button("about")[1:3])
    wait()
    for w, h in [(568, 320), (320, 568), (390, 844)]:
        resize(w, h)
        for _, x, y, width, height in state()["buttons"]:
            assert width / 2 <= x <= w - width / 2
            assert height / 2 <= y <= h - height / 2
    click("about.close")
    click("lang")
    click("about")
    page.mouse.click(8, 8)
    wait()
    assert button("about") and state()["selected"] == "tree"
    click("lang")
    resize(568, 320)
    click("index")
    click("search")
    assert button("key1")[1] > 310 and state()["panelRect"]["viewport"] >= 64
    resize(844, 390)
    assert button("key1")[1] > 310
    click("key✓")
    click("index")
    resize(1000, 620)
    click("fly")
    assert state()["gl"] > 0
    print("WebGL active, rotation, keyboard and layout ok")
    page.evaluate(
        "localStorage['scp-atlas:v1:pins']='bad';localStorage['scp-atlas:v1:quality']='8'"
    )
    page.reload()
    wait(650)
    assert state()["quality"] == 1
    page.evaluate(
        """() => {window.calls=0; const proto=CanvasRenderingContext2D.prototype;const old=proto.measureText;proto.measureText=function(t){window.calls++;return old.call(this,t)}}"""
    )
    resize(1024, 500)
    click("lang")
    click("index")
    click("rowking")
    assert state()["selected"] == "king" and state()["list"]
    assert page.evaluate("document.documentElement.lang") == "zh-CN"
    wait(1300)
    page.evaluate("calls=0")
    wait(600)
    print("idle measureText", page.evaluate("calls"))
    assert page.evaluate("calls") == 0
    key("Control+a")
    assert button("copyText")
    key("Escape")
    assert not button("copyText")
    click("search")
    page.keyboard.type("3124")
    wait()
    key("Shift+ArrowLeft")
    key("5")
    assert state()["query"] == "3125"
    key("Control+z")
    assert state()["query"] == "3124"
    key("Control+y")
    assert state()["query"] == "3125"
    key("Control+a")
    key("Backspace")
    key("Escape")
    resize(390, 844)
    r = state()["panelRect"]
    assert abs(2 * r["x"] + r["w"] - 390) < 1
    assert not button("lang")
    click("settings")
    assert button("lang")
    click("dismiss")
    # Releasing an unrelated touch cannot activate a held UI button.
    session = page.context.new_cdp_session(page)

    def touch(kind, points):
        session.send("Input.dispatchTouchEvent", dict(type=kind, touchPoints=points))
        wait(100)

    a = button("index")
    one = dict(id=1, x=a[1], y=a[2])
    two = dict(id=2, x=a[1] + 1, y=a[2] + 1)
    touch("touchStart", [one])
    touch("touchStart", [one, two])
    touch("touchEnd", [two])
    assert not state()["list"]
    touch("touchEnd", [])
    assert state()["list"]
    click("index")
    click("fly")
    assert button("stick") and button("up") and button("down")
    print("editing, touch ownership and flight controls ok")
    # Reload with the native editor enabled if available.

    page.evaluate("localStorage['scp-atlas:v1:lang']='en'")
    page.goto("http://127.0.0.1:8712/?render=0&native#king")
    page.reload()
    wait(650)
    assert state()["selected"] == "king"
    key("/")
    page.keyboard.type("3125")
    wait()
    assert state()["query"] == "3125"
    key("Control+a")
    session.send(
        "Input.imeSetComposition", dict(text="深红", selectionStart=2, selectionEnd=2)
    )
    session.send("Input.insertText", dict(text="深红"))
    wait()
    assert state()["query"] == "深红", state()["query"]
    assert button("rowking")
    print("deep link, composition and editor ok", page.evaluate("typeof EditContext"))
    b.close()
