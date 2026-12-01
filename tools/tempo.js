#!/usr/bin/env node
/* Tempo-Test: Musterdaten auf N Buchungen (Standard 5000, über 3 Jahre) aufblasen und Neuzeichnen je Ansicht messen.
   Aufruf: node tools/tempo.js [N]   Ausgabe: ms je Ansicht (Mittel aus 5 Läufen), Warnung ab 150 ms. Keine echten Daten. */
const pw=require('playwright'),path=require('path'),fs=require('fs');
const N=+(process.argv[2]||5000),URL='file://'+path.resolve(__dirname,'..')+'/index.html';
const exe=[process.env.CHROME,'/usr/bin/google-chrome','/opt/pw-browsers/chromium'].find(x=>x&&fs.existsSync(x));
(async()=>{const b=await pw.chromium.launch(exe?{executablePath:exe}:{});const p=await b.newPage({viewport:{width:390,height:844}});
  await p.route(/^https?:/,r=>r.abort());await p.goto(URL);await p.waitForFunction(()=>typeof S=='object'&&typeof render=='function');
  const r=await p.evaluate(n=>{const base=S.exp.filter(e=>!e.corr&&e.type=='out'),T=Date.now(),Y3=3*365*864e5;let i=0;
    while(S.exp.length<n){const e=Object.assign({},base[i++%base.length]);e.id='tempo'+i;e.t=T-Math.random()*Y3;S.exp.push(e)}
    S.since=T-Y3;DV++;const o={_n:S.exp.length};
    for(const [l,t,x] of [['Heute','dash',''],['Buchungen','list',''],['Kalender','cal',''],['Planen','wish',"wishV='Monat'"],['Rückblick','rep',"repV='Monat'"],['Vermögen','geld','']]){
      eval(x);tab=t;setView=null;curB=null;render();const a=performance.now();for(let k=0;k<5;k++){DV++;render()}o[l]=Math.round((performance.now()-a)/5)}
    return o},N);
  let slow=0;for(const [k,v] of Object.entries(r)){if(k=='_n'){console.log(v+' Buchungen');continue}const w=v>150;slow+=w;console.log(`${w?'LANGSAM':'ok     '} ${k}: ${v} ms`)}
  await b.close();process.exit(slow?1:0)})();
