from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image
import io,base64,re,mimetypes,os
root=Path(__file__).resolve().parent

def data_url(name):
    b=(root/name).read_bytes()
    return 'data:'+mimetypes.guess_type(name)[0]+';base64,'+base64.b64encode(b).decode()

def load_page(page):
    # Exercise the exact packaged HTML/JS/PNG bytes. Only substitute local image URLs
    # for data URLs to make the test runnable even in network-restricted environments.
    html=re.sub(r'<script src="(?:world|weather|fog|architecture|expedition|population|expedition-world|radio|game)\.js\?v=7"></script>','',(root/'index.html').read_text())
    html=re.sub(r'src="(assets/[^" ]+)"',lambda m:'src="'+data_url(m.group(1))+'"',html)
    paths=['assets/hunter_layers.png']+['assets/run_v2_layers_%02d.png'%i for i in range(20)]
    import json
    js=(root/'game.js').read_text().replace('im.src=path','im.src=window.__testAssetURLs[path]||path')
    page.set_content(html)
    page.evaluate('(x)=>{window.__testAssetURLs=x}',{n:data_url(n) for n in paths})
    page.add_script_tag(content=(root/'world.js').read_text())
    page.add_script_tag(content=(root/'weather.js').read_text())
    page.add_script_tag(content=(root/'fog.js').read_text())
    page.add_script_tag(content=(root/'architecture.js').read_text())
    page.add_script_tag(content=(root/'expedition.js').read_text())
    page.add_script_tag(content=(root/'population.js').read_text())
    page.add_script_tag(content=(root/'expedition-world.js').read_text())
    page.add_script_tag(content=(root/'radio.js').read_text())
    page.evaluate('window.__PIXEL_SANDBOX__=true')
    page.add_script_tag(content=js)
    page.wait_for_function('window.__PIXEL_HUNTER__?.snapshot().ready && window.__PIXEL_HUNTER__.snapshot().drawCount===49')
    return lambda:page.evaluate('window.__PIXEL_HUNTER__.snapshot()')

