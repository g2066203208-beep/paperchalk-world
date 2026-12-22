from pathlib import Path
import time,subprocess, tempfile
from PIL import Image
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parent
exec((root/'test_browser.py').read_text().split('with sync_playwright() as p:')[0])
with tempfile.TemporaryDirectory() as td, sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/chromium' if Path('/usr/bin/chromium').exists() else None,args=['--no-sandbox'])
    page=b.new_page(viewport={'width':880,'height':576})
    snap=load_page(page)
    page.evaluate('()=>{window.__PIXEL_HUNTER__.setWeather("fog");window.__PIXEL_HUNTER__.setHour(6)}')
    page.wait_for_function('()=>window.__PIXEL_HUNTER__.snapshot().fog.activeCount>=28')
    page.wait_for_function('()=>{let s=window.__PIXEL_HUNTER__.snapshot();return s.fog.monsters.some(m=>Math.hypot(m.x-s.x,m.y-s.y)<67)}')
    for i in range(52):
        if i==4: page.keyboard.down('q')
        if i==14: page.keyboard.down('s')
        if i==30: page.keyboard.up('q')
        if i==40: page.keyboard.up('s')
        page.screenshot(path=f'{td}/frame-{i:03}.png')
        page.wait_for_timeout(65)
    print('Recorded actual browser frames, repelled',snap()['fog']['repelled'])
    b.close()
    subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-framerate','10','-i',f'{td}/frame-%03d.png','-c:v','libx264','-pix_fmt','yuv420p','-movflags','+faststart',str(root/'fog-demo.mp4')],check=True)
