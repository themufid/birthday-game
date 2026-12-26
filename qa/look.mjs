import {open} from './lib.mjs';const n=process.argv[2]||'menu';
const {p,b,errs,shot}=await open({vp:process.argv[3]==='l'?{width:1280,height:720}:undefined,touch:process.argv[3]!=='l'});
if(n==='menu'){await p.waitForTimeout(1800);await shot('m0');await p.evaluate(()=>{__qa.game.showMenu('menu');__qa.sim(4)});await p.waitForTimeout(300);await shot('m1')}
else{for(const k of n.split(',')){await p.evaluate(async k=>{__qa.game.playLevel(+k);},k);await p.waitForTimeout(1200);await p.evaluate(async()=>{const q=__qa;for(let i=0;i<30;i++){q.skip();await q.run(.5)}const l=q.stage.cur;l.dist*=1.25;await q.run(1)});await p.waitForTimeout(700);await shot('L'+k)}}
console.log(errs.join('\n'));await b.close();
