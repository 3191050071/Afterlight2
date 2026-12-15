"""Exercise the standalone file offline. All actor actions use regular key events."""
import base64
import json
from pathlib import Path
import subprocess
import sys

from playwright.sync_api import sync_playwright


HERE = Path(__file__).resolve().parent
GAME = Path(sys.argv[1]).resolve(strict=True) if len(sys.argv) > 1 else HERE.parent / '余光站-倒影.html'
PREVIEW = HERE.parent / 'preview' / 'mirror'
# Pause on a real ride at a distinctive point in each room, in world coordinates.
SHOT_X = [556, 565, 893, 758, 515, 962, 650, 801,
          594, 572, 483, 759, 292, 518, 724, 320]
CLOCK = """(() => {
  let now=0, id=0;
  const queue=new Map();
  Object.defineProperty(performance,'now',{value:()=>now});
  window.requestAnimationFrame=callback=>{queue.set(++id,callback);return id};
  window.cancelAnimationFrame=token=>queue.delete(token);
  window.advanceFrames=(n,x)=>{
    for(let i=1;i<=n;i++) {
      now+=1000/60+0.00001;
      for(const [token,callback] of [...queue]) {
        queue.delete(token);
        callback(now);
      }
      if(x!==null) {
        const s=window.Afterlight.status();
        if(s.ride>=0&&Math.abs(s.x-x)<=5)return [s,n-i,true];
      }
    }
    return [window.Afterlight.status(),0,false];
  };
})();"""


def check(page, routes):
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.set_default_timeout(8000)
    page.add_init_script(CLOCK)
    page.goto(GAME.as_uri())
    kb = page.keyboard
    key = kb.press

    def snapshot(name):
        page.wait_for_timeout(185)
        page.screenshot(path=str(PREVIEW / (name + '.png')))

    def landscape(room):
        # Capture the native scene without resizing the game or moving its clock.
        data = page.evaluate("""()=>{
            const c=document.createElement('canvas');
            c.width=1120;c.height=600;
            c.getContext('2d').drawImage(document.getElementById('world'),0,0,c.width,c.height);
            return c.toDataURL().split(',')[1]
        }""")
        (PREVIEW / f'湖畔{room:02d}.png').write_bytes(base64.b64decode(data))

    def run(frames=0, check_room=None):
        target = SHOT_X[check_room - 1] if check_room else None
        state, left, hit = page.evaluate('([n,x])=>advanceFrames(n,x)', [frames, target])
        assert not errors, errors
        if hit:
            assert state['room']==check_room and not state['recording'] and state['ride']>=0, state
            snapshot(f'playing{check_room:02d}')
            captured.add(check_room)
            if left:
                state = run(left)
        return state

    def click(name):
        # Playwright's actionability check expects a real-time animation frame.
        box = page.locator(f'[data-menu="{name}"]:visible').last.bounding_box()
        assert box, (name, run())
        page.mouse.click(box['x']+box['width']/2, box['y']+box['height']/2)

    def move(token, check_room=None):
        n = int(token.lstrip('JW'))
        arrow = None if token.startswith('W') else ('ArrowLeft' if n<0 else 'ArrowRight')
        if arrow:
            kb.down(arrow)
        try:
            if token.startswith('J'):
                key('Space')
            return run(abs(n), check_room)
        finally:
            if arrow:
                kb.up(arrow)

    captured = set()
    first = run(12)
    assert first['room']==1 and first['completed']==0 and first['tapes']==0, first
    for w,h in [(2560,1440),(1920,1080),(1280,720),(1180,610),(844,390),(390,844),(1440,900)]:
        page.set_viewport_size({'width':w,'height':h})
        run(2)
        tw,th,overflow = page.evaluate("""()=>[
          document.documentElement.scrollWidth,document.documentElement.scrollHeight,
          [...document.querySelectorAll('header,nav,#clock,.instruments,footer')].some(
            e=>e.scrollWidth>e.clientWidth+2 || e.scrollHeight>e.clientHeight+2)]""")
        assert tw<=w+1 and th<=h+1 and not overflow, (w,h,tw,th)
    snapshot('start')
    for start,stop in [('Enter','Enter'),('NumpadEnter','NumpadEnter'),('f','Enter'),('Enter','f')]:
        kb.down(start);kb.down(start);kb.up(start)
        assert move('10')['recording']
        key(stop)
        assert run(4)['armed'] and run()['tapes']==1 and run()['x']==first['x']
        assert not page.locator('#clock.pressed').count()
        key('t');run(4)
    print('PASS Enter, numpad and F independently and interchangeably.',flush=True)
    # Key repeat must not seal a take. A paused room must not advance it either.
    kb.down('f')
    kb.down('f')
    kb.up('f')
    state=move('12')
    assert state['recording'] and state['x']>first['x'] and state['tick']==12,state
    key('Escape')
    paused=run(25)
    assert paused['mode']=='pause' and paused['tick']==12,paused
    key('Enter')
    assert not run()['mode'] and run()['recording']
    key('f')
    saved=run(35)
    assert saved['armed'] and not saved['recording'] and saved['tapes']==1,saved
    assert saved['x']==first['x'] and saved['tick']==0,saved
    assert move('8')['tick']==8
    key('q')
    replay=run(45)
    assert replay['armed'] and replay['tapes']==1 and replay['tick']==0,replay
    assert replay['x']==first['x']
    key('z')
    assert not run(4)['tapes']
    key('f')
    kb.down('Shift')
    try:
        slow=move('30')
    finally:
        kb.up('Shift')
    assert slow['recording'] and 0<slow['tick']<30,slow
    key('t')
    reset=run(6)
    assert reset['x']==first['x'] and reset['tick']==reset['tapes']==0 and not reset['recording'],reset
    key('Tab')
    assert run()['mode']=='map'
    click('go7')
    assert run(6)['room']==8
    key('Tab')
    click('go0')
    # A demonstration runs separately and cannot populate scores. Test exit and restore.
    move('7')
    before=run()
    key('h')
    for action in ('more','more','demo'):
        click(action)
    assert run(70)['demo']
    key('Enter')
    restored=run()
    assert not restored['demo']
    for field in ('room','completed','tick','x','y','recording','tapes','armed'):
        assert restored[field]==before[field],(field,before,restored)
    key('t')
    print('PASS viewports, F repeat, pause, armed wait, Q, Z, slow motion, reset, map and demo restore.',flush=True)

    assert len(routes)==len(SHOT_X)
    for room,route in enumerate(routes,1):
        initial=run(8)
        assert initial['room']==room and not initial['mode'] and not initial['demo'],initial
        assert initial['completed']==room-1 and initial['tapes']==0,initial
        landscape(room)
        tokens=route.split()
        assert tokens.count('F')%2==0
        total=tokens.count('F')//2
        sealed=0
        for i,token in enumerate(tokens):
            if token=='F':
                rec=run()['recording']
                key('Enter' if room%2 else 'NumpadEnter')
                state=run()
                assert state['recording']!=rec,(room,i,state)
                if rec:
                    sealed+=1
                    assert state['tapes']==sealed and state['armed'] and state['tick']==0,state
            else:
                state=move(token,room if sealed==total and room not in captured else None)
            assert state['falls']==0,(room,i,token,state)
        assert room in captured,('missed reflection ride',room,state)
        result=run(90)
        assert result['room']==room and result['mode']=='won' and result['won'],result
        assert result['completed']==room and result['tapes']==total and result['falls']==0,result
        assert result['light']==result['required'] and result['reverse']==(room in (11,12,16)),result
        print(f'PASS room {room:02d}, {total} echoes, no falls.',flush=True)
        if room==len(routes):
            snapshot('complete')
        key('Enter')
    last=run(8)
    assert last['mode']=='map' and last['completed']==len(routes),last
    snapshot('map')
    click('go3')
    assert run(6)['room']==4
    page.reload()
    persisted=run(8)
    assert persisted['completed']==len(routes),persisted
    key('Tab')
    assert run()['mode']=='map'
    assert not errors,errors
    print('PASS all offline keyboard routes, final selection, and persisted progress.')

