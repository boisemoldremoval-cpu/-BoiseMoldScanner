import fs from 'fs';import {execFileSync} from 'child_process';import path from 'path';
const [kind,res,...ids]=process.argv.slice(2);const curl=(u,o)=>{fs.mkdirSync(path.dirname(o),{recursive:true});execFileSync('curl',['-sfL','--max-time','90','--retry','2','-o',o,u])};
for(const id of ids){try{curl('https://api.polyhaven.com/files/'+id,'meta/'+id+'.json');const f=JSON.parse(fs.readFileSync('meta/'+id+'.json'));
 if(kind=='tex'){for(const [k,n] of [['Diffuse','d'],['nor_gl','n'],['arm','r']]){const u=f[k]?.[res]?.jpg?.url;if(u)curl(u,`tex/${id}_${n}.jpg`);else console.log(id,'no',k)}}
 else{const g=f.gltf?.[res]?.gltf;curl(g.url,`mod/${id}/${id}.gltf`);for(const [p,i] of Object.entries(g.include))curl(i.url,`mod/${id}/${p}`)}
 console.log('ok',id)}catch(e){console.log('FAIL',id,String(e.message).slice(0,100))}}
