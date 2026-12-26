// CHARACTER SYSTEM — Afifah. Model prosedural dengan proporsi wajah yang diukur dari foto referensi
// (jarak mata = 2e: hidung -1.07e, bibir -1.85e, dagu -2.76e, puncak hijab +2.9e). Foto tidak ikut disimpan di game.
import * as THREE from 'three';
import { G, B } from './geo';
import { poseFor, POSE_KEYS, type Pose, type ClipName } from './animation';

export type Expr = 'normal' | 'senyum' | 'tertawa' | 'terkejut' | 'sedih' | 'menang' | 'tiup' | 'tekad';
export interface Look { dress: string; hijab: string; pants: string; accent: string; acc: string; lace: boolean; special?: string }
const EXPR: Record<Expr, { sm: number; op: number; w: number; eye: number; arc: number; sq: number; br: number; bi: number; bl: number }> = {
  //        senyum  buka    lebar  mata   lengkung sipit alis  miring pipi
  normal:   { sm: .55, op: 0,   w: 1,    eye: 1,    arc: 0, sq: 0,   br: 0,    bi: 0,    bl: .75 },
  senyum:   { sm: .95, op: 0,   w: 1.12, eye: .95,  arc: 0, sq: .3,  br: .02,  bi: 0,    bl: 1 },
  tertawa:  { sm: 1.1, op: .85, w: 1.2,  eye: .0,   arc: 1, sq: 0,   br: .05,  bi: .01,  bl: 1.2 },
  terkejut: { sm: 0,   op: .7,  w: .62,  eye: 1.18, arc: 0, sq: 0,   br: .09,  bi: .01,  bl: .7 },
  sedih:    { sm: -.8, op: 0,   w: .85,  eye: .72,  arc: 0, sq: .1,  br: .01,  bi: .06,  bl: .6 },
  menang:   { sm: 1.2, op: .6,  w: 1.25, eye: 1.02, arc: 0, sq: .35, br: .05,  bi: 0,    bl: 1.2 },
  tiup:     { sm: 0,   op: .28, w: .34,  eye: .45,  arc: 0, sq: .2,  br: .03,  bi: .02,  bl: 1.1 },
  tekad:    { sm: .2,  op: 0,   w: .95,  eye: .88,  arc: 0, sq: .15, br: -.03, bi: -.04, bl: .8 },
};

/* ---------- permukaan wajah analitis ---------- */
function curve(pts: number[][]) {
  return (v: number) => {
    if (v <= pts[0][0]) return pts[0][1]; const n = pts.length; if (v >= pts[n - 1][0]) return pts[n - 1][1];
    let i = 0; while (v > pts[i + 1][0]) i++;
    const p = (j: number) => pts[Math.max(0, Math.min(n - 1, j))], a = p(i), b = p(i + 1), t = (v - a[0]) / (b[0] - a[0]);
    const m0 = ((b[1] - p(i - 1)[1]) / (b[0] - p(i - 1)[0] || 1)) * (b[0] - a[0]), m1 = ((p(i + 2)[1] - a[1]) / (p(i + 2)[0] - a[0] || 1)) * (b[0] - a[0]);
    const t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * a[1] + (t3 - 2 * t2 + t) * m0 + (-2 * t3 + 3 * t2) * b[1] + (t3 - t2) * m1;
  };
}
const W = curve([[-.99, 0.03], [-.965, .2], [-.89, .37], [-.76, .53], [-.58, .665], [-.36, .74], [-.12, .765], [.1, .76], [.4, .72], [.7, .62], [1.0, .45], [1.25, .2]]);
const D = curve([[-.99, .3], [-.965, .42], [-.89, .51], [-.78, .56], [-.62, .59], [-.4, .61], [-.15, .61], [.1, .62], [.4, .645], [.7, .6], [1.0, .44], [1.25, .2]]);
const g2 = (x: number, y: number, cx: number, cy: number, sx: number, sy = sx) => Math.exp(-(((x - cx) / sx) ** 2 + ((y - cy) / sy) ** 2));
function bumps(x: number, y: number) {
  const ax = Math.abs(x); let z = 0;
  const br = Math.max(0, Math.min(1, (0.08 - y) / 0.4)); // batang hidung: rendah di atas, naik ke ujung
  if (y < .14 && y > -.5) z += Math.exp(-((x / .085) ** 2)) * (.02 + .05 * br * br) * Math.min(1, (y + .5) / .12) * Math.min(1, (.14 - y) / .1);
  z += .092 * g2(x, y, 0, -.355, .115, .092) + .05 * g2(ax, y, .128, -.38, .058, .052);
  z += .07 * g2(ax, y, .45, -.38, .22, .2) - .06 * g2(ax, y, .355, .02, .2, .12) + .02 * g2(ax, y, .34, .25, .24, .07);
  z += .045 * g2(x, y, 0, -.665, .22, .11) + .045 * g2(x, y, 0, -.88, .13, .08) - .02 * g2(x, y, 0, -.775, .15, .035);
  return z;
}
export function faceZ(x: number, y: number) { const w = W(y), k = Math.min(.999, Math.abs(x) / w); return D(y) * Math.sqrt(1 - k * k) + bumps(x, y); }

