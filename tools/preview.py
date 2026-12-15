"""Record a short silent clip from a local build with Chromium and ffmpeg."""
from check import CLOCK,GAME,PREVIEW,sync_playwright
import subprocess,os,shutil
ff=os.environ.get('IMAGEIO_FFMPEG_EXE') or shutil.which('ffmpeg')
if not ff:raise SystemExit('Provide ffmpeg via PATH or IMAGEIO_FFMPEG_EXE')
with sync_playwright() as pw:
    browser=pw.chromium.launch(channel='chrome',headless=True)
    p=browser.new_page(offline=True,viewport={'width':960,'height':636})
    p.add_init_script(CLOCK)
    p.goto(GAME.as_uri())
    p.evaluate('Afterlight.ready')
    def frames(n):return p.evaluate('n=>advanceFrames(n)',n)
    frames(8)
    p.keyboard.press('Tab')
    p.locator('[data-menu=go6]').click()
    p.mouse.move(2,2)
    frames(2)
    rect=p.locator('#stage').bounding_box()
    path=PREVIEW/'移动灯座.gif'
    cmd=[ff,'-hide_banner','-loglevel','error','-y','-f','image2pipe','-framerate','20','-vcodec','png','-i','pipe:0',
         '-filter_complex','[0:v]split[a][b];[a]palettegen=stats_mode=full:reserve_transparent=1[pal];[b][pal]paletteuse=dither=none:diff_mode=rectangle',
         '-loop','0',str(path)]
    with subprocess.Popen(cmd,stdin=subprocess.PIPE) as enc:
        def show(n,right=False,jump=False):
            if right:p.keyboard.down('ArrowRight')
            if jump:p.keyboard.press('Space')
            for _ in range(n):
                frames(3)
                enc.stdin.write(p.screenshot(clip=rect))
            if right:p.keyboard.up('ArrowRight')
        show(13)
        show(13,True)
        show(6)
        show(13,True)
        show(9)
        show(15,True,True)
        show(18)
        assert frames(0)['ride']=='light0'
        enc.stdin.close()
        assert enc.wait()==0
    print(path,path.stat().st_size)
    browser.close()
