"""Offline integration check for the companion short story. Use an isolated browser profile."""
import json, subprocess
from check import CLOCK, ROOT, PREVIEW, sync_playwright

game=ROOT/'余光站-借光.html'
out=PREVIEW/'duet'
out.mkdir(parents=True,exist_ok=True)
routes=json.loads(subprocess.check_output(['node','-p',"JSON.stringify(require('./tools/duet-routes'))"],cwd=ROOT))

with sync_playwright() as pw:
    browser=pw.chromium.launch(channel='chrome',headless=True)
    p=browser.new_page(offline=True,viewport={'width':1200,'height':776})
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.add_init_script(CLOCK)
    p.set_default_timeout(5000)
    p.goto(game.as_uri())
    p.evaluate('Afterlight.ready')
    def run(n=0):
        state=p.evaluate('n=>advanceFrames(n)',n)
        assert not errors,errors
        return state
    def shot(name):
        p.wait_for_timeout(185)
        p.screenshot(path=str(out/(name+'.png')))
    def click(menu):
        b=p.locator('[data-menu="'+menu+'"]:visible').last.bounding_box()
        p.mouse.click(b['x']+b['width']/2,b['y']+b['height']/2)
    def aim(x,y):
        b=p.locator('#world').bounding_box()
        p.mouse.click(b['x']+x*b['width']/1120,b['y']+y*b['height']/500)
        p.mouse.move(2,2)
    key=p.keyboard.press
    def move(direction,n,jump=False):
        code={1:'d',-1:'a',0:None}[direction]
        if code:p.keyboard.down(code)
        if jump:key('Space')
        s=run(n)
        if code:p.keyboard.up(code)
        return s
    run(4)
    shot('launch')
    key('e');key('g');aim(433,146)
    assert run()['shots']==0
    key('Tab');click('go1')
    run(6)
    shot('unlit')
    aim(742,155)
    assert run(48)['lit']
    shot('bridge')
    aim(740,248)
    assert not run(48)['lit']
    key('Tab');click('go0')
    for i,route in enumerate(routes):
        run(8)
        key('h');click('more');click('more');click('demo')
        assert run(5)['demo']
        won=False
        for _ in range(130):
            s=run(10)
            won |= s['won']
            if not s['demo']:break
        assert won and not s['demo'] and s['completed']==i,s
        run(4)
        key('Escape');assert run()['mode']=='pause'
        key('Enter');assert not run()['mode']
        for j,command in enumerate(route):
            action,*args=command
            if action=='record':
                key('f')
                if j==0:assert run()['recording']
                else:
                    assert run()['ghost']
                    run(8);key('q')
                    assert run()['tick']==0
            elif action=='phase':aim(*args[0])
            elif j==6:
                d,n,*jump=args
                k=133 if i==0 else 142
                now=move(d,k,*jump)
                assert now['ride']==('light0' if i==0 else 'echo'),now
                shot('sail'+str(i+1))
                move(d,n-k)
            else:move(*args)
        assert run()['won'] and run()['completed']==i+1,run()
        run(58)
    assert run()['mode']=='end'
    shot('end')
    key('Tab')
    click('go0')
    for w,h in [(1920,1080),(1280,720),(844,390),(390,844)]:
        p.set_viewport_size({'width':w,'height':h})
        run(4)
        metrics=p.evaluate("""()=>[document.documentElement.scrollWidth,document.documentElement.scrollHeight,
            ...Array.from(document.querySelectorAll('.instruments > *:not([hidden])')).map(el=>el.scrollWidth-el.clientWidth)]""")
        assert metrics[0]<=w+1 and metrics[1]<=h+1 and max(metrics[2:])<=1,(w,h,metrics)
    p.reload()
    p.evaluate('Afterlight.ready')
    assert run(2)['completed']==2 and run()['room']==1
    assert not p.evaluate("localStorage.getItem('afterlight.station.2')")
    print('PASS offline play, both demos, replay, map, controls, viewport sizes, independent progress')
    browser.close()
