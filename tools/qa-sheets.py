#!/usr/bin/env python3
"""Regression v650: Kopfzeile (Abbrechen/Titel/Sichern) von Sheets darf nicht unter der Statusleiste liegen.
Playwright kann env(safe-area-inset-top) nicht setzen, darum wird es im CSS durch 59px (iPhone mit Dynamic Island) ersetzt.
Aufruf: python3 tools/qa-sheets.py"""
import asyncio,os,sys
from playwright.async_api import async_playwright
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));TOP=59
OPEN={'Abo bearbeiten':"openAbo(null,'abo')",'Vertrag bearbeiten':"openAbo(null,'vertrag')",'Vertrag (Planen)':"openContract(-1)"}
async def main():
  bad=0
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path=next((x for x in [os.environ.get('CHROME'),'/opt/pw-browsers/chromium'] if x and os.path.exists(x)),None),args=['--no-sandbox'])
    for W,H in [(390,844),(375,667)]:
      pg=await b.new_page(viewport={'width':W,'height':H},has_touch=True,is_mobile=True)
      css=open(os.path.join(ROOT,'css','app.css')).read().replace('env(safe-area-inset-top,0px)',f'{TOP}px').replace('env(safe-area-inset-top)',f'{TOP}px')
      await pg.route('**/css/app.css*',lambda r:r.fulfill(body=css,content_type='text/css'))
      await pg.goto('file://'+ROOT+'/index.html');await pg.wait_for_timeout(1200)
      try: await pg.click('text=Überspringen',timeout=1500)
      except: pass
      for n,js in OPEN.items():
        await pg.evaluate("()=>{"+js+";const sb=document.querySelector('#sheetRoot .sheet-b');if(sb){const d=document.createElement('div');d.style.height='2000px';sb.appendChild(d)}}")
        await pg.wait_for_timeout(600)
        r=await pg.evaluate("(top)=>{const h=document.querySelector('#sheetRoot .sheet-h');if(!h)return 'kein Sheet';const t=h.getBoundingClientRect().top;return t>=top-0.5?'ok':'Kopfzeile bei y='+t.toFixed(0)+' unter Statusleiste ('+top+'px)'}",TOP)
        await pg.evaluate("()=>{$('sheetRoot').innerHTML=''}")
        if r!='ok': bad+=1;print(f'FEHLER [{W}x{H}] {n}: {r}')
      await pg.close()
    await b.close()
  print('qa-sheets:','FEHLER' if bad else 'ok');sys.exit(1 if bad else 0)
asyncio.run(main())
