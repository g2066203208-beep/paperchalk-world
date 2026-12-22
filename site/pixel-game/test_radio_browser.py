from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image
import base64,re,mimetypes,os
root=Path(__file__).resolve().parent

def load(page):
    html=re.sub(r'<script src="(?:world|weather|fog|architecture|expedition|population|expedition-world|radio|game)\.js\?v=7"></script>','',(root/'index.html').read_text())
    def data(n): return 'data:'+mimetypes.guess_type(n)[0]+';base64,'+base64.b64encode((root/n).read_bytes()).decode()
    html=re.sub(r'src="(assets/[^" ]+)"',lambda m:'src="'+data(m.group(1))+'"',html)
    page.set_content(html);page.evaluate('(a)=>window.__testAssetURLs=a',{n:data(n) for n in ['assets/hunter_layers.png']+['assets/run_v2_layers_%02d.png'%i for i in range(20)]})
    for n in ['world.js','weather.js','fog.js','architecture.js','expedition.js','population.js','expedition-world.js','radio.js','game.js']:
        js=(root/n).read_text().replace('im.src=path','im.src=window.__testAssetURLs[path]||path').replace('crypto.getRandomValues(new Uint32Array(1))[0]','1647320') if n=='game.js' else (root/n).read_text()
        page.add_script_tag(content=js)
    page.wait_for_function('window.__PIXEL_HUNTER__?.snapshot().ready',timeout=45000)
    return lambda:page.evaluate('window.__PIXEL_HUNTER__.snapshot()')

with sync_playwright() as p:
    opts={'args':['--no-sandbox']}
    if os.path.exists('/usr/bin/chromium'):opts['executable_path']='/usr/bin/chromium'
    b=p.chromium.launch(**opts);page=b.new_page(viewport={'width':1100,'height':720});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    snap=load(page);assert snap()['expedition']['stage']==1 and snap()['scene']['dimensions']==[1680,2880];assert snap()['radio']['stage']==0
    page.locator('#radio-open').click();page.locator('[data-tx=contact]').click();page.wait_for_function('window.__PIXEL_HUNTER__.snapshot().radio.reported>=1');s=snap();assert all('truth' not in a for a in s['radio']['reports']);assert page.locator('#radio-log .radio-msg').count()>=2
    page.screenshot(path=str(root/'v06-contact.png'))
    page.locator('#radio-close').click();page.locator('#map-open').click();page.screenshot(path=str(root/'v06-map.png'));page.locator('#map-close').click()
    page.locator('#radio-open').click();page.wait_for_function('window.__PIXEL_HUNTER__.snapshot().radio.cooldown<.02');page.locator('[data-tx=claim]').click();rect=page.locator('#map-canvas').bounding_box();page.mouse.click(rect['x']+rect['width']*.7,rect['y']+rect['height']*.17);page.locator('#map-send').click();assert not page.locator('#map-dialog').is_visible();assert any(a['kind']=='position' and a['status']=='pending' for a in snap()['radio']['reports']);assert page.locator('#radio-channel').input_value()=='2'
    page.wait_for_function('window.__PIXEL_HUNTER__.snapshot().radio.cooldown<.02');page.locator('[data-tx=rally]').click();assert snap()['radio']['base'] is not None and snap()['radio']['orders']>0;page.screenshot(path=str(root/'v06-rally.png'))
    # Real keyboard movement while communications are open; radio is not a pause menu.
    x=snap()['travel'];page.keyboard.down('d');page.wait_for_timeout(450);page.keyboard.up('d');assert snap()['travel']>x+15
    page.locator('#radio-power').click();assert not snap()['radio']['on'];page.locator('#radio-power').click();assert snap()['radio']['on']
    # Advance the simulation clock for QA, not a player-facing cheat. Then exercise actual late-stage fog render and fake reports.
    page.locator('#radio-close').click();page.evaluate('''()=>{for(let i=0;i<1510;i++)radio.advance(player,.1,fog);atmosphere.setWeather('fog',true);atmosphere.setHour(6);const y=340;window.__PIXEL_HUNTER__.setPosition(expedition.map.road(y),y)}''');page.wait_for_function('window.__PIXEL_HUNTER__.snapshot().fog.activeCount>=5');page.wait_for_function('window.__PIXEL_HUNTER__.snapshot().fog.monsters.some(m=>m.disguised)');assert snap()['fog']['allInFog'];page.locator('#radio-open').click();page.locator('#radio-channel').select_option('1');page.wait_for_function('window.__PIXEL_HUNTER__.snapshot().radio.cooldown<.02');page.locator('[data-tx=contact]').click();page.wait_for_function('radio.snapshot(true).reports.some(r=>r.kind==="report"&&!r.truth)');page.screenshot(path=str(root/'v06-mimic.png'))
    assert not errors,errors
    phone=b.new_page(viewport={'width':844,'height':390},has_touch=True,is_mobile=True);mobile_errors=[];phone.on('pageerror',lambda e:mobile_errors.append(str(e)));ms=load(phone);phone.locator('#radio-open').tap();phone.locator('[data-tx=sos]').tap();assert ms()['radio']['reported']>0;panel=phone.locator('#radio-panel').bounding_box();assert panel['x']>=0 and panel['y']>=0 and panel['x']+panel['width']<=844 and panel['y']+panel['height']<=390;phone.screenshot(path=str(root/'v06-mobile.png'));assert not mobile_errors,mobile_errors
    b.close();print('PASS V06 real UI desktop and mobile: contact, map reports, selected claim, rally orders, movement during communication, on/off, late mimic, no truth leakage')
