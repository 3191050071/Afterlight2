"""Build the complete offline game without a server, npm or a network connection."""
from base64 import b64encode
from pathlib import Path

root = Path(__file__).resolve().parents[1]

def source(name):
    return (root / 'src' / name).read_text(encoding='utf-8')

def asset(name):
    return b64encode((root / 'assets' / name).read_bytes()).decode('ascii')

def build(duet=False):
    view = source('paint.js').replace('/*COMPONENTS*/',source('components.js')).replace('/*BEAMS*/',source('beams.js'))
    view = view.replace('@@SCENERY@@',asset('horizon.png')).replace('@@CARGO@@',asset('cargo/cargo.png'))
    paths = (root / 'tools' / ('duet-routes.js' if duet else 'routes.js')).read_text(encoding='utf-8').split('if(typeof module')[0]
    app=source('play.js').replace('/*HUD*/',source('hud.js'))
    js = "\n".join(["(()=>{'use strict';", source('duet.js' if duet else 'rooms.js'),source('optics.js'), source('sim.js'), paths, source('sound.js'),view,app, '})();'])
    page = source('shell.html').replace('/*CSS*/',source('ui.css')).replace('/*SCRIPTS*/',js)
    if duet:
        page = page.replace('<title>余光站 Ⅱ · Afterlight Station</title>', '<title>余光站 · 借光</title>')
    target = root / ('余光站-借光.html' if duet else '余光站Ⅱ.html')
    target.write_bytes(page.encode('utf-8'))
    print(target.name, target.stat().st_size)
    return target

if __name__ == '__main__':
    import argparse
    parser = argparse.ArgumentParser()
    parser.add_argument('--duet',action='store_true')
    build(parser.parse_args().duet)
