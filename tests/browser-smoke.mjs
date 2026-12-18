// Optional real-browser regression. Run locally after installing Playwright & Chromium.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import http from 'node:http';
import {once} from 'node:events';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
const {chromium}=createRequire(import.meta.url)('playwright');
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const mime={'.html':'text/html','.css':'text/css','.js':'text/javascript','.svg':'image/svg+xml','.png':'image/png','.webmanifest':'application/manifest+json'};
const server=http.createServer(async(req,res)=>{
  try{
    const name=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
    const file=path.resolve(root,'.'+(name==='/'?'/index.html':name));
    if(!file.startsWith(root+path.sep))throw Error('not found');
    const bytes=await fs.readFile(file);
    res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});
    res.end(bytes);
  }catch{res.writeHead(404);res.end();}
});
server.listen(0,'127.0.0.1');await once(server,'listening');
let browser;
try{
  browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_BIN?{executablePath:process.env.CHROMIUM_BIN}:{})});
  const page=await browser.newPage({viewport:{width:1366,height:936},acceptDownloads:true});
  const errors=[];page.on('pageerror',e=>errors.push(String(e)));
  await page.goto('http://127.0.0.1:'+server.address().port);
  const stage=page.locator('#preview-stage');
  await stage.locator('.sheet-card svg').first().waitFor();
  const update=async action=>{
    const old=await stage.getAttribute('data-render-key');
    await action();
    await page.waitForFunction(old=>document.getElementById('preview-stage').dataset.renderKey!==old,old);
    await stage.locator('.sheet-card svg').first().waitFor();
  };
  assert(await page.locator('#panel-main').isVisible());
  // The dropdown must inherit the real palette, not a dark fallback.
  await page.click('#btn-theme');await page.click('#btn-top-download');
  assert.equal(await page.locator('html').getAttribute('data-theme'),'dark');
  const contrast=await page.locator('#download-dropdown').evaluate(menu=>{
    const rgb=s=>s.match(/[\d.]+/g).slice(0,3).map(Number);
    const luminance=a=>a.map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((sum,v,i)=>sum+v*[.2126,.7152,.0722][i],0);
    const fgbg=el=>{
      let ancestor=el,bg;
      while(ancestor){
        const cs=getComputedStyle(ancestor);
        if(cs.backgroundColor!=='rgba(0, 0, 0, 0)'&&cs.backgroundColor!=='transparent'){bg=cs.backgroundColor;break;}
        ancestor=ancestor.parentElement;
      }
      const a=luminance(rgb(getComputedStyle(el).color)),b=luminance(rgb(bg));
      return (Math.max(a,b)+.05)/(Math.min(a,b)+.05);
    };
    return [...menu.querySelectorAll('strong,.dl-item span,.dl-sublabel,#sel-top-dpi,.dl-all,.dl-go,.dl-others span,.dl-mini')].map(fgbg);
  });
  assert(contrast.every(r=>r>=4.5),JSON.stringify(contrast));
  await page.keyboard.press('Escape');await page.click('#btn-theme');
  await update(()=>page.fill('#inp-text','R'));
  await update(()=>page.locator('#chk-number-arrows').check());
  assert.equal(await stage.locator('.arrow-number').count(),4);
  await update(()=>page.locator('#sel-help-quick').selectOption('none'));
  assert.equal(await stage.locator('.arrow-number').count(),0);
  assert(await page.locator('#chk-number-arrows').isDisabled());
  await update(()=>page.locator('#sel-help-quick').selectOption('progressive'));
  assert.equal(await stage.locator('.arrow-number').count(),4);
  await update(()=>page.locator('#chk-number-arrows').uncheck());
  await page.click('#tab-customize');
  assert(await page.locator('#panel-customize').isVisible());
  assert(!(await page.locator('#panel-main').isVisible()));
  assert(await page.locator('#style-grid').isVisible());
  await page.click('#tab-advanced');assert(await page.locator('#panel-advanced').isVisible());
  await page.locator('#tab-advanced').press('Home');assert(await page.locator('#panel-main').isVisible());
  await page.locator('#sel-help-quick').selectOption('custom');
  assert(await page.locator('#panel-customize').isVisible());assert.equal(await page.locator('#sel-help-preset').inputValue(),'custom');
  await page.click('#tab-main');
  for(const key of ['sentence','abc','name']){
    await update(()=>page.click('[data-quick='+key+']'));
    assert(!(await page.locator('#guide-warning').isVisible()),key);
    assert.equal(await page.locator('[data-goal=trace-and-write]').getAttribute('aria-checked'),'true');
    assert.equal(await page.locator('#page-info').innerText(),'Página 1 de 1');
  }
  assert.equal(await page.locator('#inp-text').evaluate(el=>el.selectionEnd-el.selectionStart),5,'Name sample is selected');
  await update(()=>page.click('[data-quick=vowels]'));
  assert.match(await page.locator('#inp-text').inputValue(),/A E I O U/);
  await update(()=>page.click('[data-quick=name]'));
  const pdfPending=page.waitForEvent('download');
  await page.click('#btn-step-pdf');
  assert.match((await pdfPending).suggestedFilename(),/\.pdf$/i);
  assert(!(await page.locator('#modal-export').isVisible()));
  await page.click('#btn-step-more');
  assert(await page.locator('#modal-export').isVisible());
  await page.locator('[data-close=modal-export]').click();
  await update(()=>page.fill('#inp-text','Ana'));
  await page.click('#btn-save');
  await page.click('#btn-projects');
  // A new worksheet never deletes previously saved projects.
  await page.locator('#projects-list [data-open]').first().waitFor();
  page.once('dialog',d=>d.dismiss());
  await page.click('#btn-new-sheet');
  assert.equal(await page.locator('#inp-text').inputValue(),'Ana');
  page.once('dialog',d=>d.accept());
  await update(()=>page.click('#btn-new-sheet'));
  assert.equal(await page.locator('#inp-text').inputValue(),'María');
  await page.click('#btn-projects');
  await page.locator('#projects-list [data-open]').first().waitFor();
  await page.locator('[data-close=modal-projects]').click();
  await update(()=>page.click('[data-pm=coloring]'));
  assert.equal(await page.locator('#sel-decor-layout').inputValue(),'coloring');
  await page.click('#btn-batch');await page.fill('#batch-names','Ana\nMaría López');
  const pending=page.waitForEvent('download');await page.click('#batch-generate');
  const download=await pending;assert.equal(download.suggestedFilename(),'hojas-por-alumno.zip');
  await page.waitForFunction(()=>document.getElementById('batch-status').textContent.includes('2 PDF'));
  await page.click('#batch-close');
  assert.equal(await page.locator('#batch-names').inputValue(),'');
  await page.setViewportSize({width:390,height:844});
  await page.click('[data-tab=settings]');assert(await page.locator('#panel-customize').isVisible());
  assert(await page.locator('#style-grid').isVisible());
  await page.click('#tab-advanced');assert(await page.locator('#panel-advanced').isVisible());
  await page.click('[data-tab=editor]');assert(await page.locator('#panel-main').isVisible());
  await page.click('[data-tab=preview]');await stage.locator('.sheet-card svg').first().waitFor();
  assert.deepEqual(errors,[]);
  console.log('PASS real browser: desktop and mobile tabs, guides, one-page presets, coloring and student ZIP');
}finally{
  await browser?.close();server.close();
}
