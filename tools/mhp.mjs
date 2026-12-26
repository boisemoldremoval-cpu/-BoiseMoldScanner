import fs from 'fs';import zlib from 'zlib';
export function load(f){const b=zlib.gunzipSync(fs.readFileSync(f)),n=b.readUInt32LE(4),j=JSON.parse(b.subarray(8,8+n).toString()),base=Math.ceil((8+n)/4)*4,o={meta:j.meta};const A={Uint32Array,Float32Array,Uint8Array,Int16Array,Uint16Array,Int32Array,Int8Array};
 for(const a of j.arrays){const T=A[a.type],by=b.buffer.slice(b.byteOffset+base+a.offset,b.byteOffset+base+a.offset+a.length*T.BYTES_PER_ELEMENT);o[a.name]=new T(by)}return o}
