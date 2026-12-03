import { chromium } from 'playwright';
import assert from 'node:assert/strict';
const url=process.argv[2];
assert.ok(url,'Provide V5 URL');
const browser=await chromium.launch({headless:true});
try {
  for(const mobile of [false,true]){
    const page=await browser.newPage({viewport:mobile?{width:844,height:390}:{width:1280,height:720},hasTouch:mobile,isMobile:mobile});
    const errors=[],statuses=new Map();
    page.on('pageerror',e=>errors.push(e.message));
    page.on('response',r=>statuses.set(new URL(r.url()).pathname.split('/').pop(),r.status()));
    const response=await page.goto(url,{waitUntil:'load',timeout:60000});
    assert.equal(response.status(),200);
    await page.waitForFunction(()=>window.ready===true && window.Game?.stats?.depth?.visible>0,{},{timeout:90000});
    for(const f of ['physics.js','scene.js','runtime.js']) assert.equal(statuses.get(f),200,f);
    await page.evaluate(()=>{Game.setPaused(true);Game.tick(1/60,10)});
    const move=async n=>{await page.keyboard.down('d');await page.evaluate(n=>Game.tick(1/60,n),n);await page.keyboard.up('d');await page.evaluate(()=>Game.tick(1/60,10))};
    await move(120);
    const closed=await page.evaluate(()=>Game.player.x);
    await page.keyboard.press('e');
    await page.evaluate(()=>Game.tick(1/60,60));
    await move(100);
    const state=await page.evaluate(()=>({x:Game.player.x,overlap:Game.collisions.length,visible:Game.stats.depth.visible}));
    assert.ok(state.x>closed+1,'Door must permit traversal after opening');
    assert.equal(state.overlap,0);
    assert.deepEqual(errors,[]);
    console.log(JSON.stringify({url,mobile,closed,...state,scripts:[...statuses]}));
    await page.close();
  }
} finally {await browser.close();}
