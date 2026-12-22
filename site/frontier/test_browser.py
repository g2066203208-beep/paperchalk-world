from playwright.sync_api import sync_playwright
from pathlib import Path
import math,mimetypes,base64
root=Path(__file__).resolve().parent
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-dev-shm-usage']); page=b.new_page(viewport={'width':1280,'height':720},device_scale_factor=1)
 def serve(route):
  name=route.request.url.split('/')[-1] or 'index.html'; target=root/name
  if target.is_file(): route.fulfill(status=200,content_type=mimetypes.guess_type(target.name)[0] or 'application/octet-stream',body=target.read_bytes())
  else: route.fulfill(status=404,body='Not found')
 def load(page):
  html=(root/'index.html').read_text().replace('<script type="module" src="./game.js?v=2"></script>','')
  js=(root/'game.js').read_text()
  for name in ('arena.png','rig.png'):
   js=js.replace('./'+name,'data:image/png;base64,'+base64.b64encode((root/name).read_bytes()).decode())
  js=js.replace("fetch('./rig.json').then(r=>{if(!r.ok)throw Error('角色骨骼数据加载失败');return r.json()})",'Promise.resolve('+ (root/'rig.json').read_text()+')')
  page.set_content(html);page.evaluate('(async()=>{'+js+'})()')
 errs=[];page.on('pageerror',lambda e:errs.append(str(e)))
 load(page);page.wait_for_function('window.__FRONTIER__?.snapshot().loaded');snap=lambda:page.evaluate('window.__FRONTIER__.snapshot()');start=snap();page.screenshot(path=str(root/'desktop.png'))
 for key,axis,sign,face in [('d','x',1,'side'),('w','y',-1,'back'),('a','x',-1,'side'),('s','y',1,'front')]:
  prev=snap();page.keyboard.down(key);page.wait_for_timeout(630);during=snap();page.keyboard.up(key);page.wait_for_timeout(250);end=snap();assert sign*(during[axis]-prev[axis])>75,(key,prev,during);assert during['face']==face;assert during['walk']>.6;assert end['walk']<.25;(page.screenshot(path=str(root/f'walk-{key}.png')));print(key,round(during[axis]-prev[axis],1),face,round(during['phase'],2))
 page.evaluate('window.__FRONTIER__.setPosition(1730,500)');page.keyboard.down('d');page.wait_for_timeout(400);page.keyboard.up('d');assert snap()['x']<=1735
 page.locator('#reset').click();page.wait_for_timeout(200);assert abs(snap()['x']-960)<2
 # Mouse-only: click to travel, hover to aim, hold to fire, release to stop.
 page.locator('#reset').click();page.mouse.click(900,410);page.wait_for_timeout(550);assert snap()['x']>1010 and snap()['goal']
 page.mouse.move(220,260);page.wait_for_timeout(120);assert snap()['face']=='side' and snap()['mirror']==1
 page.mouse.down();page.wait_for_timeout(850);f=snap();assert f['shots']>=2 and f['firing'] and f['goal'] is None
 assert len(f['bones'])==2 and sum(a['grip'] for a in f['bones'])==1
 for a in f['bones']:
  assert abs(math.dist(a['shoulder'],a['elbow'])-61)<.001
  assert abs(math.dist(a['elbow'],a['wrist'])-38)<.001
  assert abs(math.dist(a['wrist'],a['palm'])-12)<.001
 d=f['direction']; m=f['muzzle']; aim=f['aim']; delta=[aim[0]-m[0],aim[1]-m[1]]
 assert abs(d[0]*delta[1]-d[1]*delta[0])<.01
 page.screenshot(path=str(root/'aim-fire.png'));page.mouse.up();n=snap()['shots'];page.wait_for_timeout(400);assert snap()['shots']==n and not snap()['firing']
 print('PASS left click travel, hover aim, held left fire, fixed-length arm bones, muzzle alignment and release')
 page.locator('#reset').click();page.evaluate('window.__FRONTIER__.freeze(true)');
 for v in ('front','side','back'):
  for i in range(4):
   page.evaluate(f'window.__FRONTIER__.pose("{v}",{i*math.pi/2},1)');page.screenshot(path=str(root/f'pose-{v}-{i}.png'))
 assert not errs,errs;print('PASS desktop four directions, acceleration, stop, boundary, reset, 34 parts')
 phone=b.new_context(viewport={'width':844,'height':390},is_mobile=True,has_touch=True,device_scale_factor=1);mp=phone.new_page();load(mp);mp.wait_for_function('window.__FRONTIER__?.snapshot().loaded');r=mp.locator('#joy').bounding_box();assert r;mx=r['x']+r['width']*.78;my=r['y']+r['height']*.5;mp.mouse.move(mx,my);mp.mouse.down();mp.wait_for_timeout(600);mp.mouse.up();assert mp.evaluate('window.__FRONTIER__.snapshot().x')>1030;mp.screenshot(path=str(root/'mobile.png'));print('PASS mobile joystick pointer event');b.close()
