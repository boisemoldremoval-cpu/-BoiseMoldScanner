// smooths the jagged edges of Nadia's shirt stripes: enlarge, clean, sharpen
import sharp from 'sharp';import {NodeIO} from '@gltf-transform/core';import {EXTTextureWebP} from '@gltf-transform/extensions';
const [,,IN,OUT]=process.argv,io=new NodeIO().registerExtensions([EXTTextureWebP]),d=await io.read(IN),t=d.getRoot().listTextures().find(t=>/casualsuit03\.jpg/.test(t.getName()));
const m=await sharp(Buffer.from(t.getImage())).median(3).blur(1).png().toBuffer();t.setImage(await sharp(m).resize(2048,2048,{kernel:'cubic'}).median(5).sharpen({sigma:2.2,m1:1.5,m2:3}).jpeg({quality:80}).toBuffer());await io.write(OUT,d);
