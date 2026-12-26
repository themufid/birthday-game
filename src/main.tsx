import { createRoot } from 'react-dom/client';
import '@fontsource/lilita-one/latin-400.css'; import '@fontsource/baloo-2/latin-500.css'; import '@fontsource/baloo-2/latin-700.css'; import './style.css';
import App from './ui/App';
import { stage, bindInput, input } from './engine/stage';
import { audio } from './engine/audio';
import { g, loadCfg, set, useG, upd, count } from './store';
import * as game from './game';
const cv = document.getElementById('gl') as HTMLCanvasElement;
async function boot() {
  audio.vol = { music: g().save.set.music, sfx: g().save.set.sfx, mute: g().save.set.mute }; await loadCfg(); try { await Promise.race([document.fonts.load('80px "Lilita One"'), new Promise((r) => setTimeout(r, 2500))]); } catch { /**/ }
  try { stage.init(cv); } catch { document.getElementById('ui')!.innerHTML = '<div class="nogl">Perangkat ini belum mendukung grafis 3D (WebGL). Coba buka dengan Chrome atau Safari versi terbaru.</div>'; return; }
  bindInput(cv, () => { const s = g(); if (s.screen === 'play' && !s.dialog && !s.modal && !s.result && !s.end && !s.cine) { input.clear(); set({ pause: !s.pause }); } });
  createRoot(document.getElementById('ui')!).render(<App />); game.backdrop(); game.menu!.setView('jauh'); if (location.hash === '#kakak') game.showMenu('kakak'); addEventListener('hashchange', () => { if (location.hash === '#kakak') game.showMenu('kakak'); });
  addEventListener('pointerdown', () => audio.unlock()); addEventListener('keydown', () => audio.unlock()); document.addEventListener('visibilitychange', () => { audio.suspend(document.hidden); if (document.hidden && g().screen === 'play' && !g().dialog && !g().cine && !g().modal && !g().result && !g().end) set({ pause: true }); });
  if (location.hash === '#qa' ) { (window as any).__qa = { stage, input, audio, g, set, useG, upd, count, game }; }
  if ('serviceWorker' in navigator && location.protocol === 'https:' && import.meta.env.PROD && import.meta.env.MODE !== 'single') navigator.serviceWorker.register('./sw.js').catch(() => 0);
}
void boot();
