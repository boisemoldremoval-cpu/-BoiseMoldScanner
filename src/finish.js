// Surface detail painted at load time: tarnished metal, oiled walnut, woven cloth and skin grain.
import * as T from 'three';
let pat, por, wal, wea;
export function pores() { // fine skin grain, so faces keep their texture up close
  if (por) return por; const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), d = x.createImageData(256, 256), h = new Float32Array(65536).fill(.62);
  for (let i = 0; i < 2600; i++) { const X = Math.random() * 256, Y = Math.random() * 256, r = 1 + Math.random() * 1.9, k = .1 + Math.random() * .3; for (let j = -4; j <= 4; j++) for (let l = -4; l <= 4; l++) h[(Y + j + 256 & 255) * 256 + (X + l + 256 & 255)] -= k * Math.exp(-(j * j + l * l) / r); }
  for (let i = 0; i < 65536; i++) { d.data[i * 4] = d.data[i * 4 + 1] = d.data[i * 4 + 2] = Math.max(0, h[i]) * 255; d.data[i * 4 + 3] = 255; } x.putImageData(d, 0, 0); por = new T.CanvasTexture(c); por.wrapS = por.wrapT = T.RepeatWrapping; por.repeat.set(22, 22); por.anisotropy = 4; return por;
}
export function patina() { // tarnish: soft dark blotches and fine scratches shared by all the brass and copper
  if (pat) return pat; const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#f4f4f4'; x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 170; i++) { const r = 6 + Math.random() * 26, X = Math.random() * 256, Y = Math.random() * 256; for (const a of [-256, 0, 256]) for (const b of [-256, 0, 256]) { const g = x.createRadialGradient(X + a, Y + b, 0, X + a, Y + b, r), d = Math.random() < .75; g.addColorStop(0, d ? 'rgba(84,72,58,.20)' : 'rgba(255,255,255,.3)'); g.addColorStop(1, 'rgba(120,110,90,0)'); x.fillStyle = g; x.fillRect(X + a - r, Y + b - r, 2 * r, 2 * r); } }
  for (let i = 0; i < 150; i++) { x.strokeStyle = `rgba(${i % 2 ? '60,50,40' : '255,255,255'},.22)`; x.lineWidth = .6; const X = Math.random() * 256, Y = Math.random() * 256, a = Math.random() * 6; x.beginPath(); x.moveTo(X, Y); x.lineTo(X + Math.cos(a) * 22, Y + Math.sin(a) * 22); x.stroke(); }
  pat = new T.CanvasTexture(c); pat.wrapS = pat.wrapT = T.RepeatWrapping; pat.colorSpace = T.SRGBColorSpace; return pat;
}
const tile = (c, rx = 1, ry = 1) => { const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; t.repeat.set(rx, ry); return t; };
export function walnut() { // long grain with darker figure and a few pores
  if (wal) return wal; const c = document.createElement('canvas'); c.width = 512; c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#d9c4ae'; x.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 420; i++) { const y = Math.random() * 256, a = 2 + Math.random() * 5, p = Math.random() * 6.28, d = Math.random() < .62; x.strokeStyle = d ? `rgba(52,26,12,${.08 + Math.random() * .26})` : `rgba(255,226,190,${.05 + Math.random() * .2})`; x.lineWidth = .5 + Math.random() * 2.2; x.beginPath(); for (let k = 0; k <= 32; k++) { const X = k * 16, Y = y + Math.sin(k / 32 * 6.283 + p) * a + Math.sin(k / 32 * 12.566 + p * 2) * a * .4; k ? x.lineTo(X, Y) : x.moveTo(X, Y); } x.stroke(); }
  for (let i = 0; i < 500; i++) { x.fillStyle = 'rgba(30,14,6,.4)'; x.fillRect(Math.random() * 512, Math.random() * 256, 3 + Math.random() * 9, .8); } return wal = tile(c);
}
export function weave() { if (wea) return wea; const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#efe9dd'; x.fillRect(0, 0, 128, 128); for (let i = 0; i < 128; i += 4) for (let j = 0; j < 128; j += 4) { x.fillStyle = `rgba(90,74,50,${((i + j) / 4 % 2 ? .22 : .04) + Math.random() * .1})`; x.fillRect(i, j, 3, 3); } return wea = tile(c, 5, 5); }
export function finish(m) { const n = m.name; if (/^(gunsteel|gunbrass|worksteel)$/.test(n)) { m.map = m.roughnessMap = patina(); m.envMapIntensity = 1.3; } if (n === 'walnut') { m.map = walnut(); m.envMapIntensity = 1.1; } if (n === 'cloth') m.map = weave(); return m; }
