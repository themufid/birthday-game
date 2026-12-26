// Navigasi antar layar
import { stage, input } from './engine/stage';
import { MenuScene, Runner, Catcher, Popper, Hunter, type Diff, type Mini } from './engine/scenes';
import { makeLevel } from './engine/levels';
import { audio } from './engine/audio';
import { g, set, upd, hud0, type Screen } from './store';
export let menu: MenuScene | null = null;
let busy = false;
export function fadeTo(f: () => void | Promise<void>) { if (busy) return; busy = true; input.clear(); set({ fade: true }); setTimeout(async () => { try { await f(); } finally { set({ pause: false }); setTimeout(() => { busy = false; set({ fade: false }); }, 140); } }, 330); }
export function toMenu(sc: Screen = 'menu') { fadeTo(() => { showMenu(sc); }); }
export function showMenu(sc: Screen = 'menu') { if (!menu || menu.dead) { menu = new MenuScene(); stage.set(menu); } set({ screen: sc, result: null, end: null, mini: null, miniHud: null, dialog: null, modal: null, cine: false, hud: { ...hud0(), tasks: [] } }); menu.setView(sc === 'gallery' ? 'gaya' : sc === 'menu' ? 'menu' : 'jauh'); audio.music('menu'); }
export function go(sc: Screen) { audio.sfx('klik'); showMenu(sc); }
export function playLevel(n: number, resume = false) { const r = resume ? g().save.run : null; fadeTo(() => { if (!r) upd((s) => { s.run = { lv: n, cp: [0, 0, 0], got: [], hearts: 5, score: 0 }; }); set({ screen: 'play', result: null, end: null, dialog: null, modal: null, cine: false }); const l = makeLevel(n, r && r.lv === n && r.got.length ? r : null); if (!r) l.persist(); menu = null; stage.set(l); }); }
export function continueGame() { const s = g().save; if (s.run) playLevel(s.run.lv, true); else playLevel(Math.min(8, s.unlocked)); }
export const MINI3D: Record<string, new (d: Diff) => Mini> = { runner: Runner, candy: Catcher, balon: Popper, kado: Hunter };
export function startMini3D(id: string, d: Diff, done: (w: boolean, s: number) => void) { fadeTo(() => { const m = new MINI3D[id](d); m.done = done; menu = null; stage.set(m); audio.music('mini'); }); }
export function backdrop() { if (!menu || menu.dead) { menu = new MenuScene(); menu.setView('jauh'); stage.set(menu); } return menu; }
