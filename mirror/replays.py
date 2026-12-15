"""Check both chapters' hint films, timeline inspection and input edge cases."""
from offline import *

def check_replays(p):
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.add_init_script(CLOCK)
    p.goto(GAME.as_uri())
    def frames(n=0):
        s=p.evaluate('n=>advanceFrames(n,null)[0]',n)
        assert not errors,errors
        return s
    def press(sel):
        b=p.locator(sel+':visible').last.bounding_box()
        p.mouse.click(b['x']+b['width']/2,b['y']+b['height']/2)
    key=p.keyboard.press
    frames(6)
    for i in range(len(SHOT_X)):
        key('Tab');press('[data-menu=go'+str(i)+']');frames(4)
        key('h');press('[data-menu=more]');press('[data-menu=more]');press('[data-menu=demo]')
        assert frames(5)['demo']
        hit=False
        for _ in range(114):
            s=frames(23)
            if s['won']:hit=True
            if not s['demo']:break
        assert hit and not s['demo'] and not s['tapes'] and not s['completed'],s
        assert p.evaluate("""()=>{let g=document.querySelector('#world').getContext('2d'),t=g.getTransform();return t.a===2&&t.d===2&&!t.e&&!t.f}""")
        print('PASS hint film',i+1,flush=True)
    key('Tab');press('[data-menu=go0]');frames(4)
    press('[data-key=KeyF]');p.keyboard.down('d');frames(41);p.keyboard.up('d')
    frames(80);p.keyboard.down('d');frames(145);p.keyboard.up('d');press('[data-key=KeyF]')
    assert frames(30)['armed']
    p.keyboard.down('d');frames(21);p.keyboard.up('d')
    key('Space');p.keyboard.down('d');frames(19);p.keyboard.up('d')
    s=frames(93);assert s['ride']==0,s
    b=p.locator('#timebar').bounding_box()
    p.mouse.move(b['x']+b['width']*.23,b['y']+b['height']*.5)
    view=frames(37);assert view['view'] and view['tick']==s['tick'] and view['x']==s['x'],view
    p.mouse.move(2,2);assert frames(15)['tick']==s['tick']+15
    key('q');restart=frames(15)
    assert restart['armed'] and restart['tapes']==1
    key('m');assert frames(2)['sound']=='fx'
    key('m');assert frames(2)['sound']=='off'
    key('m');assert frames(2)['sound']=='all'
    key('f');assert not frames(1)['recording']
    assert not p.evaluate("localStorage.getItem('afterlight.station.2')||localStorage.getItem('afterlight.duet.1')")
    print('PASS pointer controls, preview pause and resume, sound modes, full tracks, separate save')
if __name__=='__main__':
    with sync_playwright() as pw:
        browser=pw.chromium.launch(channel='chrome',headless=True)
        try:check_replays(browser.new_page(offline=True,viewport={'width':1220,'height':768}))
        finally:browser.close()