const OPEN = [[.05, .97], [.2, .82], [.4, .57], [.56, .3], [.66, .02], [.69, -.26], [.635, -.52], [.48, -.755], [.25, -.91], [0, -.955], [-.25, -.91], [-.48, -.755], [-.64, -.5], [-.7, -.2], [-.69, .06], [-.585, .3], [-.38, .54], [-.15, .8]];
/** 1 = tepat di tepi bukaan hijab, >1 = di balik kain */
function openRatio(x: number, y: number) {
  const n = OPEN.length; for (let i = 0; i < n; i++) { const a = OPEN[i], b = OPEN[(i + 1) % n], d = x * (b[1] - a[1]) - y * (b[0] - a[0]); if (Math.abs(d) < 1e-9) continue; const t = (a[0] * (b[1] - a[1]) - a[1] * (b[0] - a[0])) / d, k = (a[0] * y - a[1] * x) / d; if (t > 0 && k >= -1e-6 && k <= 1.000001) return 1 / t; }
  return 0;
}
function skinTexture() {
  const S = 1024, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d')!;
  const X = (x: number) => (x + .8) / 1.6 * S, Y = (y: number) => (1.25 - y) / 2.3 * S, L = S / 1.6;
  g.fillStyle = '#f5c8ae'; g.fillRect(0, 0, S, S);
  const blob = (x: number, y: number, rx: number, ry: number, col: string, a: number) => { g.save(); g.translate(X(x), Y(y)); g.scale(rx * L, ry * S / 2.3); const q = g.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, col + Math.round(a * 255).toString(16).padStart(2, '0')); q.addColorStop(.45, col + Math.round(a * .55 * 255).toString(16).padStart(2, '0')); q.addColorStop(1, col + '00'); g.fillStyle = q; g.beginPath(); g.arc(0, 0, 1, 0, 7); g.fill(); g.restore(); };
  blob(0, .45, .55, .4, '#fde2cc', .7); blob(0, -.05, .14, .45, '#ffe9d6', .7); blob(0, -.93, .25, .14, '#fde0cb', .6);
  for (const s of [-1, 1]) {
    blob(s * .46, -.27, .36, .32, '#f0808a', .55); blob(s * .42, -.18, .26, .14, '#f48c93', .38); // rona pipi seperti di foto
    blob(s * .37, .06, .3, .2, '#bd735a', .5); blob(s * .5, .03, .18, .14, '#a85a46', .42);
    blob(s * .165, -.4, .035, .06, '#b8604a', .6); blob(s * .1, -.445, .09, .032, '#a4523d', .6); blob(s * .07, -.452, .045, .024, '#6d2f24', .75);
    blob(s * .72, -.3, .18, .9, '#d59a80', .5);
    blob(s * .3, -.17, .16, .045, '#fff0e2', .5);
  }
  blob(0, -.36, .1, .075, '#f39a90', .38); blob(-.02, -.335, .035, .028, '#fff6ee', .75);
  blob(0, -.475, .12, .035, '#cc8069', .4); blob(0, -.79, .16, .035, '#cf8a72', .45); blob(0, 1.0, .6, .2, '#a86c55', .5);
  blob(0, -.555, .03, .045, '#dba086', .5);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function headGeometry() {
  const nu = 60, nv = 64, pos: number[] = [], uv: number[] = [], idx: number[] = [], jaw: number[] = [], smile: number[] = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const y = -.99 + 2.0 * j / nv, u = (i / nu * 2 - 1), a = u * Math.PI * .56, x = W(y) * Math.sin(a) , z = D(y) * Math.cos(a) + (Math.abs(a) < 1.45 ? bumps(x, y) : 0) - .3 * Math.max(0, Math.min(1, (openRatio(x, y) - 1.04) / .14));
    pos.push(x, y, z); uv.push((x + .8) / 1.6, (y + 1.05) / 2.3);
    const jw = Math.max(0, Math.min(1, (-.62 - y) / .2)) * Math.max(0, 1 - Math.abs(x) / .62); jaw.push(0, -.1 * jw, -.01 * jw);
    const ck = g2(Math.abs(x), y, .42, -.36, .17, .16); smile.push(x * .03 * ck, .035 * ck, .05 * ck);
  }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  g.morphTargetsRelative = true; g.morphAttributes.position = [new THREE.Float32BufferAttribute(jaw, 3), new THREE.Float32BufferAttribute(smile, 3)];
  return g;
}
/* ---------- mata: digambar di shader, menempel pada permukaan wajah ---------- */
function eyeMesh(side: number) {
  const n = 16, a = .208, pos: number[] = [], uv: number[] = [], idx: number[] = [], cx = side * .355, cy = 0.0;
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const px = (i / n * 2 - 1) * 1.7, py = (j / n * 2 - 1) * 1.35, x = cx + px * a, y = cy + py * a; pos.push(x, y, faceZ(x, y) + .012); uv.push(px * side, py); }
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const p = j * (n + 1) + i, q = p + n + 1; idx.push(p, p + 1, q, p + 1, q + 1, q); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, uniforms: { op: { value: 1 }, arc: { value: 0 }, sq: { value: 0 }, look: { value: new THREE.Vector2() }, sd: { value: side } },
    vertexShader: 'varying vec2 p;void main(){p=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 p;uniform float op,arc,sq,sd;uniform vec2 look;
    void main(){
      float x=p.x, xx=clamp(x,-1.,1.), k=1.-xx*xx, tilt=.09*x;            // x>0 = sudut luar
      float dome=pow(max(k,0.),.62), sk=1.-.12*xx;
      float hi=mix(-.12+arc*.42*k,.63*sk*op,smoothstep(0.,.25,op))*dome+tilt;
      float lo=mix(-.12+arc*.42*k-.02,-(.45-.22*sq)*mix(.35,1.,min(op,1.)),smoothstep(0.,.25,op))*pow(max(k,0.),.75)+tilt;
      float aa=fwidth(p.y)*1.2; float inside=smoothstep(-aa,aa,hi-p.y)*smoothstep(-aa,aa,p.y-lo)*step(abs(x),1.);
      vec3 col=vec3(1.); float al=0.;
      // lipatan kelopak
      float cr=hi+.2+.03*k; float crease=(1.-smoothstep(.018,.05,abs(p.y-cr)))*smoothstep(1.02,.75,abs(x))*step(.3,op); col=vec3(.55,.3,.22); al=crease*.55;
      // kantung mata lembut & garis bawah
      float low=(1.-smoothstep(.012,.05,abs(p.y-(lo-.015))))*smoothstep(1.03,.85,abs(x)); col=mix(col,vec3(.42,.2,.15),low); al=max(al,low*.55*step(.1,op));
      // bola mata
      vec2 ic=vec2(look.x*sd*.2-.03,.09+look.y*.16+tilt*.3); float d=length((p-ic)*vec2(1.,.98)); float R=.58;
      vec3 w=mix(vec3(.97,.95,.94),vec3(.78,.7,.7),smoothstep(.15,.0,hi-p.y)*.8+smoothstep(.7,1.,abs(x))*.4);
      vec3 ir=mix(vec3(.17,.085,.05),vec3(.05,.025,.02),smoothstep(.36,.57,d)); ir=mix(ir,vec3(.36,.19,.11),smoothstep(.1,-.5,p.y-ic.y)*(1.-smoothstep(.36,.5,d))*.45);
      ir*=.9+.1*sin(atan(p.y-ic.y,p.x-ic.x)*26.); ir=mix(ir,vec3(.02,.01,.012),1.-smoothstep(.22,.27,d)); ir*=mix(.6,1.,smoothstep(0.,.22,hi-p.y));
      vec3 e=mix(ir,w,smoothstep(R-aa*1.5,R+aa*1.5,d));
      float sx=p.x*sd; vec2 q=vec2(sx,p.y); vec2 icq=vec2(ic.x*sd,ic.y);
      e=mix(e,vec3(1.),1.-smoothstep(.1,.13,length((q-icq-vec2(-.17,.17)))));
      e=mix(e,vec3(1.),.85*(1.-smoothstep(.045,.07,length((q-icq-vec2(.2,-.16)))))); 
      e=mix(e,vec3(1.,.93,.86),.35*(1.-smoothstep(.0,.2,abs(d-.4)))*smoothstep(ic.y-.1,ic.y-.3,p.y));
      col=mix(col,e,inside); al=max(al,inside);
      // garis & bulu mata atas (menebal ke sudut luar, ujung sedikit naik)
      float th=mix(.055,.13,smoothstep(-1.,.9,x)); float wing=smoothstep(.75,1.32,x); float ly=hi+wing*.2; float lx=smoothstep(1.34,1.,x)*smoothstep(-1.05,-.9,x);
      float tt=th*(1.-smoothstep(.95,1.34,x)); float lash=smoothstep(-aa,aa,ly+tt-p.y)*smoothstep(-aa,aa,p.y-(ly-.03))*lx;
      float fl=0.; for(int i=0;i<6;i++){float fi=float(i);float bx=-.55+fi*.29;float by=.63*(1.-.12*bx)*max(op,.0)*pow(max(1.-bx*bx,0.02),.62)+.09*bx;by=mix(-.1+arc*.4*(1.-bx*bx),by,smoothstep(0.,.25,op));vec2 dir=normalize(vec2(bx*.75+.12,.8));vec2 r=p-vec2(bx,by);float t=dot(r,dir);float ds=abs(r.x*dir.y-r.y*dir.x);float len=.2+.05*fi*.4;fl=max(fl,smoothstep(.03*(1.-t/len)+aa*.6,0.,ds)*step(0.,t)*step(t,len));}
      lash=max(lash,fl*.85); col=mix(col,vec3(.075,.035,.03),lash); al=max(al,lash);
      gl_FragColor=vec4(pow(col,vec3(2.2))*.93,al);
      #include <colorspace_fragment>
    }` });
  const mesh = new THREE.Mesh(g, m); mesh.renderOrder = 2; return mesh;
}
/* ---------- grid dinamis (bibir, alis, rongga mulut) ---------- */
class Dyn {
  mesh: THREE.Mesh; pos: THREE.BufferAttribute;
  constructor(public nu: number, public nv: number, mat: THREE.Material, col?: (u: number, v: number) => THREE.Color) {
    const g = new THREE.BufferGeometry(), idx: number[] = [], c: number[] = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const q = col ? col(i / nu, j / nv) : new THREE.Color(1, 1, 1); c.push(q.r, q.g, q.b); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
    this.pos = new THREE.BufferAttribute(new Float32Array((nu + 1) * (nv + 1) * 3), 3); g.setAttribute('position', this.pos); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(idx);
    this.mesh = new THREE.Mesh(g, mat); this.mesh.frustumCulled = false;
  }
  set(f: (u: number, v: number) => number[]) { let k = 0; for (let j = 0; j <= this.nv; j++) for (let i = 0; i <= this.nu; i++) { const p = f(i / this.nu, j / this.nv); this.pos.setXYZ(k++, p[0], p[1], p[2]); } this.pos.needsUpdate = true; this.mesh.geometry.computeVertexNormals(); }
}
/* ---------- hijab ---------- */
function hijabGeometry() {
  // spline tertutup, dengan puncak tetap runcing
  const nphi = 96, rows = 26, P: number[][] = [], n = OPEN.length;
  for (let i = 0; i < nphi; i++) { const f = i / nphi * n, k = Math.floor(f), t = f - k, g = (j: number) => OPEN[(j + n) % n], a = g(k), b = g(k + 1); let p0 = g(k - 1), p3 = g(k + 2); if (k === 0) p0 = a; if (k === n - 1) p3 = b; const cr = (q: number) => .5 * (2 * a[q] + (b[q] - p0[q]) * t + (2 * p0[q] - 5 * a[q] + 4 * b[q] - p3[q]) * t * t + (3 * a[q] - p0[q] - 3 * b[q] + p3[q]) * t * t * t); P.push([cr(0), cr(1)]); }
  const pos: number[] = [], idx: number[] = [], cz = -.12, cy = .08;
  for (let r = 0; r <= rows; r++) for (let i = 0; i < nphi; i++) {
    const [px, py] = P[i], pz = faceZ(px * .985, py * .985);
    if (r === 0) { pos.push(px * .93, py * .95, pz - .16); continue; }
    if (r === 1) { pos.push(px * .995, py * .995, pz + .02); continue; }
    const s = (r - 1) / (rows - 1), phi = Math.atan2(py - cy, px), up = Math.sin(phi) > 0, ry = 1.1 + .02 * Math.sin(phi), rx = .92;
    const ex = Math.cos(phi) / rx, ey = Math.sin(phi) / ry, R = 1 / Math.sqrt(ex * ex + ey * ey), rr = Math.min(.96, Math.hypot(px, py - cy) / R);
    const th0 = Math.asin(rr), th = th0 + (Math.PI - th0) * Math.pow(s, .9), depth = .83 + (Math.cos(th) > 0 ? 0 : -Math.cos(th) * .06 + .09 * Math.sin(phi) * -Math.cos(th) * Math.sin(th) * 2);
    let q = R * Math.sin(th); let x = Math.cos(phi) * q, y = cy + Math.sin(phi) * q, z = cz + depth * Math.cos(th);
    const k = Math.min(1, s / .16), e = 1 - (1 - k) * (1 - k); // tepi kain membulat
    x = px * (1 - e) + x * e; y = py * (1 - e) + y * e; z = (pz + .05 + .045 * Math.sin(k * Math.PI)) * (1 - e) + z * e;
    const fold = Math.sin(phi * 7 + s * 5 + 1.3 * Math.sin(phi * 3)) * .008 + Math.sin(phi * 17 - s * 9) * .005 + Math.max(0, -Math.sin(phi)) * Math.sin(phi * 15 + s * 3) * .014; const env = Math.sin(Math.min(1, s * 1.15) * Math.PI) * 1.3; const l = Math.hypot(x, y - cy, z - cz) || 1;
    x += x / l * fold * env; y += (y - cy) / l * fold * env; z += (z - cz) / l * fold * env; pos.push(x, y, z);
  }
  for (let r = 0; r < rows; r++) for (let i = 0; i < nphi; i++) { const a = r * nphi + i, b = r * nphi + (i + 1) % nphi, c = a + nphi, d = b + nphi; idx.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
function laceTexture() {
  const S = 512, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d')!; g.fillStyle = '#f6f2ed'; g.fillRect(0, 0, S, S);
  g.lineCap = 'round'; const T = 128;
  for (let y = 0; y < S; y += T) for (let x = 0; x < S; x += T) for (const [lw, st, o] of [[7, '#cdbfb2', 3], [4.5, '#ffffff', 0]] as const) {
    g.lineWidth = lw; g.strokeStyle = st; g.save(); g.translate(x + T / 2 + o, y + T / 2 + o);
    for (let i = 0; i < 6; i++) { g.rotate(Math.PI / 3); g.beginPath(); g.ellipse(0, 27, 10, 18, 0, 0, 7); g.stroke(); }
    g.beginPath(); g.arc(0, 0, 7, 0, 7); g.stroke(); g.beginPath(); g.arc(0, 0, 58, .2, 1.3); g.stroke(); g.beginPath(); g.arc(0, 0, 58, 3.3, 4.5); g.stroke(); g.restore();
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
}
/* ---------- tubuh ber-skinning ---------- */
type Ring = { p: number[]; rx: number; rz: number; w: (a: number) => [number, number][]; f?: (a: number) => number; dy?: number };
function loft(rings: Ring[], seg: number, caps = true, uvs = [4, 4]) {
  const pos: number[] = [], uv: number[] = [], si: number[] = [], sw: number[] = [], idx: number[] = [];
  const all = caps ? [{ ...rings[0], rx: .001, rz: .001 }, ...rings, { ...rings[rings.length - 1], rx: .001, rz: .001 }] : rings;
  all.forEach((r, j) => { for (let i = 0; i <= seg; i++) { const a = i / seg * Math.PI * 2, k = r.f ? r.f(a) : 1; pos.push(r.p[0] + Math.sin(a) * r.rx * k, r.p[1] - (r.dy || 0) * (.5 + .5 * Math.cos(a)), r.p[2] + Math.cos(a) * r.rz * k); uv.push(i / seg * uvs[0], j / all.length * uvs[1]); const w = r.w(a), t = w.reduce((s, q) => s + q[1], 0); for (let q = 0; q < 4; q++) { si.push(w[q]?.[0] ?? 0); sw.push((w[q]?.[1] ?? 0) / t); } } });
  for (let j = 0; j < all.length - 1; j++) for (let i = 0; i < seg; i++) { const a = j * (seg + 1) + i, b = a + seg + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4)); g.setIndex(idx); g.computeVertexNormals();
  // jahitan samping halus
  const nm = g.attributes.normal; for (let j = 0; j < all.length; j++) { const a = j * (seg + 1), b = a + seg; const v = new THREE.Vector3(nm.getX(a) + nm.getX(b), nm.getY(a) + nm.getY(b), nm.getZ(a) + nm.getZ(b)).normalize(); nm.setXYZ(a, v.x, v.y, v.z); nm.setXYZ(b, v.x, v.y, v.z); }
  return g;
}
const JOINTS: [string, string | null, number, number, number][] = [
  ['hips', null, 0, .74, 0], ['spine', 'hips', 0, .1, 0], ['chest', 'spine', 0, .12, 0], ['neck', 'chest', 0, .15, -.005], ['head', 'neck', 0, .06, .01],
  ['shL', 'chest', .135, .085, 0], ['elL', 'shL', .012, -.175, 0], ['haL', 'elL', .004, -.165, 0],
  ['shR', 'chest', -.135, .085, 0], ['elR', 'shR', -.012, -.175, 0], ['haR', 'elR', -.004, -.165, 0],
  ['thL', 'hips', .075, -.04, 0], ['knL', 'thL', 0, -.31, 0], ['ftL', 'knL', 0, -.32, 0],
  ['thR', 'hips', -.075, -.04, 0], ['knR', 'thR', 0, -.31, 0], ['ftR', 'knR', 0, -.32, 0],
];
const HK = .225; // skala kepala
export const COSTUMES: Record<string, Look & { name: string; need: string; cost?: number; stars?: number; done?: number }> = {
  kebaya: { name: 'Kebaya Petualang', need: 'Kostum awal', dress: '#ffffff', hijab: '#dfd8cb', pants: '#b79f8c', accent: '#c98f3e', acc: 'topi', lace: true },
  hutan: { name: 'Penjelajah Hutan', need: '60 koin', cost: 60, dress: '#8fc98a', hijab: '#efe6cf', pants: '#6f5a45', accent: '#e8b04a', acc: 'topi', lace: true },
  permen: { name: 'Putri Permen', need: '120 koin', cost: 120, dress: '#ffa9c9', hijab: '#fff0f3', pants: '#c86a94', accent: '#ffd166', acc: 'pita', lace: true },
  langit: { name: 'Penari Awan', need: '9 bintang', stars: 9, dress: '#9bd4f5', hijab: '#f4f1ff', pants: '#6b8fc9', accent: '#ffe27a', acc: 'bintang', lace: true },
  ksatria: { name: 'Ksatria Pesta', need: '15 bintang', stars: 15, dress: '#b49af0', hijab: '#f1e8d6', pants: '#5c4a99', accent: '#ffcc4d', acc: 'mahkota', lace: true, special: 'jubah' },
  ratu: { name: 'Ratu Ulang Tahun', need: 'Tamatkan petualangan', done: 1, dress: '#ffe3a6', hijab: '#fffaf0', pants: '#d9a441', accent: '#f0a020', acc: 'mahkota', lace: true, special: 'jubah' },
};
export const ACCS = ['tanpa', 'topi', 'pita', 'bintang', 'mahkota'];

let skinTex: THREE.Texture | null = null, laceTex: THREE.Texture | null = null;
export class Afifah {
  root = new THREE.Group(); body = new THREE.Group(); bones: Record<string, THREE.Bone> = {}; headGrp = new THREE.Group();
  expr: Expr = 'normal'; private e = { ...EXPR.normal }; private head!: THREE.Mesh; private eyes: THREE.Mesh[] = []; private lipU!: Dyn; private lipD!: Dyn; private mouth!: Dyn; private teeth!: Dyn; private brows: Dyn[] = [];
  private mats: Record<string, THREE.MeshStandardMaterial> = {}; private accGrp = new THREE.Group(); private cape = new THREE.Group(); held = new THREE.Group();
  clip: ClipName = 'idle'; private clipT = 0; private prev: Pose; private cur: Pose; private blend = 1; private blendDur = .2; speed = 1; private t = 0; private blinkT = 2; lookAt: THREE.Vector3 | null = null; private hy = 0; private hx = 0; private once: (() => void) | null = null; private onceDur = 0; grounded = true;
  phase = 0; onStep: (() => void) | null = null; private stepSide = 0; talking = 0; look2 = new THREE.Vector2(); private lastFace = '';
  constructor(look: Look) {
    this.root.add(this.body); this.prev = poseFor('idle', 0, 0); this.cur = this.prev;
    const list: THREE.Bone[] = []; for (const [n, p, x, y, z] of JOINTS) { const b = new THREE.Bone(); b.name = n; b.position.set(x, y, z); b.rotation.order = 'YXZ'; this.bones[n] = b; list.push(b); if (p) this.bones[p].add(b); }
    this.body.add(this.bones.hips); this.body.updateMatrixWorld(true); const skel = new THREE.Skeleton(list); const I = (n: string) => JOINTS.findIndex((j) => j[0] === n);
    const M = (k: string, c: string, r = .75, o: any = {}) => (this.mats[k] = new THREE.MeshStandardMaterial({ color: c, roughness: r, ...o }));
    laceTex ||= laceTexture(); skinTex ||= skinTexture(); laceTex.userData = {};
    const mDress = M('dress', look.dress, .7, { map: laceTex, side: THREE.DoubleSide }), mPants = M('pants', look.pants, .85), mHij = M('hijab', look.hijab, .8, { side: THREE.DoubleSide }), mHij2 = M('hijab2', look.hijab, .85, { side: THREE.DoubleSide }), mBoot = M('boot', '#8a5a3c', .5), mSkin = M('skin', '#f0c4a8', .6), mAcc = M('accent', look.accent, .3, { metalness: .5 });
    const skin = (g: THREE.BufferGeometry, m: THREE.Material) => { const s = new THREE.SkinnedMesh(g, m); s.castShadow = true; s.receiveShadow = true; s.frustumCulled = false; this.body.add(s); s.bind(skel, new THREE.Matrix4()); return s; };
    const c = (n: string, v = 1): [number, number] => [I(n), v]; const abs = (n: string) => this.bones[n].getWorldPosition(new THREE.Vector3());
    // tunik renda
    const pleat = (k: number) => (a: number) => 1 + k * Math.sin(a * 11) ; const sk = (h: number, t: number) => (a: number): [number, number][] => { const s = Math.sin(a); return [c('hips', h), c('thL', t * Math.max(0, .5 + s * 1.4)), c('thR', t * Math.max(0, .5 - s * 1.4))]; };
    skin(loft([
      { p: [0, 1.105, 0], rx: .06, rz: .055, w: () => [c('chest')] }, { p: [0, 1.085, 0], rx: .115, rz: .075, w: () => [c('chest')] }, { p: [0, 1.055, 0], rx: .152, rz: .093, w: () => [c('chest')] }, { p: [0, 1.0, .0], rx: .152, rz: .106, w: () => [c('chest')] },
      { p: [0, .93, .003], rx: .143, rz: .108, w: () => [c('chest', .6), c('spine', .4)] }, { p: [0, .86, .002], rx: .132, rz: .102, w: () => [c('spine')] }, { p: [0, .8, 0], rx: .136, rz: .108, w: () => [c('spine', .4), c('hips', .6)] }, { p: [0, .73, 0], rx: .16, rz: .132, f: pleat(.01), w: () => [c('hips')] },
      { p: [0, .65, 0], rx: .188, rz: .162, f: pleat(.025), w: sk(.75, .25) }, { p: [0, .56, 0], rx: .214, rz: .19, f: pleat(.04), w: sk(.6, .4) }, { p: [0, .47, 0], rx: .238, rz: .216, f: pleat(.05), w: sk(.5, .5) }, { p: [0, .385, 0], rx: .25, rz: .23, f: pleat(.06), w: sk(.45, .55) }, { p: [0, .375, 0], rx: .235, rz: .215, f: pleat(.06), w: sk(.45, .55) },
    ].reverse(), 44, false, [5, 5]), mDress);
    skin(loft([{ p: [0, .4, 0], rx: .266, rz: .246, f: pleat(.06), w: sk(.45, .55) }, { p: [0, .412, 0], rx: .265, rz: .245, f: pleat(.06), w: sk(.46, .54) }, { p: [0, .45, 0], rx: .252, rz: .23, f: pleat(.055), w: sk(.5, .5) }], 44, false), mAcc); // pita emas di ujung tunik
    for (const s of ['L', 'R']) {
      const q = s === 'L' ? 1 : -1, sh = abs('sh' + s), el = abs('el' + s), ha = abs('ha' + s), th = abs('th' + s), kn = abs('kn' + s), ft = abs('ft' + s); const L = (a: THREE.Vector3, b: THREE.Vector3, t: number) => [a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, a.z + (b.z - a.z) * t];
      skin(loft([{ p: [sh.x - q * .02, sh.y + .035, 0], rx: .035, rz: .04, w: () => [c('sh' + s, .6), c('chest', .4)] }, { p: [sh.x, sh.y + .012, 0], rx: .055, rz: .056, w: () => [c('sh' + s, .8), c('chest', .2)] }, { p: L(sh, el, .25), rx: .054, rz: .056, w: () => [c('sh' + s)] }, { p: L(sh, el, .7), rx: .049, rz: .05, w: () => [c('sh' + s)] }, { p: L(sh, el, .92), rx: .047, rz: .048, w: () => [c('sh' + s, .65), c('el' + s, .35)] }, { p: L(el, ha, .08), rx: .047, rz: .048, w: () => [c('sh' + s, .35), c('el' + s, .65)] }, { p: L(el, ha, .4), rx: .05, rz: .052, w: () => [c('el' + s)] }, { p: L(el, ha, .8), rx: .06, rz: .064, w: () => [c('el' + s)] }, { p: L(el, ha, .92), rx: .063, rz: .068, w: () => [c('el' + s)] }, { p: L(el, ha, .9), rx: .03, rz: .034, w: () => [c('el' + s)] }].reverse(), 20, false, [2, 3]), mDress);
      skin(loft([{ p: [th.x * .75, th.y + .06, 0], rx: .075, rz: .09, w: () => [c('hips')] }, { p: L(th, kn, .1), rx: .083, rz: .092, w: () => [c('hips', .3), c('th' + s, .7)] }, { p: L(th, kn, .6), rx: .07, rz: .075, w: () => [c('th' + s)] }, { p: L(th, kn, .92), rx: .061, rz: .064, w: () => [c('th' + s, .65), c('kn' + s, .35)] }, { p: L(kn, ft, .1), rx: .06, rz: .063, w: () => [c('th' + s, .3), c('kn' + s, .7)] }, { p: L(kn, ft, .5), rx: .062, rz: .064, w: () => [c('kn' + s)] }].reverse(), 18, false), mPants);
      skin(loft([{ p: L(kn, ft, .42), rx: .066, rz: .068, w: () => [c('kn' + s)] }, { p: L(kn, ft, .46), rx: .074, rz: .076, w: () => [c('kn' + s)] }, { p: L(kn, ft, .55), rx: .07, rz: .071, w: () => [c('kn' + s)] }, { p: L(kn, ft, .85), rx: .055, rz: .06, w: () => [c('kn' + s, .8), c('ft' + s, .2)] }, { p: L(kn, ft, 1.02), rx: .054, rz: .064, w: () => [c('ft' + s)] }].reverse(), 18, false), mBoot);
      // sepatu
      const foot = new B(); foot.add(G.sph(), '#8a5a3c', [0, -.018, .045], [.054, .047, .1]); foot.add(G.box(.2), '#f3e6d0', [0, -.058, .038], [.098, .026, .195]); foot.add(G.sph(), look.accent, [0, .012, .085], [.018, .012, .012], [0, 0, 0], 'gold'); const fg = foot.build(); this.bones['ft' + s].add(fg);
      // tangan
      const h = new THREE.Group(); const part = (x: number, y: number, z: number, a: number, b: number, d: number, rz = 0, rx = 0) => { const m = new THREE.Mesh(G.sph(), mSkin); m.position.set(x, y, z); m.scale.set(a, b, d); m.rotation.set(rx, 0, rz); m.castShadow = true; m.userData.keep = 1; h.add(m); };
      part(0, -.028, 0, .023, .036, .032); for (let i = 0; i < 4; i++) part(0, -.068 + Math.abs(i - 1.4) * .005, -.021 + i * .0145, .0088, .024, .0085, 0, (i - 1.5) * .07); part(-q * .004, -.035, .034, .0095, .023, .01, 0, .75); this.bones['ha' + s].add(h);
    }
    // syal hijab di leher + drapery diagonal ke bahu kirinya
    const ring = (y: number, rx: number, rz: number, k: number, z = 0): Ring => ({ p: [0, y, z], rx, rz, dy: k * .085, f: (a) => 1 + .045 * Math.sin(y * 130 + a * 1) + .015 * Math.sin(a * 6 + y * 60), w: () => [c('neck', k), c('head', k > .7 ? .25 : 0), c('chest', 1 - k)] });
    skin(loft([ring(1.04, .15, .08, 0, -.01), ring(1.07, .136, .07, .1, -.014), ring(1.095, .136, .088, .4, -.004), ring(1.12, .138, .104, .65, .004), ring(1.145, .142, .13, .85, .01), ring(1.17, .13, .12, 1, .0)], 48, false), mHij2);
    { const nu = 72, nv = 18, pos: number[] = [], idx: number[] = [], si: number[] = [], sw: number[] = [];
      const len = (a: number) => { const d = Math.cos(a - .75); return .085 + .235 * Math.pow(Math.max(0, d * .5 + .5), 2.2); }; // terpanjang di depan-kiri
      for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const a = i / nu * Math.PI * 2, v = j / nv, y = 1.12 - v * len(a); const sh = Math.min(1, v * len(a) / .075); const armR = Math.abs(Math.sin(a)); let rx = .1 + .1 * Math.sqrt(sh) + .012 * v, rz = .1 + .035 * Math.sqrt(sh) + .012 * v; const diag = Math.sin(a * 5 - v * 7 + 1) * .007 + Math.sin(a * 12 - v * 11) * .0035; rx += diag * (v + .2) * 1.3 + (y < 1.03 ? -.0 : 0); rz += diag * (v + .2) * 1.3; pos.push(Math.sin(a) * rx, y - armR * sh * .012, Math.cos(a) * rz + .004); const s = Math.sin(a), arm = Math.max(0, Math.abs(s) - .55) * .5 * v; const w: [number, number][] = [c('chest', 1 - arm), c(s > 0 ? 'shL' : 'shR', arm)]; si.push(w[0][0], w[1][0], 0, 0); sw.push(w[0][1], w[1][1], 0, 0); }
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4)); g.setIndex(idx); g.computeVertexNormals(); skin(g, mHij); }
    // kancing emas khas kebaya + sabuk + tas
    const bt = new THREE.Group(); const btn = (y: number, z: number) => { const g = new THREE.Group(); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(G.sph(), mAcc); m.userData.keep = 1; m.scale.set(.011, .0055, .005); m.position.set(s * (.008 + i * .009), Math.sin(i) * .004 - i * .002, 0); m.rotation.z = s * (.5 - i * .5); g.add(m); } const k = new THREE.Mesh(G.sph(), mAcc); k.userData.keep = 1; k.scale.setScalar(.008); k.position.z = .004; g.add(k); g.position.set(-.035, y, z); g.scale.setScalar(1.25); bt.add(g); }; btn(-.075 + .0, .108); btn(-.125, .108); this.bones.chest.add(bt); bt.position.y = 0;
    const belt = new THREE.Mesh(G.tor(.3), mBoot); belt.userData.keep = 1; belt.scale.set(.133, .105, .05); belt.rotation.x = Math.PI / 2; belt.position.y = .055; this.bones.hips.add(belt); const buck = new THREE.Mesh(G.star(), mAcc); buck.userData.keep = 1; buck.scale.setScalar(.026); buck.position.set(0, .055, .148); this.bones.hips.add(buck);
    const bag = new B(); bag.add(G.box(.2), '#a9714b', [0, 0, 0], [.12, .1, .055]); bag.add(G.box(.2), '#8a5a3c', [0, .025, .008], [.126, .055, .06]); bag.add(G.sph(), '#ff6fa5', [-.018, .012, .042], [.018, .011, .008]); bag.add(G.sph(), '#ff6fa5', [.018, .012, .042], [.018, .011, .008]); bag.add(G.sph(), '#ffd84d', [0, .012, .045], .008); const bg = bag.build(); bg.position.set(-.17, -.03, -.09); bg.rotation.y = -2.2; this.bones.hips.add(bg);
    // kepala
    this.bones.head.add(this.headGrp); this.headGrp.scale.setScalar(HK); this.headGrp.position.set(0, .172, -.012); this.headGrp.rotation.x = .02;
    const hm = new THREE.MeshPhysicalMaterial({ map: skinTex, roughness: .55, sheen: .35, sheenColor: new THREE.Color('#ff9c8a'), sheenRoughness: .5 }); this.head = new THREE.Mesh(headGeometry(), hm); this.head.receiveShadow = false; this.head.morphTargetInfluences = [0, 0]; this.headGrp.add(this.head);
    for (const s of [-1, 1]) { const m = eyeMesh(s); this.eyes.push(m); this.headGrp.add(m); }
    const hij = new THREE.Mesh(hijabGeometry(), mHij); hij.castShadow = true; hij.receiveShadow = true; this.headGrp.add(hij);
    // ciput / bayangan gelap di puncak hijab seperti di foto
    const cap = new Dyn(12, 4, new THREE.MeshStandardMaterial({ color: '#33211c', roughness: .9, side: THREE.DoubleSide })); cap.set((u, v) => { const x = .05 + (u - .5) * .3, y = .97 - Math.abs(u - .5) * .3 - v * .075 * Math.sin(u * Math.PI) ; return [x, y, faceZ(x, y) + .008]; }); this.headGrp.add(cap.mesh);
    const lm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .32, side: THREE.DoubleSide }), lc = (a: string, b: string, d: string) => (_u: number, v: number) => new THREE.Color(v < .5 ? a : b).lerp(new THREE.Color(v < .5 ? b : d), v < .5 ? v * 2 : v * 2 - 1);
    this.lipU = new Dyn(28, 6, lm, lc('#e39a8e', '#d4646a', '#b04650')); this.lipD = new Dyn(28, 7, lm, lc('#b34852', '#d9686d', '#e59a8f'));
    this.mouth = new Dyn(20, 6, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }), (_u, v) => new THREE.Color('#4a0f18').lerp(new THREE.Color('#d9626a'), Math.max(0, v - .5) * 1.6)); this.teeth = new Dyn(20, 1, new THREE.MeshBasicMaterial({ color: '#fffaf4', side: THREE.DoubleSide }));
    for (const d of [this.mouth, this.teeth, this.lipU, this.lipD]) this.headGrp.add(d.mesh);
    const bm = new THREE.MeshStandardMaterial({ color: '#553629', roughness: 1, side: THREE.DoubleSide, transparent: true, opacity: .72 }); for (let i = 0; i < 2; i++) { const d = new Dyn(16, 2, bm); this.brows.push(d); this.headGrp.add(d.mesh); }
    this.headGrp.add(this.accGrp); this.bones.chest.add(this.cape); this.bones.chest.add(this.held); this.setLook(look); this.face(true); this.update(0);
  }
  setLook(l: Look) {
    this.mats.dress.color.set(l.dress); this.mats.hijab.color.set(l.hijab); this.mats.hijab2.color.set(l.hijab).multiplyScalar(.86); this.mats.pants.color.set(l.pants); this.mats.accent.color.set(l.accent);
    for (const g of [this.accGrp, this.cape]) { g.children.slice().forEach((c) => { g.remove(c); c.traverse((q: any) => q.geometry?.dispose()); }); }
    const b = new B();
    if (l.acc === 'topi') { b.push(.3, 1.08, -.05, 0, 1, 0, -.27); b.add(G.cone(), '#ff6fa5', [0, .3, 0], [.27, .6, .27]); for (let i = 0; i < 3; i++) b.add(G.tor(.13), ['#ffd84d', '#4cc9f0', '#ffffff'][i], [0, .06 + i * .18, 0], [.265 - i * .082, .265 - i * .082, .12], [Math.PI / 2, 0, 0]); b.add(G.sph(), '#ffd84d', [0, .66, 0], .09); b.pop(); }
    if (l.acc === 'pita') { b.push(.46, .98, .3, .5, 1, -.3, -.5); for (const s of [-1, 1]) b.add(G.sph(), '#ff5c93', [s * .2, 0, 0], [.2, .13, .08], [0, 0, s * .35]); b.add(G.sph(), '#ffd84d', [0, 0, .04], .085); b.pop(); }
    if (l.acc === 'bintang') for (let i = 0; i < 5; i++) { const a = -.8 + i * .4; b.add(G.star(), '#ffd84d', [Math.sin(a) * .8, 1.02 + .12 * Math.cos(a * 1.4), .28 + .22 * Math.cos(a)], i === 2 ? .15 : .1, [-.4, a * .8, 0], 'gold'); }
    if (l.acc === 'mahkota') { b.push(0, 1.13, -.02, 0, 1, -.06); b.add(G.cyl(1.08, 24), '#ffc93c', [0, .06, 0], [.42, .16, .42], [0, 0, 0], 'gold'); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; b.add(G.cone(), '#ffc93c', [Math.sin(a) * .42, .25, Math.cos(a) * .42], [.11, .26, .06], [0, a, 0], 'gold'); b.add(G.sph(), i % 2 ? '#ff5c93' : '#4cc9f0', [Math.sin(a) * .45, .07, Math.cos(a) * .45], .045); b.add(G.sph(), '#fff3c4', [Math.sin(a) * .42, .4, Math.cos(a) * .42], .045); } b.pop(); }
    if (Object.keys(b.parts).length) this.accGrp.add(b.build(true, false));
    if (l.special === 'jubah') { const nu = 20, nv = 12, g = new THREE.PlaneGeometry(1, 1, nu, nv), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i) * 2, v = .5 - p.getY(i), w = .15 + v * .17; p.setXYZ(i, Math.sin(u * 1.35) * w, .06 - v * .62, -.12 - v * .16 - Math.cos(u * 1.35) * (.03 + v * .06) + Math.sin(u * 11) * .012 * v); } g.computeVertexNormals(); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: l.accent, roughness: .5, side: THREE.DoubleSide })); m.castShadow = true; this.cape.add(m); }
  }
  hold(o: THREE.Object3D | null) { this.held.clear(); if (o) { this.held.add(o); o.position.set(0, -.09, .27); } }
  setExpr(e: Expr) { this.expr = e; }
  /** ganti animasi; dur>0 memutar sekali lalu kembali memanggil done */
  play(c: ClipName, dur = 0, done?: () => void, blend = .2) { if (c === this.clip && !dur) return; this.prev = this.cur; this.blend = 0; this.blendDur = blend; this.clip = c; this.clipT = 0; this.onceDur = dur; this.once = done || null; }
  get busy() { return this.onceDur > 0; }
  private face(force = false) {
    const e = this.e, talk = this.talking > 0 ? (.25 + .25 * Math.sin(this.t * 23) * Math.sin(this.t * 9 + 1)) : 0, op = Math.max(e.op, talk), key = [e.sm, op, e.w, e.br, e.bi].map((v) => v.toFixed(3)).join();
    for (const m of this.eyes) { const u = (m.material as THREE.ShaderMaterial).uniforms; const bl = this.blinkT < .13 && e.arc < .5 ? Math.abs(this.blinkT / .065 - 1) : 1; u.op.value = e.eye * bl; u.arc.value = e.arc; u.sq.value = e.sq; u.look.value.copy(this.look2); }
    this.head.morphTargetInfluences![0] = op; this.head.morphTargetInfluences![1] = Math.max(0, e.sm);
    if (key === this.lastFace && !force) return; this.lastFace = key;
    const hw = .235 * e.w, my = -.665, jaw = -.07 * op, corner = (t: number) => .06 * e.sm * Math.pow(Math.abs(t), 2) - .018 * e.sm; const rd = (t: number) => Math.pow(Math.max(0, 1 - t * t), .7);
    const small = Math.min(1, .55 + e.w * .45), up = (t: number) => my + corner(t) + .035 * op * rd(t), dn = (t: number) => my + corner(t) - .24 * op * rd(t) * Math.min(1, e.w * 1.2);
    const Z = (x: number, y: number) => faceZ(x, Math.max(y, -.98)) - (y < -.7 ? .01 * op : 0);
    this.lipU.set((u, v) => { const t = u * 2 - 1, x = t * hw, h = (.066 * small * Math.pow(Math.max(0, 1 - Math.abs(t) ** 1.7), .85)) - .014 * Math.exp(-((t / .13) ** 2)), y = up(t) + h * (1 - v); return [x, y, Z(x, y) + .006 + .036 * Math.sin((v * .85 + .15) * Math.PI) * rd(t)]; });
    this.lipD.set((u, v) => { const t = u * 2 - 1, x = t * hw * (1 - .06 * v), h = .084 * small * Math.pow(Math.max(0, 1 - t * t), .8), y = dn(t) - h * v; return [x, y, Z(x, y) + .006 + .048 * Math.sin((v * .85) * Math.PI + .12) * rd(t)]; });
    const vis = op > .04; this.mouth.mesh.visible = vis; this.teeth.mesh.visible = op > .3 && e.w > .8;
    if (vis) { this.mouth.set((u, v) => { const t = (u * 2 - 1) * .97, x = t * hw, y = up(t) + (dn(t) - up(t)) * v; return [x, y, Z(x, y) + .014 + .05 * Math.sin(Math.PI * v) * Math.min(1, op * 1.5)]; }); this.teeth.set((u, v) => { const t = (u * 2 - 1) * .8, x = t * hw, a = up(t), y = a + (dn(t) - a) * .3 * v; return [x, y, Z(x, y) + .055]; }); }
    this.brows.forEach((d, i) => { const s = i ? 1 : -1; d.set((u, v) => { const x = s * (.14 + u * .37), arch = .035 * Math.sin(Math.min(1, u * 1.18) * Math.PI * .75) - .05 * Math.max(0, u - .62) * 1.6, y = .222 + arch + e.br + e.bi * (1 - u) * 1.2 - e.bi * u * .4, th = .035 * Math.min(1, .45 + u * 2.6) * (1 - Math.pow(u, 3) * .85); return [x, y + (v - .5) * 2 * th, faceZ(x, y) + .012 + .006 * (1 - Math.abs(v * 2 - 1))]; }); }); void jaw;
  }
  update(dt: number) {
    this.t += dt; this.clipT += dt * this.speed; this.talking = Math.max(0, this.talking - dt);
    const next = poseFor(this.clip, this.clipT, this.phase); let p = next;
    if (this.blend < 1) { this.blend = Math.min(1, this.blend + dt / this.blendDur); const k = this.blend * this.blend * (3 - 2 * this.blend); p = {} as Pose; for (const q of POSE_KEYS) { const a = this.prev[q] || [0, 0, 0], b = next[q] || [0, 0, 0]; p[q] = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; } }
    this.cur = p;
    for (const [n] of JOINTS) { const r = p[n] || [0, 0, 0]; this.bones[n].rotation.set(r[0], r[1], r[2]); }
    // menoleh ke objek menarik
    let ty = 0, tx = 0; if (this.lookAt) { const l = this.root.worldToLocal(this.lookAt.clone()); ty = THREE.MathUtils.clamp(Math.atan2(l.x, Math.max(.05, l.z)), -.9, .9); tx = THREE.MathUtils.clamp(-Math.atan2(l.y - 1.35, Math.hypot(l.x, l.z)), -.4, .45); if (l.z < -.2) { ty = 0; tx = 0; } }
    const kk = 1 - Math.exp(-dt * 6); this.hy += (ty - this.hy) * kk; this.hx += (tx - this.hx) * kk; this.bones.head.rotation.y += this.hy * .65; this.bones.neck.rotation.y += this.hy * .3; this.bones.head.rotation.x += this.hx * .7; this.look2.set(this.hy * .7 + Math.sin(this.t * .7) * .12, -this.hx * .6);
    // koreksi kaki: telapak terendah selalu tepat di tanah
    const r = p.root || [0, 0, 0]; this.bones.hips.position.set(r[0], .74 + r[1], r[2]);
    if (this.grounded) { this.body.position.set(0, 0, 0); this.bones.hips.updateMatrixWorld(true); const s = this.root.getWorldScale(new THREE.Vector3()).y, y0 = this.root.getWorldPosition(new THREE.Vector3()).y; let m = 9; for (const f of ['ftL', 'ftR']) { const e = this.bones[f].matrixWorld.elements; for (const [a, b] of [[-.07, -.05], [-.07, .13]]) m = Math.min(m, (e[13] + e[5] * a + e[9] * b - y0) / s); } if (r[1] > .02) m = Math.min(m, 0) ; this.bones.hips.position.y -= m; }
    // ekspresi berpindah halus
    const E = EXPR[this.expr], ke = 1 - Math.exp(-dt * 11); for (const q in E) (this.e as any)[q] += ((E as any)[q] - (this.e as any)[q]) * (dt ? ke : 1);
    this.blinkT -= dt; if (this.blinkT < 0) this.blinkT = 1.8 + Math.random() * 3; this.face();
    if ((this.clip === 'jalan' || this.clip === 'lari') && this.grounded) { const s = Math.sin(this.phase) > 0 ? 1 : 0; if (s !== this.stepSide) { this.stepSide = s; this.onStep?.(); } }
    if (this.onceDur > 0) { this.onceDur -= dt; if (this.onceDur <= 0) { this.onceDur = 0; const f = this.once; this.once = null; f?.(); } }
  }
  dispose() { this.root.traverse((o: any) => { if (o.isMesh && !o.userData.keep && !Object.values(G).some((f: any) => 0)) o.geometry.dispose(); if (o.isSkinnedMesh) o.skeleton.dispose(); }); Object.values(this.mats).forEach((m) => m.dispose()); }
}
