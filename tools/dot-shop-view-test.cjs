// Exercise only view transitions with a placeholder and synthetic shopping data.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const path = require('node:path');
(async()=>{
  const browser=await chromium.launch();
  try {
    const page=await (await browser.newContext({serviceWorkers:'block'})).newPage();
    await page.route(/^https?:/,route=>route.abort());
    await page.goto(pathToFileURL(path.resolve(__dirname,'../index.html')).href);
    const states=await page.evaluate(async()=>{
      S.onb=true;
      $('sheetRoot').replaceChildren();
      $('modalRoot').replaceChildren();
      tab='more';setView='shopShare';render();
      const show=()=>{$('sheetRoot').innerHTML='<div id="dtTok">Platzhalter</div>'};
      const closed=()=>!$('sheetRoot').childElementCount;
      const results=[];
      show();shopModeOn();results.push(closed());shopModeOff();
      setView='shopShare';render();
      show();setView=null;render();results.push(closed());
      setView='shopShare';render();
      show();window.dispatchEvent(new Event('pagehide'));results.push(closed());
      show();S.pin='placeholder';lock();results.push(closed());
      $('lockRoot').replaceChildren();S.pin='';
      // Delay a harmless render across leaving and returning to the same view.
      const view=dotShopViewId;
      const delayed=Promise.resolve().then(()=>dotShopShowToken('Platzhalter',view));
      setView=null;render();setView='shopShare';render();
      await delayed;results.push(view!==dotShopViewId&&closed());
      const items=[{id:'pear',done:false}];
      dotShopApply(items,[true,false,true].map((done,i)=>({
        id:String(i),grant_id:'fixture',op:'set_done',item_id:'pear',done
      })),{},'fixture');
      results.push(items[0].done);
      return results;
    });
    assert.deepEqual(states,[true,true,true,true,true,true]);
    console.log('Shopping UI: 6 functional checks passed');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
