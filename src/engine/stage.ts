// RENDERER, INPUT, dan loop utama
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { uTime } from './geo';
import { g, useG } from '../store';
export interface Scn { scene: THREE.Scene; camera: THREE.PerspectiveCamera; update(dt: number): void; dispose(): void; tap?(ndc: THREE.Vector2): void; drag?(dx: number, dy: number): void }
export const input = { x: 0, y: 0, jx: 0, jy: 0, jump: false, act: false, use: false, walk: false, keys: new Set<string>(),
  read() { const k = this.keys; let x = this.jx, y = this.jy; if (k.has('KeyA') || k.has('ArrowLeft')) x -= 1; if (k.has('KeyD') || k.has('ArrowRight')) x += 1; if (k.has('KeyW') || k.has('ArrowUp')) y += 1; if (k.has('KeyS') || k.has('ArrowDown')) y -= 1; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } const w = k.has('ShiftLeft') || k.has('ShiftRight') ? .5 : 1; return [x * w, y * w]; },
  clear() { this.keys.clear(); this.jx = this.jy = 0; this.jump = this.act = this.use = false; } };
class Stage {
  r!: THREE.WebGLRenderer; cur: Scn | null = null; env!: THREE.Texture; comp: EffectComposer | null = null; private bloom!: UnrealBloomPass; pr = 1; manual = false; private last = 0; private ft = 0; private fn = 0; private low = 0; ok = false; frames = 0;
  init(c: HTMLCanvasElement) {
    const r = this.r = new THREE.WebGLRenderer({ canvas: c, antialias: true, powerPreference: 'high-performance' }); r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1.0; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
    const p = new THREE.PMREMGenerator(r); this.env = p.fromScene(new RoomEnvironment(), .03).texture; p.dispose(); this.ok = true; this.quality(); addEventListener('resize', () => this.size()); c.addEventListener('webglcontextlost', (e) => { e.preventDefault(); location.reload(); });
    r.setAnimationLoop((t) => { if (this.manual) return; const dt = Math.min(.05, (t - this.last) / 1000 || .016); this.last = t; this.auto(dt); this.step(dt); });
  }
  quality() { const q = g().save.set.q, d = devicePixelRatio || 1, phone = Math.min(innerWidth, innerHeight) < 600; this.low = q === 'hemat' ? 2 : 0; this.pr = q === 'hemat' ? 1 : q === 'tinggi' ? Math.min(d, 2) : Math.min(d, phone ? 1.6 : 1.75); this.r.shadowMap.enabled = q !== 'hemat'; this.comp?.dispose(); this.comp = null; if (q === 'tinggi') { const rt = new THREE.WebGLRenderTarget(8, 8, { type: THREE.HalfFloatType, samples: 4 }); this.comp = new EffectComposer(this.r, rt); this.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), .32, .6, .86); } if (this.cur) this.attach(); this.size(); this.cur?.scene.traverse((o: any) => { if (o.material && o.receiveShadow) o.material.needsUpdate = true; }); }
  private auto(dt: number) { if (g().save.set.q !== 'auto' || !this.cur) return; this.ft += dt; this.fn++; if (this.ft > 2.5) { const f = this.fn / this.ft; this.ft = this.fn = 0; if (f < 34 && this.low < 3) { this.low++; if (this.low === 1) this.pr = Math.min(this.pr, 1.2); if (this.low === 2) this.pr = 1; if (this.low === 3) { this.pr = .8; } this.size(); } } }
  private attach() { if (this.comp && this.cur) { this.comp.passes.length = 0; this.comp.addPass(new RenderPass(this.cur.scene, this.cur.camera)); this.comp.addPass(this.bloom); this.comp.addPass(new OutputPass()); } }
  size() { const w = innerWidth, h = innerHeight; this.r.setPixelRatio(this.pr); this.r.setSize(w, h, false); this.comp?.setPixelRatio(this.pr); this.comp?.setSize(w, h); if (this.cur) { const c = this.cur.camera; c.aspect = w / h; c.updateProjectionMatrix(); } }
  set(s: Scn | null) { const old = this.cur; this.cur = s; if (old) old.dispose(); if (s) { s.scene.environment = this.env; this.attach(); this.size(); this.ft = this.fn = 0; } }
  step(dt: number) { if (!this.cur) return; if (!g().pause) { uTime.value += dt; this.cur.update(dt); } this.frames++; this.comp ? this.comp.render() : this.r.render(this.cur.scene, this.cur.camera); }
}
export const stage = new Stage();
const CODES = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'KeyE', 'KeyF', 'ShiftLeft', 'ShiftRight'];
export function bindInput(c: HTMLElement, onEsc: () => void) {
  const typing = (e: Event) => /INPUT|TEXTAREA|SELECT/.test((e.target as HTMLElement)?.tagName || '');
  addEventListener('keydown', (e) => { if (typing(e)) return; if (e.code === 'Escape') { onEsc(); return; } const s = useG.getState(); if (!CODES.includes(e.code) || !(s.screen === 'play' || s.screen === 'mini' || s.screen === 'ending') || s.modal || s.pause || s.result) return; if (s.dialog) return; e.preventDefault(); if (e.repeat) return; input.keys.add(e.code); if (e.code === 'Space') input.jump = true; if (e.code === 'KeyE') input.use = true; if (e.code === 'KeyF') input.act = true; });
  addEventListener('keyup', (e) => input.keys.delete(e.code)); addEventListener('blur', () => input.clear());
  let id = -1, x = 0, y = 0, sx = 0, sy = 0, t = 0; c.addEventListener('pointerdown', (e) => { id = e.pointerId; x = sx = e.clientX; y = sy = e.clientY; t = performance.now(); try { c.setPointerCapture(id); } catch { /**/ } if (g().screen === 'mini' && stage.cur?.tap) stage.cur.tap(new THREE.Vector2(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2)); });
  c.addEventListener('pointermove', (e) => { if (e.pointerId !== id) return; stage.cur?.drag?.(e.clientX - x, e.clientY - y); x = e.clientX; y = e.clientY; }); const up = (e: PointerEvent) => { if (e.pointerId === id) id = -1; void sx; void sy; void t; }; c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
}
export function lights(scene: THREE.Scene, sun: string, hemi: string, gnd: string, i = 1.7, area = 13) { const d = new THREE.DirectionalLight(sun, i); d.position.set(5, 11, 6); d.castShadow = true; const s = Math.min(innerWidth, innerHeight) < 600 ? 1024 : 2048; d.shadow.mapSize.set(s, s); const c = d.shadow.camera; c.left = c.bottom = -area; c.right = c.top = area; c.near = 1; c.far = 40; d.shadow.normalBias = .035; d.shadow.bias = -.0004; const h = new THREE.HemisphereLight(hemi, gnd, .75); scene.add(d, d.target, h); scene.environmentIntensity = .38; return { sun: d, hemi: h, follow(p: THREE.Vector3) { d.position.set(p.x + 5, p.y + 11, p.z + 6); d.target.position.copy(p); } }; }
