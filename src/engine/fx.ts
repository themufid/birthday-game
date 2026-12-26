// PARTIKEL — satu InstancedMesh untuk confetti/kilau, satu untuk cahaya
import * as THREE from 'three';
import { pick } from './geo';
interface P { x: number; y: number; z: number; vx: number; vy: number; vz: number; t: number; life: number; s: number; g: number; r: number; drag: number }
class Pool {
  mesh: THREE.InstancedMesh; ps: P[] = []; i = 0; d = new THREE.Object3D(); c = new THREE.Color();
  constructor(public n: number, geo: THREE.BufferGeometry, mat: THREE.Material) { this.mesh = new THREE.InstancedMesh(geo, mat, n); this.mesh.frustumCulled = false; this.d.scale.setScalar(0); this.d.updateMatrix(); for (let i = 0; i < n; i++) { this.mesh.setMatrixAt(i, this.d.matrix); this.mesh.setColorAt(i, this.c.set('#fff')); this.ps.push({ life: 0 } as P); } }
  add(p: P, col: string) { const i = this.i = (this.i + 1) % this.n; this.ps[i] = p; this.mesh.setColorAt(i, this.c.set(col)); this.mesh.instanceColor!.needsUpdate = true; }
  update(dt: number, flat: boolean) { let any = false; for (let i = 0; i < this.n; i++) { const p = this.ps[i]; if (p.life <= 0) continue; any = true; p.t += dt; const dead = p.t >= p.life; if (dead) p.life = 0; p.vy -= p.g * dt; const k = Math.exp(-p.drag * dt); p.vx *= k; p.vy *= k; p.vz *= k; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; const q = dead ? 0 : p.s * Math.min(1, (p.life - p.t) * 3 / Math.min(1, p.life)); this.d.position.set(p.x, p.y, p.z); if (flat) this.d.rotation.set(p.t * 5 + p.r, p.t * 3.3 + p.r, p.r); this.d.scale.set(q, flat ? q * .6 : q, q); this.d.updateMatrix(); this.mesh.setMatrixAt(i, this.d.matrix); } if (any) this.mesh.instanceMatrix.needsUpdate = true; }
}
const R = (a: number) => (Math.random() - .5) * 2 * a;
export class FX {
  group = new THREE.Group(); conf: Pool; glow: Pool;
  constructor(q = 1) { this.conf = new Pool(Math.round(420 * q), new THREE.PlaneGeometry(.16, .16), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, toneMapped: false })); this.glow = new Pool(Math.round(420 * q), new THREE.SphereGeometry(.07, 6, 5), new THREE.MeshBasicMaterial({ toneMapped: false, transparent: true, opacity: .9 })); this.group.add(this.conf.mesh, this.glow.mesh); }
  burst(p: THREE.Vector3, n = 14, col?: string, sp = 3.4) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.3, u = Math.random() * 1.2 - .1, v = sp * (.5 + Math.random() * .6); this.glow.add({ x: p.x, y: p.y, z: p.z, vx: Math.cos(a) * v * Math.cos(u), vy: Math.sin(u) * v + 1, vz: Math.sin(a) * v * Math.cos(u), t: 0, life: .5 + Math.random() * .4, s: .8 + Math.random() * .8, g: 4, r: 0, drag: 2 }, col || pick(i)); } }
  confetti(p: THREE.Vector3, n = 60, sp = 7) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.3, v = Math.random() * sp * .55; this.conf.add({ x: p.x, y: p.y, z: p.z, vx: Math.cos(a) * v, vy: sp * (.7 + Math.random() * .7), vz: Math.sin(a) * v, t: 0, life: 2.6 + Math.random() * 1.6, s: .8 + Math.random() * .9, g: 6, r: Math.random() * 6, drag: 1.3 }, pick(i)); } }
  rain(c: THREE.Vector3, w: number, n = 3) { for (let i = 0; i < n; i++) this.conf.add({ x: c.x + R(w), y: c.y + 7, z: c.z + R(w), vx: R(.6), vy: -1.2, vz: R(.6), t: 0, life: 5.5, s: 1 + Math.random(), g: .5, r: Math.random() * 6, drag: .3 }, pick(i + Math.floor(Math.random() * 8))); }
  firework(p: THREE.Vector3, col: string) { for (let i = 0; i < 60; i++) { const u = Math.acos(2 * Math.random() - 1), a = Math.random() * 6.3, v = 7; this.glow.add({ x: p.x, y: p.y, z: p.z, vx: Math.sin(u) * Math.cos(a) * v, vy: Math.cos(u) * v, vz: Math.sin(u) * Math.sin(a) * v, t: 0, life: 1.5, s: 2.2, g: 2, r: 0, drag: 1.5 }, i % 4 ? col : '#ffffff'); } }
  dust(p: THREE.Vector3) { for (let i = 0; i < 6; i++) this.glow.add({ x: p.x + R(.2), y: p.y + .06, z: p.z + R(.2), vx: R(1.4), vy: .5 + Math.random() * .5, vz: R(1.4), t: 0, life: .4, s: 1.1, g: 0, r: 0, drag: 4 }, '#fff7ea'); }
  smoke(p: THREE.Vector3) { for (let i = 0; i < 5; i++) this.glow.add({ x: p.x, y: p.y, z: p.z, vx: R(.2), vy: .5 + Math.random() * .5, vz: R(.2) - .2, t: 0, life: 1.4, s: .8, g: -.2, r: 0, drag: .6 }, '#d9d4de'); }
  update(dt: number) { this.conf.update(dt, true); this.glow.update(dt, false); }
}
