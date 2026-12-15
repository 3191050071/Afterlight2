"""Exercise replay, pointer input, saved progress and arbitrarily long runs."""
from check import CLOCK, GAME, PREVIEW, sync_playwright

with sync_playwright() as pw:
    browser=pw.chromium.launch(channel='chrome',headless=True)
    try:
        page=browser.new_page(offline=True,viewport={'width':1366,'height':768})
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.add_init_script(CLOCK)
        page.set_default_timeout(5000)
        page.goto(GAME.as_uri())
        page.evaluate('Afterlight.ready')
        run=lambda n=0:page.evaluate('n=>advanceFrames(n)',n)
        key=page.keyboard.press
        def click(k):
            p=page.locator(f'[data-menu="{k}"]:visible').last
            b=p.bounding_box()
            assert b,k
            page.mouse.click(b['x']+b['width']/2,b['y']+b['height']/2)
        def canvas(x,y,button="left"):
            b=page.locator('#world').bounding_box()
            page.mouse.click(b['x']+b['width']*x/1120,b['y']+b['height']*y/500,button=button)
        def image(name):
            page.wait_for_timeout(180)
            page.screenshot(path=str(PREVIEW/(name+'.png')))
        PREVIEW.mkdir(exist_ok=True)
        run(4)
        image('start')
        click('map')
        assert not page.locator('[data-menu=go10]').count()
        image('map')
        click('go0')
        canvas(350,248)
        assert run(5)['open']==-1 and run()['shots']==1
        image('orb')
        assert run(19)['open']==0
        key('e')
        run(30)
        page.keyboard.down('d')
        run(60)
        page.keyboard.up('d')
        assert 346<run()['x']<388 and run()['tapes']==0
        canvas(350,165)
        assert run(24)['open']==0
        run(965)
        assert not run()['tapes'] and not run()['recording']
        loc=run()
        key('Enter');key('NumpadEnter')
        assert not run()['recording']
        assert page.locator('[data-key=KeyF] kbd').inner_text()=='F'
        page.keyboard.down('f')
        page.keyboard.down('f')
        assert not page.evaluate('!!document.fullscreenElement')
        run(12)
        page.keyboard.up('f')
        assert run()['recording'] and run()['shots']==0 and not run()['tapes']
        page.keyboard.down('d'); run(30); page.keyboard.up('d')
        image('record')
        key('f')
        assert run()['tapes']==1 and run()['world']==loc['world'] and run()['x']==loc['x']
        assert run(80)['ghost']
        assert not run(361)['ghost']
        key('q')
        assert run()['ghost'] and run()['x']==loc['x']
        key('z')
        assert run()['tapes']==0
        key('f');run(479);assert run()['recording']
        assert run(1)['ghost'] and not run()['recording']
        key('t')
        key('m');assert run()['sound']=='fx'
        key('m');assert run()['sound']=='off'
        key('m');assert run()['sound']=='all'
        for i in range(10):
            key('Tab');click('go'+str(i))
            run(3)
            page.keyboard.down('d')
            run(11)
            page.keyboard.up('d')
            saved=run()
            key('h')
            click('more');click('more');click('demo')
            assert run(65)['demo']
            if i==9:
                key('Escape')
                assert run()==saved
                key('h');click('demo')
            states=[]
            for j in range(140):
                state=run(12)
                states.append(state)
                if not state['demo']:break
            assert any(s['won'] for s in states),states[-1]
            assert not state['demo']
            for name in ['x','y','room','completed','motes','tapes','open','lit','ride','free']:
                assert state[name]==saved[name],(name,state,saved)
        print('PASS all main demonstrations reach exit and grant no progress')
        key('Tab');click('go7')
        state=run(10);key('k');assert state['lit'] and run()['lit']
        key('Tab');click('go8')
        assert not run()['lit']
        canvas(351,165);assert not run(10)['lit']
        assert run(30)['lit']
        key('Tab');click('go3')
        canvas(28,315,'right')
        assert not run(26)['free']
        canvas(453,318,'right')
        assert not run(4)['free']
        assert run(31)['free']
        key('Tab');click('go4')
        state=run(401)
        assert state['box'][0]==183 and state['box'][2]==0
        page.keyboard.down('d'); run(70); page.keyboard.up('d')
        assert run()['box'][2]>0
        key('Tab');click('go0')
        b=page.locator('[data-key=KeyE]').bounding_box()
        w=page.locator('#world').bounding_box()
        page.mouse.move(b['x']+4,b['y']+5)
        page.mouse.down()
        page.mouse.move(w['x']+w['width']*.32,w['y']+w['height']*.58,steps=6)
        page.mouse.up()
        assert run(40)['open']==0
        key('Tab');click('go3')
        key('m')
        page.reload()
        page.evaluate('Afterlight.ready')
        a=run(10)
        assert a['room']==4 and a['sound']=='fx' and not a['free'] and a['tick']==0
        for w,h in [(2560,1440),(1920,1080),(1280,720),(844,390),(390,844)]:
            page.set_viewport_size({'width':w,'height':h})
            run(1)
            data=page.evaluate("""()=>[document.documentElement.scrollWidth,document.documentElement.scrollHeight,
                ...Array.from(document.querySelectorAll('button.power')).map(el=>el.scrollWidth-el.clientWidth)]""")
            assert data[0]<=w+1 and data[1]<=h+1 and max(data[2:])<=1,(w,h,data)
            print('SIZE',w,h,data)
        assert not errors,errors
        print('PASS seam safety, explicit record, expiry, rewind, F key, undo, mouse, mute, persistence, demo exit and viewport checks.')
    finally:
        browser.close()
