import {chromium} from 'playwright-core';
export async function open(o={}){const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']});const ctx=await b.newContext({viewport:o.vp||{width:390,height:844},hasTouch:o.touch??true,isMobile:false,deviceScaleFactor:1});const p=await ctx.newPage();const errs=[];p.on('console',m=>{if(m.type()==='error'&&!/404/.test(m.text()))errs.push(m.text().slice(0,400))});p.on('pageerror',e=>errs.push('PAGEERR '+e.message+' '+(e.stack||'').slice(0,500)));
if(o.save)await p.addInitScript(s=>localStorage.setItem('aba-save-1',s),JSON.stringify(o.save));
await p.goto((o.url||process.env.URL||'http://127.0.0.1:5199/')+'#qa');await p.waitForFunction('window.__qa',null,{timeout:90000});
await p.evaluate(()=>{const q=__qa;q.stage.manual=true;q.sim=(s,dt=1/40)=>{for(let i=0;i<s/dt;i++)if(!q.g().pause)q.stage.cur.update(dt)};q.draw=()=>q.stage.step(.016);q.skip=()=>{for(let i=0;i<40&&q.g().dialog;i++)q.set({dialog:null})};
 // simulasi async: beri kesempatan promise berjalan
 q.run=async(s,f)=>{for(let i=0;i<s*30;i++){q.stage.cur.update(1/30);if(f&&f())return true;await Promise.resolve();await Promise.resolve();await Promise.resolve();await Promise.resolve();if(i%20===0)await new Promise(r=>setTimeout(r,0))}return false}});
return {b,p,errs,shot:async(n)=>{await p.evaluate(()=>__qa.draw());await p.screenshot({path:`/home/claude/ref/${n}.png`})}}}
