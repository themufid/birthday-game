import {open} from './lib.mjs';
const {p,b,errs,shot}=await open();const only=process.argv[2]?process.argv[2].split(','):['1','2','3','4','5','6','7','8'];
await p.evaluate(()=>{const q=__qa,I=q.input;
 q.modal=async()=>{ // selesaikan puzzle lewat klik DOM sungguhan
  const m=q.g().modal;if(!m)return;const $=s=>[...document.querySelectorAll('.ov .panel '+s)];const w=ms=>new Promise(r=>setTimeout(r,ms));await w(80);
  if(m.type==='kode'){for(const k of m.data.code){[...$('.pad button')].find(x=>x.textContent===k).click();await w(30)}await w(400)}
  if(m.type==='kartu'){for(let i=0;i<7;i++){$(`.chip[data-i="${i}"]`)[0].click();await w(40)}await w(1300)}
  if(m.type==='memori'){for(let g=0;g<40&&q.g().modal;g++){const c=$('.mc:not(.ok)');if(!c.length)break;const a=c[0];const z=c.slice(1).find(x=>x.dataset.c===a.dataset.c);a.click();await w(30);z.click();await w(450)}await w(700)}
  if(m.type==='kue'){for(let i=0;i<3;i++){$('.chip[data-ok="1"]')[0].click();await w(60)}$('.chip')[1].click();await w(60);for(let i=0;i<5;i++){const s=[...document.querySelectorAll('.slot')][i];s.dispatchEvent(new MouseEvent('click',{bubbles:true}));await w(40)}[...$('.btn')].find(x=>/selesai/.test(x.textContent)).click();await w(60)}
 };
 q.play=async(n,maxT=420)=>{const l=q.stage.cur;l.__a=undefined;if(n===4)l.path=[[0,0],[0,-7.5],[0,-15],[0,-22.5],[0,-30],[8.6,-30],[14,-30]].map(a=>l.p.clone().set(a[0],0,a[1]));if(n===3)l.path.sort((a,b)=>b.z-a.z);let T=0,falls=0,hurts=0,stuck=0;const log=[];let last=l.p.clone(),lt=0,fallAt=[];const oh=l.hurt.bind(l);let H=0;l.hurt=(f)=>{const h=l.hearts;oh(f);if(l.hearts<h){H++;l.hearts=l.max}};const of=l.fell;l.fell=function(){falls++;fallAt.push([l.p.x|0,l.p.z|0]);l.hearts=l.max+1;of.call(l)};l.physics0=1;
  const nearIdx=(v)=>{let b=0,d=1e9;l.path.forEach((c,i)=>{const e=Math.hypot(c.x-v.x,c.z-v.z)+Math.abs(c.y-v.y)*1.5;if(e<d){d=e;b=i}});return b};
  while(T<maxT){ if(q.g().dialog){q.skip()} if(q.g().modal){await q.modal()} if(q.g().result||q.g().end)break;
   if(!l.frozen&&!l.over){let goal=l.goal();if(n===4&&l.n4('lilin')<4){const e=l.ents.find(x=>x.id==='api-'+l.next());if(e)goal=e.p}if(goal){let tgt=goal;if(l.path.length>1){if(l.ground||l.__a===undefined)l.__a=nearIdx(l.p);const a=l.__a,z=nearIdx(goal);if(a!==z){const nx=l.path[a+Math.sign(z-a)];const cur=l.path[a];tgt=nx;const ix=l.islands.find(i=>i.x===cur.x&&i.z===cur.z);const ux=nx.x-cur.x,uz=nx.z-cur.z,q=Math.hypot(ux,uz),off=Math.abs((l.p.x-cur.x)*uz/q-(l.p.z-cur.z)*ux/q),al=(l.p.x-cur.x)*ux/q+(l.p.z-cur.z)*uz/q;if(ix&&off>.5&&al<ix.r-1&&l.ground)tgt={x:cur.x+ux/q*ix.r*.55,z:cur.z+uz/q*ix.r*.55};}}
     const mm=l.cols.find(c=>c.obj&&c.upd&&c.on!==false&&c.hx&&Math.hypot(c.x-tgt.x,c.z-tgt.z)<2.4&&tgt!==goal);if(mm)tgt={x:mm.x,z:mm.z};if(goal.y-l.p.y>2&&l.ground&&l.path.length<3){const pd=l.cols.find(c=>c.bounce);if(pd)tgt=pd}const over=!l.ground&&l.v.y<4&&l.cols.find(c=>c.obj&&c.upd&&c.on!==false&&c.top<l.p.y+.3&&Math.hypot(c.x-l.p.x,c.z-l.p.z)<.7);const dx=tgt.x-l.p.x,dz=tgt.z-l.p.z,L=Math.hypot(dx,dz)||1,ux=dx/L,uz=dz/L;I.jx=ux;I.jy=-uz;l.camYaw=0;if(over){I.jx=(over.x-l.p.x);I.jy=-(over.z-l.p.z)}
     if(l.ground){const f=l.floorAt(l.p.x+ux*.75,l.p.z+uz*.75,l.p.y+.4);const mc=l.cols.find(c=>c.obj&&c.upd&&Math.hypot(c.x-tgt.x,c.z-tgt.z)<3.2);
       if(f<l.p.y-1.2){let go=true;if(mc&&mc.on!==false){const g=Math.hypot(mc.x-l.p.x,mc.z-l.p.z)-(mc.hx||mc.r);go=g<3.2;if(mc.hx){I.jx=(mc.x-l.p.x)/3;I.jy=-(mc.z-l.p.z)/3}}if(go)I.jump=true;else{I.jx=I.jy=0}}
       else if(goal.y-l.p.y>1.35&&L<1.6&&tgt===goal)I.jump=true;
       if(l.p.distanceTo(last)<.25){if((stuck+=1/30)>.5){I.jump=true;if(stuck>1.2){I.jx=-uz*(Math.sin(T)>0?1:-1);I.jy=-ux*(Math.sin(T)>0?1:-1)}if(stuck>2.6)stuck=0}}else{stuck=0;last=l.p.clone()}}
     if(l.near&&Math.hypot(l.near.p.x-goal.x,l.near.p.z-goal.z)<.6){if(l.near.id.startsWith('api-')&&!window.__w){window.__w=1;setTimeout(()=>window.__w=0,150);I.use=true}else if(!l.near.id.startsWith('api-'))I.use=true}}
     if(n===7){if(q.g().hud.energy===3)I.act=true;if(l.ground&&Math.random()<.02)I.jump=true}
   }
   l.update(1/30);T+=1/30;for(let k=0;k<6;k++)await Promise.resolve();if(((T*30)|0)%45===0)await new Promise(r=>setTimeout(r,0));}
  I.clear();return{lv:n,time:Math.round(T),falls,fallAt:JSON.stringify(fallAt.slice(0,8)),hurts:H,win:q.g().result?.win,end:q.g().end?.step,tasks:q.g().hud.tasks.map(t=>t.id+t.n+'/'+t.of).join(' '),pos:l.p.toArray().map(x=>+x.toFixed(1)).join(),goal:l.goal()?.toArray().map(x=>+x.toFixed(1)).join()}}});
for(const n of only){await p.evaluate(n=>__qa.game.playLevel(+n),n);await p.waitForTimeout(1500);const r=await p.evaluate(n=>__qa.play(+n),n);console.log(JSON.stringify(r));if(n==='1'||r.end)await shot('W'+n)}
console.log(await p.evaluate(()=>JSON.stringify({i:Object.keys(__qa.g().save.items).filter(k=>!/koin/.test(k)).length,u:__qa.g().save.unlocked,a:__qa.g().save.ach,c:__qa.g().save.coins})));console.log('ERR',errs.join('\n'));await b.close();
