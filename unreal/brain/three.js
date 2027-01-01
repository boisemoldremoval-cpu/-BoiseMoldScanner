// A tiny stand-in for three.js. roam.js moves these objects around; Unreal draws the real ones.
export class Vector3 { constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; } set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; } setScalar(s) { return this.set(s, s, s); } copy(v) { return this.set(v.x, v.y, v.z); } }
export class Vector2 extends Vector3 {}
export class Euler extends Vector3 {}
export class Quaternion { setFromEuler(e) { this.e = e; return this; } }
export class Matrix4 { compose(p, q, s) { this.p = p; this.e = q.e; this.s = s; return this; } }
class Thing { constructor(g, m) { this.position = new Vector3(); this.rotation = new Euler(); this.scale = new Vector3(1, 1, 1); this.visible = true; this.material = m; this.children = []; } add(...a) { this.children.push(...a); } }
export class Scene extends Thing {} export class Group extends Thing {} export class Mesh extends Thing {} export class Sprite extends Thing {}
export class InstancedMesh extends Thing { constructor(g, m, n) { super(g, m); this.count = n; this.data = []; this.instanceMatrix = {}; this.changed = {}; } setMatrixAt(i, m) { this.data[i] = [m.p.x, m.p.y, m.p.z, m.e.x, m.e.y]; this.changed[i] = 1; } }
class Mat { constructor(o) { Object.assign(this, o); const c = this.color; this.color = { v: c, set(x) { this.v = x; } }; } }
export { Mat as MeshStandardMaterial, Mat as MeshBasicMaterial, Mat as SpriteMaterial };
class Geo { translate() { return this; } rotateX() { return this; } scale() { return this; } }
export { Geo as BoxGeometry, Geo as CylinderGeometry, Geo as ShapeGeometry, Geo as Shape, Geo as CanvasTexture };
export const DoubleSide = 2, AdditiveBlending = 2;