with sync_playwright() as p:
    options={'args':['--no-sandbox']}
    if os.path.exists('/usr/bin/chromium'): options['executable_path']='/usr/bin/chromium'
    b=p.chromium.launch(**options)
    page=b.new_page(viewport={'width':1100,'height':720}); errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    snap=load_page(page);print('idle',snap());assert snap()['assets']==21; assert snap()['scene']['types']>=35 and snap()['scene']['objects']>150 and snap()['visibleProps']>20
    proof=page.evaluate('''()=>{const w=world, m=w.models; const river=y=>770+Math.sin(y/83)*24; const ctx={drawImage(){},fillRect(){}};let called=0;w.render(ctx,{x:0,y:0},1000,680,{y:340},()=>{called++});return {allModelsOccupied:Object.values(m).every(a=>a.count>0&&a.h>1),cabin:w.blocked(357,291),water:w.blocked(river(300),300),bridge:!w.blocked(river(440),440),drawOnce:called===1}}''');assert all(proof.values()),proof;print('PASS scene voxel occupancy, cabin/river collisions, bridge and ordered player draw',proof)
    page.screenshot(path=str(root/'forest-spawn.png'))
    base=snap();page.wait_for_timeout(350);after=snap();assert after['water']['flowOffset']>base['water']['flowOffset'] and after['weather']['cloudX']>base['weather']['cloudX']
    assert base['scene']['treeVariants']>=9 and base['weather']['cloudModels']==5
    for mode,hour in [('clear',12),('overcast',12),('rain',16),('storm',23),('fog',6)]:
        page.evaluate('([m,h])=>{window.__PIXEL_HUNTER__.setWeather(m);window.__PIXEL_HUNTER__.setHour(h);window.__PIXEL_HUNTER__.setPosition(590,435)}',[mode,hour]);page.wait_for_timeout(650 if mode in ('rain','storm') else 180)
        s=snap();assert s['weather']['weather']==mode and abs(s['weather']['hour']-hour)<.001
        if mode in ('rain','storm'):assert s['weather']['rain']>.5 and s['water']['wetness']>.2
        page.screenshot(path=str(root/f'weather-{mode}.png'))
    # Test the actual public controls and visual (not merely state) change.
    from PIL import ImageChops, ImageStat
    clear=Image.open(root/'weather-clear.png').convert('RGB');night=Image.open(root/'weather-storm.png').convert('RGB')
    assert sum(ImageStat.Stat(ImageChops.difference(clear,night)).mean)>40
    page.locator('#weather').select_option('rain');page.locator('#daytime').select_option('23');page.wait_for_timeout(250);assert snap()['weather']['mode']=='rain' and snap()['weather']['hour']==23
    assert page.evaluate('()=>{let r=770+Math.sin(440/83)*24;return Array.from({length:51},(_,i)=>r-25+i).every(x=>!world.blocked(x,440))}')
    page.evaluate('()=>{window.__PIXEL_HUNTER__.setWeather("clear");window.__PIXEL_HUNTER__.setHour(12);window.__PIXEL_HUNTER__.setPosition(500,340)}');page.wait_for_timeout(100)
    print('PASS flowing water, 5 weather modes, day/night, cloud drift and unchanged movement')
    page.keyboard.down('d');page.wait_for_timeout(700);s=snap();print('run',s);assert s['x']>540 and s['moving'] and s['drawCount']==56
    frames=[]
    for i in range(16):
        page.wait_for_timeout(45);frames.append(Image.open(io.BytesIO(page.screenshot())).convert('RGB').resize((880,576)))
    page.keyboard.up('d');page.wait_for_timeout(180);assert not snap()['moving']
    page.locator('#reset').click();page.wait_for_timeout(80);r=page.locator('#screen').bounding_box();page.mouse.click(r['x']+r['width']*.6,r['y']+r['height']*.7);page.wait_for_timeout(650);print('pointer',snap());assert snap()['travel']>30
    page.screenshot(path=str(root/'game-preview.png'));frames[0].save(root/'game-run.gif',save_all=True,append_images=frames[1:],duration=85,loop=0)
    page.locator('#inspect').click();page.locator('#cycle').click();page.wait_for_timeout(130);assert snap()['inspection'] and snap()['drawCount']==56
    phone=b.new_page(viewport={'width':844,'height':390},is_mobile=True,has_touch=True);ms=load_page(phone);r=phone.locator('#screen').bounding_box();phone.touchscreen.tap(r['x']+r['width']*.6,r['y']+r['height']*.7);phone.wait_for_timeout(600);print('mobile',r,ms());assert ms()['travel']>25
    phone.screenshot(path=str(root/'game-mobile.png'))
    # Real fog UI, moving silhouettes, push back and recover, then fog-free ground.
    page.locator('#inspect').click();page.locator('#reset').click()
    page.locator('#weather').select_option('fog');page.locator('#daytime').select_option('6')
    page.wait_for_function('window.__PIXEL_HUNTER__.snapshot().fog.activeCount>=28',timeout=20000)
    page.wait_for_function('()=>{let s=window.__PIXEL_HUNTER__.snapshot();return s.fog.monsters.some(m=>Math.hypot(m.x-s.x,m.y-s.y)<67)}')
    first=snap();assert first['fog']['allInFog'];page.screenshot(path=str(root/'fog-hunt.png'))
    page.locator('#repel').click();page.wait_for_function('window.__PIXEL_HUNTER__.snapshot().fog.repelled>0')
    struck=snap()['fog'];assert struck['stamina']<100 and struck['staggered']>0
    ids=[m['id'] for m in struck['monsters'] if m['state']=='staggered'];page.screenshot(path=str(root/'fog-repel.png'))
    page.evaluate('window.__PIXEL_HUNTER__.setPosition(500,225)')
    page.wait_for_function('(ids)=>{const f=window.__PIXEL_HUNTER__.snapshot().fog;return f.returns>0&&f.monsters.some(m=>ids.includes(m.id)&&m.state==="hunting"&&m.stumbles>0)}',arg=ids,timeout=15000)
    page.evaluate('window.__PIXEL_HUNTER__.setPosition(65,340)');page.wait_for_timeout(400);safe=snap()['fog'];assert safe['density']<.43 and safe['allInFog'];page.screenshot(path=str(root/'fog-boundary.png'))
    page.wait_for_timeout(800);assert snap()['fog']['health']==safe['health']
    page.evaluate('window.__PIXEL_HUNTER__.setWeather("clear")');page.wait_for_function('window.__PIXEL_HUNTER__.snapshot().fog.activeCount===0')
    phone.locator('#reset').click();phone.locator('#weather').select_option('fog');phone.wait_for_function('window.__PIXEL_HUNTER__.snapshot().fog.activeCount>=28',timeout=20000)
    phone.wait_for_function('()=>{let s=window.__PIXEL_HUNTER__.snapshot();return s.fog.monsters.some(m=>Math.hypot(m.x-s.x,m.y-s.y)<67)}')
    phone.locator('#repel').tap();phone.wait_for_function('window.__PIXEL_HUNTER__.snapshot().fog.repelled>0');phone.screenshot(path=str(root/'fog-mobile.png'))
    assert ms()['fog']['allInFog'];print('PASS fog desktop/touch: repulse, recovery same ID, safe outside fog, weather clears monsters')
    assert not errors,errors
    b.close();print('PASS desktop: original 21 atlases, keyboard, pointer, idle/run, reset, inspection; mobile touch')
