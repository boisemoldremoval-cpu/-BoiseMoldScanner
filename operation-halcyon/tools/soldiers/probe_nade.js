async function f(){const H=__halcyon,G=H.G,p=G.player,o={};const w=ms=>new Promise(r=>setTimeout(r,ms));
 p.has.grenade=true;p.ammo.grenade=3;const n0=G.grenades.length;
 const T=()=>G.time;
 H.nadeDown();o.cooking=p.cookT!=null;const t0=T();while(T()-t0<1.0)await w(50);o.cookT=+p.cookT.toFixed(2);H.nadeUp();
 const g=G.grenades[G.grenades.length-1];o.thrown=G.grenades.length-n0;o.fuseLeft=g?+g.fuse.toFixed(2):null;o.ammo=p.ammo.grenade;o.weapon=p.weapon;
 while(T()-t0<4)await w(50);
 p.health=1;H.nadeDown();const t1=T();while(T()-t1<3&&p.cookT!=null)await w(50);o.forced=p.cookT==null;o.forcedAt=+(T()-t1).toFixed(2);o.ammo2=p.ammo.grenade;
 while(T()-t1<3)await w(50);o.healthAfterHeld=+p.health.toFixed(2);o.dead=!!p.dead;
 return JSON.stringify(o);}