def check_legacy(page):
    """Open the new map with the original eight-room save in an isolated browser."""
    old = {str(i):dict(n=1, time=(i+1)*150) for i in range(8)}
    page.add_init_script(CLOCK)
    page.goto(GAME.as_uri())
    page.evaluate("""done=>localStorage.setItem('afterlight.reflection.1',
        JSON.stringify({room:7,done,sound:'off'}))""",old)
    page.reload()
    start=page.evaluate("advanceFrames(5,null)[0]")
    assert start['completed']==8 and start['room']==8 and start['sound']=='off', start
    page.keyboard.press('Tab')
    assert page.locator('.chapter button').count()==16
    b=page.locator('[data-menu=far]').bounding_box()
    page.mouse.click(b['x']+b['width']/2,b['y']+b['height']/2)
    assert page.evaluate("advanceFrames(8,null)[0].room")==9
    page.reload()
    assert page.evaluate("advanceFrames(4,null)[0].room")==9
    assert page.evaluate("JSON.parse(localStorage.getItem('afterlight.reflection.1')).done")==old
    print('PASS eight-room save, map shortcut, scores and mute preference.')

if __name__=='__main__':
    PREVIEW.mkdir(parents=True,exist_ok=True)
    routes=json.loads(subprocess.check_output(['node','-p',"JSON.stringify(require('./routes.js'))"],cwd=HERE))
    with sync_playwright() as pw:
        browser=pw.chromium.launch(channel='chrome',headless=True)
        try:
            check(browser.new_page(offline=True,viewport={'width':1440,'height':900}),routes)
            check_legacy(browser.new_page(offline=True,viewport={'width':1280,'height':720}))
        finally:
            browser.close()
