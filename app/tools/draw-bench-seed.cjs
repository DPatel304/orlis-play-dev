const {chromium}=require('playwright');
const games=['pop-party','sky-painter','sleepy-bear','leaf-pile','stack-it-high','animal-gym','keep-it-up','ptero-flight','save-the-harvest'];
(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--autoplay-policy=no-user-gesture-required','--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream','--use-gl=swiftshader','--enable-unsafe-swiftshader']});
 const out={};
 for(const g of games){
  for(const scale of [1,0.6667]){
  const p=await b.newPage({viewport:{width:1920,height:1080},deviceScaleFactor:1});
  try{
   await p.goto(`http://127.0.0.1:5191/?game=${g}&fx=0&splash=0`);
   await p.waitForFunction(() => window.__pose && window.__go, null, { timeout: 60000 }); await p.waitForFunction(() => window.__mode && ['play','starting','lineup'].includes(window.__mode()), null, { timeout: 60000 });
   await p.evaluate(async()=>{window.__ptm=await import('/tools/playtest/page.mjs');});
   await p.evaluate(async(g)=>{await window.__ptm.start({lineup:'4m',seed:1,id:g}); window.__ptm.ff(20);},g);
   const r=await p.evaluate((scale)=>{
     const inst=window.__round(); const W=1920*scale,H=1080*scale;
     const cv=document.createElement('canvas'); cv.width=W; cv.height=H; const c=cv.getContext('2d');
     const st=[],dr=[];
     for(let i=0;i<20;i++){inst.step(1/30,W,H);inst.draw(c,W,H);c.getImageData(0,0,1,1);}
     for(let i=0;i<90;i++){const a=performance.now();inst.step(1/30,W,H);const m=performance.now();inst.draw(c,W,H);c.getImageData(0,0,1,1);const e=performance.now();st.push(m-a);dr.push(e-m);}
     const med=a=>{a=[...a].sort((x,y)=>x-y);return +a[Math.floor(a.length/2)].toFixed(2)}; const p90=a=>{a=[...a].sort((x,y)=>x-y);return +a[Math.floor(a.length*0.9)].toFixed(2)};
     return {step:med(st),draw:med(dr),drawP90:p90(dr)};
   },scale);
   out[g+'@'+scale]=r; console.log(g,scale,JSON.stringify(r));
  }catch(e){console.log(g,scale,'ERR',e.message.slice(0,120));}
  await p.close();}
 }
 await b.close();
})();
