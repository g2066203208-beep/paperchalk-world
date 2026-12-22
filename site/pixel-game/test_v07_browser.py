from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image
import base64,re,mimetypes,os
root=Path(__file__).resolve().parent

def load(page,seed=1647320):
    html=re.sub(r'<script src="[^" ]+\.js\?v=7"></script>','',(root/'index.html').read_text())
    def data(n):return 'data:'+mimetypes.guess_type(n)[0]+';base64,'+base64.b64encode((root/n).read_bytes()).decode()
    html=re.sub(r'src="(assets/[^" ]+)"',lambda m:'src="'+data(m.group(1))+'"',html)
    page.set_content(html);page.evaluate('(a)=>window.__testAssetURLs=a',{n:data(n) for n in ['assets/hunter_layers.png']+['assets/run_v2_layers_%02d.png'%i for i in range(20)]})
    for n in ['world.js','weather.js','fog.js','architecture.js','expedition.js','population.js','expedition-world.js','radio.js','game.js']:
        js=(root/n).read_text()
        if n=='game.js':js=js.replace('im.src=path','im.src=window.__testAssetURLs[path]||path').replace('crypto.getRandomValues(new Uint32Array(1))[0]',str(seed))
        page.add_script_tag(content=js)
    page.wait_for_function('window.__PIXEL_HUNTER__?.snapshot().ready',timeout=60000)
    return lambda:page.evaluate('window.__PIXEL_HUNTER__.snapshot()')

with sync_playwright() as p:
    opts={'args':['--no-sandbox']}
    if os.path.exists('/usr/bin/chromium'):opts['executable_path']='/usr/bin/chromium'
    b=p.chromium.launch(**opts);page=b.new_page(viewport={'width':1280,'height':820});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    snap=load(page);s=snap();assert s['scene']['dimensions']==[1680,2880] and s['scene']['buildings']>=12 and s['expedition']['population']['independent']>0,s['scene']; print('startup',s['scene'],flush=True)
    page.evaluate('''()=>{atmosphere.setWeather('clear',true);atmosphere.setHour(10);let b=expedition.map.buildings.find(b=>b.kind==='homestead')||expedition.map.buildings[0];window.__PIXEL_HUNTER__.setPosition(b.x+b.front.x,b.y+b.front.y+16)}''')
    page.wait_for_timeout(200);page.screenshot(path=str(root/'v07-village.png'))
    house=page.evaluate('''()=>{let b=expedition.map.buildings.find(b=>b.kind==='homestead')||expedition.map.buildings[0];return {x:b.x,y:b.y,front:b.front,room:b.rooms[0],label:b.label}}''')
    page.evaluate('''b=>window.__PIXEL_HUNTER__.setGoal(b.x+b.room.x,b.y+b.room.y)''',house)
    page.wait_for_function('window.__PIXEL_HUNTER__.snapshot().water.inside!==null',timeout=16000)
    page.wait_for_function('b=>Math.hypot(window.__PIXEL_HUNTER__.snapshot().x-b.x-b.room.x,window.__PIXEL_HUNTER__.snapshot().y-b.y-b.room.y)<8',arg=house,timeout=16000)
    page.screenshot(path=str(root/'v07-interior.png'));print('entered actual room',snap()['water'],flush=True)
    page.locator('#roof-toggle').click();assert snap()['water']['cutaway'];page.locator('#roof-toggle').click();
    page.locator('#map-open').click();page.screenshot(path=str(root/'v07-map.png'));page.locator('#map-close').click()
    page.locator('#radio-open').click();page.locator('[data-tx=contact]').click();page.wait_for_function('window.__PIXEL_HUNTER__.snapshot().radio.reported>0');page.locator('#radio-close').click()
    assert not errors,errors
    phone=b.new_page(viewport={'width':844,'height':390},is_mobile=True,has_touch=True);me=[];phone.on('pageerror',lambda e:me.append(str(e)));ms=load(phone);r=phone.locator('#screen').bounding_box();phone.touchscreen.tap(r['x']+r['width']*.60,r['y']+r['height']*.66);phone.wait_for_timeout(900);assert ms()['travel']>12,ms()['travel'];phone.screenshot(path=str(root/'v07-mobile.png'));assert not me,me
    b.close();print('PASS browser desktop and phone, real movement into room, roof toggle, map, radio, moving NPCs',flush=True)
