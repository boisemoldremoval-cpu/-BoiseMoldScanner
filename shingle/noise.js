// Procedural noise, made on the graphics chip while it draws: weathering on walls, patches in grass and asphalt, wind in the leaves, drifting clouds.
export const NOISE = { t: { value: 0 }, amt: { value: 1 }, full: true }; // seconds, and how strong the weathering is (toned down on job sites so it never looks like a stain you should clean)
const FN = `
uniform float uT, uAmt; varying vec3 vNP, vNN;
float nh(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float nn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(nh(i), nh(i + vec2(1, 0)), f.x), mix(nh(i + vec2(0, 1)), nh(i + 1.), f.x), f.y); }
float fb(vec2 p){ return nn(p) * .55 + nn(p * 2.3 + 17.) * .3 + nn(p * 5.1 + 41.) * .15; }
`;
const wall = a => `float v = fb(q * .35), s = fb(vec2(q.x * 1.9, q.y * .16)); k *= 1. + ${a.toFixed(2)} * (v - .5); k *= 1. - ${(a * .55).toFixed(2)} * smoothstep(.5, .78, s); k = mix(k, k * vec3(.7, .64, .54), smoothstep(1.1, 0., vNP.y) * step(0., vNP.y) * ${(a * 1.5).toFixed(2)} * nn(q * 1.7));`;
const LOOK = { // k multiplies the color, r changes the shine
  grass: 'float a = fb(q * .07), b = fb(q * .55); k = mix(vec3(.74, .84, .7), vec3(1.24, 1.13, .92), smoothstep(.25, .75, a)) * (.84 + .32 * b);',
  asphalt: 'float s = smoothstep(.62, .76, fb(q * .55)); k *= .8 + .4 * fb(q * .11); k *= 1. - .24 * s; r = -.3 * s;',
  walk: 'k *= .82 + .36 * fb(q * .3); k *= 1. - .14 * smoothstep(.6, .75, fb(q * 1.3 + 9.));',
  roof: 'k *= .76 + .48 * fb(q * .4); k = mix(k, k * vec3(.86, .95, .78), smoothstep(.55, .8, fb(q * .22 + 5.)) * .7);',
  brick: wall(.42), brick2: wall(.42), stucco: wall(.3), siding: wall(.24), planks: 'k *= .84 + .32 * fb(q * vec2(.8, 2.));', mud: 'k *= .72 + .56 * fb(q * .9);', floor: 'k *= .92 + .16 * fb(q * .7);',
  leaf: 'k *= .72 + .56 * nn(vNP.xz * .21 + 3.); k = mix(k, k * vec3(1.18, 1.04, .74), nn(vNP.xz * .13 + 30.) * .5);', ever: 'k *= .78 + .44 * nn(vNP.xz * .21 + 3.);' };

export function noisy(m, kind) {
  const was = m.onBeforeCompile, tree = kind === 'leaf' || kind === 'ever', own = kind === 'planks'; // planks ride on trucks, so their pattern sticks to the board and not to the street
  m.onBeforeCompile = (s, R) => { was?.call(m, s, R); if (!NOISE.full && !tree) return; s.uniforms.uT = NOISE.t; s.uniforms.uAmt = NOISE.amt;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>' + FN).replace('#include <begin_vertex>', `#include <begin_vertex>
mat4 nm = modelMatrix;
#ifdef USE_INSTANCING
nm = nm * instanceMatrix;
#endif
vNP = ${own ? 'position' : '(nm * vec4(position, 1.)).xyz / length(nm[0].xyz)'}; vNN = ${own ? 'normal' : 'normalize(mat3(nm) * normal)'};
${tree ? 'float wh = clamp(position.y * .28, .1, 1.), wg = nn(vNP.xz * .16 + vec2(uT * .55, uT * .2)) - .5; transformed.xz += (vec2(.3, .16) * wg + .035 * vec2(sin(uT * 2.3 + vNP.x * 3. + vNP.y * 2.), cos(uT * 2.7 + vNP.z * 3. + vNP.y))) * wh;' : ''}`);
    if (NOISE.full) s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>' + FN + 'float nRough = 0.;').replace('#include <color_fragment>', `#include <color_fragment>
{ vec3 k = vec3(1.), an = abs(vNN); float r = 0.; vec2 q = an.y > .6 ? vNP.xz : vec2(vNP.x + vNP.z, vNP.y); ${LOOK[kind]} diffuseColor.rgb *= mix(vec3(1.), k, uAmt); nRough = r * uAmt; }`).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor + nRough, .05, 1.);'); };
  m.customProgramCacheKey = () => (NOISE.full ? 'noise-' : 'plain-') + kind; return m;
}
export const copyNoise = (to, from) => { to.onBeforeCompile = from.onBeforeCompile; to.customProgramCacheKey = from.customProgramCacheKey; return to; }; // cloning a material leaves these behind

export function cloudy(m) { // clouds that form and drift, on the inside of the sky dome
  m.onBeforeCompile = s => { s.uniforms.uT = NOISE.t; s.uniforms.uAmt = NOISE.amt; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vNP, vNN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvNP = position; vNN = normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>' + FN).replace('#include <map_fragment>', `#include <map_fragment>
{ vec3 d = normalize(vNP); if (d.y > .01) { vec2 c = d.xz / (d.y + .22) * 1.5 + vec2(uT * .012, uT * .004); ${NOISE.full ? 'vec2 w = vec2(nn(c * 1.3), nn(c * 1.3 + 50.)) * .7; float n = fb(c + w) * .8 + fb(c * 4. + w - uT * .01) * .2, light = n - fb(c + w + vec2(.16, .1));' : 'float n = fb(c), light = n - .5;'} float a = smoothstep(.47, .72, n) * smoothstep(.02, .2, d.y), lit = smoothstep(-.1, .12, light + .02);
  diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(.62, .68, .77), vec3(1.), lit), a); diffuseColor.a = max(diffuseColor.a, a * opacity * .92); } }`); };
  m.customProgramCacheKey = () => NOISE.full ? 'clouds' : 'clouds-light'; return m;
}
