from pathlib import Path
from zipfile import ZipFile,ZIP_DEFLATED

here=Path(__file__).resolve().parent
root=here.parent
def get(f):
    return (here / f).read_text(encoding='utf-8')
def build():
    # Use only the shared robot and shape library. No old game controls.
    art=get('../src/components.js')
    art=art[:art.index(' function floorTile(')]+art[art.index(' function person('):]
    art=art.replace("'#7762dd','#287ac5'","'#8863ea','#ec6862'").replace("'#b6a0ff','#87c3ff'","'#c8b5ff','#ffbca0'")
    code="\n".join(["(()=>{'use strict';",get('rooms.js'),get('routes.js'),get('sim.js'),get('sky.js'),get('scenery.js'),get('../src/sound.js'),
                      get('paint.js').replace('/*COMPONENTS*/',art),get('hud.js'),get('play.js'), '})();'])
    html=get('shell.html').replace('/*CSS*/',get('style.css')).replace('/*SCRIPTS*/',code)
    out=root/'余光站-倒影.html'
    out.write_bytes(html.encode('utf-8'))
    print(out,out.stat().st_size)
    return out
def package():
    html=build()
    zname=root/'dist'/'余光站-倒影-离线版.zip'
    zname.parent.mkdir(exist_ok=True)
    with ZipFile(zname,'w',compression=ZIP_DEFLATED,compresslevel=9) as z:
        z.write(html,html.name)
        z.writestr('试玩说明.txt',get('试玩说明.txt').replace('\n','\r\n').encode('utf-8-sig'))
    with ZipFile(zname) as z:
        assert z.testzip() is None and z.read(html.name)==html.read_bytes()
    print(zname,zname.stat().st_size)
if __name__=='__main__':
    import sys
    package() if '--pack' in sys.argv else build()
