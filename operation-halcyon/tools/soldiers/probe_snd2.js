async function f(){const H=__halcyon,A=H.AU;A.init();await A.ctx.resume();const c=A.ctx,an=c.createAnalyser();an.fftSize=2048;A.master.connect(an);const buf=new Float32Array(2048);
 const rms=async(fn,ms)=>{fn();let m=0,s=0,n=0;const t0=performance.now();while(performance.now()-t0<(ms||250)){an.getFloatTimeDomainData(buf);for(const v of buf){m=Math.max(m,Math.abs(v));s+=v*v;n++;}await new Promise(r=>setTimeout(r,15));}return [+m.toFixed(4),+Math.sqrt(s/n).toFixed(4)];};
 const o={};A.ambience(null);await new Promise(r=>setTimeout(r,2500));
 A.buf={};o.pistol=await rms(()=>H.sfx('pistol',null,1),300);o.door=await rms(()=>H.sfx('door',null,1),400);o.step=await rms(()=>H.sfx('step',null,1));o.step2=await rms(()=>H.sfx('step',null,1));o.brass=await rms(()=>H.sfx('brass',null,1));
 for(const th of ['dam','lab','bunker']){A.ambKey=null;A.ambience(th);await new Promise(r=>setTimeout(r,2500));o['amb_'+th]=await rms(()=>{},800);A.ambience(null);await new Promise(r=>setTimeout(r,2500));}
 H.G.player.health=.1;await new Promise(r=>setTimeout(r,1500));o.mufHurt=Math.round(A.muf.frequency.value);H.G.player.health=1;await new Promise(r=>setTimeout(r,1500));o.mufOk=Math.round(A.muf.frequency.value);
 return JSON.stringify(o);}
