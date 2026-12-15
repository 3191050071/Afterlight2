"""Run the self-contained game offline in Chrome. Drive only normal keyboard input."""
import json
import subprocess
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright


ROOT = Path(__file__).resolve().parents[1]
GAME = Path(sys.argv[1]).resolve(strict=True) if len(sys.argv) > 1 else ROOT / '余光站Ⅱ.html'
PREVIEW = GAME.parent / 'preview'
KEYS = {'phase': 'e', 'record': 'f', 'gravity': 'g'}
ARROWS = {-1: 'ArrowLeft', 1: 'ArrowRight'}
# Room -> (zero-based move command index, ticks into the command).
ACTION_SHOTS = {
  1:(4,30),2:(8,61),3:(10,12),4:(5,13),5:(5,58),6:(9,95),
  7:(4,10),8:(5,30),9:(12,10),10:(13,102),11:(10,71)
}

CLOCK = """(() => {
  let now = 0, next = 0;
  const queue = new Map();
  Object.defineProperty(performance, 'now', {value: () => now});
  window.requestAnimationFrame = callback => {
    queue.set(++next, callback);
    return next;
  };
  window.cancelAnimationFrame = token => queue.delete(token);
  window.advanceFrames = n => {
    for (let i = 0; i < n; i++) {
      now += 1000 / 60 + 0.00001;
      for (const [token, callback] of [...queue]) {
        if (queue.delete(token)) callback(now);
      }
    }
    return window.Afterlight.status();
  };
})();"""


def check(page, routes):
    errors = []
    page.on('pageerror', lambda err: errors.append(str(err)))
    page.add_init_script(CLOCK)
    page.set_default_timeout(8000)
    page.goto(GAME.as_uri())
    page.wait_for_function("() => !!window.Afterlight?.status", polling=25)
    keyboard = page.keyboard
    key = keyboard.press

    def run(frames=0):
        state = page.evaluate('n => window.advanceFrames(n)', frames)
        assert not errors, errors
        return state

    def snapshot(name):
        # Let CSS transitions settle, without changing the simulated time.
        page.wait_for_timeout(185)
        page.screenshot(path=str(PREVIEW / (name + '.png')))

    def move(direction, ticks, jump=False, capture=None, room=None):
        arrow = ARROWS.get(direction)
        if arrow:
            keyboard.down(arrow)
        try:
            if jump:
                key('Space')
            if capture is not None:
                assert 0 < capture <= ticks
                run(capture)
                snapshot(f'playing{room:02d}')
                ticks -= capture
            return run(ticks)
        finally:
            if arrow:
                keyboard.up(arrow)

    state = run(10)
    assert state['room'] == 1 and state['tick'] == 0 and state['completed'] == 0, state
    for width, height in [(1920, 1080), (1366, 768), (1180, 610), (1440, 900)]:
        page.set_viewport_size({'width': width, 'height': height})
        run(2)
        metrics = page.evaluate("""() => {
          const rect = document.querySelector('#app').getBoundingClientRect();
          return [rect.left, rect.top, rect.right, rect.bottom, document.documentElement.scrollWidth];
        }""")
        left, top, right, bottom, page_width = metrics
        assert min(left, top) >= -1 and max(right, page_width) <= width+1 and bottom <= height+1, metrics
        print('SIZE', width, height, 'OK', flush=True)

    keyboard.down('Shift')
    try:
        slow = move(1, 60)
    finally:
        keyboard.up('Shift')
    assert 0 < slow['world']-state['world']-8 < 60, slow
    key('q')
    assert run(2)['tick'] == 0
    right = move(1, 18)
    left = move(-1, 12)
    assert right['world'] == 20 and left['world'] == 32, (right, left)
    if 'x' in left:
        assert left['x'] < right['x'], (left, right)
    for trigger, expected in [('Escape', 'pause'), ('h', 'hint'), ('Tab', 'map')]:
        key(trigger)
        state = run(24)
        assert state['mode'] == expected and state['world'] == 32, state
        key('Escape')
        assert not run()['mode']
    key('t')
    assert run(2)['tick'] == 0

    assert len(routes) == 11
    for room, commands in enumerate(routes, 1):
        if room == 11:
            page.locator('[data-menu=go10]').click()
            key('h')
            for action in ('more','more','demo'):
                page.locator('[data-menu='+action+']').click()
            assert run(30)['demo']
            assert any(run(15)['won'] for _ in range(80))
            run(100)
            assert not run()['demo']
        state = run(3)
        assert state['room'] == room and not state['mode'] and not state['demo'], state
        snapshot(f'room{room:02d}')
        key('t')
        assert run()['world']==0
        shot_index, shot_frame = ACTION_SHOTS[room]
        assert commands[shot_index][0] == 'move'
        for index, (command, *args) in enumerate(commands):
            if command == 'move':
                move(*args, capture=shot_frame if index == shot_index else None, room=room)
            elif args:
                x,y=args[0]
                b=page.locator('#world').bounding_box()
                page.mouse.click(b['x']+b['width']*x/1120,b['y']+b['height']*y/500,button='left' if command=='phase' else 'right')
            else:
                key(KEYS[command])
        before = run()
        state = run(90)
        assert state['completed'] == min(10, room), (room, before, state)
        assert state['cap']==480+120*state['motes'] and state['hold']==360+120*state['motes'],state
        assert state['motes'] == sum(i <= room for i in (1, 5, 8)), state
        if room < 10:
            assert state['room'] == room + 1 and state['tick'] == 0, state
        else:
            assert state['mode'] == 'end', state
            snapshot('complete' if room==10 else 'secret')
        print(f'PLAY {room:02d} OK', flush=True)
    page.reload()
    page.evaluate("Afterlight.ready")
    state=run(6)
    assert state['room']==11 and state['completed']==10 and state['motes']==3, state
    key('Tab')
    snapshot('saved')
    assert not errors, errors
    print('PASS offline keyboard, slow motion, retry, reset, menus, all 10 rooms, bonus room and 3 shards.')


if __name__ == '__main__':
    PREVIEW.mkdir(exist_ok=True)
    routes = json.loads(subprocess.check_output(
        ['node', '-p', "JSON.stringify(require('./tools/routes.js'))"], cwd=ROOT))
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel='chrome', headless=True)
        try:
            check(browser.new_page(offline=True, viewport={'width': 1440, 'height': 900}), routes)
        finally:
            browser.close()
