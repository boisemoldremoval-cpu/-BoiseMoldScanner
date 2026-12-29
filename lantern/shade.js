// Soft contact shadows: wherever two things nearly touch (chin and neck, arm and side, hem and shoe, foot and floor) the light can't get in.
// A small extra picture of how far away everything is, worked out at half size, smoothed, and laid over the finished frame. Slow phones skip it.
"use strict";
const AO = gl && !LITE ? (() => {
  const near = new THREE.DepthTexture(4, 4), opt = { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }, A = new THREE.WebGLRenderTarget(4, 4, { ...opt, depthTexture: near }), B = new THREE.WebGLRenderTarget(4, 4, { ...opt, depthBuffer: false }), C = new THREE.WebGLRenderTarget(4, 4, { ...opt, depthBuffer: false });
  near.type = THREE.UnsignedIntType; const flat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), size_ = new THREE.Vector2(), vs = "varying vec2 u; void main() { u = uv; gl_Position = vec4(position.xy, 0., 1.); }";
  const pass = (fs, uniforms, o = {}) => new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: "varying vec2 u;\n" + fs, uniforms, depthTest: false, depthWrite: false, toneMapped: false, ...o });
  const find = pass(`uniform sampler2D d; uniform mat4 P, Pi; uniform vec2 px; uniform float R;
vec3 at(vec2 q) { vec4 p = Pi * vec4(vec3(q, texture2D(d, q).x) * 2. - 1., 1.); return p.xyz / p.w; }
void main() { vec3 p = at(u); if (p.z < -15.) { gl_FragColor = vec4(1.); return; }
 vec3 l = p - at(u - vec2(px.x, 0.)), r = at(u + vec2(px.x, 0.)) - p, b = p - at(u - vec2(0., px.y)), t = at(u + vec2(0., px.y)) - p;
 vec3 n = normalize(cross(abs(l.z) < abs(r.z) ? l : r, abs(b.z) < abs(t.z) ? b : t));
 vec2 c = mod(floor(gl_FragCoord.xy), 4.); float a0 = (c.x * 4. + mod(c.x * 2. + c.y * 3., 4.)) / 16. * 6.2832, s = 0.; vec2 k = vec2(P[0][0], P[1][1]) * .5 * R / -p.z;
 for (int i = 0; i < 14; i++) { float f = (float(i) + .5) / 14., a = a0 + float(i) * 2.39996; vec3 v = at(u + vec2(cos(a), sin(a)) * k * f) - p; float q = length(v) + 1e-4; s += max(0., dot(n, v) / q - .12) * (1. - smoothstep(R * .6, R * 1.5, q)); }
 gl_FragColor = vec4(vec3(1. - clamp(s / 14. * 2.7, 0., 1.)), 1.); }`, { d: { value: near }, P: { value: new THREE.Matrix4() }, Pi: { value: new THREE.Matrix4() }, px: { value: new THREE.Vector2() }, R: { value: .34 } });
  const soft_ = pass(`uniform sampler2D m, d; uniform vec2 px; uniform float n, f; float z(vec2 q) { float k = texture2D(d, q).x; return n * f / (f - k * (f - n)); }
void main() { float o = z(u), s = 0., w = 0.; for (int x = -2; x < 2; x++) for (int y = -2; y < 2; y++) { vec2 q = u + (vec2(x, y) + .5) * px; float g = 1. - smoothstep(.12, .3, abs(z(q) - o)) + .001; s += texture2D(m, q).x * g; w += g; } gl_FragColor = vec4(vec3(s / w), 1.); }`, { m: { value: B.texture }, d: { value: near }, px: find.uniforms.px, n: { value: 1 }, f: { value: 50 } });
  const lay = pass("uniform sampler2D m; void main() { gl_FragColor = vec4(mix(vec3(.3, .15, .2), vec3(1.), texture2D(m, u).x), 1.); }", { m: { value: C.texture } }, { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), find), stage_ = new THREE.Scene(), eye = new THREE.Camera(); quad.frustumCulled = false; stage_.add(quad); const run_ = (m, to) => { quad.material = m; gl.setRenderTarget(to); gl.render(stage_, eye); };
  return () => {
    gl.getDrawingBufferSize(size_); const w = Math.max(2, size_.x >> 1), h = Math.max(2, size_.y >> 1); if (A.width !== w || A.height !== h) for (const t of [A, B, C]) t.setSize(w, h);
    const hid = []; scene.traverseVisible(m => { const t = m.material; if (t && (m.isSprite || m.isPoints || t.transparent || t.depthWrite === false)) hid.push(m); }); hid.forEach(m => { m.visible = false; }); // see-through things cast no contact shadow
    const bg = scene.background, au = gl.shadowMap.autoUpdate, nu = gl.shadowMap.needsUpdate, ac = gl.autoClear; scene.background = null; scene.overrideMaterial = flat; gl.shadowMap.autoUpdate = gl.shadowMap.needsUpdate = false; gl.autoClear = true;
    gl.setRenderTarget(A); gl.render(scene, lens); scene.overrideMaterial = null; scene.background = bg; hid.forEach(m => { m.visible = true; }); find.uniforms.P.value.copy(lens.projectionMatrix); find.uniforms.Pi.value.copy(lens.projectionMatrixInverse); find.uniforms.px.value.set(1 / w, 1 / h); soft_.uniforms.n.value = lens.near; soft_.uniforms.f.value = lens.far;
    run_(find, B); run_(soft_, C); gl.autoClear = false; run_(lay, null); gl.autoClear = ac; gl.shadowMap.autoUpdate = au; gl.shadowMap.needsUpdate = nu; };
})() : null;
// The camera's own touch: the corners fall gently away into a cool dark, so the eye goes to the people. One small picture laid over the frame.
const GRADE = gl && !LITE ? (() => {
  const m = new THREE.ShaderMaterial({ vertexShader: "varying vec2 u; void main() { u = uv; gl_Position = vec4(position.xy, 0., 1.); }", fragmentShader: "varying vec2 u; void main() { vec2 q = (u - vec2(.5, .42)) * vec2(1.05, .95); float k = smoothstep(.36, .92, length(q)); gl_FragColor = vec4(mix(vec3(1.), vec3(.72, .67, .78), k), 1.); }", depthTest: false, depthWrite: false, toneMapped: false, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor });
  const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m), s = new THREE.Scene(), e = new THREE.Camera(); q.frustumCulled = false; s.add(q); return () => { const ac = gl.autoClear; gl.autoClear = false; gl.setRenderTarget(null); gl.render(s, e); gl.autoClear = ac; };
})() : null;
// A soft pool of shade under everybody's feet. It keeps them standing on the ground, even on a phone too slow for the real shadows.
const poolMat = new THREE.MeshBasicMaterial({ map: softTex, color: "#1c1030", transparent: true, opacity: .5, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
const pool = (A, w = .55, d = .34) => { const m = new THREE.Mesh(geo("pool", () => new THREE.PlaneGeometry(2, 2)), poolMat); m.rotation.x = -Math.PI / 2; m.position.y = .012; m.scale.set(w, d, 1); m.userData.keep = true; m.noCast = 1; m.renderOrder = 1; A.root.add(m); A.pool = m; };
function paint() { gl.render(scene, lens); if (AO && quality > 0) AO(); if (GRADE) GRADE(); }
