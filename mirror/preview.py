"""Record a silent, spoiler-light scene from the first room via the actual keys."""
import base64
import os
import shutil
from offline import *
ff=os.environ.get('IMAGEIO_FFMPEG_EXE') or shutil.which('ffmpeg')
if not ff:raise SystemExit('Set IMAGEIO_FFMPEG_EXE to ffmpeg')
PREVIEW.mkdir(parents=True,exist_ok=True)
target=PREVIEW/'水面之上.gif'
with sync_playwright() as pw:
    browser=pw.chromium.launch(channel='chrome',headless=True)
    p=browser.new_page(offline=True,viewport={'width':980,'height':720})
    p.add_init_script(CLOCK)
    p.goto(GAME.as_uri())
    p.evaluate('advanceFrames(22,null)')
    cmd=[ff,'-hide_banner','-loglevel','error','-y','-f','image2pipe','-framerate','20','-vcodec','png','-i','pipe:0',
         '-filter_complex','[0:v]split[a][b];[a]palettegen=stats_mode=full:reserve_transparent=1[pal];[b][pal]paletteuse=dither=none:diff_mode=rectangle',
         '-loop','0',str(target)]
    p.evaluate("""()=>{const c=document.createElement('canvas'); c.width=896;c.height=480;
        const g=c.getContext('2d');g.imageSmoothingQuality='high';
        window.grabFrame=()=>{advanceFrames(3,null);g.drawImage(document.getElementById('world'),0,0,896,480);return c.toDataURL().split(',')[1]}}""")
    def take(n,right=False,jump=False):
        if right:p.keyboard.down('d')
        if jump:p.keyboard.press('Space')
        for i in range(n):enc.stdin.write(base64.b64decode(p.evaluate('grabFrame()')))
        if right:p.keyboard.up('d')
    with subprocess.Popen(cmd,stdin=subprocess.PIPE) as enc:
        take(6);p.keyboard.press('f')
        take(15,True);take(16);take(54,True)
        p.keyboard.press('f')
        take(9);take(8,True);take(7,True,True);take(64)
        assert p.evaluate('Afterlight.status().ride')==0
        take(15,True,True)
        assert p.evaluate('Afterlight.status().won')
        enc.stdin.close()
        assert enc.wait()==0
    browser.close()
print(target,target.stat().st_size)
