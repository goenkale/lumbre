/** Prueba opcional de extremo a extremo con Playwright. Ejecutar tras npm run build. */
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {resolve}=require('node:path');
const {pathToFileURL}=require('node:url');
const journey=require('./journey.json');
const aurora=require('./aurora.json');

(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
  const errors=[];
  try {
    for(const portable of [false,true]){
      const width=portable?390:1366, height=portable?844:768;
      const page=await browser.newPage({viewport:{width,height},hasTouch:portable,isMobile:portable,reducedMotion:'reduce'});
      page.setDefaultTimeout(7500);
      page.on('pageerror',err=>errors.push(err.message));
      page.on('requestfailed',r=>errors.push(r.url().slice(0,120)));
      page.on('request',r=>{if(/^https?:\/\//.test(r.url()))errors.push(r.url().slice(0,120))});
      const target=portable?'dist/Lumbre.html':'index.html';
      const selector=(act,index)=>'[data-act="'+act+'"]'+(Number.isInteger(index)?'[data-index="'+index+'"]':'');
      const press=async(act,index)=>{
        const scope=await page.locator('dialog[open]').count()?page.locator('dialog[open]'):page;
        const btn=scope.locator(selector(act,index)).first();
        if(portable)await btn.tap();
        else await btn.click();
      };
      const phase=async()=>page.locator('#modal').getAttribute('data-view');
      const save=()=>page.evaluate(()=>localStorage.getItem('lumbre.valle.v1'));
      const verifyReload=async()=>{
        const before=await save();
        await page.reload();
        assert.equal(await save(),before);
      };
      await page.goto(pathToFileURL(resolve(__dirname,'..',target)).href);
      await page.evaluate(()=>document.fonts.ready);
      assert.equal(await page.locator('.member').count(),4);
      assert.equal(await page.locator('.card').count(),4);
      assert.equal(await page.evaluate(()=>document.body.scrollWidth),width);
      assert.ok(await page.locator('.embark').evaluate(b=>b.getBoundingClientRect().bottom<=innerHeight));
      await press('sound'); await press('sound');
      await press('guide'); await press('goal'); await press('close');
      await press('stock'); await press('close');
      await press('menu'); await press('new'); await press('level',1);
      await page.locator('#seed').fill('LUMBRE');
      await press('start');
      if(!portable) {
        await page.locator(selector('member',0)).dragTo(page.locator(selector('place',0)));
        assert.equal(await page.locator('.token').count(),1);
        await press('remove',0);
      }
      await press('card',2);await press('send',2);
      await verifyReload();
      await press('reset');
      for(const [idx,[plan,option,camp]] of journey.entries()){
        for(const loc of plan)await press('place',loc);
        assert.equal(await page.locator('.token').count(),4);
        await press('embark');
        if(idx===0)await verifyReload();
        assert.equal(await phase(),'event');
        await press('choose',option);
        if(idx===1)await verifyReload();
        assert.equal(await phase(),'camp');
        if(!['fire','rest'].includes(camp))await press('crafts');
        const btn=page.locator('[data-key="'+camp+'"]');
        if(portable)await btn.tap();else await btn.click();
      }
      assert.equal(await phase(),'end');
      assert.equal(await page.locator('#dialog-title').innerText(),'El clan está a salvo');
      await verifyReload();
      await press('history');
      assert.equal(await page.locator('details').count(),journey.length);
      await press('embark');await press('again');
      assert.equal(await page.locator('.token').count(),0);
      assert.equal(JSON.parse(await save()).phase,'plan');
      console.log(target+' · victoria en siete días, recarga y diario correctos');
      // Restore the in-progress valley at precisely the same point after visiting the fjord.
      await press('place',0);
      const valley=await save();
      const switchTo=async key=>{
        await press('journeys');
        const btn=page.locator('[data-act="travel"][data-key="'+key+'"]');
        if(portable)await btn.tap();else await btn.click();
      };
      await press('sound');
      await switchTo('aurora');
      assert.equal(await page.locator('#title').innerText(),'Bajo la aurora');
      assert.equal(await page.locator('.print').count(),2);
      await press('goal');await press('close');
      await press('menu');await press('new');
      await page.locator('#seed').fill('AURORA');await press('start');
      const polarSave=()=>page.evaluate(()=>localStorage.getItem('lumbre.aurora.v1'));
      await press('place',1);await press('place',3);await press('undo');
      assert.equal(await page.locator('.token').count(),1);
      await press('stock');assert.ok(await page.locator('.forecast').isVisible());await press('close');
      await press('reset');
      if(portable)await press('undo');else await page.keyboard.press('Control+z');
      assert.equal(await page.locator('.token').count(),1);
      await press('reset');
      for(const [idx,[plan,option,camp]] of aurora.entries()){
        for(const loc of plan)await press('place',loc);
        await press('embark');
        assert.equal(await phase(),'event');
        if(idx===0){
          await press('close');
          const pending=await polarSave();
          await switchTo('valle');
          assert.equal(await save(),valley);
          assert.equal(await page.locator('.token').count(),1);
          await switchTo('aurora');
          await press('close');await press('sound');await press('embark');
          await page.reload();
          assert.equal(await phase(),'event');
          assert.equal(await polarSave(),pending);
        }
        await press('choose',option);
        assert.equal(await phase(),'camp');
        if(['nets','salve','rescue'].includes(camp)){
          await press('rescue');
          assert.equal(await phase(),'rescue');
          if(idx===0){
            await press('embark');
            assert.equal(await phase(),'camp');
            await press('rescue');
          }
        } else if(camp!=='rest')await press('crafts');
        const btn=page.locator('[data-key="'+camp+'"]');
        if(portable)await btn.tap();else await btn.click();
      }
      assert.equal(await phase(),'end');
      assert.equal(JSON.parse(await polarSave()).phase,'won');
      assert.equal(await page.locator('.won-marks>span').count(),3);
      await press('journeys');
      assert.equal(await page.locator('.trophy.earned').count(),3);
      assert.match(await page.locator('dialog').textContent(),/Travesía en 6 días/);
      assert.equal(await save(),valley);
      console.log(target+' · tres familias rescatadas en seis días, cambio de aventura y deshacer correctos');
      await page.close();
    }
    assert.deepEqual(errors,[]);
  } finally {await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
