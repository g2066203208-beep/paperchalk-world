from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image
import base64,io
root=Path(__file__).resolve().parent
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-dev-shm-usage']);page=b.new_page(viewport={'width':960,'height':540},device_scale_factor=1)
 html=(root/'index.html').read_text().replace('<script type="module" src="./game.js?v=2"></script>','');js=(root/'game.js').read_text()
 for n in ('arena.png','rig.png'):js=js.replace('./'+n,'data:image/png;base64,'+base64.b64encode((root/n).read_bytes()).decode())
 js=js.replace("fetch('./rig.json').then(r=>{if(!r.ok)throw Error('角色骨骼数据加载失败');return r.json()})",'Promise.resolve('+ (root/'rig.json').read_text()+')')
 page.set_content(html);page.evaluate('(async()=>{'+js+'})()');page.wait_for_function('window.__FRONTIER__.snapshot().loaded')
 frames=[]
 def record(n):
  for i in range(n):
   page.wait_for_timeout(65);frames.append(Image.open(io.BytesIO(page.screenshot())).convert('RGB'))
 page.mouse.click(660,350);record(10)
 page.mouse.move(280,230);record(8)
 page.mouse.down();record(12);page.mouse.up()
 page.mouse.move(720,155);record(6)
 page.mouse.down();record(12);page.mouse.up();record(5)

 b.close()
 frames[0].save(root/'mouse-arm.gif',save_all=True,append_images=frames[1:],duration=100,loop=0,optimize=True)
 print('Recorded',len(frames),'browser frames')
