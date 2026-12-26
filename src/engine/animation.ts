// ANIMATION SYSTEM — klip prosedural (FK). Setiap klip mengembalikan rotasi sendi; character.ts mem-blend antar klip.
export type Pose = Record<string, number[]>;
export const POSE_KEYS = ['root', 'hips', 'spine', 'chest', 'neck', 'head', 'shL', 'elL', 'haL', 'shR', 'elR', 'haR', 'thL', 'knL', 'ftL', 'thR', 'knR', 'ftR'];
export type ClipName = 'idle' | 'jalan' | 'lari' | 'lompat' | 'jatuh' | 'mendarat' | 'menoleh' | 'melihat' | 'ambil' | 'pegangkue' | 'bawa' | 'bukakado' | 'tepuk' | 'menari' | 'tertawa' | 'terkejut' | 'menang' | 'kalah' | 'tiup' | 'lambai' | 'lempar' | 'senang' | 'sakit' | 'pasang';
export const CLIPS: [ClipName, string, import('./character').Expr][] = [['idle', 'Diam', 'senyum'], ['jalan', 'Berjalan', 'senyum'], ['lari', 'Berlari', 'tekad'], ['lompat', 'Melompat', 'menang'], ['mendarat', 'Mendarat', 'normal'], ['menoleh', 'Menoleh', 'normal'], ['melihat', 'Melihat objek', 'senyum'], ['ambil', 'Mengambil kado', 'senyum'], ['pegangkue', 'Memegang kue', 'menang'], ['bukakado', 'Membuka hadiah', 'terkejut'], ['tepuk', 'Bertepuk tangan', 'tertawa'], ['menari', 'Menari', 'tertawa'], ['tertawa', 'Tertawa', 'tertawa'], ['terkejut', 'Terkejut', 'terkejut'], ['menang', 'Kemenangan', 'menang'], ['kalah', 'Sedih', 'sedih'], ['tiup', 'Meniup lilin', 'tiup'], ['lambai', 'Melambaikan tangan', 'senyum']];
const S = Math.sin, K = Math.cos, ease = (t: number) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
const hump = (t: number, a: number, b: number, c: number, d: number) => ease((t - a) / (b - a)) * (1 - ease((t - c) / (d - c)));
/** lengan: f = ke depan/atas, o = ke samping, e = tekuk siku, tw = putar */
function arm(p: Pose, s: 'L' | 'R', f: number, o = .12, e = .25, tw = 0, hx = 0) { const q = s === 'L' ? 1 : -1; p['sh' + s] = [-f, q * tw, q * o]; p['el' + s] = [-e, 0, 0]; p['ha' + s] = [hx, 0, 0]; }
function leg(p: Pose, s: 'L' | 'R', f: number, k = 0, ft = 0, o = 0) { p['th' + s] = [-f, 0, (s === 'L' ? 1 : -1) * o]; p['kn' + s] = [k, 0, 0]; p['ft' + s] = [ft, 0, 0]; }
function squat(p: Pose, d: number) { for (const s of ['L', 'R'] as const) leg(p, s, d, d * 2, -d, .05); }
export function poseFor(c: ClipName, t: number, ph: number): Pose {
  const p: Pose = {}, br = S(t * 2); for (const k of POSE_KEYS) p[k] = [0, 0, 0];
  arm(p, 'L', .06, .2 + br * .015, .28); arm(p, 'R', .06, .2 + br * .015, .28); leg(p, 'L', 0, 0, 0, .03); leg(p, 'R', 0, 0, 0, .03);
  p.chest = [br * .015, 0, 0]; p.spine = [0, 0, 0];
  switch (c) {
    case 'idle': { const w = S(t * .9) * .035; p.hips = [0, 0, w]; p.spine = [0, 0, -w * 1.3]; p.head = [br * .012, S(t * .55) * .1, .05 + S(t * .8) * .04]; p.thL[2] -= w; p.thR[2] -= w; break; }
    case 'jalan': case 'lari': {
      const r = c === 'lari' ? 1 : 0, A = r ? .85 : .48, s = S(ph), co = K(ph); p.root = [0, r ? .035 * Math.abs(co) : .0, 0];
      const L = (q: 'L' | 'R', o: number) => { const th = S(ph + o) * A + (r ? .12 : .02), sw = Math.max(0, K(ph + o)); leg(p, q, th, .1 + sw * (r ? 1.45 : .8) + (r ? .12 : 0), S(ph + o) > 0 ? -.12 * A : .35 * A * (1 - sw), .02); }; L('L', 0); L('R', Math.PI);
      arm(p, 'L', -s * (r ? .95 : .45), .13, r ? 1.25 : .35 + Math.max(0, -s) * .2); arm(p, 'R', s * (r ? .95 : .45), .13, r ? 1.25 : .35 + Math.max(0, s) * .2);
      p.hips = [r ? .1 : .03, s * .1, co * .03]; p.spine = [r ? .06 : .01, -s * .1, -co * .03]; p.chest = [0, -s * .1, 0]; p.head = [r ? -.1 : -.02, s * .08, 0]; break; }
    case 'lompat': arm(p, 'L', 1.4, .9, .5); arm(p, 'R', 1.4, .9, .5); leg(p, 'L', .75, 1.1, .3); leg(p, 'R', -.1, .6, .5); p.spine = [.06, 0, 0]; p.head = [-.12, 0, 0]; break;
    case 'jatuh': { const f = S(t * 14) * .12; arm(p, 'L', .5, 1.5 + f, .35); arm(p, 'R', .5, 1.5 - f, .35); leg(p, 'L', .35, .5, .3); leg(p, 'R', .05, .35, .4); break; }
    case 'mendarat': { const d = .55 * (1 - ease(t / .32)); squat(p, d); arm(p, 'L', -.2, .5 * (d + .3), .5); arm(p, 'R', -.2, .5 * (d + .3), .5); p.spine = [d * .5, 0, 0]; p.head = [-d * .3, 0, 0]; break; }
    case 'menoleh': { const y = S(t * 1.6); p.head = [0, y * .75, 0]; p.neck = [0, y * .25, 0]; p.chest = [0, y * .15, 0]; break; }
    case 'melihat': p.spine = [.18, 0, 0]; p.head = [.1, 0, .16 + S(t * 1.5) * .05]; arm(p, 'L', .55, .1, 1.75, -.35); arm(p, 'R', .05, .2, .3); break;
    case 'ambil': { const h = hump(t, 0, .22, .34, .6); squat(p, .62 * h); p.spine = [.5 * h, 0, 0]; arm(p, 'L', .95 * h + .1, .02, .35, -.12); arm(p, 'R', .95 * h + .1, .02, .35, -.12); p.head = [.12 * h, 0, 0]; const u = hump(t, .42, .6, .8, 1); arm(p, 'L', .95 * h + 1.5 * u + .05, .05, .5 + .4 * u, -.2); arm(p, 'R', .95 * h + 1.5 * u + .05, .05, .5 + .4 * u, -.2); break; }
    case 'pegangkue': case 'bawa': arm(p, 'L', .62, .06, 1.0, -.18, .3); arm(p, 'R', .62, .06, 1.0, -.18, .3); p.head = [.05, S(t) * .06, .03]; if (c === 'bawa') { const s = S(ph); leg(p, 'L', s * .45, .1 + Math.max(0, K(ph)) * .7, 0, .02); leg(p, 'R', -s * .45, .1 + Math.max(0, -K(ph)) * .7, 0, .02); } break;
    case 'bukakado': { const k = ease((t - .5) / .25), w = S(t * 18) * .08 * (1 - k); squat(p, .12); arm(p, 'L', .75 + k * 1.3, .05 + k * .6, 1.0 - k * .6 + w, -.15); arm(p, 'R', .75 + k * 1.3, .05 + k * .6, 1.0 - k * .6 - w, -.15); p.spine = [.15 - .22 * k, 0, 0]; p.head = [.2 - .3 * k, 0, 0]; break; }
    case 'tepuk': { const q = Math.pow(.5 + .5 * S(t * 13), 1.5); arm(p, 'L', .85, -.12 + q * .3, 1.05, -.5 + q * .35); arm(p, 'R', .85, -.12 + q * .3, 1.05, -.5 + q * .35); p.root = [0, .02 * Math.abs(S(t * 6.5)), 0]; p.head = [-.06, 0, S(t * 3.2) * .1]; break; }
    case 'menari': { const b = t * 5.2, s = S(b), s2 = S(b * .5); squat(p, .14 + .12 * Math.abs(s)); p.hips = [0, s2 * .3, s * .1]; p.spine = [0, -s2 * .15, -s * .16]; arm(p, 'L', 1.5 + s * .7, .55, .9 + s * .4); arm(p, 'R', 1.5 - s * .7, .55, .9 - s * .4); p.head = [0, s2 * .2, s * .14]; p.thL[2] += -s * .1; p.thR[2] += -s * .1; break; }
    case 'tertawa': { const h = Math.abs(S(t * 9)) * .06; p.spine = [-.06 + h, 0, 0]; p.head = [-.16 + h, 0, S(t * 2.2) * .08]; arm(p, 'L', .55, .02, 1.45, -.55); arm(p, 'R', .55, .02, 1.45, -.55); break; }
    case 'terkejut': { const k = ease(t / .15); p.root = [0, .1 * hump(t, 0, .12, .14, .3), 0]; p.spine = [-.1 * k, 0, 0]; arm(p, 'L', .95 * k, .45 * k, 1.75 * k, -.3); arm(p, 'R', .95 * k, .45 * k, 1.75 * k, -.3); p.head = [-.08 * k, 0, 0]; break; }
    case 'menang': case 'senang': { const b = Math.abs(S(t * 5)), big = c === 'menang' ? 1 : .6; p.root = [0, .16 * big * b, 0]; squat(p, .28 * (1 - b)); arm(p, 'L', 2.55 + .15 * S(t * 10), .32, .25); arm(p, 'R', 2.55 - .15 * S(t * 10), .32, .25); p.head = [-.14, 0, S(t * 5) * .08]; p.spine = [-.06, 0, 0]; break; }
    case 'kalah': { const k = ease(t / .6); squat(p, .2 * k); p.spine = [.32 * k, 0, 0]; p.head = [.38 * k, S(t * 1.4) * .12 * k, 0]; arm(p, 'L', .25 * k, .05, .15); arm(p, 'R', .25 * k, .05, .15); break; }
    case 'tiup': { const inh = hump(t, 0, .55, .7, .95), b = ease((t - .8) / .3); p.spine = [-.12 * inh + .3 * b, 0, 0]; p.chest = [-.1 * inh + .08 * b, 0, 0]; p.head = [-.14 * inh + .02 * b, 0, 0]; arm(p, 'L', .2 + .35 * b, .12, 1.1 + .35 * b, -.5); arm(p, 'R', .2 + .35 * b, .12, 1.1 + .35 * b, -.5); break; }
    case 'lambai': { arm(p, 'R', .25, 2.35 + S(t * 8) * .1, .35 + S(t * 8) * .3); p.shR = [-.2, 0, -(2.3 + S(t * 8) * .12)]; p.elR = [0, 0, -(.35 + S(t * 8) * .35)]; p.haR = [0, 0, 0]; p.spine = [0, 0, .05]; p.head = [0, 0, -.1 + S(t * 4) * .03]; break; }
    case 'lempar': { const w = 1 - ease(t / .12), th = ease((t - .1) / .14); arm(p, 'R', 2.6 * (1 - th) + .55 * th, .15, 1.1 * w + .15); arm(p, 'L', .6 - .6 * th, .3, .5); p.chest = [0, .3 * (1 - th) - .3 * th, 0]; p.spine = [.18 * th - .05, 0, 0]; leg(p, 'L', .3, .2); leg(p, 'R', -.2, .2); break; }
    case 'pasang': { const u = hump(t, 0, .2, .45, .7); arm(p, 'L', 2.3 * u + .2, .1, .4, -.1); arm(p, 'R', 2.3 * u + .2, .1, .4, -.1); p.head = [-.2 * u, 0, 0]; p.root = [0, 0, 0]; break; }
    case 'sakit': { const k = 1 - ease(t / .5); p.spine = [-.3 * k, 0, .15 * k]; p.head = [.2 * k, 0, 0]; arm(p, 'L', .6, .9 * k + .1, .7); arm(p, 'R', .6, .9 * k + .1, .7); leg(p, 'R', .4 * k, .6 * k); break; }
  }
  return p;
}
