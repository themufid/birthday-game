// Pembangun geometri: menggabungkan banyak bentuk berwarna menjadi satu mesh (hemat draw call di HP)
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

export const uTime = { value: 0 };
function withSway(m: THREE.Material) {
  m.onBeforeCompile = (s) => {
    s.uniforms.uT = uTime;
    s.vertexShader = 'uniform float uT;attribute float sway;\n' + s.vertexShader.replace('#include <begin_vertex>',
      `#include <begin_vertex>
       vec4 swp=modelMatrix*vec4(position,1.);
       transformed.x+=sin(uT*1.4+swp.x*.35+swp.z*.3)*sway;transformed.z+=cos(uT*1.1+swp.x*.3)*sway*.6;`);
  };
  return m;
}
export const MAT = {
  gloss: withSway(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.38, metalness: 0 })),
  soft: withSway(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0 })),
  gold: withSway(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.25, metalness: 0.55 })),
  glow: withSway(new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false })),
  ghost: withSway(new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.35, depthWrite: false })),
};
export type MatName = keyof typeof MAT;

const cache = new Map<string, THREE.BufferGeometry>();
const memo = (k: string, f: () => THREE.BufferGeometry) => { let g = cache.get(k); if (!g) { g = f(); cache.set(k, g); } return g; };
const extr = (s: THREE.Shape, depth: number, bevel: number) => { const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 8 }); g.center(); return g; };
export const G = {
  sph: () => memo('sph', () => new THREE.SphereGeometry(1, 18, 13)),
  low: () => memo('low', () => new THREE.SphereGeometry(1, 9, 7)),
  cyl: (top = 1, seg = 18) => memo(`cyl${top},${seg}`, () => new THREE.CylinderGeometry(top, 1, 1, seg)),
  cone: () => memo('cone', () => new THREE.ConeGeometry(1, 1, 18)),
  box: (r = 0.08) => memo('box' + r, () => new RoundedBoxGeometry(1, 1, 1, 1, r)),
  tor: (t = 0.3) => memo('tor' + t, () => new THREE.TorusGeometry(1, t, 10, 24)),
  torS: (t: number) => memo('torS' + t, () => new THREE.TorusGeometry(1, t, 6, 14)),
  half: () => memo('half', () => new THREE.SphereGeometry(1, 18, 9, 0, Math.PI * 2, 0, Math.PI / 2)),
  star: () => memo('star', () => { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 + Math.PI / 2, r = i % 2 ? 0.48 : 1; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } s.closePath(); return extr(s, 0.2, 0.1); }),
  heart: () => memo('heart', () => { const s = new THREE.Shape(); s.moveTo(0, -0.9); s.bezierCurveTo(-1.5, 0.1, -0.9, 1.2, 0, 0.5); s.bezierCurveTo(0.9, 1.2, 1.5, 0.1, 0, -0.9); return extr(s, 0.25, 0.12); }),
  tri: () => memo('tri', () => { const s = new THREE.Shape(); s.moveTo(-0.5, 0); s.lineTo(0.5, 0); s.lineTo(0, -1); return extr(s, 0.02, 0.01); }),
  gem: () => memo('gem', () => new THREE.OctahedronGeometry(1, 0)),
};
const C = new THREE.Color();
export class B {
  parts: Record<string, THREE.BufferGeometry[]> = {};
  mat: MatName = 'gloss'; sway = 0; ao = 0.78;
  stack: THREE.Matrix4[] = [new THREE.Matrix4()];
  push(x = 0, y = 0, z = 0, ry = 0, s = 1, rx = 0, rz = 0) {
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(s, s, s));
    this.stack.push(this.stack[this.stack.length - 1].clone().multiply(m)); return this;
  }
  pop() { this.stack.pop(); return this; }
  add(src: THREE.BufferGeometry, color: THREE.ColorRepresentation, p: number[], s: number | number[] = 1, r: number[] = [0, 0, 0], mat: MatName = this.mat) {
    const mx = typeof s === 'number' ? s : Math.max(...s), top = this.stack[this.stack.length - 1].getMaxScaleOnAxis() * mx; if (src === cache.get('sph') && top < .3) src = G.low(); if (top < .5 && src instanceof THREE.TorusGeometry) src = G.torS(src.parameters.tube);
    const g = src.index ? src.toNonIndexed() : src.clone();
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    g.computeBoundingBox(); const bb = g.boundingBox!, h = Math.max(1e-4, bb.max.y - bb.min.y);
    const pos = g.attributes.position, n = pos.count, col = new Float32Array(n * 3), sw = new Float32Array(n);
    C.set(color);
    for (let i = 0; i < n; i++) { const k = mat === 'glow' ? 1 : this.ao + (1.06 - this.ao) * ((pos.getY(i) - bb.min.y) / h); col[i * 3] = C.r * k; col[i * 3 + 1] = C.g * k; col[i * 3 + 2] = C.b * k; sw[i] = this.sway; }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('sway', new THREE.BufferAttribute(sw, 1));
    const sc = typeof s === 'number' ? [s, s, s] : s;
    const m = new THREE.Matrix4().compose(new THREE.Vector3(p[0], p[1], p[2]), new THREE.Quaternion().setFromEuler(new THREE.Euler(r[0], r[1], r[2])), new THREE.Vector3(sc[0], sc[1], sc[2]));
    const fm = this.stack[this.stack.length - 1].clone().multiply(m); g.applyMatrix4(fm); g.userData = { x: fm.elements[12], z: fm.elements[14] };
    (this.parts[mat] ||= []).push(g); return this;
  }
  /** pecah per petak supaya bagian di luar layar tidak ikut digambar */
  chunks(size = 16) { const cells = new Map<string, B>(); for (const k in this.parts) for (const q of this.parts[k]) { const id = Math.floor(q.userData.x / size) + ',' + Math.floor(q.userData.z / size); let c = cells.get(id); if (!c) cells.set(id, (c = new B())); (c.parts[k] ||= []).push(q); } this.parts = {}; const g = new THREE.Group(); cells.forEach((c) => g.add(c.build())); return g; }
  build(cast = true, receive = true) {
    const grp = new THREE.Group();
    for (const k in this.parts) {
      const mesh = new THREE.Mesh(mergeGeometries(this.parts[k])!, MAT[k as MatName]);
      mesh.castShadow = cast && k !== 'glow' && k !== 'ghost'; mesh.receiveShadow = receive && k !== 'glow' && k !== 'ghost';
      grp.add(mesh); this.parts[k].forEach((g) => g.dispose());
    }
    this.parts = {}; return grp;
  }
}
export const PAL = ['#ff6fa5', '#ffb52e', '#4cc9f0', '#8ee06b', '#b388ff', '#ff7a5c', '#ffd84d', '#5be0c3'];
export const pick = (i: number) => PAL[((i % PAL.length) + PAL.length) % PAL.length];
export function rng(seed: number) { let a = seed | 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export function disposeObj(o: THREE.Object3D) {
  const shared = new Set<any>(Object.values(MAT));
  o.traverse((c: any) => { if (c.geometry && !c.userData.keep) c.geometry.dispose(); const ms = c.material ? (Array.isArray(c.material) ? c.material : [c.material]) : []; for (const m of ms) if (!shared.has(m) && !m.userData?.keep) { m.map?.dispose?.(); m.dispose(); } if (c.isSkinnedMesh) c.skeleton.dispose(); });
}
